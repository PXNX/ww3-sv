/*
 * Geometry of the Black Sea chart behind the Black Sea Fleet Hunt board, in the grid's own
 * 100 by 100 coordinates (x to the east, y to the south). Purely decorative: coastlines, depth
 * contours, shipping routes, soundings, a harbor and a compass rose. The SVG component turns
 * these into a chart; nothing here touches the hunt.
 */

/** The coastline of the Black Sea: Ukraine and Crimea along the north, Turkey in the south */
export const SEA =
	'M 0 6 ' +
	'C 8 9 15 6 23 8 ' +
	'C 31 10 35 6 39 8 ' +
	'C 42 9 43 12 45 12 ' +
	'C 47 17 49 23 53 26 ' +
	'Q 55 29 57 27 ' +
	'Q 59 25 60 21 ' +
	'Q 61 18 64 16 ' +
	'C 68 14 72 15 76 13 ' +
	'C 80 11 82 8 87 7 ' +
	'C 94 6 98 7 100 8 ' +
	'C 99 18 97 28 96 38 ' +
	'C 95 50 94 60 91 69 ' +
	'C 84 75 74 81 62 85 ' +
	'C 50 89 38 89 27 85 ' +
	'C 17 81 9 75 6 68 ' +
	'C 5 58 5 48 4 38 ' +
	'C 3 28 2 16 0 6 Z';

/** The Sea of Azov, tucked behind Crimea in the north-east */
export const AZOV = 'M 64 12 C 68 4 78 1 85 4 C 91 7 89 13 84 15 C 78 17 68 16 64 12 Z';

/** The Kerch strait: a thin channel from the Black Sea into the Sea of Azov */
export const STRAIT = 'M 64 16 Q 66 13 68 11';

/** Depth contours: rings of the deep basin, clipped to the sea */
export const CONTOURS: readonly { rx: number; ry: number; rotate: number }[] = [
	{ rx: 40, ry: 35, rotate: -6 },
	{ rx: 29, ry: 25, rotate: -6 },
	{ rx: 18, ry: 15, rotate: -6 },
	{ rx: 8, ry: 7, rotate: -6 }
];

/** Graticule lines, every ten units */
export const GRATICULE: readonly number[] = [10, 20, 30, 40, 50, 60, 70, 80, 90];

/** Faint shipping lanes across the sea */
export const ROUTES: readonly string[] = [
	'M 12 40 C 30 30 50 60 84 52',
	'M 18 66 C 40 54 60 30 78 24',
	'M 30 12 C 42 30 62 44 88 66'
];

/** Chart soundings: a dot each where a lead line once found water */
export const SOUNDINGS: readonly { x: number; y: number }[] = [
	{ x: 20, y: 30 },
	{ x: 32, y: 42 },
	{ x: 45, y: 55 },
	{ x: 60, y: 60 },
	{ x: 74, y: 48 },
	{ x: 25, y: 60 },
	{ x: 50, y: 72 },
	{ x: 80, y: 35 },
	{ x: 38, y: 25 },
	{ x: 66, y: 35 },
	{ x: 15, y: 45 },
	{ x: 82, y: 68 },
	{ x: 58, y: 46 },
	{ x: 44, y: 34 }
];

/** Small islands: Snake Island and a pair of rocks */
export const ISLANDS: readonly { x: number; y: number; r: number }[] = [
	{ x: 36, y: 50, r: 0.55 },
	{ x: 30, y: 44, r: 0.3 },
	{ x: 40, y: 56, r: 0.22 }
];

/**
 * The harbor at the Crimean coast: a bay cut into the land, two piers, a breakwater and a
 * lighthouse at its mouth.
 */
export const HARBOR = {
	bay: 'M 51 28 Q 52 21.2 55.8 21.2 Q 59.5 22.8 58.8 28 Z',
	piers: ['M 53.5 27.2 L 54.4 22.5', 'M 56.8 27.2 L 56.2 22.8'],
	breakwater: 'M 51.2 28.3 Q 53 31.3 56.6 30.4',
	light: { x: 56.6, y: 30.4 }
} as const;

/** The compass rose, out in the eastern sea */
export const COMPASS = { x: 85, y: 55, r: 5 } as const;

/** The scale bar, on the southern shore */
export const SCALE_BAR = { x: 70, y: 95, width: 18, segments: 4 } as const;
