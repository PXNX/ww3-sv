<!--
	Block Puzzle mode (requirements Section 2): pick one of three pieces, place it on the board,
	and clear full rows and columns. The game ends when none of the offered pieces fits.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { BlocksGame } from '#lib/stores/blocksGame.svelte.js';
	import type { ObjectiveId } from '#lib/game/blocks/objectives.js';
	import type { Piece } from '#lib/game/blocks/pieces.js';
	import type { MascotPose } from '#lib/theme/character.js';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import { PointerDrag, clamp } from '#lib/game/pointerDrag.js';
	import BlocksCell, { KIND_HEX } from '#lib/components/BlocksCell.svelte';
	import BlocksMetronome from '#lib/components/BlocksMetronome.svelte';
	import BlocksWorkshopScene from '#lib/components/BlocksWorkshopScene.svelte';
	import CharacterMascot from '#lib/components/CharacterMascot.svelte';
	import Confetti from '#lib/components/Confetti.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import Grid from '#lib/components/Grid.svelte';
	import PieceTray from '#lib/components/PieceTray.svelte';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import IconCollision from '~icons/fluent-emoji/collision';
	import IconSparkles from '~icons/fluent-emoji/sparkles';

	// Opened from a chat's game message: no bonus objectives, so every run in that chat counts alike,
	// and no back link, since Telegram's game browser has no start screen to go back to
	const groupGame = telegram().isGroupGame('blocks');
	const game = new BlocksGame({ objectives: !groupGame });
	const reducedMotion = prefersReducedMotion();

	/** Short labels for the three objective cards; fixed targets keep the copy parameterless */
	const OBJECTIVE_LABEL: Record<ObjectiveId, () => string> = {
		double: () => m.blocks_objective_double(),
		triple: () => m.blocks_objective_triple(),
		lines: () => m.blocks_objective_lines(),
		cascade: () => m.blocks_objective_cascade(),
		pieces: () => m.blocks_objective_pieces(),
		combo: () => m.blocks_objective_combo()
	};

	let showTutorial = $state(false);
	onMount(() => {
		showTutorial = firstPlay('blocks');
		if (import.meta.env.DEV)
			(window as unknown as { __ww3_blocks?: BlocksGame }).__ww3_blocks = game;
	});

	let gridRef: Grid | undefined = $state();
	let boardWrap: HTMLDivElement | undefined = $state();

	// A placement that clears nothing settles the board; a clear gets the Grid's own jolt instead.
	// Played with the Web Animations API so the Grid is not re-created (and focus lost) per move.
	$effect(() => {
		const placed = game.placement;
		if (!placed || game.feedback || reducedMotion || !boardWrap) return;
		boardWrap.animate(
			[
				{ transform: 'translateY(0) scale(1)' },
				{ transform: 'translateY(2px) scale(0.995, 0.985)', offset: 0.35 },
				{ transform: 'translateY(-2px) scale(1.003, 1.01)', offset: 0.65 },
				{ transform: 'translateY(0) scale(1)' }
			],
			{ duration: 220, easing: 'cubic-bezier(0.2, 0.9, 0.35, 1.2)' }
		);
	});
	let aim = $state<{ row: number; col: number } | null>(null);
	/** A short hint after a tap that did nothing; the id replays the pop-in */
	let notice = $state<{ text: string; id: number } | null>(null);
	let noticeId = 0;

	const preview = $derived(aim && game.selectedPiece ? game.preview(aim.row, aim.col) : null);

	// Dragging a tray piece onto the board (shared PointerDrag helper). A press below DRAG_THRESHOLD of
	// movement is left to the tray's own click handling (tap-to-select); crossing it promotes to a real
	// drag. The piece is drawn at board-cell size and stays exactly where it was grabbed
	// (position = pointer + grab offset, no easing and no lift): the point grabbed on the tray piece
	// maps to the same relative point on the board-sized piece. The ghost on the board shows where it
	// would snap; the piece only snaps (and is placed) when released. The drag runs until the pointer
	// is released: moving over full cells, other pieces or off the board only changes the preview, and
	// a pointercancel drops the piece back to the tray.
	const DRAG_THRESHOLD = 6;
	/** Ignore the click a browser may still fire on the tray right after a drag ended */
	const CLICK_AFTER_DRAG_MS = 400;
	/** A press on a tray piece waiting to become a drag */
	let pending: {
		index: number;
		piece: Piece;
		/** Board cell size and gap in pixels, measured when the press began */
		cell: number;
		gap: number;
		/** Where on the piece it was grabbed, as a share of its width and height */
		grabX: number;
		grabY: number;
		/** Width of the tray art in pixels, so the drag can grow out of it without a jump */
		trayWidth: number;
		/** Which piece was selected before the press, to go back to on a cancel */
		selectedBefore: number | null;
	} | null = null;
	let drag = $state<{
		piece: Piece;
		/** Top-left corner of the piece in viewport pixels */
		x: number;
		y: number;
		cell: number;
		gap: number;
		grabX: number;
		grabY: number;
		/** Scale the ghost starts at, so it matches the tray piece it was picked up from */
		pickup: number;
	} | null>(null);
	let dragEndedAt = 0;
	/** Replays the board's start beat on every new run */
	let introKey = $state(0);

	// A cosmetic spring on the dragged piece: a flick tips it the way it is pulled and it settles
	// back, while the piece's actual position stays exactly under the pointer.
	let wobble = $state(0);
	let wobbleVelocity = 0;
	let wobbleFrame = 0;
	let wobbleLast = 0;

	function settleWobble(now: number) {
		const dt = Math.min(0.05, Math.max(0.001, (now - wobbleLast) / 1000));
		wobbleLast = now;
		wobbleVelocity += (-180 * wobble - 14 * wobbleVelocity) * dt;
		wobble = clamp(wobble + wobbleVelocity * dt, -8, 8);
		if (Math.abs(wobble) < 0.05 && Math.abs(wobbleVelocity) < 0.5) {
			wobble = 0;
			wobbleVelocity = 0;
			wobbleFrame = 0;
			return;
		}
		wobbleFrame = requestAnimationFrame(settleWobble);
	}

	function kickWobble(dx: number) {
		if (reducedMotion) return;
		wobbleVelocity = clamp(wobbleVelocity + dx * 6, -400, 400);
		if (!wobbleFrame) {
			wobbleLast = performance.now();
			wobbleFrame = requestAnimationFrame(settleWobble);
		}
	}

	function stopWobble() {
		if (wobbleFrame) cancelAnimationFrame(wobbleFrame);
		wobbleFrame = 0;
		wobble = 0;
		wobbleVelocity = 0;
	}

	onDestroy(stopWobble);

	/** The board cell the dragged piece's top-left corner snaps to, or null when it is off the board */
	function aimFor(current: NonNullable<typeof drag>) {
		const board = gridRef?.metrics();
		if (!board) return null;
		const { piece, cell, gap } = current;
		const pitch = cell + gap;
		const width = piece.width * pitch - gap;
		const height = piece.height * pitch - gap;
		// At least half a cell of the piece has to hang over the board
		const margin = pitch / 2;
		const overlaps =
			current.x + width > board.left + margin &&
			current.x < board.left + board.width - margin &&
			current.y + height > board.top + margin &&
			current.y < board.top + board.height - margin;
		if (!overlaps) return null;
		const size = game.board.size;
		// Clamp to the board so a piece near an edge stays fully on it instead of falling off
		return {
			col: clamp(Math.round((current.x - board.left) / pitch), 0, size - piece.width),
			row: clamp(Math.round((current.y - board.top) / pitch), 0, size - piece.height)
		};
	}

	const dragger = new PointerDrag({
		threshold: DRAG_THRESHOLD,
		onStart: (session) => {
			if (!pending) return;
			stopWobble();
			const { index, piece, cell, gap, grabX, grabY } = pending;
			// Select without toggling: dragging a piece that was already tapped must keep it selected
			if (game.selected !== index) game.select(index);
			notice = null;
			const width = piece.width * (cell + gap) - gap;
			const art = pending.trayWidth;
			drag = {
				piece,
				x: session.position.x,
				y: session.position.y,
				cell,
				gap,
				grabX,
				grabY,
				pickup: clamp(art / Math.max(width, 1), 0.2, 1)
			};
			aim = aimFor(drag);
		},
		onMove: (session) => {
			if (!drag) return;
			kickWobble(session.position.x - drag.x);
			drag = { ...drag, x: session.position.x, y: session.position.y };
			aim = aimFor(drag);
		},
		onEnd: (session) => {
			if (!drag) return;
			const target = aimFor({ ...drag, x: session.position.x, y: session.position.y });
			stopDrag();
			// Dropping off the board leaves the piece selected, so it can simply be tried again
			if (target) place(target.row, target.col);
		},
		onCancel: () => {
			const selectedBefore = pending?.selectedBefore ?? null;
			stopDrag();
			// The piece goes back: nothing is placed, and the selection is as it was before the press
			if (game.selected !== selectedBefore) game.select(selectedBefore);
		}
	});

	function stopDrag() {
		stopWobble();
		drag = null;
		aim = null;
		dragEndedAt = performance.now();
	}

	function beginDragCandidate(index: number, event: PointerEvent) {
		const piece = game.tray[index];
		if (game.over || !piece) return;
		const button = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
		const art = button?.querySelector('[data-tray-piece]')?.getBoundingClientRect();
		const board = gridRef?.metrics();
		const cell = board?.cell ?? 40;
		const gap = board?.gap ?? 3;
		const grabX = art ? clamp((event.clientX - art.left) / Math.max(art.width, 1), 0, 1) : 0.5;
		const grabY = art ? clamp((event.clientY - art.top) / Math.max(art.height, 1), 0, 1) : 0.5;
		const pickup = {
			index,
			piece,
			cell,
			gap,
			grabX,
			grabY,
			trayWidth: art?.width ?? 0,
			selectedBefore: game.selected
		};
		// The board-sized piece sits with the same point under the pointer as the tray piece had
		const width = piece.width * (cell + gap) - gap;
		const height = piece.height * (cell + gap) - gap;
		const began = dragger.begin(event, {
			origin: { x: event.clientX - grabX * width, y: event.clientY - grabY * height },
			capture: button
		});
		if (began) pending = pickup;
	}

	function windowPointerMove(event: PointerEvent) {
		if (dragger.pointerMove(event) && dragger.dragging) event.preventDefault();
	}

	const MOOD_POSE: Record<typeof game.mood, MascotPose> = {
		winning: 'smug',
		danger: 'sweating',
		neutral: 'idle'
	};

	function place(row: number, col: number) {
		const outcome = game.place(row, col);
		if (outcome === 'placed') {
			notice = null;
			return;
		}
		notice = {
			text: outcome === 'blocked' ? m.blocks_does_not_fit() : m.blocks_pick_first(),
			id: ++noticeId
		};
		// A refused placement shakes the notice and buzzes; the store already sounds a blocked spot
		if (outcome === 'no-selection') soundManager().play('ui-error');
		haptic().play(0.2);
	}

	function select(index: number) {
		game.select(index);
		notice = null;
	}

	function traySelect(index: number) {
		if (performance.now() - dragEndedAt < CLICK_AFTER_DRAG_MS) return;
		select(index);
	}

	function retry() {
		dragger.abort();
		aim = null;
		notice = null;
		game.newGame();
		introKey += 1;
	}

	function keyDown(event: KeyboardEvent) {
		if (game.over || event.ctrlKey || event.metaKey || event.altKey) return;
		const slot = ['1', '2', '3'].indexOf(event.key);
		if (slot >= 0) {
			event.preventDefault();
			select(slot);
		} else if (event.key === 'Escape') {
			// Mid-drag, Escape drops the piece back; otherwise it just deselects
			if (dragger.dragging) dragger.abort();
			else game.select(null);
		}
	}

	/** Draws the final board onto the share card */
	function drawBoard(context: CanvasRenderingContext2D, x: number, y: number, size: number) {
		const board = game.board;
		const gap = 6;
		const cell = (size - gap * (board.size + 1)) / board.size;
		context.fillStyle = '#7c8c5c';
		context.fillRect(x, y, size, size);
		context.lineWidth = 4;
		context.strokeStyle = '#111111';
		board.cells.forEach((kind, index) => {
			const cellX = x + gap + (index % board.size) * (cell + gap);
			const cellY = y + gap + Math.floor(index / board.size) * (cell + gap);
			context.fillStyle = kind ? KIND_HEX[kind] : '#8e9c6e';
			context.fillRect(cellX, cellY, cell, cell);
			if (kind) context.strokeRect(cellX, cellY, cell, cell);
		});
	}
</script>

<svelte:window
	onkeydown={keyDown}
	onpointermove={windowPointerMove}
	onpointerup={(event) => dragger.pointerUp(event)}
	onpointercancel={(event) => dragger.pointerCancel(event)}
/>

<GameShell
	title={m.mode_blocks_name()}
	score={game.score}
	best={game.best}
	onQuit={() => game.forfeit()}
	confirmLeave={!game.over && game.score > 0}
	compact
	back={!groupGame}
>
	<div class="flex items-end gap-2 sm:gap-3">
		<CharacterMascot pose={MOOD_POSE[game.mood]} class="w-11 shrink-0 -rotate-3 sm:w-20" />
		<div
			class="relative min-h-12 flex-1 rounded-[14px_8px_12px_6px] border-3 border-ink bg-paper px-2.5 py-1 shadow-[3px_3px_0_var(--color-ink)] sm:min-h-16 sm:px-3 sm:py-2"
			role="status"
		>
			{#if game.feedback}
				{#key game.feedback.id}
					<p
						class="pop-in flex flex-wrap items-baseline gap-x-2 font-display text-base leading-tight font-bold sm:text-lg"
					>
						<span>
							{game.feedback.lines > 1
								? m.blocks_lines_cleared({ lines: game.feedback.lines })
								: m.blocks_line_cleared()}
						</span>
						<span class="text-tie-red" dir="ltr">
							{m.blocks_points({ points: game.feedback.points })}
						</span>
						{#if game.feedback.streak > 1}
							<span class="rotate-2 rounded-md border-2 border-ink bg-explosion-yellow px-1.5">
								{m.blocks_combo({ streak: game.feedback.streak })}
							</span>
						{/if}
						{#if game.feedback.cascade > 1}
							<span
								class="pop-in -rotate-1 rounded-md border-2 border-ink bg-tie-red px-1.5 text-paper"
							>
								{m.blocks_cascade_label()} x{game.feedback.cascade}
							</span>
						{/if}
						{#if game.feedback.objectives.length > 0}
							<span class="rotate-1 rounded-md border-2 border-ink bg-explosion-yellow px-1.5">
								{m.blocks_objective_complete()}
							</span>
						{/if}
					</p>
				{/key}
			{:else if notice}
				{#key notice.id}
					<p class="notice-shake pop-in font-bold text-tie-red">{notice.text}</p>
				{/key}
			{:else if showTutorial}
				<p class="text-xs leading-snug sm:text-sm">{m.blocks_instructions()}</p>
			{/if}
			<!-- The cascade meter is always visible, so a clear streak has a place on screen -->
			<div class="mt-1 flex items-center gap-1.5 text-[0.7rem] leading-none font-bold">
				<span>{m.blocks_cascade_label()}</span>
				<span class="flex gap-0.5" aria-hidden="true">
					{#each [1, 2, 3] as tier (tier)}
						<span
							class="h-1.5 w-4 rounded-[2px] border border-ink transition-all"
							class:bg-explosion-yellow={game.cascade >= tier}
							class:bg-khaki={game.cascade < tier}
							class:cascade-lit={game.cascade >= tier}
						></span>
					{/each}
				</span>
				{#if game.nextCascadePoints > 0}
					<span class="cascade-bonus ms-auto text-tie-red">
						{m.blocks_cascade_bonus({ points: game.nextCascadePoints })}
					</span>
				{/if}
			</div>
		</div>
		<!-- The workshop metronome keeps the beat next to the mascot -->
		<svg
			viewBox="-18 -46 36 48"
			class="h-12 w-9 shrink-0 sm:h-16 sm:w-12"
			aria-hidden="true"
			focusable="false"
		>
			<BlocksMetronome />
		</svg>
	</div>

	{#if game.objectives.length > 0}
		<section
			class="rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-2 py-1 shadow-[3px_3px_0_var(--color-ink)] sm:py-1.5"
			aria-label={m.blocks_objectives_title()}
		>
			<div class="flex items-baseline justify-between gap-2">
				<h2 class="text-xs font-bold">{m.blocks_objectives_title()}</h2>
				<span class="text-[0.65rem] font-bold tabular-nums" dir="ltr">
					{game.objectivesDone}/{game.objectives.length}
				</span>
			</div>
			<ul class="mt-0.5 grid grid-cols-3 gap-1 sm:mt-1 sm:gap-1.5">
				{#each game.objectives as objective (objective.id)}
					<li
						class="flex flex-col gap-0.5 rounded-md border-2 border-ink px-1 py-0.5"
						class:bg-explosion-yellow={objective.done}
						class:bg-sand={!objective.done}
					>
						<span class="text-[0.65rem] leading-tight font-bold">
							{OBJECTIVE_LABEL[objective.id]()}
						</span>
						<span class="flex items-baseline justify-between gap-1 text-[0.6rem] leading-none">
							<span class="font-bold tabular-nums" dir="ltr">
								{objective.done
									? m.blocks_objective_done()
									: `${objective.progress}/${objective.target}`}
							</span>
							<span class="font-bold opacity-70" dir="ltr">+{objective.bonus}</span>
						</span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<!-- The workshop the blocks come from; hidden on short screens, where the board needs the room -->
	<div
		class="workshop-strip sticker mx-auto w-full max-w-[26rem] overflow-hidden p-0"
		style:--tilt="-0.5deg"
	>
		<BlocksWorkshopScene class="w-full" />
	</div>

	<div class="relative">
		<!-- Feedback overlays are absolutely positioned so they never shift the board layout -->
		<div class="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col items-center gap-1">
			{#if game.revived > 0}
				{#key game.revived}
					<div
						class="revive-banner flex w-fit items-center gap-2 rounded-full border-3 border-ink bg-khaki px-4 py-2 font-display text-lg font-bold shadow-[3px_3px_0_var(--color-ink)]"
						dir="auto"
					>
						<IconCollision class="size-6" aria-hidden="true" />
						<span>{m.gameover_revived_banner()}</span>
					</div>
				{/key}
			{/if}

			{#if game.perfectClear > 0}
				{#key game.perfectClear}
					<div
						class="perfect-burst flex w-fit items-center gap-2 rounded-full border-3 border-ink bg-khaki px-4 py-2 font-display text-xl font-bold shadow-[3px_3px_0_var(--color-ink)]"
						dir="auto"
					>
						<IconSparkles class="size-6" aria-hidden="true" />
						<span>{m.blocks_perfect_clear()}</span>
					</div>
				{/key}
			{/if}
		</div>
		{#if game.perfectClear > 0}
			<!-- A perfect clear rains confetti over the emptied board -->
			<div class="pointer-events-none absolute inset-0 z-30 overflow-hidden" aria-hidden="true">
				{#key game.perfectClear}
					<Confetti />
				{/key}
			</div>
		{/if}
		{#key introKey}
			<div class="board-intro relative">
				<div
					class="intro-ready pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
				>
					<span
						class="rotate-[-4deg] rounded-xl border-3 border-ink bg-explosion-yellow px-4 py-1.5 font-display text-2xl font-black uppercase shadow-[3px_3px_0_var(--color-ink)]"
					>
						{m.blocks_ready()}
					</span>
				</div>
				<div class="relative" bind:this={boardWrap}>
					<Grid
						bind:this={gridRef}
						board={game.board}
						{preview}
						feedback={game.feedback}
						placement={game.placement}
						danger={game.fits.filter(Boolean).length === 1 && !game.over}
						{reducedMotion}
						onaim={(cell) => (aim = cell)}
						onplace={place}
					/>
				</div>
			</div>
		{/key}
	</div>

	<PieceTray
		tray={game.tray}
		fits={game.fits}
		selected={game.selected}
		disabled={game.over}
		onselect={traySelect}
		ondragstart={beginDragCandidate}
	/>

	{#if showTutorial}
		<p class="hidden text-center text-xs sm:block">{m.blocks_keyboard_hint()}</p>
	{/if}
</GameShell>

{#if drag}
	<div
		class="pointer-events-none fixed top-0 left-0 z-50 will-change-transform"
		style:transform="translate3d({drag.x}px, {drag.y}px, 0)"
	>
		<!-- The piece grows from tray size to board size around the point the player grabbed -->
		<span
			data-playfield
			class="blocks-drag-piece grid opacity-80 drop-shadow-[3px_5px_0_rgb(0_0_0_/_0.35)]"
			style:transform-origin="{drag.grabX * 100}% {drag.grabY * 100}%"
			style:rotate="{wobble}deg"
			style:--pickup={drag.pickup}
			style:gap="{drag.gap}px"
			style:grid-template-columns="repeat({drag.piece.width}, {drag.cell}px)"
			style:grid-template-rows="repeat({drag.piece.height}, {drag.cell}px)"
		>
			{#each drag.piece.cells as [row, col] (`${row},${col}`)}
				<span style:grid-row={row + 1} style:grid-column={col + 1}>
					<BlocksCell kind={drag.piece.kind} class="w-full" />
				</span>
			{/each}
		</span>
	</div>
{/if}

<GameOverModal
	open={game.over}
	score={game.score}
	mode="blocks"
	modeName={m.mode_blocks_name()}
	isNewBest={game.isNewBest}
	{drawBoard}
	onRetry={retry}
	onRevive={() => game.revive()}
>
	<div class="flex w-full flex-col gap-2">
		<div class="sticker overflow-hidden p-0" style:--tilt="1deg">
			<BlocksWorkshopScene class="w-full" />
		</div>
		{#if game.objectives.length > 0}
			<div class="rounded-lg border-2 border-ink bg-sand p-2 text-start">
				<p class="text-xs font-bold">
					{m.blocks_objectives_title()}
					<span class="ms-1 tabular-nums" dir="ltr">
						{game.objectivesDone}/{game.objectives.length}
					</span>
				</p>
				<ul class="mt-1 flex flex-col gap-1">
					{#each game.objectives as objective (objective.id)}
						<li class="flex items-center gap-1.5 text-xs">
							<span
								class="inline-flex size-4 shrink-0 items-center justify-center rounded-full border-2 border-ink text-[0.6rem] leading-none font-bold"
								class:bg-explosion-yellow={objective.done}
								class:bg-paper={!objective.done}
								aria-hidden="true"
							>
								{objective.done ? '✓' : '×'}
							</span>
							<span class="min-w-0 flex-1">{OBJECTIVE_LABEL[objective.id]()}</span>
							<span class="shrink-0 font-bold tabular-nums" dir="ltr">
								{objective.done
									? `+${objective.bonus}`
									: `${objective.progress}/${objective.target}`}
							</span>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
		<dl
			class="grid gap-2 text-center {game.objectives.length > 0
				? 'grid-cols-2 sm:grid-cols-4'
				: 'grid-cols-3'}"
		>
			<div class="rounded-lg border-2 border-ink bg-sand p-1">
				<dt class="text-xs font-bold">{m.blocks_stat_lines()}</dt>
				<dd class="font-display text-xl font-bold tabular-nums">{game.linesCleared}</dd>
			</div>
			<div class="rounded-lg border-2 border-ink bg-sand p-1">
				<dt class="text-xs font-bold">{m.blocks_stat_pieces()}</dt>
				<dd class="font-display text-xl font-bold tabular-nums">{game.piecesPlaced}</dd>
			</div>
			<div class="rounded-lg border-2 border-ink bg-sand p-1">
				<dt class="text-xs font-bold">{m.blocks_stat_streak()}</dt>
				<dd class="font-display text-xl font-bold tabular-nums">{game.longestStreak}</dd>
			</div>
			{#if game.objectives.length > 0}
				<div class="rounded-lg border-2 border-ink bg-sand p-1">
					<dt class="text-xs font-bold">{m.blocks_stat_objectives()}</dt>
					<dd class="font-display text-xl font-bold tabular-nums">{game.objectivesDone}</dd>
				</div>
			{/if}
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
	/* The piece grows from the tray to board size when it is picked up */
	@keyframes blocks-drag-pickup {
		from {
			scale: var(--pickup, 0.55);
		}
		to {
			scale: 1;
		}
	}

	.blocks-drag-piece {
		animation: blocks-drag-pickup 140ms var(--ease-spring) both;
	}

	@media (prefers-reduced-motion: reduce) {
		.blocks-drag-piece {
			animation: none;
		}
	}
	.board-intro {
		animation: board-intro 420ms cubic-bezier(0.2, 1.35, 0.4, 1);
	}
	@keyframes board-intro {
		from {
			opacity: 0;
			transform: translateY(-16px) scale(0.95);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}
	.intro-ready {
		animation: intro-ready 1000ms ease-out forwards;
	}
	@keyframes intro-ready {
		0% {
			opacity: 0;
			scale: 0.6;
		}
		15% {
			opacity: 1;
			scale: 1.1;
		}
		25% {
			scale: 1;
		}
		70% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			scale: 0.98;
		}
	}
	.notice-shake {
		animation: notice-shake 320ms cubic-bezier(0.36, 0.07, 0.19, 0.97);
	}
	@keyframes notice-shake {
		0%,
		100% {
			transform: translateX(0);
		}
		25% {
			transform: translateX(-4px) rotate(-1deg);
		}
		50% {
			transform: translateX(4px) rotate(1deg);
		}
		75% {
			transform: translateX(-2px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.notice-shake {
			animation: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.board-intro,
		.intro-ready {
			animation: none;
		}
		.intro-ready {
			display: none;
		}
	}
	.perfect-burst {
		animation: perfect-burst 950ms cubic-bezier(0.2, 1.2, 0.35, 1) forwards;
	}
	@keyframes perfect-burst {
		0% {
			opacity: 0;
			transform: translateY(10px) scale(0.6) rotate(-6deg);
		}
		20% {
			opacity: 1;
			transform: translateY(-6px) scale(1.2) rotate(3deg);
		}
		45% {
			opacity: 1;
			transform: translateY(0) scale(1) rotate(-1deg);
		}
		100% {
			opacity: 0;
			transform: translateY(-14px) scale(0.98);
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
		/* Still fade the banners out, or they would stay over the board for good */
		.perfect-burst,
		.revive-banner {
			animation: banner-fade 1s ease-out forwards;
		}
	}
	.cascade-lit {
		box-shadow: 0 0 6px rgba(245, 200, 58, 0.8);
		animation: cascade-lit 700ms cubic-bezier(0.2, 1.2, 0.4, 1);
	}
	@keyframes cascade-lit {
		0% {
			transform: scaleY(0.5) scaleX(0.8);
		}
		50% {
			transform: scaleY(1.4) scaleX(1.05);
		}
		100% {
			transform: scaleY(1) scaleX(1);
		}
	}
	.cascade-bonus {
		animation: cascade-bonus 900ms ease-in-out infinite alternate;
	}
	@keyframes cascade-bonus {
		from {
			opacity: 0.75;
			transform: translateX(0);
		}
		to {
			opacity: 1;
			transform: translateX(-2px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.cascade-lit,
		.cascade-bonus {
			animation: none;
		}
	}
	/* The workshop scene is a luxury: in a landscape phone's sliver of height the board keeps the room */
	.workshop-strip {
		display: block;
	}
	@container (max-height: 540px) {
		.workshop-strip {
			display: none;
		}
	}
</style>
