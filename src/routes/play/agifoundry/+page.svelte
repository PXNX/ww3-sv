<!--
	AGI Foundry: a top-down lab defence. The canvas draws the arena, the player, the GPU crates,
	the buildings and the saboteurs; the HUD shows the economy, and the palette spends GPUs on
	buildings. Everything that changes rules lives in the store and the pure engine.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import Confetti from '#lib/components/Confetti.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import {
		COSTS,
		LAB,
		SIZE,
		MELEE_RANGE,
		agiCost,
		type BuildKind,
		type FoundryEvent
	} from '#lib/game/agifoundry/foundry.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { AgiFoundryGame } from '#lib/stores/agiFoundryGame.svelte.js';
	import IconBrain from '~icons/lucide/brain';
	import IconHammer from '~icons/lucide/hammer';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconRotate from '~icons/lucide/rotate-ccw';
	import IconServer from '~icons/lucide/server';
	import IconSwords from '~icons/lucide/swords';
	import IconShield from '~icons/lucide/shield';
	import IconZap from '~icons/lucide/zap';
	import { tutorialSteps } from './tutorial.js';

	const game = new AgiFoundryGame();
	const modeName = m.mode_agifoundry_name();
	onDestroy(() => game.destroy());

	let showTutorial = $state(false);
	let canvas: HTMLCanvasElement | undefined = $state();
	let wrap: HTMLDivElement | undefined = $state();
	let raf: number | null = null;
	let lastFrame = 0;
	let buildKind = $state<BuildKind | null>(null);

	const PALETTE = [
		{ kind: 'wall' as const, icon: IconHammer, label: m.agifoundry_build_wall },
		{ kind: 'turret' as const, icon: IconShield, label: m.agifoundry_build_turret },
		{ kind: 'datacenter' as const, icon: IconServer, label: m.agifoundry_build_datacenter }
	];

	interface Trace {
		from: { x: number; y: number };
		to: { x: number; y: number };
		life: number;
		max: number;
	}
	interface Spark {
		x: number;
		y: number;
		vx: number;
		vy: number;
		life: number;
		max: number;
		color: string;
	}
	interface FloatText {
		x: number;
		y: number;
		text: string;
		life: number;
		max: number;
		color: string;
	}
	let traces: Trace[] = [];
	let sparks: Spark[] = [];
	let floats: FloatText[] = [];
	let shakeMs = 0;
	let flashMs = 0;
	let waveBanner = $state<{ wave: number; key: number } | null>(null);
	let waveTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(waveTimer));

	onMount(() => {
		game.loadBest();
		showTutorial = firstPlay('agifoundry');
		if (import.meta.env.DEV)
			(window as unknown as { __ww3_agifoundry?: AgiFoundryGame }).__ww3_agifoundry = game;
		raf = requestAnimationFrame(drawLoop);
		return () => {
			if (raf !== null) cancelAnimationFrame(raf);
		};
	});

	const running = $derived(game.status === 'playing' || game.status === 'paused');

	function newGame() {
		buildKind = null;
		game.start();
	}

	function openHelp() {
		game.pause();
		showTutorial = true;
	}

	function pickBuild(kind: BuildKind) {
		buildKind = buildKind === kind ? null : kind;
	}

	function sendKey(event: KeyboardEvent, down: boolean) {
		if (game.status !== 'playing') return;
		const key = event.key;
		const dx =
			key === 'ArrowLeft' || key === 'a' || key === 'A'
				? -1
				: key === 'ArrowRight' || key === 'd' || key === 'D'
					? 1
					: 0;
		const dy =
			key === 'ArrowUp' || key === 'w' || key === 'W'
				? -1
				: key === 'ArrowDown' || key === 's' || key === 'S'
					? 1
					: 0;
		if (dx === 0 && dy === 0) {
			if (down && key === 'Escape') buildKind = null;
			return;
		}
		event.preventDefault();
		if (!down) {
			game.release();
			return;
		}
		game.press(dx, dy);
	}

	function onKeyDown(event: KeyboardEvent) {
		if (showTutorial) return;
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		if (event.key === 'p' || event.key === 'P') {
			if (running) game.togglePause();
			return;
		}
		if (event.key === ' ') {
			event.preventDefault();
			game.attack();
			return;
		}
		sendKey(event, true);
	}

	function onKeyUp(event: KeyboardEvent) {
		sendKey(event, false);
	}

	function onCanvasPointer(event: PointerEvent) {
		const c = canvas;
		if (!c || game.status !== 'playing') return;
		const rect = c.getBoundingClientRect();
		const x = ((event.clientX - rect.left) / rect.width) * SIZE;
		const y = ((event.clientY - rect.top) / rect.height) * SIZE;
		if (buildKind) {
			if (game.build(buildKind, Math.floor(x), Math.floor(y))) buildKind = null;
			return;
		}
		// A tap on a saboteur within reach swings at it; anywhere else walks you there
		const state = game.state;
		const nearest = state?.enemies
			.map((enemy) => ({ enemy, distance: Math.hypot(enemy.x - x, enemy.y - y) }))
			.filter(
				({ enemy, distance }) =>
					distance < 0.8 &&
					Math.hypot(enemy.x - state.player.x, enemy.y - state.player.y) <= MELEE_RANGE
			)
			.sort((a, b) => a.distance - b.distance)[0];
		if (nearest) {
			game.attack();
			return;
		}
		game.pointAt(x, y);
	}

	function handleEvents(events: FoundryEvent[]) {
		for (const event of events) {
			switch (event.kind) {
				case 'shot':
					traces.push({ from: event.from, to: event.to, life: 180, max: 180 });
					break;
				case 'kill':
					for (let i = 0; i < 6; i++) {
						const enemy = game.state?.enemies[0];
						sparks.push({
							x: (enemy?.x ?? 4.5) + (Math.random() - 0.5) * 0.8,
							y: (enemy?.y ?? 4.5) + (Math.random() - 0.5) * 0.8,
							vx: (Math.random() - 0.5) * 3,
							vy: (Math.random() - 0.5) * 3,
							life: 300 + Math.random() * 250,
							max: 550,
							color: Math.random() < 0.5 ? '#f5c83a' : '#d94f4f'
						});
					}
					break;
				case 'collect':
					floats.push({
						x: game.state?.player.x ?? 4.5,
						y: (game.state?.player.y ?? 4.5) - 0.4,
						text: `+${event.amount}`,
						life: 700,
						max: 700,
						color: '#8ee06a'
					});
					break;
				case 'deliver':
					floats.push({
						x: (LAB.x0 + LAB.x1 + 1) / 2,
						y: LAB.y0 - 0.3,
						text: `+${event.amount}`,
						life: 800,
						max: 800,
						color: '#f5c83a'
					});
					break;
				case 'agi':
					floats.push({
						x: SIZE / 2,
						y: SIZE / 2,
						text: `AGI ${event.level}`,
						life: 1200,
						max: 1200,
						color: '#8ecae6'
					});
					shakeMs = Math.max(shakeMs, 260);
					break;
				case 'hurt':
					flashMs = 320;
					shakeMs = Math.max(shakeMs, 300);
					break;
				case 'wall-broken':
					shakeMs = Math.max(shakeMs, 140);
					break;
				case 'boss':
					flashMs = 420;
					shakeMs = Math.max(shakeMs, 320);
					break;
				case 'boss-down':
					shakeMs = Math.max(shakeMs, 260);
					for (let i = 0; i < 16; i++) {
						sparks.push({
							x: SIZE / 2,
							y: 1,
							vx: (Math.random() - 0.5) * 5,
							vy: (Math.random() - 0.5) * 5,
							life: 400 + Math.random() * 350,
							max: 750,
							color: Math.random() < 0.5 ? '#f5c83a' : '#ffffff'
						});
					}
					break;
				case 'wave': {
					const wave = event.wave;
					waveBanner = { wave, key: (waveBanner?.key ?? 0) + 1 };
					clearTimeout(waveTimer);
					waveTimer = setTimeout(() => (waveBanner = null), 1600);
					break;
				}
				default:
					break;
			}
		}
	}

	function drawLoop() {
		draw();
		raf = requestAnimationFrame(drawLoop);
	}

	function draw() {
		const c = canvas;
		const w = wrap;
		if (!c || !w) return;
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		const cssW = w.clientWidth;
		const cssH = w.clientHeight;
		if (c.width !== Math.floor(cssW * dpr) || c.height !== Math.floor(cssH * dpr)) {
			c.width = Math.floor(cssW * dpr);
			c.height = Math.floor(cssH * dpr);
		}
		const ctx = c.getContext('2d');
		if (!ctx) return;
		const now = performance.now();
		const dt = lastFrame ? Math.min(50, now - lastFrame) : 16;
		lastFrame = now;

		if (game.pending.length > 0) {
			handleEvents(game.pending);
			game.pending = [];
		}
		traces = traces.filter((trace) => (trace.life -= dt) > 0);
		sparks = sparks.filter((spark) => {
			spark.life -= dt;
			spark.x += (spark.vx * dt) / 1000;
			spark.y += (spark.vy * dt) / 1000;
			spark.vy += (6 * dt) / 1000;
			return spark.life > 0;
		});
		floats = floats.filter((float) => {
			float.life -= dt;
			float.y -= (dt / 1000) * 0.8;
			return float.life > 0;
		});
		shakeMs = Math.max(0, shakeMs - dt);
		flashMs = Math.max(0, flashMs - dt);

		const scale = cssW / SIZE;
		const shake = shakeMs > 0 ? (shakeMs / 300) * 3 : 0;
		ctx.setTransform(
			dpr,
			0,
			0,
			dpr,
			(Math.random() - 0.5) * shake * dpr,
			(Math.random() - 0.5) * shake * dpr
		);
		ctx.clearRect(-10, -10, cssW + 20, cssH + 20);

		// The arena floor: warm sand with a soft checker so the grid reads without lines
		for (let row = 0; row < SIZE; row++) {
			for (let col = 0; col < SIZE; col++) {
				ctx.fillStyle = (row + col) % 2 === 0 ? '#c9b878' : '#c2b06e';
				ctx.fillRect(col * scale, row * scale, scale + 0.5, scale + 0.5);
			}
		}
		// The fence around the compound, like the pen in the settlement games
		ctx.strokeStyle = '#7a5a33';
		ctx.lineWidth = Math.max(3, scale * 0.14);
		ctx.strokeRect(2, 2, cssW - 4, cssH - 4);

		const state = game.state;
		if (state) {
			// The lab: a 3x2 chip building with a glowing core
			const labX = LAB.x0 * scale;
			const labY = LAB.y0 * scale;
			const labW = (LAB.x1 - LAB.x0 + 1) * scale;
			const labH = (LAB.y1 - LAB.y0 + 1) * scale;
			roundRect(ctx, labX + 6, labY + 6, labW - 12, labH - 12, 12);
			ctx.fillStyle = '#2d4a6b';
			ctx.fill();
			ctx.strokeStyle = '#111';
			ctx.lineWidth = 3;
			ctx.stroke();
			ctx.fillStyle = '#8ecae6';
			const pulse = 0.5 + 0.5 * Math.sin(now / 300);
			ctx.globalAlpha = 0.4 + pulse * 0.5;
			roundRect(ctx, labX + labW / 2 - 12, labY + labH / 2 - 12, 24, 24, 6);
			ctx.fill();
			ctx.globalAlpha = 1;
			// While the AGI is training, the lab glows and pulses like it is working
			if (state.training) {
				const glow = 0.5 + 0.5 * Math.sin(now / 180);
				ctx.strokeStyle = `rgba(142, 202, 230, ${0.45 + glow * 0.5})`;
				ctx.lineWidth = 3;
				roundRect(
					ctx,
					labX - 2 - glow * 3,
					labY - 2 - glow * 3,
					labW + 4 + glow * 6,
					labH + 4 + glow * 6,
					14
				);
				ctx.stroke();
			}
			ctx.fillStyle = '#e8e1bc';
			ctx.font = `bold ${Math.max(9, scale * 0.24)}px system-ui, sans-serif`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillText('LAB', labX + labW / 2, labY + labH - scale * 0.3);

			// Crates: Nvidia's deliveries, a green chip
			for (const crate of state.crates) {
				const cx = (crate.x + 0.5) * scale;
				const cy = (crate.y + 0.5) * scale;
				const bob = Math.sin(now / 250 + crate.id) * 1.5;
				roundRect(ctx, cx - scale * 0.28, cy - scale * 0.28 + bob, scale * 0.56, scale * 0.56, 5);
				ctx.fillStyle = '#54b04a';
				ctx.fill();
				ctx.strokeStyle = '#12300f';
				ctx.lineWidth = 2;
				ctx.stroke();
				ctx.fillStyle = '#d9f5c8';
				ctx.font = `bold ${Math.max(7, scale * 0.18)}px system-ui, sans-serif`;
				ctx.fillText('GPU', cx, cy + bob + 1);
			}

			// Buildings
			for (const building of state.buildings) {
				const bx = building.x * scale;
				const by = building.y * scale;
				if (building.kind === 'wall') {
					roundRect(ctx, bx + 3, by + 3, scale - 6, scale - 6, 4);
					ctx.fillStyle = '#9c6b3f';
					ctx.fill();
					ctx.strokeStyle = '#3b2412';
					ctx.lineWidth = 2;
					ctx.stroke();
					ctx.strokeStyle = '#6b4526';
					ctx.beginPath();
					ctx.moveTo(bx + 3, by + scale * 0.5);
					ctx.lineTo(bx + scale - 3, by + scale * 0.5);
					ctx.stroke();
				} else if (building.kind === 'turret') {
					ctx.beginPath();
					ctx.arc(bx + scale / 2, by + scale / 2, scale * 0.32, 0, Math.PI * 2);
					ctx.fillStyle = '#4b5563';
					ctx.fill();
					ctx.strokeStyle = '#111';
					ctx.lineWidth = 2;
					ctx.stroke();
					ctx.fillStyle = '#9ca3af';
					ctx.fillRect(bx + scale / 2 - 2, by + scale / 2 - scale * 0.4, 4, scale * 0.4);
				} else {
					roundRect(ctx, bx + 4, by + 4, scale - 8, scale - 8, 5);
					ctx.fillStyle = '#3b82f6';
					ctx.fill();
					ctx.strokeStyle = '#111';
					ctx.lineWidth = 2;
					ctx.stroke();
					// blinking server lights
					for (let i = 0; i < 3; i++) {
						ctx.fillStyle =
							(Math.floor(now / 300) + i + building.id) % 3 === 0 ? '#a7f3d0' : '#1e3a8a';
						ctx.fillRect(
							bx + scale * 0.25,
							by + scale * 0.25 + i * scale * 0.18,
							scale * 0.12,
							scale * 0.1
						);
					}
				}
				// damage crack
				const maxHp = building.kind === 'wall' ? 60 : 40;
				if (building.hp < maxHp) {
					ctx.globalAlpha = 0.6;
					ctx.strokeStyle = '#7f1d1d';
					ctx.lineWidth = 1.5;
					ctx.beginPath();
					ctx.moveTo(bx + scale * 0.2, by + scale * 0.2);
					ctx.lineTo(bx + scale * 0.5, by + scale * 0.55);
					ctx.lineTo(bx + scale * 0.35, by + scale * 0.8);
					ctx.stroke();
					ctx.globalAlpha = 1;
				}
			}

			// Enemies: saboteurs, fast runners and heavy brutes
			for (const enemy of state.enemies) {
				const ex = enemy.x * scale;
				const ey = enemy.y * scale;
				const size =
					scale * (enemy.kind === 'brute' ? 0.46 : enemy.kind === 'runner' ? 0.28 : 0.34);
				ctx.fillStyle =
					enemy.kind === 'brute' ? '#8a2f2f' : enemy.kind === 'runner' ? '#e0602f' : '#d94f4f';
				roundRect(ctx, ex - size / 2, ey - size / 2, size, size, 4);
				ctx.fill();
				ctx.strokeStyle = '#3b0d0d';
				ctx.lineWidth = 2;
				ctx.stroke();
				ctx.fillStyle = '#ffd6d6';
				ctx.beginPath();
				ctx.arc(ex, ey - size * 0.55, size * 0.26, 0, Math.PI * 2);
				ctx.fill();
				// hp bar
				ctx.fillStyle = '#3b0d0d';
				ctx.fillRect(ex - size / 2, ey - size * 1.05, size, 3);
				ctx.fillStyle = '#f5c83a';
				ctx.fillRect(
					ex - size / 2,
					ey - size * 1.05,
					size * Math.max(0, enemy.hp / enemy.maxHp),
					3
				);
			}

			// The player: a yellow worker with a hard hat and what they carry
			const px = state.player.x * scale;
			const py = state.player.y * scale;
			const ps = scale * 0.3;
			ctx.fillStyle = '#f5c83a';
			roundRect(ctx, px - ps / 2, py - ps / 2, ps, ps * 1.1, 4);
			ctx.fill();
			ctx.strokeStyle = '#111';
			ctx.lineWidth = 2;
			ctx.stroke();
			ctx.fillStyle = '#f2d6b3';
			ctx.beginPath();
			ctx.arc(px, py - ps * 0.7, ps * 0.3, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = '#e8a33a';
			ctx.beginPath();
			ctx.arc(px, py - ps * 0.8, ps * 0.34, Math.PI, 0);
			ctx.fill();
			if (state.player.carrying > 0) {
				ctx.fillStyle = '#54b04a';
				roundRect(ctx, px + ps * 0.4, py - ps * 0.9, ps * 0.7, ps * 0.7, 3);
				ctx.fill();
				ctx.strokeStyle = '#12300f';
				ctx.lineWidth = 1.5;
				ctx.stroke();
				ctx.fillStyle = '#d9f5c8';
				ctx.font = `bold ${Math.max(7, scale * 0.14)}px system-ui, sans-serif`;
				ctx.fillText(String(state.player.carrying), px + ps * 0.75, py - ps * 0.55);
			}
			// The swing: a quick hammer arc while the attack animation lasts
			if (state.player.swingMs > 300) {
				const px = state.player.x * scale;
				const py = state.player.y * scale;
				ctx.save();
				ctx.strokeStyle = '#f5f1e6';
				ctx.lineWidth = 3;
				ctx.beginPath();
				ctx.arc(px, py, scale * 0.55, -Math.PI / 2, Math.PI / 3);
				ctx.stroke();
				ctx.fillStyle = '#f5c83a';
				ctx.beginPath();
				ctx.arc(
					px + Math.cos(Math.PI / 5) * scale * 0.55,
					py + Math.sin(Math.PI / 5) * scale * 0.55,
					5,
					0,
					Math.PI * 2
				);
				ctx.fill();
				ctx.restore();
			}
		}

		// Tracers
		for (const trace of traces) {
			ctx.globalAlpha = trace.life / trace.max;
			ctx.strokeStyle = '#ffd25a';
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.moveTo(trace.from.x * scale, trace.from.y * scale);
			ctx.lineTo(trace.to.x * scale, trace.to.y * scale);
			ctx.stroke();
			ctx.globalAlpha = 1;
		}
		// Sparks
		for (const spark of sparks) {
			ctx.globalAlpha = Math.max(0, spark.life / spark.max);
			ctx.fillStyle = spark.color;
			ctx.beginPath();
			ctx.arc(spark.x * scale, spark.y * scale, 2.4, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.globalAlpha = 1;
		// Floating texts
		for (const float of floats) {
			ctx.globalAlpha = Math.max(0, float.life / float.max);
			ctx.fillStyle = float.color;
			ctx.strokeStyle = '#111';
			ctx.lineWidth = 3;
			ctx.font = `bold ${Math.max(12, scale * 0.3)}px system-ui, sans-serif`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.strokeText(float.text, float.x * scale, float.y * scale);
			ctx.fillText(float.text, float.x * scale, float.y * scale);
		}
		ctx.globalAlpha = 1;

		if (flashMs > 0) {
			ctx.fillStyle = `rgba(229, 72, 77, ${(flashMs / 320) * 0.35})`;
			ctx.fillRect(0, 0, cssW, cssH);
		}
	}

	function roundRect(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		w: number,
		h: number,
		r: number
	) {
		ctx.beginPath();
		ctx.moveTo(x + r, y);
		ctx.arcTo(x + w, y, x + w, y + h, r);
		ctx.arcTo(x + w, y + h, x, y + h, r);
		ctx.arcTo(x, y + h, x, y, r);
		ctx.arcTo(x, y, x + w, y, r);
		ctx.closePath();
	}
</script>

<svelte:window onkeydown={onKeyDown} onkeyup={onKeyUp} />

<GameShell
	title={modeName}
	score={game.score}
	best={game.best}
	confirmLeave={running}
	onQuit={() => game.forfeit()}
>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.agifoundry_help_button()}
			onclick={openHelp}
		>
			<IconBrain class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.agifoundry_help_button()}</span>
		</button>
		{#if running}
			<button
				type="button"
				class="btn-chunky px-2 py-1 text-sm sm:px-3"
				aria-label={game.status === 'paused' ? m.game_resume() : m.game_pause()}
				onclick={() => game.togglePause()}
			>
				{#if game.status === 'paused'}<IconPlay class="size-4" aria-hidden="true" /><span
						class="hidden sm:inline">{m.game_resume()}</span
					>{:else}<IconPause class="size-4" aria-hidden="true" /><span class="hidden sm:inline"
						>{m.game_pause()}</span
					>{/if}
			</button>
		{/if}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.agifoundry_new_game()}
			onclick={newGame}
		>
			<IconRotate class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.agifoundry_new_game()}</span>
		</button>
	{/snippet}

	<div class="mx-auto flex w-full max-w-md flex-col gap-2">
		{#if game.status === 'ready'}
			<div
				class="flex flex-col items-center justify-center gap-4 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper p-8 text-center"
			>
				<h2 class="text-xl font-bold">{m.agifoundry_start_title()}</h2>
				<p class="text-sm leading-relaxed opacity-80">{m.agifoundry_start_body()}</p>
				<button
					type="button"
					class="btn-chunky bg-explosion-yellow px-6 py-2 font-display text-lg font-bold shadow-[3px_3px_0_var(--color-ink)]"
					onclick={newGame}>{m.agifoundry_start_button()}</button
				>
			</div>
		{:else}
			<!-- The economy strip -->
			<div
				class="flex w-full items-center justify-between gap-1 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-2 py-1 font-display text-xs font-bold shadow-[3px_3px_0_var(--color-ink)] sm:text-sm"
			>
				<span class="inline-flex items-center gap-1 text-tie-red"
					><IconZap class="size-4" aria-hidden="true" />{game.gpu}</span
				>
				<span class="inline-flex items-center gap-1 text-flag-blue"
					><IconServer class="size-4" aria-hidden="true" />{game.compute < 10
						? game.compute.toFixed(1)
						: Math.floor(game.compute)}</span
				>
				<span class="inline-flex items-center gap-1"
					><IconBrain class="size-4" aria-hidden="true" />AGI {game.agiLevel}</span
				>
				<span class="inline-flex items-center gap-1 tabular-nums" class:opacity-40={game.wave === 0}
					><IconSwords class="size-4" aria-hidden="true" />{game.wave}</span
				>
				<span class="inline-flex items-center gap-1 {game.wave > 0 ? 'text-tie-red' : ''}"
					><IconShield class="size-4" aria-hidden="true" />{game.integrity}</span
				>
			</div>

			<div
				data-tutorial="field"
				class="relative overflow-hidden rounded-[12px_6px_14px_8px] border-3 border-ink shadow-[3px_3px_0_var(--color-ink)]"
				bind:this={wrap}
			>
				<canvas
					bind:this={canvas}
					class="block aspect-square w-full touch-none"
					aria-label={modeName}
					onpointerdown={onCanvasPointer}
				></canvas>
				{#if game.status === 'paused'}
					<div
						class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink/55 text-paper"
					>
						<p class="font-display text-2xl font-bold">{m.game_paused()}</p>
						<button
							type="button"
							class="btn-chunky bg-explosion-yellow px-6 py-2 font-display font-bold text-ink"
							onclick={() => game.resume()}>{m.game_resume()}</button
						>
					</div>
				{/if}
			</div>

			{#if waveBanner}
				{#key waveBanner.key}
					<div
						class="wave-banner pointer-events-none absolute inset-x-0 top-[18%] z-10 text-center"
						aria-hidden="true"
					>
						<span
							class="inline-block rounded-lg border-3 border-ink bg-tie-red px-4 py-1 font-display text-2xl font-bold text-paper shadow-[3px_3px_0_var(--color-ink)]"
						>
							{m.agifoundry_wave_banner({ wave: waveBanner.wave })}
						</span>
					</div>
				{/key}
			{/if}

			{#if game.celebrating}
				<div
					class="absolute inset-0 z-20 flex items-center justify-center overflow-hidden p-4"
					role="status"
				>
					<Confetti />
					<div
						class="sticker pop-in flex flex-col items-center gap-2 p-4 text-center"
						style:--tilt="-2deg"
					>
						<span class="agi-badge">AGI</span>
						<h2 class="text-2xl font-bold">{m.agifoundry_agi_level({ level: game.agiLevel })}</h2>
						<button
							type="button"
							class="btn-chunky bg-explosion-yellow"
							onclick={() => game.dismissCelebration()}
						>
							{m.agifoundry_agi_continue()}
						</button>
					</div>
				</div>
			{/if}

			<!-- The AGI track: compute fills it while training -->
			<div class="flex items-center gap-2">
				<div
					class="h-4 flex-1 overflow-hidden rounded-full border-2 border-ink bg-ink/15"
					role="meter"
					aria-label={m.agifoundry_agi()}
					aria-valuemin={0}
					aria-valuemax={100}
					aria-valuenow={Math.round((game.agiProgress / agiCost(game.agiLevel)) * 100)}
				>
					<div
						class="agi-fill h-full bg-flag-blue"
						style:width="{Math.round((game.agiProgress / agiCost(game.agiLevel)) * 100)}%"
					></div>
				</div>
				<button
					type="button"
					class="btn-chunky px-3 py-1 text-sm"
					class:bg-explosion-yellow={game.training}
					class:train-on={game.training}
					disabled={game.status !== 'playing'}
					onclick={() => game.toggleTraining()}
				>
					{game.training ? m.agifoundry_train_stop() : m.agifoundry_train()}
				</button>
			</div>

			<!-- The build palette -->
			<div class="grid grid-cols-3 gap-2">
				{#each [{ kind: 'wall', icon: IconHammer }, { kind: 'turret', icon: IconShield }, { kind: 'datacenter', icon: IconServer }] as const as entry (entry.kind)}
					<button
						type="button"
						class="btn-chunky flex flex-col items-center gap-0.5 px-2 py-1.5 text-xs"
						class:bg-explosion-yellow={buildKind === entry.kind}
						disabled={game.status !== 'playing' || game.gpu < COSTS[entry.kind]}
						onclick={() => pickBuild(entry.kind)}
					>
						<entry.icon class="size-4" aria-hidden="true" />
						<span class="font-bold"
							>{entry.kind === 'wall'
								? m.agifoundry_build_wall()
								: entry.kind === 'turret'
									? m.agifoundry_build_turret()
									: m.agifoundry_build_datacenter()}</span
						>
						<span class="tabular-nums opacity-80">{COSTS[entry.kind]} GPU</span>
					</button>
				{/each}
			</div>
			{#if buildKind}
				<p class="min-h-5 text-center text-xs font-bold opacity-70" dir="auto">
					{m.agifoundry_place_hint()}
				</p>
			{/if}
		{/if}
	</div>
</GameShell>

<GameOverModal
	open={game.status === 'over'}
	score={game.score}
	mode="agifoundry"
	{modeName}
	isNewBest={game.isNewBest}
	title={m.agifoundry_gameover_title()}
	onRetry={() => game.start()}
>
	<dl class="grid grid-cols-3 gap-2 text-sm">
		<div class="flex flex-col items-center gap-1 rounded-md border-2 border-ink bg-sand p-2">
			<dt class="font-bold">{m.agifoundry_stat_agi()}</dt>
			<dd class="font-display text-2xl font-bold">{game.agiLevel}</dd>
		</div>
		<div class="flex flex-col items-center gap-1 rounded-md border-2 border-ink bg-sand p-2">
			<dt class="font-bold">{m.agifoundry_stat_wave()}</dt>
			<dd class="font-display text-2xl font-bold">{game.wave}</dd>
		</div>
		<div class="flex flex-col items-center gap-1 rounded-md border-2 border-ink bg-sand p-2">
			<dt class="font-bold">{m.agifoundry_stat_integrity()}</dt>
			<dd class="font-display text-2xl font-bold">{game.integrity}</dd>
		</div>
	</dl>
</GameOverModal>

<InteractiveTutorial
	open={showTutorial}
	title={m.agifoundry_tutorial_title()}
	steps={tutorialSteps()}
	closeLabel={m.agifoundry_tutorial_close()}
	onclose={() => (showTutorial = false)}
/>

<style>
	.agi-fill {
		transition: width 180ms ease-out;
	}
	.wave-banner {
		animation: wave-banner 1.6s ease-out forwards;
	}
	@keyframes wave-banner {
		0% {
			opacity: 0;
			transform: translateY(10px) scale(0.7);
		}
		18% {
			opacity: 1;
			transform: translateY(0) scale(1.08);
		}
		30% {
			transform: scale(1);
		}
		78% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translateY(-16px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.wave-banner {
			animation: none;
		}
	}
	.agi-badge {
		display: grid;
		place-items: center;
		width: 4.5rem;
		height: 4.5rem;
		border: 3px solid var(--color-ink);
		border-radius: 1rem 0.55rem 0.9rem 0.65rem;
		background: var(--color-flag-blue);
		color: var(--color-paper);
		font-family: var(--font-display, inherit);
		font-size: 1.35rem;
		font-weight: 800;
		box-shadow: 3px 3px 0 var(--color-ink);
		animation: agi-badge 1.4s ease-in-out infinite;
	}
	@keyframes agi-badge {
		50% {
			transform: rotate(-3deg) scale(1.05);
		}
	}
	.train-on {
		animation: train-on 1s ease-in-out infinite;
	}
	@keyframes train-on {
		50% {
			transform: translateY(-1px) scale(1.03);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.wave-banner {
			animation: wave-banner 1.6s ease-out forwards;
		}
		@keyframes wave-banner {
			0% {
				opacity: 0;
				transform: translateY(10px) scale(0.7);
			}
			18% {
				opacity: 1;
				transform: translateY(0) scale(1.08);
			}
			30% {
				transform: scale(1);
			}
			78% {
				opacity: 1;
			}
			100% {
				opacity: 0;
				transform: translateY(-16px);
			}
		}
		@media (prefers-reduced-motion: reduce) {
			.wave-banner {
				animation: none;
			}
		}
		.agi-badge {
			display: grid;
			place-items: center;
			width: 4.5rem;
			height: 4.5rem;
			border: 3px solid var(--color-ink);
			border-radius: 1rem 0.55rem 0.9rem 0.65rem;
			background: var(--color-flag-blue);
			color: var(--color-paper);
			font-family: var(--font-display, inherit);
			font-size: 1.35rem;
			font-weight: 800;
			box-shadow: 3px 3px 0 var(--color-ink);
			animation: agi-badge 1.4s ease-in-out infinite;
		}
		@keyframes agi-badge {
			50% {
				transform: rotate(-3deg) scale(1.05);
			}
		}
		.train-on {
			animation: none;
		}
	}
</style>
