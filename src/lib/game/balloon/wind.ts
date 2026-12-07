/*
 * The wind layers. Every chunk of track has its own pattern: the five wind speeds shuffled over
 * the five layers. The pattern is derived from the run's seed and the chunk number alone, so it is
 * the same however the balloon wanders, and the renderer can show the next chunk's pattern early.
 */
import { createRandom, shuffle } from '#lib/game/random.js';
import { CHUNK_LENGTH, LAYER_COUNT, TRACK_LENGTH, WIND_SPEEDS } from './config.js';
import { BASE_FIELD, type BalloonField } from './field.js';

/** The first chunk is fixed and gentle, so the first seconds teach the layers */
const FIRST_PATTERN: readonly number[] = [76, 44, 12, 108, -36];

export function chunkOf(trackX: number): number {
	return Math.max(0, Math.floor(trackX / CHUNK_LENGTH));
}

/** Layer index (0 is the top) for an altitude, clamped to the sky */
export function layerOf(y: number, field: BalloonField = BASE_FIELD): number {
	const layer = Math.floor((y - field.top) / field.layerHeight);
	return Math.min(LAYER_COUNT - 1, Math.max(0, layer));
}

export function layerCentre(layer: number, field: BalloonField = BASE_FIELD): number {
	return field.top + (layer + 0.5) * field.layerHeight;
}

/** The wind speed of every layer in one chunk */
export function windPattern(seed: number, chunk: number): readonly number[] {
	if (chunk <= 0) return FIRST_PATTERN;
	return shuffle(createRandom((seed ^ Math.imul(chunk + 1, 0x9e3779b1)) >>> 0), WIND_SPEEDS);
}

/** Wind speed at a track position and altitude, in track units per second */
export function windAt(
	seed: number,
	trackX: number,
	y: number,
	field: BalloonField = BASE_FIELD
): number {
	return windPattern(seed, chunkOf(trackX))[layerOf(y, field)];
}

/** Share of the run that is done, 0 to 1 */
export function runFraction(trackX: number): number {
	return Math.min(1, Math.max(0, trackX / TRACK_LENGTH));
}

/** Strength of the gust riding on the layer wind, in track units per second */
export const GUST_WIND = 24;

/**
 * A gust on top of the layer wind: two slow waves beating against each other, so the wind swells
 * and eases instead of changing in one step. Deterministic for a seed and a time.
 */
export function gustAt(seed: number, time: number): number {
	const phase = (seed % 1000) / 1000;
	return GUST_WIND * Math.sin(time * 1.7 + phase * 6.28) * Math.sin(time * 0.53 + phase * 3.1);
}
