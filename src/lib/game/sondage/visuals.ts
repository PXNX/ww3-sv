/*
 * Purely visual helpers for Sondage Surge: deterministic per-tile jitter for the enamel pins and
 * the confetti a rally throws. Nothing here touches the board, the poll or the score.
 */
import type { Side } from './board.js';

/** A stable pseudo-random number in 0..1 for a tile, so a pin never jumps between renders */
export function tileNoise(index: number, salt = 0): number {
	const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
	return value - Math.floor(value);
}

/** The slight rotation of an enamel pin, in degrees: every tile sits a little by hand */
export function pinTilt(index: number): number {
	return (tileNoise(index, 1) - 0.5) * 2.6;
}

/** The vertical nudge of a pin, in pixels */
export function pinNudge(index: number): number {
	return (tileNoise(index, 2) - 0.5) * 2;
}

/** Confetti colors per side, so a rally always throws its own bloc's colors */
export const RALLY_CONFETTI: Record<Side | 'mixed', readonly string[]> = {
	you: ['#e5484d', '#f5c83a', '#ffffff', '#f6c9a0'],
	rival: ['#1f3a6e', '#4fa8d8', '#ffffff', '#f5c83a'],
	mixed: ['#e5484d', '#1f3a6e', '#f5c83a', '#ffffff']
};

export interface ConfettiPiece {
	/** Offset from the burst center, in pixels */
	dx: number;
	dy: number;
	/** Total rotation while flying, in degrees */
	spin: number;
	size: number;
	color: string;
	/** Round paper dots instead of rectangular ribbons */
	round: boolean;
	/** Start delay, in milliseconds */
	delay: number;
}

/**
 * A deterministic handful of confetti for a rally: the same move always throws the same pieces,
 * so nothing flickers when the component re-renders. `spread` scales the distance.
 */
export function rallyConfetti(
	seed: number,
	side: Side | null,
	count = 16,
	spread = 1
): ConfettiPiece[] {
	const palette = RALLY_CONFETTI[side ?? 'mixed'];
	return Array.from({ length: count }, (_, i) => {
		const a = tileNoise(seed * 17 + i, 3);
		const b = tileNoise(seed * 17 + i, 4);
		const c = tileNoise(seed * 17 + i, 5);
		// Mostly upward, then pulled down: a rally burst, not a fountain
		const angle = -Math.PI / 2 + (a - 0.5) * Math.PI * 1.8;
		const distance = (30 + b * 62) * spread;
		return {
			dx: Math.cos(angle) * distance,
			dy: Math.sin(angle) * distance + 30 * spread,
			spin: (c - 0.5) * 640,
			size: 4 + c * 4,
			color: palette[i % palette.length],
			round: i % 3 === 0,
			delay: a * 80
		};
	});
}
