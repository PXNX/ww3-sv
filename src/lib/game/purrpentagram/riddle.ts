/*
 * The riddle: five clues, one per step of the ritual, each pointing at exactly one cat. The
 * clues are facts the player can find out in the room: what the cat looks like (its coat, what it
 * wears, whether it is possessed), the name on a tag a happy cat shows, how deep its purr is (heard,
 * and shown once the cat is happy) and how it reacts to what happens in the room. Two of the clues
 * need comparing cats rather than reading one, so a player has to listen to more than one purr.
 * validateRiddle() checks the whole thing, so a generated riddle can never be ambiguous, and
 * isSolved() is the single test for "the ritual is right".
 */
import { shuffle, type Random } from '#lib/game/random.js';
import { CAT_COUNT } from './config';
import type { CatProfile, Coat, Lookalike, Personality, Quirk } from './cats';
import { starSeat } from './geometry';
import { reaction, type Animation, type RoomEvent } from './reactions';

export const TRAIT_IDS = [
	'hides-thunder',
	'dozes-dim',
	'chases-laser',
	'hisses-draft',
	'stares-laser'
] as const;
export type TraitId = (typeof TRAIT_IDS)[number];

/** The event and reaction each trait clue talks about */
export const TRAITS: Record<TraitId, { event: RoomEvent; animation: Animation }> = {
	'hides-thunder': { event: 'thunder', animation: 'hide' },
	'dozes-dim': { event: 'dim', animation: 'doze' },
	'chases-laser': { event: 'laser', animation: 'chase' },
	'hisses-draft': { event: 'draft', animation: 'hiss' },
	'stares-laser': { event: 'laser', animation: 'stare' }
};

/** The one trait clue that picks out each personality */
export const TRAIT_OF: Record<Personality, TraitId> = {
	skittish: 'hides-thunder',
	lazy: 'dozes-dim',
	curious: 'chases-laser',
	grumpy: 'hisses-draft',
	regal: 'stares-laser'
};

export type Clue =
	| { kind: 'coat'; coat: Coat }
	| { kind: 'quirk'; quirk: Quirk }
	| { kind: 'possessed' }
	| { kind: 'name'; name: string }
	/** 0 for the deepest purr of the five, 4 for the highest */
	| { kind: 'purr'; rank: number }
	| { kind: 'trait'; trait: TraitId }
	/** The purr between two named cats: compare three purrs instead of reading one */
	| { kind: 'between'; low: string; high: string };

export type ClueKind = Clue['kind'];
export const CLUE_KINDS: readonly ClueKind[] = [
	'coat',
	'quirk',
	'possessed',
	'name',
	'purr',
	'trait',
	'between'
];
/** The clues that need the player to pet, listen and watch: every riddle has one of each */
export const LEARNED_KINDS: readonly ClueKind[] = ['name', 'purr', 'trait'];
/** The clues that can be read off the cat at a glance */
export const VISIBLE_KINDS: readonly ClueKind[] = ['coat', 'quirk', 'possessed'];

export interface Riddle {
	/** Clue k points at the cat that is joined k-th in the ritual */
	clues: Clue[];
	/** Cat ids in ritual order */
	target: number[];
	/** The look a pair of cats shares tonight, so the verse can warn about it */
	lookalike: Lookalike;
}

/** How many of the cats purr deeper than this one: its place in the pitch order, from 0 */
function purrPlace(cat: CatProfile, cats: readonly CatProfile[]): number {
	return cats.filter((other) => other.purrRank < cat.purrRank).length;
}

/** Does this clue describe the cat? The purr clues are relative to the cats in the room. */
export function catMatchesClue(cat: CatProfile, clue: Clue, cats: readonly CatProfile[]): boolean {
	switch (clue.kind) {
		case 'coat':
			return cat.coat === clue.coat;
		case 'quirk':
			return cat.quirk === clue.quirk;
		case 'possessed':
			return cat.possessed;
		case 'name':
			return cat.name === clue.name;
		case 'purr':
			return purrPlace(cat, cats) === clue.rank;
		case 'trait': {
			const { event, animation } = TRAITS[clue.trait];
			return reaction(cat, event).animation === animation;
		}
		case 'between': {
			const low = cats.find((other) => other.name === clue.low);
			const high = cats.find((other) => other.name === clue.high);
			if (!low || !high) return false;
			const place = purrPlace(cat, cats);
			return place > purrPlace(low, cats) && place < purrPlace(high, cats);
		}
	}
}

/** Ids of every cat the clue describes; a good clue describes exactly one */
export function cluePointsAt(clue: Clue, cats: readonly CatProfile[]): number[] {
	return cats.filter((cat) => catMatchesClue(cat, clue, cats)).map((cat) => cat.id);
}

function clueFor(kind: ClueKind, cat: CatProfile, cats: readonly CatProfile[]): Clue {
	switch (kind) {
		case 'coat':
			return { kind, coat: cat.coat };
		case 'quirk':
			return { kind, quirk: cat.quirk };
		case 'possessed':
			return { kind };
		case 'name':
			return { kind, name: cat.name };
		case 'purr':
			return { kind, rank: purrPlace(cat, cats) };
		case 'trait':
			return { kind, trait: TRAIT_OF[cat.personality] };
		case 'between': {
			const place = purrPlace(cat, cats);
			const low = cats.find((other) => purrPlace(other, cats) === place - 1);
			const high = cats.find((other) => purrPlace(other, cats) === place + 1);
			// The deepest and highest purr have nobody on one side to compare with
			return low && high ? { kind, low: low.name, high: high.name } : { kind: 'purr', rank: place };
		}
	}
}

/** A clue only earns a place in the verse when it points at exactly the cat for that step */
function usableClue(kind: ClueKind, cat: CatProfile, cats: readonly CatProfile[]): Clue | null {
	const clue = clueFor(kind, cat, cats);
	// A comparison needs cats on both sides, otherwise it is just another purr clue
	if (kind === 'between' && clue.kind !== 'between') return null;
	const pointsAt = cluePointsAt(clue, cats);
	return pointsAt.length === 1 && pointsAt[0] === cat.id ? clue : null;
}

/** The look that is no longer unique, if the seed gave two cats the same coat or hat */
export function duplicatedLook(cats: readonly CatProfile[]): Lookalike {
	if (new Set(cats.map((cat) => cat.coat)).size < CAT_COUNT) return 'coat';
	if (new Set(cats.map((cat) => cat.quirk)).size < CAT_COUNT) return 'quirk';
	return null;
}

/**
 * A fresh riddle: the cats are put in a random ritual order. Three steps always ask for a name, a
 * purr and a habit, so the player has to pet, listen and watch; the other two are drawn from the
 * cats' looks, the possessed one and a comparison between purrs, whichever remains unambiguous.
 */
export function generateRiddle(cats: readonly CatProfile[], random: Random): Riddle {
	const target = shuffle(
		random,
		cats.map((cat) => cat.id)
	);
	const steps = shuffle(random, [...target.keys()]);
	const learned = shuffle(random, [...LEARNED_KINDS]);
	const clues: Clue[] = new Array(cats.length);
	learned.forEach((kind, index) => {
		const step = steps[index];
		const cat = cats[target[step]];
		if (step !== undefined && cat) clues[step] = clueFor(kind, cat, cats);
	});
	const rest = steps.slice(learned.length);
	const pool = shuffle(random, [...VISIBLE_KINDS, 'between' as ClueKind]);
	for (const step of rest) {
		const cat = cats[target[step]];
		if (!cat) continue;
		// The pool is not consumed: a lookalike pair may need the same unambiguous clue twice
		const clue = pool.map((kind) => usableClue(kind, cat, cats)).find((candidate) => candidate);
		clues[step] = clue ?? clueFor('name', cat, cats);
	}
	return { clues, target, lookalike: duplicatedLook(cats) };
}

/** Everything that is wrong with a riddle; an empty list means it can be solved in exactly one way */
export function validateRiddle(cats: readonly CatProfile[], riddle: Riddle): string[] {
	const problems: string[] = [];
	if (cats.length !== CAT_COUNT) problems.push(`needs ${CAT_COUNT} cats`);
	if (riddle.clues.length !== cats.length) problems.push('needs one clue per cat');
	if (riddle.target.length !== cats.length) problems.push('needs one target per cat');
	if (new Set(riddle.target).size !== riddle.target.length) problems.push('a cat is visited twice');

	riddle.clues.forEach((clue, step) => {
		const pointsAt = cluePointsAt(clue, cats);
		if (pointsAt.length !== 1) problems.push(`clue ${step + 1} points at ${pointsAt.length} cats`);
		else if (pointsAt[0] !== riddle.target[step]) {
			problems.push(`clue ${step + 1} points at the wrong cat`);
		}
	});
	return problems;
}

/** The ritual is right when the cats were joined in exactly the target order */
export function isSolved(order: readonly number[], target: readonly number[]): boolean {
	return order.length === target.length && order.every((id, step) => id === target[step]);
}

/**
 * Which seat each cat sits on, so that the cats in ritual order sit on consecutive points of a
 * star walk; drawing the ritual correctly therefore draws a pentagram. The start and direction
 * are random so the star does not always begin at the top.
 */
export function assignSeats(target: readonly number[], random: Random): number[] {
	const start = Math.floor(random() * CAT_COUNT);
	const direction = random() < 0.5 ? 1 : -1;
	const seatOf: number[] = [];
	target.forEach((id, step) => {
		seatOf[id] = starSeat(start, direction, step);
	});
	return seatOf;
}
