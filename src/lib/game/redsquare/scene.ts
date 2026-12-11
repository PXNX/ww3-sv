/*
 * Purely decorative data for the Red Square parade: what each column looks like, how many
 * searchlights still sweep the sky, the general's face, the crowd along the Kremlin wall, the
 * stars and the fireworks of the finale. Everything is deterministic and none of it can touch
 * the rules, the timing, the balance or the score.
 */
import type { CueResult, RedSquarePhase } from './state.js';

/** The eight parade columns, matching the names redsquare_column_0 ... _7 */
export type ColumnUnit =
	'tank' | 'choir' | 'launcher' | 'cadets' | 'band' | 'veterans' | 'athletes' | 'flag';

export interface ColumnLook {
	unit: ColumnUnit;
	/** Banner and glow of the column */
	accent: string;
	/** Second colour of the unit itself */
	trim: string;
}

const COLUMN_LOOKS: readonly ColumnLook[] = [
	{ unit: 'tank', accent: 'var(--color-tie-red)', trim: 'var(--color-khaki)' },
	{ unit: 'choir', accent: 'var(--color-flag-blue)', trim: 'var(--color-skin)' },
	{ unit: 'launcher', accent: 'var(--color-mustard)', trim: 'var(--color-khaki)' },
	{ unit: 'cadets', accent: 'var(--color-tie-red)', trim: 'var(--color-flag-blue)' },
	{ unit: 'band', accent: 'var(--color-explosion-yellow)', trim: 'var(--color-tie-red)' },
	{ unit: 'veterans', accent: 'var(--color-khaki)', trim: 'var(--color-skin)' },
	{ unit: 'athletes', accent: 'var(--color-flag-blue)', trim: 'var(--color-sky)' },
	{ unit: 'flag', accent: 'var(--color-tie-red)', trim: 'var(--color-explosion-yellow)' }
];

export function columnLook(index: number): ColumnLook {
	return COLUMN_LOOKS[index] ?? COLUMN_LOOKS[0];
}

/** Searchlights still up: the air defence thins out as the waves go on */
export function searchlightCount(interceptors: number): number {
	return Math.max(1, Math.min(6, Math.ceil(Math.max(0, interceptors) / 2)));
}

export interface Searchlight {
	/** Foot of the beam along the wall, 0 to 100 */
	x: number;
	/** Lean of the beam in degrees, negative leans left */
	tilt: number;
	delay: number;
	duration: number;
	/** Half width of the cone at the top */
	spread: number;
}

export function searchlights(count: number): Searchlight[] {
	const n = Math.max(1, Math.min(6, Math.round(count)));
	return Array.from({ length: n }, (_, index) => {
		const spread = n === 1 ? 0.5 : index / (n - 1);
		return {
			x: 8 + spread * 84,
			tilt: (index % 2 === 0 ? -1 : 1) * (8 + (index % 3) * 6),
			delay: -(index * 1.9),
			duration: 9 + (index % 3) * 2.4,
			spread: 5 + (index % 2) * 3
		};
	});
}

/** The general's face: what the parade does to him */
export type GeneralPose = 'wave' | 'salute' | 'sigh' | 'cross' | 'frown' | 'panic';

export function generalPose(
	mood: number,
	last: CueResult | null,
	phase: RedSquarePhase
): GeneralPose {
	if (phase === 'feedback' && last?.kind === 'hit') return 'salute';
	if (phase === 'feedback' && last && last.kind !== 'hit') return 'sigh';
	if (mood >= 3) return 'wave';
	if (mood === 2) return 'cross';
	if (mood === 1) return 'frown';
	return 'panic';
}

export interface Star {
	/** Percent across the sky */
	x: number;
	/** Percent down the sky */
	y: number;
	/** Diameter in pixels */
	size: number;
	delay: number;
}

export const STARS: readonly Star[] = Array.from({ length: 22 }, (_, index) => ({
	x: (index * 37 + 11) % 100,
	y: (index * 13 + 4) % 46,
	size: 1.5 + (index % 3) * 0.6,
	delay: -(index % 6) * 0.8
}));

export interface Onlooker {
	/** Percent along the wall */
	x: number;
	scale: number;
	delay: number;
	hat: boolean;
}

/** The crowd along the Kremlin wall, deterministic so it never jumps between renders */
export const ONLOOKERS: readonly Onlooker[] = Array.from({ length: 30 }, (_, index) => ({
	x: 1.5 + index * 3.35 + ((index * 7) % 3) * 0.4,
	scale: 0.72 + ((index * 5) % 4) * 0.1,
	delay: -(index % 5) * 0.6,
	hat: index % 4 === 0
}));

export type FireworkKind = 'peony' | 'willow' | 'ring' | 'palm';

export interface FireworkShell {
	/** Percent across the sky */
	x: number;
	/** Percent down the sky */
	y: number;
	delay: number;
	color: string;
	/** Burst radius in percent of the sky width */
	size: number;
	rays: number;
	kind: FireworkKind;
}

const FIREWORK_COLORS = [
	'var(--color-explosion-yellow)',
	'var(--color-tie-red)',
	'var(--color-flag-blue)',
	'var(--color-skin)',
	'var(--color-khaki)',
	'var(--color-mustard)'
];

/** The shells of the finale: a fixed, deterministic salvo that always fills the same sky */
export function fireworkShells(count: number): FireworkShell[] {
	return Array.from({ length: Math.max(1, count) }, (_, index) => ({
		x: 10 + ((index * 29 + 7) % 80),
		y: 12 + ((index * 17 + 5) % 38),
		delay: index * 460 + (index % 3) * 130,
		color: FIREWORK_COLORS[index % FIREWORK_COLORS.length],
		size: 10 + (index % 4) * 4,
		rays: 10 + (index % 3) * 4,
		kind: (['peony', 'willow', 'ring', 'palm'] as const)[index % 4]
	}));
}
