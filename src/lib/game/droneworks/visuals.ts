/*
 * The visual language of the Drone Works plant: one accent colour per building, drone and
 * resource, and the small helpers that turn the simulation's numbers into art (which way a
 * conveyor runs, how far a repair or an assembly has come, how full a stock silo looks).
 * Nothing here changes the rules - state.ts stays the only source of truth and the playfield
 * only reads this for drawing.
 */
import { DRONES, SLOT_COLUMNS, type BuildingId, type DroneId, type ResourceId } from './config.js';

/** The light each building is drawn in on the floor */
export const BUILDING_ACCENT: Record<BuildingId, string> = {
	mine: '#c98a4b',
	smelter: '#e5484d',
	chipfab: '#7dd3fc',
	engine: '#9aa3aa',
	airframe: '#4fa8d8',
	assembly: '#f5c83a',
	flak: '#8fa46b'
};

/** The livery of the three contract drones */
export const DRONE_ACCENT: Record<DroneId, string> = {
	flamingo: '#e5484d',
	freyja: '#f5c83a',
	pelikan: '#4fa8d8'
};

/** What each stock tank glows with */
export const RESOURCE_COLOR: Record<ResourceId, string> = {
	ore: '#c98a4b',
	steel: '#aab4bf',
	chips: '#7dd3fc',
	engines: '#f5c83a',
	airframes: '#e5484d'
};

/** The row a slot sits in on the shop floor */
export function rowOf(slot: number): number {
	return Math.floor(slot / SLOT_COLUMNS);
}

/** The conveyor snakes through the hall: left to right on one row, right to left on the next */
export function beltReversed(slot: number): boolean {
	return rowOf(slot) % 2 === 1;
}

/** Share of a repair already done, 0 to 1 */
export function repairShare(leftMs: number, totalMs: number): number {
	if (totalMs <= 0) return 0;
	return Math.max(0, Math.min(1, 1 - leftMs / totalMs));
}

/** Share of the drone on the assembly line, 0 to 1 (0 while the line is idle) */
export function assemblyShare(drone: DroneId, workLeftMs: number): number {
	const total = DRONES[drone].buildMs;
	if (total <= 0 || workLeftMs <= 0) return 0;
	return Math.max(0, Math.min(1, 1 - workLeftMs / total));
}

/** How full a stock silo reads: rises quickly at first, then settles, never empty or full */
export function siloLevel(amount: number): number {
	return 0.1 + 0.84 * (1 - Math.exp(-Math.max(0, amount) / 7));
}
