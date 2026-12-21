/*
 * Silicon Grove between squad mates: one shared grove over the co-op session
 * (src/lib/game/coop/session.svelte.ts).
 *
 * What is shared is the world: where cards grow on the open map, which of them are being cut or
 * were taken, the time of day, the weather and Jensen's jacket. The match's keeper owns it, grows
 * the cards and sends it as a compact snapshot; the others mirror it. Everything else stays each
 * player's own: the walk (sent as "me"), the cutting minigame, the index, the rack, quests,
 * boosters, the home server, and the caves, which every player walks as an instance of their own.
 *
 * Cutting a shared card goes through the keeper: a "claim" reserves it (first come wins), the
 * keeper answers with a "grant" or a "deny" meant for that player only, and a "take" removes it
 * once the find is collected, so two players never get the same card. Whoever reaches the jacket
 * claims it for the whole match: every player in it gets the buff.
 *
 * Every payload a mate sends is validated here before the store uses it.
 */
import { MAX_CAREER_LEVEL } from '../career/config.js';
import {
	CARD_IDS,
	MUTATIONS,
	REGIONS,
	type CardId,
	type MutationId,
	type Weather
} from './cards.js';
import {
	DAY_MS,
	JACKET_BUFF_MS,
	JACKET_EVERY_MS,
	JACKET_LIFE_MS,
	WEATHER_MAX_MS,
	WORLD_HEIGHT,
	WORLD_WIDTH,
	sharedJacket,
	type SharedSky,
	type WorldSpawn,
	type WorldState
} from './world.js';

/** The relay payload kind of the grove */
export const GROVE_COOP_GAME = 'grove';
/** Bumped when the payloads change, so players on different versions do not share a world */
export const GROVE_COOP_VERSION = 1;
/** Cards a snapshot carries at most; the regions hold fewer even with every scanner level */
export const MAX_SNAP_SPAWNS = 160;
/** Claims a snapshot carries at most: one per player is all a match needs */
export const MAX_SNAP_CLAIMS = 6;
/** A claim nobody collected or dropped for this long is let go */
export const CLAIM_TTL_MS = 90_000;
/** The keeper sends the whole field at least this often, and whenever it changed */
export const FIELD_EVERY_MS = 1000;
/** Cards taken locally are kept out of snapshots for this long, until the keeper has heard */
export const GONE_MS = 3000;

const WEATHERS: readonly Weather[] = ['clear', 'rain', 'fog'];
const LARGEST_ID = 1_000_000_000;
const LONGEST_AGE_S = 10_000_000;

// ---------------------------------------------------------------------------------------------
// The payloads

/** What a match is; the whole map is one world, so only the version has to agree */
export interface GroveMatchInfo {
	v: typeof GROVE_COOP_VERSION;
}

/** One player's own avatar, as their mates draw it */
export interface GroveMe {
	/** Where they stand on the open map (the cave mouth while underground) */
	x: number;
	y: number;
	/** Facing, radians */
	f: number;
	/** 1 while walking */
	m: 0 | 1;
	/** 1 while in a cave of their own */
	u: 0 | 1;
	/** Career player level: the keeper grows cards in every world someone in the match can walk */
	lv: number;
	/** Shirt, skin and hair colours */
	c: [string, string, string];
}

/** One card on the field: id, card index, mutation index (-1 for none), region index, x, y, age in seconds */
export type SnapSpawn = [number, number, number, number, number, number, number];

/** The shared world, from the keeper */
export interface GroveSnap {
	/** Time of day */
	c: number;
	/** Weather index, and how long it still lasts */
	w: number;
	wl: number;
	/** The jacket: x, y and the milliseconds it stays, or null */
	j: [number, number, number] | null;
	jc: number;
	/** The next card id the keeper hands out, so a new keeper continues the numbering */
	n: number;
	/** The field: every card on the open map. Left out when it did not change lately */
	s?: SnapSpawn[];
	/** Who is cutting which card: [card id, player id]; sent together with the field */
	k?: [number, string][];
}

export type GroveAct =
	/** A mate wants to cut a card (to the keeper) */
	| { t: 'claim'; id: number }
	/** The card is theirs to cut, or a mate was first (from the keeper, to that player only) */
	| { t: 'grant'; id: number }
	| { t: 'deny'; id: number }
	/** The find was collected: the card leaves the field (to the keeper) */
	| { t: 'take'; id: number }
	/** The cutting was given up: the card is free again (to the keeper) */
	| { t: 'drop'; id: number }
	/** A mate reached the jacket (to the keeper) */
	| { t: 'jacket' }
	/** The jacket was claimed: everyone in the match gets its buff (from the keeper, to all) */
	| { t: 'buff' };

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

const isNum = (value: unknown): value is number =>
	typeof value === 'number' && Number.isFinite(value);

const isInt = (value: unknown, low: number, high: number): value is number =>
	isNum(value) && Number.isInteger(value) && value >= low && value <= high;

const inRange = (value: unknown, low: number, high: number): value is number =>
	isNum(value) && value >= low && value <= high;

const isPlayerId = (value: unknown): value is string =>
	typeof value === 'string' && value.length > 0 && value.length <= 64;

const isColour = (value: unknown): value is string =>
	typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value);

const isCardId = (value: unknown): value is number => isInt(value, 1, LARGEST_ID);

export function parseInfo(value: unknown): GroveMatchInfo | null {
	if (!isRecord(value) || value.v !== GROVE_COOP_VERSION) return null;
	return { v: GROVE_COOP_VERSION };
}

export function parseMe(value: unknown): GroveMe | null {
	if (!isRecord(value)) return null;
	const { x, y, f, m, u, lv, c } = value;
	if (!inRange(x, 0, WORLD_WIDTH) || !inRange(y, 0, WORLD_HEIGHT)) return null;
	if (!inRange(f, -4, 4)) return null;
	if ((m !== 0 && m !== 1) || (u !== 0 && u !== 1)) return null;
	if (!isInt(lv, 1, MAX_CAREER_LEVEL)) return null;
	if (!Array.isArray(c) || c.length !== 3 || !c.every(isColour)) return null;
	return { x, y, f, m, u, lv, c: [c[0], c[1], c[2]] };
}

function parseSpawn(value: unknown): SnapSpawn | null {
	if (!Array.isArray(value) || value.length !== 7) return null;
	const [id, card, mutation, region, x, y, age] = value;
	if (!isCardId(id)) return null;
	if (!isInt(card, 0, CARD_IDS.length - 1)) return null;
	if (!isInt(mutation, -1, MUTATIONS.length - 1)) return null;
	if (!isInt(region, 0, REGIONS.length - 1)) return null;
	if (!inRange(x, 0, WORLD_WIDTH) || !inRange(y, 0, WORLD_HEIGHT)) return null;
	if (!isInt(age, 0, LONGEST_AGE_S)) return null;
	return [id, card, mutation, region, x, y, age];
}

export function parseSnap(value: unknown): GroveSnap | null {
	if (!isRecord(value)) return null;
	const { c, w, wl, j, jc, n, s, k } = value;
	if (!inRange(c, 0, DAY_MS)) return null;
	if (!isInt(w, 0, WEATHERS.length - 1) || !inRange(wl, -1000, WEATHER_MAX_MS)) return null;
	if (!inRange(jc, -1000, JACKET_EVERY_MS)) return null;
	if (!isCardId(n)) return null;
	let jacket: GroveSnap['j'] = null;
	if (j !== null) {
		if (!Array.isArray(j) || j.length !== 3) return null;
		const [jx, jy, left] = j;
		if (!inRange(jx, 0, WORLD_WIDTH) || !inRange(jy, 0, WORLD_HEIGHT)) return null;
		if (!inRange(left, 0, JACKET_LIFE_MS)) return null;
		jacket = [jx, jy, left];
	}
	const snap: GroveSnap = { c, w, wl, j: jacket, jc, n };
	if (s !== undefined) {
		if (!Array.isArray(s) || s.length > MAX_SNAP_SPAWNS) return null;
		const seen = new Set<number>();
		const spawns: SnapSpawn[] = [];
		for (const entry of s) {
			const spawn = parseSpawn(entry);
			if (spawn === null) return null;
			if (seen.has(spawn[0])) continue;
			seen.add(spawn[0]);
			spawns.push(spawn);
		}
		snap.s = spawns;
		const claims: [number, string][] = [];
		if (k !== undefined) {
			if (!Array.isArray(k) || k.length > MAX_SNAP_CLAIMS) return null;
			for (const entry of k) {
				if (!Array.isArray(entry) || entry.length !== 2) return null;
				const [id, player] = entry;
				if (!isCardId(id) || !isPlayerId(player)) return null;
				claims.push([id, player]);
			}
		}
		snap.k = claims;
	}
	return snap;
}

export function parseAct(value: unknown): GroveAct | null {
	if (!isRecord(value)) return null;
	switch (value.t) {
		case 'claim':
		case 'grant':
		case 'deny':
		case 'take':
		case 'drop':
			return isCardId(value.id) ? { t: value.t, id: value.id } : null;
		case 'jacket':
		case 'buff':
			return { t: value.t };
	}
	return null;
}

/** The co-op session's codec for the grove */
export const groveCodec = {
	game: GROVE_COOP_GAME,
	parseInfo,
	parseMe,
	parseSnap,
	parseAct
};

// ---------------------------------------------------------------------------------------------
// Building and mirroring the snapshot

const CARD_INDEX = new Map(CARD_IDS.map((id, index) => [id, index]));
const MUTATION_INDEX = new Map(MUTATIONS.map((mutation, index) => [mutation.id, index]));
const REGION_INDEX = new Map(REGIONS.map((region, index) => [region.id, index]));

/** The player's own avatar for the frame */
export function meOf(
	world: WorldState,
	spot: { x: number; y: number },
	level: number,
	look: { shirt: string; skin: string; hair: string }
): GroveMe {
	return {
		x: Math.round(Math.min(WORLD_WIDTH, Math.max(0, spot.x))),
		y: Math.round(Math.min(WORLD_HEIGHT, Math.max(0, spot.y))),
		f: Math.round(world.player.facing * 100) / 100,
		m: world.player.moving ? 1 : 0,
		u: world.layer === 'underground' ? 1 : 0,
		lv: Math.max(1, Math.min(MAX_CAREER_LEVEL, Math.floor(level))),
		c: [look.shirt, look.skin, look.hair]
	};
}

/** The surface cards, the ones that are shared */
function surfaceSpawns(world: WorldState): WorldSpawn[] {
	return world.spawns.filter((spawn) => !spawn.underground);
}

/**
 * A cheap fingerprint of the field: cards only appear with a new id and only leave by being
 * taken, so the next id, the count and the claims say when it changed.
 */
export function fieldSignature(world: WorldState): string {
	let claims = '';
	let count = 0;
	for (const spawn of world.spawns) {
		if (spawn.underground) continue;
		count++;
		if (spawn.claimedBy !== undefined) claims += `${spawn.id}:${spawn.claimedBy};`;
	}
	return `${world.nextId}|${count}|${claims}`;
}

/** The keeper's snapshot of the world; the field only when asked for */
export function snapOf(world: WorldState, withField: boolean): GroveSnap {
	const jacket = world.jacket;
	const snap: GroveSnap = {
		c: Math.round(world.clockMs),
		w: Math.max(0, WEATHERS.indexOf(world.weather)),
		wl: Math.round(Math.min(WEATHER_MAX_MS, world.weatherLeftMs)),
		j: jacket
			? [Math.round(jacket.x), Math.round(jacket.y), Math.round(Math.max(0, jacket.leftMs))]
			: null,
		jc: Math.round(Math.min(JACKET_EVERY_MS, world.jacketCooldownMs)),
		n: world.nextId
	};
	if (!withField) return snap;
	const spawns: SnapSpawn[] = [];
	const claims: [number, string][] = [];
	for (const spawn of surfaceSpawns(world)) {
		if (spawns.length >= MAX_SNAP_SPAWNS) break;
		const card = CARD_INDEX.get(spawn.card);
		const region = REGION_INDEX.get(spawn.region);
		if (card === undefined || region === undefined || spawn.id < 1) continue;
		spawns.push([
			spawn.id,
			card,
			spawn.mutation === null ? -1 : (MUTATION_INDEX.get(spawn.mutation) ?? -1),
			region,
			Math.round(spawn.x),
			Math.round(spawn.y),
			Math.min(LONGEST_AGE_S, Math.floor(Math.max(0, world.elapsedMs - spawn.bornMs) / 1000))
		]);
		if (spawn.claimedBy !== undefined && claims.length < MAX_SNAP_CLAIMS) {
			claims.push([spawn.id, spawn.claimedBy]);
		}
	}
	snap.s = spawns;
	snap.k = claims;
	return snap;
}

/**
 * Mirrors the keeper's snapshot into this player's world. The player's own walk and cave are
 * left alone; cards already on the field keep their pop-in time, and cards in `gone` (taken here
 * a moment ago) stay away until the keeper has heard.
 */
export function applySnap(
	world: WorldState,
	snap: GroveSnap,
	gone: ReadonlySet<number> = new Set()
): void {
	world.clockMs = snap.c;
	world.weather = WEATHERS[snap.w] ?? 'clear';
	world.weatherLeftMs = snap.wl;
	world.jacket = snap.j ? { x: snap.j[0], y: snap.j[1], leftMs: snap.j[2] } : null;
	world.jacketCooldownMs = snap.jc;
	// Kept as high as the keeper's, so this player continues the numbering if they take over
	world.nextId = Math.max(world.nextId, snap.n);
	if (!snap.s) return;

	const known = new Map(surfaceSpawns(world).map((spawn) => [spawn.id, spawn]));
	const claims = new Map(snap.k ?? []);
	const field: WorldSpawn[] = [];
	for (const [id, card, mutation, region, x, y, age] of snap.s) {
		if (gone.has(id)) continue;
		const was = known.get(id);
		const claimedBy = claims.get(id);
		const spawn: WorldSpawn = {
			id,
			card: CARD_IDS[card]! as CardId,
			mutation: mutation < 0 ? null : (MUTATIONS[mutation]!.id as MutationId),
			region: REGIONS[region]!.id,
			x,
			y,
			bornMs: was?.bornMs ?? world.elapsedMs - age * 1000
		};
		if (claimedBy !== undefined) {
			spawn.claimedBy = claimedBy;
			spawn.claimedAt =
				was?.claimedBy === claimedBy ? (was.claimedAt ?? world.elapsedMs) : world.elapsedMs;
		}
		field.push(spawn);
	}
	world.spawns = [...field, ...world.spawns.filter((spawn) => spawn.underground)];
}

// ---------------------------------------------------------------------------------------------
// The keeper's side

/** A shared card on the field by id */
function fieldSpawn(world: WorldState, id: number): WorldSpawn | null {
	return world.spawns.find((spawn) => spawn.id === id && !spawn.underground) ?? null;
}

/** Reserves a card for a player; false when it is gone or a mate is already cutting it */
export function claimSpawn(world: WorldState, id: number, player: string): boolean {
	const spawn = fieldSpawn(world, id);
	if (!spawn) return false;
	if (spawn.claimedBy !== undefined && spawn.claimedBy !== player) return false;
	spawn.claimedBy = player;
	spawn.claimedAt = world.elapsedMs;
	return true;
}

/** Takes a collected card off the field, unless somebody else holds it */
export function takeClaimed(world: WorldState, id: number, player: string): WorldSpawn | null {
	const spawn = fieldSpawn(world, id);
	if (!spawn) return null;
	if (spawn.claimedBy !== undefined && spawn.claimedBy !== player) return null;
	world.spawns.splice(world.spawns.indexOf(spawn), 1);
	return spawn;
}

/** Frees a card the player gave up on */
export function releaseSpawn(world: WorldState, id: number, player: string): void {
	const spawn = fieldSpawn(world, id);
	if (spawn?.claimedBy === player) {
		delete spawn.claimedBy;
		delete spawn.claimedAt;
	}
}

/** Frees every card a player held: they left the match */
export function releaseClaimsOf(world: WorldState, player: string): void {
	for (const spawn of world.spawns) {
		if (spawn.claimedBy !== player) continue;
		delete spawn.claimedBy;
		delete spawn.claimedAt;
	}
}

/** Frees claims nobody followed up on; `keep` names players whose claims stay regardless */
export function expireClaims(world: WorldState, ttlMs = CLAIM_TTL_MS, keep?: string): void {
	for (const spawn of world.spawns) {
		if (spawn.claimedBy === undefined || spawn.claimedBy === keep) continue;
		if (world.elapsedMs - (spawn.claimedAt ?? world.elapsedMs) <= ttlMs) continue;
		delete spawn.claimedBy;
		delete spawn.claimedAt;
	}
}

/**
 * Claims the jacket for the match: it leaves, and the claimer's world gets the buff. False when
 * it is not there (a mate was first).
 */
export function claimJacket(world: WorldState, sky: SharedSky | null = null): boolean {
	if (!world.jacket) return false;
	world.jacket = null;
	world.buffMs = JACKET_BUFF_MS;
	if (sky) world.claimedJacketSlot = sharedJacket(sky.room, sky.nowMs)?.slot ?? -1;
	else world.jacketCooldownMs = JACKET_EVERY_MS;
	return true;
}

/** What the keeper answers an act with: acts to send (to one player, or to everyone) */
export interface ActOutcome {
	replies: { act: GroveAct; to?: string }[];
	/** The jacket was claimed: the keeper plays the sound, its own buff is already set */
	jacket: boolean;
}

/** Applies a mate's act to the keeper's world, first come first served */
export function resolveAct(
	world: WorldState,
	act: GroveAct,
	from: string,
	sky: SharedSky | null = null
): ActOutcome {
	const outcome: ActOutcome = { replies: [], jacket: false };
	switch (act.t) {
		case 'claim':
			outcome.replies.push({
				act: { t: claimSpawn(world, act.id, from) ? 'grant' : 'deny', id: act.id },
				to: from
			});
			break;
		case 'take':
			takeClaimed(world, act.id, from);
			break;
		case 'drop':
			releaseSpawn(world, act.id, from);
			break;
		case 'jacket':
			if (claimJacket(world, sky)) {
				outcome.jacket = true;
				outcome.replies.push({ act: { t: 'buff' } });
			}
			break;
	}
	return outcome;
}
