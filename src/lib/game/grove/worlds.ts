/*
 * The grove's worlds: its regions grouped into worlds that open as the player levels up. The
 * level is the career level of the profile, so nothing extra is saved; this module is plain
 * data and pure functions, shared by the page that lists the gates and the world that grows
 * cards only in the open ones.
 */
import { MAX_CAREER_LEVEL } from '../career/config.js';
import { REGIONS, type RegionId } from './cards.js';

export type GroveWorldId = 'home' | 'coast' | 'belt' | 'frontier';

/** Message key of a world's name; the page maps it to its translated string */
export type GroveWorldNameKey =
	| 'grove_gate_world_home'
	| 'grove_gate_world_coast'
	| 'grove_gate_world_belt'
	| 'grove_gate_world_frontier';

export interface GroveWorld {
	id: GroveWorldId;
	/** Message key of the name the gate shows */
	nameKey: GroveWorldNameKey;
	/** Career player level from which the world is open */
	requiredLevel: number;
	/** The region or regions the world is made of */
	regions: readonly RegionId[];
}

/** The worlds in the order they open; every region belongs to exactly one */
export const GROVE_WORLDS: readonly GroveWorld[] = [
	{ id: 'home', nameKey: 'grove_gate_world_home', requiredLevel: 1, regions: ['valley'] },
	{
		id: 'coast',
		nameKey: 'grove_gate_world_coast',
		requiredLevel: 6,
		regions: ['strait', 'market']
	},
	{
		id: 'belt',
		nameKey: 'grove_gate_world_belt',
		requiredLevel: 12,
		regions: ['dresden', 'orinoco']
	},
	{ id: 'frontier', nameKey: 'grove_gate_world_frontier', requiredLevel: 18, regions: ['groom'] }
];

/** The level at which every world is open: the default when a caller does not gate */
export const ALL_WORLDS_OPEN = Math.max(...GROVE_WORLDS.map((world) => world.requiredLevel));

export function worldById(id: GroveWorldId): GroveWorld {
	return GROVE_WORLDS.find((world) => world.id === id)!;
}

/** The world a region belongs to; every region is in exactly one */
export function worldOfRegion(region: RegionId): GroveWorld {
	return GROVE_WORLDS.find((world) => world.regions.includes(region))!;
}

/** A level read from anywhere, kept inside the career range; anything broken counts as 1 */
export function clampPlayerLevel(value: unknown): number {
	if (typeof value !== 'number' || !Number.isFinite(value)) return 1;
	return Math.max(1, Math.min(MAX_CAREER_LEVEL, Math.floor(value)));
}

export function isWorldOpen(world: GroveWorld, playerLevel: number): boolean {
	return playerLevel >= world.requiredLevel;
}

export function isRegionOpen(region: RegionId, playerLevel: number): boolean {
	return isWorldOpen(worldOfRegion(region), playerLevel);
}

/** The regions a player can walk and find cards in at this level */
export function openRegions(playerLevel: number): RegionId[] {
	return GROVE_WORLDS.filter((world) => isWorldOpen(world, playerLevel)).flatMap((world) => [
		...world.regions
	]);
}

/** The regions still locked at this level */
export function lockedRegions(playerLevel: number): RegionId[] {
	return REGIONS.map((region) => region.id).filter((id) => !isRegionOpen(id, playerLevel));
}

/** How far the player has come towards a world's level: the "12 / 16" of the gate */
export function worldProgress(world: GroveWorld, playerLevel: number): number {
	return Math.min(clampPlayerLevel(playerLevel), world.requiredLevel);
}
