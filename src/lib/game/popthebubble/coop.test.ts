/*
 * The shared world's rules: squad mates' bubbles inside the keeper's world, credit going to the
 * right player, and a new keeper carrying on from the last snapshot it mirrored.
 */
import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import { EAT_GAIN, GPU_AREA, GPU_SCORE, RAM_AREA, RAM_SCORE, START_RADIUS } from './config';
import { applySnap, encodeSnap, parseSnap } from './online';
import {
	MATE_GRACE_MS,
	NO_INPUT,
	createGame,
	creditPellet,
	creditSwallow,
	grow,
	loseCell,
	removeMate,
	respawnPlayer,
	setMate,
	splitPlayer,
	stepMirror,
	stepWorld,
	takeOverWorld,
	type AiBubble,
	type BubbleEvent,
	type BubbleInput,
	type BubbleState
} from './step';

const STEP = 1000 / 60;

function run(
	state: BubbleState,
	ms: number,
	input: BubbleInput = NO_INPUT,
	random = createRandom(1)
): BubbleEvent[] {
	const events: BubbleEvent[] = [];
	for (let t = 0; t < ms; t += STEP) events.push(...stepWorld(state, input, random, STEP));
	return events;
}

/** No rivals, no chips, no spawns: the test places everything */
function emptyWorld(): BubbleState {
	const state = createGame(createRandom(7));
	state.ais = [];
	state.pellets = [];
	state.spawnTimerMs = Number.POSITIVE_INFINITY;
	// Keep the refill from dropping chips on the test's bubbles
	state.player.x = 300;
	state.player.y = 300;
	return state;
}

function rival(state: BubbleState, radius: number, x: number, y: number): AiBubble {
	const ai: AiBubble = {
		id: state.nextId++,
		x,
		y,
		radius,
		wanderAngle: 0,
		wanderMs: 1e9,
		personality: 'reckless',
		intentAngle: 0,
		thinkMs: 0
	};
	state.ais.push(ai);
	return ai;
}

const ofType = <T extends BubbleEvent['type']>(events: BubbleEvent[], type: T) =>
	events.filter((event): event is Extract<BubbleEvent, { type: T }> => event.type === type);

describe('mates in the keeper’s world', () => {
	it('adds, moves and removes a mate from their own frames', () => {
		const state = emptyWorld();
		setMate(state, 'b', 'Bea', [[1000, 1000, 30]], 0, 0);
		expect(state.mates).toHaveLength(1);
		expect(state.mates[0].cells[0]).toMatchObject({ x: 1000, y: 1000, radius: 30 });
		// The ids never collide with the keeper's own entities
		expect(state.mates[0].cells[0].id).toBeLessThan(0);
		setMate(state, 'b', 'Bea', [[1010, 1000, 30]], 1, 0);
		expect(state.mates[0].cells[0].x).toBe(1010);
		// ...but it is drawn where it was, and glides over
		expect(state.mates[0].cells[0].ox).toBeCloseTo(-10, 5);
		removeMate(state, 'b');
		expect(state.mates).toHaveLength(0);
	});

	it('glides a mate on along their steering between frames', () => {
		const state = emptyWorld();
		setMate(state, 'b', 'Bea', [[1000, 1000, 30]], 1, 0);
		run(state, 200);
		expect(state.mates[0].cells[0].x).toBeGreaterThan(1000);
	});

	it('credits the chips a mate eats to that mate, not to the keeper', () => {
		const state = emptyWorld();
		setMate(state, 'b', 'Bea', [[1000, 1000, 30]], 0, 0);
		state.pellets.push({ id: 900, kind: 'gpu', x: 1000, y: 1000, vx: 0, vy: 0, area: GPU_AREA });
		const events = run(state, STEP);
		const eats = ofType(events, 'mate-eat');
		expect(eats).toEqual([
			expect.objectContaining({ owner: 'b', cell: 0, kind: 'gpu', area: GPU_AREA })
		]);
		expect(ofType(events, 'eat')).toHaveLength(0);
		expect(state.score).toBe(0);
		expect(state.pellets.some((pellet) => pellet.id === 900)).toBe(false);
		expect(state.mates[0].cells[0].radius).toBeCloseTo(grow(30, GPU_AREA), 5);
	});

	it('credits a rival a mate swallows to that mate', () => {
		const state = emptyWorld();
		setMate(state, 'b', 'Bea', [[1000, 1000, 50]], 0, 0);
		const prey = rival(state, 15, 1000, 1000);
		const events = run(state, STEP);
		expect(ofType(events, 'mate-swallow')).toEqual([
			expect.objectContaining({ owner: 'b', cell: 0, radius: prey.radius })
		]);
		expect(state.kills).toBe(0);
		expect(state.ais).toHaveLength(0);
	});

	it('credits the split half by its index', () => {
		const state = emptyWorld();
		setMate(
			state,
			'b',
			'Bea',
			[
				[600, 600, 30],
				[1400, 1400, 30]
			],
			0,
			0
		);
		state.pellets.push({ id: 901, kind: 'ram', x: 1400, y: 1400, vx: 0, vy: 0, area: RAM_AREA });
		expect(ofType(run(state, STEP), 'mate-eat')[0].cell).toBe(1);
	});

	it('lets a rival swallow a mate, tells it, and keeps the mate out of reach meanwhile', () => {
		const state = emptyWorld();
		setMate(state, 'b', 'Bea', [[1000, 1000, 20]], 0, 0);
		const hunter = rival(state, 60, 1000, 1000);
		const events = run(state, STEP);
		expect(ofType(events, 'mate-lost')).toEqual([expect.objectContaining({ owner: 'b', cell: 0 })]);
		expect(hunter.radius).toBeCloseTo(grow(60, 20 * 20 * EAT_GAIN), 5);
		// The mate's device has not heard yet: its next frame does not bring the bubble back
		setMate(state, 'b', 'Bea', [[1000, 1000, 20]], 0, 0);
		expect(state.mates[0].cells).toHaveLength(0);
		expect(ofType(run(state, STEP * 3), 'mate-lost')).toHaveLength(0);
		// Once it has (an empty frame), its fresh bubble counts again
		setMate(state, 'b', 'Bea', [], 0, 0);
		setMate(state, 'b', 'Bea', [[1700, 1700, START_RADIUS]], 0, 0);
		expect(state.mates[0].cells).toHaveLength(1);
	});

	it('only takes the split half when a rival catches that one', () => {
		const state = emptyWorld();
		setMate(
			state,
			'b',
			'Bea',
			[
				[500, 500, 40],
				[1400, 1400, 15]
			],
			0,
			0
		);
		rival(state, 40, 1400, 1400);
		const lost = ofType(run(state, STEP), 'mate-lost');
		expect(lost).toEqual([expect.objectContaining({ owner: 'b', cell: 1 })]);
		expect(state.mates[0].cells).toHaveLength(1);
		// A late frame with the half in it does not bring the half back
		setMate(
			state,
			'b',
			'Bea',
			[
				[500, 500, 40],
				[1400, 1400, 15]
			],
			0,
			0
		);
		expect(state.mates[0].cells).toHaveLength(1);
		run(state, MATE_GRACE_MS + STEP);
		expect(state.mates[0].graceMs).toBe(0);
	});

	it('lets the keeper swallow a smaller mate, who is out and credited nothing', () => {
		const state = emptyWorld();
		state.player.x = 1000;
		state.player.y = 1000;
		state.player.radius = 80;
		setMate(state, 'b', 'Bea', [[1000, 1000, 20]], 0, 0);
		const events = run(state, STEP);
		expect(ofType(events, 'mate-lost')).toEqual([
			expect.objectContaining({ owner: 'b', cell: 0, radius: 20 })
		]);
		expect(ofType(events, 'swallow')).toEqual([
			expect.objectContaining({ byPlayer: true, radius: 20 })
		]);
		expect(state.kills).toBe(1);
		expect(state.player.radius).toBeCloseTo(grow(80, 20 * 20 * EAT_GAIN));
		expect(state.mates[0].cells).toHaveLength(0);
		expect(state.mates[0].graceMs).toBeGreaterThan(0);
	});

	it('lets a bigger mate swallow the keeper, and the kill goes to the mate', () => {
		const state = emptyWorld();
		state.player.x = 1000;
		state.player.y = 1000;
		state.player.radius = 20;
		setMate(state, 'b', 'Bea', [[1000, 1000, 80]], 0, 0);
		const events = run(state, STEP);
		expect(ofType(events, 'player-died')).toHaveLength(1);
		expect(ofType(events, 'mate-swallow')).toEqual([
			expect.objectContaining({ owner: 'b', cell: 0, radius: 20 })
		]);
		expect(state.status).toBe('over');
	});

	it('lets mates swallow each other', () => {
		const state = emptyWorld();
		state.player.x = 300;
		state.player.y = 300;
		setMate(state, 'b', 'Bea', [[1000, 1000, 80]], 0, 0);
		setMate(state, 'c', 'Cy', [[1000, 1000, 20]], 0, 0);
		const events = run(state, STEP);
		expect(ofType(events, 'mate-swallow')).toEqual([
			expect.objectContaining({ owner: 'b', radius: 20 })
		]);
		expect(ofType(events, 'mate-lost')).toEqual([expect.objectContaining({ owner: 'c', cell: 0 })]);
		expect(state.mates.find((mate) => mate.owner === 'c')?.cells).toHaveLength(0);
		expect(state.status).toBe('playing');
	});

	it('takes only the split half when a mate swallows it', () => {
		const state = emptyWorld();
		state.player.x = 300;
		state.player.y = 300;
		state.player.radius = 60;
		state.shard = { id: -1, x: 1000, y: 1000, radius: 20, mergeMs: 5000 };
		setMate(state, 'b', 'Bea', [[1000, 1000, 80]], 0, 0);
		const events = run(state, STEP);
		expect(state.shard).toBeNull();
		expect(state.status).toBe('playing');
		expect(ofType(events, 'mate-swallow')).toEqual([expect.objectContaining({ owner: 'b' })]);
	});

	it('leaves bubbles of about the same size alone', () => {
		const state = emptyWorld();
		state.player.x = 1000;
		state.player.y = 1000;
		state.player.radius = 50;
		setMate(state, 'b', 'Bea', [[1000, 1000, 48]], 0, 0);
		const events = run(state, 500);
		expect(ofType(events, 'mate-lost')).toHaveLength(0);
		expect(ofType(events, 'player-died')).toHaveLength(0);
	});

	it('makes rivals flee a bigger mate and chase a smaller one', () => {
		const state = emptyWorld();
		state.player.x = 300;
		const ai = rival(state, 30, 1000, 1000);
		setMate(state, 'b', 'Bea', [[1200, 1000, 80]], 0, 0);
		run(state, STEP);
		expect(Math.cos(ai.intentAngle)).toBeLessThan(-0.9);

		const other = emptyWorld();
		const hunter = rival(other, 60, 1000, 1000);
		setMate(other, 'b', 'Bea', [[1300, 1000, 20]], 0, 0);
		run(other, STEP);
		expect(Math.cos(hunter.intentAngle)).toBeGreaterThan(0.9);
	});

	it('runs on for the mates after the keeper is out', () => {
		const state = emptyWorld();
		state.player.x = 1000;
		state.player.y = 1000;
		const hunter = rival(state, 80, 1000, 1000);
		setMate(state, 'b', 'Bea', [[300, 1800, 20]], 1, 0);
		const events = run(state, STEP);
		expect(ofType(events, 'player-died')).toHaveLength(1);
		expect(state.status).toBe('over');
		const time = state.timeMs;
		const x = state.mates[0].cells[0].x;
		run(state, 300);
		expect(state.timeMs).toBeGreaterThan(time);
		expect(state.mates[0].cells[0].x).toBeGreaterThan(x);
		// A dead keeper is no longer food
		expect(hunter.radius).toBeLessThan(100);
	});
});

describe('credit on the mate’s own device', () => {
	it('grows the right bubble and scores a chip', () => {
		const state = emptyWorld();
		state.player.radius = 40;
		splitPlayer(state);
		const half = state.shard!.radius;
		const events = creditPellet(state, 1, 'ram', RAM_AREA, 10, 10);
		expect(state.shard!.radius).toBeCloseTo(grow(half, RAM_AREA), 5);
		expect(state.score).toBe(RAM_SCORE);
		expect(events).toEqual([expect.objectContaining({ type: 'eat', score: RAM_SCORE })]);
		creditPellet(state, 0, 'gpu', GPU_AREA, 10, 10);
		expect(state.score).toBe(RAM_SCORE + GPU_SCORE);
	});

	it('scores a swallow with the streak and counts the kill', () => {
		const state = emptyWorld();
		creditSwallow(state, 0, 15, 10, 10);
		const second = creditSwallow(state, 0, 15, 10, 10);
		expect(state.kills).toBe(2);
		expect(state.combo).toBe(2);
		expect(second[0]).toMatchObject({ type: 'swallow', byPlayer: true, combo: 2, score: 30 });
		expect(state.player.radius).toBeGreaterThan(START_RADIUS);
	});

	it('loses only the half, or ends the run for the main bubble', () => {
		const state = emptyWorld();
		state.player.radius = 40;
		splitPlayer(state);
		loseCell(state, 1, 0, 0);
		expect(state.shard).toBeNull();
		expect(state.status).toBe('playing');
		expect(ofType(loseCell(state, 0, 5, 6), 'player-died')).toHaveLength(1);
		expect(state.status).toBe('over');
		// Old news for a player who is already out changes nothing
		expect(creditPellet(state, 0, 'gpu', GPU_AREA, 0, 0)).toEqual([]);
	});

	it('brings a player back fresh into the running world, away from rivals', () => {
		const state = emptyWorld();
		state.status = 'over';
		state.score = 50;
		rival(state, 60, 1100, 1100);
		const ais = state.ais.length;
		respawnPlayer(state, createRandom(3));
		expect(state.status).toBe('playing');
		expect(state.score).toBe(0);
		expect(state.player.radius).toBe(START_RADIUS);
		expect(state.ais).toHaveLength(ais);
		expect(Math.hypot(state.player.x - 1100, state.player.y - 1100)).toBeGreaterThan(200);
	});
});

describe('mirroring and handing over', () => {
	it('moves only the own bubble on a mirror and scores nothing', () => {
		const keeper = createGame(createRandom(11));
		const mirror = createGame(createRandom(11));
		applySnap(mirror, parseSnap(JSON.parse(JSON.stringify(encodeSnap(keeper))))!);
		const x = mirror.player.x;
		const pellets = mirror.pellets.length;
		const ais = mirror.ais.length;
		for (let i = 0; i < 60; i++) stepMirror(mirror, { dirX: 1, dirY: 0 }, STEP);
		expect(mirror.player.x).toBeGreaterThan(x);
		expect(mirror.score).toBe(0);
		expect(mirror.ais).toHaveLength(ais);
		// Chips the bubble covered are hidden, not eaten
		expect(mirror.pellets.length).toBeLessThanOrEqual(pellets);
		expect(mirror.player.radius).toBe(START_RADIUS);
	});

	it('glides mirrored rivals on along their heading', () => {
		const keeper = createGame(createRandom(12));
		const mirror = createGame(createRandom(12));
		applySnap(mirror, parseSnap(JSON.parse(JSON.stringify(encodeSnap(keeper))))!);
		const before = mirror.ais.map((ai) => [ai.x, ai.y]);
		for (let i = 0; i < 30; i++) stepMirror(mirror, NO_INPUT, STEP);
		expect(mirror.ais.some((ai, index) => ai.x !== before[index][0])).toBe(true);
	});

	it('carries the world on from the last snapshot when the keeper leaves', () => {
		const keeper = createGame(createRandom(21));
		const random = createRandom(22);
		for (let i = 0; i < 300; i++) stepWorld(keeper, NO_INPUT, random, STEP);
		const snap = parseSnap(JSON.parse(JSON.stringify(encodeSnap(keeper))))!;

		// A mate who joined from the seed and mirrored the snapshot
		const heir = createGame(createRandom(21));
		respawnPlayer(heir, createRandom(5));
		heir.score = 17;
		applySnap(heir, snap);
		setMate(heir, 'a', 'Al', [[100, 100, 20]], 0, 0);
		removeMate(heir, 'a');
		takeOverWorld(heir, createRandom(9));

		const ids = new Set([...heir.ais.map((ai) => ai.id), ...heir.pellets.map((p) => p.id)]);
		expect(heir.ais.map((ai) => ai.id)).toEqual(keeper.ais.map((ai) => ai.id));
		expect(heir.nextId).toBeGreaterThanOrEqual(keeper.nextId);
		expect(heir.score).toBe(17);

		// The rules run on: rivals move, the board refills with fresh ids, new rivals spawn
		const heirRandom = createRandom(23);
		heir.pellets = heir.pellets.slice(10);
		const events: BubbleEvent[] = [];
		for (let i = 0; i < 600; i++) events.push(...stepWorld(heir, NO_INPUT, heirRandom, STEP));
		expect(heir.timeMs).toBeGreaterThan(snap.t);
		const fresh = heir.pellets.filter((pellet) => !ids.has(pellet.id));
		expect(fresh.length).toBeGreaterThan(0);
		expect(fresh.every((pellet) => pellet.id >= keeper.nextId)).toBe(true);
		const all = [...heir.ais.map((ai) => ai.id), ...heir.pellets.map((p) => p.id)];
		expect(new Set(all).size).toBe(all.length);
		expect(ofType(events, 'spawn').length).toBeGreaterThan(0);
	});
});
