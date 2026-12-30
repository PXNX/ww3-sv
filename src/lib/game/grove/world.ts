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
import { SCREWDRIVER_LUCK, ZERO_UPGRADES, type UpgradeKind, type Upgrades } from './state.js';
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
// The caves

/** How close to a cave mouth the player has to walk to go in */
export const CAVE_MOUTH_REACH = 56;
/** How close to the exit marker underground brings the player back out */
export const CAVE_EXIT_REACH = 36;
/** Cards growing underground at once, and how many are already there on the way in */
export const UNDERGROUND_CAP = 8;
export const UNDERGROUND_START = 3;
/** The cavern space underground */
export const UNDERGROUND_WIDTH = 1500;
export const UNDERGROUND_HEIGHT = 1000;
/** How far a stalagmite's base reaches before its size is counted in */
export const STALAGMITE_BLOCK = 16;

/** Which layer of the world the player is walking */
export type Layer = 'surface' | 'underground';

/** A cave mouth on the surface: the opening that leads underground */
export interface CaveMouth {
	/** Which cave this is, in CAVE_MOUTHS order */
	index: number;
	x: number;
	y: number;
	radius: number;
}

/** The mouths of every cave on the map, in the order the caves sit in TERRAIN */
export const CAVE_MOUTHS: readonly CaveMouth[] = TERRAIN.filter(
	(feature) => feature.kind === 'cave'
).map((cave, index) => ({ index, x: cave.x, y: cave.y + 6, radius: cave.radius }));

export function caveMouthOf(index: number): CaveMouth {
	return CAVE_MOUTHS.find((mouth) => mouth.index === index) ?? CAVE_MOUTHS[0]!;
}

/** The cave mouth close enough to step into, or null */
export function caveMouthAt(x: number, y: number): CaveMouth | null {
	for (const mouth of CAVE_MOUTHS) {
		if (Math.hypot(mouth.x - x, mouth.y - y) <= CAVE_MOUTH_REACH) return mouth;
	}
	return null;
}

/** The region a point is closest to, for a cave's finds */
export function nearestRegion(x: number, y: number): RegionId {
	let best = REGION_AREAS[0]!;
	let bestDistance = Infinity;
	for (const area of REGION_AREAS) {
		const distance = Math.hypot(area.x - x, area.y - y);
		if (distance < bestDistance) {
			best = area;
			bestDistance = distance;
		}
	}
	return best.id;
}

/** A round piece of a cave: a chamber or a stretch of passage */
export interface CaveRoom {
	x: number;
	y: number;
	r: number;
}

export type CavePropKind = 'stalagmite' | 'stalactite' | 'mushroom' | 'rock';

/** One piece of a cave's furniture, placed from the cave's own seed */
export interface CaveProp {
	kind: CavePropKind;
	x: number;
	y: number;
	/** Drawn size, 0.7 to 1.4 */
	size: number;
	/** Keeps a prop's little details the same from frame to frame */
	seed: number;
}

/** The inside of a cave: one winding walkable space with a pool and its own furniture */
export interface Underground {
	/** Which cave this is */
	cave: number;
	/** The region whose cards grow down here */
	region: RegionId;
	width: number;
	height: number;
	/** The chambers and passages, as overlapping circles the player can walk in */
	rooms: CaveRoom[];
	/** The water pool, solid like a lake */
	pool: { x: number; y: number; radius: number };
	/** Where the exit marker is, and where the player arrives next to it */
	exit: { x: number; y: number };
	entry: { x: number; y: number };
	props: CaveProp[];
}

/**
 * The rooms every cave is made of: a chamber at the mouth, a corridor up, a heart chamber and
 * a few side chambers, all overlapping into one winding space.
 */
const CAVE_ROOMS: readonly CaveRoom[] = [
	{ x: 750, y: 840, r: 155 },
	{ x: 750, y: 650, r: 105 },
	{ x: 760, y: 430, r: 185 },
	{ x: 470, y: 350, r: 145 },
	{ x: 1080, y: 500, r: 160 },
	{ x: 1040, y: 240, r: 115 },
	{ x: 520, y: 720, r: 120 }
];

/** A room picked with the odds of its area, so the big chambers get the props */
function pickRoom(rooms: readonly CaveRoom[], random: Random): CaveRoom {
	const total = rooms.reduce((sum, room) => sum + room.r * room.r, 0);
	let roll = random() * total;
	for (const room of rooms) {
		roll -= room.r * room.r;
		if (roll <= 0) return room;
	}
	return rooms[rooms.length - 1]!;
}

/**
 * The inside of one cave, worked out from its index with a seeded Random: every player and every
 * visit gets the same rooms, the same pool and the same stalagmites and stalactites.
 */
export function undergroundOf(index: number): Underground {
	const mouth = caveMouthOf(index);
	const random = createRandom(seedFromString(`grove-cave:${index}`));
	const rooms = CAVE_ROOMS.map((room) => ({ ...room }));
	const exit = { x: 750, y: 930 };
	const entry = { x: 750, y: 830 };
	const pool = { x: 1120, y: 520, radius: 70 };
	const props: CaveProp[] = [];

	const place = (kind: CavePropKind, count: number, nearWall: boolean) => {
		for (let placed = 0; placed < count; placed++) {
			for (let attempt = 0; attempt < 30; attempt++) {
				const room = pickRoom(rooms, random);
				const angle = random() * Math.PI * 2;
				const distance = nearWall
					? room.r * (0.68 + random() * 0.22)
					: Math.sqrt(random()) * (room.r - 30);
				const x = room.x + Math.cos(angle) * distance;
				const y = room.y + Math.sin(angle) * distance;
				// Keep the way in, the way out, the pool and the other props clear
				if (Math.hypot(x - exit.x, y - exit.y) < 120) continue;
				if (Math.hypot(x - entry.x, y - entry.y) < 90) continue;
				if (Math.hypot(x - pool.x, y - pool.y) < pool.radius + 36) continue;
				if (props.some((prop) => Math.hypot(prop.x - x, prop.y - y) < 48)) continue;
				props.push({
					kind,
					x,
					y,
					size: 0.7 + random() * 0.7,
					seed: Math.floor(random() * 1000)
				});
				break;
			}
		}
	};

	place('stalagmite', 11, false);
	place('stalactite', 10, true);
	place('mushroom', 9, false);
	place('rock', 7, true);

	return {
		cave: index,
		region: nearestRegion(mouth.x, mouth.y),
		width: UNDERGROUND_WIDTH,
		height: UNDERGROUND_HEIGHT,
		rooms,
		pool,
		exit,
		entry,
		props
	};
}

/** How far a stalagmite reaches out from its middle: it blocks the way like a boulder */
export function stalagmiteBlock(prop: CaveProp): number {
	return STALAGMITE_BLOCK * prop.size + PLAYER_RADIUS * 0.5;
}

/** A point pushed out of a round obstacle, sliding along its edge */
function pushOut(
	x: number,
	y: number,
	ox: number,
	oy: number,
	radius: number
): { x: number; y: number } {
	const dx = x - ox;
	const dy = y - oy;
	const distance = Math.hypot(dx, dy);
	if (distance >= radius) return { x, y };
	if (distance < 0.001) return { x: ox + radius, y: oy };
	return { x: ox + (dx / distance) * radius, y: oy + (dy / distance) * radius };
}

/** Keeps a point inside the walkable rooms of a cave, sliding along the wall */
export function clampIntoCavern(cave: Underground, x: number, y: number): { x: number; y: number } {
	for (const room of cave.rooms) {
		if (Math.hypot(x - room.x, y - room.y) <= room.r - 1) return { x, y };
	}
	let best = { x: cave.rooms[0]!.x, y: cave.rooms[0]!.y };
	let bestGap = Infinity;
	for (const room of cave.rooms) {
		const dx = x - room.x;
		const dy = y - room.y;
		const distance = Math.hypot(dx, dy);
		if (distance === 0) return { x: room.x, y: room.y };
		const share = Math.min(distance, room.r - 2) / distance;
		const px = room.x + dx * share;
		const py = room.y + dy * share;
		const gap = Math.hypot(px - x, py - y);
		if (gap < bestGap) {
			bestGap = gap;
			best = { x: px, y: py };
		}
	}
	return best;
}

/**
 * A random walkable spot in a cave, clear of the pool, the exit and the stalagmites; where a
 * card grows underground.
 */
export function pointInCavern(cave: Underground, random: Random): { x: number; y: number } {
	for (let attempt = 0; attempt < 24; attempt++) {
		const room = pickRoom(cave.rooms, random);
		const angle = random() * Math.PI * 2;
		const distance = Math.sqrt(random()) * (room.r - 30);
		const x = room.x + Math.cos(angle) * distance;
		const y = room.y + Math.sin(angle) * distance;
		if (Math.hypot(x - cave.exit.x, y - cave.exit.y) < 90) continue;
		if (Math.hypot(x - cave.pool.x, y - cave.pool.y) < cave.pool.radius + 26) continue;
		if (
			cave.props.some(
				(prop) =>
					prop.kind === 'stalagmite' &&
					Math.hypot(x - prop.x, y - prop.y) < stalagmiteBlock(prop) + 20
			)
		)
			continue;
		return { x, y };
	}
	return { x: cave.rooms[0]!.x, y: cave.rooms[0]!.y };
}

/**
 * Where the player stands for the shared room: the cave mouth while underground, so friends
 * still see a sensible spot on the surface map.
 */
export function surfaceSpot(world: WorldState): { x: number; y: number } {
	if (world.layer === 'underground' && world.underground) {
		const mouth = caveMouthOf(world.underground.cave);
		return { x: mouth.x, y: mouth.y };
	}
	return { x: world.player.x, y: world.player.y };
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
	/** Grown in a cave, drawn and harvested only while underground */
	underground?: boolean;
	/** When it started growing, for the pop-in */
	bornMs: number;
	/** In a squad's shared world: the player cutting it right now, so nobody else can */
	claimedBy?: string;
	/** When that claim was made, world milliseconds, so a forgotten one runs out */
	claimedAt?: number;
}

export interface Jacket {
	x: number;
	y: number;
	leftMs: number;
}

export interface WorldState {
	player: { x: number; y: number; facing: number; moving: boolean };
	/** Whether the player walks the open map or the inside of a cave */
	layer: Layer;
	/** The cave being walked, while underground */
	underground: Underground | null;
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

export type WorldEvent =
	| 'jacket-appeared'
	| 'jacket-claimed'
	| 'jacket-gone'
	| 'cave-entered'
	| 'cave-left'
	/** Mirroring a squad mate's world: the player stands at the jacket, the keeper decides */
	| 'jacket-reached';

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
		layer: 'surface',
		underground: null,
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

	// Underground the cavern walls, the pool and the stalagmites are what stops the way
	if (world.layer === 'underground' && world.underground) {
		const cave = world.underground;
		const from = { x: player.x, y: player.y };
		const nextX = Math.min(
			cave.width - PLAYER_RADIUS,
			Math.max(PLAYER_RADIUS, player.x + nx * step)
		);
		const nextY = Math.min(
			cave.height - PLAYER_RADIUS,
			Math.max(PLAYER_RADIUS, player.y + ny * step)
		);
		let point = clampIntoCavern(cave, nextX, nextY);
		point = pushOut(
			point.x,
			point.y,
			cave.pool.x,
			cave.pool.y,
			cave.pool.radius + PLAYER_RADIUS * 0.5
		);
		for (const prop of cave.props) {
			if (prop.kind !== 'stalagmite') continue;
			point = pushOut(point.x, point.y, prop.x, prop.y, stalagmiteBlock(prop));
		}
		point = clampIntoCavern(cave, point.x, point.y);
		// A corner where the wall and a stalagmite squeeze the player: stand still instead
		const squeezed =
			Math.hypot(point.x - cave.pool.x, point.y - cave.pool.y) <
				cave.pool.radius + PLAYER_RADIUS * 0.5 - 0.01 ||
			cave.props.some(
				(prop) =>
					prop.kind === 'stalagmite' &&
					Math.hypot(point.x - prop.x, point.y - prop.y) < stalagmiteBlock(prop) - 0.01
			);
		if (squeezed) point = from;
		player.x = point.x;
		player.y = point.y;
		player.facing = Math.atan2(ny, nx);
		player.moving = true;
		return null;
	}

	let nextX = Math.min(WORLD_WIDTH - PLAYER_RADIUS, Math.max(PLAYER_RADIUS, player.x + nx * step));
	let nextY = Math.min(WORLD_HEIGHT - PLAYER_RADIUS, Math.max(PLAYER_RADIUS, player.y + ny * step));
	// The lakes are solid: a step into the water is pushed back to the shore
	for (const lake of TERRAIN) {
		if (lake.kind !== 'lake') continue;
		const pushed = pushOut(nextX, nextY, lake.x, lake.y, lake.radius + PLAYER_RADIUS * 0.5);
		nextX = pushed.x;
		nextY = pushed.y;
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

/**
 * The closest card within reach, ready to harvest. In a squad's shared world a card a mate is
 * already cutting is out of reach; `you` names the player asking.
 */
export function nearSpawn(world: WorldState, you?: string): WorldSpawn | null {
	let best: WorldSpawn | null = null;
	let bestDistance = HARVEST_RADIUS;
	const underground = world.layer === 'underground';
	for (const spawn of world.spawns) {
		// A cave's cards are only in reach while inside it, and the surface's only outside
		if (!!spawn.underground !== underground) continue;
		if (spawn.claimedBy !== undefined && spawn.claimedBy !== you) continue;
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

/** A card grown underground: a cave's own finds, richer than the open map's */
function growUndergroundSpawn(world: WorldState, random: Random, upgrades: Upgrades): WorldSpawn {
	const cave = world.underground!;
	const point = pointInCavern(cave, random);
	const phase = phaseOf(world.clockMs);
	const boost = world.jacket ? JACKET_MUTATION_BOOST : 1;
	const spawn: WorldSpawn = {
		// Negative: a cave is each player's own, so its ids never meet the shared surface's
		id: -world.nextId++,
		// The dark and the damp tilt a cave's finds to the rarer kinds and the mutations
		card: rollCard(
			cave.region,
			world.weather,
			phase,
			random,
			0.2 + upgrades.screwdriver * SCREWDRIVER_LUCK
		),
		mutation: rollMutation(random, world.weather, phase, 0.22 * boost),
		region: cave.region,
		x: point.x,
		y: point.y,
		underground: true,
		bornMs: world.elapsedMs
	};
	world.spawns.push(spawn);
	return spawn;
}

/** Steps into a cave: the underground takes over and a few cards are already growing there */
export function enterCave(
	world: WorldState,
	index: number,
	random: Random,
	upgrades: Upgrades = ZERO_UPGRADES
): void {
	const cave = undergroundOf(index);
	world.underground = cave;
	world.layer = 'underground';
	world.player.x = cave.entry.x;
	world.player.y = cave.entry.y;
	world.player.moving = false;
	for (let i = 0; i < UNDERGROUND_START; i++) growUndergroundSpawn(world, random, upgrades);
}

/** Steps back out of the cave, onto the surface just below its mouth, and clears its cards */
export function leaveCave(world: WorldState): void {
	if (world.layer !== 'underground' || !world.underground) return;
	const mouth = caveMouthOf(world.underground.cave);
	world.layer = 'surface';
	world.underground = null;
	world.spawns = world.spawns.filter((spawn) => !spawn.underground);
	world.player.x = mouth.x;
	world.player.y = mouth.y + CAVE_MOUTH_REACH + PLAYER_RADIUS + 10;
	world.player.moving = false;
}

/**
 * One frame of the world: the clock, the weather, a new card now and then, and the jacket.
 * Mutates the world and returns what happened for the sounds.
 *
 * With `mirror` the surface belongs to a squad mate who keeps the shared world: the clock only
 * runs on between their snapshots, no weather is rolled, no surface card grows and the jacket is
 * not claimed here (reaching it is reported as 'jacket-reached'). The player's own cave still
 * works as usual.
 */
export function stepWorld(
	world: WorldState,
	dtMs: number,
	random: Random,
	upgrades: Upgrades,
	sky: SharedSky | null = null,
	boosters: ActiveBoosters = {},
	playerLevel = ALL_WORLDS_OPEN,
	mirror = false
): WorldEvent[] {
	const events: WorldEvent[] = [];
	const dt = Math.max(0, Math.min(dtMs, 50));

	world.elapsedMs += dt;
	if (mirror) {
		world.clockMs = (world.clockMs + dt) % DAY_MS;
	} else if (sky) {
		world.clockMs = sharedClock(sky.room, sky.nowMs);
		world.weather = sharedWeather(sky.room, sky.nowMs);
	} else {
		world.clockMs = (world.clockMs + dt) % DAY_MS;
		world.weatherLeftMs -= dt;
	}
	if (!mirror && !sky && world.weatherLeftMs <= 0) {
		const options: Weather[] = ['clear', 'rain', 'fog'].filter(
			(weather) => weather !== world.weather
		) as Weather[];
		world.weather = options[randomInt(random, 0, options.length)]!;
		world.weatherLeftMs = WEATHER_MIN_MS + random() * (WEATHER_MAX_MS - WEATHER_MIN_MS);
	}

	world.buffMs = Math.max(0, world.buffMs - dt);

	// A cave mouth leads underground, and the exit marker leads back out
	if (world.layer === 'surface') {
		const mouth = caveMouthAt(world.player.x, world.player.y);
		if (mouth) {
			enterCave(world, mouth.index, random, upgrades);
			events.push('cave-entered');
		}
	} else if (world.underground) {
		const cave = world.underground;
		if (Math.hypot(world.player.x - cave.exit.x, world.player.y - cave.exit.y) <= CAVE_EXIT_REACH) {
			leaveCave(world);
			events.push('cave-left');
		}
	}

	// A card grows somewhere with room, up to each region's cap
	world.spawnClockMs += dt;
	const interval = spawnInterval(upgrades, spawnMultiplier(boosters));
	while (world.spawnClockMs >= interval) {
		world.spawnClockMs -= interval;
		// Underground has its own field, capped on its own
		if (world.layer === 'underground' && world.underground) {
			if (world.spawns.filter((spawn) => spawn.underground).length < UNDERGROUND_CAP) {
				growUndergroundSpawn(world, random, upgrades);
			}
			continue;
		}
		if (mirror) continue;
		const room = REGION_AREAS.filter(
			(area) =>
				isRegionOpen(area.id, playerLevel) &&
				world.spawns.filter((spawn) => spawn.region === area.id && !spawn.underground).length <
					areaCap(area.id, upgrades)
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
	if (mirror) {
		if (world.jacket) {
			world.jacket.leftMs = Math.max(0, world.jacket.leftMs - dt);
			if (
				world.layer === 'surface' &&
				Math.hypot(world.jacket.x - world.player.x, world.jacket.y - world.player.y) <= JACKET_REACH
			) {
				events.push('jacket-reached');
			}
		}
		return events;
	}
	if (sky) {
		stepSharedJacket(world, sky, events);
		return events;
	}
	if (world.jacket) {
		world.jacket.leftMs -= dt;
		const reached =
			world.layer === 'surface' &&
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
