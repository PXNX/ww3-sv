import { describe, expect, it } from 'vitest';
import { createRandom } from '../random';
import {
	BOTTLE_SPECS,
	CART_HALF,
	FIELD_HEIGHT,
	FIELD_WIDTH,
	PACE_MAX,
	PACE_PER_CATCH,
	paceOf,
	SPAWN_MS_MIN,
	START_LIVES,
	aimCart,
	cartTop,
	createPfand,
	nudgeCart,
	revivePfand,
	stepPfand,
	type Bottle,
	type PfandState
} from './state';

const STEP = 1000 / 60;

/** A machine with no chute, so the test places exactly the bottles it needs */
function quiet(): PfandState {
	const state = createPfand(createRandom(1));
	state.nextSpawnMs = Number.POSITIVE_INFINITY;
	return state;
}

function bottle(overrides: Partial<Bottle> = {}): Bottle {
	return {
		id: 1,
		kind: 'plastic',
		x: FIELD_WIDTH / 2,
		y: 0,
		vx: 0,
		vy: 30,
		radius: 3,
		...overrides
	};
}

/** Steps in small frames and collects the events */
function run(state: PfandState, ms: number, random = createRandom(1)) {
	const events = [];
	for (let t = 0; t < ms; t += STEP) events.push(...stepPfand(state, STEP, random));
	return events;
}

describe('createPfand', () => {
	it('starts with a centred cart, three lives and no bottles', () => {
		const state = createPfand(createRandom(1));
		expect(state.cart).toBe(FIELD_WIDTH / 2);
		expect(state.lives).toBe(START_LIVES);
		expect(state.bottles).toHaveLength(0);
		expect(state.status).toBe('playing');
		expect(state.score).toBe(0);
	});
});

describe('the bottle chute', () => {
	it('drops bottles from above the machine', () => {
		const state = quiet();
		state.nextSpawnMs = 1;
		const events = stepPfand(state, STEP, createRandom(1));
		expect(events).toEqual([]);
		expect(state.bottles).toHaveLength(1);
		expect(state.bottles[0].y).toBeLessThan(0);
		expect(state.bottles[0].vy).toBeGreaterThan(0);
	});

	it('drops them faster as more are returned', () => {
		const slow = quiet();
		slow.nextSpawnMs = 1;
		stepPfand(slow, STEP, createRandom(1));
		const fast = quiet();
		fast.caught = 20;
		fast.nextSpawnMs = 1;
		stepPfand(fast, STEP, createRandom(1));
		expect(fast.nextSpawnMs).toBeLessThan(slow.nextSpawnMs);
		expect(fast.bottles[0].vy).toBeGreaterThan(slow.bottles[0].vy);
	});

	it('never spawns faster than the minimum', () => {
		const state = quiet();
		state.caught = 500;
		state.nextSpawnMs = 1;
		stepPfand(state, STEP, createRandom(1));
		expect(state.nextSpawnMs).toBe(SPAWN_MS_MIN);
	});

	it('caps the pace, so a long run stays catchable', () => {
		const state = quiet();
		state.caught = 500;
		expect(paceOf(state)).toBe(PACE_MAX);
	});
});

describe('falling and bouncing', () => {
	it('falls at its own speed', () => {
		const state = quiet();
		const drop = bottle({ y: 20, vy: 40 });
		state.bottles.push(drop);
		stepPfand(state, 50, createRandom(1));
		expect(drop.y).toBeCloseTo(22);
	});

	it('bounces off the glass walls instead of leaving', () => {
		const state = quiet();
		const left = bottle({ x: 2, vx: -20, y: 20 });
		state.bottles.push(left);
		stepPfand(state, 100, createRandom(1));
		expect(left.x).toBeGreaterThanOrEqual(left.radius);
		expect(left.vx).toBeGreaterThan(0);
		const right = bottle({ x: FIELD_WIDTH - 2, vx: 20, y: 20 });
		state.bottles.push(right);
		stepPfand(state, 100, createRandom(1));
		expect(right.x).toBeLessThanOrEqual(FIELD_WIDTH - right.radius);
		expect(right.vx).toBeLessThan(0);
	});
});

describe('the cart', () => {
	it('chases its aim at its own speed and stops at the walls', () => {
		let state = aimCart(quiet(), 80);
		stepPfand(state, 100, createRandom(1));
		expect(state.cart).toBeGreaterThan(50);
		expect(state.cart).toBeLessThanOrEqual(80);
		state = aimCart(state, FIELD_WIDTH + 50);
		run(state, 3000);
		expect(state.cart).toBe(FIELD_WIDTH - CART_HALF);
	});

	it('nudges its aim with the keys', () => {
		const state = nudgeCart(quiet(), 1);
		expect(state.aim).toBe(50 + 12);
		expect(nudgeCart(state, -1).aim).toBe(50);
	});
});

describe('catching and missing', () => {
	it('catches a bottle over the cart and pays its deposit', () => {
		const state = quiet();
		state.bottles.push(bottle({ x: state.cart, y: cartTop() - 1, vy: 20 }));
		const events = stepPfand(state, 100, createRandom(1));
		const [caught] = events;
		expect(caught.type).toBe('catch');
		expect(state.score).toBe(BOTTLE_SPECS.plastic.value);
		expect(state.caught).toBe(1);
		expect(paceOf(state)).toBeCloseTo(1 + PACE_PER_CATCH);
		expect(state.bottles).toHaveLength(0);
	});

	it('lets a bottle beside the cart hit the floor and costs a life', () => {
		const state = quiet();
		state.bottles.push(bottle({ x: 5, y: FIELD_HEIGHT - 1, vy: 100 }));
		const events = stepPfand(state, 100, createRandom(1));
		expect(events[0].type).toBe('miss');
		expect(state.lives).toBe(START_LIVES - 1);
		expect(state.bottles).toHaveLength(0);
	});

	it('ends the run after three misses, and then ignores steps', () => {
		const state = quiet();
		for (let i = 0; i < START_LIVES; i++) {
			state.bottles.push(bottle({ x: 5, y: FIELD_HEIGHT - 1, vy: 100 }));
			stepPfand(state, 100, createRandom(1));
		}
		expect(state.lives).toBe(0);
		expect(state.status).toBe('over');
		const after = stepPfand(state, 100, createRandom(1));
		expect(after).toEqual([]);
	});
});

describe('a whole run', () => {
	it('is deterministic for a seed', () => {
		const play = () => {
			const state = createPfand(createRandom(4));
			run(state, 5000, createRandom(9));
			return state.bottles.map((drop) => ({ ...drop }));
		};
		expect(play()).toEqual(play());
	});

	it('never leaves a bottle outside the machine', () => {
		const state = createPfand(createRandom(7));
		for (let frame = 0; frame < 900; frame++) {
			stepPfand(state, STEP, createRandom(frame));
			for (const drop of state.bottles) {
				expect(drop.x).toBeGreaterThanOrEqual(-1e-9);
				expect(drop.x).toBeLessThanOrEqual(FIELD_WIDTH + 1e-9);
			}
		}
	});
});

describe('bottle ids', () => {
	it('gives every bottle its own id, so the field can key them', () => {
		const state = quiet();
		for (let i = 0; i < 5; i++) {
			state.nextSpawnMs = 1;
			stepPfand(state, STEP, createRandom(i));
			// Keep them in the machine instead of letting them fall out
			for (const drop of state.bottles) drop.y = 0;
		}
		const ids = state.bottles.map((drop) => drop.id);
		expect(ids).toHaveLength(5);
		expect(new Set(ids).size).toBe(5);
	});
});

describe('reviving', () => {
	it('gives the cart its lives back and keeps the deposit', () => {
		const state = quiet();
		state.score = 420;
		state.lives = 0;
		state.status = 'over';
		const revived = revivePfand(state);
		expect(revived.status).toBe('playing');
		expect(revived.lives).toBe(START_LIVES - 1);
		expect(revived.score).toBe(420);
	});

	it('does nothing to a run that is still going', () => {
		const state = quiet();
		expect(revivePfand(state)).toBe(state);
	});
});
