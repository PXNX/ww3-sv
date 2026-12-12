import { describe, expect, it } from 'vitest';
import { createRandom } from '../random.js';
import { ZERO_UPGRADES } from './state.js';
import {
	DAY_MS,
	JACKET_BUFF_MS,
	JACKET_EVERY_MS,
	SHARED_WEATHER_MS,
	TERRAIN,
	NATURE_CELL,
	natureInCell,
	MIDNIGHT_SHARE,
	NPC_SPOTS,
	PORTALS,
	SITES,
	SITE_REACH,
	nearNpc,
	nearPortal,
	portalOf,
	teleport,
	NOON_SHARE,
	PLAYER_SPEED,
	REGION_AREAS,
	WORLD_HEIGHT,
	WORLD_WIDTH,
	areaCap,
	areaOf,
	createWorld,
	darknessOf,
	movePlayer,
	inLake,
	nearSpawn,
	phaseOf,
	pointInRegion,
	regionAt,
	sharedClock,
	sharedJacket,
	sharedWeather,
	spawnInterval,
	stepWorld,
	takeSpawn,
	terrainAt
} from './world.js';

const random = () => createRandom(5);

describe('the map', () => {
	it('starts the player in the valley, with cards already growing', () => {
		const world = createWorld(random());
		const valley = areaOf('valley');
		expect(regionAt(world.player.x, world.player.y)).toBe('valley');
		expect(Math.hypot(world.player.x - valley.x, world.player.y - valley.y)).toBeLessThan(
			valley.radius
		);
		expect(world.spawns.length).toBeGreaterThan(0);
		for (const spawn of world.spawns) {
			const area = areaOf(spawn.region);
			expect(Math.hypot(spawn.x - area.x, spawn.y - area.y)).toBeLessThanOrEqual(area.radius);
		}
	});

	it('knows which region a point is in, and the gaps between', () => {
		const valley = areaOf('valley');
		expect(regionAt(valley.x, valley.y)).toBe('valley');
		expect(regionAt(5, 5)).toBeNull();
	});

	it('keeps a point inside the region it was rolled for', () => {
		const area = areaOf('strait');
		const r = createRandom(3);
		for (let i = 0; i < 200; i++) {
			const point = pointInRegion(area, r);
			expect(Math.hypot(point.x - area.x, point.y - area.y)).toBeLessThan(area.radius);
		}
	});
});

describe('walking', () => {
	it('moves at the walking speed, diagonals included', () => {
		const world = createWorld(random());
		const x = world.player.x;
		const y = world.player.y;
		// One second in 16 ms frames
		for (let i = 0; i < 63; i++) movePlayer(world, 1, 0, 16);
		expect(world.player.x - x).toBeCloseTo(PLAYER_SPEED, -1);
		const startX = world.player.x;
		const startY = world.player.y;
		for (let i = 0; i < 63; i++) movePlayer(world, 1, 1, 16);
		expect(Math.hypot(world.player.x - startX, world.player.y - startY)).toBeCloseTo(
			PLAYER_SPEED,
			-1
		);
		expect(world.player.moving).toBe(true);
	});

	it('never walks off the map', () => {
		const world = createWorld(random());
		for (let i = 0; i < 200; i++) movePlayer(world, -1, -1, 50);
		expect(world.player.x).toBeGreaterThanOrEqual(0);
		expect(world.player.y).toBeGreaterThanOrEqual(0);
		for (let i = 0; i < 400; i++) movePlayer(world, 1, 1, 50);
		expect(world.player.x).toBeLessThanOrEqual(WORLD_WIDTH);
		expect(world.player.y).toBeLessThanOrEqual(WORLD_HEIGHT);
	});

	it('stands still with no input', () => {
		const world = createWorld(random());
		const before = { ...world.player };
		movePlayer(world, 0, 0, 100);
		expect(world.player.x).toBe(before.x);
		expect(world.player.y).toBe(before.y);
		expect(world.player.moving).toBe(false);
	});
});

describe('the day and the weather', () => {
	it('walks dawn, day, dusk and night in order', () => {
		expect(phaseOf(0)).toBe('dawn');
		expect(phaseOf(DAY_MS * 0.25)).toBe('day');
		expect(phaseOf(DAY_MS * 0.54)).toBe('dusk');
		expect(phaseOf(DAY_MS * 0.8)).toBe('night');
		// The cycle wraps
		expect(phaseOf(DAY_MS + DAY_MS * 0.25)).toBe('day');
	});

	it('is darker at night than at noon', () => {
		expect(darknessOf(DAY_MS * NOON_SHARE)).toBeLessThan(0.05);
		expect(darknessOf(DAY_MS * MIDNIGHT_SHARE)).toBeGreaterThan(0.55);
		expect(darknessOf(DAY_MS * MIDNIGHT_SHARE)).toBeGreaterThan(darknessOf(DAY_MS * NOON_SHARE));
	});

	it('changes the weather when its time runs out', () => {
		const world = createWorld(random());
		world.weather = 'clear';
		world.weatherLeftMs = 1;
		stepWorld(world, 16, random(), ZERO_UPGRADES);
		expect(world.weather).not.toBe('clear');
		expect(world.weatherLeftMs).toBeGreaterThan(0);
	});
});

describe('growing cards', () => {
	it('fills the regions up to their caps and no further', () => {
		const world = createWorld(random());
		const r = createRandom(8);
		for (let i = 0; i < 6000; i++) stepWorld(world, 50, r, ZERO_UPGRADES);
		for (const area of REGION_AREAS) {
			const count = world.spawns.filter((spawn) => spawn.region === area.id).length;
			expect(count).toBe(areaCap(area.id, ZERO_UPGRADES));
		}
	});

	it('lets the scanner raise the caps and grow cards sooner', () => {
		expect(areaCap('valley', { ...ZERO_UPGRADES, scanner: 2 })).toBe(
			areaCap('valley', ZERO_UPGRADES) + 2
		);
		expect(spawnInterval({ ...ZERO_UPGRADES, scanner: 2 })).toBeLessThan(
			spawnInterval(ZERO_UPGRADES)
		);
		// The quick-grow booster shortens the wait further
		expect(spawnInterval(ZERO_UPGRADES, 0.6)).toBeLessThan(spawnInterval(ZERO_UPGRADES));
	});

	it('takes a harvested card off the field', () => {
		const world = createWorld(random());
		const spawn = world.spawns[0];
		world.player.x = spawn.x;
		world.player.y = spawn.y;
		expect(nearSpawn(world)?.id).toBe(spawn.id);
		expect(takeSpawn(world, spawn.id)?.id).toBe(spawn.id);
		expect(world.spawns.some((entry) => entry.id === spawn.id)).toBe(false);
		expect(takeSpawn(world, spawn.id)).toBeNull();
	});
});

describe("Jensen's jacket", () => {
	it('drifts in when its time comes and buffs a player who reaches it', () => {
		const world = createWorld(random());
		world.jacketCooldownMs = 1;
		const events = stepWorld(world, 16, random(), ZERO_UPGRADES);
		expect(events).toContain('jacket-appeared');
		expect(world.jacket).not.toBeNull();
		world.player.x = world.jacket!.x;
		world.player.y = world.jacket!.y;
		const claimed = stepWorld(world, 16, random(), ZERO_UPGRADES);
		expect(claimed).toContain('jacket-claimed');
		expect(world.jacket).toBeNull();
		expect(world.buffMs).toBe(JACKET_BUFF_MS);
	});

	it('leaves again after its time and counts the buff down', () => {
		const world = createWorld(random());
		world.jacketCooldownMs = 1;
		stepWorld(world, 16, random(), ZERO_UPGRADES);
		world.jacket!.leftMs = 1;
		const events = stepWorld(world, 16, random(), ZERO_UPGRADES);
		expect(events).toContain('jacket-gone');
		expect(world.jacket).toBeNull();
		world.buffMs = 100;
		stepWorld(world, 50, random(), ZERO_UPGRADES);
		expect(world.buffMs).toBe(50);
	});
});

describe('the land', () => {
	it('knows what a point is in', () => {
		const lake = TERRAIN.find((feature) => feature.kind === 'lake')!;
		const forest = TERRAIN.find((feature) => feature.kind === 'forest')!;
		expect(terrainAt(lake.x, lake.y, 'lake')).not.toBeNull();
		expect(terrainAt(forest.x, forest.y, 'forest')).not.toBeNull();
		expect(terrainAt(lake.x, lake.y, 'forest')).toBeNull();
		expect(inLake(lake.x, lake.y)).toBe(true);
	});

	it('never walks into a lake', () => {
		const world = createWorld(random());
		const lake = TERRAIN.find((feature) => feature.kind === 'lake')!;
		world.player.x = lake.x + lake.radius + 60;
		world.player.y = lake.y;
		for (let i = 0; i < 300; i++) movePlayer(world, -1, 0, 50);
		expect(Math.hypot(world.player.x - lake.x, world.player.y - lake.y)).toBeGreaterThanOrEqual(
			lake.radius
		);
	});

	it('grows every card on dry land', () => {
		const world = createWorld(random());
		const r = createRandom(21);
		for (let i = 0; i < 4000; i++) stepWorld(world, 50, r, ZERO_UPGRADES);
		for (const spawn of world.spawns) expect(inLake(spawn.x, spawn.y)).toBe(false);
	});
});

describe('the shared sky', () => {
	const NOW = 1_800_000_000_000;

	it('gives everyone in a room the same time of day and weather', () => {
		const one = createWorld(createRandom(1));
		const two = createWorld(createRandom(2));
		const sky = { room: 'AB12CD', nowMs: NOW };
		stepWorld(one, 16, createRandom(3), ZERO_UPGRADES, sky);
		stepWorld(two, 16, createRandom(4), ZERO_UPGRADES, sky);
		expect(one.clockMs).toBe(two.clockMs);
		expect(one.weather).toBe(two.weather);
		expect(one.weather).toBe(sharedWeather('AB12CD', NOW));
	});

	it('runs the clock with the wall clock', () => {
		const later = sharedClock('AB12CD', NOW + 1000);
		expect((later - sharedClock('AB12CD', NOW) + DAY_MS) % DAY_MS).toBe(1000);
	});

	it('changes the weather from slot to slot, and every kind comes up', () => {
		const seen = new Set<string>();
		for (let i = 0; i < 60; i++) seen.add(sharedWeather('ROOM1', NOW + i * SHARED_WEATHER_MS));
		expect(seen).toEqual(new Set(['clear', 'rain', 'fog']));
	});

	it('sends the jacket once per stretch, to one spot everyone sees', () => {
		const slotStart = Math.floor(NOW / JACKET_EVERY_MS) * JACKET_EVERY_MS;
		const visits = [];
		for (let t = slotStart; t < slotStart + JACKET_EVERY_MS; t += 1000) {
			const visit = sharedJacket('ROOM1', t);
			if (visit) visits.push(visit);
		}
		expect(visits.length).toBeGreaterThan(30);
		expect(new Set(visits.map((visit) => `${visit.x},${visit.y}`)).size).toBe(1);
		expect(regionAt(visits[0]!.x, visits[0]!.y)).not.toBeNull();
	});

	it('lets each player take the visit once', () => {
		const slotStart = Math.floor(NOW / JACKET_EVERY_MS) * JACKET_EVERY_MS;
		let t = slotStart;
		while (!sharedJacket('ROOM1', t)) t += 500;
		const visit = sharedJacket('ROOM1', t)!;
		const world = createWorld(random());
		world.player.x = visit.x;
		world.player.y = visit.y;
		const sky = { room: 'ROOM1', nowMs: t };
		expect(stepWorld(world, 16, random(), ZERO_UPGRADES, sky)).toContain('jacket-claimed');
		expect(world.buffMs).toBe(JACKET_BUFF_MS);
		expect(world.jacket).toBeNull();
		const again = stepWorld(world, 16, random(), ZERO_UPGRADES, { room: 'ROOM1', nowMs: t + 500 });
		expect(again).not.toContain('jacket-claimed');
		expect(world.jacket).toBeNull();
	});
});

describe('portals and techbros', () => {
	const spots = [
		...PORTALS.map((portal) => ({ what: `portal ${portal.region}`, ...portal })),
		...NPC_SPOTS.map((spot) => ({ what: `npc ${spot.npc.id}`, x: spot.x, y: spot.y })),
		...SITES.map((site) => ({ what: site.kind, x: site.x, y: site.y }))
	];

	it('puts one portal in every town, on dry land inside it', () => {
		expect(PORTALS).toHaveLength(REGION_AREAS.length);
		for (const portal of PORTALS) {
			expect(regionAt(portal.x, portal.y)).toBe(portal.region);
			expect(inLake(portal.x, portal.y)).toBe(false);
		}
	});

	it('stands every techbro on dry land in their own town', () => {
		for (const spot of NPC_SPOTS) {
			expect(regionAt(spot.x, spot.y)).toBe(spot.npc.region);
			expect(inLake(spot.x, spot.y)).toBe(false);
		}
	});

	it('keeps every place far enough apart that only one is in reach at a time', () => {
		for (const [i, a] of spots.entries()) {
			for (const b of spots.slice(i + 1)) {
				expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.what} / ${b.what}`).toBeGreaterThan(
					SITE_REACH * 2
				);
			}
		}
	});

	it('finds the portal and the techbro in reach', () => {
		const portal = PORTALS[2]!;
		expect(nearPortal(portal.x + 10, portal.y)).toBe(portal);
		expect(nearPortal(portal.x + 200, portal.y)).toBeNull();
		const spot = NPC_SPOTS[0]!;
		expect(nearNpc(spot.x, spot.y + 20)).toBe(spot);
	});

	it('steps out next to the destination portal, still in reach of it', () => {
		const world = createWorld(random());
		teleport(world, 'groom');
		const portal = portalOf('groom');
		expect(nearPortal(world.player.x, world.player.y)).toBe(portal);
		expect(regionAt(world.player.x, world.player.y)).toBe('groom');
		expect(inLake(world.player.x, world.player.y)).toBe(false);
	});
});

describe('the scattered nature', () => {
	it('grows the same props in a cell every time, for everyone', () => {
		for (const [cx, cy] of [
			[2, 3],
			[-4, 7],
			[0, 0]
		] as const) {
			expect(natureInCell(cx, cy)).toEqual(natureInCell(cx, cy));
			for (const prop of natureInCell(cx, cy)) {
				expect(prop.x).toBeGreaterThanOrEqual(cx * NATURE_CELL);
				expect(prop.x).toBeLessThan((cx + 1) * NATURE_CELL);
				expect(prop.y).toBeGreaterThanOrEqual(cy * NATURE_CELL);
				expect(prop.y).toBeLessThan((cy + 1) * NATURE_CELL);
			}
		}
	});

	it('never grows in a lake', () => {
		for (let cx = 0; cx < 18; cx++) {
			for (let cy = 0; cy < 12; cy++) {
				for (const prop of natureInCell(cx, cy)) expect(inLake(prop.x, prop.y)).toBe(false);
			}
		}
	});

	it('has many kinds across the map, trees included', () => {
		const kinds = new Set<string>();
		for (let cx = 0; cx < 30; cx++) {
			for (let cy = 0; cy < 20; cy++) {
				for (const prop of natureInCell(cx, cy)) kinds.add(prop.kind);
			}
		}
		expect(kinds.size).toBeGreaterThanOrEqual(6);
		expect(kinds.has('pine') || kinds.has('oak')).toBe(true);
	});
});
