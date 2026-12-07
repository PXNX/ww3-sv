import { describe, expect, it } from 'vitest';
import {
	NO_SLOW_MOTION,
	SLOW_STEPS,
	startSlowMotion,
	stepSlowMotion,
	type SlowMotion
} from './slowMotion';

/** Runs the state machine for a number of steps and counts how often the world advances */
function advances(state: SlowMotion, steps: number): number {
	let current = state;
	let count = 0;
	for (let i = 0; i < steps; i++) {
		const result = stepSlowMotion(current);
		current = result.state;
		if (result.advance) count++;
	}
	return count;
}

describe('slow motion', () => {
	it('does nothing on a small hit', () => {
		expect(startSlowMotion(NO_SLOW_MOTION, false)).toBe(NO_SLOW_MOTION);
	});

	it('starts a fixed window on a big hit', () => {
		const state = startSlowMotion(NO_SLOW_MOTION, true);
		expect(state.stepsLeft).toBe(SLOW_STEPS);
	});

	it('advances the world on every step when it is not running', () => {
		expect(advances(NO_SLOW_MOTION, 10)).toBe(10);
	});

	it('advances at half speed while it runs, then returns to full speed', () => {
		const state = startSlowMotion(NO_SLOW_MOTION, true);
		expect(advances(state, SLOW_STEPS)).toBe(SLOW_STEPS / 2);
		expect(advances(state, SLOW_STEPS + 6)).toBe(SLOW_STEPS / 2 + 6);
	});

	it('is refreshed by another big hit', () => {
		let state = startSlowMotion(NO_SLOW_MOTION, true);
		for (let i = 0; i < 9; i++) state = stepSlowMotion(state).state;
		expect(state.stepsLeft).toBe(SLOW_STEPS - 9);
		state = startSlowMotion(state, true);
		expect(state.stepsLeft).toBe(SLOW_STEPS);
	});
});
