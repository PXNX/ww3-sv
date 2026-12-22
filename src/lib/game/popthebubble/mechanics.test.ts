import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import {
	DASH_COOLDOWN_MS,
	DASH_MS,
	DASH_SPEED,
	FIREWALL_CHIPS,
	FIREWALL_COST,
	FIREWALL_COUNT,
	FIREWALL_RADIUS,
	GOLDEN_LIFE_MS,
	GOLDEN_SCORE,
	MAGNET_POWER_REACH,
	MIN_RADIUS,
	POWER_MS,
	SPAWN_SHIELD_MS,
	START_RADIUS
} from './config';
import { applySnap, encodeMe, encodeSnap, parseAct, parseMe, parseSnap } from './online';
import {
	NO_INPUT,
	createGame,
	dashPlayer,
	respawnPlayer,
	spawnGolden,
	speedFor,
	stepGame,
	type AiBubble,
	type BubbleEvent,
	type BubbleInput,
	type BubbleState
} from './step';

const STEP = 1000 / 60;
const RIGHT: BubbleInput = { dirX: 1, dirY: 0 };
const NEVER = Number.POSITIVE_INFINITY;

/** An empty board: the test puts down what it needs */
function emptyBoard(): BubbleState {
	const state = createGame(createRandom(7));
	Object.assign(state, {
		ais: [],
		pellets: [],
		powers: [],
		firewalls: [],
		spawnTimerMs: NEVER,
		powerTimerMs: NEVER,
		goldenTimerMs: NEVER
	});
	return state;
}

function run(state: BubbleState, ms: number, input: BubbleInput = NO_INPUT): BubbleEvent[] {
	const random = createRandom(1);
	const events: BubbleEvent[] = [];
	for (let t = 0; t < ms; t += STEP) events.push(...stepGame(state, input, random, STEP));
	return events;
}

function hunter(state: BubbleState, radius: number): AiBubble {
	const ai: AiBubble = {
		id: state.nextId++,
		x: state.player.x,
		y: state.player.y,
		radius,
		wanderAngle: 0,
		wanderMs: NEVER,
		personality: 'sleepy',
		intentAngle: 0,
		thinkMs: NEVER
	};
	state.ais.push(ai);
	return ai;
}

describe('the dash', () => {
	it('is a short burst that costs a little size and has to recharge', () => {
		const state = emptyBoard();
		state.player.radius = 40;
		const from = state.player.x;
		expect(dashPlayer(state)).toBe(true);
		expect(state.player.radius).toBeLessThan(40);
		expect(dashPlayer(state)).toBe(false);
		run(state, DASH_MS, RIGHT);
		const walked = speedFor(40) * (DASH_MS / 1000);
		expect(state.player.x - from).toBeGreaterThan(walked * DASH_SPEED * 0.8);
		run(state, DASH_COOLDOWN_MS);
		expect(dashPlayer(state)).toBe(true);
	});

	it('never burns a bubble below the smallest size', () => {
		const state = emptyBoard();
		state.player.radius = MIN_RADIUS;
		dashPlayer(state);
		expect(state.player.radius).toBe(MIN_RADIUS);
	});
});

describe('power-ups', () => {
	it('start running when touched and run out again', () => {
		const state = emptyBoard();
		state.powers = [{ id: 9001, kind: 'magnet', x: state.player.x, y: state.player.y }];
		const events = run(state, 50);
		expect(events).toContainEqual(expect.objectContaining({ type: 'power', kind: 'magnet' }));
		expect(state.powers).toEqual([]);
		expect(state.boosts.magnet).toBeGreaterThan(0);
		run(state, POWER_MS.magnet);
		expect(state.boosts.magnet).toBe(0);
	});

	it('lets the magnet pull chips from far away', () => {
		const moved = (magnet: number) => {
			const state = emptyBoard();
			state.boosts.magnet = magnet;
			const chip = {
				id: 9002,
				kind: 'ram' as const,
				x: state.player.x + START_RADIUS + MAGNET_POWER_REACH * 0.8,
				y: state.player.y,
				vx: 0,
				vy: 0,
				area: 7
			};
			state.pellets = [chip];
			const from = chip.x;
			run(state, 100);
			return from - chip.x;
		};
		expect(moved(0)).toBe(0);
		expect(moved(1000)).toBeGreaterThan(0);
	});

	it('keeps a shielded bubble from being swallowed, but only while it lasts', () => {
		const state = emptyBoard();
		hunter(state, START_RADIUS * 4);
		state.boosts.shield = 500;
		run(state, 400);
		expect(state.status).toBe('playing');
		run(state, 300);
		expect(state.status).toBe('over');
	});

	it('shields a fresh bubble in a running world', () => {
		const state = emptyBoard();
		respawnPlayer(state, createRandom(2));
		expect(state.boosts.shield).toBe(SPAWN_SHIELD_MS);
	});
});

describe('firewalls', () => {
	const onFirewall = (radius: number) => {
		const state = emptyBoard();
		state.player.radius = radius;
		state.firewalls = [{ id: 9003, x: state.player.x, y: state.player.y }];
		return state;
	};

	it('burst whoever is bigger and scatter part of them as chips', () => {
		const radius = FIREWALL_RADIUS * 2;
		const state = onFirewall(radius);
		const events = run(state, STEP);
		expect(events).toContainEqual(expect.objectContaining({ type: 'burst', byPlayer: true }));
		expect(state.player.radius).toBeCloseTo(radius * Math.sqrt(1 - FIREWALL_COST), 5);
		expect(state.pellets.filter((chip) => chip.vx !== 0 || chip.vy !== 0)).toHaveLength(
			FIREWALL_CHIPS
		);
	});

	it('leave small bubbles alone', () => {
		const state = onFirewall(START_RADIUS);
		run(state, STEP);
		expect(state.player.radius).toBe(START_RADIUS);
		expect(state.firewalls.some((wall) => wall.id === 9003)).toBe(true);
	});

	it('break on a shield without costing anything', () => {
		const radius = FIREWALL_RADIUS * 2;
		const state = onFirewall(radius);
		state.boosts.shield = 1000;
		run(state, STEP);
		expect(state.player.radius).toBe(radius);
		expect(state.firewalls.some((wall) => wall.id === 9003)).toBe(false);
	});

	it('burst rivals too, and new ones grow back', () => {
		const state = emptyBoard();
		state.player.x = 500;
		const ai = hunter(state, FIREWALL_RADIUS * 2);
		ai.x = 2500;
		state.firewalls = [{ id: 9004, x: 2500, y: ai.y }];
		run(state, STEP);
		expect(ai.radius).toBeLessThan(FIREWALL_RADIUS * 2);
		run(state, STEP * FIREWALL_COUNT * 2);
		expect(state.firewalls).toHaveLength(FIREWALL_COUNT);
	});
});

describe('the golden model', () => {
	it('runs from the player and leaves after a while', () => {
		const state = emptyBoard();
		spawnGolden(state, createRandom(4));
		const [golden] = state.ais;
		golden.x = state.player.x + 120;
		golden.y = state.player.y;
		run(state, 500);
		expect(golden.x).toBeGreaterThan(state.player.x + 120);
		run(state, GOLDEN_LIFE_MS);
		expect(state.ais).toEqual([]);
	});

	it('pays a jackpot to whoever swallows it', () => {
		const state = emptyBoard();
		state.player.radius = 60;
		spawnGolden(state, createRandom(4));
		Object.assign(state.ais[0], { x: state.player.x, y: state.player.y });
		const events = run(state, STEP);
		expect(events).toContainEqual(expect.objectContaining({ type: 'swallow', golden: true }));
		expect(state.score).toBeGreaterThanOrEqual(GOLDEN_SCORE);
	});
});

describe('on the wire', () => {
	const wire = <T>(value: T): unknown => JSON.parse(JSON.stringify(value));

	it('carries power-ups, firewalls and the golden model to the mates', () => {
		const state = createGame(createRandom(1));
		spawnGolden(state, createRandom(4));
		const mirror = createGame(createRandom(99));
		applySnap(mirror, parseSnap(wire(encodeSnap(state)))!);
		expect(mirror.powers.map(({ id, kind }) => [id, kind])).toEqual(
			state.powers.map(({ id, kind }) => [id, kind])
		);
		expect(mirror.firewalls.map((wall) => wall.id)).toEqual(state.firewalls.map((wall) => wall.id));
		expect(mirror.ais.filter((ai) => ai.golden)).toHaveLength(1);
	});

	it('still reads a mate on an older version', () => {
		const { g: _g, u: _u, w: _w, ...old } = encodeSnap(createGame(createRandom(1)));
		expect(parseSnap(wire(old))).not.toBeNull();
		expect(parseMe({ c: [100, 100, 20], d: [0, 0] })).not.toBeNull();
	});

	it('says which power-ups run, and refuses nonsense', () => {
		const state = emptyBoard();
		expect(encodeMe(state, 0, 0).b).toBeUndefined();
		state.boosts.shield = 100;
		expect(parseMe(wire(encodeMe(state, 0, 0)))!.b).toBeGreaterThan(0);
		expect(parseMe({ c: [], d: [0, 0], b: 99 })).toBeNull();
		expect(parseAct({ t: 'power', k: 'cheat', x: 1, y: 1 })).toBeNull();
		expect(parseAct({ t: 'burst', c: 4, x: 1, y: 1 })).toBeNull();
		expect(parseAct({ t: 'burst', c: -1, x: 1, y: 1 })).not.toBeNull();
	});
});
