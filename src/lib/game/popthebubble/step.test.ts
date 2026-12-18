import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import {
	AI_SPAWN_MIN,
	BOOST_FLOOR,
	BOOST_MS,
	COMBO_MS,
	EAT_RATIO,
	GPU_COUNT,
	MIN_RADIUS,
	RAM_COUNT,
	START_RADIUS,
	WALL,
	WORLD_SIZE,
	aiSpawnInterval
} from './config';
import {
	NO_INPUT,
	canEat,
	createGame,
	grow,
	speedFor,
	stepGame,
	type BubbleEvent,
	type BubbleInput,
	type BubbleState,
	type AiBubble
} from './step';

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
	state.spawnTimerMs = Number.POSITIVE_INFINITY;
	return state;
}

function rival(state: BubbleState, radius: number, x: number, y: number): AiBubble {
	const ai: AiBubble = { id: state.nextId++, x, y, radius, wanderAngle: 0, wanderMs: 1e9 };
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
		expect(state.pellets.filter((pellet) => pellet.kind === 'ram')).toHaveLength(RAM_COUNT);
		expect(state.pellets.filter((pellet) => pellet.kind === 'gpu')).toHaveLength(GPU_COUNT);
		expect(state.ais.length).toBe(5);
		expect(state.status).toBe('playing');
	});

	it('is reproducible from the same seed', () => {
		const a = createGame(createRandom(55));
		const b = createGame(createRandom(55));
		const input: BubbleInput = { dirX: 1, dirY: 0.4, boost: false };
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

	it('boosts for a moment at the cost of some area, with a cooldown', () => {
		const state = quietGame();
		state.player.radius = BOOST_FLOOR + 10;
		const before = state.player.radius;
		const events = stepGame(state, { ...NO_INPUT, boost: true }, createRandom(1), STEP);
		expect(ofType(events, 'boost')).toHaveLength(1);
		expect(state.player.radius).toBeLessThan(before);
		expect(state.player.boostMs).toBe(BOOST_MS);
		expect(speedFor(state.player.radius, state.player.boostMs)).toBeGreaterThan(
			speedFor(state.player.radius)
		);
		// The cooldown blocks a second boost right away
		const radius = state.player.radius;
		stepGame(state, { ...NO_INPUT, boost: true }, createRandom(1), STEP);
		expect(state.player.radius).toBe(radius);

		const small = quietGame();
		small.player.radius = BOOST_FLOOR;
		stepGame(small, { ...NO_INPUT, boost: true }, createRandom(1), STEP);
		expect(small.player.radius).toBe(BOOST_FLOOR);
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
		const small = rival(
			state,
			state.player.radius / EAT_RATIO - 2,
			state.player.x + 2,
			state.player.y
		);
		const before = state.player.radius;
		const events = stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(state.ais.some((ai) => ai.id === small.id)).toBe(false);
		expect(ofType(events, 'swallow').some((event) => event.byPlayer)).toBe(true);
		expect(state.player.radius).toBeGreaterThan(before);
		expect(state.kills).toBe(1);

		const even = quietGame();
		const match = rival(even, even.player.radius / EAT_RATIO + 1, even.player.x + 2, even.player.y);
		stepGame(even, NO_INPUT, createRandom(1), STEP);
		expect(even.ais.some((ai) => ai.id === match.id)).toBe(true);
	});

	it('compares sizes the same way everywhere', () => {
		expect(canEat({ radius: 20 }, { radius: 15 })).toBe(true);
		expect(canEat({ radius: 20 }, { radius: 18 })).toBe(false);
		expect(grow(10, 100)).toBeCloseTo(Math.sqrt(200), 5);
		expect(grow(10, 1e9)).toBe(150);
	});

	it('lets a rival swallow the player and end the run', () => {
		const state = quietGame();
		rival(state, state.player.radius * 2, state.player.x, state.player.y);
		const events = stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(ofType(events, 'player-died')).toHaveLength(1);
		expect(state.status).toBe('over');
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
});
