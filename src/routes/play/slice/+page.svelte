<script lang="ts">
	import { onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import LivesBar from '#lib/components/LivesBar.svelte';
	import MazeStars from '#lib/components/MazeStars.svelte';
	import SliceCanvas from '#lib/components/SliceCanvas.svelte';
	import SliceIcon from '#lib/components/SliceIcon.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { STARTING_LIVES, WAVE_COUNT } from '#lib/game/slice/config.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { SliceGame } from '#lib/stores/sliceGame.svelte.js';
	import IconHelp from '~icons/lucide/circle-help';
	import IconFlame from '~icons/lucide/flame';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import { tutorialSteps } from './tutorial.js';

	const game = new SliceGame({ reducedMotion: prefersReducedMotion() });
	const modeName = m.mode_slice_name();

	// The how-to-play screen opens on the first visit and whenever the help button is tapped
	let showTutorial = $state(false);
	onMount(() => {
		game.loadBest();
		if (import.meta.env.DEV) Object.assign(window, { sliceGame: game });
		showTutorial = firstPlay('slice');
	});
</script>

<GameShell
	title={modeName}
	score={game.score}
	best={game.best}
	confirmLeave={game.status === 'playing' || game.status === 'paused'}
	onQuit={() => game.forfeit()}
>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.slice_help_button()}
			onclick={() => (showTutorial = true)}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.slice_help_button()}</span>
		</button>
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
					<span class="hidden sm:inline">{m.game_resume()}</span>
				{:else}
					<IconPause class="size-4" aria-hidden="true" />
					<span class="hidden sm:inline">{m.game_pause()}</span>
				{/if}
			</button>
		{/if}
	{/snippet}

	<!-- The HUD and the playfield share one width, as wide as the height allows -->
	<section
		data-tutorial="playfield"
		class="mx-auto flex w-full flex-col items-center gap-2"
		style:max-width="max(17rem, min(100%, calc(100dvh - 8rem)))"
	>
		<div
			class="hud-panel flex w-full items-center justify-between gap-2 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-1 shadow-[3px_3px_0_var(--color-ink)] sm:gap-3"
		>
			<div class="flex min-w-0 flex-1 flex-col gap-0.5">
				<p
					dir="auto"
					class="min-h-6 font-display text-base leading-tight font-bold sm:text-lg"
					aria-live="off"
				>
					{m.slice_hud_wave({ wave: game.wave, total: WAVE_COUNT })}
				</p>
				<span class="flex max-w-40 gap-1" aria-hidden="true">
					{#each Array.from({ length: WAVE_COUNT }, (_, index) => index + 1) as pip (pip)}
						<span
							class="h-1 flex-1 rounded-full border border-ink/30 {pip < game.wave
								? 'bg-tie-red'
								: pip === game.wave
									? 'bg-explosion-yellow'
									: 'bg-ink/10'}"
						></span>
					{/each}
				</span>
			</div>
			{#if game.focus > 0}
				<span
					class="relative h-3.5 w-12 shrink-0 overflow-hidden rounded-full border-2 border-ink bg-paper sm:w-14"
					role="progressbar"
					aria-label={m.slice_hud_focus()}
					aria-valuemin={0}
					aria-valuemax={100}
					aria-valuenow={Math.round(game.focus * 100)}
				>
					<span
						class="focus-fill block h-full rounded-full"
						style:width="{Math.round(game.focus * 100)}%"
					></span>
					<span class="focus-sheen pointer-events-none absolute inset-0"></span>
				</span>
			{/if}
			<span class="shrink-0" data-tutorial="hud-lives">
				<LivesBar lives={game.lives} max={STARTING_LIVES} class="text-xl" />
			</span>
			{#key game.streak}
				<span
					class="streak-badge shrink-0 font-display text-sm font-bold tabular-nums {game.multiplier >
					1
						? 'pop-in'
						: ''}"
					class:is-hot={game.multiplier > 1}
					title={m.slice_hud_streak()}
				>
					{#if game.multiplier > 1}
						<IconFlame class="size-3.5" aria-hidden="true" />
					{/if}
					{game.streak}{game.multiplier > 1 ? ` x${game.multiplier}` : ''}
				</span>
			{/key}
		</div>

		<SliceCanvas {game} />
	</section>

	<InteractiveTutorial
		open={showTutorial}
		title={m.slice_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.slice_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="slice"
		{modeName}
		isNewBest={game.isNewBest}
		outcome={game.won ? 'won' : 'lost'}
		title={game.won ? m.slice_victory_title() : m.slice_gameover_title()}
		drawBoard={game.drawBoard}
		onRetry={() => game.start()}
		onRevive={game.won ? undefined : () => game.revive()}
	>
		{#if game.won}
			<div class="mb-2 flex justify-center"><MazeStars stars={game.stars} class="size-10" /></div>
		{/if}
		<dl class="grid grid-cols-2 gap-2 font-display text-sm">
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.slice_stat_wave()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.wave}/{WAVE_COUNT}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.slice_stat_streak()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.bestStreak}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.slice_stat_sliced()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.sliced}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.slice_stat_missed()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.missed}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.slice_stat_decoys()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.decoysHit}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.slice_stat_combo()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.bestCombo}</dd>
			</div>
		</dl>
	</GameOverModal>
</GameShell>

<style>
	.hud-panel {
		position: relative;
	}

	.focus-fill {
		background: linear-gradient(90deg, #38bdf8, #6366f1);
		transition: width 120ms linear;
	}

	.focus-sheen {
		background: repeating-linear-gradient(
			115deg,
			transparent 0 6px,
			rgba(255, 255, 255, 0.4) 6px 8px
		);
		animation: focus-sheen 900ms linear infinite;
	}

	@keyframes focus-sheen {
		to {
			transform: translateX(8px);
		}
	}

	.streak-badge {
		display: inline-flex;
		min-width: 3rem;
		align-items: center;
		justify-content: flex-end;
		gap: 2px;
	}

	.is-hot {
		color: var(--color-tie-red);
		text-shadow: 0 0 8px rgba(245, 200, 58, 0.7);
	}

	@media (prefers-reduced-motion: reduce) {
		.focus-sheen {
			animation: none;
		}
	}
</style>
