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
export const BASE_BULLET_SPEED = 385;
export const BASE_BULLET_RADIUS = 5;
export const BASE_BULLET_LIFE_MS = 950;
export const BASE_BARREL_LENGTH = 20;

/** Health regenerates this long after the last hit */
export const REGEN_DELAY_MS = 2600;
export const BASE_REGEN_PER_SEC = 1.2;

/** Each stat can hold this many points by default; the cap can be raised with Fake News */
export const MAX_STAT = 7;
export const STAT_IDS = [
	'damage',
	'reload',
	'bulletSpeed',
	'bulletHealth',
	'health',
	'regen',
	'speed',
	'ram'
] as const;
export type StatId = (typeof STAT_IDS)[number];
export type Stats = Record<StatId, number>;
/** How many points each stat may hold, raised one stat at a time */
export type StatCaps = Record<StatId, number>;

export function defaultStatCaps(): StatCaps {
	return Object.fromEntries(STAT_IDS.map((id) => [id, MAX_STAT])) as StatCaps;
}

/** Profile id of one bought cap raise, stored in the career's unlocks */
export function statCapId(stat: StatId, cap: number): string {
	return `steelarena-${stat}-cap-${cap}`;
}

export const DAMAGE_PER_STAT = 0.2;
export const RELOAD_PER_STAT = 0.09;
export const BULLET_SPEED_PER_STAT = 0.1;
export const HEALTH_PER_STAT = 0.15;
export const REGEN_PER_STAT = 0.8;
export const MOVE_PER_STAT = 0.06;

/** Hit points of a shell: each impact costs BULLET_HIT_COST, so more lets it punch through */
export const BASE_BULLET_HP = 6;
export const BULLET_HEALTH_PER_STAT = 0.35;
export const BULLET_HIT_COST = 6;
/** A hostile shell has this much health in a shell-on-shell collision */
export const ENEMY_BULLET_HP = 5;

/** Damage per second the player's hull grinds into a tank it rams */
export const BASE_RAM_DPS = 5;
export const RAM_PER_STAT = 3;
/** How often a ramming hit is announced to the effects, in milliseconds */
export const RAM_EVENT_MS = 300;
/** A rammed hull is pinned for this long... */
export const RAM_SLOW_MS = 220;
/** ...and moves at this share of its speed meanwhile, so the rammer can keep grinding */
export const RAM_SLOW_FACTOR = 0.05;

/**
 * Permanent raises of a stat's point cap, bought with Fake News on the stat's own card. Each
 * purchase is stored in the career profile's bought unlocks, so the cap survives a reload.
 */
export const STAT_CAP_STEPS = [
	{ cap: 8, price: 250 },
	{ cap: 9, price: 500 },
	{ cap: 10, price: 1000 }
] as const;

// -- Camouflage and mines ----------------------------------------------------------------------

/** Standing still this long turns a camo hull invisible to the AI */
export const CAMO_STILL_MS = 700;
/** A camo hull is still spotted this close */
export const CAMO_SPOT_RADIUS = 90;

export const MINE_RELOAD_MS = 900;
export const MINE_ARM_MS = 900;
export const MINE_LIFE_MS = 22_000;
export const MINE_DAMAGE = 60;
export const MINE_BLAST_RADIUS = 46;
export const MINE_TRIGGER_RADIUS = 26;
export const MAX_MINES = 10;

/** Every three minutes of play pays a small field bonus */
export const FIELD_REWARD_MS = 180_000;
export const FIELD_REWARD_COINS = 1;

export function fieldRewardXp(level: number): number {
	return 20 + level * 5;
}

// -- Abilities -----------------------------------------------------------------------------------

/** One trick per hull, on its own button and with its own cooldown */
export type AbilityId = 'dash' | 'shield' | 'barrage' | 'smoke';

export interface Ability {
	cooldownMs: number;
	/** How long it lasts; 0 for something that happens at once */
	durationMs: number;
}

export const ABILITIES: Record<AbilityId, Ability> = {
	// A burst of speed that turns the hull into a battering ram
	dash: { cooldownMs: 5000, durationMs: 420 },
	// Nothing gets through for a moment
	shield: { cooldownMs: 14_000, durationMs: 3000 },
	// A ring of shells in every direction
	barrage: { cooldownMs: 9000, durationMs: 0 },
	// Out of the AI's sight, also on the move
	smoke: { cooldownMs: 12_000, durationMs: 3500 }
};

export const DASH_SPEED = 3.4;
/** Multiplier on the ram damage while dashing */
export const DASH_RAM = 12;
/** Share of a rammed hull's own grinding damage a dashing player still takes */
export const DASH_RAM_TAKEN = 0.25;
export const BARRAGE_SHELLS = 12;
/** Damage of one barrage shell, as a share of a normal shell's */
export const BARRAGE_DAMAGE = 0.8;

// -- Supply drops --------------------------------------------------------------------------------

/** Crates that float down by parachute; whoever drives over one first keeps it */
export const DROP_ORDER = ['repair', 'overdrive', 'shield'] as const;
export type DropKindId = (typeof DROP_ORDER)[number];

export const DROP_FIRST_MS = 9000;
export const DROP_EVERY_MS = 16_000;
export const MAX_DROPS = 4;
export const DROP_RADIUS = 17;
/** Time under the parachute, when nobody can take it yet */
export const DROP_FALL_MS = 1100;
export const DROP_LIFE_MS = 26_000;
/** Closest and farthest a crate lands from a tank on the field */
export const DROP_NEAR = 170;
export const DROP_FAR = 420;

/** Share of the hull a repair crate mends */
export const DROP_REPAIR = 0.45;
export const OVERDRIVE_MS = 8000;
/** Multiplier on the reload time while overdrive lasts */
export const OVERDRIVE_RELOAD = 0.5;
export const DROP_SHIELD_MS = 5000;

// -- Kill streaks --------------------------------------------------------------------------------

/** The next kill has to land within this time to keep a streak going */
export const STREAK_MS = 5000;

/** What a kill's XP is multiplied with at this streak */
export function streakMultiplier(streak: number): number {
	return Math.min(2.5, 1 + Math.max(0, streak - 1) * 0.25);
}

// -- Fuel ----------------------------------------------------------------------------------------

/** A burst fuel drum takes everything around it along, other drums included */
export const FUEL_BLAST_RADIUS = 95;
export const FUEL_BLAST_DAMAGE = 70;

/** The levels at which a hull upgrade is offered */
export const CLASS_LEVELS = [8, 20] as const;
/** Upgrade points a freshly salvaged hull brings with it */
export const HULL_UPGRADE_POINTS = 5;

// -- Hulls -------------------------------------------------------------------------------------

export type ClassId =
	'scout' | 'bmp' | 't72' | 'ram' | 'pantsir' | 'grad' | 't90' | 'msta' | 'camo' | 'miner';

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
	ability: AbilityId;
	/** Multiplier on the ram damage the hull grinds out; 1 when it has no ram focus */
	ramMul?: number;
	/** Turns invisible to the enemy AI after standing still for CAMO_STILL_MS */
	camo?: boolean;
	/** Drops mines instead of firing shells */
	laysMines?: boolean;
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
		barrelLength: 20,
		ability: 'dash'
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
		barrelLength: 18,
		ability: 'dash'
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
		barrelLength: 26,
		ability: 'shield'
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
		barrelLength: 20,
		ability: 'barrage'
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
		barrelLength: 16,
		ability: 'barrage'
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
		barrelLength: 30,
		ability: 'shield'
	},
	// Tier 2 from t72: a long-range howitzer
	// Tier 1, brawler branch: thick armor and a mine plow, meant to drive into things
	ram: {
		id: 'ram',
		parent: 'scout',
		tier: 1,
		hull: 'tracks',
		barrels: 1,
		spread: 0,
		damageMul: 0.7,
		reloadMul: 1.2,
		bulletSpeedMul: 0.85,
		bulletRadiusMul: 1.2,
		lifeMul: 0.9,
		splash: 0,
		hpMul: 1.55,
		speedMul: 0.95,
		radius: 20,
		barrelLength: 16,
		ability: 'dash',
		ramMul: 2.2
	},
	// Tier 2 from ram: an ambush hull that hides while it waits
	camo: {
		id: 'camo',
		parent: 'ram',
		tier: 2,
		hull: 'tracks',
		barrels: 1,
		spread: 0,
		damageMul: 1.6,
		reloadMul: 1.1,
		bulletSpeedMul: 1.3,
		bulletRadiusMul: 0.9,
		lifeMul: 1.3,
		splash: 0,
		hpMul: 1.15,
		speedMul: 0.9,
		radius: 18,
		barrelLength: 28,
		ability: 'smoke',
		camo: true
	},
	// Tier 2 from ram: a mine layer with no gun at all
	miner: {
		id: 'miner',
		parent: 'ram',
		tier: 2,
		hull: 'truck',
		barrels: 0,
		spread: 0,
		damageMul: 1,
		reloadMul: 1,
		bulletSpeedMul: 1,
		bulletRadiusMul: 1,
		lifeMul: 1,
		splash: 0,
		hpMul: 1.3,
		speedMul: 1,
		radius: 19,
		barrelLength: 0,
		ability: 'smoke',
		laysMines: true
	},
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
		barrelLength: 34,
		ability: 'barrage'
	}
};

/** Every hull in tree order, for menus and tests */
export const CLASS_ORDER: readonly ClassId[] = [
	'scout',
	'bmp',
	't72',
	'ram',
	'pantsir',
	'grad',
	't90',
	'msta',
	'camo',
	'miner'
];

/** The hulls offered at the player's current level, or empty when no choice is due */
export function classChoices(level: number, current: ClassId): ClassId[] {
	if (!(CLASS_LEVELS as readonly number[]).includes(level)) return [];
	return CLASS_ORDER.filter((id) => CLASSES[id].parent === current);
}

// -- Enemies -----------------------------------------------------------------------------------

export type EnemyKindId =
	| 'fpv'
	| 'bmp'
	| 'bradley'
	| 'shahed'
	| 't72'
	| 'pantsir'
	| 'grad'
	| 't90'
	| 'assault'
	| 'sniper'
	| 'mortar'
	| 'mammoth';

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
	/** Rolls in alone every now and then, announced, and fires rings of shells */
	boss?: boolean;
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
		bulletSpeed: 270,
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
		bulletSpeed: 297,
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
		bulletSpeed: 270,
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
		bulletSpeed: 378,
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
		bulletSpeed: 243,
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
		bulletSpeed: 261,
		reloadMs: 1500,
		range: 430,
		volley: 1,
		kamikaze: false,
		ramDamage: 18,
		barrelLength: 26
	},
	// A fast wheeled raider: closes in and grinds, its gun only a nudge
	assault: {
		id: 'assault',
		hull: 'wheels',
		tier: 1,
		hp: 48,
		speed: 140,
		radius: 13,
		xp: 22,
		bulletDamage: 4,
		bulletSpeed: 288,
		reloadMs: 620,
		range: 240,
		volley: 1,
		kamikaze: false,
		ramDamage: 18,
		barrelLength: 12
	},
	// A glass cannon: one hard, fast shell from far away, slow to line up the next
	sniper: {
		id: 'sniper',
		hull: 'truck',
		tier: 2,
		hp: 44,
		speed: 58,
		radius: 16,
		xp: 40,
		bulletDamage: 16,
		bulletSpeed: 468,
		reloadMs: 2200,
		range: 620,
		volley: 1,
		kamikaze: false,
		ramDamage: 8,
		barrelLength: 26
	},
	// A rocket truck: a wide fan of slow shells that has to be sidestepped
	mortar: {
		id: 'mortar',
		hull: 'truck',
		tier: 3,
		hp: 110,
		speed: 62,
		radius: 19,
		xp: 68,
		bulletDamage: 5,
		bulletSpeed: 216,
		reloadMs: 2100,
		range: 520,
		volley: 5,
		kamikaze: false,
		ramDamage: 12,
		barrelLength: 18
	},
	// The boss: a slow land battleship that takes a whole squad's attention
	mammoth: {
		id: 'mammoth',
		hull: 'tracks',
		tier: 4,
		hp: 900,
		speed: 40,
		radius: 38,
		xp: 420,
		bulletDamage: 8,
		bulletSpeed: 230,
		reloadMs: 1250,
		range: 560,
		volley: 3,
		kamikaze: false,
		ramDamage: 30,
		barrelLength: 34,
		boss: true
	}
};

/** The personalities the bot crews are drawn from, so a match never feels like one opponent */
export const BOT_PERSONALITIES = ['aggressive', 'cautious', 'flanker', 'sluggish'] as const;
export type BotPersonality = (typeof BOT_PERSONALITIES)[number];

export interface BotBehavior {
	/** Multiplier on the distance it likes to keep from its target */
	range: number;
	/** Multiplier on its speed */
	speed: number;
	/** Multiplier on its reload time */
	reload: number;
	/** How fast its turret turns, in radians per second */
	turn: number;
}

export const BOT_BEHAVIOR: Record<BotPersonality, BotBehavior> = {
	// Closes right in and keeps shooting
	aggressive: { range: 0.62, speed: 1.15, reload: 0.85, turn: 5 },
	// Keeps its distance and gives ground early
	cautious: { range: 1.05, speed: 0.95, reload: 1.1, turn: 3 },
	// Circles the target more than it charges
	flanker: { range: 0.9, speed: 1.05, reload: 1, turn: 4 },
	// Slow to move, turn and reload: easy to run rings around
	sluggish: { range: 0.95, speed: 0.7, reload: 1.5, turn: 1.1 }
};

export const ENEMY_ORDER: readonly EnemyKindId[] = [
	'fpv',
	'bmp',
	'assault',
	'bradley',
	'shahed',
	't72',
	'sniper',
	'pantsir',
	'grad',
	'mortar',
	't90',
	// Appended: the wire sends a kind by its place in this list
	'mammoth'
];

/** Time between two boss tanks, and the level the first one waits for */
export const BOSS_EVERY_MS = 55_000;
export const BOSS_MIN_LEVEL = 5;
/** Every how many shots the boss fires a full ring instead of its fan */
export const BOSS_RING_SHELLS = 16;
export const BOSS_RING_CHANCE = 0.3;
/** Supply crates a destroyed boss leaves behind */
export const BOSS_DROPS = 3;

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
