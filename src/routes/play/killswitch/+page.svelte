<!--
	Starlink Kill Switch: you are Elon at the big red console. Drones fly in from the left towards
	the refinery, every one on a Starlink link. Tap a drone to cut it (that spends link energy), leave
	the civilians alone, charge the geofence with clean cuts and read Elon's posts, because some of
	them change the rules. Eight waves, three hearts, up to three stars.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import KillswitchCanvas from '#lib/components/KillswitchCanvas.svelte';
	import LivesBar from '#lib/components/LivesBar.svelte';
	import { STARTING_LIVES, WAVE_COUNT } from '#lib/game/killswitch/state.js';
	import MazeStars from '#lib/components/MazeStars.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { KillswitchGame } from '#lib/stores/killswitchGame.svelte.js';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconSatellite from '~icons/lucide/satellite-dish';
	import IconZap from '~icons/lucide/zap';

	const game = new KillswitchGame();
	const modeName = m.mode_killswitch_name();

	onMount(() => {
		game.loadBest();
	});
</script>

{#snippet hud()}
	<span class="shrink-0 rounded-md border-2 border-ink bg-paper px-1 py-0.5 text-ink">
		<LivesBar lives={game.lives} max={STARTING_LIVES} class="text-xl" />
	</span>

	<!-- Warning lamps: what the console wants you to notice right now -->
	<div class="hidden shrink-0 items-center gap-1 sm:flex" aria-hidden="true">
		<span class="console-lamp lamp-red" class:is-on={game.energy < 0.2}></span>
		<span class="console-lamp lamp-amber" class:is-on={game.charge >= 1 || game.boost}></span>
		<span class="console-lamp lamp-cyan" class:is-on={game.unlimited || game.fenceStanding}></span>
		<span class="console-lamp lamp-red" class:is-on={game.rush}></span>
	</div>

	<p
		class="flex min-w-0 flex-1 flex-wrap items-center gap-1 font-display text-sm font-bold whitespace-nowrap tabular-nums"
		aria-live="off"
	>
		<span class="rounded-md border-2 border-ink bg-paper px-1.5 text-ink">
			{m.killswitch_wave({ wave: game.wave, total: WAVE_COUNT })}
		</span>
		{#key game.multiplier}
			<span
				class="pop-in inline-block rounded-md border-2 border-ink px-1.5 {game.multiplier > 1
					? 'bg-explosion-yellow text-[#111111]'
					: 'bg-sand text-ink'}"
			>
				{m.killswitch_streak({ multiplier: game.multiplier })}
			</span>
		{/key}
		{#if game.rush}
			<span class="rounded-md border-2 border-ink bg-tie-red px-1.5 text-paper">
				{m.killswitch_chip_rush()}
			</span>
		{/if}
		{#if game.unlimited}
			<span class="rounded-md border-2 border-ink bg-cyan-300 px-1.5 text-[#111111]">
				{m.killswitch_chip_unlimited()}
			</span>
		{/if}
		{#if game.boost}
			<span class="rounded-md border-2 border-ink bg-mustard px-1.5 text-[#111111]">
				{m.killswitch_chip_boost()}
			</span>
		{/if}
	</p>

	<!-- Link energy: every cut spends some, it refills on its own -->
	<div
		class="relative flex h-6 w-20 shrink-0 items-center gap-1 rounded-md border-2 border-ink bg-[#1b1114] px-1 sm:w-28"
		role="meter"
		aria-label={m.killswitch_energy()}
		aria-valuemin={0}
		aria-valuemax={100}
		aria-valuenow={Math.round(game.energy * 100)}
	>
		<IconZap
			class="size-3.5 shrink-0 {game.unlimited
				? 'text-cyan-300'
				: game.energy < 0.2
					? 'text-tie-red'
					: 'text-explosion-yellow'}"
			aria-hidden="true"
		/>
		<span class="flex h-3.5 min-w-0 flex-1 gap-[2px]" aria-hidden="true">
			{#each Array.from({ length: 10 }) as _, index (index)}
				<span
					class="min-w-0 flex-1 rounded-[1px] {game.energy * 10 > index
						? game.unlimited
							? 'bg-cyan-300'
							: game.energy < 0.2
								? 'bg-tie-red'
								: 'bg-explosion-yellow'
						: 'bg-white/15'}"
				></span>
			{/each}
		</span>
	</div>

	<button
		type="button"
		class="btn-chunky relative min-h-11 overflow-hidden px-3 py-1 text-sm {game.fenceArmed
			? 'bg-explosion-yellow'
			: ''}"
		disabled={game.status !== 'playing' || game.charge < 1}
		aria-pressed={game.fenceArmed}
		onclick={() => game.armFence()}
	>
		<span
			class="absolute inset-y-0 start-0 bg-cyan-300/60"
			style:width="{Math.round(game.charge * 100)}%"
			aria-hidden="true"
		></span>
		<span class="absolute inset-x-1.5 bottom-0.5 flex gap-[2px]" aria-hidden="true">
			{#each Array.from({ length: 6 }) as _, index (index)}
				<span
					class="h-0.5 flex-1 rounded-full {game.fenceStanding || game.charge > index / 6
						? 'bg-ink'
						: 'bg-ink/25'}"
				></span>
			{/each}
		</span>
		<span class="relative flex items-center gap-1">
			<IconSatellite class="size-4" aria-hidden="true" />
			{game.fenceStanding ? m.killswitch_fence_standing() : m.killswitch_fence()}
		</span>
	</button>
{/snippet}

<GameShell
	title={modeName}
	wide
	score={game.score}
	best={game.best}
	confirmLeave={game.status === 'playing' || game.status === 'paused'}
>
	{#snippet actions()}
		<!-- On short (sideways phone) screens the HUD moves up beside the buttons to save height -->
		<div
			class="hidden items-center gap-3 rounded-[10px_6px_12px_8px] border-3 border-ink bg-[#6f191f] px-2 py-1 text-white shadow-[3px_3px_0_var(--color-ink)] [@media(max-height:520px)]:flex"
		>
			{@render hud()}
		</div>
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

	<!-- The HUD and the canvas share one width: as wide as the screen allows, within the height -->
	<section
		class="mx-auto flex w-full flex-col items-center gap-2 [--chrome:13.5rem] [@media(max-height:520px)]:[--chrome:9rem]"
		style:max-width="min(100%, 48rem, calc((100dvh - var(--chrome)) * 1.52))"
	>
		<div
			class="relative flex w-full items-center gap-3 overflow-hidden rounded-[12px_6px_14px_8px] border-3 border-ink bg-[#6f191f] px-3 py-1.5 text-white shadow-[3px_3px_0_var(--color-ink)] [@media(max-height:520px)]:hidden"
		>
			<!-- Brass screws on the console plate -->
			<span class="pointer-events-none absolute inset-1" aria-hidden="true">
				<span class="absolute start-0 top-0 size-1 rounded-full bg-ink/50"></span>
				<span class="absolute end-0 top-0 size-1 rounded-full bg-ink/50"></span>
				<span class="absolute start-0 bottom-0 size-1 rounded-full bg-ink/50"></span>
				<span class="absolute end-0 bottom-0 size-1 rounded-full bg-ink/50"></span>
			</span>
			{@render hud()}
		</div>

		<KillswitchCanvas {game} />
	</section>

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="killswitch"
		{modeName}
		isNewBest={game.isNewBest}
		outcome={game.won ? 'won' : 'lost'}
		title={game.won ? m.killswitch_victory_title() : m.killswitch_gameover_title()}
		drawBoard={game.drawBoard}
		onRetry={() => game.start()}
	>
		{#if game.won}
			<div class="mb-2 flex justify-center"><MazeStars stars={game.stars} class="size-10" /></div>
		{/if}
		<dl class="flex flex-wrap justify-center gap-x-6 gap-y-2 font-display">
			<div class="flex flex-col items-center">
				<dt class="text-xs font-bold uppercase">{m.killswitch_stat_wave()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.wave}/{WAVE_COUNT}</dd>
			</div>
			<div class="flex flex-col items-center">
				<dt class="text-xs font-bold uppercase">{m.killswitch_stat_cuts()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.cuts}</dd>
			</div>
			<div class="flex flex-col items-center">
				<dt class="text-xs font-bold uppercase">{m.killswitch_stat_streak()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.bestStreak}</dd>
			</div>
			<div class="flex flex-col items-center">
				<dt class="text-xs font-bold uppercase">{m.killswitch_stat_perfects()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.perfects}</dd>
			</div>
			<div class="flex flex-col items-center">
				<dt class="text-xs font-bold uppercase">{m.killswitch_stat_accuracy()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{Math.round(game.accuracy * 100)}%</dd>
			</div>
		</dl>
	</GameOverModal>
</GameShell>

<style>
	/* Warning lamps on the console plate: dark until their condition is on */
	.console-lamp {
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 999px;
		border: 2px solid var(--color-ink);
		background: color-mix(in srgb, var(--lamp) 22%, #241014);
		box-shadow: inset 0 1px 2px rgb(0 0 0 / 0.5);
	}

	.console-lamp.is-on {
		background: var(--lamp);
		box-shadow:
			0 0 7px var(--lamp),
			0 0 2px var(--lamp);
		animation: console-lamp-blink 1.4s steps(2, jump-none) infinite;
	}

	.lamp-red {
		--lamp: var(--color-tie-red);
	}

	.lamp-amber {
		--lamp: var(--color-explosion-yellow);
	}

	.lamp-cyan {
		--lamp: #67e8f9;
	}

	@keyframes console-lamp-blink {
		50% {
			opacity: 0.55;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.console-lamp.is-on {
			animation: none;
		}
	}
</style>
