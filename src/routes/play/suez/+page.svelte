<!--
	Suez Stuck (roadmap 3.12): the invented container ship "Ever Stuck" is wedged across a canal.
	Drag the bow and the stern to wiggle it free, call the tiny excavator on the banks, and clear the
	queue of waiting ships before too many of them give up (a heart each). Every canal is narrower.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import LivesBar from '#lib/components/LivesBar.svelte';
	import SuezCanvas from '#lib/components/SuezCanvas.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { QUEUE_CAPACITY, STARTING_LIVES } from '#lib/game/suez/config.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { SuezGame } from '#lib/stores/suezGame.svelte.js';
	import { cameoAsset } from '#lib/theme/cameos.js';
	import IconHelp from '~icons/lucide/circle-help';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconWaves from '~icons/lucide/waves';
	import { tutorialSteps } from './tutorial.js';

	const game = new SuezGame({ reducedMotion: prefersReducedMotion() });
	/** Where the current tide phase sits on the little four-dot gauge */
	const tideStep = { low: 0, rising: 1, high: 2, falling: 3 } as const;
	const tideSteps = [0, 1, 2, 3] as const;
	const queueSlots = Array.from({ length: QUEUE_CAPACITY }, (_, index) => index);
	const meterTicks = [0, 1, 2, 3] as const;
	const tideText = {
		high: m.suez_tide_high,
		low: m.suez_tide_low,
		rising: m.suez_tide_rising,
		falling: m.suez_tide_falling
	};
	const modeName = m.mode_suez_name();

	// The how-to-play screen opens on the first visit and whenever the help button is tapped
	let showTutorial = $state(false);
	onMount(() => {
		game.loadBest();
		showTutorial = firstPlay('suez');
	});

	function openHelp() {
		game.pause();
		showTutorial = true;
	}

	const cameo = $derived({
		image: cameoAsset('suez-captain.svg'),
		alt: m.suez_cameo_alt(),
		message: m.suez_cameo_message(),
		label: m.suez_cameo_label()
	});

	const crowded = $derived(game.waiting >= QUEUE_CAPACITY - 1);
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
			aria-label={m.suez_help_button()}
			onclick={openHelp}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.suez_help_button()}</span>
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
		style:max-width="max(17rem, min(100%, calc((100dvh - 15rem) * 0.643)))"
	>
		<div
			data-tutorial="hud"
			class="flex w-full flex-col gap-1 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-1 shadow-[3px_3px_0_var(--color-ink)]"
		>
			<div class="flex items-center justify-between gap-3">
				<p dir="auto" class="font-display text-base font-bold tabular-nums sm:text-lg">
					{m.suez_hud_canal({ level: game.level })}
				</p>
				<div class="flex flex-col items-end gap-0.5">
					{#key game.waiting}
						<p
							data-tutorial="hud-queue"
							dir="auto"
							class="pop-in font-display text-sm font-bold tabular-nums"
							class:text-tie-red={crowded}
						>
							{m.suez_hud_queue({ waiting: game.waiting, max: QUEUE_CAPACITY })}
						</p>
					{/key}
					<span class="flex items-center gap-0.5" aria-hidden="true">
						{#each queueSlots as index (index)}
							<span
								class="size-1.5 rounded-full border border-ink {index < game.waiting
									? crowded
										? 'bg-tie-red'
										: 'bg-flag-blue'
									: 'bg-sand opacity-60'}"
							></span>
						{/each}
					</span>
				</div>
				<LivesBar lives={game.lives} max={STARTING_LIVES} class="shrink-0 text-xl" />
			</div>
			<div class="flex items-center justify-between gap-2">
				<div class="flex min-w-0 items-center gap-1.5">
					<IconWaves
						class="size-3.5 shrink-0 {game.tide === 'high'
							? 'text-flag-blue'
							: game.tide === 'low'
								? 'opacity-50'
								: 'text-mustard'}"
						aria-hidden="true"
					/>
					<p dir="auto" class="truncate text-xs font-bold opacity-75" data-tutorial="hud-tide">
						{tideText[game.tide]()}
					</p>
				</div>
				<span class="flex shrink-0 items-center gap-1" aria-hidden="true">
					{#each tideSteps as step (step)}
						<span
							class="size-1.5 rotate-45 border border-ink {tideStep[game.tide] === step
								? 'bg-flag-blue'
								: 'bg-sand opacity-50'}"
						></span>
					{/each}
				</span>
			</div>
			<div data-tutorial="hud-stuck" class="flex items-center gap-3">
				<div
					class="relative h-3 flex-1 overflow-hidden rounded-full border-2 border-ink bg-sand"
					role="progressbar"
					aria-label={m.suez_stuck_label()}
					aria-valuemin={0}
					aria-valuemax={100}
					aria-valuenow={game.stuckPercent}
				>
					<div class="stuck-fill h-full" style:width="{game.stuckPercent}%"></div>
					<div
						class="pointer-events-none absolute inset-0 flex justify-between px-2"
						aria-hidden="true"
					>
						{#each meterTicks as tick (tick)}
							<span class="my-auto h-1.5 w-px bg-ink/25"></span>
						{/each}
					</div>
				</div>
				<p dir="auto" class="w-28 shrink-0 text-end font-display text-xs font-bold tabular-nums">
					{m.suez_hud_stuck({ percent: game.stuckPercent })}
				</p>
			</div>
			{#key game.excavatorWait > 0}
				<p
					dir="auto"
					class="pop-in flex items-center gap-1.5 font-display text-xs font-bold"
					aria-live="off"
				>
					<span
						class="size-1.5 rounded-full border border-ink {game.excavatorWait > 0
							? 'bg-mustard'
							: 'bg-khaki'}"
						aria-hidden="true"
					></span>
					{game.excavatorWait > 0
						? m.suez_hud_excavator_wait({ seconds: game.excavatorWait })
						: m.suez_hud_excavator_ready()}
				</p>
			{/key}
		</div>

		<SuezCanvas {game} />
	</section>

	<InteractiveTutorial
		open={showTutorial}
		title={m.suez_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.suez_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="suez"
		{modeName}
		isNewBest={game.isNewBest}
		title={m.suez_gameover_title()}
		customCameo={cameo}
		drawBoard={game.drawBoard}
		onRetry={() => game.start()}
	>
		<dl class="grid grid-cols-2 gap-2 font-display text-sm">
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.suez_stat_canals()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.canalsCleared}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.suez_stat_ships()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.shipsReleased}</dd>
			</div>
		</dl>
	</GameOverModal>
</GameShell>

<style>
	/* The stuck meter reads as silty mud being pumped out, not a plain red bar */
	.stuck-fill {
		background-color: var(--color-tie-red);
		background-image: repeating-linear-gradient(
			-45deg,
			rgb(255 255 255 / 0.28) 0 4px,
			transparent 4px 8px
		);
		transition: width 180ms ease-out;
	}

	@media (prefers-reduced-motion: reduce) {
		.stuck-fill {
			transition: none;
		}
	}
</style>
