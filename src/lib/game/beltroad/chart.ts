/*
 * Geometry for the Belt & Road trade chart: pure helpers, no DOM. The board turns a drawn route
 * into shipping-lane chevrons and draws a compass rose, and the level select reuses the rose.
 */
import type { Cell } from './board';

export interface LaneArrow {
	/** Middle of a route segment, in cell units */
	x: number;
	y: number;
	/** Direction the route was drawn, in degrees (0 points right) */
	angle: number;
}

/**
 * Chevrons along a route: one every `every` segments so long routes do not fill up with arrows,
 * and always one on the last segment so the route's end direction stays visible.
 */
export function laneArrows(path: readonly Cell[], every = 2): LaneArrow[] {
	const arrows: LaneArrow[] = [];
	for (let index = 0; index < path.length - 1; index++) {
		const last = index === path.length - 2;
		if (!last && index % every !== 0) continue;
		const [row, col] = path[index];
		const [nextRow, nextCol] = path[index + 1];
		arrows.push({
			x: (col + nextCol) / 2,
			y: (row + nextRow) / 2,
			angle: (Math.atan2(nextRow - row, nextCol - col) * 180) / Math.PI
		});
	}
	return arrows;
}

/**
 * A classic eight-point compass star as an SVG path: long cardinal points, shorter diagonal
 * ones, and a small inner radius between them.
 */
export function compassStar(cx: number, cy: number, radius: number): string {
	const vertices: string[] = [];
	for (let index = 0; index < 16; index++) {
		const angle = (index * Math.PI) / 8 - Math.PI / 2;
		const outer = index % 2 === 0;
		const reach = outer ? (index % 4 === 0 ? radius : radius * 0.64) : radius * 0.2;
		const x = (cx + Math.cos(angle) * reach).toFixed(3);
		const y = (cy + Math.sin(angle) * reach).toFixed(3);
		vertices.push(`${index === 0 ? 'M' : 'L'}${x} ${y}`);
	}
	return `${vertices.join('')}Z`;
}

/** The lines of a graticule strictly inside a board, every `step` cells */
export function graticule(size: number, step = 1): number[] {
	const lines: number[] = [];
	for (let value = step; value < size; value += step) lines.push(value);
	return lines;
}

export interface RhumbLine {
	x1: number;
	y1: number;
	x2: number;
	y2: number;
}

/**
 * Rays from a compass rose to the edge of the chart, like the rhumb lines of a portolan map.
 * Each ray is clipped to the board rectangle, so it never needs a clip path.
 */
export function rhumbLines(
	origin: { x: number; y: number },
	width: number,
	height: number,
	count = 16
): RhumbLine[] {
	const lines: RhumbLine[] = [];
	for (let index = 0; index < count; index++) {
		const angle = (index * 2 * Math.PI) / count;
		const dx = Math.cos(angle);
		const dy = Math.sin(angle);
		const toX = dx > 0 ? (width - origin.x) / dx : dx < 0 ? -origin.x / dx : Infinity;
		const toY = dy > 0 ? (height - origin.y) / dy : dy < 0 ? -origin.y / dy : Infinity;
		const reach = Math.min(toX, toY);
		if (!Number.isFinite(reach) || reach <= 0) continue;
		lines.push({
			x1: origin.x,
			y1: origin.y,
			x2: origin.x + dx * reach,
			y2: origin.y + dy * reach
		});
	}
	return lines;
}
