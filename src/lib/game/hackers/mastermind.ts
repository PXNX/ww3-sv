/*
 * The breach stage: Mastermind with a twist per lock. Marks are shown slot by slot, like Wordle,
 * unless the lock counts them; the cipher variant also shapes the code (no repeats, forced
 * repeats, a leaked slot, a dead key).
 */
import { randomInt, type Random } from '#lib/game/random.js';

export type Mark = 'hit' | 'near' | 'miss';

/** How a breach lock behaves; the fiction calls them ciphers */
export type BreachVariant = 'plain' | 'unique' | 'repeat' | 'revealed' | 'counts' | 'decoy';

export const BREACH_VARIANTS: readonly BreachVariant[] = [
	'plain',
	'unique',
	'repeat',
	'revealed',
	'counts',
	'decoy'
];

/** Exact and misplaced marks of one guess, for the counted cipher */
export interface BreachTally {
	hits: number;
	nears: number;
}

export interface Breach {
	variant: BreachVariant;
	code: number[];
	/** Slot shown from the start ('revealed'), else null */
	revealed: number | null;
	/** Keypad glyph that never appears in the code ('decoy'), else null */
	decoy: number | null;
}

export function makeCode(random: Random, length: number, symbols: number): number[] {
	return Array.from({ length }, () => randomInt(random, 0, symbols));
}

/**
 * Marks every slot of a guess: hit for the right glyph in the right slot, near for a glyph that
 * is in the code elsewhere (each glyph of the code counts once), miss otherwise.
 */
export function scoreGuess(guess: readonly number[], code: readonly number[]): Mark[] {
	const marks: Mark[] = guess.map(() => 'miss');
	const remaining = new Map<number, number>();
	guess.forEach((symbol, i) => {
		if (symbol === code[i]) marks[i] = 'hit';
		else remaining.set(code[i], (remaining.get(code[i]) ?? 0) + 1);
	});
	guess.forEach((symbol, i) => {
		if (marks[i] === 'hit') return;
		const left = remaining.get(symbol) ?? 0;
		if (left > 0) {
			marks[i] = 'near';
			remaining.set(symbol, left - 1);
		}
	});
	return marks;
}

/** Exact and misplaced marks of one guess, for the counted cipher */
export function countMarks(marks: readonly Mark[]): BreachTally {
	return {
		hits: marks.filter((mark) => mark === 'hit').length,
		nears: marks.filter((mark) => mark === 'near').length
	};
}

/**
 * Picks a lock for a contract. The first one is always the plain cipher, so the rules sink in;
 * after that every variant is fair game.
 */
export function pickBreachVariant(random: Random, level = 1): BreachVariant {
	if (level <= 1) return 'plain';
	return BREACH_VARIANTS[randomInt(random, 0, BREACH_VARIANTS.length)];
}

/** A code of distinct glyphs: a partial shuffle of the whole keypad */
function uniqueCode(random: Random, length: number, symbols: number): number[] {
	if (length > symbols) return makeCode(random, length, symbols);
	const pool = Array.from({ length: symbols }, (_, symbol) => symbol);
	for (let i = pool.length - 1; i > 0; i--) {
		const j = randomInt(random, 0, i + 1);
		[pool[i], pool[j]] = [pool[j], pool[i]];
	}
	return pool.slice(0, length);
}

/** A code with at least one echoed glyph */
function repeatCode(random: Random, length: number, symbols: number): number[] {
	const code = makeCode(random, length, symbols);
	if (length > 1 && new Set(code).size === length) {
		const from = randomInt(random, 0, length);
		let to = randomInt(random, 0, length - 1);
		if (to >= from) to += 1;
		code[to] = code[from];
	}
	return code;
}

/** A code drawn from every glyph but the decoy key */
function decoyCode(
	random: Random,
	length: number,
	symbols: number
): { code: number[]; decoy: number } {
	const decoy = randomInt(random, 0, symbols);
	const code = Array.from({ length }, () => {
		const pick = randomInt(random, 0, symbols - 1);
		return pick >= decoy ? pick + 1 : pick;
	});
	return { code, decoy };
}

/** A fresh breach lock: its variant, the code, and whatever that variant adds */
export function makeBreach(random: Random, length: number, symbols: number, level = 1): Breach {
	const variant = pickBreachVariant(random, level);
	switch (variant) {
		case 'unique':
			return { variant, code: uniqueCode(random, length, symbols), revealed: null, decoy: null };
		case 'repeat':
			return { variant, code: repeatCode(random, length, symbols), revealed: null, decoy: null };
		case 'revealed': {
			const code = makeCode(random, length, symbols);
			return { variant, code, revealed: randomInt(random, 0, length), decoy: null };
		}
		case 'decoy': {
			const { code, decoy } = decoyCode(random, length, symbols);
			return { variant, code, revealed: null, decoy };
		}
		default:
			return { variant, code: makeCode(random, length, symbols), revealed: null, decoy: null };
	}
}
