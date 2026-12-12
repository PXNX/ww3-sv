/*
 * The Grove world: one big map with the chip regions on it, the player walking it, cards
 * growing where their region is, a day/night cycle and drifting weather, and Jensen's ghost
 * jacket showing up now and then to raise the mutation odds (or to buff a player who reaches it).
 * The world object is plain data mutated in place by the store's frame loop; only the HUD the
 * page reads is mirrored into reactive state.
 */
import { createRandom, randomInt, seedFromString, type Random } from '../random.js';
import {
	regionById,
	rollCard,
	rollMutation,
	type CardId,
	type DayPhase,
	type MutationId,
	type RegionId,
	type Weather
} from './cards.js';
import { SCREWDRIVER_LUCK, type UpgradeKind, type Upgrades } from './state.js';
import { luckBonus, spawnMultiplier, type ActiveBoosters } from './boosters.js';
import { NPCS, type Npc } from './quests.js';
import { ALL_WORLDS_OPEN, isRegionOpen } from './worlds.js';

export const WORLD_WIDTH = 4800;
export const WORLD_HEIGHT = 3200;
/** How close a site has to be to use it */
export const SITE_REACH = 110;

/** Walking speed, in world units per second */
export const PLAYER_SPEED = 320;
export const PLAYER_RADIUS = 20;
/** How close a card has to be to harvest it */
export const HARVEST_RADIUS = 64;
/** Milliseconds between two cards growing somewhere */
export const SPAWN_MS = 2000;
/** A full day and night, in milliseconds */
export const DAY_MS = 240_000;
/** Weather changes within this range */
export const WEATHER_MIN_MS = 45_000;
export const WEATHER_MAX_MS = 90_000;
/** The jacket: first visit, then every so often, and how long it stays */
export const JACKET_FIRST_MS = 35_000;
export const JACKET_EVERY_MS = 150_000;
export const JACKET_LIFE_MS = 45_000;
export const JACKET_REACH = 44;
/** How long the jacket's touch keeps the cutting easy */
export const JACKET_BUFF_MS = 30_000;
/** Mutation odds are multiplied while the jacket is around */
export const JACKET_MUTATION_BOOST = 3;

export interface RegionArea {
	id: RegionId;
	x: number;
	y: number;
	radius: number;
}

/** Where the regions sit on the map: spread out, the valley where the player starts */
export const REGION_AREAS: readonly RegionArea[] = [
	{ id: 'valley', x: 960, y: 1840, radius: 520 },
	{ id: 'strait', x: 2040, y: 800, radius: 480 },
	{ id: 'market', x: 2200, y: 2400, radius: 500 },
	{ id: 'dresden', x: 3240, y: 1520, radius: 480 },
	{ id: 'orinoco', x: 3980, y: 2460, radius: 500 },
	{ id: 'groom', x: 3960, y: 700, radius: 480 }
];

export function areaOf(region: RegionId): RegionArea {
	return REGION_AREAS.find((area) => area.id === region)!;
}

export type SiteKind =
	| 'shop-lens'
	| 'shop-screwdriver'
	| 'shop-backpack'
	| 'shop-scanner'
	| 'shop-light'
	| 'scraper'
	| 'datacenter';

/** Which piece of gear each specialized shop sells */
export const SHOP_GEAR: Partial<Record<SiteKind, UpgradeKind>> = {
	'shop-lens': 'lens',
	'shop-screwdriver': 'screwdriver',
	'shop-backpack': 'backpack',
	'shop-scanner': 'scanner',
	'shop-light': 'light'
};

/** The gear a site sells, or null when it is not a shop */
export function gearOf(kind: SiteKind): UpgradeKind | null {
	return SHOP_GEAR[kind] ?? null;
}

export interface Site {
	kind: SiteKind;
	x: number;
	y: number;
	region: RegionId;
}

/** The places on the map that do something: the store, the scrapyard and the datacenter */
export const SITES: readonly Site[] = [
	// One shop per kind of gear, each in its own town
	{ kind: 'shop-lens', x: areaOf('valley').x + 260, y: areaOf('valley').y + 240, region: 'valley' },
	{ kind: 'scraper', x: areaOf('valley').x - 320, y: areaOf('valley').y + 80, region: 'valley' },
	{
		kind: 'shop-screwdriver',
		x: areaOf('strait').x + 250,
		y: areaOf('strait').y + 250,
		region: 'strait'
	},
	{
		kind: 'shop-backpack',
		x: areaOf('market').x + 250,
		y: areaOf('market').y + 250,
		region: 'market'
	},
	{
		kind: 'shop-scanner',
		x: areaOf('orinoco').x - 250,
		y: areaOf('orinoco').y + 250,
		region: 'orinoco'
	},
	{ kind: 'shop-light', x: areaOf('groom').x + 250, y: areaOf('groom').y + 250, region: 'groom' },
	{
		kind: 'datacenter',
		x: areaOf('dresden').x - 80,
		y: areaOf('dresden').y + 300,
		region: 'dresden'
	}
];

/** The site close enough to use, or null */
export function nearSite(x: number, y: number): Site | null {
	let best: Site | null = null;
	let bestDistance = SITE_REACH;
	for (const site of SITES) {
		const distance = Math.hypot(site.x - x, site.y - y);
		if (distance <= bestDistance) {
			best = site;
			bestDistance = distance;
		}
	}
	return best;
}

/** Every town has a portal; one walked into once can be travelled to from any other */
export interface Portal {
	region: RegionId;
	x: number;
	y: number;
}

export const PORTALS: readonly Portal[] = REGION_AREAS.map((area) => ({
	region: area.id,
	x: area.x - 300,
	y: area.y - 300
}));

export function portalOf(region: RegionId): Portal {
	return PORTALS.find((portal) => portal.region === region)!;
}

/** The portal close enough to step into, or null */
export function nearPortal(x: number, y: number): Portal | null {
	for (const portal of PORTALS) {
		if (Math.hypot(portal.x - x, portal.y - y) <= SITE_REACH) return portal;
	}
	return null;
}

/** Where each town's techbro stands */
export interface NpcSpot {
	npc: Npc;
	x: number;
	y: number;
}

/** Beside the skyline by default; the valley is crowded with the shops and its lake */
const NPC_OFFSET: Partial<Record<RegionId, { x: number; y: number }>> = {
	valley: { x: 80, y: -500 }
};

export const NPC_SPOTS: readonly NpcSpot[] = NPCS.map((npc) => {
	const area = areaOf(npc.region);
	const offset = NPC_OFFSET[npc.region] ?? { x: 300, y: -80 };
	return { npc, x: area.x + offset.x, y: area.y + offset.y };
});

/** The techbro close enough to talk to, or null */
export function nearNpc(x: number, y: number): NpcSpot | null {
	for (const spot of NPC_SPOTS) {
		if (Math.hypot(spot.x - x, spot.y - y) <= SITE_REACH) return spot;
	}
	return null;
}

/** Steps out of the portal of a town, just below it */
export function teleport(world: WorldState, region: RegionId): void {
	const portal = portalOf(region);
	world.player.x = portal.x;
	world.player.y = portal.y + 56;
	world.player.moving = false;
}

export type TerrainKind = 'lake' | 'forest' | 'cave';

export interface Terrain {
	kind: TerrainKind;
	x: number;
	y: number;
	radius: number;
}

/**
 * The map's natural features in fixed places, so everyone in a room walks the same world:
 * lakes block the way, forests are thick with growth and caves are dark and rich.
 */
export const TERRAIN: readonly Terrain[] = [
	{ kind: 'lake', x: 1520, y: 1460, radius: 240 },
	{ kind: 'lake', x: 3120, y: 2540, radius: 208 },
	{ kind: 'lake', x: 4100, y: 1240, radius: 176 },
	{ kind: 'forest', x: 1280, y: 840, radius: 272 },
	{ kind: 'forest', x: 2700, y: 1220, radius: 256 },
	{ kind: 'forest', x: 1660, y: 2620, radius: 272 },
	{ kind: 'forest', x: 3520, y: 840, radius: 240 },
	{ kind: 'forest', x: 4360, y: 1800, radius: 256 },
	{ kind: 'cave', x: 2360, y: 500, radius: 144 },
	{ kind: 'cave', x: 2840, y: 2920, radius: 144 },
	{ kind: 'cave', x: 4460, y: 2840, radius: 144 }
];

/** The feature of this kind a point is in, or null */
export function terrainAt(x: number, y: number, kind: TerrainKind): Terrain | null {
	for (const feature of TERRAIN) {
		if (feature.kind !== kind) continue;
		if (Math.hypot(x - feature.x, y - feature.y) <= feature.radius) return feature;
	}
	return null;
}

/** Whether a point is in the water, where nobody walks */
export function inLake(x: number, y: number): boolean {
	return terrainAt(x, y, 'lake') !== null;
}

// ---------------------------------------------------------------------------------------------
// The wilds

export type NatureKind = 'pine' | 'oak' | 'bush' | 'rock' | 'flower' | 'mushroom' | 'grass';

/** One plant or stone of the open map */
export interface NatureProp {
	kind: NatureKind;
	x: number;
	y: number;
	/** 0.7 to 1.4, how big it is drawn */
	size: number;
	/** Keeps a species' little details the same from frame to frame */
	seed: number;
}

/** Side of one scatter cell: every cell holds a few props, always the same ones */
export const NATURE_CELL = 280;

/**
 * A stable number from 0 to 1 for a cell and a purpose, so the scattered nature is the same
 * for every player and every visit without storing anything.
 */
function hashCell(cx: number, cy: number, salt: number): number {
	let h = Math.imul(cx, 374761393) + Math.imul(cy, 668265263) + Math.imul(salt, 2246822519);
	h = Math.imul(h ^ (h >>> 13), 1274126177);
	return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const NATURE_KINDS: readonly NatureKind[] = [
	'grass',
	'grass',
	'bush',
	'flower',
	'flower',
	'mushroom',
	'rock',
	'oak',
	'pine'
];

/** The nature in one cell of the map: a few props, never in a lake */
export function natureInCell(cx: number, cy: number): NatureProp[] {
	const count = 2 + Math.floor(hashCell(cx, cy, 1) * 3);
	const props: NatureProp[] = [];
	for (let i = 0; i < count; i++) {
		const x = cx * NATURE_CELL + hashCell(cx, cy, 10 + i) * NATURE_CELL;
		const y = cy * NATURE_CELL + hashCell(cx, cy, 20 + i) * NATURE_CELL;
		if (inLake(x, y)) continue;
		const kind = NATURE_KINDS[Math.floor(hashCell(cx, cy, 30 + i) * NATURE_KINDS.length)]!;
		props.push({
			kind,
			x,
			y,
			size: 0.7 + hashCell(cx, cy, 40 + i) * 0.7,
			seed: Math.floor(hashCell(cx, cy, 50 + i) * 1000)
		});
	}
	return props;
}

/** The region a point is in, or null between them */
export function regionAt(x: number, y: number): RegionId | null {
	for (const area of REGION_AREAS) {
		if (Math.hypot(x - area.x, y - area.y) <= area.radius) return area.id;
	}
	return null;
}

// ---------------------------------------------------------------------------------------------
// The light

/** Where the day is: dawn, day, dusk, night */
export function phaseOf(clockMs: number): DayPhase {
	const share = (((clockMs % DAY_MS) + DAY_MS) % DAY_MS) / DAY_MS;
	if (share < 0.08) return 'dawn';
	if (share < 0.5) return 'day';
	if (share < 0.58) return 'dusk';
	return 'night';
}

/** Where the sun is highest and the night darkest, as shares of the day */
export const NOON_SHARE = 0.29;
export const MIDNIGHT_SHARE = 0.79;

/** How dark the scene is drawn: 0 around noon, 0.86 in the middle of the night */
export function darknessOf(clockMs: number): number {
	const share = (((clockMs % DAY_MS) + DAY_MS) % DAY_MS) / DAY_MS;
	// A smooth wave with its low at midday and its high at midnight
	const wave = (1 - Math.cos((share - NOON_SHARE) * Math.PI * 2)) / 2;
	return wave * 0.86;
}

// ---------------------------------------------------------------------------------------------
// The world

export interface WorldSpawn {
	id: number;
	card: CardId;
	mutation: MutationId | null;
	region: RegionId;
	x: number;
	y: number;
	/** When it started growing, for the pop-in */
	bornMs: number;
}

export interface Jacket {
	x: number;
	y: number;
	leftMs: number;
}

export interface WorldState {
	player: { x: number; y: number; facing: number; moving: boolean };
	spawns: WorldSpawn[];
	nextId: number;
	/** Milliseconds since the world was made, for growing animations */
	elapsedMs: number;
	/** Time of day, 0 to DAY_MS */
	clockMs: number;
	weather: Weather;
	weatherLeftMs: number;
	spawnClockMs: number;
	jacket: Jacket | null;
	jacketCooldownMs: number;
	/** The jacket's touch still helps with cutting */
	buffMs: number;
	/** In a shared room: the jacket visit this player already took, so it does not come back */
	claimedJacketSlot: number;
}

export type WorldEvent = 'jacket-appeared' | 'jacket-claimed' | 'jacket-gone';

/** A point inside a region, clear of its edge */
export function pointInRegion(area: RegionArea, random: Random): { x: number; y: number } {
	const angle = random() * Math.PI * 2;
	// sqrt keeps the points even across the disc instead of piling them in the middle
	const distance = Math.sqrt(random()) * (area.radius - 48);
	return { x: area.x + Math.cos(angle) * distance, y: area.y + Math.sin(angle) * distance };
}

function growSpawn(world: WorldState, region: RegionId, random: Random, luck = 0): WorldSpawn {
	const area = areaOf(region);
	// Cards grow on land: a roll into a lake is tried again
	let point = pointInRegion(area, random);
	for (let i = 0; i < 6 && inLake(point.x, point.y); i++) point = pointInRegion(area, random);
	const phase = phaseOf(world.clockMs);
	const boost = world.jacket ? JACKET_MUTATION_BOOST : 1;
	// Thick forest makes mutations, a cave tilts what grows to the rarer kinds
	const forest = terrainAt(point.x, point.y, 'forest') ? 2 : 1;
	const cave = terrainAt(point.x, point.y, 'cave');
	const spawn: WorldSpawn = {
		id: world.nextId++,
		card: rollCard(region, world.weather, phase, random, luck + (cave ? 0.12 : 0)),
		mutation: rollMutation(random, world.weather, phase, 0.1 * boost * forest * (cave ? 1.5 : 1)),
		region,
		x: point.x,
		y: point.y,
		bornMs: world.elapsedMs
	};
	world.spawns.push(spawn);
	return spawn;
}

/** How often a new card grows, which the scanner shortens and quick-grow shortens further */
export function spawnInterval(upgrades: Upgrades, multiplier = 1): number {
	return Math.round(SPAWN_MS * (1 - upgrades.scanner * 0.08) * multiplier);
}

export function createWorld(random: Random, playerLevel = ALL_WORLDS_OPEN): WorldState {
	const start = areaOf('valley');
	const world: WorldState = {
		player: { x: start.x, y: start.y, facing: 0, moving: false },
		spawns: [],
		nextId: 1,
		elapsedMs: 0,
		clockMs: DAY_MS * 0.18,
		weather: 'clear',
		weatherLeftMs: WEATHER_MIN_MS,
		spawnClockMs: 0,
		jacket: null,
		jacketCooldownMs: JACKET_FIRST_MS,
		buffMs: 0,
		claimedJacketSlot: -1
	};
	// A starting field: a few cards already growing in every open region
	for (const area of REGION_AREAS) {
		if (!isRegionOpen(area.id, playerLevel)) continue;
		for (let i = 0; i < 6; i++) growSpawn(world, area.id, random);
	}
	return world;
}

/**
 * Walks the player in a direction, x and y from -1 to 1; diagonal speed is the same. A region
 * whose world is still locked cannot be walked into: the step is refused and the locked region
 * is returned, so the page can show the gate.
 */
export function movePlayer(
	world: WorldState,
	x: number,
	y: number,
	dtMs: number,
	playerLevel = ALL_WORLDS_OPEN
): RegionId | null {
	const length = Math.hypot(x, y);
	const player = world.player;
	if (length < 0.01) {
		player.moving = false;
		return null;
	}
	const nx = x / Math.max(1, length);
	const ny = y / Math.max(1, length);
	const step = (PLAYER_SPEED * Math.min(dtMs, 50)) / 1000;
	let nextX = Math.min(WORLD_WIDTH - PLAYER_RADIUS, Math.max(PLAYER_RADIUS, player.x + nx * step));
	let nextY = Math.min(WORLD_HEIGHT - PLAYER_RADIUS, Math.max(PLAYER_RADIUS, player.y + ny * step));
	// The lakes are solid: a step into the water is pushed back to the shore
	for (const lake of TERRAIN) {
		if (lake.kind !== 'lake') continue;
		const dx = nextX - lake.x;
		const dy = nextY - lake.y;
		const distance = Math.hypot(dx, dy);
		const shore = lake.radius + PLAYER_RADIUS * 0.5;
		if (distance >= shore) continue;
		if (distance < 0.001) {
			nextX = lake.x + shore;
			nextY = lake.y;
		} else {
			nextX = lake.x + (dx / distance) * shore;
			nextY = lake.y + (dy / distance) * shore;
		}
	}
	nextX = Math.min(WORLD_WIDTH - PLAYER_RADIUS, Math.max(PLAYER_RADIUS, nextX));
	nextY = Math.min(WORLD_HEIGHT - PLAYER_RADIUS, Math.max(PLAYER_RADIUS, nextY));
	const from = regionAt(player.x, player.y);
	const into = regionAt(nextX, nextY);
	if (into && into !== from && !isRegionOpen(into, playerLevel)) {
		player.facing = Math.atan2(ny, nx);
		player.moving = false;
		return into;
	}
	player.x = nextX;
	player.y = nextY;
	player.facing = Math.atan2(ny, nx);
	player.moving = true;
	return null;
}

/** The closest card within reach, ready to harvest */
export function nearSpawn(world: WorldState): WorldSpawn | null {
	let best: WorldSpawn | null = null;
	let bestDistance = HARVEST_RADIUS;
	for (const spawn of world.spawns) {
		const distance = Math.hypot(spawn.x - world.player.x, spawn.y - world.player.y);
		if (distance <= bestDistance) {
			best = spawn;
			bestDistance = distance;
		}
	}
	return best;
}

/** Removes a harvested card from the field */
export function takeSpawn(world: WorldState, id: number): WorldSpawn | null {
	const index = world.spawns.findIndex((spawn) => spawn.id === id);
	if (index < 0) return null;
	return world.spawns.splice(index, 1)[0];
}

/**
 * One frame of the world: the clock, the weather, a new card now and then, and the jacket.
 * Mutates the world and returns what happened for the sounds.
 */
export function stepWorld(
	world: WorldState,
	dtMs: number,
	random: Random,
	upgrades: Upgrades,
	sky: SharedSky | null = null,
	boosters: ActiveBoosters = {},
	playerLevel = ALL_WORLDS_OPEN
): WorldEvent[] {
	const events: WorldEvent[] = [];
	const dt = Math.max(0, Math.min(dtMs, 50));

	world.elapsedMs += dt;
	if (sky) {
		world.clockMs = sharedClock(sky.room, sky.nowMs);
		world.weather = sharedWeather(sky.room, sky.nowMs);
	} else {
		world.clockMs = (world.clockMs + dt) % DAY_MS;
		world.weatherLeftMs -= dt;
	}
	if (!sky && world.weatherLeftMs <= 0) {
		const options: Weather[] = ['clear', 'rain', 'fog'].filter(
			(weather) => weather !== world.weather
		) as Weather[];
		world.weather = options[randomInt(random, 0, options.length)]!;
		world.weatherLeftMs = WEATHER_MIN_MS + random() * (WEATHER_MAX_MS - WEATHER_MIN_MS);
	}

	world.buffMs = Math.max(0, world.buffMs - dt);

	// A card grows somewhere with room, up to each region's cap
	world.spawnClockMs += dt;
	const interval = spawnInterval(upgrades, spawnMultiplier(boosters));
	while (world.spawnClockMs >= interval) {
		world.spawnClockMs -= interval;
		const room = REGION_AREAS.filter(
			(area) =>
				isRegionOpen(area.id, playerLevel) &&
				world.spawns.filter((spawn) => spawn.region === area.id).length < areaCap(area.id, upgrades)
		);
		if (room.length === 0) continue;
		growSpawn(
			world,
			room[randomInt(random, 0, room.length)]!.id,
			random,
			upgrades.screwdriver * SCREWDRIVER_LUCK + luckBonus(boosters)
		);
	}

	// The jacket drifts in now and then, raises mutation odds while it is here, and buffs a
	// player who reaches it
	if (sky) {
		stepSharedJacket(world, sky, events);
		return events;
	}
	if (world.jacket) {
		world.jacket.leftMs -= dt;
		const reached =
			Math.hypot(world.jacket.x - world.player.x, world.jacket.y - world.player.y) <= JACKET_REACH;
		if (reached) {
			world.buffMs = JACKET_BUFF_MS;
			world.jacket = null;
			world.jacketCooldownMs = JACKET_EVERY_MS;
			events.push('jacket-claimed');
		} else if (world.jacket.leftMs <= 0) {
			world.jacket = null;
			world.jacketCooldownMs = JACKET_EVERY_MS;
			events.push('jacket-gone');
		}
	} else {
		world.jacketCooldownMs -= dt;
		if (world.jacketCooldownMs <= 0) {
			// The jacket only drifts through worlds the player can walk
			const reachable = REGION_AREAS.filter((area) => isRegionOpen(area.id, playerLevel));
			if (reachable.length > 0) {
				const area = reachable[randomInt(random, 0, reachable.length)]!;
				const point = pointInRegion(area, random);
				world.jacket = { ...point, leftMs: JACKET_LIFE_MS };
				events.push('jacket-appeared');
			}
		}
	}
	return events;
}

// ---------------------------------------------------------------------------------------------
// The shared sky

/**
 * A room's sky: everyone in the same room sees the same time of day, the same weather and the
 * same jacket visits, worked out from the room code and the wall clock, so no server has to
 * keep it. The cards stay each player's own.
 */
export interface SharedSky {
	room: string;
	/** Wall-clock milliseconds, Date.now() */
	nowMs: number;
}

/** How long one shared weather lasts */
export const SHARED_WEATHER_MS = 60_000;
const SHARED_WEATHERS: readonly Weather[] = ['clear', 'clear', 'rain', 'fog'];

/** A stable number for a room and a time slot */
function skySeed(room: string, salt: string, slot: number): number {
	return seedFromString(`${room}:${salt}:${slot}`);
}

/** The time of day in a room; each room starts its day at its own point */
export function sharedClock(room: string, nowMs: number): number {
	return (nowMs + (seedFromString(room) % DAY_MS)) % DAY_MS;
}

/** The weather in a room right now; clear comes up twice as often as rain or fog */
export function sharedWeather(room: string, nowMs: number): Weather {
	const slot = Math.floor(nowMs / SHARED_WEATHER_MS);
	return SHARED_WEATHERS[skySeed(room, 'weather', slot) % SHARED_WEATHERS.length]!;
}

/** The jacket's visit in a room right now: one per JACKET_EVERY_MS, at a time and place of its own */
export function sharedJacket(
	room: string,
	nowMs: number
): { slot: number; x: number; y: number; leftMs: number } | null {
	const slot = Math.floor(nowMs / JACKET_EVERY_MS);
	const random = createRandom(skySeed(room, 'jacket', slot));
	const startMs = slot * JACKET_EVERY_MS + random() * (JACKET_EVERY_MS - JACKET_LIFE_MS);
	if (nowMs < startMs || nowMs >= startMs + JACKET_LIFE_MS) return null;
	const area = REGION_AREAS[randomInt(random, 0, REGION_AREAS.length)]!;
	return { slot, ...pointInRegion(area, random), leftMs: startMs + JACKET_LIFE_MS - nowMs };
}

function stepSharedJacket(world: WorldState, sky: SharedSky, events: WorldEvent[]) {
	const visit = sharedJacket(sky.room, sky.nowMs);
	if (!visit || visit.slot === world.claimedJacketSlot) {
		if (world.jacket) {
			world.jacket = null;
			if (!visit) events.push('jacket-gone');
		}
		return;
	}
	if (!world.jacket) events.push('jacket-appeared');
	world.jacket = { x: visit.x, y: visit.y, leftMs: visit.leftMs };
	if (Math.hypot(visit.x - world.player.x, visit.y - world.player.y) <= JACKET_REACH) {
		// Everyone in the room can take the same visit once, each for their own buff
		world.buffMs = JACKET_BUFF_MS;
		world.jacket = null;
		world.claimedJacketSlot = visit.slot;
		events.push('jacket-claimed');
	}
}

/** Cards a region holds at once: its own cap plus what the scanner opened */
export function areaCap(region: RegionId, upgrades: Upgrades): number {
	return regionById(region).cap + upgrades.scanner;
}
