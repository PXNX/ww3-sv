import { describe, expect, it } from 'vitest';
import { STORM_FOG_LOSS, STORM_PUSH, STORM_RAMP_S } from './config';
import type { Storm } from './level';
import { currentAt, fogFactor, lightning, seaDrift, stormAt, stormSoon } from './weather';

const storm = (start: number, duration: number): Storm => ({ start, duration });
/** A level with just what the weather functions read */
const level = (current: { x: number; y: number }, storms: Storm[] = []) => ({ current, storms });

describe('stormAt', () => {
	it('is calm with no storms', () => {
		expect(stormAt([], 10)).toBe(0);
	});

	it('is zero before, at the very start of, and after a storm', () => {
		const storms = [storm(10, 6)];
		expect(stormAt(storms, 9.99)).toBe(0);
		expect(stormAt(storms, 10)).toBe(0);
		expect(stormAt(storms, 16)).toBe(0);
		expect(stormAt(storms, 30)).toBe(0);
	});

	it('is full strength in the middle and eases in and out at the edges', () => {
		const storms = [storm(10, 6)];
		expect(stormAt(storms, 13)).toBe(1);
		expect(stormAt(storms, 10 + STORM_RAMP_S / 2)).toBeCloseTo(0.5);
		// The smoothstep is symmetric around the middle of the ramp
		expect(stormAt(storms, 16 - STORM_RAMP_S / 2)).toBeCloseTo(0.5);
		expect(stormAt(storms, 10 + STORM_RAMP_S / 4)).toBeLessThan(0.5);
	});

	it('takes the strongest storm, not the sum', () => {
		const one = stormAt([storm(0, 20)], 10);
		const two = stormAt([storm(0, 20), storm(5, 20)], 10);
		expect(two).toBe(one);
		expect(two).toBeLessThanOrEqual(1);
	});

	it('never leaves the 0 to 1 range', () => {
		const storms = [storm(0, 3), storm(2, 9), storm(8, 1)];
		for (let time = -2; time < 20; time += 0.13) {
			const value = stormAt(storms, time);
			expect(value).toBeGreaterThanOrEqual(0);
			expect(value).toBeLessThanOrEqual(1);
		}
	});
});

describe('stormSoon', () => {
	const storms = [storm(20, 4), storm(12, 3), storm(14, 2)];

	it('finds the next storm inside the window', () => {
		expect(stormSoon(storms, 10, 3)).toEqual(storms[1]);
	});

	it('returns null when the next storm is too far or already started', () => {
		expect(stormSoon(storms, 10, 1)).toBeNull();
		expect(stormSoon(storms, 15, 1)).toBeNull();
		expect(stormSoon([], 0, 100)).toBeNull();
	});

	it('takes the first in the list, so callers keep the storms ordered', () => {
		expect(stormSoon([storm(16, 2), storm(11, 2)], 10, 10)).toEqual(storm(16, 2));
	});
});

describe('currentAt', () => {
	it('stays still without a current', () => {
		expect(currentAt({ current: undefined }, 5)).toEqual({ x: 0, y: 0 });
		expect(currentAt({ current: { x: 0, y: 0 } }, 40)).toEqual({ x: 0, y: 0 });
	});

	it('turns the current without changing how strong it is', () => {
		const base = { x: 2, y: -1 };
		const length = Math.hypot(base.x, base.y);
		for (const time of [0, 3, 9, 25, 80]) {
			const now = currentAt({ current: base }, time);
			expect(Math.hypot(now.x, now.y)).toBeCloseTo(length, 6);
		}
	});

	it('points somewhere else at different times', () => {
		const base = { x: 1, y: 0 };
		const a = currentAt({ current: base }, 0);
		const b = currentAt({ current: base }, 40);
		expect(Math.abs(a.x - b.x) + Math.abs(a.y - b.y)).toBeGreaterThan(0.2);
	});
});

describe('seaDrift', () => {
	it('is just the current outside a storm', () => {
		const calm = level({ x: 0.4, y: -0.2 }, [storm(100, 5)]);
		expect(seaDrift(calm, 10)).toEqual(currentAt(calm, 10));
	});

	it('adds a storm gust on top of the current', () => {
		const rough = level({ x: 0.4, y: -0.2 }, [storm(0, 60)]);
		const current = currentAt(rough, 10);
		const drift = seaDrift(rough, 10);
		const added = Math.hypot(drift.x - current.x, drift.y - current.y);
		expect(added).toBeGreaterThan(0);
		expect(added).toBeLessThanOrEqual(STORM_PUSH);
	});
});

describe('fogFactor', () => {
	it('shortens the fog radius with the storm', () => {
		expect(fogFactor(0)).toBe(1);
		expect(fogFactor(1)).toBeCloseTo(1 - STORM_FOG_LOSS);
		expect(fogFactor(0.5)).toBeGreaterThan(fogFactor(1));
		expect(fogFactor(0.5)).toBeLessThan(fogFactor(0));
	});
});

describe('lightning', () => {
	it('never flashes without a storm', () => {
		for (let time = 0; time < 20; time += 0.25) expect(lightning(0.5, time)).toBe(0);
	});

	it('flashes now and then during a storm, always decaying from 1', () => {
		let flashes = 0;
		for (let time = 0; time < 30; time += 0.01) {
			const value = lightning(1, time);
			expect(value).toBeGreaterThanOrEqual(0);
			expect(value).toBeLessThanOrEqual(1);
			if (value > 0) flashes++;
		}
		expect(flashes).toBeGreaterThan(10);
	});

	it('is deterministic', () => {
		expect(lightning(1, 7.3)).toBe(lightning(1, 7.3));
	});
});
