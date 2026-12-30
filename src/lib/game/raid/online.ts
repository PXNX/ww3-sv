/*
 * Raid Zone between squad mates: one shared raid over the co-op session
 * (src/lib/game/coop/session.svelte.ts). The device that keeps the world runs the real simulation
 * (enemies, bosses, enemy fire, loot, waves, timers) and sends it as a compact snapshot; everyone
 * else mirrors it. Each player moves and fights with their own raider on their own device and
 * sends it as their "me". A mirroring player's damage goes to the keeper as numbered hit batches;
 * what the keeper's world owes a mate (a hit taken, a kill, a piece of loot) goes back as acts
 * meant for that mate. Everything a mate sends is validated here before the store or the rules
 * touch it.
 */
import type { CoopCodec } from '#lib/game/coop/session.svelte.js';
import {
	ARCHETYPES,
	ARCHETYPE_SPECS,
	BOSS_SLAM_EVERY_MS,
	BOSS_VOLLEY_EVERY_MS,
	BURN_TICK_MS,
	DEFENSE_CHECKPOINT,
	MAP_IDS,
	RARITIES,
	VARIANTS,
	VARIANT_SPECS,
	WEAPON_KINDS,
	isElite,
	type Archetype,
	type MapId,
	type Rarity,
	type Variant,
	type WeaponKind
} from './config';
import type { ArmorItem, Crystal, GearItem, LootDrop, WeaponItem } from './items';
import { isCrystal, isGear } from './profile';
import {
	SELF,
	cashOut,
	heldWeapon,
	unconfirmedDamage,
	type Enemy,
	type EnemyBullet,
	type FirePool,
	type HitRecord,
	type Loot,
	type Mate,
	type RaidEvent,
	type RaidState,
	type Shell,
	type VoteChoice
} from './state';
import type { Tornado } from './sandstorm';

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

const isNum = (value: unknown): value is number =>
	typeof value === 'number' && Number.isFinite(value);

const isInt = (value: unknown): value is number => isNum(value) && Number.isInteger(value);

/** A number within [min, max] */
const within = (value: unknown, min: number, max: number): value is number =>
	isNum(value) && value >= min && value <= max;

/** Coordinates stay a little outside the largest map at most */
const isCoord = (value: unknown): value is number => within(value, -500, 6000);

/** Speeds of anything in a raid stay well below this */
const isSpeed = (value: unknown): value is number => within(value, -5000, 5000);

/** Timers: nothing in a raid waits longer than an hour */
const isMs = (value: unknown): value is number => within(value, 0, 3_600_000);

/** Ids handed out by a world's counter */
const isId = (value: unknown): value is number => isInt(value) && value >= 0 && value <= 1e9;

/** Hit points, damage and the like */
const isAmount = (value: unknown): value is number => within(value, 0, 1e8);

const isPeerId = (value: unknown): value is string =>
	typeof value === 'string' && value.length > 0 && value.length <= 64;

const round1 = (value: number) => Math.round(value * 10) / 10;
const round2 = (value: number) => Math.round(value * 100) / 100;

/** Elements of an array, or null when it is no array or too long */
function list(value: unknown, max: number): unknown[] | null {
	return Array.isArray(value) && value.length <= max ? value : null;
}

/** Every element parsed, or null if any fails */
function all<T>(values: unknown[], parse: (value: unknown) => T | null): T[] | null {
	const parsed: T[] = [];
	for (const value of values) {
		const item = parse(value);
		if (item === null) return null;
		parsed.push(item);
	}
	return parsed;
}

/** A tuple of finite numbers of exactly this length */
function numbers(value: unknown, length: number): number[] | null {
	if (!Array.isArray(value) || value.length !== length) return null;
	return value.every(isNum) ? (value as number[]) : null;
}

// -- Which raids are played together -----------------------------------------------------------

/**
 * The modes squad mates can share. The campaign stays a raid of one: its story dialogs stop the
 * world for whoever reads them, and its objectives follow one player's steps.
 */
export const COOP_MODES = ['hunt', 'boss', 'defense'] as const;
export type CoopMode = (typeof COOP_MODES)[number];

export const isCoopMode = (mode: unknown): mode is CoopMode =>
	(COOP_MODES as readonly unknown[]).includes(mode);

// -- What a raid is -----------------------------------------------------------------------------

export interface RaidInfo {
	map: MapId;
	mode: CoopMode;
	/** Seeds the keeper's world; every device builds the same map from the map id */
	seed: number;
}

function parseInfo(value: unknown): RaidInfo | null {
	if (!isRecord(value)) return null;
	const { map, mode, seed } = value;
	if (!(MAP_IDS as readonly unknown[]).includes(map) || !isCoopMode(mode)) return null;
	if (!isInt(seed) || seed < 0 || seed > 0xffffffff) return null;
	return { map: map as MapId, mode, seed };
}

// -- A player's own raider ----------------------------------------------------------------------

/** A raider on the wire: short keys, rounded numbers */
export interface WireMe {
	x: number;
	y: number;
	/** Aim, radians */
	a: number;
	hp: number;
	mh: number;
	/** Level */
	l: number;
	/** Held weapon kind and its rarity */
	w: WeaponKind;
	r: Rarity;
	/** Walking, knocked out, untouchable (dash, revive), behind smoke: 1 or 0 */
	m: 0 | 1;
	d: 0 | 1;
	s: 0 | 1;
	k: 0 | 1;
	/** Shots fired so far (wraps), to draw a mate's new ones */
	n: number;
	/** Velocity, units per second */
	vx: number;
	vy: number;
	/** The raid clock when this report was built, for estimating report lag */
	ts: number;
}

export interface RaidMe {
	x: number;
	y: number;
	aim: number;
	hp: number;
	maxHp: number;
	level: number;
	kind: WeaponKind;
	rarity: Rarity;
	moving: boolean;
	down: boolean;
	safe: boolean;
	smoke: boolean;
	shots: number;
	vx: number;
	vy: number;
	ts: number;
}

/** Shot counters wrap here */
const SHOTS_WRAP = 1_000_000;

/** This player's raider for the wire */
export function meOf(state: RaidState, shots: number): WireMe {
	const { player } = state;
	const weapon = heldWeapon(state);
	const maxHp = Math.max(1, Math.round(player.maxHp));
	return {
		x: Math.round(player.x),
		y: Math.round(player.y),
		a: round2(player.aim),
		hp: Math.min(maxHp, Math.max(0, Math.round(player.hp))),
		mh: maxHp,
		l: state.playerLevel,
		w: weapon.kind,
		r: weapon.rarity,
		m: player.moving ? 1 : 0,
		d: state.down || state.over ? 1 : 0,
		s: player.dashMs > 0 || player.invulnerableMs > 0 ? 1 : 0,
		k: player.smokeMs > 0 ? 1 : 0,
		n: shots % SHOTS_WRAP,
		vx: round1(player.vx),
		vy: round1(player.vy),
		ts: Math.round(state.timeMs)
	};
}

function parseMe(value: unknown): RaidMe | null {
	if (!isRecord(value)) return null;
	const { x, y, a, hp, mh, l, w, r, m, d, s, k, n, vx, vy, ts } = value;
	if (!isCoord(x) || !isCoord(y) || !within(a, -100, 100)) return null;
	if (!within(mh, 1, 1e6) || !within(hp, 0, mh)) return null;
	if (!isInt(l) || l < 1 || l > 1000) return null;
	if (!(WEAPON_KINDS as readonly unknown[]).includes(w)) return null;
	if (!(RARITIES as readonly unknown[]).includes(r)) return null;
	if (!isInt(n) || n < 0 || n >= SHOTS_WRAP) return null;
	if (!isSpeed(vx) || !isSpeed(vy) || !isMs(ts)) return null;
	if ((m !== 0 && m !== 1) || (d !== 0 && d !== 1) || (s !== 0 && s !== 1) || (k !== 0 && k !== 1))
		return null;
	return {
		x,
		y,
		aim: a,
		hp,
		maxHp: mh,
		level: l,
		kind: w as WeaponKind,
		rarity: r as Rarity,
		moving: m === 1,
		down: d === 1,
		safe: s === 1,
		smoke: k === 1,
		shots: n,
		vx,
		vy,
		ts
	};
}

/** How stale a mate's report looks on this raid clock, ignoring clock jump outliers */
function reportAgeMs(state: RaidState, ts: number): number {
	const age = state.timeMs - ts;
	return age > 0 && age <= 1000 ? age : 0;
}

/** How far a mate's shot is drawn, and how fast */
const TRACER_SPEED = 900;
const TRACER_RANGE = 380;

/**
 * A mate's raider as they reported it: added on first sight (with their name), else updated to
 * glide there. New shots are drawn as tracers; their hits are settled on the mate's own device.
 */
export function applyMe(state: RaidState, me: RaidMe, id: string, name: string) {
	const vx = Number.isFinite(me.vx) ? me.vx : 0;
	const vy = Number.isFinite(me.vy) ? me.vy : 0;
	const ageMs = Number.isFinite(me.ts) ? reportAgeMs(state, me.ts) : 0;
	let mate = state.mates.find((candidate) => candidate.id === id);
	if (!mate) {
		mate = {
			id,
			name,
			x: me.x,
			y: me.y,
			tx: me.x,
			ty: me.y,
			aim: me.aim,
			hp: me.hp,
			maxHp: me.maxHp,
			level: me.level,
			kind: me.kind,
			rarity: me.rarity,
			moving: me.moving,
			stepPhase: 0,
			down: me.down,
			safe: me.safe,
			smoke: me.smoke,
			graceMs: 0,
			shots: me.shots,
			vx,
			vy,
			ageMs,
			jammerMs: 0
		} satisfies Mate;
		state.mates.push(mate);
		const defense = state.defense;
		if (defense && state.coop && !state.coop.mirror && !defense.voters.includes(id)) {
			defense.voters.push(id);
		}
		return;
	}
	const fired = (me.shots - mate.shots + SHOTS_WRAP) % SHOTS_WRAP;
	Object.assign(mate, {
		name,
		tx: me.x,
		ty: me.y,
		aim: me.aim,
		hp: me.hp,
		maxHp: me.maxHp,
		level: me.level,
		kind: me.kind,
		rarity: me.rarity,
		moving: me.moving,
		down: me.down,
		safe: me.safe,
		smoke: me.smoke,
		shots: me.shots,
		vx,
		vy,
		ageMs
	});
	const coop = state.coop;
	if (!coop || fired === 0 || me.down) return;
	for (let i = 0; i < Math.min(3, fired); i++) {
		const spread = (i - (Math.min(3, fired) - 1) / 2) * 0.05;
		coop.tracers.push({
			x: mate.x,
			y: mate.y,
			vx: Math.cos(me.aim + spread) * TRACER_SPEED,
			vy: Math.sin(me.aim + spread) * TRACER_SPEED,
			damage: 0,
			crit: false,
			rangeLeft: TRACER_RANGE,
			pierceLeft: 0,
			splash: 0,
			kind: me.kind,
			rail: false,
			flame: me.kind === 'flamethrower',
			burnMs: 0,
			burnDps: 0,
			hit: []
		});
	}
	if (coop.tracers.length > 30) coop.tracers.splice(0, coop.tracers.length - 30);
}

/** A mate left the raid: gone from the field and from the vote */
export function removeMate(state: RaidState, id: string) {
	state.mates = state.mates.filter((mate) => mate.id !== id);
	const defense = state.defense;
	if (defense) {
		defense.voters = defense.voters.filter((voter) => voter !== id);
		if (defense.vote) delete defense.vote.votes[id];
	}
	if (state.coop) delete state.coop.acks[id];
}

// -- The world -----------------------------------------------------------------------------------

/** Caps that keep a snapshot well below the relay's frame limit */
const MAX_ENEMIES = 64;
const MAX_ENEMY_BULLETS = 48;
const MAX_SHELLS = 32;
const MAX_FIRES = 32;
const MAX_LOOT = 24;
const MAX_TORNADOES = 6;
const MAX_POT_ITEMS = 24;

/**
 * An enemy on the wire: [id, archetype, variant, x, y, vx, vy, hp, maxHp, facing * 100, flags,
 * attackMs, slamMs, slamWindupMs, volleyMs, burnMs, burnDps, iceMs, jamTargetId (-1 none), jamMs]
 * with flags 1 jammed, 2 frozen, 4 circling the other way
 */
const ENEMY_FIELDS = 20;
/** An enemy shot: [x, y, vx, vy, damage, lifeMs, big] */
const BULLET_FIELDS = 7;
/** A shell: [id, fromX, fromY, x, y, ageMs, flightMs, radius, damage, flags (1 big, 2 fire)] */
const SHELL_FIELDS = 10;
/** Burning ground: [id, x, y, radius, ageMs, lifeMs, damage, tickMs] */
const FIRE_FIELDS = 8;
/** A dust devil: [id, x, y, vx, vy, ageMs, restMs] */
const TORNADO_FIELDS = 7;

export interface WireLoot {
	i: number;
	x: number;
	y: number;
	a: number;
	d: LootDrop;
}

export interface WireDefense {
	/** The command post's health */
	h: number;
	w: number;
	ts: number;
	br: number;
	p: { x: number; g: number; s: number; c: Crystal[]; r: GearItem[] };
	/** The open vote: time left and votes by player id ('l' leave, 's' stay) */
	v: { ms: number; v: Record<string, 'l' | 's'> } | null;
	/** Who votes, by player id */
	vs: string[];
	c: 0 | 1;
	/** The newest cleared wave (0 if none) and the last vote outcome */
	lw: number;
	vr: 'l' | 's' | null;
}

/** The world on the wire */
export interface WireSnap {
	/** Raid clock, time to the next spawn, to the next boss (-1 for none), to the next dust devil */
	t: number;
	sp: number;
	nb: number;
	tr: number;
	/** A boss fight won, and the time its victory lap has left */
	w: 0 | 1;
	vm: number;
	/** The raid ended for everyone: 1 over, 2 cashed out */
	o: 0 | 1 | 2;
	e: number[][];
	b: number[][];
	s: number[][];
	f: number[][];
	l: WireLoot[];
	tw: number[][];
	d: WireDefense | null;
	/** The newest hit batch applied, per mate */
	k: Record<string, number>;
	/** The world's id counter */
	n: number;
}

/** A parsed snapshot: the wire form, validated */
export type RaidSnap = WireSnap;

/** A spawn clock that never runs out (as tests set it) */
const NO_SPAWN_MS = 3_600_000;

/** Whether the world (not just this player's part in it) is over, and how */
export function worldEnd(state: RaidState): 0 | 1 | 2 {
	if (!state.over) return 0;
	const defense = state.defense;
	if (defense?.cashedOut) return 2;
	if (defense && defense.objective.hp <= 0) return 1;
	if (state.mode === 'boss' && (state.won || state.timeMs >= state.timeLimitMs)) return 1;
	return 0;
}

const voteCode = (choice: VoteChoice): 'l' | 's' => (choice === 'leave' ? 'l' : 's');

function encodeEnemy(enemy: Enemy): number[] {
	// Drones fly straight at their facing; the others report their walking speed
	const speed = enemy.flying ? enemy.speed * (enemy.jammed ? 1.3 : 1) : 0;
	const vx = enemy.flying ? Math.cos(enemy.facing) * speed : enemy.vx;
	const vy = enemy.flying ? Math.sin(enemy.facing) * speed : enemy.vy;
	const boss = enemy.archetype === 'boss';
	return [
		enemy.id,
		ARCHETYPES.indexOf(enemy.archetype),
		VARIANTS.indexOf(enemy.variant),
		Math.round(enemy.x),
		Math.round(enemy.y),
		Math.round(vx),
		Math.round(vy),
		Math.ceil(enemy.hp),
		Math.ceil(enemy.maxHp),
		Math.round(enemy.facing * 100),
		(enemy.jammed ? 1 : 0) | (enemy.frozen ? 2 : 0) | (enemy.strafe < 0 ? 4 : 0),
		Math.round(enemy.attackMs),
		boss ? Math.round(enemy.slamMs) : 0,
		boss ? Math.round(enemy.slamWindupMs) : 0,
		boss ? Math.round(enemy.volleyMs) : 0,
		Math.round(enemy.burnMs),
		Math.round(enemy.burnDps),
		Math.round(enemy.iceMs),
		enemy.jamTargetId ?? -1,
		Math.round(enemy.jamMs)
	];
}

/** Only the fields an item has, so nothing else rides along */
function cleanGear(item: GearItem): GearItem {
	if (item.type === 'weapon') {
		const weapon: WeaponItem = {
			id: item.id,
			type: 'weapon',
			kind: item.kind,
			rarity: item.rarity,
			level: item.level
		};
		if (item.crystals) weapon.crystals = item.crystals.map(cleanCrystal);
		return weapon;
	}
	const armor: ArmorItem = {
		id: item.id,
		type: 'armor',
		slot: item.slot,
		rarity: item.rarity,
		level: item.level
	};
	if (item.perk) armor.perk = item.perk;
	return armor;
}

const cleanCrystal = (crystal: Crystal): Crystal => ({
	kind: crystal.kind,
	rarity: crystal.rarity
});

function cleanDrop(drop: LootDrop): LootDrop {
	switch (drop.type) {
		case 'gear':
			return { type: 'gear', item: cleanGear(drop.item) };
		case 'crystal':
			return { type: 'crystal', crystal: cleanCrystal(drop.crystal) };
		case 'gold':
		case 'scrap':
			return { type: drop.type, amount: drop.amount };
		default:
			return { type: drop.type };
	}
}

/** The keeper's world for the wire; `you` is this player's id (the local player votes as SELF) */
export function snapshotOf(state: RaidState, you: string): WireSnap {
	const defense = state.defense;
	const asId = (voter: string) => (voter === SELF ? you : voter);
	return {
		t: Math.round(state.timeMs),
		sp: Number.isFinite(state.spawnMs) ? Math.round(state.spawnMs) : NO_SPAWN_MS,
		nb: Number.isFinite(state.nextBossMs) ? Math.round(state.nextBossMs) : -1,
		tr: Math.round(state.tornadoRiseMs),
		w: state.won ? 1 : 0,
		vm: Math.round(Math.max(0, state.victoryMs)),
		o: worldEnd(state),
		e: state.enemies
			.filter((enemy) => enemy.hp > 0)
			.slice(0, MAX_ENEMIES)
			.map(encodeEnemy),
		b: state.enemyBullets
			.slice(-MAX_ENEMY_BULLETS)
			.map((bullet) => [
				Math.round(bullet.x),
				Math.round(bullet.y),
				Math.round(bullet.vx),
				Math.round(bullet.vy),
				round1(bullet.damage),
				Math.round(Math.max(0, bullet.lifeMs)),
				bullet.big ? 1 : 0
			]),
		s: state.shells
			.slice(-MAX_SHELLS)
			.map((shell) => [
				shell.id,
				Math.round(shell.fromX),
				Math.round(shell.fromY),
				Math.round(shell.x),
				Math.round(shell.y),
				Math.round(shell.ageMs),
				Math.round(shell.flightMs),
				Math.round(shell.radius),
				round1(shell.damage),
				(shell.big ? 1 : 0) | (shell.fire ? 2 : 0)
			]),
		f: state.fires
			.filter((fire) => fire.hostile)
			.slice(-MAX_FIRES)
			.map((fire) => [
				fire.id,
				Math.round(fire.x),
				Math.round(fire.y),
				Math.round(fire.radius),
				Math.round(fire.ageMs),
				Math.round(fire.lifeMs),
				round1(fire.damage),
				Math.round(Math.max(0, fire.tickMs))
			]),
		l: state.loot.slice(-MAX_LOOT).map((loot) => ({
			i: loot.id,
			x: Math.round(loot.x),
			y: Math.round(loot.y),
			a: Math.round(loot.ageMs),
			d: cleanDrop(loot.drop)
		})),
		tw: state.tornadoes
			.slice(0, MAX_TORNADOES)
			.map((tornado) => [
				tornado.id,
				Math.round(tornado.x),
				Math.round(tornado.y),
				Math.round(tornado.vx),
				Math.round(tornado.vy),
				Math.round(tornado.ageMs),
				Math.round(tornado.restMs)
			]),
		d: defense
			? {
					h: Math.ceil(defense.objective.hp),
					w: defense.wave,
					ts: defense.toSpawn,
					br: Math.round(Math.max(0, defense.breakMs)),
					p: {
						x: round1(defense.pot.xp),
						g: Math.round(defense.pot.gold),
						s: Math.round(defense.pot.scrap),
						c: defense.pot.crystals.slice(0, MAX_POT_ITEMS).map(cleanCrystal),
						r: defense.pot.gear.slice(0, MAX_POT_ITEMS).map(cleanGear)
					},
					v: defense.vote
						? {
								ms: Math.round(Math.max(0, defense.vote.ms)),
								v: Object.fromEntries(
									Object.entries(defense.vote.votes).map(([voter, choice]) => [
										asId(voter),
										voteCode(choice)
									])
								)
							}
						: null,
					vs: defense.voters.map(asId),
					c: defense.cashedOut ? 1 : 0,
					lw: defense.lastClearedWave,
					vr: defense.lastVoteResult === null ? null : voteCode(defense.lastVoteResult)
				}
			: null,
		k: { ...(state.coop?.acks ?? {}) },
		n: state.nextId
	};
}

function parseEnemyTuple(value: unknown): number[] | null {
	const tuple = numbers(value, ENEMY_FIELDS);
	if (!tuple) return null;
	const [id, archetype, variant, x, y, vx, vy, hp, maxHp, facing, flags] = tuple;
	if (!isId(id) || !isInt(archetype) || archetype < 0 || archetype >= ARCHETYPES.length)
		return null;
	if (!isInt(variant) || variant < 0 || variant >= VARIANTS.length) return null;
	if (!isCoord(x) || !isCoord(y) || !isSpeed(vx) || !isSpeed(vy)) return null;
	if (!isAmount(maxHp) || maxHp <= 0 || !within(hp, 0, maxHp)) return null;
	if (!within(facing, -10_000, 10_000) || !isInt(flags) || flags < 0 || flags > 7) return null;
	const [attackMs, slamMs, slamWindupMs, volleyMs, burnMs, burnDps, iceMs, jamTarget, jamMs] =
		tuple.slice(11);
	if (![attackMs, slamMs, slamWindupMs, volleyMs, burnMs, iceMs, jamMs].every(isMs)) return null;
	if (!isAmount(burnDps) || !isInt(jamTarget) || jamTarget < -1 || jamTarget > 1e9) return null;
	return tuple;
}

function parseBulletTuple(value: unknown): number[] | null {
	const tuple = numbers(value, BULLET_FIELDS);
	if (!tuple) return null;
	const [x, y, vx, vy, damage, lifeMs] = tuple;
	if (!isCoord(x) || !isCoord(y) || !isSpeed(vx) || !isSpeed(vy)) return null;
	return isAmount(damage) && isMs(lifeMs) ? tuple : null;
}

function parseShellTuple(value: unknown): number[] | null {
	const tuple = numbers(value, SHELL_FIELDS);
	if (!tuple) return null;
	const [id, fromX, fromY, x, y, ageMs, flightMs, radius, damage, flags] = tuple;
	if (!isId(id) || ![fromX, fromY, x, y].every(isCoord)) return null;
	if (!isMs(ageMs) || !isMs(flightMs) || flightMs <= 0 || !within(radius, 0, 1000)) return null;
	return isAmount(damage) && isInt(flags) && flags >= 0 && flags <= 3 ? tuple : null;
}

function parseFireTuple(value: unknown): number[] | null {
	const tuple = numbers(value, FIRE_FIELDS);
	if (!tuple) return null;
	const [id, x, y, radius, ageMs, lifeMs, damage, tickMs] = tuple;
	if (!isId(id) || !isCoord(x) || !isCoord(y) || !within(radius, 0, 1000)) return null;
	return isMs(ageMs) && isMs(lifeMs) && isAmount(damage) && isMs(tickMs) ? tuple : null;
}

function parseTornadoTuple(value: unknown): number[] | null {
	const tuple = numbers(value, TORNADO_FIELDS);
	if (!tuple) return null;
	const [id, x, y, vx, vy, ageMs, restMs] = tuple;
	if (!isId(id) || !isCoord(x) || !isCoord(y) || !isSpeed(vx) || !isSpeed(vy)) return null;
	return isMs(ageMs) && isMs(restMs) ? tuple : null;
}

const isCount = (value: unknown): value is number => isInt(value) && value >= 1 && value <= 1e7;

/** A piece of loot as it may lie on the ground (or be handed to a mate) */
export function parseDrop(value: unknown): LootDrop | null {
	if (!isRecord(value)) return null;
	switch (value.type) {
		case 'gear':
			return isGear(value.item) ? { type: 'gear', item: cleanGear(value.item) } : null;
		case 'crystal':
			return isCrystal(value.crystal)
				? { type: 'crystal', crystal: cleanCrystal(value.crystal) }
				: null;
		case 'gold':
		case 'scrap':
			return isCount(value.amount) ? { type: value.type, amount: value.amount } : null;
		case 'medkit':
		case 'weapon-kit':
		case 'armor-kit':
			return { type: value.type };
		default:
			return null;
	}
}

function parseLoot(value: unknown): WireLoot | null {
	if (!isRecord(value)) return null;
	const { i, x, y, a } = value;
	if (!isId(i) || !isCoord(x) || !isCoord(y) || !isMs(a)) return null;
	const drop = parseDrop(value.d);
	return drop ? { i, x, y, a, d: drop } : null;
}

function parseDefense(value: unknown): WireDefense | null {
	if (!isRecord(value)) return null;
	const { h, w, ts, br, p, v, vs, c, lw, vr } = value;
	if (!isAmount(h) || !isInt(w) || w < 0 || w > 100_000) return null;
	if (!isInt(ts) || ts < 0 || ts > 10_000 || !isMs(br)) return null;
	if (!isRecord(p) || !isAmount(p.x) || !isAmount(p.g) || !isAmount(p.s)) return null;
	const crystals = list(p.c, MAX_POT_ITEMS);
	const gear = list(p.r, MAX_POT_ITEMS);
	if (!crystals || !gear || !crystals.every(isCrystal) || !gear.every(isGear)) return null;
	const voters = list(vs, 3);
	if (!voters || !voters.every(isPeerId)) return null;
	if (!isInt(lw) || lw < 0 || lw > 100_000) return null;
	if (vr !== null && vr !== 'l' && vr !== 's') return null;
	const vrCode: 'l' | 's' | null = vr === 'l' ? 'l' : vr === 's' ? 's' : null;
	let vote: WireDefense['v'] = null;
	if (v !== null) {
		if (!isRecord(v) || !isMs(v.ms) || !isRecord(v.v)) return null;
		const votes = Object.entries(v.v);
		if (votes.length > 3) return null;
		if (!votes.every(([voter, choice]) => isPeerId(voter) && (choice === 'l' || choice === 's'))) {
			return null;
		}
		vote = { ms: v.ms, v: Object.fromEntries(votes) as Record<string, 'l' | 's'> };
	}
	return {
		h,
		w,
		ts,
		br,
		p: {
			x: p.x,
			g: p.g,
			s: p.s,
			c: (crystals as Crystal[]).map(cleanCrystal),
			r: (gear as GearItem[]).map(cleanGear)
		},
		v: vote,
		vs: voters as string[],
		c: c === 1 ? 1 : 0,
		lw,
		vr: vrCode
	};
}

function parseSnap(value: unknown): RaidSnap | null {
	if (!isRecord(value)) return null;
	const { t, sp, nb, tr, w, vm, o, k, n } = value;
	if (!isMs(t) || !within(sp, -60_000, 3_600_000) || !isMs(tr) || !isMs(vm)) return null;
	if (!(nb === -1 || within(nb, -60_000, 3_600_000 * 10))) return null;
	if (o !== 0 && o !== 1 && o !== 2) return null;
	if (!isId(n)) return null;
	const enemies = list(value.e, MAX_ENEMIES);
	const bullets = list(value.b, MAX_ENEMY_BULLETS);
	const shells = list(value.s, MAX_SHELLS);
	const fires = list(value.f, MAX_FIRES);
	const loot = list(value.l, MAX_LOOT);
	const tornadoes = list(value.tw, MAX_TORNADOES);
	if (!enemies || !bullets || !shells || !fires || !loot || !tornadoes) return null;
	const e = all(enemies, parseEnemyTuple);
	const b = all(bullets, parseBulletTuple);
	const s = all(shells, parseShellTuple);
	const f = all(fires, parseFireTuple);
	const l = all(loot, parseLoot);
	const tw = all(tornadoes, parseTornadoTuple);
	if (!e || !b || !s || !f || !l || !tw) return null;
	let d: WireDefense | null = null;
	if (value.d !== null && value.d !== undefined) {
		d = parseDefense(value.d);
		if (!d) return null;
	}
	if (!isRecord(k)) return null;
	const acks = Object.entries(k);
	if (acks.length > 3 || !acks.every(([id, seq]) => isPeerId(id) && isId(seq))) return null;
	return {
		t,
		sp,
		nb,
		tr,
		w: w === 1 ? 1 : 0,
		vm,
		o,
		e,
		b,
		s,
		f,
		l,
		tw,
		d,
		k: Object.fromEntries(acks) as Record<string, number>,
		n
	};
}

/** An enemy first seen in a snapshot, with what its archetype and variant say */
function newEnemy(tuple: number[]): Enemy {
	const archetype = ARCHETYPES[tuple[1]];
	const variant: Variant = isElite(archetype) ? 'normal' : VARIANTS[tuple[2]];
	const spec = ARCHETYPE_SPECS[archetype];
	const variantSpec = VARIANT_SPECS[variant];
	return {
		id: tuple[0],
		archetype,
		variant,
		x: tuple[3],
		y: tuple[4],
		vx: 0,
		vy: 0,
		hp: 0,
		maxHp: 1,
		speed: spec.speed * variantSpec.speed,
		damage: spec.damage * variantSpec.damage,
		radius: spec.radius * variantSpec.radius,
		attackMs: 0,
		flashMs: 0,
		facing: 0,
		slamMs: BOSS_SLAM_EVERY_MS * 0.6,
		slamWindupMs: 0,
		volleyMs: BOSS_VOLLEY_EVERY_MS,
		strafe: 1,
		phase: (tuple[0] * 1.7) % 10,
		flying: archetype === 'drone',
		frozen: false,
		iceMs: 0,
		jammed: false,
		jamTargetId: null,
		jamMs: 0,
		burnMs: 0,
		burnDps: 0,
		burnTickMs: BURN_TICK_MS,
		lastBy: null,
		burnBy: null
	};
}

/** Enemies further off than this from their reported spot jump there instead of gliding */
const SNAP_DISTANCE = 200;

/**
 * Mirrors the keeper's world. Enemies keep their spot and glide towards the reported one; damage
 * of this player's the keeper has not confirmed yet stays subtracted, so enemies do not heal back
 * up. Returns the events this brings (a boss fight won, the raid over).
 */
export function applySnapshot(state: RaidState, snap: RaidSnap, you: string): RaidEvent[] {
	const coop = state.coop;
	if (!coop?.mirror) return [];
	const events: RaidEvent[] = [];

	// Batches the keeper confirmed are in the reported health now
	const ack = snap.k[you] ?? 0;
	coop.pending = coop.pending.filter((batch) => batch.seq > ack);

	const previous = new Map(state.enemies.map((enemy) => [enemy.id, enemy]));
	const enemies: Enemy[] = [];
	const glide = new Map<number, { x: number; y: number }>();
	for (const tuple of snap.e) {
		const id = tuple[0];
		const hp = tuple[7] - unconfirmedDamage(state, id);
		if (hp <= 0) continue;
		const seen = previous.get(id);
		const enemy = seen ?? newEnemy(tuple);
		// A boss walking in is announced here too
		if (!seen && enemy.archetype === 'boss' && !coop.bosses.has(id)) {
			coop.bosses.add(id);
			events.push({ type: 'boss-spawn', variant: enemy.variant });
		}
		const [x, y, vx, vy] = tuple.slice(3, 7);
		if (Math.hypot(enemy.x - x, enemy.y - y) > SNAP_DISTANCE) {
			enemy.x = x;
			enemy.y = y;
		}
		enemy.vx = vx;
		enemy.vy = vy;
		enemy.hp = hp;
		enemy.maxHp = tuple[8];
		enemy.facing = tuple[9] / 100;
		const flags = tuple[10];
		enemy.jammed = (flags & 1) !== 0;
		enemy.frozen = (flags & 2) !== 0;
		enemy.strafe = (flags & 4) !== 0 ? -1 : 1;
		enemy.attackMs = tuple[11];
		enemy.slamMs = tuple[12];
		enemy.slamWindupMs = tuple[13];
		enemy.volleyMs = tuple[14];
		// A fire this player just lit keeps burning here until the keeper reports it
		enemy.burnDps = enemy.burnMs > 0 ? Math.max(tuple[16], enemy.burnDps) : tuple[16];
		enemy.burnMs = Math.max(tuple[15], enemy.burnMs);
		enemy.iceMs = tuple[17];
		enemy.jamTargetId = tuple[18] >= 0 ? tuple[18] : null;
		enemy.jamMs = tuple[19];
		enemies.push(enemy);
		glide.set(id, { x, y });
	}
	state.enemies = enemies;
	coop.glide = glide;

	state.enemyBullets = snap.b.map(([x, y, vx, vy, damage, lifeMs, big]): EnemyBullet => ({
		x,
		y,
		vx,
		vy,
		damage,
		lifeMs,
		big: big === 1
	}));
	state.shells = snap.s
		.filter((tuple) => !coop.spent.has(tuple[0]))
		.map(([id, fromX, fromY, x, y, ageMs, flightMs, radius, damage, flags]): Shell => ({
			id,
			fromX,
			fromY,
			x,
			y,
			ageMs,
			flightMs,
			radius,
			damage,
			big: (flags & 1) !== 0,
			fire: (flags & 2) !== 0
		}));
	const hostile = snap.f.map(([id, x, y, radius, ageMs, lifeMs, damage, tickMs]): FirePool => ({
		id,
		x,
		y,
		radius,
		ageMs,
		lifeMs,
		burnMs: 0,
		burnDps: 0,
		trail: false,
		hostile: true,
		damage,
		tickMs
	}));
	state.fires = [...state.fires.filter((fire) => !fire.hostile), ...hostile];
	state.loot = snap.l
		.filter((loot) => !coop.claimed.has(loot.i))
		.map((loot): Loot => ({ id: loot.i, x: loot.x, y: loot.y, drop: loot.d, ageMs: loot.a }));
	state.tornadoes = snap.tw.map(([id, x, y, vx, vy, ageMs, restMs]): Tornado => ({
		id,
		x,
		y,
		vx,
		vy,
		ageMs,
		restMs,
		captives: []
	}));

	state.timeMs = snap.t;
	state.spawnMs = snap.sp >= NO_SPAWN_MS ? Infinity : snap.sp;
	state.nextBossMs = snap.nb < 0 ? Infinity : snap.nb;
	state.tornadoRiseMs = snap.tr;
	state.nextId = Math.max(state.nextId, snap.n);

	const defense = state.defense;
	if (defense && snap.d) {
		const asLocal = (voter: string) => (voter === you ? SELF : voter);
		defense.objective.hp = Math.min(defense.objective.maxHp, snap.d.h);
		if (snap.d.lw > defense.lastClearedWave) {
			for (let wave = defense.lastClearedWave + 1; wave <= snap.d.lw; wave++) {
				events.push({
					type: 'wave-cleared',
					wave,
					vote: wave % DEFENSE_CHECKPOINT === 0
				});
			}
			defense.lastClearedWave = snap.d.lw;
		}
		const voteResult: VoteChoice | null =
			snap.d.vr === null ? null : snap.d.vr === 'l' ? 'leave' : 'stay';
		if (voteResult !== null && voteResult !== defense.lastVoteResult) {
			events.push({ type: 'vote-result', choice: voteResult });
		}
		defense.lastVoteResult = voteResult;
		if (snap.d.w > defense.wave) {
			events.push({ type: 'wave', wave: snap.d.w, boss: snap.d.w % DEFENSE_CHECKPOINT === 0 });
		}
		defense.wave = snap.d.w;
		defense.toSpawn = snap.d.ts;
		defense.breakMs = snap.d.br;
		defense.pot = {
			xp: snap.d.p.x,
			gold: snap.d.p.g,
			scrap: snap.d.p.s,
			crystals: snap.d.p.c,
			gear: snap.d.p.r
		};
		defense.voters = snap.d.vs.map(asLocal);
		if (!defense.voters.includes(SELF)) defense.voters.unshift(SELF);
		defense.vote = snap.d.v
			? {
					ms: snap.d.v.ms,
					votes: Object.fromEntries(
						Object.entries(snap.d.v.v).map(([voter, choice]) => [
							asLocal(voter),
							choice === 'l' ? 'leave' : 'stay'
						])
					) as Record<string, VoteChoice>
				}
			: null;
	}

	if (snap.w === 1 && !state.won) {
		// The boss fell in the keeper's world
		const boss = [...previous.values()].find((enemy) => enemy.archetype === 'boss');
		state.won = true;
		state.player.firing = false;
		events.push({ type: 'victory', x: boss?.x ?? state.player.x, y: boss?.y ?? state.player.y });
	}
	if (state.won) state.victoryMs = snap.vm;

	if (snap.o !== 0 && !state.over) {
		if (snap.o === 2) {
			cashOut(state, events);
		} else {
			if (defense && defense.objective.hp <= 0) events.push({ type: 'objective-lost' });
			state.down = false;
			state.over = true;
			events.push({ type: 'over' });
		}
	}
	return events;
}

// -- Acts ----------------------------------------------------------------------------------------

export type RaidAct =
	/** A mirroring player's damage since the last batch, numbered: [enemy, damage, crit, burnMs, burnDps] */
	| { t: 'h'; n: number; h: [number, number, 0 | 1, number, number][] }
	/** An enemy in the keeper's world hit this player for this plain damage */
	| { t: 'd'; e: number; v: number }
	/** The keeper's world credits this player with a kill */
	| { t: 'k'; a: Archetype; v: Variant; p: number; x: number; y: number }
	/** The keeper's world hands this player a piece of loot */
	| { t: 'l'; d: LootDrop; x: number; y: number }
	/** A vote on cashing out a defense */
	| { t: 'v'; c: VoteChoice }
	/** A mirroring player's jammer helmet threw enemy drone e at target v (or nowhere) */
	| { t: 'j'; e: number; v: number | null }
	/** A mirroring player's quake or revive blast shoved enemies around their reported spot */
	| { t: 'p'; k: 'quake' | 'revive' }
	/** A keeper's dust devil caught or spat out this player */
	| { t: 's'; k: 'catch' | 'spit'; ms: number; x: number; y: number; vx: number; vy: number };

/** A batch never holds more enemies than a world has */
const MAX_HITS = MAX_ENEMIES;

/** The wire form of a hit batch */
export function hitsAct(seq: number, hits: [number, HitRecord][]): RaidAct {
	return {
		t: 'h',
		n: seq,
		h: hits
			.slice(0, MAX_HITS)
			.map(([id, hit]) => [
				id,
				round1(hit.damage),
				hit.crit ? 1 : 0,
				Math.round(hit.burnMs),
				round1(hit.burnDps)
			])
	};
}

/** A parsed hit batch as the rules take it */
export function hitRecords(act: Extract<RaidAct, { t: 'h' }>): [number, HitRecord][] {
	return act.h.map(([id, damage, crit, burnMs, burnDps]) => [
		id,
		{ damage, crit: crit === 1, burnMs, burnDps }
	]);
}

const isArchetype = (value: unknown): value is Archetype =>
	(ARCHETYPES as readonly unknown[]).includes(value);

const isVariant = (value: unknown): value is Variant =>
	(VARIANTS as readonly unknown[]).includes(value);

function parseHit(value: unknown): [number, number, 0 | 1, number, number] | null {
	const tuple = numbers(value, 5);
	if (!tuple) return null;
	const [id, damage, crit, burnMs, burnDps] = tuple;
	if (!isId(id) || !within(damage, 0, 1e7) || (crit !== 0 && crit !== 1)) return null;
	if (!within(burnMs, 0, 60_000) || !within(burnDps, 0, 1e6)) return null;
	return [id, damage, crit, burnMs, burnDps];
}

function parseAct(value: unknown): RaidAct | null {
	if (!isRecord(value)) return null;
	switch (value.t) {
		case 'h': {
			if (!isInt(value.n) || value.n < 1 || value.n > 1e9) return null;
			const raw = list(value.h, MAX_HITS);
			const hits = raw && all(raw, parseHit);
			return hits && hits.length > 0 ? { t: 'h', n: value.n, h: hits } : null;
		}
		case 'd':
			if (!isId(value.e) || !within(value.v, 0, 1e6)) return null;
			return { t: 'd', e: value.e, v: value.v };
		case 'k': {
			const { a, v, p, x, y } = value;
			if (!isArchetype(a) || !isVariant(v) || !within(p, 0, 1e6)) return null;
			if (!isCoord(x) || !isCoord(y)) return null;
			return { t: 'k', a, v, p, x, y };
		}
		case 'l': {
			const drop = parseDrop(value.d);
			if (!drop || !isCoord(value.x) || !isCoord(value.y)) return null;
			return { t: 'l', d: drop, x: value.x, y: value.y };
		}
		case 'v':
			return value.c === 'leave' || value.c === 'stay' ? { t: 'v', c: value.c } : null;
		case 'j': {
			const e = value.e;
			const v = value.v;
			if (!isId(e) || (v !== null && !isId(v))) return null;
			return { t: 'j', e, v: v === null ? null : isId(v) ? v : null };
		}
		case 'p':
			return value.k === 'quake' || value.k === 'revive' ? { t: 'p', k: value.k } : null;
		case 's': {
			const { k, ms, x, y, vx, vy } = value;
			if (k !== 'catch' && k !== 'spit') return null;
			if (!isMs(ms) || ms <= 0 || !isCoord(x) || !isCoord(y) || !isSpeed(vx) || !isSpeed(vy))
				return null;
			return { t: 's', k, ms, x, y, vx, vy };
		}
		default:
			return null;
	}
}

export const raidCodec: CoopCodec<RaidInfo, RaidMe, RaidSnap, RaidAct> = {
	game: 'raid',
	parseInfo,
	parseMe,
	parseSnap,
	parseAct
};
