<script lang="ts">
	import { onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import LivesBar from '#lib/components/LivesBar.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import WhackCanvas from '#lib/components/WhackCanvas.svelte';
	import WhackIcon from '#lib/components/WhackIcon.svelte';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { COMBO_WINDOW_MS, STARTING_LIVES } from '#lib/game/whack/config.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { WhackGame } from '#lib/stores/whackGame.svelte.js';
	import IconHelp from '~icons/lucide/circle-help';
	import IconPause from '~icons/lucide/pause';
	import IconCollision from '~icons/fluent-emoji/collision';
	import IconSparkles from '~icons/fluent-emoji/sparkles';
	import IconPlay from '~icons/lucide/play';
	import IconHome from '~icons/lucide/house';
	import { tutorialSteps } from './tutorial.js';

	const game = new WhackGame({ reducedMotion: prefersReducedMotion() });
	const modeName = m.mode_whack_name();

	// The how-to-play screen opens on the first visit and whenever the help button is tapped
	let showTutorial = $state(false);
	onMount(() => {
		game.loadBest();
		showTutorial = firstPlay('whack');
		if (import.meta.env.DEV) (window as unknown as { __ww3_whack?: WhackGame }).__ww3_whack = game;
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
			aria-label={m.whack_help_button()}
			onclick={() => (showTutorial = true)}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.whack_help_button()}</span>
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
		class="relative mx-auto flex w-full flex-col items-center gap-2"
		style:max-width="max(15rem, min(100%, calc((100cqh - 6.5rem) * 0.706)))"
	>
		<!-- Overlaid, so the board does not jump down while the banner shows (or after it faded) -->
		{#if game.revived > 0}
			{#key game.revived}
				<div
					class="revive-banner pointer-events-none absolute top-14 z-30 flex w-fit items-center gap-2 rounded-full border-3 border-ink bg-khaki px-4 py-2 font-display text-lg font-bold shadow-[3px_3px_0_var(--color-ink)]"
					dir="auto"
				>
					<IconCollision class="size-6" aria-hidden="true" />
					<span>{m.gameover_revived_banner()}</span>
				</div>
			{/key}
		{/if}
		<div
			class="flex w-full items-center justify-between gap-3 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-1 shadow-[3px_3px_0_var(--color-ink)]"
		>
			<p
				dir="auto"
				class="min-h-8 flex-1 font-display text-base leading-tight font-bold sm:text-lg"
				aria-live="off"
			>
				{m.whack_hud_hint()}
			</p>
			<div class="flex items-center gap-2">
				{#if game.streak > 0}
					{#key game.streak}
						<span
							class="combo-burst relative inline-flex items-center gap-1 overflow-hidden rounded-[8px_5px_9px_6px] border-2 border-ink px-2 py-0.5 font-display text-sm font-bold tabular-nums shadow-[2px_2px_0_var(--color-ink)] {game.multiplier >=
							3
								? 'hot-combo bg-tie-red text-paper'
								: 'bg-explosion-yellow'}"
						>
							{#if game.multiplier >= 3}
								<IconSparkles class="size-4" aria-hidden="true" />
							{/if}
							<span>x{game.multiplier}</span>
							<span
								class="combo-clock"
								aria-hidden="true"
								style:animation-duration="{COMBO_WINDOW_MS}ms"
							></span>
						</span>
					{/key}
				{/if}
				<LivesBar lives={game.lives} max={STARTING_LIVES} class="shrink-0 text-xl" />
			</div>
		</div>

		<WhackCanvas {game} />
	</section>

	<InteractiveTutorial
		open={showTutorial}
		title={m.whack_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.whack_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="whack"
		{modeName}
		isNewBest={game.isNewBest}
		title={m.whack_gameover_title()}
		drawBoard={game.drawBoard}
		onRetry={() => game.start()}
		onRevive={() => game.revive()}
	>
		<dl class="grid grid-cols-2 gap-2 font-display text-sm">
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.whack_stat_hits()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.hits}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.whack_stat_checks()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.checks}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.whack_stat_corrections()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.corrections}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.whack_stat_escaped()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.escaped}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.whack_stat_decoys()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.decoysHit}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.whack_stat_streak()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.bestStreak}</dd>
			</div>
		</dl>
		<button
			type="button"
			class="btn-chunky mx-auto mt-2 px-3 py-1 text-sm"
			onclick={() => game.backToStart()}
		>
			<IconHome class="size-4" aria-hidden="true" />
			{m.whack_change_board()}
		</button>
	</GameOverModal>
</GameShell>

<style>
	.revive-banner {
		animation: revive-banner 1.2s ease-out forwards;
	}
	@keyframes revive-banner {
		0% {
			opacity: 0;
			transform: translateY(-10px) scale(0.8);
		}
		20% {
			opacity: 1;
			transform: translateY(0) scale(1.06);
		}
		100% {
			opacity: 0;
			transform: translateY(-18px) scale(1);
		}
	}
	@keyframes revive-fade {
		0%,
		70% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		/* A plain fade: without any animation the banner would never go away */
		.revive-banner {
			animation: revive-fade 1.2s linear forwards;
		}
	}
	.combo-burst {
		animation: combo-burst 420ms cubic-bezier(0.2, 1.4, 0.4, 1);
	}
	/* The little bar that drains over the combo window, keyed to each new streak */
	.combo-clock {
		position: absolute;
		right: 4px;
		bottom: 1px;
		left: 4px;
		height: 2px;
		border-radius: 2px;
		background: currentColor;
		opacity: 0.55;
		transform-origin: left;
		animation: combo-clock linear forwards;
	}
	@keyframes combo-clock {
		from {
			transform: scaleX(1);
		}
		to {
			transform: scaleX(0);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.combo-clock {
			display: none;
		}
	}
	@keyframes combo-burst {
		0% {
			transform: scale(0.6) rotate(-8deg);
			filter: brightness(1.1);
		}
		40% {
			transform: scale(1.25) rotate(3deg);
			filter: brightness(1.25);
		}
		70% {
			transform: scale(0.96) rotate(-2deg);
			filter: brightness(1);
		}
		100% {
			transform: scale(1) rotate(0deg);
			filter: brightness(1);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.combo-burst {
			animation: none;
		}
	}
	.hot-combo {
		animation:
			hot-combo 520ms cubic-bezier(0.2, 1.5, 0.4, 1),
			hot-glow 900ms ease-in-out infinite alternate;
	}
	@keyframes hot-combo {
		0% {
			transform: scale(0.7) rotate(-8deg);
		}
		40% {
			transform: scale(1.25) rotate(4deg);
		}
		100% {
			transform: scale(1) rotate(0deg);
		}
	}
	@keyframes hot-glow {
		from {
			box-shadow:
				2px 2px 0 var(--color-ink),
				0 0 0 rgba(229, 72, 77, 0);
		}
		to {
			box-shadow:
				2px 2px 0 var(--color-ink),
				0 0 14px rgba(229, 72, 77, 0.65);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.hot-combo {
			animation: none;
		}
	}
</style>
