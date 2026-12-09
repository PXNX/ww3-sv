/*
 * The Grove world: one big map with the chip regions on it, the player walking it, cards
 * growing where their region is, a day/night cycle and drifting weather, and Jensen's ghost
 * jacket showing up now and then to raise the mutation odds (or to buff a player who reaches it).
 * The world object is plain data mutated in place by the store's frame loop; only the HUD the
 * page reads is mirrored into reactive state.
 */
import { randomInt, type Random } from '../random.js';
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
import type { Upgrades } from './state.js';

export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1600;
/** Walking speed, in world units per second */
export const PLAYER_SPEED = 320;
export const PLAYER_RADIUS = 20;
/** How close a card has to be to harvest it */
export const HARVEST_RADIUS = 64;
/** Milliseconds between two cards growing somewhere */
export const SPAWN_MS = 2400;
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
	{ id: 'valley', x: 480, y: 920, radius: 330 },
	{ id: 'strait', x: 1020, y: 400, radius: 300 },
	{ id: 'market', x: 1100, y: 1200, radius: 320 },
	{ id: 'dresden', x: 1620, y: 760, radius: 300 },
	{ id: 'orinoco', x: 1990, y: 1230, radius: 320 },
	{ id: 'groom', x: 1980, y: 350, radius: 300 }
];

export function areaOf(region: RegionId): RegionArea {
	return REGION_AREAS.find((area) => area.id === region)!;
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

/** How dark the scene is drawn: 0 around noon, 0.62 in the middle of the night */
export function darknessOf(clockMs: number): number {
	const share = (((clockMs % DAY_MS) + DAY_MS) % DAY_MS) / DAY_MS;
	// A smooth wave with its low at midday and its high at midnight
	const wave = (1 - Math.cos((share - NOON_SHARE) * Math.PI * 2)) / 2;
	return wave * 0.62;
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
}

export type WorldEvent = 'jacket-appeared' | 'jacket-claimed' | 'jacket-gone';

/** A point inside a region, clear of its edge */
export function pointInRegion(area: RegionArea, random: Random): { x: number; y: number } {
	const angle = random() * Math.PI * 2;
	// sqrt keeps the points even across the disc instead of piling them in the middle
	const distance = Math.sqrt(random()) * (area.radius - 48);
	return { x: area.x + Math.cos(angle) * distance, y: area.y + Math.sin(angle) * distance };
}

function growSpawn(world: WorldState, region: RegionId, random: Random): WorldSpawn {
	const area = areaOf(region);
	const point = pointInRegion(area, random);
	const phase = phaseOf(world.clockMs);
	const boost = world.jacket ? JACKET_MUTATION_BOOST : 1;
	const spawn: WorldSpawn = {
		id: world.nextId++,
		card: rollCard(region, world.weather, phase, random),
		mutation: rollMutation(random, world.weather, phase, 0.1 * boost),
		region,
		x: point.x,
		y: point.y,
		bornMs: world.elapsedMs
	};
	world.spawns.push(spawn);
	return spawn;
}

/** How often a new card grows, which the scanner shortens */
export function spawnInterval(upgrades: Upgrades): number {
	return Math.round(SPAWN_MS * (1 - upgrades.scanner * 0.08));
}

export function createWorld(random: Random): WorldState {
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
		buffMs: 0
	};
	// A starting field: a few cards already growing in every region
	for (const area of REGION_AREAS) {
		for (let i = 0; i < 4; i++) growSpawn(world, area.id, random);
	}
	return world;
}

/** Walks the player in a direction, x and y from -1 to 1; diagonal speed is the same */
export function movePlayer(world: WorldState, x: number, y: number, dtMs: number): void {
	const length = Math.hypot(x, y);
	const player = world.player;
	if (length < 0.01) {
		player.moving = false;
		return;
	}
	const nx = x / Math.max(1, length);
	const ny = y / Math.max(1, length);
	const step = (PLAYER_SPEED * Math.min(dtMs, 50)) / 1000;
	player.x = Math.min(WORLD_WIDTH - PLAYER_RADIUS, Math.max(PLAYER_RADIUS, player.x + nx * step));
	player.y = Math.min(WORLD_HEIGHT - PLAYER_RADIUS, Math.max(PLAYER_RADIUS, player.y + ny * step));
	player.facing = Math.atan2(ny, nx);
	player.moving = true;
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
	upgrades: Upgrades
): WorldEvent[] {
	const events: WorldEvent[] = [];
	const dt = Math.max(0, Math.min(dtMs, 50));

	world.elapsedMs += dt;
	world.clockMs = (world.clockMs + dt) % DAY_MS;

	world.weatherLeftMs -= dt;
	if (world.weatherLeftMs <= 0) {
		const options: Weather[] = ['clear', 'rain', 'fog'].filter(
			(weather) => weather !== world.weather
		) as Weather[];
		world.weather = options[randomInt(random, 0, options.length)]!;
		world.weatherLeftMs = WEATHER_MIN_MS + random() * (WEATHER_MAX_MS - WEATHER_MIN_MS);
	}

	world.buffMs = Math.max(0, world.buffMs - dt);

	// A card grows somewhere with room, up to each region's cap
	world.spawnClockMs += dt;
	const interval = spawnInterval(upgrades);
	while (world.spawnClockMs >= interval) {
		world.spawnClockMs -= interval;
		const room = REGION_AREAS.filter(
			(area) =>
				world.spawns.filter((spawn) => spawn.region === area.id).length < areaCap(area.id, upgrades)
		);
		if (room.length === 0) continue;
		growSpawn(world, room[randomInt(random, 0, room.length)]!.id, random);
	}

	// The jacket drifts in now and then, raises mutation odds while it is here, and buffs a
	// player who reaches it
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
			const area = REGION_AREAS[randomInt(random, 0, REGION_AREAS.length)]!;
			const point = pointInRegion(area, random);
			world.jacket = { ...point, leftMs: JACKET_LIFE_MS };
			events.push('jacket-appeared');
		}
	}
	return events;
}

/** Cards a region holds at once: its own cap plus what the scanner opened */
export function areaCap(region: RegionId, upgrades: Upgrades): number {
	return regionById(region).cap + upgrades.scanner;
}
