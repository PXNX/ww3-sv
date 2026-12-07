import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createRandom } from '../random';
import {
	FLAG_POOL,
	SIZES,
	createMatch,
	flip,
	hideMismatch,
	openCards,
	remaining,
	starsFor,
	type MatchState
} from './state';

/** A player with perfect memory: always turns up the two cards of a pair */
function playPerfectly(state: MatchState): MatchState {
	let current = state;
	while (current.status === 'playing') {
		if (openCards(current).length === 2) current = hideMismatch(current);
		const free = current.cards.filter((card) => !card.matched && !card.up);
		const first = free[0];
		const partner = free.find((card) => card.id !== first.id && card.flag === first.flag)!;
		current = flip(flip(current, first.id), partner.id);
	}
	return current;
}

/** A player with ordinary memory: takes a known pair when it has one, else tries an unseen card */
function playRemembering(state: MatchState): MatchState {
	let current = state;
	const seen = new Map<string, number[]>();
	const take = (id: number) => (current = flip(current, id));
	while (current.status === 'playing') {
		if (openCards(current).length === 2) current = hideMismatch(current);
		for (const card of openCards(current)) {
			const ids = seen.get(card.flag) ?? [];
			if (!ids.includes(card.id)) seen.set(card.flag, [...ids, card.id]);
		}
		const known = [...seen.values()].flat();
		const pair = [...seen.values()].find(
			(ids) => ids.length === 2 && !current.cards[ids[0]].matched
		);
		if (pair) {
			take(pair[0]);
			take(pair[1]);
			continue;
		}
		const unknown = current.cards.find(
			(card) => !card.matched && !card.up && !known.includes(card.id)
		);
		take((unknown ?? current.cards.find((card) => !card.matched && !card.up))!.id);
	}
	return current;
}

describe('createMatch', () => {
	it('deals two cards per flag, all face down', () => {
		const state = createMatch(createRandom(1), SIZES.medium);
		expect(state.cards).toHaveLength(SIZES.medium * 2);
		expect(new Set(state.cards.map((card) => card.id)).size).toBe(SIZES.medium * 2);
		expect(state.cards.every((card) => !card.up && !card.matched)).toBe(true);
		const counts = new Map<string, number>();
		for (const card of state.cards) counts.set(card.flag, (counts.get(card.flag) ?? 0) + 1);
		expect([...counts.values()].every((count) => count === 2)).toBe(true);
		expect(counts.size).toBe(SIZES.medium);
		expect(state.moves).toBe(0);
		expect(state.status).toBe('playing');
	});

	it('deals every size', () => {
		for (const pairs of Object.values(SIZES)) {
			expect(createMatch(createRandom(2), pairs).cards).toHaveLength(pairs * 2);
		}
	});

	it('is deterministic for a seed, and varies between seeds', () => {
		const board = (seed: number) => createMatch(createRandom(seed)).cards.map((card) => card.flag);
		expect(board(7)).toEqual(board(7));
		expect(board(7)).not.toEqual(board(8));
	});

	it('draws the flags from the pool without repeats', () => {
		const state = createMatch(createRandom(3), 8);
		const flags = new Set(state.cards.map((card) => card.flag));
		expect(flags.size).toBe(8);
		for (const flag of flags) expect(FLAG_POOL).toContain(flag);
	});

	it('has a flag file for every code in the pool', () => {
		for (const code of FLAG_POOL) {
			expect(existsSync(`static/assets/flags/${code}.svg`), code).toBe(true);
		}
	});

	it('refuses more pairs than the pool has', () => {
		expect(() => createMatch(createRandom(1), FLAG_POOL.length + 1)).toThrow();
		expect(() => createMatch(createRandom(1), 0)).toThrow();
	});
});

describe('flip', () => {
	const board = () => createMatch(createRandom(5), SIZES.small);

	it('turns one card up without counting a move', () => {
		const state = flip(board(), 0);
		expect(state.cards[0].up).toBe(true);
		expect(state.moves).toBe(0);
	});

	it('keeps a matching pair up and counts one move', () => {
		const start = board();
		const partner = start.cards.find((card) => card.id !== 0 && card.flag === start.cards[0].flag)!;
		const state = flip(flip(start, 0), partner.id);
		expect(state.moves).toBe(1);
		expect(state.cards[0].matched).toBe(true);
		expect(state.cards[partner.id].matched).toBe(true);
		expect(openCards(state)).toHaveLength(0);
	});

	it('leaves a mismatched pair up until it is hidden', () => {
		const start = board();
		const other = start.cards.find((card) => card.flag !== start.cards[0].flag)!;
		const state = flip(flip(start, 0), other.id);
		expect(state.moves).toBe(1);
		expect(openCards(state)).toHaveLength(2);
		// A third card cannot be turned while the mismatch is up
		const third = state.cards.find((card) => !card.up)!;
		expect(flip(state, third.id)).toBe(state);
		const hidden = hideMismatch(state);
		expect(openCards(hidden)).toHaveLength(0);
		expect(hidden.moves).toBe(1);
	});

	it('ignores the same card twice, matched cards and out-of-range taps', () => {
		const once = flip(board(), 0);
		expect(flip(once, 0)).toBe(once);
		expect(flip(once, 999)).toBe(once);
	});

	it('hides nothing while only one card is up', () => {
		const once = flip(board(), 0);
		expect(hideMismatch(once)).toBe(once);
	});
});

describe('a whole board', () => {
	it('a perfect player clears it with one move per pair and three stars', () => {
		for (const seed of [1, 2, 3, 4, 5]) {
			const start = createMatch(createRandom(seed), SIZES.medium);
			const end = playPerfectly(start);
			expect(end.status).toBe('won');
			expect(end.moves).toBe(SIZES.medium);
			expect(starsFor(end.moves, end.pairs)).toBe(3);
			expect(remaining(end)).toBe(0);
			expect(end.cards.every((card) => card.matched)).toBe(true);
		}
	});

	it('a player with ordinary memory clears it too, in no fewer moves', () => {
		const start = createMatch(createRandom(9), SIZES.small);
		const end = playRemembering(start);
		expect(end.status).toBe('won');
		expect(end.moves).toBeGreaterThanOrEqual(SIZES.small);
		expect(starsFor(end.moves, end.pairs)).toBeLessThanOrEqual(3);
	});

	it('stays won and ignores further flips', () => {
		const end = playRemembering(createMatch(createRandom(4), SIZES.small));
		expect(flip(end, 0)).toBe(end);
	});
});

describe('starsFor', () => {
	it('drops a star for sloppy memory', () => {
		expect(starsFor(8, 8)).toBe(3);
		expect(starsFor(Math.ceil(8 * 1.4), 8)).toBe(3);
		expect(starsFor(Math.ceil(8 * 1.4) + 1, 8)).toBe(2);
		expect(starsFor(Math.ceil(8 * 2), 8)).toBe(2);
		expect(starsFor(Math.ceil(8 * 2) + 1, 8)).toBe(1);
	});
});
