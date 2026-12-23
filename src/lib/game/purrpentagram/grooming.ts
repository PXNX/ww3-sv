/*
 * Grooming: a hand that moves with the fur brushes the cat. Brushing warms a cat up faster than a
 * resting hand, works burrs out of its coat and, on the one spot the cat loves, sends it into
 * bliss, where nothing in the room can frighten it for a while. Rubbing wildly ruffles the fur,
 * and the cat lets the player know.
 */
import type { Random } from '#lib/game/random.js';
import {
	BLISS_CALM_MS,
	BLISS_HAPPINESS,
	BLISS_MS,
	BRUSH_MAX_SPEED,
	BRUSH_MIN_SPEED,
	BRUSH_SMOOTH_MS,
	BURR_HAPPINESS,
	BURR_RADIUS,
	BURR_RUB,
	RUFFLE_MOOD,
	RUFFLE_MS,
	SPOT_RADIUS
} from './config';
import { distance, type Point } from './geometry';

/** The places a cat may love best, relative to its seat */
export const SPOTS = {
	ears: { x: 0, y: -66 },
	chin: { x: 0, y: -10 },
	belly: { x: 0, y: 34 },
	flank: { x: -40, y: 12 },
	tail: { x: 52, y: 26 }
} as const satisfies Record<string, Point>;
export type SpotId = keyof typeof SPOTS;
const SPOT_IDS = Object.keys(SPOTS) as SpotId[];

/** Where burrs can sit in the fur, clear of the face */
const BURR_PLACES: readonly Point[] = [
	{ x: -30, y: -2 },
	{ x: 30, y: 0 },
	{ x: -18, y: 34 },
	{ x: 20, y: 36 },
	{ x: 0, y: 12 },
	{ x: -27, y: -72 },
	{ x: 27, y: -72 }
];

export interface Burr {
	x: number;
	y: number;
	/** Rubbing left until it comes loose, in units of finger travel */
	left: number;
}

export interface Grooming {
	burrs: Burr[];
	spot: SpotId;
	/** Where the finger is, relative to the seat, while it is on the cat */
	hand: Point | null;
	/** Finger travel since the last step */
	travel: number;
	/** Smoothed finger speed in units per second */
	pace: number;
	/** Brushing time gathered on the favourite spot */
	blissMs: number;
	/** Bliss still protects the cat for this long */
	calmMs: number;
	/** The spot has been found, so it stays marked */
	spotFound: boolean;
	ruffleMs: number;
}

export type GroomingEvent = { type: 'burr'; at: Point } | { type: 'bliss' } | { type: 'ruffled' };

export function createGrooming(random: Random, burrCount: number): Grooming {
	const places = [...BURR_PLACES];
	const burrs: Burr[] = [];
	while (burrs.length < burrCount && places.length > 0) {
		const [place] = places.splice(Math.floor(random() * places.length), 1);
		burrs.push({ ...place, left: BURR_RUB });
	}
	return {
		burrs,
		spot: SPOT_IDS[Math.floor(random() * SPOT_IDS.length)],
		hand: null,
		travel: 0,
		pace: 0,
		blissMs: 0,
		calmMs: 0,
		spotFound: false,
		ruffleMs: 0
	};
}

/** The hand moves with the fur right now: faster than resting, slower than ruffling */
export function brushing(grooming: Grooming): boolean {
	return grooming.pace >= BRUSH_MIN_SPEED && grooming.pace <= BRUSH_MAX_SPEED;
}

export function onSpot(grooming: Grooming): boolean {
	return (
		grooming.hand !== null && distance(grooming.hand, SPOTS[grooming.spot]) <= SPOT_RADIUS + 10
	);
}

/** Rubs the burrs within reach of the hand; `strength` multiplies what the travel counts for */
export function rubBurrs(grooming: Grooming, at: Point, travel: number, strength = 1): Point[] {
	const loose: Point[] = [];
	grooming.burrs = grooming.burrs.filter((burr) => {
		if (distance(burr, at) <= BURR_RADIUS) burr.left -= travel * strength;
		if (burr.left > 0) return true;
		loose.push({ x: burr.x, y: burr.y });
		return false;
	});
	return loose;
}

/** The keyboard has no finger to aim: it works on the burr that is nearest to coming loose */
export function rubNearest(grooming: Grooming, travel: number, strength = 1): Point[] {
	const burr = grooming.burrs.reduce<Burr | null>(
		(best, candidate) => (!best || candidate.left < best.left ? candidate : best),
		null
	);
	return burr ? rubBurrs(grooming, burr, travel, strength) : [];
}

/** The hand moves to `at` (relative to the seat); returns the burrs that came loose */
export function moveHand(grooming: Grooming, at: Point, strength = 1): Point[] {
	const from = grooming.hand;
	grooming.hand = { ...at };
	if (!from) return [];
	const travel = distance(from, at);
	grooming.travel += travel;
	return rubBurrs(grooming, at, travel, strength);
}

export function liftHand(grooming: Grooming): void {
	grooming.hand = null;
	grooming.travel = 0;
	grooming.ruffleMs = 0;
}

/** One step of the hand's speed, the bliss on the favourite spot and the patience with wild rubbing */
export function stepGrooming(grooming: Grooming, dtMs: number, petted: boolean): GroomingEvent[] {
	const events: GroomingEvent[] = [];
	const speed = (grooming.travel / dtMs) * 1000;
	grooming.travel = 0;
	grooming.pace += (speed - grooming.pace) * (1 - Math.exp(-dtMs / BRUSH_SMOOTH_MS));
	grooming.calmMs = Math.max(0, grooming.calmMs - dtMs);

	if (petted && grooming.pace > BRUSH_MAX_SPEED) {
		grooming.ruffleMs += dtMs;
		if (grooming.ruffleMs >= RUFFLE_MS) {
			grooming.ruffleMs = 0;
			grooming.blissMs = 0;
			grooming.pace = 0;
			events.push({ type: 'ruffled' });
		}
	} else grooming.ruffleMs = Math.max(0, grooming.ruffleMs - dtMs);

	if (petted && grooming.calmMs === 0 && brushing(grooming) && onSpot(grooming)) {
		grooming.blissMs += dtMs;
		if (grooming.blissMs >= BLISS_MS) {
			grooming.blissMs = 0;
			grooming.calmMs = BLISS_CALM_MS;
			grooming.spotFound = true;
			events.push({ type: 'bliss' });
		}
	} else grooming.blissMs = Math.max(0, grooming.blissMs - dtMs / 3);
	return events;
}

/** What each grooming event does to the cat */
export const GROOMING_EFFECT = {
	burr: { happiness: BURR_HAPPINESS, mood: 0.05 },
	bliss: { happiness: BLISS_HAPPINESS, mood: 1 },
	ruffled: { happiness: 0, mood: -RUFFLE_MOOD }
} as const;
