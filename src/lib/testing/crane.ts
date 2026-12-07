/*
 * Test harness for the Dragon Container Stack rules: a scripted Random, an exact crane placer,
 * a frame stepper and two scripted players (a patient one and a reckless one), so tests can pin
 * crane positions instead of hoping for a good seed.
 */
import type { Random } from '#lib/game/random.js';
import {
	FIELD_WIDTH,
	TROLLEY_TRAVEL,
	containerX,
	createCrane,
	releaseContainer,
	stepCrane,
	topLayer,
	type CraneState,
	type ReleaseResult
} from '#lib/game/dragonstack/state.js';

/** A random that returns the given values in order, then keeps returning the last one */
export function scriptedRandom(values: readonly number[]): Random {
	let index = 0;
	return () => values[Math.min(index++, values.length - 1)] ?? 0;
}

/**
 * A crane whose hanging container has its left edge at x (clamped to what the trolley can reach).
 * Sets the trolley phase and levels the cable; any other field can be overridden.
 */
export function craneAt(x: number, overrides: Partial<CraneState> = {}): CraneState {
	const crane = { ...createCrane(scriptedRandom([0.25])), ...overrides };
	const width = topLayer(crane).width;
	const centre = Math.min(FIELD_WIDTH - width, Math.max(0, x)) + width / 2;
	const phase = Math.asin(Math.min(1, Math.max(-1, (centre - FIELD_WIDTH / 2) / TROLLEY_TRAVEL)));
	return { ...crane, phase, angle: 0 };
}

/** Steps the crane for a number of frames, yielding every intermediate state */
export function* craneFrames(crane: CraneState, frames: number, dtMs = 16): Generator<CraneState> {
	let current = crane;
	for (let frame = 0; frame < frames; frame++) {
		current = stepCrane(current, dtMs);
		yield current;
	}
}

export interface ShiftResult {
	crane: CraneState;
	drops: ReleaseResult[];
}

/**
 * A patient player: drops whenever the hanging container is within `slack` of the layer below,
 * so with a small slack it lands perfect after perfect.
 */
export function playAligned(
	crane: CraneState,
	options: { slack?: number; dtMs?: number; maxFrames?: number } = {}
): ShiftResult {
	const { slack = 0.4, dtMs = 8, maxFrames = 20000 } = options;
	let current = crane;
	const drops: ReleaseResult[] = [];
	for (let frame = 0; frame < maxFrames && current.status === 'playing'; frame++) {
		const top = topLayer(current);
		const centre = containerX(current) + top.width / 2;
		if (Math.abs(centre - (top.left + top.width / 2)) <= slack) {
			const result = releaseContainer(current);
			current = result.state;
			drops.push(result);
			continue;
		}
		current = stepCrane(current, dtMs);
	}
	return { crane: current, drops };
}

export interface PlayerOptions {
	maxDrops?: number;
	dtMs?: number;
	/** Only drop when the container is this close to the layer below; omit to drop blind */
	aim?: number;
}

/** A reckless player: drops at pseudo-random moments, for fuzzing the invariants. */
export function playReckless(
	crane: CraneState,
	random: Random,
	options: PlayerOptions = {}
): ShiftResult {
	const { maxDrops = 40, dtMs = 16, aim } = options;
	let current = crane;
	const drops: ReleaseResult[] = [];
	let wait = 1 + Math.floor(random() * 30);
	for (let frame = 0; drops.length < maxDrops && current.status === 'playing'; frame++) {
		const top = topLayer(current);
		const centre = containerX(current) + top.width / 2;
		const linedUp = aim === undefined || Math.abs(centre - (top.left + top.width / 2)) <= aim;
		if (wait-- <= 0 && linedUp) {
			const result = releaseContainer(current);
			current = result.state;
			drops.push(result);
			wait = 1 + Math.floor(random() * 30);
			continue;
		}
		current = stepCrane(current, dtMs);
	}
	return { crane: current, drops };
}
