<!--
	AGI Foundry: a top-down lab defence. The canvas (drawn by the renderer in
	#lib/game/agifoundry/render.ts) shows the yard, the player, the GPU crates, the buildings and the
	saboteurs; the HUD shows the economy, the AGI panel trains, and the palette spends GPUs on
	buildings. Everything that changes rules lives in the store and the pure engine.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import AgifoundryCoreEye from '#lib/components/AgifoundryCoreEye.svelte';
	import AgifoundryLabScene from '#lib/components/AgifoundryLabScene.svelte';
	import Confetti from '#lib/components/Confetti.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import {
		COSTS,
		DATACENTER_COMPUTE,
		FIRST_WAVE_MS,
		MELEE_RANGE,
		SIZE,
		START_INTEGRITY,
		WAVE_BREAK_MS,
		agiCost,
		type BuildKind
	} from '#lib/game/agifoundry/foundry.js';
	import { FoundryRenderer, buildIcon } from '#lib/game/agifoundry/render.js';
	import { createRestingLoop } from '#lib/game/loop.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { AgiFoundryGame } from '#lib/stores/agiFoundryGame.svelte.js';
	import IconBrain from '~icons/lucide/brain';
	import IconCpu from '~icons/lucide/cpu';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconRotate from '~icons/lucide/rotate-ccw';
	import IconServer from '~icons/lucide/server';
	import IconShield from '~icons/lucide/shield';
	import IconSwords from '~icons/lucide/swords';
	import { tutorialSteps } from './tutorial.js';

	const game = new AgiFoundryGame();
	const modeName = m.mode_agifoundry_name();
	onDestroy(() => game.destroy());

	let showTutorial = $state(false);
	let canvas: HTMLCanvasElement | undefined = $state();
	let wrap: HTMLDivElement | undefined = $state();
	// The yard moves on the start screen and during a shift; paused or over, the loop lets the last
	// effects settle and then rests until the status changes, so an idle page costs no frames
	const animating = $derived(game.status === 'ready' || game.status === 'playing');
	const loop = createRestingLoop(
		() => draw(),
		() => animating,
		1500
	);
	let lastFrame = 0;
	let buildKind = $state<BuildKind | null>(null);
	let reducedMotion = false;
	let renderer: FoundryRenderer | null = null;
	/** Pictures of the three buildings for the palette, drawn with the same sprites as the yard */
	let icons = $state<Record<BuildKind, string>>({ wall: '', turret: '', datacenter: '' });

	const PALETTE = [
		{ kind: 'wall' as const, label: m.agifoundry_build_wall },
		{ kind: 'turret' as const, label: m.agifoundry_build_turret },
		{ kind: 'datacenter' as const, label: m.agifoundry_build_datacenter }
	];

	let waveBanner = $state<{ wave: number; key: number } | null>(null);
	let waveTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(waveTimer));

	onMount(() => {
		game.loadBest();
		// A shift left earlier comes back paused, behind the pause overlay
		game.restore();
		showTutorial = firstPlay('agifoundry');
		if (import.meta.env.DEV)
			(window as unknown as { __ww3_agifoundry?: AgiFoundryGame }).__ww3_agifoundry = game;
		const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
		reducedMotion = motion.matches;
		const onMotion = () => (reducedMotion = motion.matches);
		motion.addEventListener('change', onMotion);
		renderer = new FoundryRenderer(m.agifoundry_lab_label());
		icons = {
			wall: buildIcon('wall', 44),
			turret: buildIcon('turret', 44),
			datacenter: buildIcon('datacenter', 44)
		};
		// The lab sign is painted once; repaint it when the display font arrives
		void document.fonts?.ready.then(() => renderer?.invalidate());
		loop.wake();
		// A resting loop still repaints when the field changes size (a resize clears the canvas)
		const observer = new ResizeObserver(() => {
			if (loop.resting) draw();
		});
		if (wrap) observer.observe(wrap);
		// Leaving the page, hiding the tab or closing it keeps the shift for next time
		const saveRun = () => game.save();
		const onHidden = () => {
			if (document.visibilityState === 'hidden') saveRun();
		};
		window.addEventListener('pagehide', saveRun);
		document.addEventListener('visibilitychange', onHidden);
		return () => {
			motion.removeEventListener('change', onMotion);
			window.removeEventListener('pagehide', saveRun);
			document.removeEventListener('visibilitychange', onHidden);
			observer.disconnect();
			loop.stop();
		};
	});

	const running = $derived(game.status === 'playing' || game.status === 'paused');
	const agiNeed = $derived(agiCost(game.agiLevel));
	const agiPercent = $derived(Math.min(100, Math.round((game.agiProgress / agiNeed) * 100)));
	const datacenters = $derived(
		game.state?.buildings.filter((building) => building.kind === 'datacenter').length ?? 0
	);
	const integrityPercent = $derived(Math.round((game.integrity / START_INTEGRITY) * 100));
	/** Between waves: how far along the countdown to the next one is, 0..1; null while one is on */
	const waveCountdown = $derived.by(() => {
		const state = game.state;
		if (!state || state.waveLeft > 0 || state.enemies.length > 0) return null;
		const total = state.wave === 0 ? FIRST_WAVE_MS : WAVE_BREAK_MS;
		return Math.min(1, Math.max(0, 1 - state.nextWaveMs / total));
	});

	function newGame() {
		buildKind = null;
		held.clear();
		game.start();
	}

	function openHelp() {
		game.pause();
		showTutorial = true;
	}

	function pickBuild(kind: BuildKind) {
		buildKind = buildKind === kind ? null : kind;
	}

	/** The direction keys held right now, so diagonals work and releasing one keeps the other */
	const held = new Set<'left' | 'right' | 'up' | 'down'>();

	function directionOf(key: string): 'left' | 'right' | 'up' | 'down' | null {
		if (key === 'ArrowLeft' || key === 'a' || key === 'A') return 'left';
		if (key === 'ArrowRight' || key === 'd' || key === 'D') return 'right';
		if (key === 'ArrowUp' || key === 'w' || key === 'W') return 'up';
		if (key === 'ArrowDown' || key === 's' || key === 'S') return 'down';
		return null;
	}

	function sendKey(event: KeyboardEvent, down: boolean) {
		const direction = directionOf(event.key);
		if (!direction) {
			if (down && event.key === 'Escape') buildKind = null;
			return;
		}
		if (down) held.add(direction);
		else held.delete(direction);
		// Keep the engine's input in step even while paused, so a key let go meanwhile stops the walk
		if (game.status === 'playing') event.preventDefault();
		const dx = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
		const dy = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
		if (dx === 0 && dy === 0) game.release();
		else game.press(dx, dy);
	}

	function onKeyDown(event: KeyboardEvent) {
		if (showTutorial) return;
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		if (event.key === 'p' || event.key === 'P') {
			if (running) game.togglePause();
			return;
		}
		if (event.key === ' ' && game.status === 'playing') {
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
		if (!c || !renderer || game.status !== 'playing') return;
		const rect = c.getBoundingClientRect();
		const { x, y } = renderer.toArena(event.clientX - rect.left, event.clientY - rect.top);
		if (buildKind) {
			const inside = x >= 0 && y >= 0 && x < SIZE && y < SIZE;
			if (inside && game.build(buildKind, Math.floor(x), Math.floor(y))) buildKind = null;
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

	$effect(() => {
		if (animating && renderer) loop.wake();
	});

	function draw() {
		const c = canvas;
		const w = wrap;
		const r = renderer;
		if (!c || !w || !r) return;
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		const cssW = w.clientWidth;
		const cssH = w.clientHeight;
		if (cssW === 0 || cssH === 0) return;
		if (c.width !== Math.floor(cssW * dpr) || c.height !== Math.floor(cssH * dpr)) {
			c.width = Math.floor(cssW * dpr);
			c.height = Math.floor(cssH * dpr);
		}
		const ctx = c.getContext('2d');
		if (!ctx) return;
		const now = performance.now();
		const dt = lastFrame ? Math.min(50, now - lastFrame) : 16;
		lastFrame = now;

		r.resize(cssW, cssH, dpr);
		if (game.pending.length > 0) {
			for (const event of game.pending) {
				if (event.kind !== 'wave') continue;
				waveBanner = { wave: event.wave, key: (waveBanner?.key ?? 0) + 1 };
				clearTimeout(waveTimer);
				waveTimer = setTimeout(() => (waveBanner = null), 1600);
			}
			r.events(game.pending, game.state, reducedMotion);
			game.pending = [];
		}
		// Paused: the yard holds still, effects included
		r.draw(ctx, game.state, now, game.status === 'paused' ? 0 : dt, {
			reducedMotion,
			buildKind
		});
	}
</script>

<svelte:window
	onkeydown={onKeyDown}
	onkeyup={onKeyUp}
	onblur={() => {
		// A key released while the window is in the background never sends its keyup
		held.clear();
		game.release();
	}}
/>

<GameShell title={modeName} score={game.score} best={game.best} confirmLeave={running}>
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

	<div class="relative mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col gap-2">
		{#if game.status === 'ready'}
			<div
				class="sticker my-auto flex w-full flex-col items-center justify-center gap-4 p-5 text-center sm:p-6"
				style:--tilt="-1deg"
			>
				<AgifoundryLabScene class="w-full" />
				<h2 class="text-xl font-bold">{m.agifoundry_start_title()}</h2>
				<p class="text-sm leading-relaxed opacity-80">{m.agifoundry_start_body()}</p>
				<button
					type="button"
					class="btn-chunky bg-explosion-yellow px-6 py-2 font-display text-lg font-bold"
					onclick={newGame}>{m.agifoundry_start_button()}</button
				>
			</div>
		{:else}
			<!-- The economy strip: banked GPUs, the wave and the lab's integrity -->
			<div class="grid grid-cols-[1fr_1fr_1.35fr] gap-2 font-display">
				<div class="hud-chip">
					<span class="hud-icon bg-explosion-yellow text-[#111]"
						><IconCpu class="size-4" aria-hidden="true" /></span
					>
					<span class="flex min-w-0 flex-col">
						{#key game.gpu}
							<span class="hud-value pop-in">{game.gpu}</span>
						{/key}
						<span class="hud-label">GPU</span>
					</span>
				</div>
				<div class="hud-chip">
					<span class="hud-icon bg-tie-red text-white"
						><IconSwords class="size-4" aria-hidden="true" /></span
					>
					<span class="flex min-w-0 flex-1 flex-col">
						<span class="hud-value">{game.wave === 0 ? '–' : game.wave}</span>
						{#if waveCountdown !== null}
							<span class="hud-bar" aria-hidden="true"
								><span class="bg-tie-red" style:width="{waveCountdown * 100}%"></span></span
							>
						{:else}
							<span class="hud-label">{m.agifoundry_stat_wave()}</span>
						{/if}
					</span>
				</div>
				<div class="hud-chip" class:hud-danger={integrityPercent <= 30}>
					<span class="hud-icon bg-flag-blue text-white"
						><IconShield class="size-4" aria-hidden="true" /></span
					>
					<span class="flex min-w-0 flex-1 flex-col">
						<span class="flex items-baseline justify-between gap-1">
							<span class="hud-value">{game.integrity}</span>
							<span class="hud-label truncate">{m.agifoundry_stat_integrity()}</span>
						</span>
						<span
							class="hud-bar"
							role="meter"
							aria-label={m.agifoundry_stat_integrity()}
							aria-valuemin={0}
							aria-valuemax={START_INTEGRITY}
							aria-valuenow={game.integrity}
							><span
								class={integrityPercent > 60
									? 'bg-[#9bd36a]'
									: integrityPercent > 30
										? 'bg-explosion-yellow'
										: 'bg-tie-red'}
								style:width="{integrityPercent}%"
							></span></span
						>
					</span>
				</div>
			</div>

			<div
				data-tutorial="field"
				data-playfield
				class="relative min-h-72 flex-1 overflow-hidden rounded-[12px_6px_14px_8px] border-3 border-ink bg-[#8d9a62] shadow-[3px_3px_0_var(--color-ink)]"
				bind:this={wrap}
			>
				<canvas
					bind:this={canvas}
					class="absolute inset-0 block size-full touch-none"
					aria-label={modeName}
					onpointerdown={onCanvasPointer}
				></canvas>
				{#if buildKind && game.status === 'playing'}
					<p
						class="pointer-events-none absolute inset-x-2 top-2 mx-auto w-fit rounded-full border-2 border-ink bg-explosion-yellow px-3 py-0.5 text-center text-xs font-bold text-ink shadow-[2px_2px_0_var(--color-ink)]"
						dir="auto"
					>
						{m.agifoundry_place_hint()}
					</p>
				{/if}
				{#if waveBanner}
					{#key waveBanner.key}
						<div
							class="wave-banner pointer-events-none absolute inset-x-0 top-[22%] z-10 text-center"
							aria-hidden="true"
						>
							<span
								class="inline-block -rotate-2 rounded-lg border-3 border-ink bg-tie-red px-4 py-1 font-display text-2xl font-bold text-paper shadow-[3px_3px_0_var(--color-ink)]"
							>
								{m.agifoundry_wave_banner({ wave: waveBanner.wave })}
							</span>
						</div>
					{/key}
				{/if}
				{#if game.status === 'paused' && !game.celebrating}
					<div
						class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-stage/60 text-paper"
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
						<span class="agi-badge agi-badge-eye" aria-hidden="true">
							<svg viewBox="-52 -52 104 104" class="size-full" aria-hidden="true" focusable="false">
								<AgifoundryCoreEye level={game.agiLevel} training />
							</svg>
						</span>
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

			<!-- The AGI panel: compute fills the track while training -->
			<div
				class="flex items-center gap-2 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper p-1.5 shadow-[3px_3px_0_var(--color-ink)]"
			>
				<span
					class="relative grid size-11 shrink-0 place-items-center rounded-[10px_6px_10px_7px] border-2 border-ink bg-stage"
					class:brain-on={game.training}
				>
					<svg viewBox="-52 -52 104 104" class="size-8" aria-hidden="true" focusable="false">
						<AgifoundryCoreEye level={game.agiLevel} training={game.training} />
					</svg>
					<span
						class="absolute -end-1.5 -bottom-1.5 grid min-w-5 place-items-center rounded-full border-2 border-ink bg-explosion-yellow px-1 font-display text-xs leading-4 font-bold text-ink"
						>{game.agiLevel}</span
					>
				</span>
				<div class="flex min-w-0 flex-1 flex-col gap-1">
					<div class="flex items-baseline justify-between gap-2 font-display text-xs font-bold">
						<span class="truncate">{m.agifoundry_stat_agi()} {game.agiLevel}</span>
						<span class="shrink-0 tabular-nums opacity-70"
							>{Math.floor(game.agiProgress)}/{agiNeed}</span
						>
					</div>
					<div
						class="relative h-3.5 overflow-hidden rounded-full border-2 border-ink bg-ink/10"
						role="meter"
						aria-label={m.agifoundry_agi()}
						aria-valuemin={0}
						aria-valuemax={100}
						aria-valuenow={agiPercent}
					>
						<div
							class="agi-fill h-full border-e-2 border-ink bg-flag-blue"
							class:agi-fill-on={game.training}
							class:border-e-0={agiPercent === 0}
							style:width="{agiPercent}%"
						></div>
						<span class="agi-ticks" aria-hidden="true"></span>
					</div>
					<div class="flex items-center gap-1 font-display text-xs font-bold text-flag-blue">
						<IconServer class="size-3.5" aria-hidden="true" />
						<span class="tabular-nums"
							>{game.compute < 10 ? game.compute.toFixed(1) : Math.floor(game.compute)}</span
						>
						{#if datacenters > 0}
							<span class="tabular-nums opacity-70">+{datacenters * DATACENTER_COMPUTE}/s</span>
						{/if}
					</div>
				</div>
				<button
					type="button"
					class="btn-chunky shrink-0 gap-1.5 px-3 py-2 text-sm"
					class:bg-explosion-yellow={!game.training}
					class:bg-sand={game.training}
					aria-pressed={game.training}
					disabled={game.status !== 'playing'}
					onclick={() => game.toggleTraining()}
				>
					{#if game.training}
						<IconPause class="size-4" aria-hidden="true" />
					{:else}
						<IconPlay class="size-4" aria-hidden="true" />
					{/if}
					<span class="max-w-24 leading-tight">
						{game.training ? m.agifoundry_train_stop() : m.agifoundry_train()}
					</span>
				</button>
			</div>

			<!-- The build palette -->
			<div class="grid grid-cols-3 gap-2" data-tutorial="palette">
				{#each PALETTE as entry (entry.kind)}
					{@const short = game.gpu < COSTS[entry.kind]}
					{@const selected = buildKind === entry.kind}
					<button
						type="button"
						class="btn-chunky build-card relative flex flex-col items-center gap-0 px-1 pt-1 pb-1.5 text-xs sm:flex-row sm:gap-2 sm:px-2 sm:py-1.5"
						class:bg-explosion-yellow={selected}
						class:build-selected={selected}
						aria-pressed={selected}
						disabled={game.status !== 'playing' || short}
						onclick={() => pickBuild(entry.kind)}
					>
						{#if icons[entry.kind]}
							<img src={icons[entry.kind]} alt="" class="build-art size-11" draggable="false" />
						{:else}
							<span class="size-11"></span>
						{/if}
						<span class="flex flex-col items-center sm:items-start">
							<span class="leading-tight font-bold">{entry.label()}</span>
							<span
								class="mt-0.5 inline-flex items-center gap-0.5 rounded-full border-2 border-ink px-1.5 text-[11px] leading-4 font-bold tabular-nums {short
									? 'bg-ink/10 text-tie-red'
									: 'bg-[#cfe9b6] text-ink'}"
							>
								<IconCpu class="size-3" aria-hidden="true" />{COSTS[entry.kind]}
							</span>
						</span>
					</button>
				{/each}
			</div>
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
	onRetry={newGame}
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
	.hud-chip {
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 0.4rem;
		padding: 0.25rem 0.45rem 0.25rem 0.3rem;
		border: 3px solid var(--color-ink);
		border-radius: 10px 6px 12px 8px;
		background: var(--color-paper);
		box-shadow: 2px 3px 0 var(--color-ink);
		transition: background-color 200ms ease;
	}
	.hud-danger {
		background: color-mix(in srgb, var(--color-tie-red) 22%, var(--color-paper));
	}
	.hud-icon {
		display: grid;
		flex-shrink: 0;
		place-items: center;
		width: 1.75rem;
		height: 1.75rem;
		border: 2px solid var(--color-ink);
		border-radius: 8px 5px 8px 6px;
	}
	.hud-value {
		font-size: 1.05rem;
		font-weight: 800;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.hud-label {
		font-size: 0.65rem;
		font-weight: 700;
		line-height: 1.1;
		opacity: 0.65;
		text-transform: uppercase;
		letter-spacing: 0.02em;
	}
	.hud-bar {
		display: block;
		height: 0.45rem;
		margin-top: 0.15rem;
		overflow: hidden;
		border: 1.5px solid var(--color-ink);
		border-radius: 999px;
		background: color-mix(in srgb, var(--color-ink) 12%, transparent);
	}
	.hud-bar > span {
		display: block;
		height: 100%;
		transition: width 200ms ease-out;
	}
	.agi-fill {
		transition: width 180ms ease-out;
	}
	/* Frosted tick marks behind the research fill, like a lab instrument */
	.agi-ticks {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background-image: repeating-linear-gradient(
			90deg,
			transparent 0 9.4%,
			var(--color-ink) 9.4% 10%
		);
		opacity: 0.16;
	}
	/* While training, stripes run along the track */
	.agi-fill-on {
		background-image: repeating-linear-gradient(
			-45deg,
			rgba(255, 255, 255, 0.35) 0 6px,
			transparent 6px 12px
		);
		background-size: 17px 100%;
		animation: agi-stripes 0.7s linear infinite;
	}
	@keyframes agi-stripes {
		to {
			background-position: 17px 0;
		}
	}
	.brain-on {
		animation: brain-on 1.1s ease-in-out infinite;
	}
	@keyframes brain-on {
		50% {
			transform: rotate(-4deg) scale(1.06);
		}
	}
	.build-card:disabled {
		cursor: not-allowed;
		opacity: 0.55;
		box-shadow: 2px 2px 0 var(--color-ink);
		translate: none;
		scale: none;
	}
	.build-card:disabled .build-art {
		filter: grayscale(0.85);
	}
	.build-selected {
		rotate: -2deg;
		translate: 0 -3px;
		box-shadow:
			5px 6px 0 var(--color-ink),
			0 0 0 3px color-mix(in srgb, var(--color-mustard) 45%, transparent);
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
	/* The celebration badge holds the AGI's eye on a dark screen instead of the letters */
	.agi-badge-eye {
		padding: 0.4rem;
		background: var(--color-stage);
	}
	@keyframes agi-badge {
		50% {
			transform: rotate(-3deg) scale(1.05);
		}
	}
	/* Ambient loops stop; the wave banner, a one-shot answer to the wave starting, just appears */
	@media (prefers-reduced-motion: reduce) {
		.agi-badge,
		.brain-on,
		.agi-fill-on,
		.wave-banner {
			animation: none;
		}
	}
</style>
