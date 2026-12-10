<!--
	Wandering Balloon (roadmap 3.16): the 2023 "weather balloon" drifts across America, and you are
	the balloon. One button: hold the burner to climb, let go to sink. Five stacked wind layers carry
	you at different speeds, crows, thunderclouds, kites and patrol jets cost hearts, and farms, silo
	fields and a very interesting lake earn weather photos. The run ends at the east coast, where a
	comically small missile pops the balloon.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import BalloonCanvas from '#lib/components/BalloonCanvas.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import LivesBar from '#lib/components/LivesBar.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import { STARTING_LIVES } from '#lib/game/balloon/config.js';
	import { windPattern } from '#lib/game/balloon/wind.js';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { BalloonGame } from '#lib/stores/balloonGame.svelte.js';
	import { cameoAsset } from '#lib/theme/cameos.js';
	import IconCamera from '~icons/lucide/camera';
	import IconHelp from '~icons/lucide/circle-help';
	import IconFlame from '~icons/lucide/flame';
	import IconMapPin from '~icons/lucide/map-pin';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconWind from '~icons/lucide/wind';
	import { tutorialSteps } from './tutorial.js';

	const game = new BalloonGame({ reducedMotion: prefersReducedMotion() });
	const modeName = m.mode_balloon_name();

	// The how-to-play screen opens on the first visit and whenever the help button is tapped
	let showTutorial = $state(false);
	onMount(() => {
		game.loadBest();
		showTutorial = firstPlay('balloon');
	});

	function openHelp() {
		game.pause();
		showTutorial = true;
	}

	// Game over: the balloon insists it was only ever a weather balloon, whichever way it ended
	const cameo = $derived({
		image: cameoAsset('balloon-weather.svg'),
		alt: m.balloon_cameo_alt(),
		message: game.finished ? m.balloon_cameo_message_finished() : m.balloon_cameo_message_lost(),
		label: m.balloon_cameo_label()
	});

	const lowFuel = $derived(game.fuelPercent <= 20);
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
			aria-label={m.balloon_help_button()}
			onclick={openHelp}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.balloon_help_button()}</span>
		</button>
		{#if game.status === 'playing' || game.status === 'paused'}
			<button type="button" class="btn-chunky px-3 py-1 text-sm" onclick={() => game.togglePause()}>
				{#if game.status === 'paused'}
					<IconPlay class="size-4" aria-hidden="true" />
					{m.game_resume()}
				{:else}
					<IconPause class="size-4" aria-hidden="true" />
					{m.game_pause()}
				{/if}
			</button>
		{/if}
	{/snippet}

	<section class="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col items-center gap-2">
		<div
			class="flex w-full items-center justify-between gap-3 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-2 shadow-[3px_3px_0_var(--color-ink)]"
		>
			<div data-tutorial="lives" class="shrink-0">
				<LivesBar lives={game.lives} max={STARTING_LIVES} class="text-xl" />
			</div>
			<div class="flex min-w-0 flex-1 items-center gap-2">
				<IconFlame
					class="size-4 shrink-0 {lowFuel ? 'text-tie-red' : 'text-mustard'}"
					aria-hidden="true"
				/>
				<p dir="auto" class="font-display text-xs font-bold sm:text-sm" aria-hidden="true">
					{m.balloon_hud_fuel()}
				</p>
				<div
					class="relative h-3 min-w-12 flex-1 overflow-hidden rounded-full border-2 border-ink bg-sand"
					role="progressbar"
					aria-label={m.balloon_fuel_label()}
					aria-valuemin={0}
					aria-valuemax={100}
					aria-valuenow={game.fuelPercent}
				>
					<div
						class="h-full transition-[width]"
						class:bg-tie-red={lowFuel}
						class:bg-explosion-yellow={!lowFuel}
						style:width="{game.fuelPercent}%"
					></div>
					<div class="absolute inset-0 flex" aria-hidden="true">
						{#each [0, 1, 2, 3, 4] as tick (tick)}
							<div class="h-full flex-1 border-r border-ink/15 last:border-r-0"></div>
						{/each}
					</div>
					{#if lowFuel}
						<div class="fuel-low absolute inset-0 rounded-full bg-tie-red/30"></div>
					{/if}
				</div>
			</div>
			<p
				data-tutorial="photos"
				dir="auto"
				class="flex items-center gap-1 font-display text-sm font-bold tabular-nums sm:text-base"
				aria-live="polite"
			>
				<IconCamera class="size-4" aria-hidden="true" />
				{#key game.photos}
					<span class="pop-in inline-block">{m.balloon_hud_photos({ count: game.photos })}</span>
				{/key}
			</p>
			<p
				dir="auto"
				class="flex items-center gap-1 font-display text-sm font-bold tabular-nums sm:text-base"
			>
				<IconMapPin class="size-4" aria-hidden="true" />
				{m.balloon_hud_progress({ percent: game.progressPercent })}
			</p>
		</div>

		<!-- Forecast: the two upcoming wind patterns, so the climb can be planned -->
		<div
			class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border-2 border-ink bg-paper px-2 py-1 font-display text-xs font-bold"
			data-tutorial="forecast"
		>
			<span class="flex items-center gap-1">
				<IconWind class="size-3.5" aria-hidden="true" />
				{m.balloon_forecast_title()}
			</span>
			{#each [0, 1] as chunk (chunk)}
				{@const pattern = windPattern(game.state.seed, chunk)}
				<span
					class="flex items-center gap-0.5"
					dir="ltr"
					role="img"
					aria-label={pattern.join(', ')}
				>
					{#each pattern as speed, index (index)}
						<span
							class="inline-block h-3 w-1.5 rounded-sm border border-ink {speed < 0
								? 'bg-sky'
								: speed > 80
									? 'bg-tie-red'
									: 'bg-explosion-yellow'}"
							title={String(speed)}
						></span>
					{/each}
				</span>
			{/each}
		</div>

		<BalloonCanvas {game} />
	</section>

	<InteractiveTutorial
		open={showTutorial}
		title={m.balloon_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.balloon_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="balloon"
		{modeName}
		isNewBest={game.isNewBest}
		title={m.balloon_gameover_title()}
		customCameo={cameo}
		drawBoard={game.drawBoard}
		onRetry={() => game.start()}
	>
		<dl class="grid grid-cols-3 gap-2 font-display text-sm">
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.balloon_stat_distance()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.progressPercent}%</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.balloon_stat_photos()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.photos}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.balloon_stat_hearts()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.lives}</dd>
			</div>
		</dl>
	</GameOverModal>
</GameShell>

<style>
	/* The fuel gauge warns by pulsing when the tank runs low */
	.fuel-low {
		animation: fuel-warn 1.1s ease-in-out infinite;
	}

	@keyframes fuel-warn {
		0%,
		100% {
			opacity: 0.2;
		}
		50% {
			opacity: 0.65;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.fuel-low {
			animation: none;
			opacity: 0.4;
		}
	}
</style>
