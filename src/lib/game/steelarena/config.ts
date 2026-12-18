/*
 * Steel Arena: a diep.io-style top-down tank arena built from Russia/Ukraine war assets. The
 * player starts in a salvaged scout car, harvests the battlefield and climbs a small tech tree of
 * hulls while hostile armor and loitering drones close in.
 *
 * This module holds the tuning and the data tables only (hulls, enemies, shapes, stats). The rules
 * that read them live in step.ts, the drawing in render.ts.
 */

// -- The arena ---------------------------------------------------------------------------------

/** Side length of the square battlefield, in world units */
export const ARENA_SIZE = 1800;
/** Thickness of the border the tanks cannot cross */
export const ARENA_WALL = 48;
/** Smallest and largest distance from the player a new enemy may spawn */
export const ENEMY_SPAWN_NEAR = 520;
export const ENEMY_SPAWN_FAR = 820;
/** A shape never appears closer than this to the player */
export const SHAPE_MIN_PLAYER_DISTANCE = 240;

/**
 * How the arena is split. In free-for-all every AI hull is its own faction and fights everyone
 * else; in team deathmatch the player joins the blue team and blue fights red.
 */
export type ArenaMode = 'ffa' | 'tdm';
/** The player's team in team deathmatch */
export const PLAYER_TEAM = 0;
/** The player's faction in free-for-all, shared with nobody */
export const SOLO_TEAM = -1;

// -- Spawn zones (team deathmatch) --------------------------------------------------------------

/** Radius of a team's spawn zone */
export const ZONE_RADIUS = 230;
/** Gap between a zone edge and the arena wall */
export const ZONE_MARGIN = 70;
/** Milliseconds between two missile strikes of a zone on the intruders inside it */
export const ZONE_STRIKE_MS = 650;
/** Damage one flamingo or Geran strike does to the player */
export const ZONE_STRIKE_DAMAGE = 20;
/** Damage one strike does to an AI hull */
export const ZONE_STRIKE_ENEMY_DAMAGE = 45;
/** Chance that a (re)spawned shape appears inside a spawn zone */
export const ZONE_SHAPE_SHARE = 0.3;

// -- The player --------------------------------------------------------------------------------

export const PLAYER_RADIUS = 16;
export const BASE_MAX_HP = 150;
export const BASE_MOVE_SPEED = 170;
export const BASE_RELOAD_MS = 460;
export const BASE_BULLET_DAMAGE = 13;
export const BASE_BULLET_SPEED = 430;
export const BASE_BULLET_RADIUS = 5;
export const BASE_BULLET_LIFE_MS = 950;
export const BASE_BARREL_LENGTH = 20;

/** Health regenerates this long after the last hit */
export const REGEN_DELAY_MS = 2600;
export const BASE_REGEN_PER_SEC = 1.2;

/** Each stat can hold this many points; six stats, so at most 42 */
export const MAX_STAT = 7;
export const STAT_IDS = ['damage', 'reload', 'bulletSpeed', 'health', 'regen', 'speed'] as const;
export type StatId = (typeof STAT_IDS)[number];
export type Stats = Record<StatId, number>;

export const DAMAGE_PER_STAT = 0.2;
export const RELOAD_PER_STAT = 0.09;
export const BULLET_SPEED_PER_STAT = 0.1;
export const HEALTH_PER_STAT = 0.15;
export const REGEN_PER_STAT = 0.8;
export const MOVE_PER_STAT = 0.06;

/** The levels at which a hull upgrade is offered */
export const CLASS_LEVELS = [8, 20] as const;

// -- Hulls -------------------------------------------------------------------------------------

export type ClassId = 'scout' | 'bmp' | 't72' | 'pantsir' | 'grad' | 't90' | 'msta';

/** How the hull is drawn; the renderer switches on this */
export type HullKind = 'wheels' | 'tracks' | 'truck' | 'drone' | 'quad';

export interface ArenaClass {
	id: ClassId;
	parent: ClassId | null;
	/** Tier 0 is the start, tier 1 at level 8, tier 2 at level 20 */
	tier: 0 | 1 | 2;
	hull: HullKind;
	/** Barrels per shot; they fire together in a fan */
	barrels: number;
	/** Angle between neighbouring barrels, in radians */
	spread: number;
	damageMul: number;
	reloadMul: number;
	bulletSpeedMul: number;
	bulletRadiusMul: number;
	lifeMul: number;
	/** Radius of the explosion a hit leaves; 0 for plain bullets */
	splash: number;
	hpMul: number;
	speedMul: number;
	radius: number;
	/** Barrel length past the hull, in world units */
	barrelLength: number;
}

export const CLASSES: Record<ClassId, ArenaClass> = {
	// The start: a salvaged wheeled scout with one light cannon
	scout: {
		id: 'scout',
		parent: null,
		tier: 0,
		hull: 'wheels',
		barrels: 1,
		spread: 0,
		damageMul: 1,
		reloadMul: 1,
		bulletSpeedMul: 1,
		bulletRadiusMul: 1,
		lifeMul: 1,
		splash: 0,
		hpMul: 1,
		speedMul: 1.12,
		radius: PLAYER_RADIUS,
		barrelLength: 20
	},
	// Tier 1, fast branch: twin autocannon on a tracked IFV
	bmp: {
		id: 'bmp',
		parent: 'scout',
		tier: 1,
		hull: 'tracks',
		barrels: 2,
		spread: 0.09,
		damageMul: 0.62,
		reloadMul: 0.6,
		bulletSpeedMul: 1.05,
		bulletRadiusMul: 0.85,
		lifeMul: 1,
		splash: 0,
		hpMul: 0.95,
		speedMul: 1.25,
		radius: 16,
		barrelLength: 18
	},
	// Tier 1, heavy branch: one big gun and thick armor
	t72: {
		id: 't72',
		parent: 'scout',
		tier: 1,
		hull: 'tracks',
		barrels: 1,
		spread: 0,
		damageMul: 1.3,
		reloadMul: 1.15,
		bulletSpeedMul: 1,
		bulletRadiusMul: 1.15,
		lifeMul: 1.05,
		splash: 0,
		hpMul: 1.35,
		speedMul: 0.86,
		radius: 19,
		barrelLength: 26
	},
	// Tier 2 from bmp: rapid AA autocannons
	pantsir: {
		id: 'pantsir',
		parent: 'bmp',
		tier: 2,
		hull: 'truck',
		barrels: 2,
		spread: 0.05,
		damageMul: 0.5,
		reloadMul: 0.36,
		bulletSpeedMul: 1.4,
		bulletRadiusMul: 0.8,
		lifeMul: 0.85,
		splash: 0,
		hpMul: 1,
		speedMul: 1.05,
		radius: 18,
		barrelLength: 20
	},
	// Tier 2 from bmp: a four-rocket volley
	grad: {
		id: 'grad',
		parent: 'bmp',
		tier: 2,
		hull: 'truck',
		barrels: 4,
		spread: 0.2,
		damageMul: 0.78,
		reloadMul: 1.05,
		bulletSpeedMul: 0.9,
		bulletRadiusMul: 0.9,
		lifeMul: 1.25,
		splash: 16,
		hpMul: 0.9,
		speedMul: 0.95,
		radius: 19,
		barrelLength: 16
	},
	// Tier 2 from t72: the armored spearhead
	t90: {
		id: 't90',
		parent: 't72',
		tier: 2,
		hull: 'tracks',
		barrels: 1,
		spread: 0,
		damageMul: 1.85,
		reloadMul: 1.35,
		bulletSpeedMul: 0.95,
		bulletRadiusMul: 1.35,
		lifeMul: 1.1,
		splash: 30,
		hpMul: 1.8,
		speedMul: 0.72,
		radius: 21,
		barrelLength: 30
	},
	// Tier 2 from t72: a long-range howitzer
	msta: {
		id: 'msta',
		parent: 't72',
		tier: 2,
		hull: 'tracks',
		barrels: 1,
		spread: 0,
		damageMul: 2.6,
		reloadMul: 1.85,
		bulletSpeedMul: 1.55,
		bulletRadiusMul: 1,
		lifeMul: 1.7,
		splash: 24,
		hpMul: 1.1,
		speedMul: 0.8,
		radius: 19,
		barrelLength: 34
	}
};

/** Every hull in tree order, for menus and tests */
export const CLASS_ORDER: readonly ClassId[] = [
	'scout',
	'bmp',
	't72',
	'pantsir',
	'grad',
	't90',
	'msta'
];

/** The hulls offered at the player's current level, or empty when no choice is due */
export function classChoices(level: number, current: ClassId): ClassId[] {
	if (!(CLASS_LEVELS as readonly number[]).includes(level)) return [];
	return CLASS_ORDER.filter((id) => CLASSES[id].parent === current);
}

// -- Enemies -----------------------------------------------------------------------------------

export type EnemyKindId = 'fpv' | 'bmp' | 'bradley' | 'shahed' | 't72' | 'pantsir' | 'grad' | 't90';

export interface EnemyKind {
	id: EnemyKindId;
	hull: HullKind;
	/** Difficulty tier; the arena unlocks higher tiers as the player levels */
	tier: 1 | 2 | 3 | 4;
	hp: number;
	speed: number;
	radius: number;
	xp: number;
	/** Damage of one bullet, or the explosion for a kamikaze drone */
	bulletDamage: number;
	bulletSpeed: number;
	/** Milliseconds between shots */
	reloadMs: number;
	/** Distance at which it opens fire */
	range: number;
	/** Bullets per shot */
	volley: number;
	/** Chases the player and explodes on contact instead of shooting */
	kamikaze: boolean;
	/** Damage per second when it rams the player (non-kamikaze) */
	ramDamage: number;
	barrelLength: number;
}

export const ENEMY_KINDS: Record<EnemyKindId, EnemyKind> = {
	fpv: {
		id: 'fpv',
		hull: 'quad',
		tier: 1,
		hp: 26,
		speed: 225,
		radius: 10,
		xp: 18,
		bulletDamage: 12,
		bulletSpeed: 0,
		reloadMs: 0,
		range: 0,
		volley: 0,
		kamikaze: true,
		ramDamage: 16,
		barrelLength: 0
	},
	bmp: {
		id: 'bmp',
		hull: 'tracks',
		tier: 1,
		hp: 62,
		speed: 100,
		radius: 15,
		xp: 28,
		bulletDamage: 5,
		bulletSpeed: 300,
		reloadMs: 950,
		range: 380,
		volley: 1,
		kamikaze: false,
		ramDamage: 10,
		barrelLength: 16
	},
	bradley: {
		id: 'bradley',
		hull: 'tracks',
		tier: 2,
		hp: 96,
		speed: 92,
		radius: 17,
		xp: 44,
		bulletDamage: 7,
		bulletSpeed: 330,
		reloadMs: 820,
		range: 410,
		volley: 1,
		kamikaze: false,
		ramDamage: 12,
		barrelLength: 18
	},
	shahed: {
		id: 'shahed',
		hull: 'drone',
		tier: 2,
		hp: 38,
		speed: 185,
		radius: 13,
		xp: 32,
		bulletDamage: 20,
		bulletSpeed: 0,
		reloadMs: 0,
		range: 0,
		volley: 0,
		kamikaze: true,
		ramDamage: 26,
		barrelLength: 0
	},
	t72: {
		id: 't72',
		hull: 'tracks',
		tier: 2,
		hp: 145,
		speed: 70,
		radius: 18,
		xp: 60,
		bulletDamage: 10,
		bulletSpeed: 300,
		reloadMs: 1300,
		range: 400,
		volley: 1,
		kamikaze: false,
		ramDamage: 16,
		barrelLength: 22
	},
	pantsir: {
		id: 'pantsir',
		hull: 'truck',
		tier: 3,
		hp: 112,
		speed: 66,
		radius: 18,
		xp: 70,
		bulletDamage: 4,
		bulletSpeed: 420,
		reloadMs: 520,
		range: 430,
		volley: 1,
		kamikaze: false,
		ramDamage: 14,
		barrelLength: 18
	},
	grad: {
		id: 'grad',
		hull: 'truck',
		tier: 3,
		hp: 92,
		speed: 76,
		radius: 19,
		xp: 76,
		bulletDamage: 5,
		bulletSpeed: 270,
		reloadMs: 1700,
		range: 480,
		volley: 3,
		kamikaze: false,
		ramDamage: 14,
		barrelLength: 14
	},
	t90: {
		id: 't90',
		hull: 'tracks',
		tier: 4,
		hp: 265,
		speed: 52,
		radius: 21,
		xp: 132,
		bulletDamage: 14,
		bulletSpeed: 290,
		reloadMs: 1500,
		range: 430,
		volley: 1,
		kamikaze: false,
		ramDamage: 18,
		barrelLength: 26
	}
};

export const ENEMY_ORDER: readonly EnemyKindId[] = [
	'fpv',
	'bmp',
	'bradley',
	'shahed',
	't72',
	'pantsir',
	'grad',
	't90'
];

/** The first and last enemy spawn this often, shrinking as the player levels */
export const SPAWN_EVERY_MS = [4200, 1200] as const;
/** Enemies allowed on the field, growing with the level */
export const MAX_ENEMIES = [3, 12] as const;

/** An enemy's tier can be at most this at the given level */
export function enemyTierCap(level: number): number {
	return Math.min(4, 1 + Math.floor(level / 6));
}

/** Health and damage of a spawned enemy grow a little with the player's level */
export function enemyPower(level: number): number {
	return 1 + level * 0.045;
}

// -- Shapes (the neutral harvest) --------------------------------------------------------------

export type ShapeKindId = 'crate' | 'sandbag' | 'fuel' | 'radar';

export interface ShapeKind {
	id: ShapeKindId;
	hp: number;
	radius: number;
	xp: number;
	/** How many of this kind the arena keeps around */
	count: number;
	/** Drift speed, in world units per second */
	drift: number;
	spin: number;
}

export const SHAPE_KINDS: Record<ShapeKindId, ShapeKind> = {
	crate: { id: 'crate', hp: 26, radius: 13, xp: 7, count: 20, drift: 14, spin: 0.4 },
	sandbag: { id: 'sandbag', hp: 60, radius: 17, xp: 14, count: 12, drift: 10, spin: 0.2 },
	fuel: { id: 'fuel', hp: 120, radius: 20, xp: 26, count: 6, drift: 8, spin: 0.15 },
	radar: { id: 'radar', hp: 240, radius: 26, xp: 60, count: 3, drift: 5, spin: 0.08 }
};

export const SHAPE_ORDER: readonly ShapeKindId[] = ['crate', 'sandbag', 'fuel', 'radar'];

// -- Progression -------------------------------------------------------------------------------

/** XP the next level needs, growing faster than the level itself */
export function xpToNext(level: number): number {
	return Math.round(14 + 8 * level + 1.2 * level * level);
}

/** Score for a run is the XP earned, so higher levels are always worth more */
export function xpForLevel(level: number): number {
	let total = 0;
	for (let l = 1; l < level; l++) total += xpToNext(l);
	return total;
}

/** Enemies scale with the level; the arena never runs out of targets */
export function spawnIntervalMs(level: number): number {
	const [start, end] = SPAWN_EVERY_MS;
	return Math.max(end, start - level * 65);
}

export function maxEnemies(level: number): number {
	const [start, end] = MAX_ENEMIES;
	return Math.min(end, start + Math.floor(level / 2));
}
