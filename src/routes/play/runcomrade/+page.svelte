<script lang="ts">
	import { onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import LivesBar from '#lib/components/LivesBar.svelte';
	import RunComradeCanvas from '#lib/components/RunComradeCanvas.svelte';
	import RunComradeIcon from '#lib/components/RunComradeIcon.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { STARTING_LIVES } from '#lib/game/runcomrade/config.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { cameoAsset } from '#lib/theme/cameos.js';
	import { RunComradeGame } from '#lib/stores/runcomradeGame.svelte.js';
	import IconHelp from '~icons/lucide/circle-help';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import { tutorialSteps } from './tutorial.js';

	const game = new RunComradeGame({ reducedMotion: prefersReducedMotion() });
	const modeName = m.mode_runcomrade_name();
	// The game-over cameo is always the runner's own scared face, never the shared roster
	const scaredCameo = {
		image: cameoAsset('runcomrade-scared.svg'),
		alt: m.runcomrade_cameo_alt(),
		message: m.runcomrade_cameo_message(),
		label: m.runcomrade_cameo_label()
	};

	// The how-to-play screen opens on the first visit and whenever the help button is tapped
	let showTutorial = $state(false);
	onMount(() => {
		game.loadBest();
		showTutorial = firstPlay('runcomrade');
	});

	function openHelp() {
		game.pause();
		showTutorial = true;
	}
</script>

<GameShell
	title={modeName}
	score={game.score}
	best={game.best}
	confirmLeave={game.status === 'playing' || game.status === 'paused'}
	onQuit={() => game.forfeit()}
	immersive
>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.runcomrade_help_button()}
			onclick={openHelp}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.runcomrade_help_button()}</span>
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
		class="run-stage relative isolate mx-auto flex w-full flex-col items-center gap-2 pt-(--hud-top)"
		style:max-width="max(17rem, min(100%, calc((100dvh - 14rem) * 0.643)))"
	>
		<div
			class="relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-1 shadow-[3px_3px_0_var(--color-ink)]"
		>
			<span
				aria-hidden="true"
				class="pointer-events-none absolute inset-1 rounded-[8px_3px_9px_5px] border border-dashed border-ink/15"
			></span>
			<div class="relative flex min-h-8 flex-1 items-center gap-2">
				{#if game.boostLeft > 0}
					<span
						class="pop-in flex items-center gap-1 rounded-full border-2 border-ink bg-explosion-yellow px-1.5 py-0.5 font-display text-xs font-bold"
						title={m.runcomrade_status_boost()}
					>
						<RunComradeIcon kind="helmet" class="size-6" glow={true} />
						<span class="sr-only">{m.runcomrade_status_boost()}</span>
						<span
							class="block h-2 w-10 overflow-hidden rounded-full border border-ink bg-paper"
							aria-hidden="true"
						>
							<span class="boost-fill block h-full" style:width="{game.boostLeft * 100}%"></span>
						</span>
					</span>
				{/if}
				{#if game.shield}
					<span
						class="shield-badge pop-in flex items-center gap-1 rounded-full border-2 border-ink bg-paper px-1.5 py-0.5 font-display text-xs font-bold"
						title={m.runcomrade_status_shield()}
					>
						<RunComradeIcon kind="rice" class="size-6" glow={true} />
						<span class="sr-only">{m.runcomrade_status_shield()}</span>
					</span>
				{/if}
				{#if game.boostLeft === 0 && !game.shield}
					<p
						dir="auto"
						class="flex items-center gap-1.5 font-display text-base leading-tight font-bold sm:text-lg"
					>
						<RunComradeIcon kind="runner" class="hidden size-7 shrink-0 sm:block" />
						<span>{m.runcomrade_hud_hint()}</span>
					</p>
				{/if}
			</div>
			<div class="relative flex shrink-0 items-center gap-1.5">
				{#key game.hurtCount}
					<span aria-hidden="true" class="inline-flex" class:drone-jolt={game.hurtCount > 0}>
						<span class="drone-chase inline-flex" class:drone-chase-hot={game.lives <= 1}>
							<RunComradeIcon kind="drone" class="size-6" />
						</span>
					</span>
				{/key}
				<div data-tutorial="lives">
					<LivesBar lives={game.lives} max={STARTING_LIVES} class="text-xl" />
				</div>
			</div>
		</div>

		<RunComradeCanvas {game} />
	</section>

	<InteractiveTutorial
		open={showTutorial}
		title={m.runcomrade_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.runcomrade_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="runcomrade"
		{modeName}
		isNewBest={game.isNewBest}
		title={m.runcomrade_gameover_title()}
		customCameo={scaredCameo}
		drawBoard={game.drawBoard}
		onRetry={() => game.start()}
		onRevive={() => game.revive()}
	>
		<dl class="grid grid-cols-2 gap-2 font-display text-sm">
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.runcomrade_stat_distance()}</dt>
				<dd class="text-2xl font-bold tabular-nums">
					{m.runcomrade_distance_value({ distance: game.distance })}
				</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.runcomrade_stat_stumbles()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.stumbles}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.runcomrade_stat_helmets()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.helmets}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.runcomrade_stat_bowls()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.bowls}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.runcomrade_stat_coins()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.coins}</dd>
			</div>
		</dl>
	</GameOverModal>
</GameShell>

<style>
	/* A warm sunflower glow behind the playfield, so the game sits in the field, not on a flat page */
	.run-stage::before {
		content: '';
		position: absolute;
		inset: -1rem 0 -0.5rem;
		z-index: -1;
		border-radius: 2rem;
		background:
			radial-gradient(
				ellipse at 50% 0%,
				color-mix(in srgb, var(--color-explosion-yellow) 18%, transparent),
				transparent 62%
			),
			radial-gradient(
				ellipse at 50% 100%,
				color-mix(in srgb, var(--color-khaki) 16%, transparent),
				transparent 68%
			);
		pointer-events: none;
	}

	.boost-fill {
		background: repeating-linear-gradient(
			-45deg,
			var(--color-tie-red) 0 4px,
			var(--color-explosion-yellow) 4px 8px
		);
		transition: width 140ms linear;
		animation: boost-stripes 0.7s linear infinite;
	}

	.shield-badge {
		animation: shield-glow 2.2s ease-in-out infinite;
	}

	.drone-chase {
		animation: drone-hover 2.8s ease-in-out infinite;
	}

	.drone-chase-hot {
		animation-duration: 0.85s;
	}

	.drone-jolt {
		animation: drone-jolt 340ms ease-out;
	}

	@keyframes boost-stripes {
		to {
			background-position: 11.3px 0;
		}
	}

	@keyframes shield-glow {
		0%,
		100% {
			box-shadow: 0 0 0 0 color-mix(in srgb, var(--color-flag-blue) 0%, transparent);
		}
		50% {
			box-shadow: 0 0 0 4px color-mix(in srgb, var(--color-flag-blue) 30%, transparent);
		}
	}

	@keyframes drone-hover {
		0%,
		100% {
			transform: translate(0, 0) rotate(0);
		}
		25% {
			transform: translate(-1px, -2px) rotate(-5deg);
		}
		75% {
			transform: translate(1px, -1px) rotate(4deg);
		}
	}

	@keyframes drone-jolt {
		0% {
			transform: translate(0, 0) scale(1);
		}
		30% {
			transform: translate(-2px, -3px) scale(1.18) rotate(-9deg);
		}
		60% {
			transform: translate(2px, 1px) scale(0.94) rotate(7deg);
		}
		100% {
			transform: translate(0, 0) scale(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.boost-fill,
		.shield-badge,
		.drone-chase,
		.drone-chase-hot,
		.drone-jolt {
			animation: none;
		}
		.boost-fill {
			transition: none;
		}
	}
</style>
