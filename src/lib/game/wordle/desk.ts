/*
 * Pure helpers for the Sanctions Wordle desk scene: how the customs officer feels after a guess
 * and the small, stable imperfections that make the board look hand-stamped. No DOM and no
 * randomness, so a re-render never moves a decoration or changes a tile's tilt.
 */
import type { Mark } from './evaluate.js';

export type OfficerMood = 'neutral' | 'pleased' | 'worried' | 'delighted' | 'defeated';

/**
 * The officer follows the latest guess: a total miss worries him, a hit pleases him, and the end
 * of the puzzle decides between delight and defeat. Before the first guess he is neutral.
 */
export function officerMood(options: {
	won: boolean;
	lost: boolean;
	/** Marks of the latest submitted guess, or null before the first one */
	lastMarks: readonly (Mark | null)[] | null;
}): OfficerMood {
	if (options.won) return 'delighted';
	if (options.lost) return 'defeated';
	const marks = options.lastMarks;
	if (!marks) return 'neutral';
	if (marks.includes('correct') || marks.includes('present')) return 'pleased';
	if (marks.includes('absent')) return 'worried';
	return 'neutral';
}

/** A small, stable tilt in degrees for one tile, so the grid looks stamped by hand. */
export function tileTilt(row: number, col: number): number {
	const step = (row * 5 + col) % 7;
	return (step - 3) * 0.34;
}
