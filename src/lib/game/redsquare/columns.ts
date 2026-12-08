/*
 * The parade order. One column crosses the square at a time; the generator never repeats the same
 * column twice in a row, so the parade reads as a queue instead of one tank driving in circles.
 */
import { pickOne, randomInt, type Random } from '../random.js';
import { COLUMN_COUNT, TRAIT_CHANCE, TRAIT_FIRST_WAVE } from './config.js';

export type Column = number;

/** Picks a column index, skipping the one that just passed the tribune */
export function nextColumn(random: Random, previous: Column | null): Column {
	if (COLUMN_COUNT <= 1) return 0;
	let column = randomInt(random, 0, COLUMN_COUNT);
	if (column === previous)
		column = (column + 1 + randomInt(random, 0, COLUMN_COUNT - 1)) % COLUMN_COUNT;
	return column;
}

/** What makes a column's crossing different: a plain march, a late rush, an early rush, a salute */
export type ColumnTrait = 'steady' | 'quick' | 'drift' | 'salute';

/** The traits a special column can bring */
export const SPECIAL_TRAITS: readonly ColumnTrait[] = ['quick', 'drift', 'salute'];

/**
 * The trait of the next column: the first wave is always a plain march, and later waves
 * sometimes bring one of the special ones.
 */
export function traitFor(wave: number, random: Random): ColumnTrait {
	if (wave < TRAIT_FIRST_WAVE || random() >= TRAIT_CHANCE) return 'steady';
	return pickOne(random, SPECIAL_TRAITS);
}
