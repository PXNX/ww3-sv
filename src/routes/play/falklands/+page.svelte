<!--
	Falklands (improvements 5.1): a task force races the other fleet across the South Atlantic.
	Each day the player picks a speed, the weather decides whether a sprint is allowed, and the
	fuel gauge decides how long the race can last. Seven days of talks open a deal that wins later
	and scores lower, which is the joke: the war is the fast path.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import FalklandsField from '#lib/components/FalklandsField.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import { DIPLOMACY_TARGET, DISTANCE } from '#lib/game/falklands/config.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { FalklandsGame } from '#lib/stores/falklandsGame.svelte.js';
	import IconCalendarDays from '~icons/lucide/calendar-days';
	import IconHelp from '~icons/lucide/circle-help';
	import IconHandshake from '~icons/lucide/handshake';
	import IconRadar from '~icons/lucide/radar';
	import { tutorialSteps } from './tutorial.js';

	const game = new FalklandsGame();
	const modeName = m.mode_falklands_name();

	let showTutorial = $state(false);
	onMount(() => {
		game.loadBest();
		showTutorial = firstPlay('falklands');
	});

	const warProgress = $derived(Math.min(98, (game.playerAt / DISTANCE) * 100));
	const enemyProgress = $derived(Math.min(98, (game.enemyAt / DISTANCE) * 100));

	const gameOverTitle = $derived(
		game.outcome === 'peace'
			? m.falklands_gameover_peace()
			: game.outcome === 'enemy'
				? m.falklands_gameover_enemy()
				: game.outcome === 'stranded'
					? m.falklands_gameover_stranded()
					: game.outcome === 'sunk'
						? m.falklands_gameover_sunk()
						: m.falklands_gameover_military()
	);
</script>

<GameShell
	title={modeName}
	score={game.score}
	best={game.best}
	confirmLeave={game.status === 'playing'}
>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.falklands_help_button()}
			onclick={() => (showTutorial = true)}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.falklands_help_button()}</span>
		</button>
	{/snippet}

	<section
		data-tutorial="playfield"
		class="mx-auto flex w-full max-w-xl flex-1 flex-col items-center gap-2"
	>
		<div
			class="flex w-full flex-col gap-1.5 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-2 shadow-[3px_3px_0_var(--color-ink)]"
		>
			<div class="flex items-center justify-between gap-2">
				<p
					dir="auto"
					data-tutorial="hud-day"
					class="flex items-center gap-1.5 font-display text-sm font-bold tabular-nums sm:text-base"
				>
					<IconCalendarDays class="size-4 shrink-0" aria-hidden="true" />
					{m.falklands_hud_day({ day: game.day })}
				</p>
				<p
					dir="auto"
					data-tutorial="hud-talks"
					class="flex items-center gap-1.5 font-display text-sm font-bold tabular-nums sm:text-base"
				>
					<IconHandshake class="size-4 shrink-0" aria-hidden="true" />
					{m.falklands_hud_talks({ count: game.talks, target: DIPLOMACY_TARGET })}
				</p>
				<button
					type="button"
					class="btn-chunky flex items-center gap-1 px-2 py-1.5 text-xs"
					disabled={game.spotter <= 0}
					onclick={() => game.spot()}
				>
					<IconRadar class="size-3.5" aria-hidden="true" />
					{m.falklands_spotter({ count: game.spotter })}
				</button>
			</div>
			<!-- A thin campaign line: the port, the task force and the other fleet -->
			<div class="relative h-1.5 w-full rounded-full bg-ink/10" aria-hidden="true">
				<span
					class="absolute inset-y-0 left-0 rounded-full bg-[#2f5d8a]"
					style:width="{warProgress}%"
				></span>
				<span
					class="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink bg-[#a34a3a]"
					style:left="{enemyProgress}%"
				></span>
				<span
					class="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink bg-[#f4f1de]"
					style:left="{warProgress}%"
				></span>
				<span
					class="absolute top-1/2 right-0 size-2 -translate-y-1/2 rounded-full border border-ink bg-[#7f9a5e]"
				></span>
			</div>
		</div>

		<FalklandsField {game} tutorialOpen={showTutorial} />
	</section>

	<InteractiveTutorial
		open={showTutorial}
		title={m.falklands_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.falklands_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="falklands"
		{modeName}
		isNewBest={game.isNewBest}
		title={gameOverTitle}
		drawBoard={game.drawBoard}
		onRetry={() => game.start()}
	>
		<p
			class="mb-2 flex justify-center gap-1 text-4xl"
			role="img"
			aria-label={m.falklands_stars_aria({ count: game.stars })}
		>
			{#each [1, 2, 3] as n (n)}
				<span class="star-pop" class:opacity-25={n > game.stars} style:--n={n} aria-hidden="true"
					>★</span
				>
			{/each}
		</p>
		<dl class="grid grid-cols-3 gap-2 font-display text-sm">
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.falklands_stat_days()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.day}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.falklands_stat_fuel()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.fuel}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.falklands_stat_talks()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.talks}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.falklands_stat_hull()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.hull}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.falklands_stat_streak()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.bestStreak}</dd>
			</div>
		</dl>
	</GameOverModal>
</GameShell>

<style>
	.star-pop {
		display: inline-block;
		animation: star-pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
		animation-delay: calc(var(--n) * 0.18s);
	}
	@keyframes star-pop {
		from {
			transform: scale(0) rotate(-40deg);
		}
		to {
			transform: scale(1) rotate(0);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.star-pop {
			animation: none;
		}
	}
</style>
