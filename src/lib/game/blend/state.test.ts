import { describe, expect, it } from 'vitest';
import { createRandom } from '../random';
import {
	BAND_HALF,
	HEAVY,
	IN_BAND_PER_SECOND,
	LIGHT,
	START_PATIENCE,
	TANK_BONUS,
	TANK_QUOTA,
	adjustPump,
	blendQuality,
	createBlend,
	offSpec,
	reviveBlend,
	stepBlend,
	type BlendEvent,
	type BlendState
} from './state';

const STEP = 1000 / 60;

/** A terminal whose mix is exactly on target, so steps start in the band */
function onTarget(): BlendState {
	const state = createBlend(createRandom(1));
	state.target = state.quality;
	return state;
}

function run(state: BlendState, ms: number, random = createRandom(2)): BlendEvent[] {
	const events: BlendEvent[] = [];
	for (let t = 0; t < ms; t += STEP) events.push(...stepBlend(state, STEP, random));
	return events;
}

describe('blendQuality', () => {
	it('is the heavy crude when only it flows', () => {
		expect(blendQuality(1, 0)).toBe(HEAVY);
	});

	it('is the diluent when only it flows', () => {
		expect(blendQuality(0, 1)).toBe(LIGHT);
	});

	it('sits between them, weighted by the flows', () => {
		expect(blendQuality(1, 1)).toBeCloseTo((HEAVY + LIGHT) / 2);
		expect(blendQuality(3, 1)).toBeCloseTo((3 * HEAVY + LIGHT) / 4);
	});

	it('is zero when nothing flows', () => {
		expect(blendQuality(0, 0)).toBe(0);
	});
});

describe('createBlend', () => {
	it('starts with both pumps half open and a target in range', () => {
		const state = createBlend(createRandom(3));
		expect(state.crude).toBe(0.5);
		expect(state.diluent).toBe(0.5);
		expect(state.target).toBeGreaterThanOrEqual(18);
		expect(state.target).toBeLessThanOrEqual(34);
		expect(state.bandHalf).toBe(BAND_HALF);
		expect(state.patience).toBe(START_PATIENCE);
		expect(state.status).toBe('playing');
	});

	it('is deterministic for a seed', () => {
		expect(createBlend(createRandom(9)).target).toBe(createBlend(createRandom(9)).target);
	});
});

describe('adjustPump', () => {
	it('opens and closes a pump within its limits', () => {
		const state = createBlend(createRandom(1));
		expect(adjustPump(state, 'crude', 0.3).crude).toBeCloseTo(0.8);
		expect(adjustPump(state, 'diluent', -0.8).diluent).toBeCloseTo(0);
		expect(adjustPump(state, 'crude', 5).crude).toBe(1);
	});

	it('ignores the pumps once the run is over', () => {
		const over = { ...createBlend(createRandom(1)), status: 'over' as const };
		expect(adjustPump(over, 'crude', 0.5)).toBe(over);
	});
});

describe('offSpec', () => {
	it('is zero inside the band and grows outside it', () => {
		const state = onTarget();
		expect(offSpec(state)).toBe(0);
		state.target = state.quality + BAND_HALF + 1.5;
		expect(offSpec(state)).toBeCloseTo(1.5);
	});
});

describe('stepBlend', () => {
	it('pays while the mix is inside the band and keeps patience', () => {
		const state = onTarget();
		run(state, 1000);
		expect(state.inBand).toBe(true);
		expect(state.score).toBeGreaterThanOrEqual(Math.floor(IN_BAND_PER_SECOND * 0.95));
		expect(state.patience).toBe(1);
	});

	it('announces leaving and re-entering the band once each', () => {
		const state = onTarget();
		state.target = state.quality + 10;
		const out = run(state, 200);
		expect(out.filter((event) => event.type === 'out-of-spec')).toHaveLength(1);
		expect(state.patience).toBeLessThan(1);
		state.target = state.quality;
		const back = run(state, 200);
		expect(back.filter((event) => event.type === 'back-in-spec')).toHaveLength(1);
	});

	it('drains patience faster the further the mix is off spec', () => {
		const near = onTarget();
		near.target = near.quality + BAND_HALF + 0.5;
		run(near, 500);
		const far = onTarget();
		far.target = far.quality + BAND_HALF + 6;
		run(far, 500);
		expect(far.patience).toBeLessThan(near.patience);
	});

	it('fills the tank, pays a bonus and gives a tighter target', () => {
		const state = onTarget();
		state.filled = 0.999;
		const band = state.bandHalf;
		const events = stepBlend(state, 100, createRandom(5));
		const tank = events.find((event) => event.type === 'tank');
		expect(tank).toEqual({ type: 'tank', tanks: 1, bonus: TANK_BONUS });
		expect(state.tanks).toBe(1);
		expect(state.filled).toBeLessThan(0.1);
		expect(state.bandHalf).toBeLessThan(band);
		expect(state.target).not.toBe(state.quality + 10);
	});

	it('pays less for a tank finished off spec', () => {
		const state = onTarget();
		state.target = state.quality + 10;
		state.filled = 0.999;
		stepBlend(state, 100, createRandom(5));
		expect(state.score).toBeLessThan(TANK_BONUS);
	});

	it('ends the run when patience runs out, and then ignores steps', () => {
		const state = onTarget();
		state.target = state.quality + 20;
		const events = run(state, 30_000);
		expect(events.some((event) => event.type === 'over')).toBe(true);
		expect(state.status).toBe('over');
		expect(state.patience).toBe(0);
		expect(stepBlend(state, STEP, createRandom(1))).toEqual([]);
	});
});

describe('a whole shift', () => {
	it('stays consistent under a fidgeting player', () => {
		const state = createBlend(createRandom(4));
		const random = createRandom(8);
		for (let frame = 0; frame < 1200 && state.status === 'playing'; frame++) {
			if (frame % 7 === 0) adjustPump(state, 'crude', (random() - 0.5) * 0.4);
			if (frame % 11 === 0) adjustPump(state, 'diluent', (random() - 0.5) * 0.4);
			stepBlend(state, STEP, random);
			expect(state.crude).toBeGreaterThanOrEqual(0);
			expect(state.crude).toBeLessThanOrEqual(1);
			expect(state.diluent).toBeGreaterThanOrEqual(0);
			expect(state.diluent).toBeLessThanOrEqual(1);
			expect(state.filled).toBeGreaterThanOrEqual(0);
			expect(state.filled).toBeLessThan(1);
			expect(state.patience).toBeGreaterThanOrEqual(0);
			expect(state.patience).toBeLessThanOrEqual(1);
		}
	});
});

describe('the end of the order', () => {
	it('finishes the contract once the quota is filled, even for a clean player', () => {
		const state = onTarget();
		state.tanks = TANK_QUOTA - 1;
		state.filled = 0.999;
		const events = stepBlend(state, 100, createRandom(5));
		expect(events.find((event) => event.type === 'over')).toEqual({ type: 'over', won: true });
		expect(state.status).toBe('won');
	});

	it('revives a walkout but not a finished contract', () => {
		const lost = onTarget();
		lost.patience = 0;
		lost.status = 'over';
		const revived = reviveBlend(lost);
		expect(revived.status).toBe('playing');
		expect(revived.patience).toBeGreaterThan(0);

		const won = onTarget();
		won.status = 'won';
		expect(reviveBlend(won)).toBe(won);
	});
});
