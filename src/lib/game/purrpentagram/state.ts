/*
 * The state of one ritual, as a plain object the step functions mutate. It holds no randomness of
 * its own: everything random (the cats, the riddle, the seats, the room events) comes from the
 * seed, so a ritual can be replayed exactly.
 */
import { createRandom, type Random } from '#lib/game/random.js';
import { createBody, type Body } from './body';
import { createCandles, litCount, type Candle } from './candles';
import { generateCats, makeLookalikes, RESTING_MOOD, type CatProfile } from './cats';
import type { CharmId } from './charms';
import { FIRST_EVENT_MS, WISP_FIRST_MS, WISP_FIRST_NIGHT } from './config';
import { createGrooming, type Grooming } from './grooming';
import {
	burrsPerCat,
	FIRST_NIGHT,
	nightEventGap,
	nightScoreFactor,
	type NightSetup
} from './nights';
import { PACT_TABLE, type PactId } from './pacts';
import { catHearts, ritualScore } from './scoring';
import type { Animation, RoomEvent } from './reactions';
import { assignSeats, generateRiddle, type Riddle } from './riddle';
import type { Point } from './geometry';
import type { Wisp } from './wards';

/** What a cat is doing besides sitting: how it reacts to what happens in the room */
export interface Motion {
	kind: Animation;
	remainingMs: number;
}

export interface CatState {
	profile: CatProfile;
	/** The pentagram point the cat sits on */
	seat: number;
	/** 0 (upset) to 1 (calm) */
	mood: number;
	/** 0 to 1, grows while the cat purrs; reveals the name tag and then the pitch */
	happiness: number;
	/** The purr that is sounding right now (0 to 1); follows purrTarget with some inertia */
	purr: number;
	purrTarget: number;
	/** A finger is on the cat right now */
	held: boolean;
	/** The keyboard pet is still counting as petting for this much longer */
	keyPetMs: number;
	/** How long the cat has been petted lately; the purr follows it, and it fades when the petting stops */
	petMs: number;
	motion: Motion | null;
	nameShown: boolean;
	pitchShown: boolean;
	/** Position, hop and squash of the cat's body, driven by a little physics */
	body: Body;
	/** Time until the next pounce while the cat chases the laser dot */
	pounceMs: number;
	/** The cat has been fed and is full: it warms up more slowly for this much longer */
	satedMs: number;
	/** The hand on its fur, the burrs in it and the spot it loves */
	grooming: Grooming;
}

export interface RoomEventState {
	kind: RoomEvent;
	remainingMs: number;
	durationMs: number;
}

/** The room event that is about to begin: shown as a warning so the player can get ready */
export interface Omen {
	kind: RoomEvent;
	remainingMs: number;
}

export type RitualPhase = 'playing' | 'won' | 'over';

export interface RitualState {
	seed: number;
	cats: CatState[];
	riddle: Riddle;
	/** Cats joined so far, in the order the star was drawn */
	chain: number[];
	/** The star is closed: the last cat has been joined back to the first, which completes the ritual */
	closed: boolean;
	lives: number;
	maxLives: number;
	mistakes: number;
	/** The pact chosen for this ritual */
	pact: PactId;
	candles: Candle[];
	treats: number;
	treatsUsed: number;
	/** Correct strokes in a row (0 when none yet, or after a slip) and the time left to keep it going */
	combo: number;
	comboMs: number;
	bestCombo: number;
	/** Score earned from combos so far */
	comboPoints: number;
	/** Score earned from grooming, wards and banished wisps so far */
	bonusPoints: number;
	/** Which night of the run this is, and the charms the player carries */
	night: number;
	charms: readonly CharmId[];
	wisps: Wisp[];
	nextWispMs: number;
	wispCount: number;
	/** Times the laser dot has been caught in this event, and the pause before it can be again */
	catches: number;
	catchGapMs: number;
	omen: Omen | null;
	/** Cats that have already done their victory hop in the finale */
	finaleHops: number;
	elapsedMs: number;
	event: RoomEventState | null;
	eventBag: RoomEvent[];
	nextEventMs: number;
	phase: RitualPhase;
	/** Time since the ritual was completed */
	finaleMs: number;
}

export type RitualEvent =
	| { type: 'room-event'; event: RoomEvent }
	| { type: 'reaction'; cat: number; animation: Animation }
	| { type: 'name-shown'; cat: number }
	| { type: 'pitch-shown'; cat: number }
	| { type: 'line'; from: number; to: number; index: number }
	| { type: 'mistake'; from: number; to: number; livesLeft: number }
	| { type: 'not-ready'; cat: number }
	| { type: 'out-of-turn'; cat: number }
	| { type: 'omen'; event: RoomEvent }
	| { type: 'candle-out'; index: number }
	| { type: 'candle-lit'; index: number }
	| { type: 'candle-spent'; index: number }
	| { type: 'treat'; cat: number }
	| { type: 'no-treats' }
	| { type: 'combo'; combo: number; points: number }
	| { type: 'burr'; cat: number; at: Point; points: number }
	| { type: 'bliss'; cat: number; points: number }
	| { type: 'ruffled'; cat: number }
	| { type: 'warded'; event: RoomEvent; at: Point; points: number }
	| { type: 'laser-caught'; at: Point; points: number }
	| { type: 'wisp'; id: number }
	| { type: 'wisp-banished'; at: Point; points: number }
	| { type: 'landing'; cat: number; strength: number }
	| { type: 'win' }
	| { type: 'game-over' };

export function createCatState(
	profile: CatProfile,
	seat: number,
	grooming: Grooming = createGrooming(() => 0, 0)
): CatState {
	return {
		profile,
		seat,
		mood: RESTING_MOOD[profile.personality],
		happiness: 0,
		purr: 0,
		purrTarget: 0,
		held: false,
		keyPetMs: 0,
		petMs: 0,
		motion: null,
		nameShown: false,
		pitchShown: false,
		body: createBody(),
		pounceMs: 0,
		satedMs: 0,
		grooming
	};
}

/** A new ritual: the cats, the riddle and the seating all follow from the seed */
export function createRitual(
	seed: number,
	random: Random = createRandom(seed),
	pact: PactId = 'none',
	setup: NightSetup = FIRST_NIGHT
): RitualState {
	const rules = PACT_TABLE[pact];
	const { night, charms } = setup;
	const profiles = generateCats(random);
	// A pair of lookalikes changes which clues can be used, so it comes before the riddle
	makeLookalikes(profiles, random);
	const riddle = generateRiddle(profiles, random);
	const seatOf = assignSeats(riddle.target, random);
	// The grooming has its own stream, so it never shifts the cats, the riddle or the events
	const fur = createRandom(seed ^ 0x6e55);
	const cats = profiles.map((profile) =>
		createCatState(profile, seatOf[profile.id], createGrooming(fur, burrsPerCat(night, fur)))
	);
	// The third eye knows two names before a hand has been laid on a cat
	if (charms.includes('eye')) {
		for (const id of riddle.target.slice(0, 2)) cats[id].nameShown = true;
	}
	return {
		seed,
		cats,
		riddle,
		chain: [],
		closed: false,
		lives: setup.lives ?? rules.lives,
		maxLives: setup.maxLives ?? rules.lives,
		mistakes: 0,
		pact,
		candles: createCandles(),
		treats: rules.treats + (charms.includes('catnip') ? 1 : 0),
		treatsUsed: 0,
		combo: 0,
		comboMs: 0,
		bestCombo: 0,
		comboPoints: 0,
		bonusPoints: 0,
		night,
		charms: [...charms],
		wisps: [],
		nextWispMs: night >= WISP_FIRST_NIGHT ? WISP_FIRST_MS : Infinity,
		wispCount: 0,
		catches: 0,
		catchGapMs: 0,
		omen: null,
		finaleHops: 0,
		elapsedMs: 0,
		event: null,
		eventBag: [],
		nextEventMs: FIRST_EVENT_MS * rules.eventGap * nightEventGap(night),
		phase: 'playing',
		finaleMs: 0
	};
}

export function totalHearts(state: RitualState): number {
	return state.cats.reduce((sum, cat) => sum + catHearts(cat.happiness), 0);
}

export function scoreFactor(state: RitualState): number {
	return PACT_TABLE[state.pact].scoreFactor * nightScoreFactor(state.night);
}

export function scoreInput(state: RitualState) {
	return {
		mistakes: state.mistakes,
		hearts: totalHearts(state),
		elapsedMs: state.elapsedMs,
		candles: litCount(state.candles),
		comboPoints: state.comboPoints,
		bonusPoints: state.bonusPoints,
		treatsUsed: state.treatsUsed,
		factor: scoreFactor(state)
	};
}

/** Until the star is closed only the points picked up along the way count */
export function scoreOf(state: RitualState): number {
	if (state.phase !== 'won') {
		return Math.round((state.comboPoints + state.bonusPoints) * scoreFactor(state));
	}
	return ritualScore(scoreInput(state));
}
