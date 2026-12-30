<!--
	Falklands sea: the campaign chart. A South Atlantic chart with depth tones, a graticule and a
	compass rose; the islands at the far end and the home port at the near one; the route with its
	waypoints and leg pennants; the task force and the other fleet as ringed ship tokens riding
	springs along the route; drifting weather fronts and wind arrows over the water; the zones ahead
	holding mines, submarines, air raids and pickups; and every hit, pickup and streak throwing
	particles, a shake and a readable popup. The weather fades in and out and
	prefers-reduced-motion switches off the shake, flashes, drift and overshoot while keeping the
	picture readable.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { DISTANCE } from '#lib/game/falklands/config.js';
	import {
		drawCompass,
		drawFront,
		drawGraticule,
		drawIslands,
		drawPort,
		drawToken,
		drawUnknown,
		drawWindArrow,
		drawZoneItem
	} from '#lib/game/falklands/draw.js';
	import {
		approach,
		criticalDamping,
		easeOutCubic,
		Particles,
		Popups,
		springStep
	} from '#lib/game/falklands/fx.js';
	import { createRestingLoop, prefersReducedMotion } from '#lib/game/loop.js';
	import type { FalklandsEvent } from '#lib/game/falklands/state.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { FalklandsGame } from '#lib/stores/falklandsGame.svelte.js';
	import { hazardText, legText } from './falklandsText.js';

	let { game }: { game: FalklandsGame } = $props();

	interface Ship {
		x: number;
		vx: number;
		y: number;
		vy: number;
		a: number;
		va: number;
		flash: number;
		sink: number;
		sinkV: number;
	}

	const newShip = (): Ship => ({
		x: 0,
		vx: 0,
		y: 0,
		vy: 0,
		a: 0,
		va: 0,
		flash: 0,
		sink: 0,
		sinkV: 0
	});

	let canvas: HTMLCanvasElement | undefined = $state();
	let w = 0;
	let h = 0;
	let dpr = 1;
	let reduced = prefersReducedMotion();
	let last = 0;
	let time = 0;
	let scroll = 0;
	let fogAmt = 0;
	let stormAmt = 0;
	let lightning = 0;
	let lightningIn = 3;
	let shake = 0;
	let hitFlash = 0;
	let wakeIn = 0;
	let smokeIn = 0;
	let rainCarry = 0;
	let banner: { text: string; age: number } | null = null;
	let flag: 'player' | 'enemy' | null = null;
	let placed = false;
	const player = newShip();
	const enemy = newShip();
	const sparks = new Particles(360);
	const rain = new Particles(160);
	const popups = new Popups();
	let later: Array<{ at: number; run: () => void }> = [];

	// ----- Chart geometry -----

	const routeT = (zone: number) => Math.max(0, Math.min(1, zone / DISTANCE));
	const port = () => ({ x: Math.max(24, w * 0.05), y: h * 0.76 });
	const island = () => ({ x: w - Math.max(48, w * 0.09), y: h * 0.38 });

	/** A point on the swept route, from the home port up and across to the islands */
	function routePoint(zone: number) {
		const t = routeT(zone);
		const quay = port();
		const a = { x: quay.x + 10, y: quay.y - 2 };
		const isle = island();
		// Stop just off the western shore, so the token does not sail over the land
		const b = { x: isle.x - 34 * unit() - 10, y: isle.y + 3 };
		return {
			x: a.x + (b.x - a.x) * t,
			y: a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * h * 0.1
		};
	}

	/** Heading of the route at a zone, for the tokens and the arrowheads */
	function routeAngle(zone: number) {
		const p = routePoint(Math.max(0, zone - 0.25));
		const q = routePoint(Math.min(DISTANCE, zone + 0.25));
		return Math.atan2(q.y - p.y, q.x - p.x);
	}

	const zoneX = (zone: number) => routePoint(zone).x;
	const tokenY = (kind: 'player' | 'enemy', zone: number) =>
		routePoint(zone).y + (kind === 'player' ? 12 : -15);
	const lane = (kind: 'player' | 'enemy') =>
		tokenY(kind, kind === 'player' ? game.playerAt : game.enemyAt);
	const horizon = () => island().y;
	const unit = () => Math.min(1.25, Math.max(0.8, w / 460));
	const waveAt = (x: number) => (reduced ? 0.6 : 1.4) * Math.sin(x / 26 + time * 1.8);

	function place() {
		if (w === 0) return;
		for (const [ship, kind, zone] of [
			[player, 'player', game.playerAt],
			[enemy, 'enemy', game.enemyAt]
		] as const) {
			const point = routePoint(zone);
			ship.x = point.x;
			ship.y = point.y + (kind === 'player' ? 12 : -15);
			Object.assign(ship, {
				vx: 0,
				vy: 0,
				a: routeAngle(zone),
				va: 0,
				flash: 0,
				sink: 0,
				sinkV: 0
			});
		}
		sparks.list = [];
		popups.list = [];
		later = [];
		banner = null;
		flag = null;
		placed = true;
	}

	// The chart animates during a run and while the last impacts settle; ready and finished
	// screens are drawn once as a static chart and cost no frames until something changes
	function effectsActive(): boolean {
		const sinkTarget = game.outcome === 'sunk' ? 46 : 0;
		return (
			later.length > 0 ||
			sparks.list.length > 0 ||
			rain.list.length > 0 ||
			popups.list.length > 0 ||
			banner !== null ||
			shake > 0.05 ||
			hitFlash > 0 ||
			lightning > 0 ||
			player.flash > 0 ||
			enemy.flash > 0 ||
			Math.abs(player.sink - sinkTarget) > 0.5 ||
			Math.abs(player.sinkV) > 0.5
		);
	}

	const loop = createRestingLoop(
		(now) => {
			if (w === 0 || !canvas) return;
			const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
			last = now;
			if (!placed) place();
			if (game.status === 'playing' || effectsActive()) step(dt);
			render();
		},
		() => game.status === 'playing' || effectsActive()
	);

	function wake() {
		if (loop.resting) last = 0;
		loop.wake();
	}

	// A new run puts both fleets back on the start line
	let seenStatus = '';
	$effect(() => {
		const status = game.status;
		if (status !== seenStatus) {
			if (status === 'playing') place();
			seenStatus = status;
			wake();
		}
	});

	onMount(() => {
		const media = window.matchMedia('(prefers-reduced-motion: reduce)');
		reduced = media.matches;
		const onMedia = () => {
			reduced = media.matches;
			wake();
		};
		media.addEventListener('change', onMedia);
		game.onEvents = onEvents;

		const observer = new ResizeObserver(() => resize());
		if (canvas) observer.observe(canvas);
		const onVisibility = () => {
			if (document.visibilityState === 'hidden') loop.stop();
			else wake();
		};
		document.addEventListener('visibilitychange', onVisibility);
		resize();
		wake();
		return () => {
			loop.stop();
			observer.disconnect();
			document.removeEventListener('visibilitychange', onVisibility);
			media.removeEventListener('change', onMedia);
			if (game.onEvents === onEvents) game.onEvents = null;
		};
	});

	function resize() {
		if (!canvas) return;
		dpr = Math.min(2, window.devicePixelRatio || 1);
		w = canvas.clientWidth;
		h = canvas.clientHeight;
		canvas.width = Math.round(w * dpr);
		canvas.height = Math.round(h * dpr);
		place();
		if (w > 0 && h > 0) render();
	}

	function stepShip(ship: Ship, kind: 'player' | 'enemy', target: number, dt: number) {
		const k = kind === 'player' ? 40 : 22;
		const c = reduced ? criticalDamping(k) : kind === 'player' ? 9 : 8;
		const point = routePoint(target);
		const tx = point.x;
		// Buoyancy: the token bobs on the chart and a hit or sinking pushes it off
		const ty = point.y + (kind === 'player' ? 12 : -15) + waveAt(point.x) + ship.sink;
		[ship.x, ship.vx] = springStep(ship.x, ship.vx, tx, k, c, dt);
		[ship.y, ship.vy] = springStep(ship.y, ship.vy, ty, 90, reduced ? criticalDamping(90) : 9, dt);
		const ta = routeAngle(target) + (reduced ? 0 : ship.vx * 0.0004) + (ship.sink > 20 ? 0.35 : 0);
		[ship.a, ship.va] = springStep(ship.a, ship.va, ta, 60, reduced ? criticalDamping(60) : 7, dt);
		ship.flash = Math.max(0, ship.flash - dt * 2.5);
		const sinking = kind === 'player' && game.outcome === 'sunk';
		[ship.sink, ship.sinkV] = springStep(ship.sink, ship.sinkV, sinking ? 46 : 0, 6, 3.4, dt);
	}

	function step(dt: number) {
		time += dt;
		fogAmt = approach(fogAmt, game.weather === 'fog' ? 1 : 0, 2, dt);
		stormAmt = approach(stormAmt, game.weather === 'storm' ? 1 : 0, 2, dt);
		stepShip(player, 'player', game.playerAt, dt);
		stepShip(enemy, 'enemy', game.enemyAt, dt);
		scroll += (reduced ? 0 : 4 + Math.abs(player.vx) * 0.3) * dt;

		// Timed effects, such as a blast that waits until the ship reaches its zone
		const due = later.filter((entry) => (entry.at -= dt) <= 0);
		later = later.filter((entry) => entry.at > 0);
		for (const entry of due) entry.run();

		// Wake behind a moving token, smoke from a hurt one
		wakeIn -= dt;
		if (wakeIn <= 0) {
			wakeIn = 0.05;
			for (const [ship, kind] of [
				[player, 'player'],
				[enemy, 'enemy']
			] as const) {
				if (Math.abs(ship.vx) > 25 && !reduced) {
					sparks.spawn({
						x: ship.x - 14 * unit(),
						y: ship.y + 5 * unit(),
						vx: -Math.abs(ship.vx) * 0.15 - 6,
						vy: -4,
						life: 0.7,
						size: 2.4 * unit(),
						grow: -2,
						drag: 1.5,
						color: kind === 'player' ? '#f4f1de' : '#f0d7cd',
						kind: 'foam'
					});
				}
			}
		}
		smokeIn -= dt;
		if (smokeIn <= 0 && game.status === 'playing' && game.hull < 45 && !reduced) {
			smokeIn = 0.09 + game.hull / 400;
			sparks.spawn({
				x: player.x - 2 * unit(),
				y: player.y - 12 * unit(),
				vx: -8,
				vy: -22,
				life: 1.2,
				size: 3 * unit(),
				grow: 5,
				drag: 0.6,
				color: '#444444',
				kind: 'smoke'
			});
		}
		// Rain and lightning in a storm
		if (!reduced && stormAmt > 0.1 && game.status === 'playing') {
			rainCarry += dt * 70 * stormAmt;
			while (rainCarry >= 1) {
				rainCarry -= 1;
				rain.spawn({
					x: Math.random() * (w + 60),
					y: -4,
					vx: -70,
					vy: 280 + Math.random() * 80,
					life: (h * 0.9) / 300,
					size: 0.9,
					color: '#cfe3ee'
				});
			}
			lightningIn -= dt;
			if (lightningIn <= 0 && stormAmt > 0.6) {
				lightning = 1;
				lightningIn = 2.5 + Math.random() * 5;
			}
		}
		lightning = Math.max(0, lightning - dt * 3.5);
		sparks.update(dt);
		rain.update(dt);
		popups.update(dt);
		shake *= Math.exp(-7 * dt);
		hitFlash = Math.max(0, hitFlash - dt * 2.2);
		if (banner) {
			banner.age += dt;
			if (banner.age > 2) banner = null;
		}
	}

	// ----- Rendering -----

	function render() {
		const ctx = canvas?.getContext('2d');
		if (!ctx) return;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, w, h);
		ctx.save();
		if (shake > 0.3 && !reduced) {
			ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
		}
		drawChart(ctx);
		drawWeatherFronts(ctx);
		const isle = island();
		drawIslands(
			ctx,
			isle.x,
			isle.y,
			unit(),
			flag === 'player' ? '#2f5d8a' : flag === 'enemy' ? '#a34a3a' : null
		);
		const quay = port();
		drawPort(ctx, quay.x, quay.y, unit());
		drawRoute(ctx);
		drawZoneItems(ctx);
		for (const ship of [enemy, player]) {
			drawToken(
				ctx,
				ship.x,
				ship.y,
				ship.a,
				unit() * 0.95,
				ship === player ? '#2f5d8a' : '#a34a3a',
				ship.flash
			);
		}
		sparks.draw(ctx);
		rain.draw(ctx);
		drawWeather(ctx);
		popups.draw(ctx, reduced);
		drawBanner(ctx);
		ctx.restore();
		if (hitFlash > 0 && !reduced) {
			ctx.fillStyle = `rgba(229,72,77,${hitFlash * 0.28})`;
			ctx.fillRect(0, 0, w, h);
		}
		if (lightning > 0 && !reduced) {
			ctx.fillStyle = `rgba(255,255,255,${lightning * 0.5})`;
			ctx.fillRect(0, 0, w, h);
		}
	}

	function drawChart(ctx: CanvasRenderingContext2D) {
		const sea = ctx.createLinearGradient(0, 0, 0, h);
		sea.addColorStop(0, '#b9d8e4');
		sea.addColorStop(0.45, '#8db6cb');
		sea.addColorStop(1, '#5d8ba3');
		ctx.fillStyle = sea;
		ctx.fillRect(0, 0, w, h);
		// Deeper water toward the open sea, a paler shelf around the islands
		ctx.fillStyle = 'rgba(49,95,122,0.16)';
		ctx.beginPath();
		ctx.ellipse(w * 0.32, h * 0.82, w * 0.55, h * 0.42, 0, 0, Math.PI * 2);
		ctx.fill();
		const isle = island();
		const shelf = ctx.createRadialGradient(isle.x, isle.y, 8, isle.x, isle.y, w * 0.42);
		shelf.addColorStop(0, 'rgba(207,231,226,0.5)');
		shelf.addColorStop(1, 'rgba(207,231,226,0)');
		ctx.fillStyle = shelf;
		ctx.fillRect(0, 0, w, h);
		// Long current lines drifting across the chart
		ctx.strokeStyle = 'rgba(255,255,255,0.2)';
		ctx.lineWidth = 1.1;
		for (let i = 0; i < 4; i++) {
			const y = h * (0.3 + i * 0.16);
			ctx.beginPath();
			for (let x = -20; x <= w + 20; x += 10) {
				const yy = y + Math.sin((x + time * (8 + i * 3) + scroll * 0.4) / (40 + i * 12)) * 4;
				if (x === -20) ctx.moveTo(x, yy);
				else ctx.lineTo(x, yy);
			}
			ctx.stroke();
		}
		drawGraticule(ctx, w, h, Math.max(28, w / 16), 0.07);
		drawCompass(ctx, w - 22, 20, 12);
		// A little scale bar in the bottom corner
		ctx.save();
		ctx.translate(w - 66, h - 13);
		ctx.strokeStyle = 'rgba(17,17,17,0.55)';
		ctx.fillStyle = 'rgba(17,17,17,0.55)';
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		ctx.moveTo(0, 0);
		ctx.lineTo(48, 0);
		ctx.stroke();
		for (let i = 0; i <= 4; i++) {
			ctx.beginPath();
			ctx.moveTo(i * 12, -3);
			ctx.lineTo(i * 12, 3);
			ctx.stroke();
		}
		ctx.fillRect(0, -2, 12, 2);
		ctx.fillRect(24, -2, 12, 2);
		ctx.restore();
	}

	function drawWeatherFronts(ctx: CanvasRenderingContext2D) {
		const drift = ((time * (reduced ? 0 : 7) + scroll * 0.3) % (w + 240)) - 120;
		const clear = 1 - Math.max(fogAmt, stormAmt);
		// A warm front high over the chart and a cold front behind it
		drawFront(
			ctx,
			drift,
			h * 0.16,
			w * 0.45,
			'warm',
			`rgba(163,74,58,${0.18 + 0.28 * clear + 0.12 * fogAmt})`,
			time * 12
		);
		drawFront(
			ctx,
			w - drift - w * 0.3,
			h * 0.24,
			w * 0.5,
			'cold',
			`rgba(47,93,138,${0.2 + 0.35 * stormAmt + 0.18 * clear})`,
			-time * 14
		);
		// Wind arrows, longer and steadier in a storm
		const angle = game.weather === 'storm' ? -1.15 : game.weather === 'fog' ? 2.7 : 0.35;
		const strength = game.weather === 'storm' ? 1 : game.weather === 'fog' ? 0.35 : 0.55;
		for (let i = 0; i < 3; i++) {
			const span = w + 80;
			const x = ((((i * 0.37 * w + time * (12 + i * 4)) % span) + span) % span) - 40;
			const y = h * (0.11 + i * 0.06);
			ctx.globalAlpha = 0.3 + 0.25 * strength;
			drawWindArrow(
				ctx,
				x,
				y,
				angle + Math.sin(time + i) * 0.15,
				strength,
				'#111111',
				time + i * 2
			);
			ctx.globalAlpha = 1;
		}
	}

	function drawRoute(ctx: CanvasRenderingContext2D) {
		ctx.save();
		ctx.lineCap = 'round';
		// The whole route as a dotted sailing line
		ctx.beginPath();
		for (let zone = 0; zone <= DISTANCE; zone += 0.25) {
			const point = routePoint(zone);
			if (zone === 0) ctx.moveTo(point.x, point.y);
			else ctx.lineTo(point.x, point.y);
		}
		ctx.strokeStyle = 'rgba(17,17,17,0.26)';
		ctx.lineWidth = 2;
		ctx.setLineDash([3, 5]);
		ctx.stroke();
		ctx.setLineDash([]);
		// The stretch already covered, in the task force's blue
		if (game.playerAt > 0) {
			ctx.beginPath();
			for (let zone = 0; zone <= game.playerAt; zone += 0.25) {
				const point = routePoint(zone);
				if (zone === 0) ctx.moveTo(point.x, point.y);
				else ctx.lineTo(point.x, point.y);
			}
			const end = routePoint(game.playerAt);
			ctx.lineTo(end.x, end.y);
			ctx.strokeStyle = '#2f5d8a';
			ctx.lineWidth = 2.4;
			ctx.stroke();
		}
		// Waypoints
		for (let zone = 0; zone <= DISTANCE; zone++) {
			const point = routePoint(zone);
			ctx.beginPath();
			ctx.arc(point.x, point.y, zone === DISTANCE ? 4 : 2.6, 0, Math.PI * 2);
			ctx.fillStyle = zone <= game.playerAt ? '#2f5d8a' : 'rgba(244,241,222,0.9)';
			ctx.strokeStyle = 'rgba(17,17,17,0.55)';
			ctx.lineWidth = 1;
			ctx.fill();
			ctx.stroke();
		}
		// Leg boundaries with a small pennant
		for (const zone of [4, 8]) {
			const point = routePoint(zone);
			ctx.strokeStyle = 'rgba(17,17,17,0.35)';
			ctx.setLineDash([2, 3]);
			ctx.beginPath();
			ctx.moveTo(point.x, point.y - 10);
			ctx.lineTo(point.x, point.y + 10);
			ctx.stroke();
			ctx.setLineDash([]);
			ctx.beginPath();
			ctx.moveTo(point.x, point.y - 17);
			ctx.lineTo(point.x + 8, point.y - 14);
			ctx.lineTo(point.x, point.y - 11);
			ctx.closePath();
			ctx.fillStyle = '#e5484d';
			ctx.fill();
			ctx.strokeStyle = '#111111';
			ctx.lineWidth = 1;
			ctx.stroke();
		}
		// Arrowheads pointing the way
		for (const zone of [3, 6, 9]) {
			const point = routePoint(zone);
			ctx.save();
			ctx.translate(point.x, point.y);
			ctx.rotate(routeAngle(zone));
			ctx.beginPath();
			ctx.moveTo(4, 0);
			ctx.lineTo(-3, -3.2);
			ctx.lineTo(-3, 3.2);
			ctx.closePath();
			ctx.fillStyle = 'rgba(17,17,17,0.3)';
			ctx.fill();
			ctx.restore();
		}
		ctx.restore();
	}

	function drawZoneItems(ctx: CanvasRenderingContext2D) {
		const u = unit();
		for (let zone = 1; zone < DISTANCE; zone++) {
			const kind = game.zones[zone];
			if (!kind || zone <= game.playerAt) continue;
			const point = routePoint(zone);
			// Alternate above and below the route so the tokens stay readable
			const side = zone % 2 === 0 ? -1 : 1;
			const y = point.y + side * 26 + waveAt(point.x) * 0.5;
			if (game.weather === 'fog' && zone - game.playerAt > 2) {
				drawUnknown(ctx, point.x, y - 6, u);
			} else {
				drawZoneItem(ctx, kind, point.x, y, u * 0.9, time + zone);
			}
		}
	}

	function drawWeather(ctx: CanvasRenderingContext2D) {
		if (fogAmt > 0.02) {
			ctx.fillStyle = `rgba(226,230,232,${fogAmt * 0.3})`;
			ctx.fillRect(0, 0, w, h);
			for (let i = 0; i < 4; i++) {
				const span = w + 240;
				const cx = (((((i * span) / 4 + time * 9 + scroll * 0.4) % span) + span) % span) - 120;
				const cy = h * (0.12 + i * 0.22);
				const gradient = ctx.createRadialGradient(cx, cy, 4, cx, cy, 120);
				gradient.addColorStop(0, `rgba(236,239,240,${fogAmt * 0.55})`);
				gradient.addColorStop(1, 'rgba(236,239,240,0)');
				ctx.fillStyle = gradient;
				ctx.fillRect(cx - 120, cy - 60, 240, 120);
			}
		}
		if (stormAmt > 0.02) {
			ctx.fillStyle = `rgba(18,28,38,${stormAmt * 0.32})`;
			ctx.fillRect(0, 0, w, h);
		}
	}

	function drawBanner(ctx: CanvasRenderingContext2D) {
		if (!banner) return;
		const slide = easeOutCubic(banner.age / 0.35);
		const fade = banner.age > 1.6 ? Math.max(0, (2 - banner.age) / 0.4) : 1;
		const bw = Math.min(w - 24, 250);
		const x = reduced ? (w - bw) / 2 : -bw + slide * ((w + bw) / 2);
		ctx.save();
		ctx.globalAlpha = fade;
		ctx.fillStyle = '#f4f1de';
		ctx.strokeStyle = '#111111';
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.rect(x, h * 0.08, bw, 28);
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = '#111111';
		ctx.font = '800 13px system-ui, sans-serif';
		ctx.textAlign = 'center';
		ctx.fillText(banner.text, x + bw / 2, h * 0.08 + 18, bw - 12);
		ctx.restore();
	}

	// ----- Events from the rules -----

	function burst(x: number, y: number, count: number, colors: string[], speed: number) {
		const n = reduced ? Math.ceil(count / 3) : count;
		for (let i = 0; i < n; i++) {
			const angle = Math.random() * Math.PI * 2;
			const v = speed * (0.3 + Math.random());
			sparks.spawn({
				x,
				y,
				vx: Math.cos(angle) * v,
				vy: Math.sin(angle) * v - speed * 0.4,
				life: 0.5 + Math.random() * 0.5,
				size: 1.5 + Math.random() * 2.2,
				grow: -1.5,
				gravity: 260,
				drag: 1.2,
				color: colors[i % colors.length]
			});
		}
	}

	function splash(x: number, y: number, count: number) {
		const n = reduced ? Math.ceil(count / 3) : count;
		for (let i = 0; i < n; i++) {
			sparks.spawn({
				x: x + (Math.random() - 0.5) * 8,
				y,
				vx: (Math.random() - 0.5) * 50,
				vy: -90 - Math.random() * 90,
				life: 0.8,
				size: 2 + Math.random() * 1.6,
				grow: -1.2,
				gravity: 300,
				drag: 0.4,
				color: '#e8f4f8',
				kind: 'spray'
			});
		}
	}

	function ring(x: number, y: number, color: string) {
		sparks.spawn({ x, y, life: 0.7, size: 3, grow: 40, color, kind: 'ring' });
	}

	/** How long the ship needs to get to a zone, so a blast lands as it passes */
	function delayTo(zone: number): number {
		return reduced ? 0 : Math.min(0.9, Math.max(0, (zoneX(zone) - player.x) / 170));
	}

	function onEvents(events: FalklandsEvent[]) {
		const u = unit();
		for (const event of events) {
			switch (event.type) {
				case 'move':
					if (event.speed === 'flank') player.vx += 40;
					break;
				case 'hit': {
					const x = zoneX(event.zone);
					const y = tokenY('player', event.zone);
					later.push({
						at: delayTo(event.zone),
						run: () => {
							if (event.hazard === 'raid') {
								for (let i = 0; i < 6; i++) {
									sparks.spawn({
										x,
										y: y - 60 + i * 9,
										vy: 120,
										life: 0.25,
										size: 2,
										color: '#ffd06b'
									});
								}
							}
							burst(x, y, 22, ['#ffb347', '#ff6b3d', '#ffe9a3'], 150);
							splash(x, y, 10);
							for (let i = 0; i < 6; i++) {
								sparks.spawn({
									x,
									y,
									vx: (Math.random() - 0.5) * 40,
									vy: -30 - Math.random() * 20,
									life: 1,
									size: 3,
									grow: 6,
									drag: 0.8,
									color: '#333333',
									kind: 'smoke'
								});
							}
							shake = Math.max(shake, 7 + event.damage * 0.25);
							hitFlash = 1;
							player.flash = 1;
							player.vy += 90;
							player.va += (Math.random() - 0.5) * 5;
							popups.add(
								player.x,
								y - 26 * u,
								m.falklands_pop_hit({ damage: event.damage }),
								'#ff8a7e',
								16
							);
							popups.add(x, y - 44 * u, hazardText(event.hazard), '#f4f1de', 11);
						}
					});
					break;
				}
				case 'chaff': {
					const x = zoneX(event.zone);
					const y = tokenY('player', event.zone);
					later.push({
						at: delayTo(event.zone),
						run: () => {
							for (let i = 0; i < 16; i++) {
								sparks.spawn({
									x,
									y: y - 20 * u,
									vx: (Math.random() - 0.5) * 120,
									vy: (Math.random() - 0.6) * 60,
									life: 1,
									size: 1.5,
									drag: 2.2,
									gravity: 40,
									color: '#ffffff'
								});
							}
							popups.add(x, y - 34 * u, m.falklands_pop_chaff(), '#e8f4f8', 15);
						}
					});
					break;
				}
				case 'swept': {
					const x = zoneX(event.zone);
					const y = tokenY('player', event.zone);
					later.push({
						at: delayTo(event.zone),
						run: () => {
							ring(x, y + 6, '#e8f4f8');
							splash(x, y, 5);
							popups.add(x, y - 28 * u, m.falklands_pop_swept(), '#9fe3f2', 13);
						}
					});
					break;
				}
				case 'pickup': {
					const x = zoneX(event.zone);
					const y = tokenY('player', event.zone);
					later.push({
						at: delayTo(event.zone),
						run: () => {
							burst(x, y - 8, 14, ['#ffe27a', '#ffffff', '#8fd19e'], 90);
							ring(x, y + 4, '#ffe27a');
							const text =
								event.kind === 'tanker'
									? m.falklands_pop_fuel({ fuel: event.amount })
									: event.kind === 'repair'
										? m.falklands_pop_repair({ hull: event.amount })
										: event.kind === 'chaff'
											? m.falklands_pop_chaff_get()
											: m.falklands_pop_intel();
							popups.add(x, y - 30 * u, text, '#8fd19e', 14);
						}
					});
					break;
				}
				case 'combo':
					later.push({
						at: reduced ? 0 : 0.5,
						run: () => {
							popups.add(
								player.x,
								lane('player') - 46 * u,
								m.falklands_pop_streak({ points: event.points }),
								'#ffd06b',
								13 + Math.min(5, event.streak)
							);
							for (let i = 0; i < 6; i++) {
								sparks.spawn({
									x: player.x,
									y: lane('player') - 34 * u,
									vx: (Math.random() - 0.5) * 80,
									vy: -40 - Math.random() * 40,
									life: 0.6,
									size: 2,
									gravity: 200,
									color: '#ffd06b'
								});
							}
						}
					});
					break;
				case 'leg':
					banner = { text: m.falklands_leg_banner({ name: legText(event.leg) }), age: 0 };
					break;
				case 'repair':
					for (let i = 0; i < 12; i++) {
						sparks.spawn({
							x: player.x + (Math.random() - 0.5) * 14,
							y: player.y - 8 * u,
							vx: (Math.random() - 0.5) * 90,
							vy: -60 - Math.random() * 60,
							life: 0.5,
							size: 1.6,
							gravity: 300,
							color: '#ffe9a3'
						});
					}
					popups.add(
						player.x,
						player.y - 28 * u,
						m.falklands_pop_repair({ hull: event.gain }),
						'#8fd19e',
						14
					);
					break;
				case 'talk':
					popups.add(player.x, player.y - 26 * u, '...', '#f4f1de', 18);
					break;
				case 'win':
					flag = 'player';
					burst(
						zoneX(DISTANCE),
						horizon() + 4,
						40,
						['#f0c040', '#2f5d8a', '#ffffff', '#e5484d'],
						190
					);
					shake = Math.max(shake, 4);
					break;
				case 'peace':
					flag = null;
					burst(player.x, player.y - 20, 30, ['#ffffff', '#e8f4f8', '#8fd19e'], 120);
					break;
				case 'lose':
					if (event.outcome === 'enemy') flag = 'enemy';
					if (event.outcome === 'sunk') {
						burst(player.x, player.y, 34, ['#ffb347', '#ff6b3d', '#444444'], 190);
						splash(player.x, player.y, 14);
						shake = Math.max(shake, 14);
					}
					break;
			}
		}
		wake();
	}
</script>

<canvas
	bind:this={canvas}
	class="block h-52 w-full touch-none rounded-md border-3 border-ink sm:h-64"
	aria-hidden="true"
></canvas>
