/*
 * Offers three pieces per turn. The pick is random, but pieces that fit somewhere on the current
 * board are weighted up, and the fuller the board, the stronger that bias (adaptive difficulty).
 * Beyond fitting at all, a piece earns a little more weight when it has many places to go (the
 * board is tight and fragmented) or when it could finish a line right now (a row or column is one
 * piece away). The bias is capped, and pieces that do not fit keep a weight, so trays stay
 * unpredictable and a game can still end.
 */
import { pickWeighted, type Random } from '#lib/game/random.js';
import { fillRatio, legalAnchors, type Board } from './board';
import { PIECES, type Piece } from './pieces';

export const TRAY_SIZE = 3;

/** Extra weight a fitting piece gets on a completely full board (scaled down by the fill ratio) */
export const MAX_PLACEABLE_BIAS = 4;
/** Extra weight for every legal spot, capped so a very open piece does not take over the tray */
export const FLEX_BIAS = 0.1;
export const MAX_FLEX_SPOTS = 8;
/** Extra weight for each line the piece could complete at once */
export const CLEAR_BIAS = 2.5;

/** Relative weight of a piece that fits, compared with a weight of 1 for a piece that does not */
export function placeableWeight(board: Board): number {
	return 1 + MAX_PLACEABLE_BIAS * fillRatio(board);
}

/** How many cells of every row and column are already filled */
function lineCounts(board: Board): { rows: number[]; cols: number[] } {
	const rows = Array.from({ length: board.size }, () => 0);
	const cols = Array.from({ length: board.size }, () => 0);
	for (let row = 0; row < board.size; row++) {
		for (let col = 0; col < board.size; col++) {
			if (board.cells[row * board.size + col] === null) continue;
			rows[row]!++;
			cols[col]!++;
		}
	}
	return { rows, cols };
}

/**
 * The most lines a piece could complete in one placement, over all of its legal spots. Lines are
 * counted, not cells, so a spot that finishes a row and a column counts twice.
 */
function bestClear(
	board: Board,
	piece: Piece,
	anchors: readonly (readonly [number, number])[]
): number {
	const counts = lineCounts(board);
	let best = 0;
	for (const [anchorRow, anchorCol] of anchors) {
		const rows = new Map<number, number>();
		const cols = new Map<number, number>();
		for (const [row, col] of piece.cells) {
			const absoluteRow = anchorRow + row;
			const absoluteCol = anchorCol + col;
			rows.set(absoluteRow, (rows.get(absoluteRow) ?? 0) + 1);
			cols.set(absoluteCol, (cols.get(absoluteCol) ?? 0) + 1);
		}
		let clears = 0;
		for (const [row, added] of rows) if (counts.rows[row]! + added === board.size) clears++;
		for (const [col, added] of cols) if (counts.cols[col]! + added === board.size) clears++;
		if (clears > best) best = clears;
	}
	return best;
}

/** The weight of one piece on this board: fitting, flexible and line-finishing pieces score higher */
export function pieceWeight(board: Board, piece: Piece, bias = placeableWeight(board)): number {
	const anchors = legalAnchors(board, piece);
	if (anchors.length === 0) return 1;
	const flex = Math.min(anchors.length, MAX_FLEX_SPOTS) * FLEX_BIAS;
	return bias + flex + bestClear(board, piece, anchors) * CLEAR_BIAS;
}

export function generateTray(
	board: Board,
	random: Random,
	pieces: readonly Piece[] = PIECES
): Piece[] {
	const bias = placeableWeight(board);
	const weighted = pieces.map((piece) => ({
		item: piece,
		weight: pieceWeight(board, piece, bias)
	}));
	return Array.from({ length: TRAY_SIZE }, () => pickWeighted(random, weighted));
}
