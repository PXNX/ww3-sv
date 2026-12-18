import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import {
	ARENA_SIZE,
	ARENA_WALL,
	CLASSES,
	MAX_STAT,
	SHAPE_KINDS,
	SHAPE_ORDER,
	STAT_IDS,
	xpToNext
} from './config';
import {
	NO_INPUT,
	applyClassChoice,
	createGame,
	playerMaxHp,
	playerMoveSpeed,
	playerReloadMs,
	spendStat,
	stepGame,
	type ArenaEvent,
	type ArenaInput,
	type ArenaState
} from './step';

const STEP = 1000 / 60;
const RIGHT: ArenaInput = { ...NO_INPUT, aimX: 1, aimY: 0 };

/** Runs fixed steps and collects every event */
function run(state: ArenaState, ms: number, input: ArenaInput = NO_INPUT): ArenaEvent[] {
	const random = createRandom(1);
	const events: ArenaEvent[] = [];
	for (let t = 0; t < ms; t += STEP) events.push(...stepGame(state, input, random, STEP));
	return events;
}

/** A game without enemies or respawns, so a test controls everything on the field */
function quietGame(): ArenaState {
	const state = createGame(createRandom(7));
	state.enemies = [];
	state.spawnTimerMs = Number.POSITIVE_INFINITY;
	return state;
}

/** One nearly-dead crate just to the right of the player */
function targetCrate(state: ArenaState, distance = 70) {
	const crate = state.shapes.find((shape) => shape.kind === 'crate')!;
	crate.x = state.player.x + distance;
	crate.y = state.player.y;
	crate.vx = 0;
	crate.vy = 0;
	crate.hp = 1;
	return crate;
}

const ofType = <T extends ArenaEvent['type']>(events: ArenaEvent[], type: T) =>
	events.filter((event): event is Extract<ArenaEvent, { type: T }> => event.type === type);

describe('the arena', () => {
	it('starts the player in the middle with full health and the harvest around', () => {
		const state = createGame(createRandom(3));
		expect(state.player.x).toBe(ARENA_SIZE / 2);
		expect(state.player.y).toBe(ARENA_SIZE / 2);
		expect(state.player.hp).toBe(state.player.maxHp);
		expect(state.player.level).toBe(1);
		expect(state.status).toBe('playing');
		for (const kind of SHAPE_ORDER) {
			expect(state.shapes.filter((shape) => shape.kind === kind).length, kind).toBe(
				SHAPE_KINDS[kind].count
			);
		}
		expect(state.enemies.length).toBe(1);
	});

	it('is reproducible from the same seed', () => {
		const a = createGame(createRandom(99));
		const b = createGame(createRandom(99));
		const input: ArenaInput = { moveX: 1, moveY: 0.3, aimX: 0, aimY: 1 };
		for (let i = 0; i < 300; i++) {
			stepGame(a, input, createRandom(i), STEP);
			stepGame(b, input, createRandom(i), STEP);
		}
		expect(a.player.x).toBe(b.player.x);
		expect(a.player.y).toBe(b.player.y);
		expect(a.enemies.map((enemy) => enemy.x)).toEqual(b.enemies.map((enemy) => enemy.x));
		expect(a.shapes.map((shape) => shape.x)).toEqual(b.shapes.map((shape) => shape.x));
	});
});

describe('driving and aiming', () => {
	it('moves in the input direction and stays inside the walls', () => {
		const state = quietGame();
		const start = state.player.x;
		run(state, 500, { ...NO_INPUT, moveX: 1 });
		expect(state.player.x).toBeGreaterThan(start);
		expect(state.player.y).toBeCloseTo(ARENA_SIZE / 2, 5);

		run(state, 20_000, { ...NO_INPUT, moveX: 1 });
		expect(state.player.x).toBeLessThanOrEqual(ARENA_SIZE - ARENA_WALL - state.player.radius);
	});

	it('normalizes a diagonal so it is not faster than a straight line', () => {
		const straight = quietGame();
		const diagonal = quietGame();
		run(straight, 400, { ...NO_INPUT, moveX: 1 });
		run(diagonal, 400, { ...NO_INPUT, moveX: 1, moveY: 1 });
		const straightDistance = Math.hypot(
			straight.player.x - ARENA_SIZE / 2,
			straight.player.y - ARENA_SIZE / 2
		);
		const diagonalDistance = Math.hypot(
			diagonal.player.x - ARENA_SIZE / 2,
			diagonal.player.y - ARENA_SIZE / 2
		);
		expect(diagonalDistance).toBeCloseTo(straightDistance, 4);
	});

	it('turns the turret toward the aim and keeps it when the aim is released', () => {
		const state = quietGame();
		stepGame(state, { ...NO_INPUT, aimX: 0, aimY: 1 }, createRandom(1), STEP);
		const down = state.player.turret;
		expect(down).toBeCloseTo(Math.PI / 2, 5);
		stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(state.player.turret).toBe(down);
	});
});

describe('shooting', () => {
	it('fires on its own at the reload rate', () => {
		const state = quietGame();
		const shots = run(state, 1000, RIGHT);
		const fired = ofType(shots, 'shot');
		expect(fired.length).toBeGreaterThanOrEqual(2);
		expect(fired.length).toBeLessThanOrEqual(3);
		expect(state.bullets.every((bullet) => bullet.owner === 'player')).toBe(true);
	});

	it('fires the hull barrels in one fan', () => {
		const state = quietGame();
		state.player.classId = 'grad';
		state.player.classTier = 2;
		stepGame(state, RIGHT, createRandom(1), STEP);
		expect(state.bullets.length).toBe(CLASSES.grad.barrels);
	});

	it('reloads faster with the reload stat', () => {
		const plain = quietGame();
		const quick = quietGame();
		quick.player.stats.reload = MAX_STAT;
		expect(playerReloadMs(quick)).toBeLessThan(playerReloadMs(plain));
	});
});

describe('the harvest', () => {
	it('damages a shape, destroys it and pays its XP', () => {
		const state = quietGame();
		targetCrate(state);
		const events = run(state, 1000, RIGHT);
		expect(ofType(events, 'shape-destroyed')).toHaveLength(1);
		expect(state.score).toBe(SHAPE_KINDS.crate.xp);
	});

	it('levels up, heals and hands out a stat point', () => {
		const state = quietGame();
		targetCrate(state);
		state.player.hp = 40;
		state.player.xp = state.player.xpNext - 1;
		const events = run(state, 1000, RIGHT);
		expect(ofType(events, 'level-up')).toHaveLength(1);
		expect(state.player.level).toBe(2);
		expect(state.player.statPoints).toBe(1);
		expect(state.player.hp).toBeGreaterThan(40);
		expect(state.player.xpNext).toBe(xpToNext(2));
	});

	it('puts a destroyed shape back so the field never empties', () => {
		const state = quietGame();
		const crate = targetCrate(state);
		run(state, 1000, RIGHT);
		expect(state.shapes.some((shape) => shape.id === crate.id)).toBe(false);
		expect(state.shapes.filter((shape) => shape.kind === 'crate')).toHaveLength(
			SHAPE_KINDS.crate.count
		);
	});
});

describe('hull upgrades', () => {
	it('offers two hulls at level 8 and freezes the arena until one is picked', () => {
		const state = quietGame();
		targetCrate(state);
		state.player.level = 7;
		state.player.xp = state.player.xpNext - 1;
		const events = run(state, 1000, RIGHT);
		expect(ofType(events, 'class-choice')[0].options.sort()).toEqual(['bmp', 't72']);
		expect(state.choice).not.toBeNull();

		const time = state.timeMs;
		const frozen = run(state, 500, RIGHT);
		expect(frozen).toEqual([]);
		expect(state.timeMs).toBe(time);
	});

	it('applies a picked hull and lets the arena run again', () => {
		const state = quietGame();
		state.player.level = 8;
		state.choice = ['bmp', 't72'];
		expect(applyClassChoice(state, 't72')).toBe(true);
		expect(state.player.classId).toBe('t72');
		expect(state.player.classTier).toBe(1);
		expect(state.choice).toBeNull();
		expect(stepGame(state, RIGHT, createRandom(1), STEP).length).toBeGreaterThan(0);
	});

	it('refuses a hull that was not offered', () => {
		const state = quietGame();
		state.choice = ['bmp', 't72'];
		expect(applyClassChoice(state, 'msta')).toBe(false);
		expect(state.player.classId).toBe('scout');
	});

	it('follows the tree: only the children of the current hull are offered', () => {
		const state = quietGame();
		state.player.classId = 't72';
		state.player.classTier = 1;
		state.player.level = 20;
		// Cross the level with a kill
		targetCrate(state);
		state.player.xp = state.player.xpNext - 1;
		run(state, 1000, RIGHT);
		expect(state.choice?.sort()).toEqual(['msta', 't90']);
	});
});

describe('stats', () => {
	it('spends a point once and caps the stat', () => {
		const state = quietGame();
		state.player.statPoints = MAX_STAT + 1;
		for (let i = 0; i < MAX_STAT; i++) expect(spendStat(state, 'damage')).toBe(true);
		expect(spendStat(state, 'damage')).toBe(false);
		expect(state.player.stats.damage).toBe(MAX_STAT);
		expect(state.player.statPoints).toBe(1);
	});

	it('needs a point to spend and keeps a full stat full', () => {
		const state = quietGame();
		expect(spendStat(state, 'speed')).toBe(false);
		state.player.statPoints = 1;
		state.player.stats.speed = MAX_STAT;
		expect(spendStat(state, 'speed')).toBe(false);
		expect(state.player.statPoints).toBe(1);
	});

	it('raises the maximum health right away', () => {
		const state = quietGame();
		state.player.statPoints = 1;
		state.player.hp = 50;
		const before = playerMaxHp(state);
		expect(spendStat(state, 'health')).toBe(true);
		expect(playerMaxHp(state)).toBeGreaterThan(before);
		expect(state.player.hp).toBeGreaterThan(50);
	});

	it('makes every stat do something', () => {
		const state = quietGame();
		for (const stat of STAT_IDS) state.player.stats[stat] = MAX_STAT;
		expect(playerMoveSpeed(state)).toBeGreaterThan(170);
		expect(playerReloadMs(state)).toBeLessThan(460);
		expect(playerMaxHp(state)).toBeGreaterThan(120);
	});
});

describe('enemies', () => {
	it('shoots at the player and hurts them', () => {
		const state = quietGame();
		const enemy = state.enemies[0] ?? {
			...createGame(createRandom(5)).enemies[0]
		};
		state.enemies = [enemy];
		enemy.x = state.player.x + 150;
		enemy.y = state.player.y;
		enemy.spawnMs = 0;
		enemy.cooldownMs = 0;
		const hp = state.player.hp;
		run(state, 3000);
		expect(state.player.hp).toBeLessThan(hp);
	});

	it('detonates a kamikaze drone on contact and removes it', () => {
		const state = quietGame();
		const drone = { ...createGame(createRandom(5)).enemies[0] };
		drone.kind = 'fpv';
		drone.x = state.player.x;
		drone.y = state.player.y;
		drone.spawnMs = 0;
		state.enemies = [drone];
		const hp = state.player.hp;
		const events = stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(ofType(events, 'kamikaze')).toHaveLength(1);
		expect(state.enemies).toHaveLength(0);
		expect(state.player.hp).toBeLessThan(hp);
	});

	it('spawns more armor as time passes', () => {
		const state = quietGame();
		state.spawnTimerMs = 1;
		const events = run(state, 100);
		expect(ofType(events, 'spawn').length).toBeGreaterThan(0);
		expect(state.enemies.length).toBeGreaterThan(0);
	});

	it('ends the run when the player dies', () => {
		const state = quietGame();
		state.player.hp = 1;
		const enemy = { ...createGame(createRandom(5)).enemies[0] };
		enemy.x = state.player.x + 120;
		enemy.y = state.player.y;
		enemy.spawnMs = 0;
		enemy.cooldownMs = 0;
		state.enemies = [enemy];
		const events = run(state, 5000);
		expect(ofType(events, 'player-died')).toHaveLength(1);
		expect(state.status).toBe('over');
		expect(state.player.hp).toBe(0);
	});

	it('does nothing more after the run is over', () => {
		const state = quietGame();
		state.status = 'over';
		const time = state.timeMs;
		expect(stepGame(state, RIGHT, createRandom(1), STEP)).toEqual([]);
		expect(state.timeMs).toBe(time);
	});
});
