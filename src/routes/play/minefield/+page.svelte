<!--
	Hormuz Minefield: the difficulty cards are the start screen. Picking one lays a fresh strait
	right away on the same page, and the back link returns to the cards while a game is shown.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import FlagModeToggle from '#lib/components/FlagModeToggle.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import MineGrid, { convoyDurationMs } from '#lib/components/MineGrid.svelte';
	import MinefieldScoreBreakdown from '#lib/components/MinefieldScoreBreakdown.svelte';
	import MinefieldDifficultyPicker, {
		DIFFICULTY_NAMES
	} from '#lib/components/MinefieldDifficultyPicker.svelte';
	import MinefieldStraitScene from '#lib/components/MinefieldStraitScene.svelte';
	import MinefieldStraitStrip from '#lib/components/MinefieldStraitStrip.svelte';
	import MinefieldVictory from '#lib/components/MinefieldVictory.svelte';
	import PauseOverlay from '#lib/components/PauseOverlay.svelte';
	import SubmarineTool from '#lib/components/SubmarineTool.svelte';
	import TankerQueue from '#lib/components/TankerQueue.svelte';
	import { onAppHidden, prefersReducedMotion } from '#lib/game/loop.js';
	import { TANKER_COUNT, type DifficultyId } from '#lib/game/minefield/difficulty.js';
	import { drawMinefieldBoard } from '#lib/game/minefield/drawBoard.js';
	import { formatTime } from '#lib/game/minefield/scoring.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { ScoreCard } from '#lib/services/share.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { MinefieldGame } from '#lib/stores/minefieldGame.svelte.js';
	import { spriteSrc } from '#lib/theme/sprites.js';
	import IconArrowRight from '~icons/lucide/arrow-right';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconTimer from '~icons/lucide/timer';

	const game = new MinefieldGame();
	const reducedMotion = prefersReducedMotion();

	// The difficulty cards come first; picking one starts a game on this page
	let picking = $state(true);
	let victoryOpen = $state(false);
	let gameOverOpen = $state(false);
	let showTutorial = $state(false);

	onMount(() => {
		showTutorial = firstPlay('minefield');
	});

	const modeName = $derived(
		`${m.mode_minefield_name()} (${DIFFICULTY_NAMES[game.difficultyId]()})`
	);
	const drawBoard: ScoreCard['drawBoard'] = (context, x, y, size) =>
		drawMinefieldBoard(game.board, game.channel, context, x, y, size);

	const status = $derived.by(() => {
		const event = game.event;
		if (event?.kind === 'explosion') return m.minefield_status_explosion();
		if (event?.kind === 'defused') return m.minefield_status_defused({ count: event.count });
		if (event?.kind === 'needs-water') return m.minefield_status_needs_water();
		if (game.isOver) return '';
		if (game.tool === 'submarine') return m.minefield_submarine_armed();
		if (game.tool === 'flag') return m.minefield_status_flag_mode();
		return game.phase === 'ready' ? m.minefield_status_start() : '';
	});

	// The timer only ticks while a run is live; picking, pausing and the end screens cost no timer
	$effect(() => {
		if (game.phase !== 'playing' || game.paused) return;
		const timer = setInterval(() => game.tick(), 250);
		return () => clearInterval(timer);
	});

	// Leaving the tab or window pauses the clock and hides the board
	$effect(() => onAppHidden(() => game.pause()));

	// End screens appear once the explosion or the convoy has had its moment
	$effect(() => {
		const phase = game.phase;
		if (phase !== 'won' && phase !== 'lost') {
			victoryOpen = false;
			gameOverOpen = false;
			return;
		}
		const delay =
			phase === 'won'
				? reducedMotion
					? 500
					: convoyDurationMs(game.channel?.length ?? 0, game.tankersLeft) + 300
				: reducedMotion
					? 300
					: 1100;
		const timer = setTimeout(() => {
			if (phase === 'won') victoryOpen = true;
			else gameOverOpen = true;
		}, delay);
		return () => clearTimeout(timer);
	});

	function pick(id: DifficultyId) {
		victoryOpen = false;
		gameOverOpen = false;
		game.newGame(id);
		picking = false;
	}

	function backToPicker() {
		game.pause();
		victoryOpen = false;
		gameOverOpen = false;
		picking = true;
	}

	function playAgain() {
		victoryOpen = false;
		gameOverOpen = false;
		game.newGame();
	}
</script>

<GameShell
	title={m.mode_minefield_name()}
	score={game.score}
	best={game.bestScore}
	confirmLeave={!picking && game.phase === 'playing'}
	backTo={picking ? undefined : backToPicker}
>
	{#snippet actions()}
		{#if !picking && game.phase === 'playing'}
			<button
				type="button"
				class="btn-chunky px-3 py-1 text-sm"
				onclick={() => (game.paused ? game.resume() : game.pause())}
			>
				{#if game.paused}
					<IconPlay class="size-4" aria-hidden="true" />
					{m.game_resume()}
				{:else}
					<IconPause class="size-4" aria-hidden="true" />
					{m.game_pause()}
				{/if}
			</button>
		{/if}
	{/snippet}

	{#if picking}
		<div class="mx-auto flex w-full max-w-xl flex-col gap-4 px-2 py-2">
			<div class="sticker strait-hero overflow-hidden" style:--tilt="-0.7deg">
				<MinefieldStraitScene class="block w-full" />
			</div>
			{#if showTutorial}
				<p class="text-sm leading-snug opacity-80">{m.minefield_help()}</p>
			{/if}
			<MinefieldDifficultyPicker selected={game.difficultyId} onpick={pick} />
		</div>
	{:else}
		<div class="flex shrink-0 flex-wrap items-center gap-2 font-display font-bold">
			<span class="-rotate-1 rounded-md border-2 border-ink bg-khaki px-2 py-0.5">
				{m.minefield_current_difficulty({ level: DIFFICULTY_NAMES[game.difficultyId]() })}
			</span>
			<span
				class="flex items-center gap-1 rounded-md border-2 border-ink bg-paper px-2 py-0.5 tabular-nums"
			>
				<IconTimer class="size-4" aria-hidden="true" />
				<span class="sr-only">{m.minefield_time_label()}:</span>
				{formatTime(game.result ? game.result.seconds : game.elapsedMs / 1000)}
			</span>
			<span
				class="flex rotate-1 items-center gap-1 rounded-md border-2 border-ink bg-paper px-2 py-0.5 tabular-nums"
			>
				<img src={spriteSrc('mine')} alt="" class="size-4" />
				<span class="sr-only">{m.minefield_mines_left_label()}:</span>
				{game.minesLeft}
			</span>
		</div>

		<div class="shrink-0">
			<TankerQueue total={TANKER_COUNT} afloat={game.tankersLeft} />
		</div>

		<!-- The strait takes all the height left over, as large as fits (--compass-h: the strip) -->
		<div class="flex min-h-[12rem] flex-1 items-center justify-center" style:container-type="size">
			<div
				class="board-column flex w-full flex-col gap-1"
				style:--board-ratio={game.board.columns / game.board.rows}
			>
				<div
					data-playfield
					class="strait-band relative overflow-hidden rounded-[8px_4px_10px_6px] border-3 border-ink bg-banner-slate shadow-[2px_2px_0_var(--color-ink)]"
				>
					<MinefieldStraitStrip class="absolute inset-0 h-full w-full" />
					<div
						class="absolute inset-0 flex items-center justify-between gap-1 px-1.5 text-sm font-bold"
					>
						<span class="compass-chip flex items-center gap-1">
							<IconArrowRight class="size-4" aria-hidden="true" />
							<span class="compass-label">{m.minefield_west_label()}</span>
						</span>
						<span class="compass-chip flex items-center gap-1">
							<span class="compass-label">{m.minefield_east_label()}</span>
							<IconArrowRight class="size-4" aria-hidden="true" />
						</span>
					</div>
				</div>
				<div data-playfield class="relative rounded-[10px_6px_12px_8px]">
					<MineGrid
						board={game.board}
						phase={game.phase}
						tool={game.tool}
						channel={game.channel}
						explosionId={game.event?.kind === 'explosion' ? game.event.id : null}
						convoyTankers={game.tankersLeft}
						onactivate={(index) => game.activate(index)}
						onflag={(index) => game.flag(index)}
					/>
					{#if game.paused}
						<PauseOverlay cover hint={m.minefield_paused_hint()} onResume={() => game.resume()} />
					{/if}
				</div>
			</div>
		</div>

		<div class="flex shrink-0 gap-3">
			<FlagModeToggle
				active={game.tool === 'flag'}
				disabled={!game.canAct}
				ontoggle={() => game.toggleFlagMode()}
			/>
			<SubmarineTool
				armed={game.tool === 'submarine'}
				left={game.submarinesLeft}
				disabled={!game.canAct}
				ontoggle={() => game.toggleSubmarine()}
			/>
		</div>

		<p class="min-h-6 shrink-0 text-center font-semibold" role="status" aria-live="polite">
			{status}
		</p>
		{#if showTutorial}
			<p class="shrink-0 text-sm leading-snug opacity-80">{m.minefield_help()}</p>
		{/if}
	{/if}
</GameShell>

<GameOverModal
	open={gameOverOpen}
	score={game.score}
	mode="minefield"
	{modeName}
	isNewBest={game.result?.isNewBestScore ?? false}
	title={m.minefield_loss_title()}
	{drawBoard}
	onRetry={playAgain}
>
	{#if game.result}
		<MinefieldScoreBreakdown score={game.result.score} />
	{/if}
</GameOverModal>

<MinefieldVictory
	open={victoryOpen}
	result={game.result}
	tankers={game.tankersLeft}
	{modeName}
	{drawBoard}
	onPlayAgain={playAgain}
	onChangeDifficulty={backToPicker}
/>

<style>
	.board-column {
		--compass-h: 2.5rem;
		max-width: calc((100cqh - var(--compass-h)) * var(--board-ratio));
	}

	.strait-band {
		height: 2.25rem;
		container-type: inline-size;
	}

	.compass-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		padding: 0 0.4rem;
		border: 2px solid var(--color-ink);
		border-radius: 999px;
		background: var(--color-paper);
		font-size: 0.75rem;
		line-height: 1.15;
		white-space: nowrap;
		box-shadow: 1.5px 1.5px 0 var(--color-ink);
	}

	/* A very narrow band (a tall board on a short phone) keeps only the arrows */
	@container (max-width: 180px) {
		.compass-chip {
			padding: 0 0.25rem;
		}

		.compass-label {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}

	/* Sideways phones: the board needs the height more than the strip needs to show */
	@media (max-height: 560px) {
		.board-column {
			--compass-h: 0rem;
		}

		.strait-band {
			display: none;
		}
	}

	/* Short screens: the start screen keeps the difficulty cards above the fold */
	@media (max-height: 480px) {
		.strait-hero {
			display: none;
		}
	}
</style>
