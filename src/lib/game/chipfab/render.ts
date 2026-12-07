/*
 * Canvas drawing for Stage A, the wafer stacker, in world units (WORLD_WIDTH by WORLD_HEIGHT),
 * plus the small picture of the final tower on the share card. Flat colors and thick ink
 * outlines like the rest of the app. Drawing only reads the state; it never changes it.
 */
import { FIELD_WIDTH, LAYER_HEIGHT } from './config';
import { moduleLabel } from './ram';
import { previewDrop, topLayer, type DropKind, type Layer, type StackerState } from './stacker';

export const WORLD_WIDTH = FIELD_WIDTH;
export const WORLD_HEIGHT = 140;
/** World y of the top of the floor the tower stands on */
export const FLOOR_Y = 128;

const INK = '#111111';
const SAND = '#e8e1bc';
const PAPER = '#ffffff';
/** The golden HBM layer, and its paler glint */
const GOLD = '#e2b13c';
const GOLD_GLINT = 'rgba(255,248,200,0.85)';
/** Layer colors, cycling: silicon, copper, oxide and friends, all from the app palette */
const LAYER_COLORS = ['#4fa8d8', '#ddb93c', '#7c8c5c', '#aeb4be', '#f6c9a0', '#6a7c9b'] as const;
const BASE_COLOR = '#cfc693';
/** Column highlight colors: a perfect window, a trim, and the drop that would miss */
const OUTCOME_COLORS: Record<DropKind, string> = {
	perfect: '#3f9b4f',
	trim: '#d19a1f',
	miss: '#e5484d'
};

export type Effect =
	| {
			/** An overhanging piece falling off the tower */
			kind: 'cut';
			left: number;
			width: number;
			y: number;
			color: number;
			ageMs: number;
			durationMs: number;
	  }
	| {
			/** A flash along a perfectly aligned layer */
			kind: 'flash';
			left: number;
			width: number;
			y: number;
			ageMs: number;
			durationMs: number;
	  }
	| {
			/** A landed layer settling: it bounces into its slot and kicks up dust */
			kind: 'land';
			/** Index of the layer on the tower */
			index: number;
			left: number;
			width: number;
			perfect: boolean;
			gold: boolean;
			ageMs: number;
			durationMs: number;
	  };

export interface SceneExtras {
	effects: readonly Effect[];
	reducedMotion: boolean;
}

/** Fill color of the layer at an index (the base is index 0) */
export function layerColor(index: number): string {
	return index === 0 ? BASE_COLOR : LAYER_COLORS[(index - 1) % LAYER_COLORS.length];
}

/** World y of the top edge of the layer at an index */
export function layerY(index: number): number {
	return FLOOR_Y - (index + 1) * LAYER_HEIGHT;
}

function slabShape(
	context: CanvasRenderingContext2D,
	layer: Layer,
	y: number,
	fill: string,
	dashed = false,
	gold = false
) {
	context.lineWidth = 0.9;
	context.strokeStyle = INK;
	context.fillStyle = gold ? GOLD : fill;
	context.fillRect(layer.left, y, layer.width, LAYER_HEIGHT);
	context.strokeRect(layer.left, y, layer.width, LAYER_HEIGHT);
	// A light strip on top and a few pads make it read as a silicon layer, not a plain bar
	context.fillStyle = 'rgba(255,255,255,0.35)';
	context.fillRect(layer.left + 0.9, y + 0.9, layer.width - 1.8, 1.2);
	context.fillStyle = 'rgba(17,17,17,0.35)';
	for (let pad = layer.left + 3; pad < layer.left + layer.width - 2; pad += 5) {
		context.fillRect(pad, y + LAYER_HEIGHT - 2.1, 1.6, 1.2);
	}
	if (gold) {
		// A glint across the golden layer so it reads as a prize, not just another bar
		context.fillStyle = GOLD_GLINT;
		context.fillRect(layer.left + 1.2, y + 1.6, Math.max(1, layer.width * 0.35), 0.9);
		context.fillRect(layer.left + 1.2, y + 3.4, Math.max(1, layer.width * 0.18), 0.7);
	}
	if (dashed) {
		context.setLineDash([2, 1.6]);
		context.strokeStyle = PAPER;
		context.strokeRect(layer.left + 0.5, y + 0.5, layer.width - 1, LAYER_HEIGHT - 1);
		context.setLineDash([]);
	}
}

/** The horizontal span the wafer would land in: the overlap of the sliding layer and the top */
function activeColumn(
	stacker: StackerState,
	kind: DropKind
): { left: number; width: number } | null {
	const top = topLayer(stacker);
	const left = Math.max(top.left, stacker.slab.x);
	const right = Math.min(top.left + top.width, stacker.slab.x + stacker.slab.width);
	if (right <= left)
		return kind === 'miss' ? { left: stacker.slab.x, width: stacker.slab.width } : null;
	return { left, width: right - left };
}

/** The most recent landing effect, if any */
function freshestLanding(effects: readonly Effect[]): Extract<Effect, { kind: 'land' }> | null {
	let freshest: Extract<Effect, { kind: 'land' }> | null = null;
	for (const effect of effects) {
		if (effect.kind !== 'land') continue;
		if (!freshest || effect.ageMs < freshest.ageMs) freshest = effect;
	}
	return freshest;
}

/** Vertical offset of a landing layer: it squashes into the tower, rebounds and settles */
function landingOffset(ageMs: number, durationMs: number): number {
	const t = Math.min(1, Math.max(0, ageMs / durationMs));
	return 1.6 * (1 - t) * Math.sin(t * Math.PI * 3);
}

function drawLanding(
	context: CanvasRenderingContext2D,
	effect: Extract<Effect, { kind: 'land' }>,
	reducedMotion: boolean
) {
	const t = Math.min(1, effect.ageMs / effect.durationMs);
	const y = layerY(effect.index);
	// A bright seam along the top of the landed layer that fades as it settles
	context.globalAlpha = (1 - t) * (effect.perfect ? 0.9 : 0.5);
	context.fillStyle = effect.gold ? GOLD_GLINT : PAPER;
	context.fillRect(effect.left, y + 0.5, effect.width, 0.7);
	if (!reducedMotion) {
		// Dust kicked up at both bottom corners, drifting out and settling back down
		const seconds = effect.ageMs / 1000;
		for (const [edge, dir] of [
			[effect.left, -1],
			[effect.left + effect.width, 1]
		] as const) {
			for (let i = 0; i < 3; i++) {
				context.globalAlpha = Math.max(0, (1 - t) * (0.7 - i * 0.16));
				context.fillStyle = i === 0 && effect.gold ? GOLD : '#a99f78';
				const x = edge + dir * (2 + i * 1.8) * seconds * 16;
				const dustY =
					y + LAYER_HEIGHT - 0.6 - (1 + i * 0.8) * seconds * 10 + 30 * seconds * seconds;
				const size = 1 + i * 0.25;
				context.fillRect(x - size / 2, dustY - size / 2, size, size);
			}
		}
	}
	context.globalAlpha = 1;
}

/** A ghost of the layer that will slide next, parked at the top edge of the field */
function drawNextPreview(context: CanvasRenderingContext2D, stacker: StackerState, width: number) {
	if (width <= 0) return;
	const left = (FIELD_WIDTH - width) / 2;
	const y = 2;
	context.globalAlpha = 0.55;
	context.fillStyle = layerColor(stacker.layers.length);
	context.fillRect(left, y, width, 2);
	context.strokeStyle = INK;
	context.lineWidth = 0.4;
	context.strokeRect(left, y, width, 2);
	// A small chevron under the bar says this is the layer that drops next
	const center = FIELD_WIDTH / 2;
	context.fillStyle = INK;
	context.beginPath();
	context.moveTo(center - 1.6, y + 3);
	context.lineTo(center + 1.6, y + 3);
	context.lineTo(center, y + 4.8);
	context.closePath();
	context.fill();
	context.globalAlpha = 1;
}

/** Draws the whole stacker scene, assuming the context is already scaled to world units */
export function drawStacker(
	context: CanvasRenderingContext2D,
	stacker: StackerState,
	extras: SceneExtras
) {
	context.lineJoin = 'round';
	context.lineCap = 'round';

	// Clean-room backdrop with a faint grid
	context.fillStyle = SAND;
	context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
	context.strokeStyle = 'rgba(17,17,17,0.07)';
	context.lineWidth = 0.4;
	for (let x = 10; x < WORLD_WIDTH; x += 10) {
		context.beginPath();
		context.moveTo(x, 0);
		context.lineTo(x, FLOOR_Y);
		context.stroke();
	}
	for (let y = 10; y < FLOOR_Y; y += 10) {
		context.beginPath();
		context.moveTo(0, y);
		context.lineTo(WORLD_WIDTH, y);
		context.stroke();
	}

	// The floor: a wafer chuck
	context.fillStyle = '#7c8c5c';
	context.fillRect(0, FLOOR_Y, WORLD_WIDTH, WORLD_HEIGHT - FLOOR_Y);
	context.lineWidth = 1;
	context.strokeStyle = INK;
	context.beginPath();
	context.moveTo(0, FLOOR_Y);
	context.lineTo(WORLD_WIDTH, FLOOR_Y);
	context.stroke();

	const count = stacker.layers.length;
	const top = topLayer(stacker);
	const running = stacker.status === 'running';
	const preview = running ? previewDrop(stacker) : null;
	const outcome = preview ? OUTCOME_COLORS[preview.kind] : OUTCOME_COLORS.miss;
	const column = preview ? activeColumn(stacker, preview.kind) : null;

	// The column the wafer would land in, tinted through the whole tower
	if (column) {
		context.globalAlpha = 0.05;
		context.fillStyle = outcome;
		context.fillRect(column.left, 0, column.width, FLOOR_Y);
		context.globalAlpha = 1;
	}

	// Guide lines at the edges of the layer to match, from the tower up to the sliding layer
	if (running) {
		context.strokeStyle = outcome;
		context.globalAlpha = 0.75;
		context.lineWidth = 0.5;
		context.setLineDash([2, 2]);
		for (const x of [top.left, top.left + top.width]) {
			context.beginPath();
			context.moveTo(x, layerY(count - 1));
			context.lineTo(x, 0);
			context.stroke();
		}
		context.setLineDash([]);
		context.globalAlpha = 1;
	}

	// A landing layer bounces into its slot for a moment
	const landing = freshestLanding(extras.effects);
	const settle =
		landing && !extras.reducedMotion ? landingOffset(landing.ageMs, landing.durationMs) : 0;

	stacker.layers.forEach((layer, index) =>
		slabShape(
			context,
			layer,
			layerY(index) + (landing && index === landing.index ? settle : 0),
			layerColor(index)
		)
	);

	if (running) {
		const slab = { left: stacker.slab.x, width: stacker.slab.width };
		slabShape(context, slab, layerY(count), layerColor(count), true, stacker.slab.gold === true);
		if (column) {
			// The overlap that would survive, marked across the sliding layer and the one below
			const y = layerY(count);
			context.fillStyle = outcome;
			context.globalAlpha = 0.18;
			context.fillRect(column.left, y, column.width, LAYER_HEIGHT * 2);
			context.globalAlpha = 0.9;
			context.lineWidth = 0.5;
			context.beginPath();
			for (const x of [column.left, column.left + column.width]) {
				context.moveTo(x, y);
				context.lineTo(x, y + LAYER_HEIGHT * 2);
			}
			context.strokeStyle = outcome;
			context.stroke();
			context.globalAlpha = 1;
		}
		if (preview) drawNextPreview(context, stacker, preview.nextWidth);
	}

	for (const effect of extras.effects) {
		const t = Math.min(1, effect.ageMs / effect.durationMs);
		if (effect.kind === 'cut') {
			const seconds = effect.ageMs / 1000;
			context.globalAlpha = 1 - t * t;
			slabShape(
				context,
				{ left: effect.left, width: effect.width },
				effect.y + (extras.reducedMotion ? t * 6 : 0.5 * 260 * seconds * seconds),
				layerColor(effect.color)
			);
			context.globalAlpha = 1;
		} else if (effect.kind === 'flash') {
			context.globalAlpha = (1 - t) * 0.9;
			context.fillStyle = PAPER;
			const grow = extras.reducedMotion ? 0 : t * 2;
			context.fillRect(
				effect.left - grow,
				effect.y - grow,
				effect.width + grow * 2,
				LAYER_HEIGHT + grow * 2
			);
			context.globalAlpha = 1;
		} else {
			drawLanding(context, effect, extras.reducedMotion);
		}
	}
}

/** Draws the finished tower and its biggest module into a square, for the share score card */
export function drawScenePreview(
	context: CanvasRenderingContext2D,
	stacker: StackerState,
	highestTier: number,
	x: number,
	y: number,
	size: number
) {
	context.save();
	context.fillStyle = SAND;
	context.fillRect(x, y, size, size);
	const scale = size / WORLD_WIDTH;
	const floor = size * 0.9;
	context.fillStyle = '#7c8c5c';
	context.fillRect(x, y + floor, size, size - floor);
	context.lineWidth = Math.max(1, scale * 0.9);
	context.strokeStyle = INK;
	context.lineJoin = 'round';
	// Squash tall towers so they always fit
	const height = Math.min(
		LAYER_HEIGHT * scale,
		(floor * 0.85) / Math.max(1, stacker.layers.length)
	);
	stacker.layers.forEach((layer, index) => {
		context.fillStyle = layerColor(index);
		const left = x + layer.left * scale;
		const top = y + floor - (index + 1) * height;
		context.fillRect(left, top, layer.width * scale, height);
		context.strokeRect(left, top, layer.width * scale, height);
	});
	if (highestTier > 0) {
		context.fillStyle = INK;
		context.textAlign = 'center';
		context.textBaseline = 'top';
		context.font = `700 ${Math.round(size * 0.12)}px 'Baloo 2', system-ui, sans-serif`;
		context.fillText(moduleLabel(highestTier), x + size / 2, y + size * 0.04);
	}
	context.restore();
}
