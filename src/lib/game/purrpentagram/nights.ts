/*
 * A run is a chain of nights: each finished ritual leads to the next one, which is more restless
 * and pays more. Lives carry over from night to night, a clean night gives one back, and between
 * two nights the player picks a charm.
 */
import type { CharmId } from './charms';
import { NIGHT_EVENT_GAP, NIGHT_EVENT_GAP_MIN, NIGHT_SCORE_STEP } from './config';

/** What a ritual needs to know about the run it belongs to */
export interface NightSetup {
	/** 1 for the first night */
	night: number;
	charms: readonly CharmId[];
	/** Lives carried over; the pact's own number on the first night */
	lives?: number;
	maxLives?: number;
}

export const FIRST_NIGHT: NightSetup = { night: 1, charms: [] };

/** Multiplies the time between room events */
export function nightEventGap(night: number): number {
	return Math.max(NIGHT_EVENT_GAP_MIN, NIGHT_EVENT_GAP ** (night - 1));
}

export function nightScoreFactor(night: number): number {
	return 1 + NIGHT_SCORE_STEP * (night - 1);
}

/** Burrs per cat: one or two at first, more as the nights go on */
export function burrsPerCat(night: number, random: () => number): number {
	return Math.min(4, 1 + Math.floor((night - 1) / 2) + (random() < 0.5 ? 1 : 0));
}

/** The lives the next night begins with: a clean night heals, a ninth life adds one for good */
export function nextLives(
	lives: number,
	maxLives: number,
	mistakes: number,
	charm: CharmId | null
): { lives: number; maxLives: number } {
	const max = maxLives + (charm === 'ninth' ? 1 : 0);
	const healed = lives + (mistakes === 0 ? 1 : 0) + (charm === 'ninth' ? 1 : 0);
	return { lives: Math.min(max, healed), maxLives: max };
}
