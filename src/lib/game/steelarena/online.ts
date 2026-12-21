/*
 * Steel Arena between squad mates: one shared arena over the co-op session
 * (src/lib/game/coop/session.svelte.ts). The match's keeper runs the real rules and sends the
 * world as a compact snapshot; every player drives their own tank on their own device and sends
 * it as their "me"; shells and mines of a mate are acts to the keeper, and the hits and XP the
 * keeper sees for a mate go back to that mate as acts. Everything a mate sends is validated here
 * before the store or the rules touch it.
 */
import type { CoopCodec } from '#lib/game/coop/session.svelte.js';
import { COOP_RENDER_DELAY_MS, Track } from '#lib/game/coop/smooth.js';
import {
	BASE_BULLET_HP,
	BOT_PERSONALITIES,
	CLASSES,
	DROP_FALL_MS,
	DROP_LIFE_MS,
	DROP_ORDER,
	ENEMY_BULLET_HP,
	ENEMY_KINDS,
	ENEMY_ORDER,
	FUEL_BLAST_RADIUS,
	MINE_ARM_MS,
	MINE_LIFE_MS,
	ARENA_SIZE,
	ARENA_WALL,
	SHAPE_KINDS,
	SHAPE_ORDER,
	type ArenaMode,
	type ClassId
} from './config.js';
import {
	ageDrops,
	stepAllies,
	stepPlayer,
	takeDrops,
	NO_INPUT,
	type AllyReport,
	type AllyShot,
	type ArenaEvent,
	type ArenaInput,
	type ArenaState,
	type Bullet,
	type Drop,
	type Enemy,
	type Mine,
	type Shape
} from './step.js';

const CLASS_IDS = Object.keys(CLASSES) as ClassId[];

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

const isNum = (value: unknown): value is number =>
	typeof value === 'number' && Number.isFinite(value);

const isInt = (value: unknown): value is number => isNum(value) && Number.isInteger(value);

const isMode = (value: unknown): value is ArenaMode => value === 'ffa' || value === 'tdm';

const isClass = (value: unknown): value is ClassId => CLASS_IDS.includes(value as ClassId);

/** Coordinates stay a little outside the arena at most */
const inArena = (value: unknown): value is number =>
	isNum(value) && value >= -100 && value <= ARENA_SIZE + 100;

/** Speeds of anything in the arena stay well below this */
const isSpeed = (value: unknown): value is number => isNum(value) && Math.abs(value) <= 4000;

// -- What a match is ---------------------------------------------------------------------------

export interface SteelInfo {
	mode: ArenaMode;
	/** Builds the same map on every device before the first snapshot arrives */
	seed: number;
}

function parseInfo(value: unknown): SteelInfo | null {
	if (!isRecord(value) || !isMode(value.mode) || !isInt(value.seed)) return null;
	if (value.seed < 0 || value.seed > 0xffffffff) return null;
	return { mode: value.mode, seed: value.seed };
}

// -- A player's own tank -----------------------------------------------------------------------

/** A tank as its own device reports it; hp 0 is a fallen player watching the match go on */
export type SteelMe = AllyReport;

/** A tank on the wire */
export interface WireMe {
	x: number;
	y: number;
	a: number;
	tu: number;
	hp: number;
	mhp: number;
	lv: number;
	c: ClassId;
	cm: 0 | 1;
	/** Behind a shield; missing from older versions */
	sh?: 0 | 1;
	rd: number;
}

/** The wire form of a player's tank: short keys, rounded numbers */
export function encodeMe(state: ArenaState, camo: boolean, ramDps: number): WireMe {
	const player = state.player;
	return {
		x: Math.round(player.x),
		y: Math.round(player.y),
		a: round2(player.angle),
		tu: round2(player.turret),
		hp: Math.max(0, Math.round(player.hp * 10) / 10),
		mhp: Math.round(player.maxHp),
		lv: player.level,
		c: player.classId,
		cm: camo ? 1 : 0,
		sh: player.shieldMs > 0 ? 1 : 0,
		rd: Math.round(ramDps * 10) / 10
	};
}

function parseMe(value: unknown): SteelMe | null {
	if (!isRecord(value)) return null;
	const { x, y, a, tu, hp, mhp, lv, c, cm, sh, rd } = value;
	if (!inArena(x) || !inArena(y) || !isNum(a) || !isNum(tu)) return null;
	if (!isClass(c)) return null;
	if (!isNum(mhp) || mhp <= 0 || mhp > 100000) return null;
	if (!isNum(hp) || hp < 0 || hp > mhp) return null;
	if (!isNum(lv) || lv < 1) return null;
	if (!isNum(rd) || rd < 0 || rd > 10000) return null;
	return {
		x,
		y,
		angle: a,
		turret: tu,
		hp,
		maxHp: mhp,
		level: Math.min(999, Math.floor(lv)),
		classId: c,
		camo: cm === 1,
		shield: sh === 1,
		ramDps: rd
	};
}

// -- Acts ----------------------------------------------------------------------------------------

export type SteelAct =
	/** A mate fired: the shells, for the keeper's world */
	| { t: 'fire'; b: AllyShot[] }
	/** A mate laid a mine */
	| { t: 'mine'; x: number; y: number; damage: number }
	/** A mate drove over a supply crate */
	| { t: 'take'; id: number }
	/** The keeper saw this player's tank take damage */
	| { t: 'hurt'; d: number }
	/** The keeper saw this player's shell or mine destroy something */
	| { t: 'xp'; xp: number; kills: number };

/** A mate's shells are bounded like the player's own: no hull fires more than this at once */
export const MAX_SHOTS = 8;

function parseShot(value: unknown): AllyShot | null {
	if (!isRecord(value)) return null;
	const { x, y, vx, vy, radius, damage, hp, lifeMs, splash, rocket } = value;
	if (!inArena(x) || !inArena(y) || !isSpeed(vx) || !isSpeed(vy)) return null;
	if (!isNum(radius) || radius <= 0 || radius > 40) return null;
	if (!isNum(damage) || damage < 0 || damage > 2000) return null;
	if (!isNum(hp) || hp <= 0 || hp > 2000) return null;
	if (!isNum(lifeMs) || lifeMs <= 0 || lifeMs > 10000) return null;
	if (!isNum(splash) || splash < 0 || splash > 300) return null;
	return { x, y, vx, vy, radius, damage, hp, lifeMs, splash, rocket: rocket === true };
}

/** A shell this player just fired, rounded for the wire */
export function encodeShot(bullet: Bullet): AllyShot {
	return {
		x: Math.round(bullet.x),
		y: Math.round(bullet.y),
		vx: Math.round(bullet.vx),
		vy: Math.round(bullet.vy),
		radius: round1(bullet.radius),
		damage: round1(bullet.damage),
		hp: round1(bullet.hp),
		lifeMs: Math.round(bullet.lifeMs),
		splash: Math.round(bullet.splash),
		rocket: bullet.rocket
	};
}

function parseAct(value: unknown): SteelAct | null {
	if (!isRecord(value)) return null;
	switch (value.t) {
		case 'fire': {
			if (!Array.isArray(value.b) || value.b.length === 0 || value.b.length > MAX_SHOTS) {
				return null;
			}
			const shots = value.b.map(parseShot);
			if (shots.some((shot) => shot === null)) return null;
			return { t: 'fire', b: shots as AllyShot[] };
		}
		case 'mine': {
			const { x, y, damage } = value;
			if (!inArena(x) || !inArena(y) || !isNum(damage) || damage < 0 || damage > 5000) {
				return null;
			}
			return { t: 'mine', x, y, damage };
		}
		case 'take':
			return isInt(value.id) && value.id >= 0 ? { t: 'take', id: value.id } : null;
		case 'hurt':
			if (!isNum(value.d) || value.d <= 0 || value.d > 100000) return null;
			return { t: 'hurt', d: value.d };
		case 'xp':
			if (!isNum(value.xp) || value.xp < 0 || value.xp > 1_000_000) return null;
			if (!isInt(value.kills) || value.kills < 0 || value.kills > 100) return null;
			return { t: 'xp', xp: value.xp, kills: value.kills };
	}
	return null;
}

// -- The world ---------------------------------------------------------------------------------

/** At most this many shells go into one snapshot (the newest), to keep frames small */
export const SNAP_MAX_BULLETS = 140;
const SNAP_MAX_ENEMIES = 48;
const SNAP_MAX_SHAPES = 96;
const SNAP_MAX_MINES = 32;
const SNAP_MAX_DROPS = 16;

/** The world as the keeper sends it */
export interface SteelSnap {
	nextId: number;
	nextTeam: number;
	teamScores: [number, number];
	zoneStrikeMs: [number, number];
	spawnTimerMs: number;
	enemies: Enemy[];
	shapes: Shape[];
	/** Shells, each with the id of the player who fired it (null for the AI) */
	bullets: (Omit<Bullet, 'id' | 'by'> & { by: string | null })[];
	mines: (Omit<Mine, 'id' | 'by'> & { by: string | null })[];
	drops: Drop[];
}

const round1 = (value: number) => Math.round(value * 10) / 10;
const round2 = (value: number) => Math.round(value * 100) / 100;

/** Packs the world into the wire form; `you` is the keeper's own id, for its own shells */
export function encodeWorld(state: ArenaState, you: string): Record<string, unknown> {
	const who: string[] = [];
	const whoIndex = (id: string | undefined) => {
		const key = id ?? you;
		let index = who.indexOf(key);
		if (index < 0) index = who.push(key) - 1;
		return index;
	};
	const bullets = state.bullets.slice(-SNAP_MAX_BULLETS);
	return {
		id: state.nextId,
		nt: state.nextTeam,
		ts: state.teamScores,
		zs: state.zoneStrikeMs.map((ms) => Math.round(ms)),
		sp: Math.round(state.spawnTimerMs),
		e: state.enemies
			.slice(0, SNAP_MAX_ENEMIES)
			.map((enemy) => [
				enemy.id,
				ENEMY_ORDER.indexOf(enemy.kind),
				enemy.team,
				Math.round(enemy.x),
				Math.round(enemy.y),
				round2(enemy.angle),
				round2(enemy.turret),
				round1(enemy.hp),
				Math.round(enemy.maxHp),
				BOT_PERSONALITIES.indexOf(enemy.personality),
				Math.round(enemy.spawnMs),
				Math.round(enemy.slowMs)
			]),
		s: state.shapes
			.slice(0, SNAP_MAX_SHAPES)
			.map((shape) => [
				shape.id,
				SHAPE_ORDER.indexOf(shape.kind),
				Math.round(shape.x),
				Math.round(shape.y),
				round1(shape.vx),
				round1(shape.vy),
				round1(shape.hp),
				round2(shape.rotation),
				round2(shape.spin)
			]),
		b: bullets.map((bullet) => [
			bullet.owner === 'enemy' ? -1 : whoIndex(bullet.by),
			bullet.team,
			Math.round(bullet.x),
			Math.round(bullet.y),
			Math.round(bullet.vx),
			Math.round(bullet.vy),
			round1(bullet.radius),
			round1(bullet.damage),
			round1(bullet.hp),
			Math.round(bullet.lifeMs),
			Math.round(bullet.splash),
			bullet.rocket ? 1 : 0
		]),
		m: state.mines
			.slice(-SNAP_MAX_MINES)
			.map((mine) => [
				whoIndex(mine.by),
				mine.team,
				Math.round(mine.x),
				Math.round(mine.y),
				Math.round(mine.armMs),
				Math.round(mine.lifeMs),
				round1(mine.damage)
			]),
		d: state.drops
			.slice(-SNAP_MAX_DROPS)
			.map((drop) => [
				drop.id,
				DROP_ORDER.indexOf(drop.kind),
				Math.round(drop.x),
				Math.round(drop.y),
				Math.round(drop.fallMs),
				Math.round(drop.lifeMs)
			]),
		w: who
	};
}

const rows = (value: unknown, length: number, max: number): number[][] | null => {
	if (!Array.isArray(value) || value.length > max) return null;
	for (const row of value) {
		if (!Array.isArray(row) || row.length !== length || !row.every(isNum)) return null;
	}
	return value as number[][];
};

function parseSnap(value: unknown): SteelSnap | null {
	if (!isRecord(value)) return null;
	const { id, nt, ts, zs, sp, w } = value;
	if (!isInt(id) || id < 0 || !isInt(nt) || !isNum(sp)) return null;
	if (!Array.isArray(ts) || ts.length !== 2 || !ts.every(isInt)) return null;
	if (!Array.isArray(zs) || zs.length !== 2 || !zs.every(isNum)) return null;
	if (!Array.isArray(w) || w.length > 4 || !w.every((entry) => typeof entry === 'string')) {
		return null;
	}
	const who = w as string[];
	const e = rows(value.e, 12, SNAP_MAX_ENEMIES);
	const s = rows(value.s, 9, SNAP_MAX_SHAPES);
	const b = rows(value.b, 12, SNAP_MAX_BULLETS);
	const m = rows(value.m, 7, SNAP_MAX_MINES);
	// Missing from a keeper on an older version
	const d = value.d === undefined ? [] : rows(value.d, 6, SNAP_MAX_DROPS);
	if (!e || !s || !b || !m || !d) return null;

	const enemies: Enemy[] = [];
	for (const [eid, kindIndex, team, x, y, angle, turret, hp, maxHp, pers, spawnMs, slowMs] of e) {
		const kind = ENEMY_ORDER[kindIndex];
		const personality = BOT_PERSONALITIES[pers];
		if (!kind || !personality || !inArena(x) || !inArena(y) || maxHp <= 0) return null;
		const def = ENEMY_KINDS[kind];
		enemies.push({
			id: eid,
			kind,
			team,
			x,
			y,
			angle,
			turret,
			hp: Math.min(hp, maxHp),
			maxHp,
			radius: def.radius,
			cooldownMs: def.reloadMs * 0.5,
			strafe: 1,
			strafeMs: 1000,
			flashMs: 0,
			slowMs: Math.max(0, slowMs),
			personality,
			spawnMs: Math.max(0, spawnMs)
		});
	}
	const shapes: Shape[] = [];
	for (const [sid, kindIndex, x, y, vx, vy, hp, rotation, spin] of s) {
		const kind = SHAPE_ORDER[kindIndex];
		if (!kind || !inArena(x) || !inArena(y) || !isSpeed(vx) || !isSpeed(vy)) return null;
		const def = SHAPE_KINDS[kind];
		shapes.push({
			id: sid,
			kind,
			x,
			y,
			vx,
			vy,
			hp: Math.min(hp, def.hp),
			maxHp: def.hp,
			radius: def.radius,
			rotation,
			spin,
			flashMs: 0
		});
	}
	const bullets: SteelSnap['bullets'] = [];
	for (const [owner, team, x, y, vx, vy, radius, damage, hp, lifeMs, splash, rocket] of b) {
		if (!inArena(x) || !inArena(y) || !isSpeed(vx) || !isSpeed(vy)) return null;
		if (owner >= who.length || radius <= 0 || radius > 40) return null;
		bullets.push({
			owner: owner < 0 ? 'enemy' : 'player',
			by: owner < 0 ? null : who[owner],
			team,
			x,
			y,
			vx,
			vy,
			radius,
			damage,
			hp: hp > 0 ? hp : owner < 0 ? ENEMY_BULLET_HP : BASE_BULLET_HP,
			lifeMs,
			splash: Math.max(0, splash),
			rocket: rocket === 1
		});
	}
	const mines: SteelSnap['mines'] = [];
	for (const [owner, team, x, y, armMs, lifeMs, damage] of m) {
		if (!inArena(x) || !inArena(y) || owner < 0 || owner >= who.length) return null;
		mines.push({
			by: who[owner],
			team,
			x,
			y,
			armMs: Math.min(Math.max(0, armMs), MINE_ARM_MS),
			lifeMs: Math.min(lifeMs, MINE_LIFE_MS),
			damage
		});
	}
	const drops: Drop[] = [];
	for (const [did, kindIndex, x, y, fallMs, lifeMs] of d) {
		const kind = DROP_ORDER[kindIndex];
		if (!kind || !inArena(x) || !inArena(y)) return null;
		drops.push({
			id: did,
			kind,
			x,
			y,
			fallMs: Math.min(Math.max(0, fallMs), DROP_FALL_MS),
			lifeMs: Math.min(lifeMs, DROP_LIFE_MS)
		});
	}
	return {
		nextId: id,
		nextTeam: nt,
		teamScores: [ts[0], ts[1]],
		zoneStrikeMs: [zs[0], zs[1]],
		spawnTimerMs: sp,
		enemies,
		shapes,
		bullets,
		mines,
		drops
	};
}

export const steelCodec: CoopCodec<SteelInfo, SteelMe, SteelSnap, SteelAct> = {
	game: 'steelarena',
	parseInfo,
	parseMe,
	parseSnap,
	parseAct
};

// -- Mirroring the keeper's world ----------------------------------------------------------------

/** Something that vanished from the world between two snapshots, for a puff of smoke */
export interface Vanished {
	x: number;
	y: number;
	size: number;
}

/** How long this player's own fresh mine is kept until the keeper's copy shows up */
const OWN_MINE_GRACE_MS = 700;

/**
 * A player's copy of the keeper's world. Snapshots replace the world; between them hulls glide
 * toward where the keeper last saw them, shells and the harvest fly on, and the player's own tank
 * and shells run locally so they answer without delay.
 */
export class ArenaMirror {
	#tracks = new Map<number, Track>();
	/** Crates this player took: the keeper's next snapshots may still show them */
	#taken = new Set<number>();

	reset(): void {
		this.#tracks.clear();
		this.#taken.clear();
	}

	/**
	 * Takes a snapshot in, built by the keeper at `at` (this device's clock); returns what
	 * disappeared since the last one
	 */
	apply(state: ArenaState, snap: SteelSnap, you: string, at: number): Vanished[] {
		const vanished: Vanished[] = [];

		const oldEnemies = new Map(state.enemies.map((enemy) => [enemy.id, enemy]));
		const tracks = new Map<number, Track>();
		state.enemies = snap.enemies.map((incoming) => {
			const known = oldEnemies.get(incoming.id);
			oldEnemies.delete(incoming.id);
			const track = (known && this.#tracks.get(incoming.id)) || new Track();
			track.push(at, incoming.x, incoming.y, [incoming.angle, incoming.turret]);
			tracks.set(incoming.id, track);
			if (!known) return incoming;
			// Keep the drawn pose, the track moves it; take the rest from the keeper
			const flashMs = incoming.hp < known.hp ? 90 : known.flashMs;
			return {
				...incoming,
				x: known.x,
				y: known.y,
				angle: known.angle,
				turret: known.turret,
				flashMs
			};
		});
		this.#tracks = tracks;
		for (const gone of oldEnemies.values()) {
			vanished.push({ x: gone.x, y: gone.y, size: 44 });
		}

		const oldShapes = new Map(state.shapes.map((shape) => [shape.id, shape]));
		state.shapes = snap.shapes.map((incoming) => {
			const known = oldShapes.get(incoming.id);
			oldShapes.delete(incoming.id);
			if (!known) return incoming;
			return { ...incoming, flashMs: incoming.hp < known.hp ? 90 : known.flashMs };
		});
		for (const gone of oldShapes.values()) {
			vanished.push({
				x: gone.x,
				y: gone.y,
				size: gone.kind === 'fuel' ? FUEL_BLAST_RADIUS : gone.radius + 10
			});
		}

		// Own shells stay local; everyone else's come from the keeper
		const own = state.bullets.filter((bullet) => bullet.owner === 'player' && !bullet.by);
		const theirs: Bullet[] = [];
		for (const bullet of snap.bullets) {
			if (bullet.by === you) continue;
			const { by, ...rest } = bullet;
			theirs.push({ ...rest, id: state.nextId++, ...(by === null ? {} : { by }) });
		}
		state.bullets = [...theirs, ...own];

		const freshOwn = state.mines.filter(
			(mine) => mine.by === undefined && MINE_LIFE_MS - mine.lifeMs < OWN_MINE_GRACE_MS
		);
		const oldMines = state.mines.filter((mine) => mine.by !== undefined);
		const mines: Mine[] = snap.mines.map(({ by, ...rest }) => ({
			...rest,
			id: state.nextId++,
			...(by === null ? {} : { by })
		}));
		for (const gone of oldMines) {
			const still = mines.some(
				(mine) => Math.abs(mine.x - gone.x) < 2 && Math.abs(mine.y - gone.y) < 2
			);
			if (!still && gone.lifeMs > 200 && gone.armMs <= 0) {
				vanished.push({ x: gone.x, y: gone.y, size: 52 });
			}
		}
		state.mines = [...mines, ...freshOwn];

		state.drops = snap.drops.filter((drop) => !this.#taken.has(drop.id));

		state.nextId = Math.max(state.nextId, snap.nextId);
		state.nextTeam = snap.nextTeam;
		state.teamScores = [...snap.teamScores];
		state.zoneStrikeMs = [...snap.zoneStrikeMs];
		state.spawnTimerMs = snap.spawnTimerMs;
		return vanished;
	}

	/**
	 * One frame of the mirrored world: the player's own tank runs for real, the rest flies on
	 * until the next snapshot, and hulls are drawn where the keeper had them COOP_RENDER_DELAY_MS
	 * before `nowMs` (this device's clock). Returns the shells and mine the player just fired.
	 */
	step(
		state: ArenaState,
		input: ArenaInput,
		dtMs: number,
		events: ArenaEvent[],
		nowMs: number
	): { shots: Bullet[]; mine: Mine | null } {
		const dt = dtMs / 1000;
		state.timeMs += dtMs;
		stepAllies(state, dtMs);

		const bulletsBefore = new Set(state.bullets);
		const minesBefore = new Set(state.mines);
		stepPlayer(state, state.choice ? NO_INPUT : input, dtMs, events);
		const shots = state.bullets.filter((bullet) => !bulletsBefore.has(bullet));
		const mine = state.mines.find((entry) => !minesBefore.has(entry)) ?? null;

		ageDrops(state, dtMs);
		const before = events.length;
		takeDrops(state, events);
		for (const event of events.slice(before)) {
			if (event.type === 'pickup') this.#taken.add(event.id);
		}

		const player = state.player;
		const margin = ARENA_WALL;
		state.bullets = state.bullets.filter((bullet) => {
			bullet.x += bullet.vx * dt;
			bullet.y += bullet.vy * dt;
			bullet.lifeMs -= dtMs;
			if (bullet.lifeMs <= 0) return false;
			if (
				bullet.x < margin ||
				bullet.x > ARENA_SIZE - margin ||
				bullet.y < margin ||
				bullet.y > ARENA_SIZE - margin
			) {
				return false;
			}
			if (bullet.owner === 'player' && !bullet.by) {
				// The keeper decides the damage; here the shell just stops where it lands
				const struck =
					state.enemies.some(
						(enemy) =>
							enemy.team !== bullet.team &&
							Math.hypot(enemy.x - bullet.x, enemy.y - bullet.y) <= enemy.radius + bullet.radius
					) ||
					state.shapes.some(
						(shape) =>
							Math.hypot(shape.x - bullet.x, shape.y - bullet.y) <= shape.radius + bullet.radius
					);
				if (struck) {
					events.push({ type: 'hit', x: bullet.x, y: bullet.y, damage: bullet.damage });
					return false;
				}
			} else if (
				bullet.team !== state.playerTeam &&
				player.hp > 0 &&
				Math.hypot(player.x - bullet.x, player.y - bullet.y) <= player.radius + bullet.radius
			) {
				// The keeper sends the damage; the shell should not fly on through the hull
				return false;
			}
			return true;
		});

		for (const shape of state.shapes) {
			shape.x += shape.vx * dt;
			shape.y += shape.vy * dt;
			shape.rotation += shape.spin * dt;
			shape.flashMs = Math.max(0, shape.flashMs - dtMs);
		}

		const drawnAt = nowMs - COOP_RENDER_DELAY_MS;
		for (const enemy of state.enemies) {
			enemy.flashMs = Math.max(0, enemy.flashMs - dtMs);
			enemy.spawnMs = Math.max(0, enemy.spawnMs - dtMs);
			const pose = this.#tracks.get(enemy.id)?.sample(drawnAt);
			if (!pose) continue;
			enemy.x = pose.x;
			enemy.y = pose.y;
			enemy.angle = pose.angles[0] ?? enemy.angle;
			enemy.turret = pose.angles[1] ?? enemy.turret;
		}

		for (const entry of state.mines) {
			entry.armMs = Math.max(0, entry.armMs - dtMs);
			entry.lifeMs -= dtMs;
		}
		state.mines = state.mines.filter((entry) => entry.lifeMs > 0);
		return { shots, mine };
	}
}
