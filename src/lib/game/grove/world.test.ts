import { describe, expect, it } from 'vitest';
import { createRandom } from '../random.js';
import { ZERO_UPGRADES } from './state.js';
import {
	DAY_MS,
	JACKET_BUFF_MS,
	TERRAIN,
	MIDNIGHT_SHARE,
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
