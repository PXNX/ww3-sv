<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import CharacterMascot from '#lib/components/CharacterMascot.svelte';
	import Confetti from '#lib/components/Confetti.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import MergeGrid from '#lib/components/MergeGrid.svelte';
	import MergeHarborScene from '#lib/components/MergeHarborScene.svelte';
	import MergeShip from '#lib/components/MergeShip.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import { MAX_TIER, type Direction } from '#lib/game/merge/mergeBoard.js';
	import { drawMergeBoard } from '#lib/game/merge/tierStyle.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { MergeGame, noticeText, shipName } from '#lib/stores/mergeGame.svelte.js';
	import { CHARACTER_NAME } from '#lib/theme/character.js';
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
			requestAnimationFrame(() => {
				boardBump = true;
			});
			if (boardBumpTimer) clearTimeout(boardBumpTimer);
			boardBumpTimer = setTimeout(() => {
				boardBump = false;
			}, 260);
		}
	});

	onMount(() => {
		showTutorial = firstPlay('merge');
		if (import.meta.env.DEV) {
			(
				window as unknown as { __ww3_merge?: MergeGame; __ww3_merge_pop?: (v: number) => void }
			).__ww3_merge = game;
			(window as unknown as { __ww3_merge_pop?: (v: number) => void }).__ww3_merge_pop = (
				v: number
			) => showScorePop(v);
		}
	});

	const characterName = $derived(CHARACTER_NAME[getLocale()]);
	const drawBoard = $derived(drawMergeBoard(game.state.board));

	let scorePopEl = $state<HTMLDivElement | null>(null);
	let celebrationButton = $state<HTMLButtonElement>();
	// The celebration covers the board: keyboard players land on its one action
	$effect(() => {
		if (game.celebrating) celebrationButton?.focus();
	});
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
		if (
			game.over ||
			game.celebrating ||
			showTutorial ||
			event.altKey ||
			event.ctrlKey ||
			event.metaKey
		)
			return;
		if (event.key === 'Escape') {
			// A revival pick cannot be cancelled once the token is spent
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

	<div class="mx-auto flex w-full max-w-md flex-col gap-3 [@media(min-height:900px)]:max-w-xl">
		{#if game.revived > 0}
			<!-- Zero-height anchor: the banner floats over the page instead of pushing the board down -->
			<div class="relative h-0">
				{#key game.revived}
					<div
						class="revive-banner pointer-events-none absolute inset-x-0 top-0 z-30 mx-auto flex w-fit items-center gap-2 rounded-full border-3 border-ink bg-khaki px-4 py-2 font-display text-lg font-bold shadow-[3px_3px_0_var(--color-ink)]"
						dir="auto"
					>
						<IconCollision class="size-6" aria-hidden="true" />
						<span>{m.gameover_revived_banner()}</span>
					</div>
				{/key}
			</div>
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
						{@const hot = game.notices.some(
							(n) => n.kind === 'combo' || n.kind === 'mines-cleared' || n.kind === 'revived'
						)}
						{@const danger = game.notices.some((n) => n.kind === 'mine-dropped')}
						<p
							class="sticker pop-in px-3 py-1.5 text-sm leading-snug font-bold {hot
								? 'notice-hot'
								: ''} {danger ? 'notice-danger' : ''}"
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
			{#if game.targeting}
				<span
					class="revive-hint inline-flex items-center gap-2 rounded-md border-2 border-ink bg-explosion-yellow px-2 py-1 text-sm font-bold"
				>
					<IconCollision class="size-5" aria-hidden="true" />
					{m.merge_revive_hint()}
				</span>
			{/if}
		</div>

		<!-- The shipyard strip: a postcard of the harbor the ships come from -->
		<div class="harbor-strip sticker mx-auto w-full overflow-hidden p-0" style:--tilt="-0.5deg">
			<MergeHarborScene class="block w-full" />
		</div>

		<div
			class="relative rounded-[16px_10px_18px_12px]"
			data-tutorial="board"
			class:mine-danger={game.movesUntilMine <= 1 && !game.over}
			class:board-bump={boardBump}
		>
			<MergeGrid {game} />
			<div
				bind:this={scorePopEl}
				class="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 font-display text-3xl font-bold text-explosion-yellow drop-shadow-[2px_2px_0_#111]"
				style:opacity="0"
			></div>
			{#if !game.over && game.best !== null && game.best > 0 && game.state.score > game.best}
				<div
					class="new-best-pill pointer-events-none absolute top-12 left-1/2 z-20 -translate-x-1/2 rounded-full border-2 border-ink bg-explosion-yellow px-3 py-1 font-display text-sm font-bold shadow-[2px_2px_0_var(--color-ink)]"
				>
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
							bind:this={celebrationButton}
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
	<div class="flex w-full flex-col gap-2">
		<div class="sticker overflow-hidden p-0" style:--tilt="1deg">
			<MergeHarborScene class="block w-full" />
		</div>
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
	</div>
</GameOverModal>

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
	@keyframes banner-fade {
		0%,
		60% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		/* Still fade out, or the banner would stay on screen for good */
		.revive-banner {
			animation: banner-fade 1s ease-out forwards;
		}
	}
	:global(.merge-score-pop) {
		animation: merge-score-pop 900ms cubic-bezier(0.22, 1.2, 0.36, 1) forwards;
	}
	@keyframes merge-score-pop {
		0% {
			opacity: 0;
			transform: translate(-50%, 12px) scale(0.7);
		}
		20% {
			opacity: 1;
			transform: translate(-50%, -8px) scale(1.15);
		}
		60% {
			opacity: 1;
			transform: translate(-50%, -18px) scale(1);
		}
		100% {
			opacity: 0;
			transform: translate(-50%, -34px) scale(0.96);
		}
	}
	@keyframes merge-score-fade {
		0%,
		50% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		/* A plain fade: with no animation the "+N" would stay visible once the inline opacity is cleared */
		:global(.merge-score-pop) {
			animation: merge-score-fade 900ms ease-out forwards;
		}
	}
	.revive-hint {
		animation: revive-hint 1.2s ease-in-out infinite;
	}
	@keyframes revive-hint {
		50% {
			transform: scale(1.04) rotate(-0.5deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.revive-hint {
			animation: none;
		}
	}
	.mine-warning {
		color: var(--color-tie-red);
		animation: mine-warning 700ms ease-in-out infinite;
	}
	@keyframes mine-warning {
		0%,
		100% {
			transform: scale(1);
			opacity: 1;
		}
		50% {
			transform: scale(1.06);
			opacity: 0.75;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.mine-warning {
			animation: none;
		}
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
		0% {
			transform: scale(0.92) rotate(-1deg);
		}
		60% {
			transform: scale(1.04) rotate(0.5deg);
		}
		100% {
			transform: scale(1) rotate(0deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.notice-hot,
		.notice-danger {
			animation: none;
		}
	}
	.mega-ship {
		animation: mega-ship 1.2s ease-in-out infinite;
		filter: drop-shadow(0 8px 10px rgba(0, 0, 0, 0.25));
	}
	@keyframes mega-ship {
		0%,
		100% {
			transform: translateY(0) rotate(-2deg) scale(1);
		}
		25% {
			transform: translateY(-8px) rotate(2deg) scale(1.04);
		}
		50% {
			transform: translateY(-2px) rotate(-1deg) scale(1.01);
		}
		75% {
			transform: translateY(-10px) rotate(1.5deg) scale(1.05);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.mega-ship {
			animation: none;
		}
	}
	.mine-danger {
		box-shadow: 0 0 0 3px rgba(229, 72, 77, 0.35);
		animation: mine-danger 900ms ease-in-out infinite;
	}
	@keyframes mine-danger {
		0%,
		100% {
			box-shadow: 0 0 0 2px rgba(229, 72, 77, 0.2);
		}
		50% {
			box-shadow: 0 0 0 5px rgba(229, 72, 77, 0.45);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.mine-danger {
			animation: none;
		}
	}
	.new-best-pill {
		animation: new-best-pill 900ms cubic-bezier(0.2, 1.3, 0.4, 1);
	}
	@keyframes new-best-pill {
		0% {
			transform: translate(-50%, -8px) scale(0.7);
			opacity: 0;
		}
		40% {
			transform: translate(-50%, 0) scale(1.08);
			opacity: 1;
		}
		100% {
			transform: translate(-50%, 0) scale(1);
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.new-best-pill {
			animation: none;
		}
	}
	.board-bump {
		animation: board-bump 240ms cubic-bezier(0.2, 0.9, 0.3, 1.2);
	}
	@keyframes board-bump {
		0% {
			transform: scale(1);
		}
		35% {
			transform: scale(0.985) translateY(2px);
		}
		70% {
			transform: scale(1.01) translateY(-2px);
		}
		100% {
			transform: scale(1) translateY(0);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.board-bump {
			animation: none;
		}
	}
	/* The harbor postcard is a luxury: on a landscape phone's sliver of height the board keeps the room */
	.harbor-strip {
		display: block;
	}
	@container (max-height: 440px) {
		.harbor-strip {
			display: none;
		}
	}
</style>
