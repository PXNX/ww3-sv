/*
 * Daily twists: one small modifier per mode per day, so a familiar run plays differently without
 * a new screen. The pick is seeded by the mode and the UTC day (everyone gets the same twist), and
 * every effect is a plain number a mode applies to its own rules. Fog is left to the field to draw.
 */
import { createRandom, dailySeed } from './random';

export type RunModifierId = 'rush-hour' | 'night-fog' | 'one-crane' | 'golden-cargo';

export interface RunModifier {
	id: RunModifierId;
	/** Multiplies the pace of whatever moves */
	speed: number;
	/** Multiplies the perfect window */
	tolerance: number;
	/** Added to the tries a run starts with */
	tries: number;
	/** Multiplies the points a good drop pays */
	reward: number;
	/** Dims the field */
	fog: boolean;
}

export const RUN_MODIFIERS: readonly RunModifier[] = [
	{ id: 'rush-hour', speed: 1.25, tolerance: 1, tries: 0, reward: 1, fog: false },
	{ id: 'night-fog', speed: 1, tolerance: 1.1, tries: 0, reward: 1, fog: true },
	{ id: 'one-crane', speed: 1, tolerance: 1.1, tries: -2, reward: 1.5, fog: false },
	{ id: 'golden-cargo', speed: 1, tolerance: 1, tries: 0, reward: 2, fog: false }
];

/** The day's twist for a mode: the same for every player, for the whole UTC day */
export function dailyModifier(mode: string, date: Date = new Date()): RunModifier {
	const random = createRandom(dailySeed(`modifier:${mode}`, date));
	return RUN_MODIFIERS[Math.floor(random() * RUN_MODIFIERS.length)];
}

/** The numbers a mode applies on top of its own base rules */
export interface RunTwist {
	speed: number;
	tolerance: number;
	/** Final starting tries, never below one */
	tries: number;
	reward: number;
	fog: boolean;
}

/** Flattens a modifier into the multipliers a mode applies */
export function twistOf(modifier: RunModifier | null, baseTries: number): RunTwist {
	if (!modifier) {
		return { speed: 1, tolerance: 1, tries: Math.max(1, baseTries), reward: 1, fog: false };
	}
	return {
		speed: modifier.speed,
		tolerance: modifier.tolerance,
		tries: Math.max(1, baseTries + modifier.tries),
		reward: modifier.reward,
		fog: modifier.fog
	};
}
