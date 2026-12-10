/*
 * Scenery layout for Dragon Container Stack: the dusk skyline of the port across the water,
 * its lit windows and their reflections, the container ship berthed below the quay, gulls
 * overhead and the lattice of the gantry crane. Fixed, seeded scatter only - purely visual,
 * nothing here reaches into the crane's state.
 */
import { createRandom } from '../random';

/** Where the far bank meets the harbour water */
export const HORIZON = 58;
/** Top of the quay the stack stands on */
export const WATER_BOTTOM = 112;
/** Deck line and waterline of the container ship berthed below the quay */
export const SHIP_DECK = 96;
export const SHIP_WATERLINE = 104;

/** The dusk palette, fixed so the port reads the same in both themes */
export const SKY = {
	top: '#232a52',
	mid: '#5b4470',
	low: '#c26a63',
	horizon: '#f3a55f',
	sun: '#ffd98a'
} as const;

export const WINDOW_TONES = ['#ffd27a', '#ffe6a8', '#8fd8e8', '#f5a45c'] as const;
export const SHIP_COLORS = [
	'#d9564a',
	'#e8b33c',
	'#3f7fae',
	'#4f9a63',
	'#c9c08d',
	'#c9752f',
	'#8a5a9e'
] as const;
export const GLINT_TONES = ['#ffd27a', '#f5a45c', '#8fd8e8', '#ffffff'] as const;

export interface Star {
	x: number;
	y: number;
	r: number;
	o: number;
}

export interface Cloud {
	x: number;
	y: number;
	w: number;
	o: number;
}

export interface Tower {
	x: number;
	w: number;
	top: number;
}

export interface Window {
	x: number;
	y: number;
	w: number;
	h: number;
	tone: number;
}

export interface Gull {
	x: number;
	y: number;
	s: number;
	speed: number;
	delay: number;
	/** The gull's little wing path */
	d: string;
}

export interface ShipBox {
	x: number;
	y: number;
	w: number;
	h: number;
	tone: number;
}

export interface Glint {
	x: number;
	y: number;
	w: number;
	h: number;
	delay: number;
	tone: number;
}

export interface HarbourLight {
	x: number;
	r: number;
	tone: number;
}

const rounded = (value: number, digits = 1) => {
	const factor = 10 ** digits;
	return Math.round(value * factor) / factor;
};

/* ---------------------------------------------------------------- the sky */

const starRand = createRandom(0x57a2);
/** A thin scatter of stars, brightest at the top where the sky is deepest */
export const STARS: Star[] = Array.from({ length: 22 }, () => ({
	x: rounded(starRand() * 100),
	y: rounded(2 + starRand() * 30),
	r: rounded(0.12 + starRand() * 0.26, 2),
	o: rounded(0.25 + starRand() * 0.5, 2)
}));

const cloudRand = createRandom(0xc10d);
/** Long, low banks drifting in the afterglow */
export const CLOUDS: Cloud[] = Array.from({ length: 5 }, () => ({
	x: rounded(cloudRand() * 82 - 6),
	y: rounded(16 + cloudRand() * 28),
	w: rounded(12 + cloudRand() * 20),
	o: rounded(0.1 + cloudRand() * 0.16, 2)
}));

const gullRand = createRandom(0x6041);
/** Seagulls hanging over the harbour, each on its own slow glide */
export const GULLS: Gull[] = Array.from({ length: 5 }, () => {
	const x = rounded(6 + gullRand() * 84);
	const y = rounded(12 + gullRand() * 26);
	const s = rounded(0.6 + gullRand() * 0.7, 2);
	return {
		x,
		y,
		s,
		speed: Math.round(16 + gullRand() * 14),
		delay: -Math.round(gullRand() * 20),
		d: `M${rounded(x - 2 * s, 2)} ${y} Q${rounded(x - s, 2)} ${rounded(y - 1.2 * s, 2)} ${x} ${y} Q${rounded(x + s, 2)} ${rounded(y - 1.2 * s, 2)} ${rounded(x + 2 * s, 2)} ${y}`
	};
});

/* ---------------------------------------------------------------- the far bank */

/** Ordinary blocks filling the skyline between the landmarks */
export const TOWERS: Tower[] = [
	{ x: -2, w: 6, top: 48 },
	{ x: 5, w: 5, top: 44 },
	{ x: 10.5, w: 4.5, top: 50 },
	{ x: 25, w: 3.5, top: 47 },
	{ x: 37, w: 5, top: 45 },
	{ x: 42.5, w: 3, top: 50 },
	{ x: 55, w: 5, top: 42 },
	{ x: 61, w: 4, top: 48 },
	{ x: 66, w: 4, top: 44 },
	{ x: 81, w: 5, top: 46 },
	{ x: 87, w: 5, top: 41 },
	{ x: 92, w: 5, top: 49 },
	{ x: 97, w: 5, top: 45 }
];

function windowsFor(tower: Tower, seed: number): Window[] {
	const rand = createRandom(seed);
	const windows: Window[] = [];
	for (let y = tower.top + 2; y < HORIZON - 1.4; y += 1.9) {
		for (let x = tower.x + 0.9; x < tower.x + tower.w - 0.9; x += 1.3) {
			if (rand() < 0.58) continue;
			windows.push({
				x: rounded(x, 2),
				y: rounded(y, 2),
				w: 0.42,
				h: 0.66,
				tone: Math.floor(rand() * WINDOW_TONES.length)
			});
		}
	}
	return windows;
}

/** Lit offices in the towers, a different scatter per building */
export const WINDOWS: Window[] = TOWERS.flatMap((tower, index) =>
	windowsFor(tower, 0x9e37 + index * 7919)
);

const lightRand = createRandom(0x3f08);
/** Lamps strung along the far bank */
export const BANK_LIGHTS: HarbourLight[] = Array.from({ length: 14 }, () => ({
	x: rounded(lightRand() * 100),
	r: rounded(0.18 + lightRand() * 0.22, 2),
	tone: Math.floor(lightRand() * WINDOW_TONES.length)
}));

/** Lamps along the quay edge, in front of the stack */
export const QUAY_LIGHTS: HarbourLight[] = [3, 17, 33, 50, 68, 83, 97].map((x, index) => ({
	x,
	r: 0.3,
	tone: index % 3 === 0 ? 1 : 0
}));

/** Mooring bollards along the quay */
export const BOLLARDS = [21, 36, 64, 79] as const;

/** Little gantry cranes on the far bank, silhouetted against the afterglow */
export const FAR_CRANES = [43, 52, 63].map((x) => ({
	x,
	d: `M${x - 4} ${HORIZON} L${x - 4} ${HORIZON - 5} M${x + 4} ${HORIZON} L${x + 4} ${HORIZON - 5} M${x - 5} ${HORIZON - 5} L${x + 5} ${HORIZON - 5} M${x - 3} ${HORIZON - 5} L${x} ${HORIZON - 8} L${x + 3} ${HORIZON - 5}`
}));

/* ---------------------------------------------------------------- the water */

const glintRand = createRandom(0x1a7e);
/** Vertical shimmers: the bank lights far out, the ship's lights near the quay */
export const WATER_GLINTS: Glint[] = Array.from({ length: 16 }, () => {
	const far = glintRand() < 0.62;
	return {
		x: rounded(glintRand() * 100),
		y: rounded(far ? HORIZON + 1 + glintRand() * 18 : SHIP_WATERLINE + 1 + glintRand() * 5),
		w: rounded(0.3 + glintRand() * 0.5, 2),
		h: rounded(1.2 + glintRand() * (far ? 4 : 2), 2),
		delay: rounded(glintRand() * 6, 2),
		tone: Math.floor(glintRand() * GLINT_TONES.length)
	};
});

/* ---------------------------------------------------------------- the ship */

const shipRand = createRandom(0x51b);
/** The container stacks on the ship's deck, two tiers */
export const SHIP_BOXES: ShipBox[] = [];
for (let tier = 0; tier < 2; tier++) {
	const y = SHIP_DECK - 3.1 * (tier + 1);
	for (let x = 1.5 + tier * 2.6; x < 70 - tier * 5; x += 5.2) {
		if (shipRand() < 0.16) continue;
		SHIP_BOXES.push({
			x: rounded(x),
			y: rounded(y),
			w: 4.6,
			h: 3,
			tone: Math.floor(shipRand() * SHIP_COLORS.length)
		});
	}
}

/* ---------------------------------------------------------------- the crane */

/** The zig-zag web of the boom, as one path */
export const BOOM_LATTICE = Array.from({ length: 24 }, (_, bay) => {
	const x = 1 + bay * 4;
	return `M${x} 3.4 L${x + 2} 8.6 L${x + 4} 3.4`;
}).join(' ');

/**
 * One lattice leg as a single path: the two converging posts and X bracing between them,
 * from the boom down to the quay.
 */
function legPath(outerBottom: number, outerTop: number, innerBottom: number, innerTop: number) {
	const top = 9;
	const bays = 8;
	const parts = [
		`M${outerBottom} ${WATER_BOTTOM} L${outerTop} ${top}`,
		`M${innerBottom} ${WATER_BOTTOM} L${innerTop} ${top}`
	];
	for (let bay = 0; bay < bays; bay++) {
		const t0 = bay / bays;
		const t1 = (bay + 1) / bays;
		const y0 = rounded(WATER_BOTTOM + (top - WATER_BOTTOM) * t0, 2);
		const y1 = rounded(WATER_BOTTOM + (top - WATER_BOTTOM) * t1, 2);
		const outer0 = rounded(outerBottom + (outerTop - outerBottom) * t0, 2);
		const outer1 = rounded(outerBottom + (outerTop - outerBottom) * t1, 2);
		const inner0 = rounded(innerBottom + (innerTop - innerBottom) * t0, 2);
		const inner1 = rounded(innerBottom + (innerTop - innerBottom) * t1, 2);
		parts.push(`M${outer0} ${y0} L${inner1} ${y1}`, `M${inner0} ${y0} L${outer1} ${y1}`);
	}
	return parts.join(' ');
}

export const LEFT_LEG = legPath(2.5, 4.5, 14, 11);
export const RIGHT_LEG = legPath(97.5, 95.5, 86, 89);
