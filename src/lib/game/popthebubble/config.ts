/*
 * Pop the Bubble: an Agar.io-style arena where the player is an AI bubble growing on the RAM
 * and GPU chips of a circuit-board world, swallowing smaller models and trying not to be
 * swallowed. This module holds the tuning; the rules live in step.ts and the drawing in render.ts.
 */

/** Side length of the square world, in world units */
export const WORLD_SIZE = 4000;
/** The border bubbles cannot cross */
export const WALL = 40;

/** A fresh bubble */
export const START_RADIUS = 18;
/** Nothing shrinks below this, not even a boost */
export const MIN_RADIUS = 12;
/** The biggest a bubble can get; the view keeps widening as it grows */
export const MAX_RADIUS = 1000;

/** Speed at MIN_RADIUS; bigger bubbles are slower */
export const BASE_SPEED = 250;

/** Area a RAM chip adds */
export const RAM_AREA = 7;
/** Area a GPU card adds */
export const GPU_AREA = 20;
export const RAM_RADIUS = 5;
export const GPU_RADIUS = 8;
/** How many of each lie on the board */
export const RAM_COUNT = 260;
export const GPU_COUNT = 90;
/** Score per chip */
export const RAM_SCORE = 1;
export const GPU_SCORE = 3;

/** A bubble eats another only when it is this much bigger (times the other's radius) */
export const EAT_RATIO = 1.15;
/** ...and the smaller one's center is inside it by this share of the smaller radius */
export const EAT_OVERLAP = 0.5;
/** Share of the eaten bubble's area that carries over */
export const EAT_GAIN = 0.85;
/** A swallow this soon after the last one keeps the score multiplier going */
export const COMBO_MS = 3000;

export const AI_MAX = 12;
export const AI_SPAWN_MS = 1700;
/** The spawn gap shrinks as the player grows, down to this */
export const AI_SPAWN_MIN = 700;
export const AI_SPAWN_PER_RADIUS = 6;
/** A new AI bubble starts between these shares of the player's radius, never big enough to
eat a full-health player on the spot */
export const AI_SIZE = [0.45, 1.1] as const;
export const AI_SPEED = 0.9;
/** The personalities the rival models are drawn from */
export const RIVAL_PERSONALITIES = ['greedy', 'cautious', 'reckless', 'sleepy'] as const;
export type RivalPersonality = (typeof RIVAL_PERSONALITIES)[number];

export interface RivalBehavior {
	/** Multiplier on its speed */
	speed: number;
	/** Multiplier on how far it notices something bigger than itself */
	threat: number;
	/** Milliseconds between two looks at the field: the slow ones react late */
	reaction: number;
}

export const RIVAL_BEHAVIOR: Record<RivalPersonality, RivalBehavior> = {
	// Goes for chips and small prey, barely looks over its shoulder
	greedy: { speed: 1, threat: 0.8, reaction: 380 },
	// Gives ground early and keeps looking around
	cautious: { speed: 0.95, threat: 1.4, reaction: 280 },
	// Charges in and takes chances
	reckless: { speed: 1.12, threat: 0.6, reaction: 220 },
	// Slow to move and slow to notice
	sleepy: { speed: 0.75, threat: 1, reaction: 750 }
};
/** An AI flees a bigger bubble inside this distance */
export const AI_THREAT_RANGE = 360;

/** Chips this close to the bubble's edge drift into it */
export const MAGNET_REACH = 30;
export const MAGNET_SPEED = 170;

// -- Splitting and feeding ---------------------------------------------------------------------

/** The bubble must be this big to split */
export const SPLIT_MIN_RADIUS = 22;
/** The two halves can merge again after this long */
export const MERGE_MS = 9000;
/** Share of a cell's area thrown by one feed */
export const FEED_SHARE = 0.18;
/** The bubble must be this big to feed */
export const FEED_MIN_RADIUS = 16;
/** Share of the thrown area that lands as a chip the world can eat */
export const FEED_KEEP = 0.8;
/** Initial speed of a thrown chip */
export const EJECT_SPEED = 330;
/** Per-second share of a thrown chip's speed that survives; below 8 px/s it rests */
export const EJECT_DRAG = 0.04;

/** How often a rival spawns at a given player size */
export function aiSpawnInterval(radius: number): number {
	return Math.max(AI_SPAWN_MIN, AI_SPAWN_MS - radius * AI_SPAWN_PER_RADIUS);
}
