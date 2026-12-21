/*
 * Steel Arena rules: the player's tank, the hostile armor and drones, the neutral harvest and
 * the bullets between them. Everything is plain data and pure functions over a seeded Random, so
 * a whole run replays identically in a test.
 *
 * Like the other fixed-step modes, stepGame mutates the state object it is given (one clone per
 * tick would allocate the whole arena every frame) and returns what happened as events, which the
 * store turns into sound and effects.
 */
import type { Random } from '#lib/game/random.js';
import {
	ABILITIES,
	ARENA_SIZE,
	ARENA_WALL,
	BARRAGE_DAMAGE,
	BARRAGE_SHELLS,
	BASE_BULLET_DAMAGE,
	BASE_BULLET_HP,
	BASE_BULLET_LIFE_MS,
	BASE_BULLET_RADIUS,
	BASE_BULLET_SPEED,
	BASE_BARREL_LENGTH,
	BASE_MAX_HP,
	BASE_MOVE_SPEED,
	BASE_RAM_DPS,
	BASE_REGEN_PER_SEC,
	BASE_RELOAD_MS,
	BULLET_HEALTH_PER_STAT,
	BULLET_HIT_COST,
	BULLET_SPEED_PER_STAT,
	BOSS_DROPS,
	BOSS_EVERY_MS,
	BOSS_MIN_LEVEL,
	BOSS_RING_CHANCE,
	BOSS_RING_SHELLS,
	BOT_BEHAVIOR,
	BOT_PERSONALITIES,
	CAMO_SPOT_RADIUS,
	CAMO_STILL_MS,
	CLASSES,
	CLASS_LEVELS,
	CLASS_ORDER,
	DAMAGE_PER_STAT,
	DASH_RAM,
	DASH_RAM_TAKEN,
	DASH_SPEED,
	DROP_EVERY_MS,
	DROP_FALL_MS,
	DROP_FAR,
	DROP_FIRST_MS,
	DROP_LIFE_MS,
	DROP_NEAR,
	DROP_ORDER,
	DROP_RADIUS,
	DROP_REPAIR,
	DROP_SHIELD_MS,
	ENEMY_BULLET_HP,
	ENEMY_KINDS,
	ENEMY_ORDER,
	ENEMY_SPAWN_FAR,
	ENEMY_SPAWN_NEAR,
	FUEL_BLAST_DAMAGE,
	FUEL_BLAST_RADIUS,
	HEALTH_PER_STAT,
	HULL_UPGRADE_POINTS,
	MAX_DROPS,
	MAX_MINES,
	MINE_ARM_MS,
	MINE_BLAST_RADIUS,
	MINE_DAMAGE,
	MINE_LIFE_MS,
	MINE_RELOAD_MS,
	MINE_TRIGGER_RADIUS,
	MOVE_PER_STAT,
	OVERDRIVE_MS,
	OVERDRIVE_RELOAD,
	PLAYER_TEAM,
	RAM_EVENT_MS,
	RAM_PER_STAT,
	RAM_SLOW_FACTOR,
	RAM_SLOW_MS,
	REGEN_DELAY_MS,
	REGEN_PER_STAT,
	RELOAD_PER_STAT,
	SHAPE_KINDS,
	SHAPE_MIN_PLAYER_DISTANCE,
	SHAPE_ORDER,
	SOLO_TEAM,
	STAT_IDS,
	STREAK_MS,
	defaultStatCaps,
	ZONE_MARGIN,
	ZONE_RADIUS,
	ZONE_SHAPE_SHARE,
	ZONE_STRIKE_DAMAGE,
	ZONE_STRIKE_ENEMY_DAMAGE,
	ZONE_STRIKE_MS,
	enemyPower,
	enemyTierCap,
	maxEnemies,
	spawnIntervalMs,
	streakMultiplier,
	xpToNext,
	type AbilityId,
	type ArenaMode,
	type BotPersonality,
	type ClassId,
	type DropKindId,
	type EnemyKindId,
	type HullKind,
	type ShapeKindId,
	type StatCaps,
	type StatId,
	type Stats
} from './config';

// -- State -------------------------------------------------------------------------------------

export interface Bullet {
	id: number;
	owner: 'player' | 'enemy';
	/** The faction that fired it; a bullet only hurts tanks of another faction */
	team: number;
	x: number;
	y: number;
	vx: number;
	vy: number;
	radius: number;
	damage: number;
	/** Hit points left; each impact costs some, and at zero the shell is gone */
	hp: number;
	lifeMs: number;
	/** Radius of the hit's explosion; 0 for a plain bullet */
	splash: number;
	/** Drawn as a rocket with a smoke trail */
	rocket: boolean;
	/** The squad mate who fired it, in a shared match; unset for this device's own player */
	by?: string;
}

export interface Shape {
	id: number;
	kind: ShapeKindId;
	x: number;
	y: number;
	vx: number;
	vy: number;
	hp: number;
	maxHp: number;
	radius: number;
	rotation: number;
	spin: number;
	flashMs: number;
}

export interface Enemy {
	id: number;
	kind: EnemyKindId;
	/** Its faction: unique per hull in free-for-all, 0 or 1 in team deathmatch */
	team: number;
	x: number;
	y: number;
	/** Hull facing, kept in step with the movement */
	angle: number;
	/** Gun facing, toward the player */
	turret: number;
	hp: number;
	maxHp: number;
	radius: number;
	cooldownMs: number;
	/** Strafing direction around the player, flipped now and then */
	strafe: 1 | -1;
	strafeMs: number;
	flashMs: number;
	/** Pinned by a ramming hull, moving slowly while it lasts */
	slowMs: number;
	/** How this crew fights */
	personality: BotPersonality;
	/** Fades in for a moment after spawning; it cannot hurt or be hurt meanwhile */
	spawnMs: number;
}

export interface PlayerState {
	x: number;
	y: number;
	angle: number;
	turret: number;
	hp: number;
	maxHp: number;
	radius: number;
	level: number;
	xp: number;
	xpNext: number;
	statPoints: number;
	stats: Stats;
	classId: ClassId;
	/** Upgrades already taken: 0 means the start hull */
	classTier: number;
	cooldownMs: number;
	/** Time of the last hit, for the regeneration delay */
	lastHitMs: number;
	flashMs: number;
	/** How long the hull has stood still, for camouflage */
	stillMs: number;
	/** Countdown to the next ram hit announcement */
	ramEventMs: number;
	/** Ram damage piled up since the last announcement */
	ramBuildup: number;
	/** Countdown until the hull's ability is ready again */
	abilityMs: number;
	/** What is running right now, each with the time it has left */
	dashMs: number;
	shieldMs: number;
	smokeMs: number;
	overdriveMs: number;
	/** Kills in quick succession, and the time left to add another */
	streak: number;
	streakMs: number;
}

/** A supply crate from the sky */
export interface Drop {
	id: number;
	kind: DropKindId;
	x: number;
	y: number;
	/** Time left under the parachute */
	fallMs: number;
	lifeMs: number;
}

/** A mine the player laid; it explodes when a hostile hull drives over it */
export interface Mine {
	id: number;
	team: number;
	x: number;
	y: number;
	/** Time left before it can explode */
	armMs: number;
	lifeMs: number;
	damage: number;
	/** The squad mate who laid it, in a shared match; unset for this device's own player */
	by?: string;
}

/**
 * A squad mate's tank in a shared match. Each player drives their own tank on their own device;
 * here it is a target for the AI, a friend for everyone else, and its shells and mines are real.
 * Positions arrive a dozen times a second and are smoothed toward (tx, ty).
 */
export interface Ally {
	id: string;
	name: string;
	x: number;
	y: number;
	angle: number;
	turret: number;
	radius: number;
	hp: number;
	maxHp: number;
	level: number;
	classId: ClassId;
	/** Hidden from the AI while it stands still in a camo hull */
	camo: boolean;
	/** Behind a shield right now; their own device blocks the damage, here it is only drawn */
	shield: boolean;
	/** Damage per second it grinds into a hull it touches */
	ramDps: number;
	/** The last reported position and the motion since, for smoothing */
	tx: number;
	ty: number;
	vx: number;
	vy: number;
	/** When the last report arrived, in arena time */
	atMs: number;
}

/** A team's home ground in team deathmatch, guarded by its own missiles */
export interface SpawnZone {
	team: number;
	x: number;
	y: number;
	radius: number;
}

export interface ArenaState {
	timeMs: number;
	mode: ArenaMode;
	/** The player's faction: solo in free-for-all, blue (0) in team deathmatch */
	playerTeam: number;
	/** Next faction number handed out in free-for-all */
	nextTeam: number;
	/** Kills of the blue and red team, kept in team deathmatch only */
	teamScores: [number, number];
	/** How many points each stat may hold; raised with Fake News */
	statCaps: StatCaps;
	/** Home zones of both teams; empty outside team deathmatch */
	zones: SpawnZone[];
	/** Countdown to the next strike of each zone's guard */
	zoneStrikeMs: [number, number];
	player: PlayerState;
	/** Squad mates in a shared match */
	allies: Ally[];
	/**
	 * A shared match: the world keeps running when this player falls or picks a hull, because
	 * squad mates are still in it
	 */
	persist: boolean;
	enemies: Enemy[];
	bullets: Bullet[];
	mines: Mine[];
	shapes: Shape[];
	drops: Drop[];
	dropTimerMs: number;
	/** Countdown to the next boss tank */
	bossTimerMs: number;
	nextId: number;
	spawnTimerMs: number;
	kills: number;
	/** XP earned in the run, which is the score */
	score: number;
	/** Hulls waiting for the player's pick; the arena is frozen while it is not null */
	choice: ClassId[] | null;
	status: 'playing' | 'over';
}

export interface ArenaInput {
	/** Movement direction, length 0 to 1 */
	moveX: number;
	moveY: number;
	/** Aim direction; a zero vector keeps the turret where it was */
	aimX: number;
	aimY: number;
	/** The hull's ability was asked for this step */
	ability?: boolean;
}

export const NO_INPUT: ArenaInput = { moveX: 0, moveY: 0, aimX: 0, aimY: 0 };

export type ArenaEvent =
	| { type: 'shot'; x: number; y: number; angle: number; classId: ClassId; heavy: boolean }
	/** `damage` is set when it was this player's own shell */
	| { type: 'hit'; x: number; y: number; damage?: number }
	| { type: 'shape-destroyed'; kind: ShapeKindId; x: number; y: number; xp: number }
	| {
			type: 'enemy-destroyed';
			kind: EnemyKindId;
			x: number;
			y: number;
			xp: number;
			byPlayer: boolean;
	  }
	| { type: 'player-hit'; damage: number; x: number; y: number }
	| { type: 'player-died'; x: number; y: number }
	/** A hit the shield swallowed */
	| { type: 'blocked'; x: number; y: number }
	| { type: 'ability'; id: AbilityId; x: number; y: number }
	| { type: 'streak'; count: number }
	| { type: 'fuel-blast'; x: number; y: number }
	| { type: 'pickup'; id: number; kind: DropKindId; x: number; y: number }
	| { type: 'level-up'; level: number }
	| { type: 'class-choice'; options: ClassId[] }
	| { type: 'spawn'; kind: EnemyKindId; x: number; y: number }
	| { type: 'kamikaze'; x: number; y: number; damage: number }
	| { type: 'zone-strike'; zone: number; x: number; y: number; angle: number; onPlayer: boolean }
	| { type: 'ram'; x: number; y: number; damage: number }
	| { type: 'mine-laid'; x: number; y: number }
	| { type: 'mine-exploded'; x: number; y: number }
	/** A squad mate's tank was hit; their own device applies it */
	| { type: 'ally-hit'; id: string; damage: number; x: number; y: number }
	/** A squad mate's shell or mine destroyed something; the XP is theirs */
	| { type: 'ally-score'; id: string; xp: number; kill: boolean };

// -- Small helpers -----------------------------------------------------------------------------

const TAU = Math.PI * 2;

export function clamp(value: number, min: number, max: number): number {
	return value < min ? min : value > max ? max : value;
}

export function distance(ax: number, ay: number, bx: number, by: number): number {
	return Math.hypot(ax - bx, ay - by);
}

/** Turns an angle toward another by at most step radians, the short way around */
export function turnToward(from: number, to: number, step: number): number {
	const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
	return from + clamp(delta, -step, step);
}

function overlaps(ax: number, ay: number, ar: number, bx: number, by: number, br: number): boolean {
	const dx = ax - bx;
	const dy = ay - by;
	const reach = ar + br;
	return dx * dx + dy * dy <= reach * reach;
}

/** A point inside the walls, at least `minDistance` from the player */
function randomPoint(
	random: Random,
	playerX: number,
	playerY: number,
	minDistance: number,
	radius: number
): { x: number; y: number } {
	const low = ARENA_WALL + radius;
	const high = ARENA_SIZE - ARENA_WALL - radius;
	for (let attempt = 0; attempt < 12; attempt++) {
		const x = low + random() * (high - low);
		const y = low + random() * (high - low);
		if (distance(x, y, playerX, playerY) >= minDistance) return { x, y };
	}
	return {
		x: clamp(playerX + (random() < 0.5 ? -1 : 1) * minDistance, low, high),
		y: clamp(playerY, low, high)
	};
}

export function emptyStats(): Stats {
	return {
		damage: 0,
		reload: 0,
		bulletSpeed: 0,
		bulletHealth: 0,
		health: 0,
		regen: 0,
		speed: 0,
		ram: 0
	};
}

// -- Derived player numbers --------------------------------------------------------------------

const klass = (state: ArenaState) => CLASSES[state.player.classId];

export function playerMaxHp(state: ArenaState): number {
	const c = klass(state);
	return Math.round(BASE_MAX_HP * c.hpMul * (1 + HEALTH_PER_STAT * state.player.stats.health));
}

export function playerMoveSpeed(state: ArenaState): number {
	const c = klass(state);
	return BASE_MOVE_SPEED * c.speedMul * (1 + MOVE_PER_STAT * state.player.stats.speed);
}

export function playerReloadMs(state: ArenaState): number {
	const c = klass(state);
	return (
		BASE_RELOAD_MS *
		c.reloadMul *
		Math.max(0.35, 1 - RELOAD_PER_STAT * state.player.stats.reload) *
		(state.player.overdriveMs > 0 ? OVERDRIVE_RELOAD : 1)
	);
}

export function playerBulletDamage(state: ArenaState): number {
	const c = klass(state);
	return BASE_BULLET_DAMAGE * c.damageMul * (1 + DAMAGE_PER_STAT * state.player.stats.damage);
}

export function playerBulletSpeed(state: ArenaState): number {
	const c = klass(state);
	return (
		BASE_BULLET_SPEED *
		c.bulletSpeedMul *
		(1 + BULLET_SPEED_PER_STAT * state.player.stats.bulletSpeed)
	);
}

export function playerBulletRadius(state: ArenaState): number {
	return BASE_BULLET_RADIUS * klass(state).bulletRadiusMul;
}

export function playerRegenPerSec(state: ArenaState): number {
	return BASE_REGEN_PER_SEC + state.player.stats.regen * REGEN_PER_STAT;
}

/** Hit points of the player's shells: how much punishment one can take before it breaks */
export function playerBulletHp(state: ArenaState): number {
	return BASE_BULLET_HP * (1 + BULLET_HEALTH_PER_STAT * state.player.stats.bulletHealth);
}

/** Damage per second the player's hull grinds into a tank it rams */
export function playerRamDps(state: ArenaState): number {
	return (
		(BASE_RAM_DPS + state.player.stats.ram * RAM_PER_STAT) *
		(CLASSES[state.player.classId].ramMul ?? 1) *
		(state.player.dashMs > 0 ? DASH_RAM : 1)
	);
}

/** True in a smoke screen, or when a camo hull has stood still long enough: the AI looks past it */
export function isPlayerCamo(state: ArenaState): boolean {
	if (state.player.smokeMs > 0) return state.player.hp > 0;
	return (
		(CLASSES[state.player.classId].camo ?? false) &&
		state.player.stillMs >= CAMO_STILL_MS &&
		state.player.hp > 0
	);
}

export function playerHullKind(state: ArenaState): HullKind {
	return klass(state).hull;
}

/** Direction to the closest hostile, for a touch player without an aim stick */
export function nearestEnemyAngle(state: ArenaState): number {
	let best = Number.POSITIVE_INFINITY;
	let angle = state.player.turret;
	for (const enemy of state.enemies) {
		if (enemy.team === state.playerTeam) continue;
		const d = distance(enemy.x, enemy.y, state.player.x, state.player.y);
		if (d < best) {
			best = d;
			angle = Math.atan2(enemy.y - state.player.y, enemy.x - state.player.x);
		}
	}
	return angle;
}

// -- Creation ----------------------------------------------------------------------------------

function makeShape(
	state: ArenaState,
	kind: ShapeKindId,
	x: number,
	y: number,
	random: Random
): Shape {
	const def = SHAPE_KINDS[kind];
	const angle = random() * TAU;
	const speed = def.drift * (0.5 + random() * 0.5);
	return {
		id: state.nextId++,
		kind,
		x,
		y,
		vx: Math.cos(angle) * speed,
		vy: Math.sin(angle) * speed,
		hp: def.hp,
		maxHp: def.hp,
		radius: def.radius,
		rotation: random() * TAU,
		spin: (random() < 0.5 ? -1 : 1) * def.spin,
		flashMs: 0
	};
}

function spawnShape(state: ArenaState, kind: ShapeKindId, random: Random): void {
	const def = SHAPE_KINDS[kind];
	let point: { x: number; y: number } | null = null;
	// Team deathmatch: some of the harvest grows inside the guarded spawn zones
	if (state.zones.length > 0 && random() < ZONE_SHAPE_SHARE) {
		const zone = state.zones[Math.floor(random() * state.zones.length)];
		for (let attempt = 0; attempt < 8 && !point; attempt++) {
			const angle = random() * TAU;
			const reach = Math.sqrt(random()) * Math.max(10, zone.radius - def.radius - 10);
			const x = zone.x + Math.cos(angle) * reach;
			const y = zone.y + Math.sin(angle) * reach;
			if (distance(x, y, state.player.x, state.player.y) >= SHAPE_MIN_PLAYER_DISTANCE) {
				point = { x, y };
			}
		}
	}
	point ??= randomPoint(
		random,
		state.player.x,
		state.player.y,
		SHAPE_MIN_PLAYER_DISTANCE,
		def.radius
	);
	state.shapes.push(makeShape(state, kind, point.x, point.y, random));
}

function makeEnemy(
	state: ArenaState,
	kind: EnemyKindId,
	team: number,
	x: number,
	y: number,
	random: Random
): Enemy {
	const def = ENEMY_KINDS[kind];
	const power = enemyPower(state.player.level);
	const hp = Math.round(def.hp * power);
	return {
		id: state.nextId++,
		kind,
		team,
		x,
		y,
		angle: Math.atan2(state.player.y - y, state.player.x - x),
		turret: Math.atan2(state.player.y - y, state.player.x - x),
		hp,
		maxHp: hp,
		radius: def.radius,
		cooldownMs: def.reloadMs * (0.3 + random() * 0.7),
		strafe: random() < 0.5 ? -1 : 1,
		strafeMs: 800 + random() * 900,
		flashMs: 0,
		slowMs: 0,
		personality: BOT_PERSONALITIES[Math.floor(random() * BOT_PERSONALITIES.length)],
		spawnMs: 700
	};
}

/**
 * The faction a new hull joins. Free-for-all hands every hull its own, so they all fight each
 * other; team deathmatch keeps the player's team a little outnumbered.
 */
function pickTeam(state: ArenaState): number {
	if (state.mode === 'ffa') return state.nextTeam++;
	const blue = state.enemies.filter((enemy) => enemy.team === PLAYER_TEAM).length + 1;
	const red = state.enemies.filter((enemy) => enemy.team !== PLAYER_TEAM).length;
	return red >= blue + 1 ? PLAYER_TEAM : 1 - PLAYER_TEAM;
}

/** Adds one enemy of an unlocked kind somewhere off the player's shoulder */
function spawnEnemy(state: ArenaState, random: Random): ArenaEvent | null {
	const cap = enemyTierCap(state.player.level);
	const kinds = ENEMY_ORDER.filter((id) => ENEMY_KINDS[id].tier <= cap && !ENEMY_KINDS[id].boss);
	if (kinds.length === 0) return null;
	return placeEnemy(state, kinds[Math.floor(random() * kinds.length)], pickTeam(state), random);
}

/** Rolls one hull of the given kind onto the field */
function placeEnemy(
	state: ArenaState,
	kind: EnemyKindId,
	team: number,
	random: Random
): ArenaEvent {
	const margin = ARENA_WALL + ENEMY_KINDS[kind].radius + 8;
	let x: number;
	let y: number;
	const zone = state.zones.find((candidate) => candidate.team === team);
	if (zone) {
		// Team deathmatch: each side rolls out of its own spawn zone
		const angle = random() * TAU;
		const reach = Math.sqrt(random()) * Math.max(20, zone.radius - ENEMY_KINDS[kind].radius - 20);
		x = clamp(zone.x + Math.cos(angle) * reach, margin, ARENA_SIZE - margin);
		y = clamp(zone.y + Math.sin(angle) * reach, margin, ARENA_SIZE - margin);
	} else {
		const angle = random() * TAU;
		const dist = ENEMY_SPAWN_NEAR + random() * (ENEMY_SPAWN_FAR - ENEMY_SPAWN_NEAR);
		x = clamp(state.player.x + Math.cos(angle) * dist, margin, ARENA_SIZE - margin);
		y = clamp(state.player.y + Math.sin(angle) * dist, margin, ARENA_SIZE - margin);
	}
	const enemy = makeEnemy(state, kind, team, x, y, random);
	state.enemies.push(enemy);
	return { type: 'spawn', kind, x, y };
}

/** A new start hull at (x, y) */
function freshPlayer(x: number, y: number): PlayerState {
	return {
		x,
		y,
		angle: -Math.PI / 2,
		turret: -Math.PI / 2,
		hp: BASE_MAX_HP,
		maxHp: BASE_MAX_HP,
		radius: CLASSES.scout.radius,
		level: 1,
		xp: 0,
		xpNext: xpToNext(1),
		statPoints: 0,
		stats: emptyStats(),
		classId: 'scout',
		classTier: 0,
		cooldownMs: 0,
		lastHitMs: -REGEN_DELAY_MS,
		flashMs: 0,
		stillMs: 0,
		ramEventMs: 0,
		ramBuildup: 0,
		abilityMs: 0,
		dashMs: 0,
		shieldMs: 0,
		smokeMs: 0,
		overdriveMs: 0,
		streak: 0,
		streakMs: 0
	};
}

/** Where a player rolls in: their team's home zone in team deathmatch, else the middle */
export function homeOf(state: ArenaState): { x: number; y: number } {
	const zone = state.zones.find((candidate) => candidate.team === state.playerTeam);
	return zone ?? { x: ARENA_SIZE / 2, y: ARENA_SIZE / 2 };
}

/** How far from home a squad mate's hull starts, so hulls never spawn on top of each other */
export const MATE_SPAWN_SPREAD = 110;

/** Moves the player's hull off the home spot in the given direction (radians) */
export function spreadFromHome(state: ArenaState, angle: number): void {
	const home = homeOf(state);
	const margin = state.player.radius + 10;
	const clamp = (value: number) => Math.min(ARENA_SIZE - margin, Math.max(margin, value));
	state.player.x = clamp(home.x + Math.cos(angle) * MATE_SPAWN_SPREAD);
	state.player.y = clamp(home.y + Math.sin(angle) * MATE_SPAWN_SPREAD);
}

/**
 * Puts a fresh start hull back into a shared match after the player fell: the world, the mates
 * and the score tally stay, the player starts over at home.
 */
export function respawnPlayer(state: ArenaState, angle?: number): void {
	const home = homeOf(state);
	state.player = freshPlayer(home.x, home.y);
	if (angle !== undefined) spreadFromHome(state, angle);
	state.choice = null;
	state.kills = 0;
	state.score = 0;
	state.status = 'playing';
}

export function createGame(
	random: Random,
	mode: ArenaMode = 'ffa',
	statCaps: StatCaps = defaultStatCaps()
): ArenaState {
	const center = ARENA_SIZE / 2;
	const zones: SpawnZone[] =
		mode === 'tdm'
			? [
					{
						team: PLAYER_TEAM,
						x: ARENA_WALL + ZONE_MARGIN + ZONE_RADIUS,
						y: center,
						radius: ZONE_RADIUS
					},
					{
						team: 1 - PLAYER_TEAM,
						x: ARENA_SIZE - ARENA_WALL - ZONE_MARGIN - ZONE_RADIUS,
						y: center,
						radius: ZONE_RADIUS
					}
				]
			: [];
	const home = zones[0] ?? { x: center, y: center };
	const state: ArenaState = {
		timeMs: 0,
		mode,
		playerTeam: mode === 'tdm' ? PLAYER_TEAM : SOLO_TEAM,
		nextTeam: 0,
		teamScores: [0, 0],
		statCaps,
		zones,
		zoneStrikeMs: [ZONE_STRIKE_MS, ZONE_STRIKE_MS],
		player: freshPlayer(home.x, home.y),
		allies: [],
		persist: false,
		enemies: [],
		bullets: [],
		mines: [],
		shapes: [],
		drops: [],
		dropTimerMs: DROP_FIRST_MS,
		bossTimerMs: BOSS_EVERY_MS,
		nextId: 1,
		spawnTimerMs: 900,
		kills: 0,
		score: 0,
		choice: null,
		status: 'playing'
	};
	for (const kind of SHAPE_ORDER) {
		for (let i = 0; i < SHAPE_KINDS[kind].count; i++) spawnShape(state, kind, random);
	}
	spawnEnemy(state, random);
	if (mode === 'tdm') spawnEnemy(state, random);
	return state;
}

// -- Progression -------------------------------------------------------------------------------

function maybeOfferChoice(state: ArenaState, events: ArenaEvent[]): void {
	const player = state.player;
	if (state.choice || player.classTier >= 2) return;
	const needed = CLASS_LEVELS[player.classTier];
	if (player.level < needed) return;
	const options = CLASS_ORDER.filter((id) => CLASSES[id].parent === player.classId);
	if (options.length === 0) {
		player.classTier += 1;
		return;
	}
	state.choice = options;
	events.push({ type: 'class-choice', options });
}

function awardXp(state: ArenaState, amount: number, events: ArenaEvent[]): void {
	if (amount <= 0) return;
	const player = state.player;
	player.xp += amount;
	state.score += amount;
	while (player.xp >= player.xpNext) {
		player.xp -= player.xpNext;
		player.level += 1;
		player.statPoints += 1;
		player.xpNext = xpToNext(player.level);
		player.maxHp = playerMaxHp(state);
		player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.15);
		events.push({ type: 'level-up', level: player.level });
		maybeOfferChoice(state, events);
	}
}

/** Adds XP from outside the arena (a field bonus) and returns what it caused */
export function grantXp(state: ArenaState, amount: number): ArenaEvent[] {
	const events: ArenaEvent[] = [];
	awardXp(state, amount, events);
	return events;
}

/** Spends one stat point; false when there is none left or the stat is full */
export function spendStat(state: ArenaState, stat: StatId): boolean {
	const player = state.player;
	if (!STAT_IDS.includes(stat)) return false;
	if (player.statPoints <= 0 || player.stats[stat] >= state.statCaps[stat]) return false;
	const before = player.maxHp;
	player.stats[stat] += 1;
	player.statPoints -= 1;
	if (stat === 'health') {
		player.maxHp = playerMaxHp(state);
		player.hp += player.maxHp - before;
	}
	return true;
}

/** Picks one of the offered hulls; false when it was not on offer */
export function applyClassChoice(state: ArenaState, id: ClassId): boolean {
	if (!state.choice || !state.choice.includes(id)) return false;
	const player = state.player;
	player.classId = id;
	player.classTier += 1;
	player.radius = CLASSES[id].radius;
	player.maxHp = playerMaxHp(state);
	player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.4);
	// A salvaged hull comes with a handful of points to fit out its new guns
	player.statPoints += HULL_UPGRADE_POINTS;
	state.choice = null;
	maybeOfferChoice(state, []);
	return true;
}

// -- Damage ------------------------------------------------------------------------------------

/** One more kill of this player's: keeps the streak going and returns the XP it is worth */
export function countKill(state: ArenaState, xp: number, events: ArenaEvent[]): number {
	const player = state.player;
	state.kills += 1;
	player.streak = player.streakMs > 0 ? player.streak + 1 : 1;
	player.streakMs = STREAK_MS;
	if (player.streak > 1) events.push({ type: 'streak', count: player.streak });
	return Math.round(xp * streakMultiplier(player.streak));
}

/** A destroyed boss pays everyone in the match, whoever fired the last shell, and leaves crates */
function bossDown(
	state: ArenaState,
	boss: Enemy,
	by: string | undefined,
	byPlayer: boolean,
	events: ArenaEvent[]
): void {
	const { xp } = ENEMY_KINDS[boss.kind];
	for (const ally of state.allies) {
		if (ally.id !== by && ally.hp > 0) {
			events.push({ type: 'ally-score', id: ally.id, xp, kill: false });
		}
	}
	if ((by !== undefined || !byPlayer) && state.player.hp > 0) awardXp(state, xp, events);
	for (let i = 0; i < BOSS_DROPS; i++) {
		const angle = (i / BOSS_DROPS) * TAU + boss.angle;
		addDrop(
			state,
			DROP_ORDER[i % DROP_ORDER.length],
			boss.x + Math.cos(angle) * 60,
			boss.y + Math.sin(angle) * 60
		);
	}
}

function damageEnemy(
	state: ArenaState,
	enemy: Enemy,
	damage: number,
	events: ArenaEvent[],
	byPlayer: boolean,
	team: number | null,
	by?: string
): boolean {
	// Already gone: a chain of blasts can reach the same hull twice
	if (enemy.hp <= 0) return false;
	enemy.hp -= damage;
	enemy.flashMs = 90;
	if (enemy.hp > 0) return false;
	const def = ENEMY_KINDS[enemy.kind];
	let xp = def.xp;
	state.enemies = state.enemies.filter((other) => other.id !== enemy.id);
	if (by !== undefined) {
		events.push({ type: 'ally-score', id: by, xp: def.xp, kill: true });
	} else if (byPlayer) {
		xp = countKill(state, def.xp, events);
		awardXp(state, xp, events);
	}
	if (def.boss) bossDown(state, enemy, by, byPlayer, events);
	if (state.mode === 'tdm' && (team === 0 || team === 1)) state.teamScores[team] += 1;
	events.push({
		type: 'enemy-destroyed',
		kind: enemy.kind,
		x: enemy.x,
		y: enemy.y,
		xp,
		byPlayer: byPlayer && by === undefined
	});
	return true;
}

function damageShape(
	state: ArenaState,
	shape: Shape,
	damage: number,
	byPlayer: boolean,
	events: ArenaEvent[],
	by?: string
): boolean {
	if (shape.hp <= 0) return false;
	shape.hp -= damage;
	shape.flashMs = 90;
	if (shape.hp > 0) return false;
	state.shapes = state.shapes.filter((other) => other.id !== shape.id);
	const def = SHAPE_KINDS[shape.kind];
	if (by !== undefined) {
		events.push({ type: 'ally-score', id: by, xp: def.xp, kill: false });
	} else if (byPlayer) {
		awardXp(state, def.xp, events);
		events.push({ type: 'shape-destroyed', kind: shape.kind, x: shape.x, y: shape.y, xp: def.xp });
	}
	if (shape.kind === 'fuel') {
		events.push({ type: 'fuel-blast', x: shape.x, y: shape.y });
		explode(
			state,
			shape.x,
			shape.y,
			FUEL_BLAST_RADIUS,
			FUEL_BLAST_DAMAGE,
			events,
			byPlayer,
			byPlayer || by !== undefined ? state.playerTeam : null,
			by
		);
	}
	return true;
}

/** Splash of a heavy shell: nearby enemies take it fully, shapes at half */
function explode(
	state: ArenaState,
	x: number,
	y: number,
	radius: number,
	damage: number,
	events: ArenaEvent[],
	byPlayer: boolean,
	team: number | null,
	by?: string
): void {
	for (const enemy of [...state.enemies]) {
		if (team !== null && enemy.team === team) continue;
		if (distance(enemy.x, enemy.y, x, y) <= radius + enemy.radius) {
			damageEnemy(state, enemy, damage, events, byPlayer, team, by);
		}
	}
	for (const shape of [...state.shapes]) {
		if (distance(shape.x, shape.y, x, y) <= radius + shape.radius) {
			damageShape(state, shape, damage * 0.5, byPlayer, events, by);
		}
	}
}

function hurtPlayer(state: ArenaState, damage: number, events: ArenaEvent[]): void {
	const player = state.player;
	if (player.hp <= 0) return;
	if (player.shieldMs > 0) {
		events.push({ type: 'blocked', x: player.x, y: player.y });
		return;
	}
	player.hp -= damage;
	player.lastHitMs = state.timeMs;
	player.flashMs = 110;
	player.stillMs = 0;
	events.push({ type: 'player-hit', damage, x: player.x, y: player.y });
	if (player.hp <= 0) {
		player.hp = 0;
		// In a shared match the world goes on for the squad; the store ends this player's run
		if (!state.persist) state.status = 'over';
		events.push({ type: 'player-died', x: player.x, y: player.y });
	}
}

/** Damage from outside the local rules: a hit the match's keeper saw on this player's tank */
export function damagePlayer(state: ArenaState, damage: number): ArenaEvent[] {
	const events: ArenaEvent[] = [];
	if (damage > 0) hurtPlayer(state, damage, events);
	return events;
}

function hurtAlly(state: ArenaState, ally: Ally, damage: number, events: ArenaEvent[]): void {
	if (ally.hp <= 0 || damage <= 0) return;
	events.push({ type: 'ally-hit', id: ally.id, damage, x: ally.x, y: ally.y });
}

/** True while this player's tank is on the field (a shared match goes on after it falls) */
export function playerAlive(state: ArenaState): boolean {
	return state.player.hp > 0;
}

// -- One fixed step ----------------------------------------------------------------------------

/** Fires the hull's ability; false while it is still cooling down */
function startAbility(state: ArenaState, events: ArenaEvent[]): boolean {
	const player = state.player;
	if (player.abilityMs > 0 || player.hp <= 0) return false;
	const { ability } = klass(state);
	const { cooldownMs, durationMs } = ABILITIES[ability];
	player.abilityMs = cooldownMs;
	switch (ability) {
		case 'dash':
			player.dashMs = durationMs;
			break;
		case 'shield':
			player.shieldMs = Math.max(player.shieldMs, durationMs);
			break;
		case 'smoke':
			player.smokeMs = durationMs;
			break;
		case 'barrage':
			for (let i = 0; i < BARRAGE_SHELLS; i++) {
				const angle = player.turret + (i / BARRAGE_SHELLS) * TAU;
				const reach = player.radius + 6;
				state.bullets.push({
					id: state.nextId++,
					owner: 'player',
					team: state.playerTeam,
					x: player.x + Math.cos(angle) * reach,
					y: player.y + Math.sin(angle) * reach,
					vx: Math.cos(angle) * BASE_BULLET_SPEED,
					vy: Math.sin(angle) * BASE_BULLET_SPEED,
					radius: BASE_BULLET_RADIUS,
					damage: BASE_BULLET_DAMAGE * BARRAGE_DAMAGE * (1 + DAMAGE_PER_STAT * player.stats.damage),
					hp: playerBulletHp(state),
					lifeMs: BASE_BULLET_LIFE_MS,
					splash: 0,
					rocket: true
				});
			}
			break;
	}
	events.push({ type: 'ability', id: ability, x: player.x, y: player.y });
	return true;
}

// -- Supply drops --------------------------------------------------------------------------------

function addDrop(state: ArenaState, kind: DropKindId, x: number, y: number): void {
	const margin = ARENA_WALL + DROP_RADIUS + 6;
	state.drops.push({
		id: state.nextId++,
		kind,
		x: clamp(x, margin, ARENA_SIZE - margin),
		y: clamp(y, margin, ARENA_SIZE - margin),
		fallMs: DROP_FALL_MS,
		lifeMs: DROP_LIFE_MS
	});
}

/** Lets the crates float down and expire */
export function ageDrops(state: ArenaState, dtMs: number): void {
	for (const drop of state.drops) {
		drop.fallMs = Math.max(0, drop.fallMs - dtMs);
		drop.lifeMs -= dtMs;
	}
	state.drops = state.drops.filter((drop) => drop.lifeMs > 0);
}

/** This player takes every crate their hull touches; each device decides that for its own tank */
export function takeDrops(state: ArenaState, events: ArenaEvent[]): void {
	const player = state.player;
	if (player.hp <= 0) return;
	for (const drop of [...state.drops]) {
		if (drop.fallMs > 0) continue;
		if (!overlaps(drop.x, drop.y, DROP_RADIUS, player.x, player.y, player.radius)) continue;
		removeDrop(state, drop.id);
		switch (drop.kind) {
			case 'repair':
				player.hp = Math.min(player.maxHp, player.hp + player.maxHp * DROP_REPAIR);
				break;
			case 'overdrive':
				player.overdriveMs = OVERDRIVE_MS;
				break;
			case 'shield':
				player.shieldMs = Math.max(player.shieldMs, DROP_SHIELD_MS);
				break;
		}
		events.push({ type: 'pickup', id: drop.id, kind: drop.kind, x: drop.x, y: drop.y });
	}
}

/** A mate took this crate */
export function removeDrop(state: ArenaState, id: number): void {
	state.drops = state.drops.filter((drop) => drop.id !== id);
}

function stepDrops(state: ArenaState, random: Random, dtMs: number, events: ArenaEvent[]): void {
	ageDrops(state, dtMs);
	takeDrops(state, events);
	state.dropTimerMs -= dtMs;
	if (state.dropTimerMs > 0) return;
	state.dropTimerMs = DROP_EVERY_MS;
	if (state.drops.length >= MAX_DROPS) return;
	const tanks = [state.player, ...state.allies].filter((tank) => tank.hp > 0);
	if (tanks.length === 0) return;
	const near = tanks[Math.floor(random() * tanks.length)];
	const angle = random() * TAU;
	const reach = DROP_NEAR + random() * (DROP_FAR - DROP_NEAR);
	addDrop(
		state,
		DROP_ORDER[Math.floor(random() * DROP_ORDER.length)],
		near.x + Math.cos(angle) * reach,
		near.y + Math.sin(angle) * reach
	);
}

/** Sends in the boss tank when its time has come and the last one is gone */
function stepBoss(state: ArenaState, random: Random, dtMs: number, events: ArenaEvent[]): void {
	const level = Math.max(state.player.level, ...state.allies.map((ally) => ally.level));
	if (level < BOSS_MIN_LEVEL) return;
	if (state.enemies.some((enemy) => ENEMY_KINDS[enemy.kind].boss)) return;
	state.bossTimerMs -= dtMs;
	if (state.bossTimerMs > 0) return;
	state.bossTimerMs = BOSS_EVERY_MS;
	// Always against the players: red in team deathmatch, its own side otherwise
	const team = state.mode === 'tdm' ? 1 - PLAYER_TEAM : state.nextTeam++;
	events.push(placeEnemy(state, 'mammoth', team, random));
}

export function stepPlayer(
	state: ArenaState,
	input: ArenaInput,
	dtMs: number,
	events: ArenaEvent[]
): void {
	const player = state.player;
	if (player.hp <= 0) return;
	const dt = dtMs / 1000;
	player.abilityMs = Math.max(0, player.abilityMs - dtMs);
	player.dashMs = Math.max(0, player.dashMs - dtMs);
	player.shieldMs = Math.max(0, player.shieldMs - dtMs);
	player.smokeMs = Math.max(0, player.smokeMs - dtMs);
	player.overdriveMs = Math.max(0, player.overdriveMs - dtMs);
	player.streakMs = Math.max(0, player.streakMs - dtMs);
	if (player.streakMs === 0) player.streak = 0;
	if (input.ability) startAbility(state, events);

	let { moveX, moveY } = input;
	let length = Math.hypot(moveX, moveY);
	if (player.dashMs > 0 && length < 0.05) {
		// A dash without a direction goes where the hull points
		moveX = Math.cos(player.angle);
		moveY = Math.sin(player.angle);
		length = 1;
	}
	const scale = length > 1 || player.dashMs > 0 ? 1 / length : 1;
	const speed = playerMoveSpeed(state) * (player.dashMs > 0 ? DASH_SPEED : 1);
	const margin = ARENA_WALL + player.radius;
	player.x = clamp(player.x + moveX * scale * speed * dt, margin, ARENA_SIZE - margin);
	player.y = clamp(player.y + moveY * scale * speed * dt, margin, ARENA_SIZE - margin);
	player.stillMs = length > 0.05 ? 0 : player.stillMs + dtMs;
	if (length > 0.01) player.angle = Math.atan2(moveY, moveX);
	if (input.aimX !== 0 || input.aimY !== 0) player.turret = Math.atan2(input.aimY, input.aimX);

	// Regeneration after a quiet spell
	if (state.timeMs - player.lastHitMs >= REGEN_DELAY_MS && player.hp < player.maxHp) {
		player.hp = Math.min(player.maxHp, player.hp + playerRegenPerSec(state) * dt);
	}

	player.cooldownMs -= dtMs;
	player.flashMs = Math.max(0, player.flashMs - dtMs);
	player.ramEventMs = Math.max(0, player.ramEventMs - dtMs);
	if (player.cooldownMs > 0) return;

	const hull = klass(state);
	if (hull.laysMines) {
		dropMine(state, events);
		player.cooldownMs = MINE_RELOAD_MS * Math.max(0.35, 1 - RELOAD_PER_STAT * player.stats.reload);
		return;
	}
	const damage = playerBulletDamage(state);
	const speedOfBullet = playerBulletSpeed(state);
	const radius = playerBulletRadius(state);
	const muzzle = player.radius + hull.barrelLength;
	for (let barrel = 0; barrel < hull.barrels; barrel++) {
		const angle = player.turret + (barrel - (hull.barrels - 1) / 2) * hull.spread;
		const x = player.x + Math.cos(angle) * muzzle;
		const y = player.y + Math.sin(angle) * muzzle;
		state.bullets.push({
			id: state.nextId++,
			owner: 'player',
			team: state.playerTeam,
			x,
			y,
			vx: Math.cos(angle) * speedOfBullet,
			vy: Math.sin(angle) * speedOfBullet,
			radius,
			damage,
			hp: playerBulletHp(state),
			lifeMs: BASE_BULLET_LIFE_MS * hull.lifeMul,
			splash: hull.splash,
			rocket: hull.id === 'grad' || hull.id === 'msta' || hull.id === 't90'
		});
	}
	events.push({
		type: 'shot',
		x: player.x,
		y: player.y,
		angle: player.turret,
		classId: player.classId,
		heavy: hull.splash > 0
	});
	player.cooldownMs = playerReloadMs(state);
}

function stepBullets(state: ArenaState, dtMs: number, events: ArenaEvent[]): void {
	const dt = dtMs / 1000;
	for (const bullet of state.bullets) {
		bullet.x += bullet.vx * dt;
		bullet.y += bullet.vy * dt;
		bullet.lifeMs -= dtMs;
	}
	const margin = ARENA_WALL;
	state.bullets = state.bullets.filter((bullet) => {
		if (bullet.lifeMs <= 0) return false;
		return (
			bullet.x > margin &&
			bullet.x < ARENA_SIZE - margin &&
			bullet.y > margin &&
			bullet.y < ARENA_SIZE - margin
		);
	});

	for (const bullet of state.bullets) {
		if (bullet.owner === 'player') {
			const mine = bullet.by === undefined;
			let hit = false;
			for (let index = 0; index < state.enemies.length; index++) {
				const enemy = state.enemies[index];
				if (enemy.team === bullet.team) continue;
				if (!overlaps(bullet.x, bullet.y, bullet.radius, enemy.x, enemy.y, enemy.radius)) continue;
				hit = true;
				if (bullet.splash > 0) {
					explode(
						state,
						bullet.x,
						bullet.y,
						bullet.splash,
						bullet.damage,
						events,
						mine,
						bullet.team,
						bullet.by
					);
				} else {
					damageEnemy(state, enemy, bullet.damage, events, mine, bullet.team, bullet.by);
				}
				bullet.hp -= BULLET_HIT_COST;
				if (bullet.hp <= 0 || bullet.splash > 0) bullet.lifeMs = 0;
				break;
			}
			if (!hit) {
				for (let index = 0; index < state.shapes.length; index++) {
					const shape = state.shapes[index];
					if (!overlaps(bullet.x, bullet.y, bullet.radius, shape.x, shape.y, shape.radius))
						continue;
					hit = true;
					if (bullet.splash > 0) {
						explode(
							state,
							bullet.x,
							bullet.y,
							bullet.splash,
							bullet.damage,
							events,
							mine,
							bullet.team,
							bullet.by
						);
					} else {
						damageShape(state, shape, bullet.damage, mine, events, bullet.by);
					}
					bullet.hp -= BULLET_HIT_COST;
					if (bullet.hp <= 0 || bullet.splash > 0) bullet.lifeMs = 0;
					break;
				}
			}
			if (hit) {
				events.push({
					type: 'hit',
					x: bullet.x,
					y: bullet.y,
					...(mine ? { damage: bullet.damage } : {})
				});
			}
		} else {
			const player = state.player;
			if (
				bullet.team !== state.playerTeam &&
				player.hp > 0 &&
				overlaps(bullet.x, bullet.y, bullet.radius, player.x, player.y, player.radius)
			) {
				bullet.lifeMs = 0;
				hurtPlayer(state, bullet.damage, events);
				continue;
			}
			if (bullet.team !== state.playerTeam) {
				const ally = state.allies.find(
					(mate) =>
						mate.hp > 0 && overlaps(bullet.x, bullet.y, bullet.radius, mate.x, mate.y, mate.radius)
				);
				if (ally) {
					bullet.lifeMs = 0;
					hurtAlly(state, ally, bullet.damage, events);
					continue;
				}
			}
			// In a free-for-all the computer hulls are enemies to each other as well
			for (let index = 0; index < state.enemies.length; index++) {
				const enemy = state.enemies[index];
				if (enemy.team === bullet.team) continue;
				if (!overlaps(bullet.x, bullet.y, bullet.radius, enemy.x, enemy.y, enemy.radius)) continue;
				bullet.lifeMs = 0;
				damageEnemy(state, enemy, bullet.damage, events, false, bullet.team);
				break;
			}
		}
	}

	// Shells knock each other out: the tougher one survives with what is left
	for (let i = 0; i < state.bullets.length; i++) {
		const a = state.bullets[i];
		if (a.lifeMs <= 0) continue;
		for (let j = i + 1; j < state.bullets.length; j++) {
			const b = state.bullets[j];
			if (b.lifeMs <= 0 || a.team === b.team) continue;
			if (!overlaps(a.x, a.y, a.radius, b.x, b.y, b.radius)) continue;
			const lost = Math.min(a.hp, b.hp);
			a.hp -= lost;
			b.hp -= lost;
			if (a.hp <= 0) a.lifeMs = 0;
			if (b.hp <= 0) b.lifeMs = 0;
			events.push({ type: 'hit', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
			if (a.lifeMs <= 0) break;
		}
	}
	state.bullets = state.bullets.filter((bullet) => bullet.lifeMs > 0);
}

/** Drops a mine behind the hull, keeping at most MAX_MINES on the field */
function dropMine(state: ArenaState, events: ArenaEvent[]): void {
	const player = state.player;
	const back = player.angle + Math.PI;
	const margin = ARENA_WALL + 8;
	const mine: Mine = {
		id: state.nextId++,
		team: state.playerTeam,
		x: clamp(player.x + Math.cos(back) * (player.radius + 12), margin, ARENA_SIZE - margin),
		y: clamp(player.y + Math.sin(back) * (player.radius + 12), margin, ARENA_SIZE - margin),
		armMs: MINE_ARM_MS,
		lifeMs: MINE_LIFE_MS,
		damage: MINE_DAMAGE * klass(state).damageMul * (1 + DAMAGE_PER_STAT * player.stats.damage)
	};
	const own = state.mines.filter((entry) => entry.by === undefined);
	if (own.length >= MAX_MINES) state.mines = state.mines.filter((entry) => entry !== own[0]);
	state.mines.push(mine);
	events.push({ type: 'mine-laid', x: mine.x, y: mine.y });
}

function stepMines(state: ArenaState, dtMs: number, events: ArenaEvent[]): void {
	if (state.mines.length === 0) return;
	for (const mine of state.mines) {
		mine.armMs = Math.max(0, mine.armMs - dtMs);
		mine.lifeMs -= dtMs;
		if (mine.armMs > 0 || mine.lifeMs <= 0) continue;
		const victim = state.enemies.find(
			(enemy) =>
				enemy.team !== mine.team &&
				distance(enemy.x, enemy.y, mine.x, mine.y) <= MINE_TRIGGER_RADIUS + enemy.radius
		);
		if (!victim) continue;
		mine.lifeMs = 0;
		events.push({ type: 'mine-exploded', x: mine.x, y: mine.y });
		explode(
			state,
			mine.x,
			mine.y,
			MINE_BLAST_RADIUS,
			mine.damage,
			events,
			mine.by === undefined,
			mine.team,
			mine.by
		);
	}
	state.mines = state.mines.filter((mine) => mine.lifeMs > 0);
}

function stepShapes(state: ArenaState, dtMs: number): void {
	const dt = dtMs / 1000;
	for (const shape of state.shapes) {
		shape.x += shape.vx * dt;
		shape.y += shape.vy * dt;
		shape.rotation += shape.spin * dt;
		shape.flashMs = Math.max(0, shape.flashMs - dtMs);
		const low = ARENA_WALL + shape.radius;
		const high = ARENA_SIZE - ARENA_WALL - shape.radius;
		if (shape.x < low || shape.x > high) {
			shape.vx = -shape.vx;
			shape.x = clamp(shape.x, low, high);
		}
		if (shape.y < low || shape.y > high) {
			shape.vy = -shape.vy;
			shape.y = clamp(shape.y, low, high);
		}
	}
}

interface Target {
	kind: 'player' | 'enemy' | 'ally';
	x: number;
	y: number;
	radius: number;
	enemy?: Enemy;
	ally?: Ally;
}

function nearestTarget(state: ArenaState, from: Enemy): Target | null {
	let best: Target | null = null;
	let bestDistance = Number.POSITIVE_INFINITY;
	const consider = (target: Target) => {
		const d = distance(target.x, target.y, from.x, from.y);
		if (d < bestDistance) {
			bestDistance = d;
			best = target;
		}
	};
	if (state.playerTeam !== from.team) {
		const hidden =
			state.player.hp <= 0 ||
			(isPlayerCamo(state) &&
				distance(state.player.x, state.player.y, from.x, from.y) > CAMO_SPOT_RADIUS);
		if (!hidden) {
			consider({
				kind: 'player',
				x: state.player.x,
				y: state.player.y,
				radius: state.player.radius
			});
		}
	}
	if (state.playerTeam !== from.team) {
		for (const ally of state.allies) {
			if (ally.hp <= 0) continue;
			if (ally.camo && distance(ally.x, ally.y, from.x, from.y) > CAMO_SPOT_RADIUS) continue;
			consider({ kind: 'ally', x: ally.x, y: ally.y, radius: ally.radius, ally });
		}
	}
	for (const other of state.enemies) {
		if (other.id === from.id || other.team === from.team) continue;
		consider({ kind: 'enemy', x: other.x, y: other.y, radius: other.radius, enemy: other });
	}
	return best;
}

function stepEnemies(state: ArenaState, random: Random, dtMs: number, events: ArenaEvent[]): void {
	const dt = dtMs / 1000;
	// A snapshot: an enemy can die mid-loop (a drone hits it, or its last bullet lands)
	for (const enemy of [...state.enemies]) {
		if (!state.enemies.some((other) => other.id === enemy.id)) continue;
		const def = ENEMY_KINDS[enemy.kind];
		enemy.flashMs = Math.max(0, enemy.flashMs - dtMs);
		enemy.spawnMs = Math.max(0, enemy.spawnMs - dtMs);
		enemy.slowMs = Math.max(0, enemy.slowMs - dtMs);
		enemy.strafeMs -= dtMs;
		if (enemy.strafeMs <= 0) {
			enemy.strafe = enemy.strafe === 1 ? -1 : 1;
			enemy.strafeMs = 800 + random() * 900;
		}

		const target = nearestTarget(state, enemy);
		if (!target) {
			enemy.turret += dt * 0.4;
			continue;
		}
		const dx = target.x - enemy.x;
		const dy = target.y - enemy.y;
		const dist = Math.hypot(dx, dy) || 1;
		const towardX = dx / dist;
		const towardY = dy / dist;
		const behavior = BOT_BEHAVIOR[enemy.personality];
		// The turret swings toward the target instead of snapping: a sluggish crew lags behind
		enemy.turret = turnToward(enemy.turret, Math.atan2(dy, dx), behavior.turn * dt);

		let moveX: number;
		let moveY: number;
		if (def.kamikaze) {
			moveX = towardX;
			moveY = towardY;
		} else {
			const ideal = def.range * 0.62 * behavior.range;
			if (dist > ideal * 1.15) {
				moveX = towardX;
				moveY = towardY;
			} else if (dist < ideal * 0.7) {
				moveX = -towardX;
				moveY = -towardY;
			} else {
				moveX = -towardY * enemy.strafe;
				moveY = towardX * enemy.strafe;
			}
		}

		const margin = ARENA_WALL + enemy.radius;
		const speed = def.speed * behavior.speed * (enemy.slowMs > 0 ? RAM_SLOW_FACTOR : 1);
		enemy.x = clamp(enemy.x + moveX * speed * dt, margin, ARENA_SIZE - margin);
		enemy.y = clamp(enemy.y + moveY * speed * dt, margin, ARENA_SIZE - margin);
		if (Math.hypot(moveX, moveY) > 0.01) enemy.angle = Math.atan2(moveY, moveX);

		// Touch the target: drones detonate, armor grinds
		if (
			enemy.spawnMs <= 0 &&
			overlaps(enemy.x, enemy.y, enemy.radius, target.x, target.y, target.radius)
		) {
			if (def.kamikaze) {
				state.enemies = state.enemies.filter((other) => other.id !== enemy.id);
				events.push({ type: 'kamikaze', x: enemy.x, y: enemy.y, damage: def.bulletDamage });
				if (target.kind === 'player') hurtPlayer(state, def.bulletDamage, events);
				else if (target.ally) hurtAlly(state, target.ally, def.bulletDamage, events);
				else if (target.enemy) {
					damageEnemy(state, target.enemy, def.bulletDamage, events, false, enemy.team);
				}
			} else if (target.kind === 'player') {
				hurtPlayer(
					state,
					def.ramDamage * dt * (state.player.dashMs > 0 ? DASH_RAM_TAKEN : 1),
					events
				);
				const ram = playerRamDps(state) * dt;
				damageEnemy(state, enemy, ram, events, true, state.playerTeam);
				// A rammed hull is pinned briefly, so the attack grinds instead of bouncing off
				enemy.slowMs = RAM_SLOW_MS;
				// Announce the grinding hit now and then, so ramming reads as an attack. A fresh
				// contact opens a full window first: no one-frame "1" popup.
				if (state.player.ramBuildup === 0) state.player.ramEventMs = RAM_EVENT_MS;
				state.player.ramBuildup += ram;
				if (state.player.ramEventMs <= 0) {
					events.push({
						type: 'ram',
						x: enemy.x,
						y: enemy.y,
						damage: state.player.ramBuildup
					});
					state.player.ramBuildup = 0;
					state.player.ramEventMs = RAM_EVENT_MS;
				}
			} else if (target.ally) {
				// A squad mate's hull grinds just like the player's, and the kill is theirs
				hurtAlly(state, target.ally, def.ramDamage * dt, events);
				damageEnemy(
					state,
					enemy,
					target.ally.ramDps * dt,
					events,
					false,
					state.playerTeam,
					target.ally.id
				);
				enemy.slowMs = RAM_SLOW_MS;
			} else if (target.enemy) {
				// Two AI hulls grinding: slow damage, nobody's score
				damageEnemy(state, target.enemy, def.ramDamage * dt, events, false, enemy.team);
				const push = (enemy.radius + target.radius - dist) / 2 + 0.5;
				enemy.x -= towardX * push;
				enemy.y -= towardY * push;
			}
			continue;
		}

		enemy.cooldownMs -= dtMs;
		if (enemy.cooldownMs > 0 || dist > def.range || enemy.spawnMs > 0) continue;
		const spreadBase = enemy.turret + (random() - 0.5) * 0.1;
		const power = enemyPower(state.player.level);
		const ring = def.boss === true && random() < BOSS_RING_CHANCE;
		const shells = ring ? BOSS_RING_SHELLS : def.volley;
		const fan = ring ? TAU / BOSS_RING_SHELLS : 0.16;
		for (let shot = 0; shot < shells; shot++) {
			const angle = spreadBase + (shot - (shells - 1) / 2) * fan;
			state.bullets.push({
				id: state.nextId++,
				owner: 'enemy',
				team: enemy.team,
				x: enemy.x + Math.cos(angle) * (enemy.radius + def.barrelLength),
				y: enemy.y + Math.sin(angle) * (enemy.radius + def.barrelLength),
				vx: Math.cos(angle) * def.bulletSpeed,
				vy: Math.sin(angle) * def.bulletSpeed,
				radius: def.boss ? 6 : 4,
				damage: def.bulletDamage * power,
				hp: ENEMY_BULLET_HP,
				lifeMs: 1600,
				splash: 0,
				rocket: def.volley > 1
			});
		}
		enemy.cooldownMs = def.reloadMs * behavior.reload;
	}

	// Armor does not stack on one spot
	for (let i = 0; i < state.enemies.length; i++) {
		for (let j = i + 1; j < state.enemies.length; j++) {
			const a = state.enemies[i];
			const b = state.enemies[j];
			const dx = b.x - a.x;
			const dy = b.y - a.y;
			const dist = Math.hypot(dx, dy) || 1;
			const reach = a.radius + b.radius;
			if (dist >= reach) continue;
			const push = (reach - dist) / 2;
			const nx = dx / dist;
			const ny = dy / dist;
			a.x -= nx * push;
			a.y -= ny * push;
			b.x += nx * push;
			b.y += ny * push;
		}
	}
}

/**
 * The guard of a spawn zone: a hostile hull inside the circle draws a missile every
 * ZONE_STRIKE_MS - flamingos over the blue home ground, Gerans over the red one.
 */
function stepZones(state: ArenaState, random: Random, dtMs: number, events: ArenaEvent[]): void {
	if (state.zones.length === 0) return;
	for (const zone of state.zones) {
		const intruders: Target[] = [];
		if (
			state.playerTeam !== zone.team &&
			state.player.hp > 0 &&
			distance(state.player.x, state.player.y, zone.x, zone.y) <=
				zone.radius + state.player.radius * 0.5
		) {
			intruders.push({
				kind: 'player',
				x: state.player.x,
				y: state.player.y,
				radius: state.player.radius
			});
		}
		if (state.playerTeam !== zone.team) {
			for (const ally of state.allies) {
				if (ally.hp <= 0) continue;
				if (distance(ally.x, ally.y, zone.x, zone.y) <= zone.radius + ally.radius * 0.5) {
					intruders.push({ kind: 'ally', x: ally.x, y: ally.y, radius: ally.radius, ally });
				}
			}
		}
		for (const enemy of state.enemies) {
			if (enemy.team === zone.team) continue;
			if (distance(enemy.x, enemy.y, zone.x, zone.y) <= zone.radius + enemy.radius * 0.5) {
				intruders.push({ kind: 'enemy', x: enemy.x, y: enemy.y, radius: enemy.radius, enemy });
			}
		}
		if (intruders.length === 0) {
			state.zoneStrikeMs[zone.team] = ZONE_STRIKE_MS;
			continue;
		}
		state.zoneStrikeMs[zone.team] -= dtMs;
		if (state.zoneStrikeMs[zone.team] > 0) continue;
		state.zoneStrikeMs[zone.team] = ZONE_STRIKE_MS;
		const target = intruders[Math.floor(random() * intruders.length)];
		events.push({
			type: 'zone-strike',
			zone: zone.team,
			x: target.x,
			y: target.y,
			angle: Math.atan2(target.y - zone.y, target.x - zone.x),
			onPlayer: target.kind === 'player'
		});
		if (target.kind === 'player') {
			hurtPlayer(state, ZONE_STRIKE_DAMAGE, events);
		} else if (target.ally) {
			hurtAlly(state, target.ally, ZONE_STRIKE_DAMAGE, events);
		} else if (target.enemy) {
			damageEnemy(state, target.enemy, ZONE_STRIKE_ENEMY_DAMAGE, events, false, zone.team);
		}
	}
}

// -- Squad mates ------------------------------------------------------------------------------

/** How long a mate's last reported motion is carried forward before it waits for news */
const ALLY_EXTRAPOLATE_MS = 220;

/** Glides every mate toward where they were last reported, carried forward by their motion */
export function stepAllies(state: ArenaState, dtMs: number): void {
	const dt = dtMs / 1000;
	const blend = Math.min(1, dt * 14);
	for (const ally of state.allies) {
		if (state.timeMs - ally.atMs < ALLY_EXTRAPOLATE_MS) {
			ally.tx += ally.vx * dt;
			ally.ty += ally.vy * dt;
		}
		ally.x += (ally.tx - ally.x) * blend;
		ally.y += (ally.ty - ally.y) * blend;
	}
}

/** What a mate's device reports about its own tank */
export interface AllyReport {
	x: number;
	y: number;
	angle: number;
	turret: number;
	hp: number;
	maxHp: number;
	level: number;
	classId: ClassId;
	camo: boolean;
	shield: boolean;
	ramDps: number;
}

/** Adds a mate or updates them from their latest report */
export function reportAlly(state: ArenaState, id: string, name: string, report: AllyReport): Ally {
	const known = state.allies.find((ally) => ally.id === id);
	if (!known) {
		const ally: Ally = {
			id,
			name,
			...report,
			radius: CLASSES[report.classId].radius,
			tx: report.x,
			ty: report.y,
			vx: 0,
			vy: 0,
			atMs: state.timeMs
		};
		state.allies.push(ally);
		return ally;
	}
	const since = Math.max(1, state.timeMs - known.atMs);
	if (since < 1000) {
		known.vx = ((report.x - known.tx) / since) * 1000;
		known.vy = ((report.y - known.ty) / since) * 1000;
	} else {
		known.vx = 0;
		known.vy = 0;
	}
	// A big jump (a respawn) is taken at once instead of slid across the map
	if (distance(report.x, report.y, known.x, known.y) > 300) {
		known.x = report.x;
		known.y = report.y;
	}
	known.tx = report.x;
	known.ty = report.y;
	known.atMs = state.timeMs;
	known.name = name;
	known.angle = report.angle;
	known.turret = report.turret;
	known.hp = report.hp;
	known.maxHp = report.maxHp;
	known.level = report.level;
	known.classId = report.classId;
	known.radius = CLASSES[report.classId].radius;
	known.camo = report.camo;
	known.shield = report.shield;
	known.ramDps = report.ramDps;
	return known;
}

export function removeAlly(state: ArenaState, id: string): void {
	state.allies = state.allies.filter((ally) => ally.id !== id);
}

/** A shell as a mate's device fired it */
export interface AllyShot {
	x: number;
	y: number;
	vx: number;
	vy: number;
	radius: number;
	damage: number;
	hp: number;
	lifeMs: number;
	splash: number;
	rocket: boolean;
}

/** Puts a mate's shells into the world: they hit for real, and what they destroy is theirs */
export function addAllyShots(state: ArenaState, id: string, shots: readonly AllyShot[]): void {
	for (const shot of shots) {
		state.bullets.push({
			id: state.nextId++,
			owner: 'player',
			team: state.playerTeam,
			...shot,
			by: id
		});
	}
}

/** Puts a mate's mine into the world */
export function addAllyMine(
	state: ArenaState,
	id: string,
	mine: { x: number; y: number; damage: number }
): void {
	const theirs = state.mines.filter((entry) => entry.by === id);
	if (theirs.length >= MAX_MINES) state.mines = state.mines.filter((m) => m !== theirs[0]);
	state.mines.push({
		id: state.nextId++,
		team: state.playerTeam,
		x: mine.x,
		y: mine.y,
		armMs: MINE_ARM_MS,
		lifeMs: MINE_LIFE_MS,
		damage: mine.damage,
		by: id
	});
}

function refill(state: ArenaState, random: Random): void {
	const counts: Partial<Record<ShapeKindId, number>> = {};
	for (const shape of state.shapes) counts[shape.kind] = (counts[shape.kind] ?? 0) + 1;
	for (const kind of SHAPE_ORDER) {
		if ((counts[kind] ?? 0) < SHAPE_KINDS[kind].count) spawnShape(state, kind, random);
	}
}

/**
 * One fixed step. Returns what happened; the state is changed in place. While a hull choice is
 * pending the arena holds still, so the player can decide.
 */
export function stepGame(
	state: ArenaState,
	input: ArenaInput,
	random: Random,
	dtMs = 1000 / 60
): ArenaEvent[] {
	const events: ArenaEvent[] = [];
	if (state.status !== 'playing') return events;
	// Alone, a hull choice holds the arena still; in a shared match the squad plays on
	if (state.choice && !state.persist) return events;
	state.timeMs += dtMs;

	stepAllies(state, dtMs);
	stepPlayer(state, state.choice ? NO_INPUT : input, dtMs, events);
	stepBullets(state, dtMs, events);
	stepShapes(state, dtMs);
	stepEnemies(state, random, dtMs, events);
	stepMines(state, dtMs, events);
	stepZones(state, random, dtMs, events);
	stepDrops(state, random, dtMs, events);
	stepBoss(state, random, dtMs, events);
	refill(state, random);

	state.spawnTimerMs -= dtMs;
	if (state.spawnTimerMs <= 0) {
		state.spawnTimerMs = spawnIntervalMs(state.player.level);
		// Every squad mate brings a couple more hulls to the party
		const crowd = maxEnemies(state.player.level) + 2 * state.allies.length;
		if (state.enemies.length < crowd) {
			const spawn = spawnEnemy(state, random);
			if (spawn) events.push(spawn);
		}
	}
	return events;
}
