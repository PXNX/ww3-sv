/*
 * Purely decorative props for the offices of the Bureaucracy Maze: which office gets a desk, a
 * filing cabinet, a rubber plant or a flickering ceiling lamp. Everything comes from a small hash
 * of the maze seed and the room number, so a maze always looks the same and nothing here can touch
 * the rules, the layout or what the player has seen.
 */

export const PROP_KINDS = ['desk', 'cabinet', 'plant', 'cooler', 'copier', 'chair'] as const;
export type PropKind = (typeof PROP_KINDS)[number];

export const EXTRA_KINDS = ['plant', 'papers', 'mug'] as const;
export type ExtraKind = (typeof EXTRA_KINDS)[number];

export type Corner = 'bottom-left' | 'bottom-right' | 'top-right';

export interface RoomDecor {
	/** The main piece of furniture */
	prop: PropKind;
	/** Corner the main piece stands in */
	corner: Corner;
	/** A second, smaller piece in another corner, or null */
	extra: ExtraKind | null;
	extraCorner: Corner;
	/** A ceiling lamp over the office */
	lamp: boolean;
	/** 0 to 1: staggers the flicker, so the ceiling does not blink in sync */
	lampPhase: number;
	/** -3 to 3 degrees: nothing in an old office is straight */
	tilt: number;
	/** A small plaque by the door */
	plate: boolean;
	/** A wall clock, when the top-right corner is free */
	clock: boolean;
}

const CORNERS: readonly Corner[] = ['bottom-left', 'bottom-right', 'top-right'];

/** One stable value in [0, 1) per seed, room and salt */
function hash(seed: number, room: number, salt: number): number {
	let h = (seed >>> 0) ^ Math.imul(room + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b);
	h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
	h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
	h ^= h >>> 16;
	return (h >>> 0) / 4294967296;
}

/** Weighted so desks and cabinets are the everyday furniture, plants and copiers the spice */
const PROP_WEIGHTS: readonly (readonly [PropKind, number])[] = [
	['desk', 0.3],
	['cabinet', 0.24],
	['plant', 0.17],
	['cooler', 0.1],
	['copier', 0.1],
	['chair', 0.09]
];

function pickProp(roll: number): PropKind {
	let sum = 0;
	for (const [kind, weight] of PROP_WEIGHTS) {
		sum += weight;
		if (roll < sum) return kind;
	}
	return 'desk';
}

function pickCorner(roll: number): Corner {
	return CORNERS[Math.floor(roll * CORNERS.length) % CORNERS.length];
}

/** The furniture of one office; always the same for a maze and a room */
export function roomDecor(seed: number, room: number): RoomDecor {
	const corner = pickCorner(hash(seed, room, 1));
	const extraRoll = hash(seed, room, 2);
	const nextCorner = CORNERS[(CORNERS.indexOf(corner) + 1) % CORNERS.length];
	return {
		prop: pickProp(hash(seed, room, 0)),
		corner,
		extra: extraRoll < 0.3 ? 'plant' : extraRoll < 0.55 ? 'papers' : extraRoll < 0.7 ? 'mug' : null,
		extraCorner:
			hash(seed, room, 3) < 0.5 ? nextCorner : CORNERS[(CORNERS.indexOf(corner) + 2) % 3],
		lamp: hash(seed, room, 4) < 0.42,
		lampPhase: hash(seed, room, 5),
		tilt: (hash(seed, room, 6) - 0.5) * 6,
		plate: hash(seed, room, 7) < 0.6,
		clock: hash(seed, room, 8) < 0.28
	};
}
