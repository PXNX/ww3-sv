import { describe, expect, it } from 'vitest';
import { MAX_CAREER_LEVEL } from '../career/config.js';
import { createRandom } from '../random.js';
import { REGIONS, type RegionId } from './cards.js';
import { ZERO_UPGRADES } from './state.js';
import { areaOf, createWorld, movePlayer, regionAt, stepWorld } from './world.js';
import {
	ALL_WORLDS_OPEN,
	GROVE_WORLDS,
	clampPlayerLevel,
	isRegionOpen,
	isWorldOpen,
	lockedRegions,
	openRegions,
	worldById,
	worldOfRegion,
	worldProgress
} from './worlds.js';

describe('the world list', () => {
	it('puts every region in exactly one world', () => {
		for (const region of REGIONS) {
			const worlds = GROVE_WORLDS.filter((world) => world.regions.includes(region.id));
			expect(worlds, region.id).toHaveLength(1);
			expect(worldOfRegion(region.id)).toBe(worlds[0]);
		}
		const covered = new Set(GROVE_WORLDS.flatMap((world) => world.regions));
		expect(covered.size).toBe(REGIONS.length);
	});

	it('opens the worlds in order, from the first level', () => {
		expect(GROVE_WORLDS[0]!.requiredLevel).toBe(1);
		for (let i = 1; i < GROVE_WORLDS.length; i++) {
			expect(GROVE_WORLDS[i]!.requiredLevel).toBeGreaterThan(GROVE_WORLDS[i - 1]!.requiredLevel);
		}
		expect(new Set(GROVE_WORLDS.map((world) => world.id)).size).toBe(GROVE_WORLDS.length);
		expect(new Set(GROVE_WORLDS.map((world) => world.nameKey)).size).toBe(GROVE_WORLDS.length);
		expect(ALL_WORLDS_OPEN).toBe(GROVE_WORLDS[GROVE_WORLDS.length - 1]!.requiredLevel);
	});

	it('opens a world at exactly its level and not a level earlier', () => {
		for (const world of GROVE_WORLDS) {
			expect(isWorldOpen(world, world.requiredLevel)).toBe(true);
			if (world.requiredLevel > 1) expect(isWorldOpen(world, world.requiredLevel - 1)).toBe(false);
		}
	});

	it('lists the open and locked regions of a level', () => {
		expect(openRegions(1)).toEqual([...worldById('home').regions]);
		expect(lockedRegions(1)).not.toContain('valley');
		expect(lockedRegions(1)).toContain('groom');
		expect(openRegions(ALL_WORLDS_OPEN)).toHaveLength(REGIONS.length);
		expect(lockedRegions(ALL_WORLDS_OPEN)).toEqual([]);
		expect(isRegionOpen('strait', 5)).toBe(false);
		expect(isRegionOpen('strait', 6)).toBe(true);
	});

	it('counts progress towards a world, never past its requirement', () => {
		const coast = worldById('coast');
		expect(worldProgress(coast, 1)).toBe(1);
		expect(worldProgress(coast, 4)).toBe(4);
		expect(worldProgress(coast, 6)).toBe(6);
		expect(worldProgress(coast, 30)).toBe(6);
	});

	it('reads a level safely from anything', () => {
		expect(clampPlayerLevel(12)).toBe(12);
		expect(clampPlayerLevel(12.9)).toBe(12);
		expect(clampPlayerLevel(0)).toBe(1);
		expect(clampPlayerLevel(-4)).toBe(1);
		expect(clampPlayerLevel(Number.NaN)).toBe(1);
		expect(clampPlayerLevel(Number.POSITIVE_INFINITY)).toBe(1);
		expect(clampPlayerLevel('12')).toBe(1);
		expect(clampPlayerLevel(null)).toBe(1);
		expect(clampPlayerLevel(999)).toBe(MAX_CAREER_LEVEL);
	});
});

describe('the gated world', () => {
	it('only grows cards in open worlds', () => {
		const world = createWorld(createRandom(7), 1);
		for (const spawn of world.spawns) expect(isRegionOpen(spawn.region, 1)).toBe(true);
		const random = createRandom(9);
		for (let i = 0; i < 2000; i++) stepWorld(world, 50, random, ZERO_UPGRADES, null, {}, 1);
		expect(world.spawns.length).toBeGreaterThan(0);
		for (const spawn of world.spawns) expect(isRegionOpen(spawn.region, 1)).toBe(true);
		// With every world open the starting field covers the whole map again
		const whole = createWorld(createRandom(7), ALL_WORLDS_OPEN);
		expect(new Set(whole.spawns.map((spawn) => spawn.region)).size).toBe(REGIONS.length);
	});

	it('refuses to walk into a locked world and names it', () => {
		const world = createWorld(createRandom(5), 1);
		const strait = areaOf('strait');
		world.player.x = strait.x - strait.radius - 40;
		world.player.y = strait.y;
		expect(regionAt(world.player.x, world.player.y)).toBeNull();
		let blocked: RegionId | null = null;
		for (let i = 0; i < 300 && !blocked; i++) blocked = movePlayer(world, 1, 0, 50, 1);
		expect(blocked).toBe('strait');
		expect(regionAt(world.player.x, world.player.y)).not.toBe('strait');
	});

	it('lets the same walk in once the world is open', () => {
		const world = createWorld(createRandom(5), ALL_WORLDS_OPEN);
		const strait = areaOf('strait');
		world.player.x = strait.x - strait.radius - 40;
		world.player.y = strait.y;
		for (let i = 0; i < 60; i++) movePlayer(world, 1, 0, 50, ALL_WORLDS_OPEN);
		expect(regionAt(world.player.x, world.player.y)).toBe('strait');
	});
});
