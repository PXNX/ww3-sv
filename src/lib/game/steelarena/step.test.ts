import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import {
	ABILITIES,
	ARENA_SIZE,
	BARRAGE_SHELLS,
	BOSS_DROPS,
	BOSS_MIN_LEVEL,
	DROP_LIFE_MS,
	DROP_REPAIR,
	OVERDRIVE_RELOAD,
	streakMultiplier,
	ARENA_WALL,
	BOT_PERSONALITIES,
	CAMO_STILL_MS,
	CLASSES,
	MAX_MINES,
	MINE_ARM_MS,
	ENEMY_KINDS,
	HULL_UPGRADE_POINTS,
	MAX_STAT,
	PLAYER_TEAM,
	SHAPE_KINDS,
	SHAPE_ORDER,
	STAT_IDS,
	ZONE_RADIUS,
	ZONE_STRIKE_MS,
	xpToNext,
	type BotPersonality,
	type ClassId,
	type EnemyKindId
} from './config';
import {
	NO_INPUT,
	applyClassChoice,
	countKill,
	createGame,
	damagePlayer,
	playerMaxHp,
	playerMoveSpeed,
	playerReloadMs,
	grantXp,
	reportAlly,
	spendStat,
	stepGame,
	type ArenaEvent,
	type ArenaInput,
	type ArenaState,
	type Enemy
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

/** A ready-to-fight AI hull at a spot, ignoring the arena's own spawner */
function armor(
	state: ArenaState,
	team: number,
	x: number,
	y: number,
	kind: EnemyKindId = 'bmp',
	personality: BotPersonality = 'aggressive'
): Enemy {
	const def = ENEMY_KINDS[kind];
	return {
		id: state.nextId++,
		kind,
		team,
		x,
		y,
		angle: 0,
		turret: 0,
		hp: def.hp,
		maxHp: def.hp,
		radius: def.radius,
		cooldownMs: 0,
		strafe: 1,
		strafeMs: 1000,
		flashMs: 0,
		slowMs: 0,
		personality,
		spawnMs: 0
	};
}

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
		expect(ofType(events, 'class-choice')[0].options.sort()).toEqual(['bmp', 'ram', 't72']);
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
		expect(state.player.statPoints).toBe(HULL_UPGRADE_POINTS);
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

describe('factions', () => {
	it('gives every hull its own faction in free-for-all', () => {
		const state = createGame(createRandom(11));
		expect(state.mode).toBe('ffa');
		expect(state.playerTeam).toBe(-1);
		const teams = state.enemies.map((enemy) => enemy.team);
		expect(new Set(teams).size).toBe(teams.length);
	});

	it('splits the field into blue and red in team deathmatch', () => {
		const state = createGame(createRandom(11), 'tdm');
		expect(state.playerTeam).toBe(PLAYER_TEAM);
		for (const enemy of state.enemies) expect([0, 1]).toContain(enemy.team);
		expect(state.teamScores).toEqual([0, 0]);
	});

	it('turns computer hulls on each other in free-for-all', () => {
		const state = quietGame();
		const a = armor(state, 0, state.player.x - 500, state.player.y);
		const b = armor(state, 1, state.player.x - 640, state.player.y);
		// No shooting, so neither can die before the turret has swung around
		a.cooldownMs = 1e9;
		b.cooldownMs = 1e9;
		state.enemies = [a, b];
		run(state, 1000, NO_INPUT);
		const toB = Math.atan2(b.y - a.y, b.x - a.x);
		const off = Math.atan2(Math.sin(a.turret - toB), Math.cos(a.turret - toB));
		expect(Math.abs(off)).toBeLessThan(0.3);
	});

	it('keeps a blue hull from hurting the player, while a red one does', () => {
		const ally = createGame(createRandom(5), 'tdm');
		ally.spawnTimerMs = Number.POSITIVE_INFINITY;
		ally.enemies = [armor(ally, 0, ally.player.x + 120, ally.player.y)];
		ally.player.hp = 60;
		ally.player.lastHitMs = 0;
		run(ally, 2000, NO_INPUT);
		expect(ally.player.hp).toBe(60);

		const foe = createGame(createRandom(5), 'tdm');
		foe.spawnTimerMs = Number.POSITIVE_INFINITY;
		foe.enemies = [armor(foe, 1, foe.player.x + 120, foe.player.y)];
		foe.player.hp = 60;
		foe.player.lastHitMs = 0;
		run(foe, 2000, NO_INPUT);
		expect(foe.player.hp).toBeLessThan(60);
	});

	it("lets the player's shells pass through a blue hull but not a red one", () => {
		const state = createGame(createRandom(5), 'tdm');
		state.spawnTimerMs = Number.POSITIVE_INFINITY;
		const target = armor(state, 0, state.player.x + 80, state.player.y);
		state.enemies = [target];
		run(state, 1500, RIGHT);
		expect(target.hp).toBe(target.maxHp);
		target.team = 1;
		run(state, 2500, RIGHT);
		expect(target.hp).toBeLessThan(target.maxHp);
	});

	it('counts a team kill and still pays the player for it', () => {
		const state = createGame(createRandom(5), 'tdm');
		state.spawnTimerMs = Number.POSITIVE_INFINITY;
		const victim = armor(state, 1, state.player.x + 80, state.player.y);
		victim.hp = 1;
		state.enemies = [victim];
		const events = run(state, 1500, RIGHT);
		expect(state.teamScores[0]).toBe(1);
		expect(ofType(events, 'enemy-destroyed').every((kill) => kill.byPlayer)).toBe(true);
		expect(state.score).toBeGreaterThan(0);
	});

	it('pays no XP when one computer hull kills another', () => {
		const state = quietGame();
		const victim = armor(state, 1, state.player.x + 300, state.player.y);
		const shooter = armor(state, 0, state.player.x + 200, state.player.y);
		state.enemies = [victim, shooter];
		state.player.cooldownMs = 1e9;
		state.bullets.push({
			id: state.nextId++,
			owner: 'enemy',
			team: shooter.team,
			x: victim.x,
			y: victim.y,
			vx: 0,
			vy: 0,
			radius: 4,
			damage: 999,
			hp: 5,
			lifeMs: 500,
			splash: 0,
			rocket: false
		});
		const scoreBefore = state.score;
		const events = stepGame(state, NO_INPUT, createRandom(1), STEP);
		const kills = ofType(events, 'enemy-destroyed');
		expect(kills).toHaveLength(1);
		expect(kills[0].byPlayer).toBe(false);
		expect(state.score).toBe(scoreBefore);
	});
});

describe('bot crews', () => {
	it('gives every spawned hull one of the personalities', () => {
		const state = createGame(createRandom(9));
		for (const enemy of state.enemies) expect(BOT_PERSONALITIES).toContain(enemy.personality);
	});

	it('closes in further when aggressive than when cautious', () => {
		const gap = (personality: BotPersonality) => {
			const state = quietGame();
			const enemy = armor(state, 1, state.player.x + 500, state.player.y, 'bmp', personality);
			state.enemies = [enemy];
			run(state, 4000, NO_INPUT);
			return Math.hypot(enemy.x - state.player.x, enemy.y - state.player.y);
		};
		expect(gap('aggressive')).toBeLessThan(gap('cautious'));
	});

	it('turns its turret slowly when sluggish', () => {
		const state = quietGame();
		const enemy = armor(state, 1, state.player.x, state.player.y + 300, 'bmp', 'sluggish');
		enemy.turret = 0;
		state.enemies = [enemy];
		stepGame(state, NO_INPUT, createRandom(1), 100);
		expect(Math.abs(enemy.turret)).toBeLessThan(0.3);
	});

	it('reloads slower when sluggish', () => {
		const state = quietGame();
		const enemy = armor(state, 1, state.player.x + 100, state.player.y, 'bmp', 'sluggish');
		enemy.cooldownMs = 0;
		state.enemies = [enemy];
		stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(enemy.cooldownMs).toBeGreaterThan(ENEMY_KINDS.bmp.reloadMs);
	});
});

describe('spawn zones', () => {
	it('lays out two guarded home zones in team deathmatch only', () => {
		const state = createGame(createRandom(3), 'tdm');
		expect(state.zones.map((zone) => zone.team)).toEqual([0, 1]);
		expect(state.zones[0].x).toBeLessThan(state.zones[1].x);
		expect(
			Math.hypot(state.player.x - state.zones[0].x, state.player.y - state.zones[0].y)
		).toBeLessThanOrEqual(ZONE_RADIUS);
		expect(createGame(createRandom(3)).zones).toEqual([]);
	});

	it('strikes red armor that enters the blue zone, and leaves blue armor alone', () => {
		const state = createGame(createRandom(5), 'tdm');
		state.spawnTimerMs = Number.POSITIVE_INFINITY;
		const zone = state.zones[0];
		const red = armor(state, 1, zone.x + 40, zone.y);
		const blue = armor(state, 0, zone.x - 40, zone.y);
		state.enemies = [red, blue];
		const events = run(state, ZONE_STRIKE_MS + 300, NO_INPUT);
		expect(red.hp).toBeLessThan(red.maxHp);
		expect(blue.hp).toBe(blue.maxHp);
		const strikes = ofType(events, 'zone-strike');
		expect(strikes.length).toBeGreaterThan(0);
		expect(strikes.every((strike) => strike.zone === 0 && !strike.onPlayer)).toBe(true);
	});

	it('hits the player inside the enemy zone but not inside their own', () => {
		const state = createGame(createRandom(5), 'tdm');
		state.spawnTimerMs = Number.POSITIVE_INFINITY;
		state.enemies = [];
		const red = state.zones[1];
		state.player.x = red.x;
		state.player.y = red.y;
		state.player.hp = 100;
		state.player.lastHitMs = state.timeMs;
		const events = run(state, ZONE_STRIKE_MS + 300, NO_INPUT);
		expect(state.player.hp).toBeLessThan(100);
		expect(ofType(events, 'zone-strike').some((strike) => strike.onPlayer)).toBe(true);

		const home = createGame(createRandom(5), 'tdm');
		home.spawnTimerMs = Number.POSITIVE_INFINITY;
		home.enemies = [];
		run(home, ZONE_STRIKE_MS * 2, NO_INPUT);
		expect(home.player.hp).toBe(home.player.maxHp);
	});

	it('lets the harvest grow inside the spawn zones', () => {
		let inside = 0;
		for (let seed = 1; seed <= 20; seed++) {
			const state = createGame(createRandom(seed), 'tdm');
			for (const shape of state.shapes) {
				if (
					state.zones.some((zone) => Math.hypot(shape.x - zone.x, shape.y - zone.y) <= zone.radius)
				) {
					inside += 1;
				}
			}
		}
		expect(inside).toBeGreaterThan(0);
	});
});

describe('shells, ramming and the stat cap', () => {
	it('keeps a shell alive through a hit with bullet health', () => {
		const state = quietGame();
		state.player.stats.bulletHealth = MAX_STAT;
		const crates = state.shapes.filter((shape) => shape.kind === 'crate').slice(0, 2);
		for (const [index, crate] of crates.entries()) {
			crate.x = state.player.x + 70 + index * 80;
			crate.y = state.player.y;
			crate.vx = 0;
			crate.vy = 0;
			crate.hp = 1;
		}
		stepGame(state, RIGHT, createRandom(1), STEP);
		state.player.cooldownMs = 1e9;
		run(state, 1200, RIGHT);
		expect(state.shapes.some((shape) => shape.id === crates[0].id)).toBe(false);
		expect(state.shapes.some((shape) => shape.id === crates[1].id)).toBe(false);
	});

	it('stops the shell after one hit without bullet health', () => {
		const state = quietGame();
		const crates = state.shapes.filter((shape) => shape.kind === 'crate').slice(0, 2);
		for (const [index, crate] of crates.entries()) {
			crate.x = state.player.x + 70 + index * 80;
			crate.y = state.player.y;
			crate.vx = 0;
			crate.vy = 0;
			crate.hp = 1;
		}
		stepGame(state, RIGHT, createRandom(1), STEP);
		state.player.cooldownMs = 1e9;
		run(state, 1200, RIGHT);
		expect(state.shapes.some((shape) => shape.id === crates[0].id)).toBe(false);
		expect(state.shapes.some((shape) => shape.id === crates[1].id)).toBe(true);
	});

	it('lets a tougher shell knock out an enemy shell', () => {
		const state = quietGame();
		state.shapes = [];
		state.player.cooldownMs = 1e9;
		state.bullets = [
			{
				id: 1,
				owner: 'player',
				team: state.playerTeam,
				x: 800,
				y: 800,
				vx: 0,
				vy: 0,
				radius: 5,
				damage: 1,
				hp: 20,
				lifeMs: 500,
				splash: 0,
				rocket: false
			},
			{
				id: 2,
				owner: 'enemy',
				team: 0,
				x: 802,
				y: 800,
				vx: 0,
				vy: 0,
				radius: 4,
				damage: 1,
				hp: 5,
				lifeMs: 500,
				splash: 0,
				rocket: false
			}
		];
		stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(state.bullets.map((bullet) => bullet.id)).toEqual([1]);
		expect(state.bullets[0].hp).toBe(15);
	});

	it('announces the ramming hit so it reads as an attack', () => {
		const state = quietGame();
		state.player.cooldownMs = 1e9;
		state.player.hp = 1e6;
		state.player.stats.ram = MAX_STAT;
		state.enemies = [armor(state, 1, state.player.x + 8, state.player.y)];
		const events = run(state, 700, NO_INPUT);
		const hits = ofType(events, 'ram');
		expect(hits.length).toBeGreaterThan(0);
		expect(hits.every((hit) => hit.damage > 0)).toBe(true);
		expect(hits.length).toBeLessThanOrEqual(4);
		// The pinned hull stays in reach long enough for a real hit, not one frame
		expect(Math.max(...hits.map((hit) => hit.damage))).toBeGreaterThan(1);
	});

	it('rams harder with the ram stat', () => {
		const grind = (ram: number) => {
			const state = quietGame();
			state.player.cooldownMs = 1e9;
			state.player.hp = 1e6;
			state.player.stats.ram = ram;
			const enemy = armor(state, 1, state.player.x + 8, state.player.y);
			state.enemies = [enemy];
			run(state, 400, NO_INPUT);
			return enemy.maxHp - enemy.hp;
		};
		expect(grind(MAX_STAT)).toBeGreaterThan(grind(0));
	});

	it('only lets a stat past the old cap once the cap is raised', () => {
		const state = quietGame();
		state.player.statPoints = MAX_STAT + 1;
		for (let point = 0; point < MAX_STAT; point++) expect(spendStat(state, 'damage')).toBe(true);
		expect(spendStat(state, 'damage')).toBe(false);
		state.statCaps.damage = MAX_STAT + 1;
		expect(spendStat(state, 'damage')).toBe(true);
		expect(state.player.stats.damage).toBe(MAX_STAT + 1);
	});

	it('pays XP from a field bonus, leveling like a kill would', () => {
		const state = quietGame();
		state.player.xp = state.player.xpNext - 1;
		const events = grantXp(state, 5);
		expect(events.some((event) => event.type === 'level-up')).toBe(true);
		expect(state.player.level).toBe(2);
	});
});

describe('the brawler hulls', () => {
	it('rams much harder in the breacher than in the scout', () => {
		const grind = (classId: ClassId) => {
			const state = quietGame();
			state.player.classId = classId;
			state.player.radius = CLASSES[classId].radius;
			state.player.maxHp = playerMaxHp(state);
			state.player.hp = 1e6;
			state.player.cooldownMs = 1e9;
			const enemy = armor(state, 1, state.player.x + 8, state.player.y);
			state.enemies = [enemy];
			run(state, 400, NO_INPUT);
			return enemy.maxHp - enemy.hp;
		};
		expect(grind('ram')).toBeGreaterThan(grind('scout') * 1.5);
	});

	it('hides a camo hull from the AI while it stands still', () => {
		const seen = (classId: ClassId, stillMs: number) => {
			const state = quietGame();
			state.player.classId = classId;
			state.player.cooldownMs = 1e9;
			state.player.stillMs = stillMs;
			const enemy = armor(state, 1, state.player.x + 320, state.player.y);
			enemy.cooldownMs = 0;
			state.enemies = [enemy];
			const events = run(state, 1200, NO_INPUT);
			return (
				state.bullets.filter((bullet) => bullet.owner === 'enemy').length +
				events.filter((event) => event.type === 'player-hit').length
			);
		};
		expect(seen('camo', CAMO_STILL_MS)).toBe(0);
		expect(seen('scout', CAMO_STILL_MS)).toBeGreaterThan(0);
	});

	it('drops armed mines that blast a hostile hull, and keeps at most the limit', () => {
		const state = quietGame();
		state.player.classId = 'miner';
		state.player.radius = CLASSES.miner.radius;
		state.player.hp = 1e6;
		state.player.cooldownMs = 0;
		stepGame(state, NO_INPUT, createRandom(1), STEP);
		expect(state.mines).toHaveLength(1);
		const mine = state.mines[0];
		run(state, MINE_ARM_MS + 120, NO_INPUT);
		const enemy = armor(state, 1, mine.x, mine.y);
		state.enemies = [enemy];
		const events = run(state, 100, NO_INPUT);
		expect(events.some((event) => event.type === 'mine-exploded')).toBe(true);
		expect(enemy.hp).toBeLessThan(enemy.maxHp);

		const busy = quietGame();
		busy.player.classId = 'miner';
		busy.player.hp = 1e6;
		busy.player.stats.reload = MAX_STAT;
		run(busy, 12_000, NO_INPUT);
		expect(busy.mines.length).toBeLessThanOrEqual(MAX_MINES);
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

describe('abilities, crates and streaks', () => {
	const USE: ArenaInput = { ...NO_INPUT, ability: true };

	it('dashes farther than a plain drive, then has to cool down', () => {
		const plain = quietGame();
		const dashing = quietGame();
		const right = { ...NO_INPUT, moveX: 1 };
		run(plain, 300, right);
		stepGame(dashing, { ...right, ability: true }, createRandom(1), STEP);
		run(dashing, 300 - STEP, right);
		expect(dashing.player.x - plain.player.x).toBeGreaterThan(60);
		expect(ofType(run(dashing, 500, USE), 'ability')).toHaveLength(0);
		const later = run(dashing, ABILITIES.dash.cooldownMs, USE);
		expect(ofType(later, 'ability')).toHaveLength(1);
	});

	it('blocks every hit behind a shield', () => {
		const state = quietGame();
		state.player.classId = 't72';
		stepGame(state, USE, createRandom(1), STEP);
		const { hp } = state.player;
		const events = damagePlayer(state, 50);
		expect(state.player.hp).toBe(hp);
		expect(ofType(events, 'blocked')).toHaveLength(1);
	});

	it('fires a full ring of shells', () => {
		const state = quietGame();
		state.player.classId = 'grad';
		state.player.cooldownMs = 5000;
		stepGame(state, USE, createRandom(1), STEP);
		expect(state.bullets).toHaveLength(BARRAGE_SHELLS);
	});

	it('takes a crate that has landed, not one under its parachute', () => {
		const state = quietGame();
		const { player } = state;
		player.hp = player.maxHp * 0.2;
		player.lastHitMs = Number.POSITIVE_INFINITY;
		const crate = { id: 900, kind: 'repair' as const, x: player.x, y: player.y };
		state.drops = [{ ...crate, fallMs: 200, lifeMs: DROP_LIFE_MS }];
		expect(ofType(run(state, 100), 'pickup')).toHaveLength(0);
		expect(ofType(run(state, 200), 'pickup')).toHaveLength(1);
		expect(state.drops).toHaveLength(0);
		expect(player.hp / player.maxHp).toBeCloseTo(0.2 + DROP_REPAIR, 2);
	});

	it('reloads faster in overdrive', () => {
		const state = quietGame();
		const normal = playerReloadMs(state);
		state.player.overdriveMs = 1000;
		expect(playerReloadMs(state)).toBeCloseTo(normal * OVERDRIVE_RELOAD);
	});

	it('pays more for kills in quick succession', () => {
		const state = quietGame();
		const events: ArenaEvent[] = [];
		expect(countKill(state, 100, events)).toBe(100);
		expect(countKill(state, 100, events)).toBe(100 * streakMultiplier(2));
		expect(ofType(events, 'streak')).toEqual([{ type: 'streak', count: 2 }]);
	});

	it('sets off neighbouring fuel drums once each', () => {
		const state = quietGame();
		const drums = state.shapes.filter((shape) => shape.kind === 'fuel').slice(0, 3);
		state.shapes = drums;
		for (const [index, drum] of drums.entries()) {
			Object.assign(drum, { x: 500 + index * 60, y: 400, vx: 0, vy: 0, hp: 1 });
		}
		state.bullets = [];
		state.player.x = 500 - 70;
		state.player.y = 400;
		const blasts = ofType(run(state, 400, RIGHT), 'fuel-blast');
		expect(blasts).toHaveLength(3);
	});

	it('sends a boss to a strong enough player and pays the whole squad for it', () => {
		const state = quietGame();
		state.player.level = BOSS_MIN_LEVEL;
		state.bossTimerMs = 1;
		run(state, 50);
		const boss = state.enemies.find((enemy) => ENEMY_KINDS[enemy.kind].boss)!;
		expect(boss).toBeDefined();
		reportAlly(state, 'mate', 'Mate', {
			x: 200,
			y: 200,
			angle: 0,
			turret: 0,
			hp: 100,
			maxHp: 100,
			level: 1,
			classId: 'scout',
			camo: false,
			shield: false,
			ramDps: 0
		});
		boss.hp = 1;
		boss.spawnMs = 0;
		// A clear line of fire: nothing between the two
		state.shapes = [];
		state.bullets = [];
		state.player.x = 900;
		state.player.y = 900;
		boss.x = 1000;
		boss.y = 900;
		state.player.shieldMs = 5000;
		const drops = state.drops.length;
		state.player.cooldownMs = 0;
		const events = run(state, 500, RIGHT);
		expect(ofType(events, 'enemy-destroyed')[0]).toMatchObject({ kind: 'mammoth' });
		expect(ofType(events, 'ally-score')).toContainEqual(
			expect.objectContaining({ id: 'mate', xp: ENEMY_KINDS.mammoth.xp })
		);
		expect(state.drops.length + ofType(events, 'pickup').length).toBe(drops + BOSS_DROPS);
	});
});
