/*
 * Purely visual readings of the Petrobras fronts: how tense a track is, which marks the round
 * ticker lights and how a feed post's lines fall. No rules, no text and nothing the store depends
 * on, so the art can change without touching the game.
 */
import { BOSS_EVERY } from './config.js';

/** Clamps any number to 0..1 */
export function clamp01(value: number): number {
	return Math.max(0, Math.min(1, value));
}

/** 0 when a front is healthy, 1 when it is about to collapse (both tracks run 0 to 100) */
export function threat(value: number): number {
	return 1 - clamp01(value / 100);
}

export type Tension = 'steady' | 'strained' | 'critical';

/** How a front reads at a glance: comfortable, strained or about to go under */
export function tensionOf(value: number): Tension {
	if (value >= 60) return 'steady';
	if (value >= 35) return 'strained';
	return 'critical';
}

/** The fill colour of a tension meter for a front's value */
export function tensionTone(value: number): string {
	const tension = tensionOf(value);
	return tension === 'steady' ? '#6f8d4b' : tension === 'strained' ? '#ddb93c' : '#e5484d';
}

/**
 * The boss cycle for the round ticker: one mark per round until the algorithm's round, all lit
 * on it. The last mark is the eye.
 */
export function bossCycle(round: number): { marks: boolean[]; boss: boolean } {
	const boss = round > 0 && round % BOSS_EVERY === 0;
	const lit = boss ? BOSS_EVERY : round % BOSS_EVERY;
	return {
		marks: Array.from({ length: BOSS_EVERY }, (_, index) => index < lit),
		boss
	};
}

/** A stable 0..1 from two integers, for art that varies but never rerolls between frames */
export function hash01(a: number, b: number): number {
	const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
	return value - Math.floor(value);
}

/** Widths for a feed post's text lines, seeded so each post keeps its shape on a 68 unit card */
export function feedBars(seed: number, count: number): number[] {
	return Array.from({ length: count }, (_, index) => 24 + Math.round(hash01(seed, index) * 38));
}
