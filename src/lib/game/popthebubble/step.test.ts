import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import {
	AI_SPAWN_MIN,
	COMBO_MS,
	GPU_COUNT,
	MERGE_MS,
	MAX_RADIUS,
	MIN_RADIUS,
	RAM_COUNT,
	RIVAL_PERSONALITIES,
	SPLIT_MIN_RADIUS,
	START_RADIUS,
	WALL,
	WORLD_SIZE,
	aiSpawnInterval
} from './config';
import {
	NO_INPUT,
	canEat,
	createGame,
	feedPlayer,
	grow,
	playerCells,
	speedFor,
	splitPlayer,
	stepGame,
	totalRadius,
	type AiBubble,
	type BubbleEvent,
	type BubbleInput,
	type BubbleState
} from './step';
import type { RivalPersonality } from './config';

const STEP = 1000 / 60;
const RIGHT: BubbleInput = { ...NO_INPUT, dirX: 1 };

function run(state: BubbleState, ms: number, input: BubbleInput = NO_INPUT): BubbleEvent[] {
	const random = createRandom(1);
	const events: BubbleEvent[] = [];
	for (let t = 0; t < ms; t += STEP) events.push(...stepGame(state, input, random, STEP));
	return events;
}

/** A game with no rivals and no respawns, so a test controls the board */
function quietGame(): BubbleState {
	const state = createGame(createRandom(7));
	state.ais = [];
	state.powers = [];
	state.firewalls = [];
	state.spawnTimerMs = Number.POSITIVE_INFINITY;
	state.powerTimerMs = Number.POSITIVE_INFINITY;
	state.goldenTimerMs = Number.POSITIVE_INFINITY;
	return state;
}

function rival(
	state: BubbleState,
	radius: number,
	x: number,
	y: number,
	personality: RivalPersonality = 'reckless'
): AiBubble {
	const ai: AiBubble = {
		id: state.nextId++,
		x,
		y,
		radius,
		wanderAngle: 0,
		wanderMs: 1e9,
		personality,
		intentAngle: 0,
		thinkMs: 0
	};
	state.ais.push(ai);
	return ai;
}

const ofType = <T extends BubbleEvent['type']>(events: BubbleEvent[], type: T) =>
	events.filter((event): event is Extract<BubbleEvent, { type: T }> => event.type === type);

describe('the bubble board', () => {
	it('starts the player in the middle with chips and rivals around', () => {
		const state = createGame(createRandom(3));
		expect(state.player.x).toBe(WORLD_SIZE / 2);
		expect(state.player.y).toBe(WORLD_SIZE / 2);
		expect(state.player.radius).toBe(START_RADIUS);
		expect(state.shard).toBeNull();
		expect(state.pellets.filter((pellet) => pellet.kind === 'ram')).toHaveLength(RAM_COUNT);
		expect(state.pellets.filter((pellet) => pellet.kind === 'gpu')).toHaveLength(GPU_COUNT);
		expect(state.ais.length).toBe(5);
		expect(state.status).toBe('playing');
	});

	it('is reproducible from the same seed', () => {
		const a = createGame(createRandom(55));
		const b = createGame(createRandom(55));
		const input: BubbleInput = { dirX: 1, dirY: 0.4 };
		for (let i = 0; i < 240; i++) {
			stepGame(a, input, createRandom(i), STEP);
			stepGame(b, input, createRandom(i), STEP);
		}
		expect(a.player.x).toBe(b.player.x);
		expect(a.ais.map((ai) => ai.x)).toEqual(b.ais.map((ai) => ai.x));
		expect(a.pellets.map((pellet) => pellet.x)).toEqual(b.pellets.map((pellet) => pellet.x));
	});
});

describe('floating', () => {
	it('moves with the steering and stops at the wall', () => {
		const state = quietGame();
		const start = state.player.x;
		run(state, 400, RIGHT);
		expect(state.player.x).toBeGreaterThan(start);
		run(state, 30_000, RIGHT);
		expect(state.player.x).toBeLessThanOrEqual(WORLD_SIZE - WALL - state.player.radius);
	});

	it('slows a bigger bubble down', () => {
		expect(speedFor(100)).toBeLessThan(speedFor(20));
	});
});

describe('splitting and feeding', () => {
	it('splits into two faster halves, once', () => {
		const state = quietGame();
		state.player.radius = 30;
		state.aimAngle = 0;
		expect(splitPlayer(state)).toBe(true);
		expect(state.shard).not.toBeNull();
		expect(state.player.radius).toBeCloseTo(Math.sqrt(450), 5);
		expect(totalRadius(state)).toBeCloseTo(30, 5);
		expect(speedFor(state.player.radius)).toBeGreaterThan(speedFor(30));
		expect(splitPlayer(state)).toBe(false);
	});

	it('cannot split a bubble that is too small', () => {
		const state = quietGame();
		state.player.radius = SPLIT_MIN_RADIUS - 1;
		expect(splitPlayer(state)).toBe(false);
		expect(state.shard).toBeNull();
	});

	it('merges the halves again once the timer is over', () => {
		const state = quietGame();
		state.player.radius = 20;
		state.player.mergeMs = 0;
		state.shard = {
			id: state.nextId++,
			x: state.player.x + 4,
			y: state.player.y,
			radius: 12,
			mergeMs: 0
		};
		const expected = Math.sqrt(20 * 20 + 12 * 12);
		const events = stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(state.shard).toBeNull();
		expect(state.player.radius).toBeCloseTo(expected, 5);
		expect(ofType(events, 'merge')).toHaveLength(1);
	});

	it('does not merge while the timer runs', () => {
		const state = quietGame();
		state.shard = {
			id: state.nextId++,
			x: state.player.x + 4,
			y: state.player.y,
			radius: 12,
			mergeMs: MERGE_MS
		};
		stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(state.shard).not.toBeNull();
	});

	it('throws a chip ahead, shrinking the thrower', () => {
		const state = quietGame();
		state.player.radius = 30;
		state.aimAngle = 0;
		const before = state.player.radius;
		expect(feedPlayer(state)).toBe(true);
		expect(state.player.radius).toBeLessThan(before);
		const chip = state.pellets.at(-1)!;
		expect(chip.vx).toBeGreaterThan(0);
		expect(chip.x).toBeGreaterThan(state.player.x);
		expect(chip.area).toBeLessThan(before * before - state.player.radius * state.player.radius);
		// It flies on for a moment
		const x = chip.x;
		stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(chip.x).toBeGreaterThan(x);
	});

	it('will not feed a bubble that is too small', () => {
		const state = quietGame();
		state.player.radius = 10;
		expect(feedPlayer(state)).toBe(false);
	});

	it('throws the chip from the bigger half', () => {
		const state = quietGame();
		state.player.radius = 18;
		state.shard = {
			id: state.nextId++,
			x: state.player.x,
			y: state.player.y,
			radius: 26,
			mergeMs: MERGE_MS
		};
		expect(feedPlayer(state)).toBe(true);
		expect(state.shard.radius).toBeLessThan(26);
		expect(state.player.radius).toBe(18);
	});
});

describe('eating', () => {
	it('grows on a RAM chip and pays its score', () => {
		const state = quietGame();
		const chip = state.pellets.find((pellet) => pellet.kind === 'ram')!;
		chip.x = state.player.x + 4;
		chip.y = state.player.y;
		const before = state.player.radius;
		const events = stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(ofType(events, 'eat')).toHaveLength(1);
		expect(state.player.radius).toBeGreaterThan(before);
		expect(state.score).toBeGreaterThan(0);
		expect(state.pellets.filter((pellet) => pellet.kind === 'ram')).toHaveLength(RAM_COUNT);
	});

	it('swallows a smaller rival but not a nearly equal one', () => {
		const state = quietGame();
		const small = rival(state, state.player.radius / 1.15 - 2, state.player.x + 2, state.player.y);
		const before = state.player.radius;
		const events = stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(state.ais.some((ai) => ai.id === small.id)).toBe(false);
		expect(ofType(events, 'swallow').some((event) => event.byPlayer)).toBe(true);
		expect(state.player.radius).toBeGreaterThan(before);
		expect(state.kills).toBe(1);

		const even = quietGame();
		const match = rival(even, even.player.radius / 1.15 + 1, even.player.x + 2, even.player.y);
		stepGame(even, NO_INPUT, createRandom(1), STEP);
		expect(even.ais.some((ai) => ai.id === match.id)).toBe(true);
	});

	it('lets both halves swallow rivals', () => {
		const state = quietGame();
		state.player.radius = 30;
		splitPlayer(state);
		const shard = state.shard!;
		const small = rival(state, 6, shard.x + 1, shard.y);
		stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(state.ais.some((ai) => ai.id === small.id)).toBe(false);
	});

	it('compares sizes the same way everywhere', () => {
		expect(canEat({ radius: 20 }, { radius: 15 })).toBe(true);
		expect(canEat({ radius: 20 }, { radius: 18 })).toBe(false);
		expect(grow(10, 100)).toBeCloseTo(Math.sqrt(200), 5);
		expect(grow(10, 1e9)).toBe(MAX_RADIUS);
	});

	it('lets a rival swallow the player and end the run', () => {
		const state = quietGame();
		rival(state, state.player.radius * 2, state.player.x, state.player.y);
		const events = stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(ofType(events, 'player-died')).toHaveLength(1);
		expect(state.status).toBe('over');
	});

	it('lets a rival eat the split-off half without ending the run', () => {
		const state = quietGame();
		state.player.radius = 30;
		splitPlayer(state);
		const shard = state.shard!;
		const big = rival(state, shard.radius * 2, shard.x, shard.y);
		stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(state.shard).toBeNull();
		expect(big.radius).toBeGreaterThan(shard.radius * 2);
		expect(state.status).toBe('playing');
	});

	it('lets rivals eat each other', () => {
		const state = quietGame();
		const big = rival(state, 40, state.player.x + 600, state.player.y);
		const small = rival(state, 10, state.player.x + 610, state.player.y);
		run(state, 200);
		expect(state.ais.some((ai) => ai.id === small.id)).toBe(false);
		expect(big.radius).toBeGreaterThan(40);
	});

	it('multiplies the score for swallows in quick succession', () => {
		const state = quietGame();
		rival(state, 8, state.player.x + 2, state.player.y);
		stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(state.combo).toBe(1);
		rival(state, 8, state.player.x + 2, state.player.y);
		const events = stepGame(state, NO_INPUT, createRandom(1), STEP);
		const swallow = ofType(events, 'swallow')[0];
		expect(swallow.combo).toBe(2);
		expect(swallow.score).toBe(16);
		run(state, COMBO_MS + 100);
		expect(state.combo).toBe(1);
	});

	it('keeps a tiny bubble tiny at the low end', () => {
		const state = quietGame();
		state.player.radius = MIN_RADIUS;
		run(state, 2000);
		expect(state.player.radius).toBeGreaterThanOrEqual(MIN_RADIUS);
	});
});

describe('rival models', () => {
	it('draws every rival from the personality list', () => {
		const state = createGame(createRandom(12));
		for (const ai of state.ais) expect(RIVAL_PERSONALITIES).toContain(ai.personality);
	});

	it('reacts slower when sleepy', () => {
		const state = quietGame();
		const sleepy = rival(state, 12, state.player.x + 400, state.player.y, 'sleepy');
		const reckless = rival(state, 12, state.player.x - 400, state.player.y, 'reckless');
		sleepy.thinkMs = 0;
		reckless.thinkMs = 0;
		stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(sleepy.thinkMs).toBeGreaterThan(reckless.thinkMs);
	});

	it('flees a bigger bubble from further away when cautious', () => {
		const state = quietGame();
		const big = rival(state, 60, state.player.x + 320, state.player.y);
		const cautious = rival(state, 12, state.player.x + 320, state.player.y + 200, 'cautious');
		cautious.thinkMs = 0;
		stepGame(state, NO_INPUT, createRandom(1), STEP);
		// The threat is above it, so it heads down
		expect(Math.sin(cautious.intentAngle)).toBeGreaterThan(0.5);
		expect(big.radius).toBeGreaterThan(cautious.radius);
	});

	it('moves slower when sleepy', () => {
		const drift = (personality: RivalPersonality) => {
			const state = quietGame();
			const ai = rival(state, 12, state.player.x + 300, state.player.y, personality);
			ai.intentAngle = 0;
			ai.thinkMs = 1e9;
			const start = ai.x;
			stepGame(state, NO_INPUT, createRandom(1), 500);
			return ai.x - start;
		};
		expect(drift('reckless')).toBeGreaterThan(drift('sleepy'));
	});
});

describe('keeping the pace', () => {
	it('pulls a nearby chip in before it is eaten', () => {
		const state = quietGame();
		const chip = state.pellets.find((pellet) => pellet.kind === 'ram')!;
		chip.x = state.player.x + state.player.radius + 18;
		chip.y = state.player.y;
		const before = chip.x;
		stepGame(state, NO_INPUT, createRandom(1), STEP);
		const after = state.pellets.find((pellet) => pellet.id === chip.id);
		expect(after ? after.x < before : true).toBe(true);
	});

	it('spawns rivals faster as the player grows, down to the floor', () => {
		expect(aiSpawnInterval(100)).toBeLessThan(aiSpawnInterval(18));
		expect(aiSpawnInterval(1000)).toBe(AI_SPAWN_MIN);
	});
});

describe('the run ends', () => {
	it('does nothing more once the player is gone', () => {
		const state = quietGame();
		state.status = 'over';
		const time = state.timeMs;
		expect(stepGame(state, RIGHT, createRandom(1), STEP)).toEqual([]);
		expect(state.timeMs).toBe(time);
	});

	it('grows the field back to its counts', () => {
		const state = quietGame();
		state.pellets = state.pellets.filter((pellet) => pellet.kind !== 'gpu').slice(0, 10);
		run(state, 120 * STEP);
		expect(state.pellets.filter((pellet) => pellet.kind === 'gpu')).toHaveLength(GPU_COUNT);
	});

	it('counts both halves in the player size', () => {
		const state = quietGame();
		state.player.radius = 20;
		state.shard = {
			id: state.nextId++,
			x: state.player.x,
			y: state.player.y,
			radius: 10,
			mergeMs: MERGE_MS
		};
		expect(totalRadius(state)).toBeCloseTo(Math.sqrt(500), 5);
		expect(playerCells(state)).toHaveLength(2);
	});
});
