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

// -- Dash --------------------------------------------------------------------------------------

/** A dash multiplies the speed for a moment and burns a little of the bubble */
export const DASH_SPEED = 2.7;
export const DASH_MS = 320;
export const DASH_COOLDOWN_MS = 2600;
/** Share of the area one dash burns */
export const DASH_COST = 0.04;

// -- Power-ups ---------------------------------------------------------------------------------

export const POWER_KINDS = ['magnet', 'shield', 'turbo'] as const;
export type PowerKind = (typeof POWER_KINDS)[number];

export const POWER_RADIUS = 17;
/** How many wait on the board at most, and how often a new one lands */
export const POWER_MAX = 9;
export const POWER_START = 6;
export const POWER_SPAWN_MS = 5000;
export const POWER_MS: Record<PowerKind, number> = { magnet: 11_000, shield: 7000, turbo: 8000 };
/** What the magnet adds to the reach, and how much harder it pulls */
export const MAGNET_POWER_REACH = 170;
export const MAGNET_POWER_PULL = 2.6;
export const TURBO_SPEED = 1.4;
/** A fresh bubble in a running world cannot be swallowed for this long */
export const SPAWN_SHIELD_MS = 2500;

// -- Firewalls ---------------------------------------------------------------------------------

/** Spiky nodes that burst whatever is bigger than they are; small bubbles hide in them */
export const FIREWALL_COUNT = 11;
export const FIREWALL_RADIUS = 46;
/** Share of the area a burst scatters, and into how many chips */
export const FIREWALL_COST = 0.3;
export const FIREWALL_CHIPS = 9;
/** A rival looks this far past its own rim for firewalls to steer around */
export const FIREWALL_SIGHT = 150;

// -- The golden model --------------------------------------------------------------------------

/** Every so often a small golden bubble shows up, runs from everyone and pays a jackpot */
export const GOLDEN_EVERY_MS = 32_000;
export const GOLDEN_FIRST_MS = 14_000;
export const GOLDEN_LIFE_MS = 24_000;
export const GOLDEN_SCORE = 100;
/** Its size as a share of the players', and the limits of that */
export const GOLDEN_SIZE = 0.5;
export const GOLDEN_MAX_RADIUS = 70;
/** It runs from players inside this distance */
export const GOLDEN_FEAR = 420;
/** It appears this close to a player, so there is a chase */
export const GOLDEN_DISTANCE = 520;

// -- Landmarks ---------------------------------------------------------------------------------

/** Share of the chips that land on a landmark, which makes them worth the trip */
export const LANDMARK_SHARE = 0.45;

export interface Landmark {
	x: number;
	y: number;
	w: number;
	h: number;
	label: string;
}

const LABELS = ['CPU', 'BIOS', 'NPU 0', 'VRAM', 'CACHE', 'BUS', 'NPU 1', 'I/O'] as const;

/** Big printed chips in a loose grid, the same on every device */
export const LANDMARKS: readonly Landmark[] = Array.from({ length: 16 }, (_, index) => {
	const column = index % 4;
	const line = Math.floor(index / 4);
	const cell = WORLD_SIZE / 4;
	const jitter = (seed: number) => (Math.sin(seed * 12.9898) * 43758.5453) % 1;
	return {
		x: (column + 0.5) * cell + jitter(index + 1) * 210,
		y: (line + 0.5) * cell + jitter(index + 40) * 210,
		w: 210 + Math.abs(jitter(index + 80)) * 190,
		h: 170 + Math.abs(jitter(index + 120)) * 150,
		label: LABELS[index % LABELS.length]
	};
});
