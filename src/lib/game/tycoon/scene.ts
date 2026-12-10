/*
 * Visual-only helpers for the oil tycoon's field scene: the sunset palette, the fixed decorations
 * drawn around the derrick, and the small mappings from game numbers to how the scene moves.
 * Nothing here touches the rules.
 */

/** Colours of the sunset oil field; the game's own tokens are used where they fit. */
export const SUNSET = {
	skyTop: '#241640',
	skyMid: '#7b2d5c',
	skyLow: '#e2683c',
	skyHorizon: '#f7b34c',
	sun: '#ffd166',
	sunEdge: '#fff3c4',
	cloud: '#f3a68a',
	cloudEdge: '#8a3d5e',
	seaTop: '#c2573f',
	seaBottom: '#5c2747',
	groundTop: '#c58a4d',
	groundLow: '#8a5630',
	ridge: '#6c3f26',
	shadow: 'rgba(17, 17, 17, 0.18)',
	silhouette: '#3b2138',
	window: '#f5c83a',
	steel: '#8fa3bd',
	mustard: '#ddb93c',
	red: '#e5484d',
	oil: '#241f28',
	ink: '#111111'
} as const;

export interface Cloud {
	x: number;
	y: number;
	scale: number;
	/** Animation delay in seconds, so the clouds do not drift in lockstep */
	delay: number;
}

/** Flat sunset clouds, positioned once and reused every render. */
export const CLOUDS: readonly Cloud[] = [
	{ x: 16, y: 30, scale: 1.05, delay: 0 },
	{ x: 132, y: 18, scale: 0.7, delay: 3.2 },
	{ x: 62, y: 62, scale: 0.55, delay: 6.4 },
	{ x: 248, y: 34, scale: 0.62, delay: 1.8 }
];

export interface Star {
	x: number;
	y: number;
	r: number;
	delay: number;
}

/** A handful of faint stars in the indigo top of the sky. */
export const STARS: readonly Star[] = Array.from({ length: 16 }, (_, index) => ({
	x: (index * 73 + 17) % 340,
	y: 8 + ((index * 37) % 30),
	r: index % 5 === 0 ? 1.6 : 1,
	delay: (index % 7) * 0.55
}));

/**
 * How full the storage tanks look for a barrel count, as a share. The scale is logarithmic, so
 * the tanks visibly climb through the early game and keep creeping up later.
 */
export function tankLevel(barrels: number): number {
	if (!(barrels > 0)) return 0.1;
	return Math.min(0.86, 0.1 + Math.log10(barrels + 1) / 26);
}

/**
 * Seconds one nod of the pumpjack takes: the field works faster as more barrels flow, but never
 * so fast that it becomes a flicker.
 */
export function nodDuration(perSecond: number): number {
	const speed = Math.log10(1 + Math.max(0, perSecond));
	return Math.round(Math.max(0.9, 2.2 - speed * 0.16) * 100) / 100;
}
