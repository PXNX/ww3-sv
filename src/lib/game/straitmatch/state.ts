/*
 * Strait Memory Match: pairs of flags hidden behind cargo cards. Flip two cards; a matching pair
 * stays face up, anything else turns back on the next move. Clear the board in as few moves as
 * you can. Everything is pure and seeded: a seed always deals the same board.
 */
import type { Random } from '../random';

/** The pool pairs are drawn from, in the order the seed shuffles it */
export const FLAG_POOL = [
	'ir',
	'us',
	'il',
	'cn',
	'ru',
	'ua',
	'de',
	'fr',
	'gb',
	'br',
	'in',
	'jp',
	'kr',
	'tr',
	'sa',
	've',
	'pl',
	'mx',
	'ca',
	'au',
	'ng',
	'ar',
	'za'
] as const;

export const SIZES = { small: 6, medium: 8, large: 10 } as const;
export type MatchSize = keyof typeof SIZES;

export interface MatchCard {
	/** Position on the board */
	id: number;
	/** Both cards of a pair carry the same flag */
	flag: string;
	up: boolean;
	matched: boolean;
}

export interface MatchState {
	cards: MatchCard[];
	/** Two flips make a move */
	moves: number;
	pairs: number;
	status: 'playing' | 'won';
}

function shuffled<T>(random: Random, items: readonly T[]): T[] {
	const deck = [...items];
	for (let i = deck.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[deck[i], deck[j]] = [deck[j], deck[i]];
	}
	return deck;
}

/** Deals a board of pairs, each pair a different flag */
export function createMatch(
	random: Random,
	pairs: number = SIZES.medium,
	pool: readonly string[] = FLAG_POOL
): MatchState {
	if (pairs < 1 || pairs > pool.length) throw new Error(`Cannot deal ${pairs} pairs`);
	const flags = shuffled(random, pool).slice(0, pairs);
	const deck = shuffled(
		random,
		flags.flatMap((flag) => [flag, flag])
	);
	return {
		cards: deck.map((flag, id) => ({ id, flag, up: false, matched: false })),
		moves: 0,
		pairs,
		status: 'playing'
	};
}

/** Cards turned up that are not part of a matched pair yet */
export function openCards(state: MatchState): MatchCard[] {
	return state.cards.filter((card) => card.up && !card.matched);
}

/**
 * Turns one card over. Ignored while two cards are already up (the mismatch has to be hidden
 * first), and for cards that are already up, matched, or when the board is cleared.
 */
export function flip(state: MatchState, index: number): MatchState {
	if (state.status !== 'playing') return state;
	const card = state.cards[index];
	if (!card || card.up || card.matched || openCards(state).length >= 2) return state;
	const cards = state.cards.map((candidate, at) =>
		at === index ? { ...candidate, up: true } : candidate
	);
	const open = cards.filter((candidate) => candidate.up && !candidate.matched);
	if (open.length < 2) return { ...state, cards };
	const [first, second] = open;
	const settled =
		first.flag === second.flag
			? cards.map((candidate) =>
					candidate.flag === first.flag ? { ...candidate, matched: true } : candidate
				)
			: cards;
	return {
		...state,
		cards: settled,
		moves: state.moves + 1,
		status: settled.every((candidate) => candidate.matched) ? 'won' : 'playing'
	};
}

/** Turns a mismatched pair back over; does nothing unless exactly two cards are up */
export function hideMismatch(state: MatchState): MatchState {
	if (openCards(state).length !== 2) return state;
	return {
		...state,
		cards: state.cards.map((card) => (card.up && !card.matched ? { ...card, up: false } : card))
	};
}

/** Three stars for a sharp memory, two for a good one, one for clearing at all */
export function starsFor(moves: number, pairs: number): number {
	if (moves <= Math.ceil(pairs * 1.4)) return 3;
	if (moves <= Math.ceil(pairs * 2)) return 2;
	return 1;
}

/** Cards left face down, for the HUD */
export function remaining(state: MatchState): number {
	return state.cards.filter((card) => !card.matched).length / 2;
}
