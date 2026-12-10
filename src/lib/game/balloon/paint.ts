/*
 * Shared drawing helpers for Wandering Balloon: the palette, the deterministic scatter hash, an
 * ink outline and gradient builders that degrade gracefully on a context that cannot build a
 * gradient (the render tests run the drawing code against a stub context).
 */

export const INK = '#111111';
export const PAPER = '#ffffff';
export const SAND = '#e8e1bc';
export const RED = '#e5484d';
export const YELLOW = '#f5c83a';
export const SLATE = '#6a7c9b';
export const BROWN = '#8a5a2b';
export const DISPLAY_FONT = "'Baloo 2', system-ui, sans-serif";

/** A small deterministic scatter, so the scenery sits in the same places every frame */
export function hash(a: number, b: number, c: number): number {
	let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
	h = (h ^ (h >>> 13)) * 1274126177;
	return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function outline(ctx: CanvasRenderingContext2D, width = 2.5) {
	ctx.lineWidth = width;
	ctx.strokeStyle = INK;
	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';
	ctx.stroke();
}

/** A value wrapped into 0..span, also for negatives */
export function wrap(value: number, span: number): number {
	return ((value % span) + span) % span;
}

/**
 * A vertical gradient, or null when the context cannot build one: callers then fall back to a
 * flat colour.
 */
export function verticalGradient(
	ctx: CanvasRenderingContext2D,
	top: number,
	bottom: number,
	stops: readonly (readonly [number, string])[]
): CanvasGradient | null {
	const gradient = ctx.createLinearGradient(0, top, 0, bottom);
	if (!gradient) return null;
	for (const [offset, colour] of stops) gradient.addColorStop(offset, colour);
	return gradient;
}

/** A radial gradient, or null when the context cannot build one */
export function radialGradient(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	inner: number,
	outer: number,
	stops: readonly (readonly [number, string])[]
): CanvasGradient | null {
	const gradient = ctx.createRadialGradient(x, y, inner, x, y, outer);
	if (!gradient) return null;
	for (const [offset, colour] of stops) gradient.addColorStop(offset, colour);
	return gradient;
}
