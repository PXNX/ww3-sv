import { describe, expect, it } from 'vitest';
import { createRandom } from '../random.js';
import { ZERO_UPGRADES } from './state.js';
import {
	CAVE_EXIT_REACH,
	CAVE_MOUTHS,
	CAVE_MOUTH_REACH,
	PLAYER_RADIUS,
	UNDERGROUND_CAP,
	UNDERGROUND_START,
	caveMouthAt,
	caveMouthOf,
	createWorld,
	enterCave,
	movePlayer,
	nearSpawn,
	stalagmiteBlock,
	stepWorld,
	undergroundOf,
	type Underground
} from './world.js';

const random = () => createRandom(5);

/** Whether a point is inside one of the cave's walkable rooms */
function inCavern(cave: Underground, x: number, y: number): boolean {
	return cave.rooms.some((room) => Math.hypot(x - room.x, y - room.y) <= room.r);
}

describe('the caves', () => {
	it('has a mouth for every cave, reachable from the surface', () => {
		expect(CAVE_MOUTHS.length).toBeGreaterThan(0);
		for (const mouth of CAVE_MOUTHS) {
			expect(caveMouthAt(mouth.x, mouth.y)).toBe(mouth);
			expect(caveMouthAt(mouth.x + CAVE_MOUTH_REACH + 20, mouth.y)).toBeNull();
			expect(caveMouthOf(mouth.index)).toBe(mouth);
		}
	});

	it('enters the underground by walking onto a cave mouth', () => {
		const world = createWorld(random());
		const mouth = CAVE_MOUTHS[0]!;
		world.player.x = mouth.x;
		world.player.y = mouth.y;
		const events = stepWorld(world, 16, random(), ZERO_UPGRADES);
		expect(events).toContain('cave-entered');
		expect(world.layer).toBe('underground');
		expect(world.underground?.cave).toBe(mouth.index);
		// Arrived inside, a little away from the exit
		expect(inCavern(world.underground!, world.player.x, world.player.y)).toBe(true);
		expect(
			Math.hypot(
				world.player.x - world.underground!.exit.x,
				world.player.y - world.underground!.exit.y
			)
		).toBeGreaterThan(CAVE_EXIT_REACH);
		// A few cards are already growing down here
		expect(world.spawns.filter((spawn) => spawn.underground).length).toBe(UNDERGROUND_START);
	});

	it('steps back out at the exit marker, onto the surface by the mouth', () => {
		const world = createWorld(random());
		const mouth = CAVE_MOUTHS[1]!;
		enterCave(world, mouth.index, random());
		const cave = world.underground!;
		world.player.x = cave.exit.x;
		world.player.y = cave.exit.y;
		const events = stepWorld(world, 16, random(), ZERO_UPGRADES);
		expect(events).toContain('cave-left');
		expect(world.layer).toBe('surface');
		expect(world.underground).toBeNull();
		expect(world.spawns.some((spawn) => spawn.underground)).toBe(false);
		// Stood just outside the mouth: the next step does not drop straight back in
		expect(caveMouthAt(world.player.x, world.player.y)).toBeNull();
		expect(stepWorld(world, 16, random(), ZERO_UPGRADES)).not.toContain('cave-entered');
		expect(world.layer).toBe('surface');
	});

	it('grows a richer field of cards underground, capped on its own', () => {
		const world = createWorld(random());
		enterCave(world, 0, random());
		const cave = world.underground!;
		const r = createRandom(11);
		for (let i = 0; i < 3000; i++) stepWorld(world, 50, r, ZERO_UPGRADES);
		const inside = world.spawns.filter((spawn) => spawn.underground);
		expect(inside.length).toBe(UNDERGROUND_CAP);
		for (const spawn of inside) {
			expect(inCavern(cave, spawn.x, spawn.y)).toBe(true);
			expect(Math.hypot(spawn.x - cave.pool.x, spawn.y - cave.pool.y)).toBeGreaterThan(
				cave.pool.radius
			);
			expect(spawn.region).toBe(cave.region);
		}
	});

	it('only harvests the cards of the layer it stands in', () => {
		const world = createWorld(random());
		const surface = world.spawns[0]!;
		enterCave(world, 0, random());
		world.player.x = surface.x;
		world.player.y = surface.y;
		expect(nearSpawn(world)?.id).not.toBe(surface.id);
	});

	it('carves every cave the same way from its seed', () => {
		const one = undergroundOf(0);
		expect(undergroundOf(0)).toEqual(one);
		expect(undergroundOf(1).props).not.toEqual(one.props);
		const kinds = new Set(one.props.map((prop) => prop.kind));
		expect(kinds.has('stalagmite')).toBe(true);
		expect(kinds.has('stalactite')).toBe(true);
		expect(kinds.has('mushroom')).toBe(true);
		for (const prop of one.props) expect(inCavern(one, prop.x, prop.y)).toBe(true);
	});

	it('never walks through a wall, the pool or a stalagmite', () => {
		const world = createWorld(random());
		enterCave(world, 0, random());
		const cave = world.underground!;
		const r = createRandom(17);
		for (let i = 0; i < 1500; i++) {
			movePlayer(world, r() * 2 - 1, r() * 2 - 1, 50);
			expect(inCavern(cave, world.player.x, world.player.y)).toBe(true);
			expect(
				Math.hypot(world.player.x - cave.pool.x, world.player.y - cave.pool.y)
			).toBeGreaterThanOrEqual(cave.pool.radius + PLAYER_RADIUS * 0.5 - 0.01);
			for (const prop of cave.props) {
				if (prop.kind !== 'stalagmite') continue;
				expect(Math.hypot(world.player.x - prop.x, world.player.y - prop.y)).toBeGreaterThanOrEqual(
					stalagmiteBlock(prop) - 0.01
				);
			}
		}
	});
});
