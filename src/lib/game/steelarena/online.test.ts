import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import { MAX_MINES } from './config';
import { ArenaMirror, encodeMe, encodeShot, encodeWorld, steelCodec } from './online';
import {
	addAllyMine,
	addAllyShots,
	createGame,
	reportAlly,
	stepGame,
	NO_INPUT,
	type ArenaEvent,
	type ArenaState
} from './step';

const STEP = 1000 / 60;

/** Sends a value over the wire and back, as the relay would */
const wire = <T>(value: T): T => JSON.parse(JSON.stringify(value));

function busyArena(seed = 7): ArenaState {
	const random = createRandom(seed);
	const state = createGame(random, 'tdm');
	for (let t = 0; t < 4000; t += STEP) {
		stepGame(state, { moveX: 1, moveY: 0.2, aimX: 1, aimY: 0 }, random, STEP);
	}
	return state;
}

describe('steelarena squad codec', () => {
	it('reads a match and refuses a broken one', () => {
		expect(steelCodec.parseInfo({ mode: 'tdm', seed: 42 })).toEqual({ mode: 'tdm', seed: 42 });
		expect(steelCodec.parseInfo({ mode: 'nope', seed: 1 })).toBeNull();
		expect(steelCodec.parseInfo({ mode: 'ffa', seed: -1 })).toBeNull();
		expect(steelCodec.parseInfo({ mode: 'ffa', seed: 1.5 })).toBeNull();
	});

	it('reads a mate tank and refuses anything beyond the arena rules', () => {
		const state = createGame(createRandom(1), 'ffa');
		const me = wire(encodeMe(state, false, 12));
		expect(steelCodec.parseMe(me)).toMatchObject({ classId: 'scout', camo: false, ramDps: 12 });
		expect(steelCodec.parseMe({ ...me, c: 'ufo' })).toBeNull();
		expect(steelCodec.parseMe({ ...me, hp: me.mhp + 1 })).toBeNull();
		expect(steelCodec.parseMe({ ...me, x: Number.NaN })).toBeNull();
		expect(steelCodec.parseMe({ ...me, x: 1e9 })).toBeNull();
	});

	it('takes sane shells and refuses a flood or a monster shell', () => {
		const shot = encodeShot({
			id: 1,
			owner: 'player',
			team: 0,
			x: 400.4,
			y: 300.6,
			vx: 520.2,
			vy: -10,
			radius: 6,
			damage: 12.345,
			hp: 10,
			lifeMs: 1400,
			splash: 0,
			rocket: false
		});
		expect(shot).toMatchObject({ x: 400, y: 301, damage: 12.3 });
		expect(steelCodec.parseAct(wire({ t: 'fire', b: [shot] }))).toEqual({ t: 'fire', b: [shot] });
		expect(steelCodec.parseAct({ t: 'fire', b: Array(20).fill(shot) })).toBeNull();
		expect(steelCodec.parseAct({ t: 'fire', b: [{ ...shot, damage: 1e7 }] })).toBeNull();
		expect(steelCodec.parseAct({ t: 'hurt', d: -1 })).toBeNull();
		expect(steelCodec.parseAct({ t: 'xp', xp: 10, kills: 1 })).toEqual({
			t: 'xp',
			xp: 10,
			kills: 1
		});
	});

	it('packs a busy world into a small frame and reads it back', () => {
		const state = busyArena();
		const packed = wire(encodeWorld(state, 'keeper'));
		expect(JSON.stringify(packed).length).toBeLessThan(12 * 1024);
		const snap = steelCodec.parseSnap(packed);
		expect(snap).not.toBeNull();
		expect(snap!.enemies.map((enemy) => enemy.id)).toEqual(state.enemies.map((enemy) => enemy.id));
		expect(snap!.shapes).toHaveLength(state.shapes.length);
		// The keeper's own shells are marked as the keeper's
		expect(
			snap!.bullets.filter((bullet) => bullet.owner === 'player').every((b) => b.by === 'keeper')
		).toBe(true);
		expect(steelCodec.parseSnap({ ...packed, e: [[1, 99]] })).toBeNull();
	});
});

describe('a shared arena', () => {
	it('lets the AI hunt a squad mate and sends the hit to them', () => {
		const random = createRandom(3);
		const state = createGame(random, 'ffa');
		state.persist = true;
		state.player.hp = 0;
		const ally = reportAlly(state, 'mate', 'Mate', {
			x: state.player.x + 120,
			y: state.player.y,
			angle: 0,
			turret: 0,
			hp: 100,
			maxHp: 100,
			level: 1,
			classId: 'scout',
			camo: false,
			shield: false,
			ramDps: 10
		});
		const events: ArenaEvent[] = [];
		for (let t = 0; t < 12000; t += STEP) events.push(...stepGame(state, NO_INPUT, random, STEP));
		const hits = events.filter((event) => event.type === 'ally-hit');
		expect(hits.length).toBeGreaterThan(0);
		expect(hits.every((hit) => hit.type === 'ally-hit' && hit.id === ally.id)).toBe(true);
		// The world went on although this player had fallen
		expect(state.status).toBe('playing');
	});

	it("credits a mate's shell with the kill and keeps the XP off this player", () => {
		const random = createRandom(5);
		const state = createGame(random, 'ffa');
		state.persist = true;
		const enemy = state.enemies[0];
		enemy.hp = 1;
		enemy.spawnMs = 0;
		const before = state.score;
		addAllyShots(state, 'mate', [
			{
				x: enemy.x - 20,
				y: enemy.y,
				vx: 600,
				vy: 0,
				radius: 6,
				damage: 50,
				hp: 10,
				lifeMs: 1000,
				splash: 0,
				rocket: false
			}
		]);
		const events = stepGame(state, NO_INPUT, random, STEP);
		expect(events).toContainEqual(
			expect.objectContaining({ type: 'ally-score', id: 'mate', kill: true })
		);
		expect(state.score).toBe(before);
		expect(state.kills).toBe(0);
	});

	it("keeps each player's mines apart", () => {
		const state = createGame(createRandom(9), 'ffa');
		for (let i = 0; i < MAX_MINES + 2; i++)
			addAllyMine(state, 'mate', { x: 300 + i, y: 300, damage: 10 });
		expect(state.mines.filter((mine) => mine.by === 'mate')).toHaveLength(MAX_MINES);
	});

	it('mirrors the keeper world and can carry it on after a handover', () => {
		const keeper = busyArena(11);
		const snap = steelCodec.parseSnap(wire(encodeWorld(keeper, 'keeper')))!;
		const random = createRandom(11);
		const copy = createGame(random, 'tdm');
		const mirror = new ArenaMirror();
		mirror.apply(copy, snap, 'me', 0);
		expect(copy.enemies.map((enemy) => enemy.id)).toEqual(keeper.enemies.map((enemy) => enemy.id));
		expect(copy.teamScores).toEqual(keeper.teamScores);
		// Mirrored frames move the world on without running its rules
		const step = mirror.step(copy, { moveX: 0, moveY: 0, aimX: 1, aimY: 0 }, STEP, [], 0);
		expect(Array.isArray(step.shots)).toBe(true);
		// The keeper left: the copy runs the rules from here, ids never collide
		copy.persist = true;
		for (let t = 0; t < 2000; t += STEP) stepGame(copy, NO_INPUT, random, STEP);
		const ids = [...copy.enemies, ...copy.shapes].map((entry) => entry.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('shows the crates of the keeper and does not bring back one this player took', () => {
		const keeper = busyArena(11);
		const copy = createGame(createRandom(11), 'tdm');
		const { x, y } = copy.player;
		keeper.drops = [{ id: 5000, kind: 'shield', x, y, fallMs: 0, lifeMs: 9000 }];
		const snap = steelCodec.parseSnap(wire(encodeWorld(keeper, 'keeper')))!;
		const mirror = new ArenaMirror();
		mirror.apply(copy, snap, 'me', 0);
		expect(copy.drops).toHaveLength(1);
		const events: ArenaEvent[] = [];
		mirror.step(copy, NO_INPUT, STEP, events, 0);
		expect(events).toContainEqual(expect.objectContaining({ type: 'pickup', id: 5000 }));
		expect(steelCodec.parseAct({ t: 'take', id: 5000 })).toEqual({ t: 'take', id: 5000 });
		// The keeper has not heard of it yet
		mirror.apply(copy, snap, 'me', 80);
		expect(copy.drops).toHaveLength(0);
	});

	it('reads a snapshot from a keeper without crates', () => {
		const { d, ...old } = wire(encodeWorld(busyArena(), 'keeper'));
		expect(d).toBeDefined();
		expect(steelCodec.parseSnap(old)?.drops).toEqual([]);
	});
});
