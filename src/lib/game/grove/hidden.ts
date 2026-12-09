/*
 * The lost things hidden in the grove: each sits at one fixed spot on the map, drawn only as a
 * glimmer when the player is close, so a techbro's riddle is solved by walking to the right place.
 * What each one is called and the riddle that points at it live in the messages.
 */
import type { RegionId } from './cards.js';

export type HiddenId = 'drawing' | 'card' | 'letter' | 'poem';

export interface HiddenThing {
	id: HiddenId;
	x: number;
	y: number;
	/** The town it lies in or beside, for the round trip */
	region: RegionId;
	/** The sparkle colour when it is close */
	tint: string;
}

export const HIDDEN_THINGS: readonly HiddenThing[] = [
	// On the valley lake's south shore
	{ id: 'drawing', x: 1520, y: 1740, region: 'valley', tint: '#f0a0c0' },
	// Inside the dark cave north of the strait
	{ id: 'card', x: 2360, y: 580, region: 'strait', tint: '#7dd3fc' },
	// Under the trees of the market woods
	{ id: 'letter', x: 2700, y: 1170, region: 'market', tint: '#e8d9a8' },
	// Where the desert starts at Groom Lake
	{ id: 'poem', x: 3510, y: 700, region: 'groom', tint: '#d8b060' }
];

/** How close the player has to be to pick a lost thing up */
export const HIDDEN_REACH = 100;
/** How far away it starts to glimmer */
export const HIDDEN_GLIMMER = 280;

export function hiddenById(id: HiddenId): HiddenThing | undefined {
	return HIDDEN_THINGS.find((thing) => thing.id === id);
}

/** Whether a stored value is one of the lost things */
export function isHiddenId(value: unknown): value is HiddenId {
	return typeof value === 'string' && HIDDEN_THINGS.some((thing) => thing.id === value);
}

/** The lost thing close enough to pick up, skipping the ones already found */
export function hiddenNear(x: number, y: number, found: readonly HiddenId[]): HiddenThing | null {
	let best: HiddenThing | null = null;
	let bestDistance = HIDDEN_REACH;
	for (const thing of HIDDEN_THINGS) {
		if (found.includes(thing.id)) continue;
		const distance = Math.hypot(thing.x - x, thing.y - y);
		if (distance <= bestDistance) {
			best = thing;
			bestDistance = distance;
		}
	}
	return best;
}
