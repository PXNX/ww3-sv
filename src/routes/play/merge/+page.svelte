<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import CharacterMascot from '#lib/components/CharacterMascot.svelte';
	import Confetti from '#lib/components/Confetti.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import MergeGrid from '#lib/components/MergeGrid.svelte';
	import MergeShip from '#lib/components/MergeShip.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import { MAX_SUBMARINES, MAX_TIER, type Direction } from '#lib/game/merge/mergeBoard.js';
	import { drawMergeBoard } from '#lib/game/merge/tierStyle.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { MergeGame, noticeText, shipName } from '#lib/stores/mergeGame.svelte.js';
	import { CHARACTER_NAME } from '#lib/theme/character.js';
	import { spriteSrc } from '#lib/theme/sprites.js';
	import IconHelp from '~icons/lucide/circle-help';
	import IconRotate from '~icons/lucide/rotate-ccw';
	import IconCollision from '~icons/fluent-emoji/collision';
	import { tutorialSteps } from './tutorial.js';

	const objectiveName = (name: string) =>
		name === 'oil_tanker'
			? m.merge_objective_oil_tanker()
			: name === 'clear_mines'
				? m.merge_objective_clear_mines()
				: name === 'triple'
					? m.merge_objective_triple()
					: name === 'rich'
						? m.merge_objective_rich()
						: m.merge_objective_ferry();

	const game = new MergeGame();
	onDestroy(() => game.destroy());

	// The how-to-play screen opens on the first visit and whenever the help button is tapped
	let showTutorial = $state(false);
	let boardBump = $state(false);
	let boardBumpTimer: ReturnType<typeof setTimeout> | null = null;
	$effect(() => {
		if (game.notices.some((n) => n.kind === 'combo')) {
			boardBump = false;
			requestAnimationFrame(() => { boardBump = true; });
			if (boardBumpTimer) clearTimeout(boardBumpTimer);
			boardBumpTimer = setTimeout(() => { boardBump = false; }, 260);
		}
	});

	onMount(() => {
		showTutorial = firstPlay('merge');
		if (import.meta.env.DEV) {
			(window as unknown as { __ww3_merge?: MergeGame; __ww3_merge_pop?: (v:number)=>void }).__ww3_merge = game;
			(window as unknown as { __ww3_merge_pop?: (v:number)=>void }).__ww3_merge_pop = (v:number) => showScorePop(v);
		}
	});

	const characterName = $derived(CHARACTER_NAME[getLocale()]);
	const drawBoard = $derived(drawMergeBoard(game.state.board));

	let scorePopEl = $state<HTMLDivElement | null>(null);
	let lastSeenScore = 0;
	let scoreReady = false;
	function showScorePop(value: number) {
		const el = scorePopEl;
		if (!el) return;
		el.textContent = `+${value}`;
		el.classList.remove('merge-score-pop');
		// force reflow to restart animation
		void el.offsetWidth;
		el.classList.add('merge-score-pop');
		el.style.opacity = '';
	}
	$effect(() => {
		const score = game.state.score;
		if (!scoreReady) {
			lastSeenScore = score;
			scoreReady = true;
			return;
		}
		const delta = score - lastSeenScore;
		if (delta > 0) showScorePop(delta);
		lastSeenScore = score;
	});

	// "New game" asks once more before throwing away a running game
	const CONFIRM_MS = 3000;
	let confirmingRestart = $state(false);
	let confirmTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(confirmTimer));

	function newGame() {
		clearTimeout(confirmTimer);
		if (confirmingRestart || game.state.moves === 0) {
			confirmingRestart = false;
			game.restart();
			return;
		}
		confirmingRestart = true;
		confirmTimer = setTimeout(() => (confirmingRestart = false), CONFIRM_MS);
	}

	const KEY_DIRECTIONS: Record<string, Direction> = {
		ArrowUp: 'up',
		ArrowDown: 'down',
		ArrowLeft: 'left',
		ArrowRight: 'right'
	};

	function onKeyDown(event: KeyboardEvent) {
		if (game.over || showTutorial || event.altKey || event.ctrlKey || event.metaKey) return;
		if (event.key === 'Escape') {
			game.cancelSubmarine();
			return;
		}
		const direction = KEY_DIRECTIONS[event.key];
		if (!direction) return;
		event.preventDefault();
		game.move(direction);
	}
</script>

<svelte:window onkeydown={onKeyDown} />

<GameShell
	title={m.mode_merge_name()}
	score={game.state.score}
	best={game.best}
	onQuit={() => game.forfeit()}
	confirmLeave={!game.over && game.state.moves > 0}
>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.merge_help_button()}
			onclick={() => (showTutorial = true)}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.merge_help_button()}</span>
		</button>
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			class:bg-explosion-yellow={confirmingRestart}
			aria-label={confirmingRestart ? m.merge_new_game_confirm() : m.merge_new_game()}
			title={confirmingRestart ? m.merge_new_game_confirm() : m.merge_new_game()}
			onclick={newGame}
		>
			<IconRotate class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">
				{confirmingRestart ? m.merge_new_game_confirm() : m.merge_new_game()}
			</span>
		</button>
	{/snippet}

	<div class="mx-auto flex w-full max-w-md flex-col gap-3">
		{#if game.revived > 0}
			{#key game.revived}
				<div class="revive-banner pointer-events-none mx-auto flex w-fit items-center gap-2 rounded-full border-3 border-ink bg-khaki px-4 py-2 font-display text-lg font-bold shadow-[3px_3px_0_var(--color-ink)]" dir="auto">
					<IconCollision class="size-6" aria-hidden="true" />
					<span>{m.gameover_revive()}!</span>
				</div>
			{/key}
		{/if}
		<!-- Optional goals drawn for this run, with a check as each one is paid out -->
		<div
			class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border-2 border-ink bg-paper px-2 py-1 font-display text-xs font-bold"
		>
			<span class="opacity-70">{m.merge_objectives_label()}</span>
			{#each game.objectives as objective (objective.id)}
				{@const done = game.objectiveComplete(objective)}
				<span
					class="inline-flex items-center gap-1"
					class:opacity-50={done}
					class:line-through={done}
				>
					<span aria-hidden="true">{done ? '✓' : '○'}</span>
					{objectiveName(objective.name)}
					<span class="tabular-nums opacity-70"
						>{game.objectiveValue(objective)}/{objective.target}</span
					>
				</span>
			{/each}
		</div>

		<!-- The mascot reacts to the board and announces mines, combos and clears -->
		<div class="flex min-h-12 items-center gap-3">
			<CharacterMascot pose={game.mood} class="w-11 shrink-0 -rotate-3 sm:w-16" />
			<div class="flex-1" role="status" aria-live="polite">
				{#key game.noticeKey}
					{#if game.notices.length > 0}
						{@const hot = game.notices.some((n) => n.kind === 'combo' || n.kind === 'mines-cleared' || n.kind === 'submarine-earned' || n.kind === 'submarine')}
						{@const danger = game.notices.some((n) => n.kind === 'mine-dropped')}
						<p
							class="sticker pop-in px-3 py-1.5 text-sm leading-snug font-bold {hot ? 'notice-hot' : ''} {danger ? 'notice-danger' : ''}"
							style:--tilt="1deg"
						>
							{game.notices.map(noticeText).join(' ')}
						</p>
					{/if}
				{/key}
			</div>
		</div>

		<div class="flex flex-wrap items-center justify-between gap-2">
			<span class="font-display text-sm font-bold" class:mine-warning={game.movesUntilMine <= 1}>
				{m.merge_next_mine({ count: game.movesUntilMine })}
			</span>
			{#if game.state.submarines === 0}
				<span
					class="inline-flex items-center gap-2 rounded-md border-2 border-ink bg-sand px-2 py-1 text-sm font-bold opacity-80"
				>
					<img src={spriteSrc('submarine')} alt="" class="h-5 grayscale" />
					{m.merge_submarine_used()}
				</span>
			{:else if game.targeting}
				<button
					type="button"
					class="btn-chunky bg-explosion-yellow px-3 py-1 text-sm"
					aria-pressed="true"
					onclick={() => game.cancelSubmarine()}
				>
					<img src={spriteSrc('submarine')} alt="" class="h-5" />
					{m.merge_submarine_cancel()}
				</button>
			{:else}
				<button
					type="button"
					class="btn-chunky px-3 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-60"
					class:bg-explosion-yellow={game.stuck && game.submarineReady}
					class:urgent={game.stuck && game.submarineReady}
					class:sub-ready={game.submarineReady && !game.stuck}
					aria-pressed="false"
					disabled={!game.submarineReady}
					onclick={() => game.toggleSubmarine()}
				>
					<img src={spriteSrc('submarine')} alt="" class="h-5" />
					{m.merge_submarine_button()} × {game.state.submarines}
				</button>
			{/if}
		</div>
		<p class="-mt-2 min-h-5 text-end text-xs">
			{#if game.targeting}
				{m.merge_submarine_hint()}
			{:else if game.state.submarines > 0 && !game.submarineReady}
				{m.merge_submarine_no_mines()}
			{/if}
		</p>

		<div class="relative rounded-[16px_10px_18px_12px]" data-tutorial="board" class:mine-danger={game.movesUntilMine <= 1 && !game.over} class:board-bump={boardBump}>
			<MergeGrid {game} />
			<div bind:this={scorePopEl} class="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 font-display text-3xl font-bold text-explosion-yellow drop-shadow-[2px_2px_0_#111]" style:opacity="0"></div>
			{#if !game.over && game.best > 0 && game.state.score > game.best}
				<div class="new-best-pill pointer-events-none absolute left-1/2 top-12 z-20 -translate-x-1/2 rounded-full border-2 border-ink bg-explosion-yellow px-3 py-1 font-display text-sm font-bold shadow-[2px_2px_0_var(--color-ink)]">
					{m.parking_new_best()}
				</div>
			{/if}

			{#if game.celebrating}
				<div
					class="absolute inset-0 z-10 flex items-center justify-center overflow-hidden p-4"
					role="status"
				>
					<Confetti />
					<div
						class="sticker pop-in flex flex-col items-center gap-2 p-4 text-center"
						style:--tilt="-2deg"
					>
						<div class="mega-ship"><MergeShip tier={MAX_TIER} class="w-28" /></div>
						<h2 class="text-2xl font-bold">{m.merge_mega_title()}</h2>
						<p class="leading-snug">{m.merge_mega_message({ characterName })}</p>
						<button
							type="button"
							class="btn-chunky bg-explosion-yellow"
							onclick={() => game.dismissCelebration()}
						>
							{m.merge_mega_continue()}
						</button>
					</div>
				</div>
			{/if}
		</div>

		<div class="flex flex-col gap-1 text-sm leading-snug">
			{#if game.bestTier}
				<p class="font-bold">{m.merge_best_ship({ ship: shipName(game.bestTier) })}</p>
			{/if}
		</div>
	</div>
</GameShell>

<InteractiveTutorial
	open={showTutorial}
	title={m.merge_tutorial_title()}
	steps={tutorialSteps()}
	closeLabel={m.merge_tutorial_close()}
	onclose={() => (showTutorial = false)}
/>

<GameOverModal
	open={game.over}
	score={game.state.score}
	mode="merge"
	modeName={m.mode_merge_name()}
	isNewBest={game.isNewBest}
	title={m.merge_gameover_title()}
	{drawBoard}
	onRetry={() => game.restart()}
	onRevive={() => game.revive()}
>
	<dl class="grid grid-cols-3 gap-2 text-sm">
		<div class="flex flex-col items-center gap-1 rounded-md border-2 border-ink bg-sand p-2">
			<dt class="font-bold">{m.merge_stat_biggest_ship()}</dt>
			<dd class="flex flex-col items-center leading-tight">
				<MergeShip tier={Math.max(game.state.highestTier, 1)} class="w-10" />
				{shipName(game.state.highestTier)}
			</dd>
		</div>
		<div class="flex flex-col items-center gap-1 rounded-md border-2 border-ink bg-sand p-2">
			<dt class="font-bold">{m.merge_stat_moves()}</dt>
			<dd class="font-display text-2xl font-bold">{game.state.moves}</dd>
		</div>
		<div class="flex flex-col items-center gap-1 rounded-md border-2 border-ink bg-sand p-2">
			<dt class="font-bold">{m.merge_stat_mines_cleared()}</dt>
			<dd class="font-display text-2xl font-bold">{game.state.minesDestroyed}</dd>
		</div>
	</dl>
</GameOverModal>

<style>
	.urgent {
		animation: nudge 800ms ease-in-out infinite;
	}

	@keyframes nudge {
		50% {
			rotate: -4deg;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.urgent {
			animation: none;
		}
	}
	.revive-banner {
		animation: revive-banner 1.2s ease-out forwards;
	}
	@keyframes revive-banner {
		0% { opacity: 0; transform: translateY(-10px) scale(0.8); }
		20% { opacity: 1; transform: translateY(0) scale(1.06); }
		100% { opacity: 0; transform: translateY(-18px) scale(1); }
	}
	@media (prefers-reduced-motion: reduce) {
		.revive-banner { animation: none; }
	}
	:global(.merge-score-pop) {
		animation: merge-score-pop 900ms cubic-bezier(0.22, 1.2, 0.36, 1) forwards;
	}
	@keyframes merge-score-pop {
		0% { opacity: 0; transform: translate(-50%, 12px) scale(0.7); }
		20% { opacity: 1; transform: translate(-50%, -8px) scale(1.15); }
		60% { opacity: 1; transform: translate(-50%, -18px) scale(1); }
		100% { opacity: 0; transform: translate(-50%, -34px) scale(0.96); }
	}
	@media (prefers-reduced-motion: reduce) {
		:global(.merge-score-pop) { animation: none; }
	}
	.sub-ready {
		animation: sub-ready 1.6s ease-in-out infinite;
	}
	@keyframes sub-ready {
		0%, 100% { transform: translateY(0); box-shadow: 4px 4px 0 var(--color-ink); }
		50% { transform: translateY(-2px); box-shadow: 5px 7px 0 var(--color-ink); }
	}
	@media (prefers-reduced-motion: reduce) {
		.sub-ready { animation: none; }
	}
	.mine-warning {
		color: var(--color-tie-red);
		animation: mine-warning 700ms ease-in-out infinite;
	}
	@keyframes mine-warning {
		0%, 100% { transform: scale(1); opacity: 1; }
		50% { transform: scale(1.06); opacity: 0.75; }
	}
	@media (prefers-reduced-motion: reduce) {
		.mine-warning { animation: none; }
	}
	.notice-danger {
		background: #ffd6d6;
		border-color: var(--color-tie-red);
		animation: notice-hot 500ms cubic-bezier(0.2, 1.2, 0.4, 1);
	}
	.notice-hot {
		background: var(--color-explosion-yellow);
		animation: notice-hot 500ms cubic-bezier(0.2, 1.2, 0.4, 1);
	}
	@keyframes notice-hot {
		0% { transform: scale(0.92) rotate(-1deg); }
		60% { transform: scale(1.04) rotate(0.5deg); }
		100% { transform: scale(1) rotate(0deg); }
	}
	@media (prefers-reduced-motion: reduce) {
		.notice-hot, .notice-danger { animation: none; }
	}
	.mega-ship {
		animation: mega-ship 1.2s ease-in-out infinite;
		filter: drop-shadow(0 8px 10px rgba(0,0,0,0.25));
	}
	@keyframes mega-ship {
		0%, 100% { transform: translateY(0) rotate(-2deg) scale(1); }
		25% { transform: translateY(-8px) rotate(2deg) scale(1.04); }
		50% { transform: translateY(-2px) rotate(-1deg) scale(1.01); }
		75% { transform: translateY(-10px) rotate(1.5deg) scale(1.05); }
	}
	@media (prefers-reduced-motion: reduce) {
		.mega-ship { animation: none; }
	}
	.mine-danger {
		box-shadow: 0 0 0 3px rgba(229, 72, 77, 0.35);
		animation: mine-danger 900ms ease-in-out infinite;
	}
	@keyframes mine-danger {
		0%, 100% { box-shadow: 0 0 0 2px rgba(229, 72, 77, 0.2); }
		50% { box-shadow: 0 0 0 5px rgba(229, 72, 77, 0.45); }
	}
	@media (prefers-reduced-motion: reduce) {
		.mine-danger { animation: none; }
	}
	.new-best-pill {
		animation: new-best-pill 900ms cubic-bezier(0.2, 1.3, 0.4, 1);
	}
	@keyframes new-best-pill {
		0% { transform: translate(-50%, -8px) scale(0.7); opacity: 0; }
		40% { transform: translate(-50%, 0) scale(1.08); opacity: 1; }
		100% { transform: translate(-50%, 0) scale(1); opacity: 1; }
	}
	@media (prefers-reduced-motion: reduce) {
		.new-best-pill { animation: none; }
	}
	.board-bump {
		animation: board-bump 240ms cubic-bezier(0.2, 0.9, 0.3, 1.2);
	}
	@keyframes board-bump {
		0% { transform: scale(1); }
		35% { transform: scale(0.985) translateY(2px); }
		70% { transform: scale(1.01) translateY(-2px); }
		100% { transform: scale(1) translateY(0); }
	}
	@media (prefers-reduced-motion: reduce) {
		.board-bump { animation: none; }
	}
</style>
