<!--
	4D Chess board. Tap one of your pieces, then a highlighted square; a ball card is thrown by
	tapping one of the highlighted enemy pieces. The board always stays left-to-right (also in
	Persian and Arabic) so files and ranks match what the player sees. Your pieces are ivory,
	Putin's are red.

	Drawn as a real wooden set: a polished walnut frame with an inlaid brass line, maple and walnut
	squares with their grain, carved coordinates on the rails, and the captured pieces of each side
	resting in the rail in front of its player. The last move leaves amber markers, a checked king
	glows, and the picked-up piece lifts off the board.
-->
<script lang="ts">
	import {
		colOf,
		PIECE_VALUE,
		rowOf,
		squareName,
		type Board,
		type Color,
		type PieceType,
		type PromotionType
	} from '#lib/game/chess/chess.js';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { ChessGame } from '#lib/stores/chessGame.svelte.js';
	import ChessPiece from './ChessPiece.svelte';

	let { game }: { game: ChessGame } = $props();

	const PIECE_NAMES: Record<PieceType, () => string> = {
		p: m.chess_piece_pawn,
		n: m.chess_piece_knight,
		b: m.chess_piece_bishop,
		r: m.chess_piece_rook,
		q: m.chess_piece_queen,
		k: m.chess_piece_king
	};

	const PROMOTIONS: PromotionType[] = ['q', 'r', 'b', 'n'];
	const RANKS = [8, 7, 6, 5, 4, 3, 2, 1];
	const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

	const reducedMotion = prefersReducedMotion();

	/** The promotion dialog is blocking: it takes focus and gives it back when it closes */
	let promotionBox: HTMLDivElement | undefined = $state();
	let promotionReturnFocus: HTMLElement | null = null;
	$effect(() => {
		if (!game.promotion) return;
		promotionReturnFocus =
			document.activeElement instanceof HTMLElement ? document.activeElement : null;
		promotionBox?.querySelector<HTMLButtonElement>('button')?.focus();
		return () => promotionReturnFocus?.focus();
	});

	/** Keeps Tab inside the promotion dialog while it is open */
	function onKeydown(event: KeyboardEvent) {
		if (!promotionBox || event.key !== 'Tab') return;
		const buttons = [...promotionBox.querySelectorAll<HTMLButtonElement>('button')];
		if (buttons.length === 0) return;
		const first = buttons[0];
		const last = buttons[buttons.length - 1];
		const active = document.activeElement;
		if (event.shiftKey && (active === first || !promotionBox.contains(active))) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && (active === last || !promotionBox.contains(active))) {
			event.preventDefault();
			first.focus();
		}
	}

	const board = $derived(game.match.position.board);
	const lastMove = $derived(game.match.lastMove);
	const moveTargets = $derived(new Set(game.moveTargets));
	const cardTargets = $derived(new Set(game.cardTargets));
	const checkedKing = $derived(game.checkedKing);

	type ArmyPiece = Exclude<PieceType, 'k'>;
	const ARMY: Record<ArmyPiece, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
	const CAPTURE_ORDER: ArmyPiece[] = ['q', 'r', 'b', 'n', 'p'];

	/** Pieces of one side that are gone, promotions counted as pawns that changed job */
	function lostPieces(board: Board, color: Color): { type: ArmyPiece; key: string }[] {
		const counts: Record<ArmyPiece, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
		for (const piece of board) {
			if (!piece || piece.color !== color || piece.type === 'k') continue;
			counts[piece.type]++;
		}
		const promoted =
			Math.max(0, counts.q - ARMY.q) +
			Math.max(0, counts.r - ARMY.r) +
			Math.max(0, counts.b - ARMY.b) +
			Math.max(0, counts.n - ARMY.n);
		return CAPTURE_ORDER.flatMap((type) => {
			const missing = ARMY[type] - counts[type] - (type === 'p' ? promoted : 0);
			return Array.from({ length: Math.max(0, missing) }, (_, index) => ({
				type,
				key: `${color}-${type}-${index}`
			}));
		});
	}

	const lost = $derived({ w: lostPieces(board, 'w'), b: lostPieces(board, 'b') });

	/** Material balance in pawns: positive is the player ahead, negative is Putin ahead */
	const material = $derived(
		board.reduce(
			(sum, piece) =>
				sum +
				(piece && piece.type !== 'k'
					? PIECE_VALUE[piece.type] * (piece.color === 'w' ? 1 : -1)
					: 0),
			0
		)
	);

	function label(square: number): string {
		const piece = board[square];
		const name = squareName(square);
		if (!piece) return name;
		const type = PIECE_NAMES[piece.type]();
		return piece.color === 'w'
			? m.chess_square_yours({ square: name, piece: type })
			: m.chess_square_putins({ square: name, piece: type });
	}
</script>

<svelte:window onkeydown={onKeydown} />

<div
	data-playfield
	class="board-root relative size-full select-none"
	class:motion={!reducedMotion}
	role="group"
	aria-label={m.chess_board_label()}
>
	<div
		class="frame relative size-full overflow-hidden rounded-[16px_10px_18px_8px] border-3 border-ink"
	>
		<div class="frame-grid grid size-full">
			<!-- Rail behind Putin's army: the ivory pieces it has taken from you -->
			<div class="rail rail-top" aria-hidden="true">
				<div class="tray">
					<div class="tray-pieces">
						{#each lost.w as piece (piece.key)}
							<span class="tray-slot">
								<ChessPiece type={piece.type} color="w" class="size-full" />
							</span>
						{/each}
					</div>
					{#if material < 0}
						<span class="tray-score">+{-material}</span>
					{/if}
				</div>
			</div>

			<!-- Left rail: carved ranks -->
			<div class="rail rail-side" aria-hidden="true">
				{#each RANKS as rank (rank)}
					<span class="coord">{rank}</span>
				{/each}
			</div>

			<!-- The board itself, sunk into the frame with a brass inlay -->
			<div class="board-inlay">
				<div class="board-grid relative grid size-full grid-cols-8 grid-rows-8">
					{#each board as piece, square (square)}
						{@const dark = (rowOf(square) + colOf(square)) % 2 === 1}
						{@const isTarget = moveTargets.has(square)}
						{@const isCardTarget = cardTargets.has(square)}
						<button
							type="button"
							class="square relative flex items-center justify-center p-0 focus-visible:z-30 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-explosion-yellow"
							class:square-light={!dark}
							class:square-dark={dark}
							aria-label={label(square)}
							aria-pressed={game.selected === square}
							onclick={() => game.pressSquare(square)}
						>
							{#if lastMove && (lastMove.from === square || lastMove.to === square)}
								<span
									class="marker-last"
									class:marker-last-to={lastMove.to === square}
									aria-hidden="true"
								></span>
							{/if}

							{#if game.selected === square}
								<span class="marker-selected" aria-hidden="true"></span>
							{/if}

							{#if checkedKing === square}
								<span class="marker-check" aria-hidden="true"></span>
							{/if}

							{#if piece}
								<span class="piece-wrap pointer-events-none" class:moved={lastMove?.to === square}>
									<ChessPiece
										type={piece.type}
										color={piece.color}
										class="piece size-full drop-shadow-[1px_2px_0_rgb(0_0_0_/_0.32)]"
									/>
								</span>
							{/if}

							{#if isTarget}
								{#if piece}
									<span class="target-capture" aria-hidden="true"></span>
								{:else}
									<span class="target-dot" aria-hidden="true"></span>
								{/if}
							{/if}

							{#if isCardTarget}
								<span class="target-card" aria-hidden="true"></span>
							{/if}
						</button>
					{/each}

					<span class="board-shade pointer-events-none absolute inset-0" aria-hidden="true"></span>
				</div>
			</div>

			<!-- Right rail: the ranks again, for the far side of the table -->
			<div class="rail rail-side rail-right" aria-hidden="true">
				{#each RANKS as rank (rank)}
					<span class="coord">{rank}</span>
				{/each}
			</div>

			<!-- Rail behind your army: the red pieces you have taken, and the files -->
			<div class="rail rail-bottom" aria-hidden="true">
				<div class="tray">
					<div class="tray-pieces">
						{#each lost.b as piece (piece.key)}
							<span class="tray-slot">
								<ChessPiece type={piece.type} color="b" class="size-full" />
							</span>
						{/each}
					</div>
					{#if material > 0}
						<span class="tray-score">+{material}</span>
					{/if}
				</div>
				<div class="files">
					{#each FILES as file (file)}
						<span class="coord">{file}</span>
					{/each}
				</div>
			</div>

			<!-- Brass corner studs -->
			<span class="stud stud-tl" aria-hidden="true"></span>
			<span class="stud stud-tr" aria-hidden="true"></span>
			<span class="stud stud-bl" aria-hidden="true"></span>
			<span class="stud stud-br" aria-hidden="true"></span>
		</div>
	</div>

	{#if game.promotion}
		<div
			bind:this={promotionBox}
			class="absolute inset-0 z-40 flex items-center justify-center bg-stage/60 p-3"
			role="dialog"
			aria-modal="true"
			aria-labelledby="promotion-title"
		>
			<div
				class="sticker pop-in flex max-h-full max-w-full flex-col items-center gap-2 overflow-y-auto p-3"
				style:--tilt="-1deg"
			>
				<p id="promotion-title" class="font-bold">{m.chess_promotion_title()}</p>
				<div class="flex flex-wrap justify-center gap-2">
					{#each PROMOTIONS as type (type)}
						<button
							type="button"
							class="btn-chunky p-2"
							aria-label={PIECE_NAMES[type]()}
							onclick={() => game.choosePromotion(type)}
						>
							<ChessPiece {type} color="w" class="size-9" />
						</button>
					{/each}
				</div>
				<button
					type="button"
					class="text-sm font-semibold underline"
					onclick={() => game.cancelPromotion()}
				>
					{m.chess_promotion_cancel()}
				</button>
			</div>
		</div>
	{/if}
</div>

<style>
	.board-root {
		container-type: size;
	}

	.frame {
		background-color: #6f4a29;
		background-image:
			radial-gradient(ellipse 24% 9% at 18% 26%, rgb(48 26 8 / 0.4), transparent 70%),
			radial-gradient(ellipse 16% 6% at 82% 74%, rgb(48 26 8 / 0.34), transparent 70%),
			radial-gradient(ellipse 40% 12% at 62% 46%, rgb(255 224 170 / 0.08), transparent 70%),
			repeating-linear-gradient(
				92deg,
				rgb(255 224 170 / 0.07) 0 2px,
				transparent 2px 7px,
				rgb(30 15 5 / 0.09) 7px 9px,
				transparent 9px 16px
			),
			repeating-linear-gradient(88deg, rgb(30 15 5 / 0.08) 0 1px, transparent 1px 11px),
			linear-gradient(135deg, #8a5d34, #5d3c22 55%, #7a512d);
		box-shadow:
			4px 4px 0 var(--color-ink),
			inset 0 0 0 2px rgb(255 224 170 / 0.14),
			inset 0 0 0 5px rgb(28 14 4 / 0.18);
	}

	.frame-grid {
		grid-template-columns: 1fr 8fr 1fr;
		grid-template-rows: 1fr 8fr 1fr;
		grid-template-areas:
			'corner-a top corner-b'
			'left board right'
			'corner-c bottom corner-d';
	}

	/* On phones the side rails cannot take enough room without shrinking the squares below a
	   32 px tap target, so keep slimmer rails there and let the board carry the width. */
	@media (max-width: 40rem) {
		.frame-grid {
			grid-template-columns: 0.25fr 8fr 0.25fr;
			grid-template-rows: 0.25fr 8fr 0.25fr;
		}
	}

	.rail {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		background: rgb(28 14 4 / 0.16);
		box-shadow: inset 0 0 8px rgb(20 10 2 / 0.35);
	}

	.rail-top {
		grid-area: top;
		gap: 0.15rem;
	}

	.rail-bottom {
		grid-area: bottom;
		flex-direction: column;
		justify-content: space-between;
		padding: 0.1rem 0 0.15rem;
	}

	.rail-side {
		grid-area: left;
		flex-direction: column;
		justify-content: space-around;
	}

	.rail-right {
		grid-area: right;
	}

	.coord {
		font-family: var(--font-display);
		font-size: clamp(0.4rem, 2cqw, 0.8rem);
		font-weight: 700;
		line-height: 1;
		color: #f3dfae;
		text-shadow:
			0 1px 0 rgb(40 20 4 / 0.85),
			0 -1px 0 rgb(255 236 190 / 0.25);
		opacity: 0.85;
	}

	.files {
		display: flex;
		width: 100%;
		justify-content: space-around;
		align-items: center;
	}

	.tray {
		display: flex;
		max-width: 94%;
		align-items: center;
		justify-content: center;
		gap: 0.15rem;
	}

	.tray-pieces {
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		padding-inline: 0.15rem;
	}

	.tray-slot {
		width: clamp(0.55rem, 3.6cqw, 0.95rem);
		aspect-ratio: 1;
		flex: none;
		margin-inline-start: -0.12rem;
		opacity: 0.92;
		filter: drop-shadow(0 1px 0 rgb(0 0 0 / 0.35));
	}

	.tray-slot:first-child {
		margin-inline-start: 0;
	}

	.tray-score {
		flex: none;
		font-family: var(--font-display);
		font-size: clamp(0.5rem, 2cqw, 0.8rem);
		font-weight: 800;
		line-height: 1;
		color: #ffe9a8;
		text-shadow: 0 1px 0 rgb(40 20 4 / 0.9);
	}

	.board-inlay {
		grid-area: board;
		padding: 2px;
		background: linear-gradient(135deg, #e8cb8b, #8a5a20 28%, #f2d99f 52%, #6d4318 76%, #d9b46f);
		box-shadow:
			inset 0 0 0 1px #3a2412,
			0 1px 3px rgb(0 0 0 / 0.5);
	}

	.board-grid {
		overflow: hidden;
		border-radius: 2px;
		box-shadow:
			inset 0 0 0 1px rgb(58 36 18 / 0.8),
			inset 0 0 16px rgb(0 0 0 / 0.45);
	}

	.square {
		background-size: 100% 100%;
		transition: filter 140ms ease;
	}

	@media (hover: hover) {
		.square:hover {
			filter: brightness(1.06);
		}
	}

	.square-light {
		background-color: #ecd9ab;
		background-image:
			linear-gradient(100deg, rgb(255 250 235 / 0.55), transparent 38%, rgb(122 82 34 / 0.1)),
			repeating-linear-gradient(93deg, rgb(120 80 30 / 0.08) 0 1px, transparent 1px 9px),
			repeating-linear-gradient(2deg, rgb(255 255 255 / 0.05) 0 2px, transparent 2px 6px);
	}

	.square-dark {
		background-color: #a97642;
		background-image:
			linear-gradient(100deg, rgb(255 226 176 / 0.28), transparent 45%, rgb(50 25 5 / 0.28)),
			repeating-linear-gradient(91deg, rgb(45 22 5 / 0.18) 0 1px, transparent 1px 7px),
			repeating-linear-gradient(4deg, rgb(255 230 180 / 0.07) 0 2px, transparent 2px 5px);
	}

	.marker-last {
		position: absolute;
		inset: 0;
		background: rgb(245 200 58 / 0.22);
		box-shadow: inset 0 0 0 2px rgb(245 200 58 / 0.45);
	}

	.marker-last-to {
		background: rgb(245 200 58 / 0.34);
		box-shadow:
			inset 0 0 0 2px rgb(245 200 58 / 0.8),
			inset 0 0 12px rgb(245 200 58 / 0.35);
	}

	.marker-selected {
		position: absolute;
		inset: 2px;
		border: 3px solid var(--color-explosion-yellow);
		border-radius: 3px;
		box-shadow:
			0 0 10px rgb(245 200 58 / 0.7),
			inset 0 0 10px rgb(245 200 58 / 0.35);
	}

	.marker-check {
		position: absolute;
		inset: 0;
		background: radial-gradient(
			circle,
			rgb(229 72 77 / 0.75),
			rgb(229 72 77 / 0.18) 58%,
			transparent 76%
		);
	}

	.target-dot {
		width: 26%;
		aspect-ratio: 1;
		border-radius: 50%;
		border: 2px solid rgb(255 236 190 / 0.6);
		background: radial-gradient(circle at 35% 30%, #5a3516, #2a1708 70%);
		box-shadow:
			0 1px 2px rgb(0 0 0 / 0.45),
			inset 0 1px 1px rgb(255 236 190 / 0.3);
		opacity: 0.88;
	}

	.target-capture {
		position: absolute;
		inset: 6%;
		border-radius: 50%;
		border: 3px solid var(--color-tie-red);
		box-shadow:
			0 0 8px rgb(229 72 77 / 0.55),
			inset 0 0 8px rgb(229 72 77 / 0.35);
	}

	.target-card {
		position: absolute;
		inset: 9%;
		border-radius: 50%;
		border: 3px dashed var(--color-explosion-yellow);
		filter: drop-shadow(0 0 4px rgb(245 200 58 / 0.65));
	}

	.piece-wrap {
		position: absolute;
		inset: 4%;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: transform 160ms var(--ease-spring);
	}

	.square[aria-pressed='true'] .piece-wrap {
		transform: translateY(-6%) scale(1.06);
	}

	.board-shade {
		background:
			radial-gradient(ellipse at center, transparent 55%, rgb(38 20 6 / 0.18) 100%),
			linear-gradient(180deg, rgb(255 255 255 / 0.06), transparent 30%, rgb(0 0 0 / 0.08));
		mix-blend-mode: multiply;
	}

	.stud {
		position: absolute;
		width: clamp(4px, 1.1cqw, 7px);
		aspect-ratio: 1;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 30%, #ffe9ac, #b6842f 55%, #5a3a12);
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.5),
			inset 0 -1px 1px rgb(0 0 0 / 0.35);
	}

	.stud-tl {
		top: 0.2rem;
		left: 0.2rem;
	}

	.stud-tr {
		top: 0.2rem;
		right: 0.2rem;
	}

	.stud-bl {
		bottom: 0.2rem;
		left: 0.2rem;
	}

	.stud-br {
		right: 0.2rem;
		bottom: 0.2rem;
	}

	.motion .marker-check {
		animation: check-pulse 1.1s ease-in-out infinite;
	}

	.motion .target-card {
		animation: spin 6s linear infinite;
	}

	.motion .piece-wrap.moved {
		animation: piece-land 260ms var(--ease-spring);
	}

	@keyframes check-pulse {
		50% {
			opacity: 0.45;
		}
	}

	@keyframes piece-land {
		0% {
			transform: translateY(-14%) scale(1.12);
		}
		60% {
			transform: translateY(2%) scale(0.97);
		}
		100% {
			transform: translateY(0) scale(1);
		}
	}

	/* A board too small for decorations keeps the squares and drops the trays */
	@container (max-width: 330px) {
		.tray {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.marker-check,
		.target-card,
		.piece-wrap {
			animation: none;
			transition: none;
		}
	}
</style>
