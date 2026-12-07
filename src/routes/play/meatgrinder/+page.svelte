<!--
	Meat Grinder: 3-lane defense. Soviet soldiers march down, you send your soldiers up through
	gates that modify the batch. Defend the base, survive waves.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import {
		BASE_HP,
		BASE_Y,
		CONTACT_DIST,
		FIELD_HEIGHT,
		GATE_Y,
		LANES,
		UNIT_STATS,
		isPositiveGate,
		type Gate
	} from '#lib/game/meatgrinder/engine.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import { MeatGrinderGame } from '#lib/stores/meatgrinderGame.svelte.js';
	import IconHelp from '~icons/lucide/circle-help';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconRotate from '~icons/lucide/rotate-ccw';
	import { tutorialSteps } from './tutorial.js';

	const game = new MeatGrinderGame();
	const modeName = m.mode_meatgrinder_name();
	onDestroy(() => game.destroy());

	let showTutorial = $state(false);
	let canvas: HTMLCanvasElement | undefined = $state();
	let wrap: HTMLDivElement | undefined = $state();
	let raf: number | null = null;
	let particles: {
		x: number;
		y: number;
		vx: number;
		vy: number;
		life: number;
		max: number;
		color: string;
		r: number;
	}[] = [];
	let shakeMs = 0;
	let shakeX = 0;
	let shakeY = 0;
	let prevKills = 0;
	let prevBaseHp = BASE_HP;
	let prevWave = 1;
	let waveBannerMs = 0;
	let lastFrame = 0;
	let hurtCount = $state(0);
	let scorePop = $state<{ text: string; key: number } | null>(null);
	let scorePopKey = 0;

	onMount(() => {
		game.loadBest();
		showTutorial = firstPlay('meatgrinder');
		raf = requestAnimationFrame(drawLoop);
		return () => {
			if (raf !== null) cancelAnimationFrame(raf);
		};
	});

	const CONFIRM_MS = 3000;
	let confirmingRestart = $state(false);
	let confirmTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(confirmTimer));

	function newGame() {
		clearTimeout(confirmTimer);
		if (confirmingRestart || game.status === 'ready' || game.status === 'over') {
			confirmingRestart = false;
			game.start();
			return;
		}
		confirmingRestart = true;
		confirmTimer = setTimeout(() => (confirmingRestart = false), CONFIRM_MS);
	}

	const running = $derived(game.status === 'playing' || game.status === 'paused');

	function openHelp() {
		game.pause();
		showTutorial = true;
	}

	function compact(n: number): string {
		if (n < 1000) return String(n);
		return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0)}k`;
	}

	function gateText(g: Gate): string {
		return g.kind === 'add'
			? `+${g.amount}`
			: g.kind === 'subtract'
				? `-${g.amount}`
				: g.kind === 'multiply'
					? `×${g.amount}`
					: `÷${g.amount}`;
	}

	function sendLane(lane: number) {
		if (game.status !== 'playing' || game.ready <= 0) return;
		const w = wrap;
		if (w) {
			const cssW = w.clientWidth;
			const cssH = w.clientHeight;
			const pad = 10;
			const laneW = (cssW - pad * 2) / LANES;
			const x = pad + lane * laneW + laneW / 2;
			const y = (GATE_Y / FIELD_HEIGHT) * cssH;
			for (let i = 0; i < 14; i++) {
				particles.push({
					x,
					y,
					vx: (Math.random() - 0.5) * 90,
					vy: -30 - Math.random() * 80,
					life: 350 + Math.random() * 250,
					max: 350 + Math.random() * 250,
					color: Math.random() < 0.5 ? '#4fa8d8' : '#f5f1e6',
					r: 1.5 + Math.random() * 2.5
				});
			}
		}
		game.sendLane(lane);
	}

	function onKeyDown(event: KeyboardEvent) {
		if (showTutorial || event.altKey || event.ctrlKey || event.metaKey) return;
		if (event.key === 'p' || event.key === 'Escape') {
			if (game.status === 'playing' || game.status === 'paused') {
				event.preventDefault();
				game.togglePause();
			}
			return;
		}
		if (game.status !== 'playing') return;
		const map: Record<string, number> = {
			'1': 0,
			'2': 1,
			'3': 2,
			a: 0,
			s: 1,
			d: 2,
			ArrowLeft: 0,
			ArrowDown: 1,
			ArrowRight: 2
		};
		const lane = map[event.key];
		if (lane !== undefined) {
			event.preventDefault();
			sendLane(lane);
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

		// juice: detect state changes
		if (game.status === 'ready') {
			prevKills = game.kills;
			prevBaseHp = game.baseHp;
			prevWave = game.wave;
			particles = [];
			shakeMs = 0;
			waveBannerMs = 0;
		}
		if (game.kills > prevKills) {
			const gained = Math.min(12, game.kills - prevKills);
			for (let i = 0; i < gained * 2; i++) {
				const lane = Math.floor(Math.random() * LANES);
				const pad = 10;
				const laneW = (cssW - pad * 2) / LANES;
				particles.push({
					x: pad + lane * laneW + laneW / 2 + (Math.random() - 0.5) * laneW * 0.6,
					y: cssH * (0.25 + Math.random() * 0.45),
					vx: (Math.random() - 0.5) * 90,
					vy: (Math.random() - 0.8) * 90,
					life: 450 + Math.random() * 350,
					max: 450 + Math.random() * 350,
					color: Math.random() < 0.5 ? '#f5c83a' : '#ff7a5a',
					r: 1.5 + Math.random() * 2.5
				});
			}
		}
		if (game.baseHp < prevBaseHp) {
			shakeMs = 320;
			hurtCount += 1;
			haptic().play(0.3);
			for (let i = 0; i < 18; i++) {
				particles.push({
					x: cssW * (0.2 + Math.random() * 0.6),
					y: cssH * 0.93,
					vx: (Math.random() - 0.5) * 120,
					vy: -40 - Math.random() * 120,
					life: 500 + Math.random() * 300,
					max: 500 + Math.random() * 300,
					color: Math.random() < 0.5 ? '#d94f4f' : '#f5c83a',
					r: 2 + Math.random() * 3
				});
			}
		}
		if (game.wave > prevWave && game.status === 'playing') {
			waveBannerMs = 1400;
			scorePopKey += 1;
			const k = scorePopKey;
			scorePop = { text: `+${game.wave * 50}`, key: k };
			setTimeout(() => {
				if (scorePop?.key === k) scorePop = null;
			}, 1100);
		}
		prevKills = game.kills;
		prevBaseHp = game.baseHp;
		prevWave = game.wave;

		if (shakeMs > 0) {
			shakeMs -= dt;
			const m = (shakeMs / 320) * 4;
			shakeX = (Math.random() - 0.5) * m;
			shakeY = (Math.random() - 0.5) * m;
		} else {
			shakeX = 0;
			shakeY = 0;
		}
		if (waveBannerMs > 0) waveBannerMs -= dt;
		particles = particles.filter((p) => {
			p.life -= dt;
			p.x += (p.vx * dt) / 1000;
			p.y += (p.vy * dt) / 1000;
			p.vy += (120 * dt) / 1000;
			return p.life > 0;
		});

		ctx.setTransform(dpr, 0, 0, dpr, shakeX * dpr, shakeY * dpr);
		ctx.clearRect(-10, -10, cssW + 20, cssH + 20);

		// background overlay (image is on container)
		ctx.fillStyle = 'rgba(20, 18, 12, 0.35)';
		ctx.fillRect(-10, -10, cssW + 20, cssH + 20);

		const pad = 10;
		const laneW = (cssW - pad * 2) / LANES;
		const toY = (y: number) => (y / FIELD_HEIGHT) * cssH;
		const laneX = (lane: number) => pad + lane * laneW;

		// lanes
		for (let i = 0; i < LANES; i++) {
			ctx.fillStyle = i % 2 === 0 ? 'rgba(35, 40, 27, 0.52)' : 'rgba(31, 36, 24, 0.45)';
			ctx.fillRect(laneX(i), 0, laneW, cssH);
			if (i > 0) {
				ctx.strokeStyle = 'rgba(255,255,255,0.08)';
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.moveTo(laneX(i), 0);
				ctx.lineTo(laneX(i), cssH);
				ctx.stroke();
			}
		}

		// gate line
		const gy = toY(GATE_Y);
		ctx.strokeStyle = 'rgba(255,255,255,0.2)';
		ctx.lineWidth = 2;
		ctx.setLineDash([6, 6]);
		ctx.beginPath();
		ctx.moveTo(0, gy);
		ctx.lineTo(cssW, gy);
		ctx.stroke();
		ctx.setLineDash([]);

		// base line
		const by = toY(BASE_Y);
		ctx.strokeStyle = '#e8c35a';
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.moveTo(0, by);
		ctx.lineTo(cssW, by);
		ctx.stroke();

		// gates
		for (const g of game.gates) {
			const x = laneX(g.lane) + laneW / 2;
			const positive = isPositiveGate(g);
			const w2 = Math.min(laneW - 12, 90);
			const h2 = 34;
			ctx.fillStyle = positive ? '#2d6cdf' : '#c0392b';
			ctx.strokeStyle = '#f5f1e6';
			ctx.lineWidth = 2;
			roundRect(ctx, x - w2 / 2, gy - h2 / 2, w2, h2, 8);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = '#f5f1e6';
			ctx.font = 'bold 18px system-ui, sans-serif';
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillText(gateText(g), x, gy + 1);
		}

		// tracers where the two lines grind against each other
		for (let lane = 0; lane < LANES; lane++) {
			const friendlies = game.units.filter(
				(u) => u.side === 'friendly' && u.lane === lane && u.count > 0
			);
			const soviets = game.units.filter(
				(u) => u.side === 'soviet' && u.lane === lane && u.count > 0
			);
			for (const f of friendlies) {
				for (const sv of soviets) {
					if (Math.abs(f.y - sv.y) > CONTACT_DIST) continue;
					const fx = laneX(lane) + laneW / 2;
					const fy = toY(f.y);
					const sy = toY(sv.y);
					for (let i = 0; i < 3; i++) {
						const flicker = Math.sin(now / 45 + f.id * 3 + sv.id * 7 + i * 2.1);
						if (flicker < 0) continue;
						ctx.strokeStyle = i === 0 ? 'rgba(255, 214, 90, 0.85)' : 'rgba(255, 150, 80, 0.6)';
						ctx.lineWidth = 1.2;
						ctx.beginPath();
						ctx.moveTo(fx - 8 + i * 8, fy + (i - 1) * 3);
						ctx.lineTo(fx - 8 + i * 8 + (Math.random() - 0.5) * 4, sy + (i - 1) * 2);
						ctx.stroke();
					}
					ctx.fillStyle = 'rgba(255, 230, 120, 0.9)';
					ctx.beginPath();
					ctx.arc(fx, (fy + sy) / 2, 1.6, 0, Math.PI * 2);
					ctx.fill();
				}
			}
		}

		// units - each crowd is a formation of soldiers, capped so a horde still draws fast
		for (const u of game.units) {
			const cx = laneX(u.lane) + laneW / 2;
			const cy = toY(u.y);
			const friendly = u.side === 'friendly';
			const color = friendly
				? u.kind === 'armor'
					? '#5ee0a0'
					: u.kind === 'mg'
						? '#63c8ff'
						: '#4fa8d8'
				: u.kind === 'tank'
					? '#8a2f2f'
					: u.kind === 'elite'
						? '#e0602f'
						: '#d94f4f';
			const dark = friendly ? '#2b6f96' : '#9f2f2f';
			const bulk = UNIT_STATS[u.kind].toughness >= 3 ? 1.25 : 1;
			const vis = Math.max(1, Math.min(Math.round(u.count / bulk), friendly ? 36 : 48));
			const cols = vis <= 3 ? vis : vis <= 6 ? 3 : vis <= 12 ? 4 : vis <= 20 ? 5 : 6;
			const rows = Math.ceil(vis / cols);
			const spacingX = 8;
			const spacingY = Math.max(5, Math.min(9, 38 / rows));
			const bob = Math.sin(now / 180 + u.id) * 0.8;
			const startX = cx - ((cols - 1) * spacingX) / 2;
			const startY = cy - ((rows - 1) * spacingY) / 2 + bob;

			// a shadow under the formation sells the mass
			ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
			ctx.beginPath();
			ctx.ellipse(
				cx,
				startY + (rows - 1) * spacingY + 4,
				cols * spacingX * 0.55,
				3,
				0,
				0,
				Math.PI * 2
			);
			ctx.fill();

			for (let i = 0; i < vis; i++) {
				const row = Math.floor(i / cols);
				const col = i % cols;
				const inRow = row === rows - 1 ? vis - row * cols : cols;
				const rowOffset = ((cols - inRow) * spacingX) / 2;
				const sx = startX + col * spacingX + rowOffset;
				const sy = startY + row * spacingY;
				// body
				ctx.fillStyle = color;
				roundRect(ctx, sx - 2.6, sy - 1, 5.2, 6.2, 1.5);
				ctx.fill();
				// head
				ctx.beginPath();
				ctx.arc(sx, sy - 3.2, 2.5, 0, Math.PI * 2);
				ctx.fillStyle = '#f2d6b3';
				ctx.fill();
				// helmet
				ctx.beginPath();
				ctx.arc(sx, sy - 3.5, 2.7, Math.PI, 0);
				ctx.fillStyle = dark;
				ctx.fill();
			}

			// count badge, compact so a horde of thousands still reads
			const label = compact(u.count);
			ctx.font = 'bold 10px system-ui, sans-serif';
			const tw = ctx.measureText(label).width;
			const bw = tw + 8;
			const bh = 14;
			const bx = cx - bw / 2;
			const by2 = startY - 14;
			ctx.fillStyle = 'rgba(20,20,20,0.72)';
			roundRect(ctx, bx, by2, bw, bh, 5);
			ctx.fill();
			ctx.strokeStyle = color;
			ctx.lineWidth = 1;
			ctx.stroke();
			ctx.fillStyle = '#f5f1e6';
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillText(label, cx, by2 + bh / 2 + 0.5);
		}

		// particles
		for (const p of particles) {
			ctx.globalAlpha = Math.max(0, p.life / p.max);
			ctx.fillStyle = p.color;
			ctx.beginPath();
			ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.globalAlpha = 1;

		// wave banner
		if (waveBannerMs > 0) {
			const t = waveBannerMs / 1400;
			const a = t > 0.7 ? (1 - t) / 0.3 : t < 0.15 ? t / 0.15 : 1;
			const pop = t > 0.85 ? 1 + ((t - 0.85) / 0.15) * 0.18 : 1;
			ctx.save();
			ctx.globalAlpha = Math.max(0, Math.min(1, a)) * 0.95;
			ctx.translate(cssW / 2, cssH * 0.28);
			ctx.scale(pop, pop);
			ctx.fillStyle = '#f5c83a';
			ctx.strokeStyle = '#1b1b1b';
			ctx.lineWidth = 4;
			ctx.font = 'bold 34px system-ui, sans-serif';
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			const txt = `WAVE ${game.wave}`;
			ctx.strokeText(txt, 0, 0);
			ctx.fillText(txt, 0, 0);
			ctx.restore();
		}

		// base HP
		ctx.fillStyle = '#e8c35a';
		ctx.font = 'bold 12px system-ui, sans-serif';
		ctx.textAlign = 'left';
		ctx.textBaseline = 'bottom';
		ctx.fillText(`BASE ${game.baseHp}/${BASE_HP}`, 8, cssH - 6);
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

<svelte:window onkeydown={onKeyDown} />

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
			aria-label={m.meatgrinder_help_button()}
			onclick={openHelp}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.meatgrinder_help_button()}</span>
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
			class:bg-explosion-yellow={confirmingRestart}
			aria-label={confirmingRestart ? m.meatgrinder_new_game_confirm() : m.meatgrinder_new_game()}
			onclick={newGame}
		>
			<IconRotate class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline"
				>{confirmingRestart ? m.meatgrinder_new_game_confirm() : m.meatgrinder_new_game()}</span
			>
		</button>
	{/snippet}

	<div class="mx-auto flex w-full max-w-md flex-col gap-2">
		<div
			data-tutorial="hud"
			class="flex w-full items-center justify-between gap-2 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-1 font-display text-sm font-bold shadow-[3px_3px_0_var(--color-ink)]"
		>
			{#key game.wave}<span dir="auto" class="pop-in"
					>{m.meatgrinder_wave_label({ number: game.wave })}</span
				>{/key}
			<span dir="auto"
				>{m.meatgrinder_soldiers()}: <span class="tabular-nums">{game.ready}</span></span
			>
			{#key game.baseHp}<span dir="auto" class="pop-in"
					>HP <span class="tabular-nums">{game.baseHp}</span></span
				>{/key}
		</div>

		{#if game.status === 'ready'}
			<div
				class="flex flex-col items-center justify-center gap-4 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper p-8 text-center"
			>
				<h2 class="text-xl font-bold">{m.meatgrinder_start_title()}</h2>
				<p class="text-sm leading-relaxed opacity-80">{m.meatgrinder_start_body()}</p>
				<button
					type="button"
					class="btn-chunky bg-explosion-yellow px-6 py-2 font-display text-lg font-bold shadow-[3px_3px_0_var(--color-ink)]"
					onclick={() => game.start()}>{m.meatgrinder_start_button()}</button
				>
			</div>
		{:else}
			<div
				class="relative overflow-hidden rounded-[12px_6px_14px_8px] border-3 border-ink shadow-[3px_3px_0_var(--color-ink)]"
				style="height: min(62vh, 520px); background-image: url('/assets/backgrounds/meatgrinder.svg'); background-size: cover; background-position: center;"
				bind:this={wrap}
				data-tutorial="field"
			>
				<canvas
					bind:this={canvas}
					class="absolute inset-0 h-full w-full"
					aria-label={m.mode_meatgrinder_name()}
				></canvas>
				{#key hurtCount}
					{#if hurtCount > 0 && game.status === 'playing'}
						<div class="hurt pointer-events-none absolute inset-0 border-8 border-tie-red"></div>
					{/if}
				{/key}
				{#if scorePop}
					{#key scorePop.key}
						<div
							class="score-pop pointer-events-none absolute top-[22%] left-1/2 z-20 -translate-x-1/2 font-display text-3xl font-bold text-explosion-yellow drop-shadow-[2px_2px_0_#111]"
						>
							{scorePop.text}
						</div>
					{/key}
				{/if}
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

			<div data-tutorial="gates" class="grid grid-cols-3 gap-2">
				{#each { length: LANES } as _, lane (lane)}
					{@const g = game.gates[lane]}
					<button
						type="button"
						class="btn-chunky flex flex-col items-center justify-center gap-0.5 px-2 py-2 text-paper disabled:opacity-50 {g &&
						isPositiveGate(g)
							? 'bg-flag-blue'
							: 'bg-tie-red'}"
						disabled={game.status !== 'playing' || game.ready <= 0}
						onclick={() => sendLane(lane)}
					>
						<span class="font-display text-xl font-bold">{g ? gateText(g) : ''}</span>
						<span class="text-[10px] font-bold opacity-90"
							>{m.meatgrinder_send_lane({ lane: lane + 1 })}</span
						>
					</button>
				{/each}
			</div>
			<div class="flex items-center gap-2">
				<div
					class="h-4 flex-1 overflow-hidden rounded-full border-2 border-ink bg-ink/15"
					role="meter"
					aria-label={m.meatgrinder_heat()}
					aria-valuemin={0}
					aria-valuemax={100}
					aria-valuenow={Math.round(game.heat * 100)}
				>
					<div
						class="heat-fill h-full bg-explosion-yellow"
						style:width="{Math.round(game.heat * 100)}%"
					></div>
				</div>
				<button
					type="button"
					class="btn-chunky px-3 py-1 text-sm"
					class:bg-explosion-yellow={game.strikeCharge >= 1}
					class:strike-ready={game.strikeCharge >= 1}
					disabled={game.status !== 'playing' || game.strikeCharge < 1}
					onclick={() => game.airstrike()}
				>
					{m.meatgrinder_airstrike()}
					{Math.floor(game.strikeCharge * 100)}%
				</button>
			</div>
			<p class="text-center text-xs font-bold opacity-70" dir="auto">
				{m.meatgrinder_controls_hint()}
			</p>
		{/if}
	</div>
</GameShell>

<GameOverModal
	open={game.status === 'over'}
	score={game.score}
	mode="meatgrinder"
	{modeName}
	isNewBest={game.isNewBest}
	title={m.meatgrinder_gameover_title()}
	onRetry={() => game.start()}
>
	<dl class="grid grid-cols-3 gap-2 text-sm">
		<div class="flex flex-col items-center gap-1 rounded-md border-2 border-ink bg-sand p-2">
			<dt class="font-bold">{m.meatgrinder_stat_waves()}</dt>
			<dd class="font-display text-2xl font-bold">{Math.max(0, game.wave - 1)}</dd>
		</div>
		<div class="flex flex-col items-center gap-1 rounded-md border-2 border-ink bg-sand p-2">
			<dt class="font-bold">{m.meatgrinder_stat_kills()}</dt>
			<dd class="font-display text-2xl font-bold">{game.kills}</dd>
		</div>
		<div class="flex flex-col items-center gap-1 rounded-md border-2 border-ink bg-sand p-2">
			<dt class="font-bold">{m.meatgrinder_stat_lost()}</dt>
			<dd class="font-display text-2xl font-bold">{BASE_HP - game.baseHp}</dd>
		</div>
	</dl>
</GameOverModal>

<InteractiveTutorial
	open={showTutorial}
	title={m.meatgrinder_tutorial_title()}
	steps={tutorialSteps()}
	closeLabel={m.meatgrinder_tutorial_close()}
	onclose={() => (showTutorial = false)}
/>

<style>
	.heat-fill {
		transition: width 200ms ease-out;
	}
	.strike-ready {
		animation: strike-ready 900ms ease-in-out infinite;
	}
	@keyframes strike-ready {
		50% {
			transform: scale(1.05) rotate(-1deg);
		}
	}
	.hurt {
		animation: hurt 420ms ease-out forwards;
	}
	.score-pop {
		animation: score-pop 1100ms ease-out forwards;
	}
	@keyframes hurt {
		from {
			opacity: 0.85;
		}
		to {
			opacity: 0;
		}
	}
	@keyframes score-pop {
		0% {
			opacity: 0;
			transform: translate(-50%, 10px) scale(0.8);
		}
		15% {
			opacity: 1;
			transform: translate(-50%, 0) scale(1.05);
		}
		100% {
			opacity: 0;
			transform: translate(-50%, -36px) scale(1);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.hurt,
		.score-pop,
		.strike-ready {
			animation: none;
		}
	}
</style>
