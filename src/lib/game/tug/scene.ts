/*
 * Scenery layout for Frontline Tug. The battlefield backdrop is built from fixed, seeded
 * scatter (clouds, craters, grass, sandbags, wire posts, dust) and the rope curve. Purely
 * visual: nothing here reaches into the duel's state.
 */

export interface Cloud {
	x: number;
	y: number;
	scale: number;
	speed: number;
	opacity: number;
}

export interface Crater {
	x: number;
	y: number;
	rx: number;
	ry: number;
}

export interface Tuft {
	x: number;
	y: number;
	h: number;
	scale: number;
	lean: number;
	tone: number;
}

export interface Sandbag {
	x: number;
	y: number;
	tilt: number;
	tone: number;
}

export interface WirePost {
	x: number;
	height: number;
	lean: number;
}

export interface DustMote {
	x: number;
	y: number;
	dx: number;
	dy: number;
	size: number;
	delay: number;
}

/** Height of the rope in the field's percent grid, where the soldiers' hands meet it. */
export const ROPE_Y = 64;
/** How far the knot travels from the middle, in percent, when the line is fully won or lost. */
export const KNOT_SPAN = 45;

/** mulberry32: a tiny deterministic PRNG, so the scatter is the same on every reload. */
function seeded(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const rand = seeded(0x1f3a);
const between = (low: number, high: number) => low + rand() * (high - low);
const rounded = (low: number, high: number, digits = 1) => {
	const factor = 10 ** digits;
	return Math.round(between(low, high) * factor) / factor;
};

/** Slow, heavy overcast banks drifting in the upper sky */
export const CLOUDS: Cloud[] = Array.from({ length: 6 }, () => ({
	x: rounded(-4, 92),
	y: rounded(2, 26),
	scale: rounded(0.6, 1.5, 2),
	speed: Math.round(between(70, 150)),
	opacity: rounded(0.3, 0.65, 2)
}));

/** Shell holes pocking the mud, in the ground layer's 0..100 grid */
export const CRATERS: Crater[] = Array.from({ length: 7 }, () => ({
	x: rounded(6, 94),
	y: rounded(16, 86),
	rx: rounded(3.5, 9),
	ry: rounded(1.2, 3.2)
}));

/** Grass pushing back through the mud, in field percent */
export const TUFTS: Tuft[] = Array.from({ length: 32 }, () => ({
	x: rounded(1, 99),
	y: rounded(52, 97),
	h: rounded(6, 13),
	scale: rounded(0.6, 1.2, 2),
	lean: rounded(-24, 24),
	tone: Math.floor(between(0, 3))
}));

/** One sandbag wall; the other side mirrors it, in field percent from its own edge */
export const SANDBAGS: Sandbag[] = Array.from({ length: 12 }, (_, index) => {
	const row = index % 3;
	const column = Math.floor(index / 3);
	return {
		x: 1.6 + column * 4.6 + row * 1.5,
		y: 12 + row * 4.4,
		tilt: rounded(-7, 7),
		tone: row
	};
});

/** Barbed-wire posts across the foreground */
export const WIRE_POSTS: WirePost[] = Array.from({ length: 9 }, (_, index) => ({
	x: 3 + index * 11.75,
	height: Math.round(between(18, 30)),
	lean: rounded(-6, 6)
}));

/** Mud thrown up at the pullers' feet, mirrored onto the enemy side during a surge */
export const DUST: DustMote[] = Array.from({ length: 12 }, () => ({
	x: rounded(70, 93),
	y: rounded(84, 93),
	dx: rounded(-26, 26),
	dy: rounded(-28, 2),
	size: rounded(3, 7),
	delay: Math.round(between(0, 90))
}));

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** How hard the rope is pulled right now, 0..1: a fast yank and a one-sided line both strain it. */
export function tensionOf(line: number, velocity: number): number {
	return clamp01(Math.abs(velocity) * 3.5 + Math.abs(line) * 0.5);
}

/**
 * The rope in the field's 0..100 grid, edge to edge through the knot. Tension lifts the sag,
 * and the side of the knot being won is pulled straighter than the slack side.
 */
export function ropePath(knotX: number, tension: number): string {
	const sag = 5.2 - 4.2 * clamp01(tension);
	const left = sag * (0.3 + knotX / 100);
	const right = sag * (0.3 + (100 - knotX) / 100);
	const start = `M 0 ${ROPE_Y + 1.2}`;
	const toKnot = `Q ${knotX / 2} ${ROPE_Y + left} ${knotX} ${ROPE_Y}`;
	const toEnd = `Q ${knotX + (100 - knotX) / 2} ${ROPE_Y + right} 100 ${ROPE_Y + 1.2}`;
	return `${start} ${toKnot} ${toEnd}`;
}

/**
 * The rope's height at a given x, so knots and tags can be pinned onto the curve. The left
 * half is linear in x; the right half is solved by bisection.
 */
export function ropeYAt(x: number, knotX: number, tension: number): number {
	const sag = 5.2 - 4.2 * clamp01(tension);
	const left = sag * (0.3 + knotX / 100);
	const right = sag * (0.3 + (100 - knotX) / 100);
	const at = Math.min(100, Math.max(0, x));
	if (at <= knotX) {
		const t = knotX === 0 ? 1 : at / knotX;
		return (1 - t) ** 2 * (ROPE_Y + 1.2) + 2 * (1 - t) * t * (ROPE_Y + left) + t ** 2 * ROPE_Y;
	}
	const xAt = (t: number) =>
		(1 - t) ** 2 * knotX + 2 * (1 - t) * t * (knotX + (100 - knotX) / 2) + t ** 2 * 100;
	let low = 0;
	let high = 1;
	for (let step = 0; step < 12; step += 1) {
		const mid = (low + high) / 2;
		if (xAt(mid) < at) low = mid;
		else high = mid;
	}
	const t = (low + high) / 2;
	return (1 - t) ** 2 * ROPE_Y + 2 * (1 - t) * t * (ROPE_Y + right) + t ** 2 * (ROPE_Y + 1.2);
}
