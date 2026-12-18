<!--
	Pop the Bubble: an Agar.io-style arena on a circuit board. The canvas draws the bubble world;
	this page frames it, keeps the size, rank and boost in view and shows the start, pause and
	result cards. Played sideways like the other wide games.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { enterLandscape, leaveLandscape } from '#lib/game/landscape.js';
	import { MAX_RADIUS } from '#lib/game/popthebubble/config.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { PopthebubbleGame } from '#lib/stores/popthebubbleGame.svelte.js';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import PauseOverlay from '#lib/components/PauseOverlay.svelte';
	import PopthebubbleCanvas from '#lib/components/PopthebubbleCanvas.svelte';
	import RotateHint from '#lib/components/RotateHint.svelte';
	import IconCrosshair from '~icons/lucide/crosshair';
	import IconFlame from '~icons/lucide/flame';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconTrophy from '~icons/lucide/trophy';

	const game = new PopthebubbleGame();
	const modeName = m.mode_popthebubble_name();
	let showTutorial = $state(false);

	/** Circumference of the growth ring (r = 18 in a 44 viewBox) */
	const RING = 2 * Math.PI * 18;
	const sizeShare = $derived(Math.min(1, game.radius / MAX_RADIUS));

	onMount(() => {
		showTutorial = firstPlay('popthebubble');
		if (import.meta.env.DEV) {
			(window as unknown as { __ww3_popthebubble?: PopthebubbleGame }).__ww3_popthebubble = game;
		}
	});

	onDestroy(() => leaveLandscape());

	// The tap that starts the run is the gesture full screen needs
	function start() {
		void enterLandscape();
		game.start();
	}

	function boostDown(event: PointerEvent) {
		event.preventDefault();
		game.setBoost(true);
	}

	function boostUp() {
		game.setBoost(false);
	}
</script>

<GameShell
	title={modeName}
	score={game.score}
	best={game.bestScore}
	immersive
	landscape
	confirmLeave={game.status === 'playing' || game.status === 'paused'}
	onQuit={() => game.forfeit()}
>
	{#snippet actions()}
		{#if game.status === 'playing' || game.status === 'paused'}
			<button
				type="button"
				class="btn-chunky px-2 py-1 text-sm sm:px-3"
				aria-label={game.status === 'paused' ? m.game_resume() : m.game_pause()}
				title={game.status === 'paused' ? m.game_resume() : m.game_pause()}
				onclick={() => game.togglePause()}
			>
				{#if game.status === 'paused'}
					<IconPlay class="size-4" aria-hidden="true" />
				{:else}
					<IconPause class="size-4" aria-hidden="true" />
				{/if}
				<span class="hidden sm:inline"
					>{game.status === 'paused' ? m.game_resume() : m.game_pause()}</span
				>
			</button>
		{/if}
	{/snippet}

	<div class="relative min-h-0 flex-1" data-playfield>
		<PopthebubbleCanvas {game} />

		<!-- The console: how big you are, where you rank, and the boost -->
		<div
			class="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
		>
			<div class="relative w-full max-w-md rotate-[0.4deg]">
				<div
					class="hazard-strip absolute inset-x-0 top-0 h-1.5 rounded-t-[12px_4px_14px_6px]"
					aria-hidden="true"
				></div>
				<div
					class="rounded-[14px_6px_16px_8px] border-3 border-ink bg-paper/95 px-2.5 pt-3 pb-2 shadow-[4px_4px_0_var(--color-ink)]"
				>
					<div class="flex items-center gap-2">
						<div class="relative grid size-11 shrink-0 place-items-center">
							<svg
								viewBox="0 0 44 44"
								class="absolute inset-0 size-full -rotate-90"
								aria-hidden="true"
							>
								<circle
									cx="22"
									cy="22"
									r="18"
									fill="none"
									stroke="var(--color-ink)"
									stroke-opacity="0.15"
									stroke-width="5"
								/>
								<circle
									cx="22"
									cy="22"
									r="18"
									fill="none"
									stroke="var(--color-mustard)"
									stroke-width="5"
									stroke-linecap="round"
									stroke-dasharray={RING}
									stroke-dashoffset={RING * (1 - sizeShare)}
								/>
							</svg>
							<span
								class="relative font-display text-sm leading-none font-bold"
								aria-label={m.popthebubble_size({ size: Math.round(game.radius) })}
							>
								{Math.round(game.radius)}
							</span>
						</div>
						<div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
							<span
								class="rounded-[8px_4px_9px_5px] border-3 border-ink bg-sand px-1.5 py-0.5 text-sm leading-none font-bold shadow-[2px_2px_0_var(--color-ink)]"
							>
								{m.popthebubble_rank({ rank: game.rank, total: game.total })}
							</span>
							<span
								class="flex items-center gap-1 rounded-[8px_4px_9px_5px] border-3 border-ink bg-banner-slate px-1.5 py-0.5 text-sm leading-none font-bold text-paper shadow-[2px_2px_0_var(--color-ink)]"
							>
								<IconCrosshair class="size-3.5" aria-hidden="true" />
								<span class="sr-only">{m.popthebubble_kills_label()}</span>
								{game.kills}
							</span>
						</div>
					</div>

					<button
						type="button"
						class="relative mt-1.5 flex h-9 w-full touch-none items-center justify-center overflow-hidden rounded-[10px_5px_11px_6px] border-3 border-ink bg-flag-blue font-display text-sm font-bold text-ink shadow-[2px_2px_0_var(--color-ink)] active:translate-y-0.5"
						onpointerdown={boostDown}
						onpointerup={boostUp}
						onpointercancel={boostUp}
						onpointerleave={boostUp}
					>
						<span
							class="absolute inset-y-0 left-0 bg-explosion-yellow/80"
							style:width="{game.boostShare * 100}%"
							aria-hidden="true"
						></span>
						<span class="relative flex items-center gap-1.5">
							<IconFlame class="size-4" aria-hidden="true" />
							{m.popthebubble_boost()}
						</span>
					</button>
				</div>
			</div>
		</div>

		{#if game.status === 'ready'}
			<div
				class="absolute inset-0 z-20 grid place-items-center overflow-y-auto bg-ink/35 p-3"
				style:padding-top="calc(var(--hud-top) + 0.5rem)"
			>
				<div
					class="sticker pop-in relative flex w-full max-w-sm flex-col items-center gap-3 overflow-hidden px-4 pt-5 pb-4 text-center"
					style:--tilt="1.2deg"
				>
					<div
						class="hazard-strip pointer-events-none absolute inset-x-0 top-0 h-2 opacity-70"
						aria-hidden="true"
					></div>
					<p class="relative text-sm leading-snug font-semibold" dir="auto">
						{m.popthebubble_how_to()}
					</p>
					{#if showTutorial}
						<p class="relative hidden text-xs leading-snug sm:block" dir="auto">
							{m.popthebubble_keyboard_hint()}
						</p>
						<p class="relative text-xs leading-snug sm:hidden" dir="auto">
							{m.popthebubble_touch_hint()}
						</p>
					{/if}
					<button type="button" class="btn-chunky relative bg-tie-red text-xl" onclick={start}>
						<IconPlay class="size-5" aria-hidden="true" />
						{m.popthebubble_start()}
					</button>
				</div>
			</div>
		{:else if game.status === 'paused'}
			<PauseOverlay onResume={() => game.resume()} />
		{/if}

		<RotateHint onportrait={(upright) => upright && game.pause()} />
	</div>

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="popthebubble"
		{modeName}
		isNewBest={game.isNewBest}
		drawBoard={game.drawBoard}
		onRetry={() => game.start()}
		onRevive={() => game.revive()}
	>
		<dl class="flex justify-center gap-6 font-display">
			<div class="flex flex-col items-center">
				<dt class="text-xs font-bold uppercase">{m.popthebubble_size_reached()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{Math.round(game.radius)}</dd>
			</div>
			<div class="flex flex-col items-center">
				<dt class="text-xs font-bold uppercase">{m.popthebubble_kills_label()}</dt>
				<dd class="flex items-center gap-1 text-2xl font-bold tabular-nums">
					<IconTrophy class="size-5" aria-hidden="true" />
					{game.kills}
				</dd>
			</div>
		</dl>
	</GameOverModal>
</GameShell>

<style>
	.hazard-strip {
		background: repeating-linear-gradient(
			135deg,
			var(--color-mustard) 0 6px,
			var(--color-ink) 6px 12px
		);
	}
</style>
