import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import { AI_MAX, GPU_AREA, GPU_COUNT, MAX_RADIUS, RAM_AREA, RAM_COUNT, WORLD_SIZE } from './config';
import {
	BUBBLE_CODEC,
	SNAP_MAX_AIS,
	applySnap,
	encodeMe,
	encodeSnap,
	parseAct,
	parseInfo,
	parseMe,
	parseSnap
} from './online';
import { createGame, splitPlayer, stepGame, NO_INPUT, type BubbleState } from './step';

/** What the relay does to a payload */
const wire = <T>(value: T): unknown => JSON.parse(JSON.stringify(value));

function playedGame(seed = 5): BubbleState {
	const state = createGame(createRandom(seed));
	const random = createRandom(seed + 1);
	for (let i = 0; i < 600; i++) stepGame(state, NO_INPUT, random, 1000 / 60);
	return state;
}

describe('the match info', () => {
	it('takes a whole 32-bit seed and nothing else', () => {
		expect(parseInfo({ seed: 42 })).toEqual({ seed: 42 });
		expect(parseInfo({ seed: 0xffffffff })).toEqual({ seed: 0xffffffff });
		expect(parseInfo({ seed: -1 })).toBeNull();
		expect(parseInfo({ seed: 1.5 })).toBeNull();
		expect(parseInfo({ seed: '7' })).toBeNull();
		expect(parseInfo(null)).toBeNull();
	});
});

describe("a player's own bubble", () => {
	it('round-trips both halves and the steering', () => {
		const state = createGame(createRandom(1));
		state.player.radius = 40;
		splitPlayer(state);
		const me = parseMe(wire(encodeMe(state, 3, 4)));
		expect(me).not.toBeNull();
		expect(me!.c).toHaveLength(6);
		// The steering is capped at length 1
		expect(Math.hypot(me!.d[0], me!.d[1])).toBeCloseTo(1, 2);
	});

	it('sends no cells while the player is out', () => {
		const state = createGame(createRandom(1));
		state.status = 'over';
		expect(parseMe(wire(encodeMe(state, 0, 0)))!.c).toEqual([]);
	});

	it('refuses broken or impossible bubbles', () => {
		expect(parseMe({ c: [10, 10], d: [0, 0] })).toBeNull();
		expect(parseMe({ c: [10, 10, 10, 20, 20, 20, 30, 30, 30], d: [0, 0] })).toBeNull();
		expect(parseMe({ c: [10, 10, MAX_RADIUS + 1], d: [0, 0] })).toBeNull();
		expect(parseMe({ c: [WORLD_SIZE * 2, 10, 20], d: [0, 0] })).toBeNull();
		expect(parseMe({ c: [10, 10, 20], d: [2, 0] })).toBeNull();
		expect(parseMe({ c: [10, Number.NaN, 20], d: [0, 0] })).toBeNull();
		expect(parseMe({ c: [10, 10, 20], d: [0] })).toBeNull();
	});
});

describe('the world snapshot', () => {
	it('round-trips through the relay and rebuilds the same rivals and chips', () => {
		const state = playedGame();
		const snap = parseSnap(wire(encodeSnap(state)));
		expect(snap).not.toBeNull();
		const mirror = createGame(createRandom(99));
		applySnap(mirror, snap!);
		expect(mirror.ais.map((ai) => ai.id)).toEqual(state.ais.map((ai) => ai.id));
		expect(mirror.ais.map((ai) => ai.personality)).toEqual(state.ais.map((ai) => ai.personality));
		expect(mirror.pellets.map((p) => p.id).sort()).toEqual(state.pellets.map((p) => p.id).sort());
		expect(mirror.nextId).toBe(state.nextId);
		for (const ai of mirror.ais) {
			const real = state.ais.find((other) => other.id === ai.id)!;
			expect(Math.abs(ai.x - real.x)).toBeLessThanOrEqual(0.5);
			expect(Math.abs(ai.radius - real.radius)).toBeLessThanOrEqual(0.05);
		}
		const ram = mirror.pellets.filter((p) => p.kind === 'ram');
		expect(ram.every((p) => p.area === RAM_AREA)).toBe(true);
	});

	it('keeps the area of a thrown chip and the flight of a flying one', () => {
		const state = createGame(createRandom(2));
		state.pellets = [
			{ id: 5, kind: 'gpu', x: 100, y: 100, vx: 0, vy: 0, area: 61.3 },
			{ id: 6, kind: 'gpu', x: 200, y: 200, vx: 120, vy: -40, area: 50 },
			{ id: 7, kind: 'gpu', x: 300, y: 300, vx: 0, vy: 0, area: GPU_AREA }
		];
		const mirror = createGame(createRandom(3));
		applySnap(mirror, parseSnap(wire(encodeSnap(state)))!);
		const byId = new Map(mirror.pellets.map((p) => [p.id, p]));
		expect(byId.get(5)!.area).toBeCloseTo(61.3, 1);
		expect(byId.get(6)).toMatchObject({ vx: 120, vy: -40, area: 50 });
		expect(byId.get(7)!.area).toBe(GPU_AREA);
	});

	it('stays well under the relay frame limit on a full board', () => {
		const state = playedGame();
		// Fill the board to the brim and add the most rivals there can be
		while (state.ais.length < AI_MAX) state.ais.push({ ...state.ais[0], id: state.nextId++ });
		expect(state.pellets.length).toBeGreaterThanOrEqual(RAM_COUNT + GPU_COUNT - 2);
		const bytes = JSON.stringify(encodeSnap(state)).length;
		expect(bytes).toBeLessThan(6000);
	});

	it('glides a known rival from where it was drawn instead of jumping', () => {
		const state = playedGame();
		const mirror = createGame(createRandom(1));
		applySnap(mirror, parseSnap(wire(encodeSnap(state)))!);
		const ai = mirror.ais[0];
		const drawn = ai.x + (ai.ox ?? 0);
		const moved = encodeSnap(state);
		moved.a[1] += 30;
		applySnap(mirror, parseSnap(wire(moved))!);
		expect(ai.x).toBe(moved.a[1]);
		expect(ai.x + (ai.ox ?? 0)).toBeCloseTo(drawn, 5);
	});

	it('reports the rivals that vanished and leaves out the chips the player covers', () => {
		const state = playedGame();
		const mirror = createGame(createRandom(1));
		applySnap(mirror, parseSnap(wire(encodeSnap(state)))!);
		const eaten = state.ais.pop()!;
		const covered = state.pellets[0].id;
		const gone = applySnap(mirror, parseSnap(wire(encodeSnap(state)))!, (id) => id === covered);
		expect(gone.map((ai) => ai.id)).toEqual([eaten.id]);
		expect(mirror.pellets.some((p) => p.id === covered)).toBe(false);
	});

	it('leaves the mirror player and score alone', () => {
		const state = playedGame();
		const mirror = createGame(createRandom(1));
		mirror.score = 33;
		mirror.player.x = 123;
		applySnap(mirror, parseSnap(wire(encodeSnap(state)))!);
		expect(mirror.score).toBe(33);
		expect(mirror.player.x).toBe(123);
	});

	it('refuses oversized, broken or impossible worlds', () => {
		const good = encodeSnap(playedGame());
		expect(parseSnap(wire(good))).not.toBeNull();
		expect(parseSnap({ ...good, a: good.a.slice(1) })).toBeNull();
		expect(parseSnap({ ...good, a: new Array(6 * (SNAP_MAX_AIS + 1)).fill(1) })).toBeNull();
		expect(parseSnap({ ...good, a: [1, 10, 10, 200, 9, 0] })).toBeNull();
		expect(parseSnap({ ...good, a: [1, 10, 10, (MAX_RADIUS + 5) * 10, 0, 0] })).toBeNull();
		expect(parseSnap({ ...good, p: [1, 10, 10, 1.5] })).toBeNull();
		expect(parseSnap({ ...good, p: [1, 10, Number.POSITIVE_INFINITY, 0] })).toBeNull();
		expect(parseSnap({ ...good, f: [1, 10, 10, 5000, 0, 20] })).toBeNull();
		expect(parseSnap({ ...good, n: 0 })).toBeNull();
		expect(parseSnap({ ...good, p: 'lots' })).toBeNull();
	});
});

describe('actions', () => {
	it('accepts what the keeper and a thrower send', () => {
		expect(parseAct(wire({ t: 'eat', c: 0, k: 'ram', a: RAM_AREA, x: 5, y: 6 }))).not.toBeNull();
		expect(parseAct({ t: 'kill', c: 1, r: 20, x: 5, y: 6 })).not.toBeNull();
		expect(parseAct({ t: 'lost', c: 0, x: 5, y: 6 })).not.toBeNull();
		expect(parseAct({ t: 'feed', x: 5, y: 6, vx: 200, vy: 0, a: 40 })).not.toBeNull();
	});

	it('refuses unknown or out-of-range actions', () => {
		expect(parseAct({ t: 'eat', c: 2, k: 'ram', a: 7, x: 5, y: 6 })).toBeNull();
		expect(parseAct({ t: 'eat', c: 0, k: 'cpu', a: 7, x: 5, y: 6 })).toBeNull();
		expect(parseAct({ t: 'eat', c: 0, k: 'gpu', a: MAX_RADIUS ** 2 + 1, x: 5, y: 6 })).toBeNull();
		expect(parseAct({ t: 'kill', c: 0, r: -1, x: 5, y: 6 })).toBeNull();
		expect(parseAct({ t: 'feed', x: 5, y: 6, vx: 1e6, vy: 0, a: 40 })).toBeNull();
		expect(parseAct({ t: 'grow' })).toBeNull();
		expect(parseAct('eat')).toBeNull();
	});

	it('is all wired into the codec', () => {
		expect(BUBBLE_CODEC.game).toBe('popthebubble');
		expect(BUBBLE_CODEC.parseAct({ t: 'lost', c: 1, x: 1, y: 1 })).toEqual({
			t: 'lost',
			c: 1,
			x: 1,
			y: 1
		});
	});
});
