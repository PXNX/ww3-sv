/*
 * Canvas drawing for Stage A, the wafer stacker, in world units (WORLD_WIDTH by WORLD_HEIGHT),
 * plus the small picture of the final tower on the share card. Stage A sits in a yellow-lit
 * lithography bay: ceiling lamps over the tools, a gantry robot carrying the next wafer, process
 * cabinets and consoles along the walls, and a wafer stage on the floor where the tower grows.
 * Flat colors and thick ink outlines like the rest of the app. Drawing only reads the state; it
 * never changes it.
 */
import { FIELD_WIDTH, LAYER_HEIGHT } from './config';
import { moduleLabel } from './ram';
import { previewDrop, topLayer, type DropKind, type Layer, type StackerState } from './stacker';

export const WORLD_WIDTH = FIELD_WIDTH;
export const WORLD_HEIGHT = 140;
/** World y of the top of the floor the tower stands on */
export const FLOOR_Y = 128;

const INK = '#111111';
const PAPER = '#ffffff';
/** The golden HBM layer, and its paler glint */
const GOLD = '#e2b13c';
const GOLD_GLINT = 'rgba(255,248,200,0.85)';
/** Layer colors, cycling: silicon, copper, oxide and friends, all from the app palette */
const LAYER_COLORS = ['#4fa8d8', '#ddb93c', '#7c8c5c', '#aeb4be', '#f6c9a0', '#6a7c9b'] as const;
const BASE_COLOR = '#cfc693';
/** The warm, yellow-lit walls of a lithography bay */
const BAY_TOP = '#f8e7a6';
const BAY_WALL = '#efd07a';
const BAY_LOW = '#d9ad4c';
const MACHINE = '#c9c0a0';
const MACHINE_LIGHT = '#ded6b8';
const MACHINE_DARK = '#8d8256';
const MACHINE_EDGE = '#5f583c';
const SCREEN = '#4fa8d8';
const SCREEN_DARK = '#1d2b3a';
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

/** A filled, ink-outlined rectangle, the basic building block of the whole bay */
function block(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	width: number,
	height: number,
	fill: string,
	line = 0
) {
	context.fillStyle = fill;
	context.fillRect(x, y, width, height);
	if (line > 0) {
		context.lineWidth = line;
		context.strokeStyle = INK;
		context.strokeRect(x, y, width, height);
	}
}

function line(
	context: CanvasRenderingContext2D,
	x1: number,
	y1: number,
	x2: number,
	y2: number,
	color: string,
	width = 0.6
) {
	context.strokeStyle = color;
	context.lineWidth = width;
	context.beginPath();
	context.moveTo(x1, y1);
	context.lineTo(x2, y2);
	context.stroke();
}

/**
 * The cleanroom behind the stacker: warm lithography lighting, wall seams, ceiling lamps with
 * their light pools, and the piping that feeds the tools.
 */
function drawBay(context: CanvasRenderingContext2D) {
	const wall = context.createLinearGradient(0, 0, 0, FLOOR_Y);
	wall.addColorStop(0, BAY_TOP);
	wall.addColorStop(0.6, BAY_WALL);
	wall.addColorStop(1, BAY_LOW);
	context.fillStyle = wall;
	context.fillRect(0, 0, WORLD_WIDTH, FLOOR_Y);

	// Cleanroom wall seams: big panels, a little dusty
	context.strokeStyle = 'rgba(17,17,17,0.08)';
	context.lineWidth = 0.4;
	for (let x = 0; x <= WORLD_WIDTH; x += 12.5) {
		context.beginPath();
		context.moveTo(x, 7);
		context.lineTo(x, FLOOR_Y);
		context.stroke();
	}
	for (let y = 25; y < FLOOR_Y; y += 18) {
		context.beginPath();
		context.moveTo(0, y);
		context.lineTo(WORLD_WIDTH, y);
		context.stroke();
	}

	// Ceiling band
	block(context, 0, 0, WORLD_WIDTH, 7, '#2b2416');

	// Three lamps, each throwing a soft cone of yellow light onto the bay
	for (const x of [12, 50, 88]) {
		const pool = context.createLinearGradient(0, 7, 0, 84);
		pool.addColorStop(0, 'rgba(255,246,196,0.5)');
		pool.addColorStop(1, 'rgba(255,246,196,0)');
		context.fillStyle = pool;
		context.beginPath();
		context.moveTo(x - 6, 7);
		context.lineTo(x + 6, 7);
		context.lineTo(x + 19, 84);
		context.lineTo(x - 19, 84);
		context.closePath();
		context.fill();
		block(context, x - 6, 4.4, 12, 2.4, '#fff3bf', 0.6);
	}

	// Feed pipes from the ceiling down to the tools on both walls
	for (const side of [-1, 1] as const) {
		const x = side === -1 ? 20 : 80;
		const edge = side === -1 ? 18 : 82;
		line(context, x, 7, x, 22, MACHINE_EDGE, 1.1);
		line(context, x, 22, edge, 26, MACHINE_EDGE, 1.1);
		line(context, edge, 26, edge, 44, MACHINE_EDGE, 1.1);
		context.beginPath();
		context.arc(x, 20, 1.3, 0, Math.PI * 2);
		context.fillStyle = MACHINE_LIGHT;
		context.fill();
		context.lineWidth = 0.5;
		context.strokeStyle = INK;
		context.stroke();
	}

	// Wall consoles: one shows a wafer, the other a rising shortage curve
	drawConsole(context, 20, 24, 13, 10, 'wafer');
	drawConsole(context, 67, 24, 13, 10, 'graph');

	// A little fab sign on the left wall, all bars and a wafer dot
	block(context, 2, 8, 16, 8, '#2b2b33', 0.8);
	block(context, 4, 10, 7, 1.2, '#f5c83a');
	block(context, 4, 12.5, 5, 1, '#f5c83a');
	block(context, 12.5, 10, 4, 3.6, SCREEN);
	context.beginPath();
	context.arc(14.5, 11.8, 1, 0, Math.PI * 2);
	context.fillStyle = SCREEN_DARK;
	context.fill();
}

/** A small wall monitor; the content is abstract, so it never needs a translation */
function drawConsole(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	width: number,
	height: number,
	content: 'wafer' | 'graph'
) {
	block(context, x, y, width, height, '#2b2b33', 0.7);
	block(context, x + 1, y + 1, width - 2, height - 2, SCREEN_DARK);
	if (content === 'wafer') {
		context.beginPath();
		context.arc(x + width / 2, y + height / 2, 3.1, 0, Math.PI * 2);
		context.fillStyle = '#cfe6f2';
		context.fill();
		context.lineWidth = 0.4;
		context.strokeStyle = INK;
		context.stroke();
		context.strokeStyle = 'rgba(17,17,17,0.35)';
		context.lineWidth = 0.25;
		for (let i = -1; i <= 1; i++) {
			context.beginPath();
			context.moveTo(x + width / 2 + i * 1.6, y + height / 2 - 2.6);
			context.lineTo(x + width / 2 + i * 1.6, y + height / 2 + 2.6);
			context.stroke();
			context.beginPath();
			context.moveTo(x + width / 2 - 2.6, y + height / 2 + i * 1.6);
			context.lineTo(x + width / 2 + 2.6, y + height / 2 + i * 1.6);
			context.stroke();
		}
	} else {
		context.strokeStyle = '#7be2a8';
		context.lineWidth = 0.6;
		context.beginPath();
		context.moveTo(x + 1.5, y + height - 2.5);
		context.lineTo(x + 4.5, y + height - 4);
		context.lineTo(x + 7, y + 3.5);
		context.lineTo(x + 9.5, y + 5.5);
		context.lineTo(x + 11.5, y + 2.2);
		context.stroke();
	}
	// Stand
	line(context, x + width / 2, y + height, x + width / 2, y + height + 2, INK, 0.5);
}

/** The left process tool: wafer window, control screen, buttons and vents */
function drawLeftTool(context: CanvasRenderingContext2D) {
	const x = 0;
	const y = 46;
	const width = 18;
	const height = FLOOR_Y - y;
	block(context, x, y, width, height, MACHINE, 0.9);
	block(context, x, y, width, 3.5, MACHINE_DARK, 0.9);

	// Wafer window, with three wafers waiting on a carrier
	block(context, 2.5, y + 6, 13, 17, SCREEN_DARK, 0.7);
	for (let i = 0; i < 3; i++) {
		context.beginPath();
		context.arc(5.5 + i * 4, y + 14.5, 2.1, 0, Math.PI * 2);
		context.fillStyle = '#cfe6f2';
		context.fill();
		context.lineWidth = 0.4;
		context.strokeStyle = INK;
		context.stroke();
		context.strokeStyle = 'rgba(17,17,17,0.3)';
		context.lineWidth = 0.22;
		context.beginPath();
		context.moveTo(5.5 + i * 4 - 1.4, y + 14.5);
		context.lineTo(5.5 + i * 4 + 1.4, y + 14.5);
		context.stroke();
	}

	// Control screen with a tiny waveform
	block(context, 2.5, y + 27, 13, 9, '#12251d', 0.7);
	context.strokeStyle = '#7be2a8';
	context.lineWidth = 0.5;
	context.beginPath();
	context.moveTo(3.5, y + 33);
	context.lineTo(5.5, y + 33);
	context.lineTo(6.5, y + 29.5);
	context.lineTo(8, y + 34);
	context.lineTo(9.5, y + 31);
	context.lineTo(11, y + 31);
	context.lineTo(12.5, y + 33);
	context.lineTo(14.5, y + 33);
	context.stroke();

	// Buttons
	['#e5484d', '#f5c83a', '#7c8c5c'].forEach((color, index) => {
		context.beginPath();
		context.arc(4 + index * 4.5, y + 41, 1.2, 0, Math.PI * 2);
		context.fillStyle = color;
		context.fill();
		context.lineWidth = 0.35;
		context.strokeStyle = INK;
		context.stroke();
	});

	// Vents
	for (let i = 0; i < 4; i++)
		line(context, 3, y + 49 + i * 2.2, 15, y + 49 + i * 2.2, 'rgba(17,17,17,0.25)', 0.5);

	// A red beacon on the hood
	context.beginPath();
	context.arc(9, y - 2.4, 1.8, Math.PI, 0);
	context.fillStyle = '#e5484d';
	context.fill();
	context.lineWidth = 0.4;
	context.strokeStyle = INK;
	context.stroke();
	line(context, 7.2, y - 0.4, 10.8, y - 0.4, INK, 0.8);
}

/** The right metrology tool: a gauge, a wafer map screen and a small robot arm */
function drawRightTool(context: CanvasRenderingContext2D) {
	const x = 82;
	const y = 44;
	const width = 18;
	const height = FLOOR_Y - y;
	block(context, x, y, width, height, MACHINE, 0.9);
	block(context, x, y, width, 3.5, MACHINE_DARK, 0.9);

	// Round pressure gauge
	context.beginPath();
	context.arc(91, y + 10, 4.6, 0, Math.PI * 2);
	context.fillStyle = PAPER;
	context.fill();
	context.lineWidth = 0.6;
	context.strokeStyle = INK;
	context.stroke();
	for (let i = 0; i < 7; i++) {
		const angle = Math.PI * 0.75 + (i / 6) * Math.PI * 1.5;
		line(
			context,
			91 + Math.cos(angle) * 3.1,
			y + 10 + Math.sin(angle) * 3.1,
			91 + Math.cos(angle) * 3.9,
			y + 10 + Math.sin(angle) * 3.9,
			INK,
			0.3
		);
	}
	line(context, 91, y + 10, 93.5, y + 8, '#e5484d', 0.6);

	// Wafer map screen
	block(context, 84.5, y + 18, 13, 12, SCREEN_DARK, 0.7);
	context.beginPath();
	context.arc(91, y + 24, 4.4, 0, Math.PI * 2);
	context.fillStyle = '#cfe6f2';
	context.fill();
	context.lineWidth = 0.4;
	context.strokeStyle = INK;
	context.stroke();
	context.strokeStyle = 'rgba(17,17,17,0.3)';
	context.lineWidth = 0.22;
	for (let i = -1; i <= 1; i++) {
		line(context, 91 + i * 1.9, y + 20, 91 + i * 1.9, y + 28, 'rgba(17,17,17,0.3)', 0.22);
		line(context, 87, y + 24 + i * 1.9, 95, y + 24 + i * 1.9, 'rgba(17,17,17,0.3)', 0.22);
	}

	// Buttons and vents
	['#4fa8d8', '#f5c83a'].forEach((color, index) => {
		context.beginPath();
		context.arc(87 + index * 5, y + 35, 1.2, 0, Math.PI * 2);
		context.fillStyle = color;
		context.fill();
		context.lineWidth = 0.35;
		context.strokeStyle = INK;
		context.stroke();
	});
	for (let i = 0; i < 4; i++)
		line(context, 85, y + 43 + i * 2.2, 97, y + 43 + i * 2.2, 'rgba(17,17,17,0.25)', 0.5);

	// A small handling arm reaching out over the bay
	line(context, 89, y, 89, y - 6, INK, 2.4);
	line(context, 89, y - 6, 81, y - 9, INK, 2.4);
	line(context, 89, y, 89, y - 6, MACHINE_LIGHT, 1.1);
	line(context, 89, y - 6, 81, y - 9, MACHINE_LIGHT, 1.1);
	context.beginPath();
	context.arc(89, y - 6, 1.6, 0, Math.PI * 2);
	context.fillStyle = MACHINE;
	context.fill();
	context.lineWidth = 0.5;
	context.strokeStyle = INK;
	context.stroke();
	block(context, 78.5, y - 11, 3.2, 2.6, MACHINE_DARK, 0.5);
}

/** The gantry rail and the robot mast that carries the sliding wafer */
function drawGantry(context: CanvasRenderingContext2D, stacker: StackerState, running: boolean) {
	block(context, 0, 20.4, WORLD_WIDTH, 0.9, MACHINE_LIGHT);
	block(context, 0, 21.3, WORLD_WIDTH, 1.6, MACHINE_DARK, 0.6);
	block(context, 0, 17.6, 3, 6.4, MACHINE_EDGE, 0.5);
	block(context, WORLD_WIDTH - 3, 17.6, 3, 6.4, MACHINE_EDGE, 0.5);

	// Bolt heads along the rail
	for (let x = 6; x < WORLD_WIDTH; x += 12) {
		context.beginPath();
		context.arc(x, 21.4, 0.55, 0, Math.PI * 2);
		context.fillStyle = INK;
		context.fill();
	}

	if (!running) return;
	const center = stacker.slab.x + stacker.slab.width / 2;
	const slabTop = layerY(stacker.layers.length);
	// The carriage rides above the wafer
	block(context, center - 2.8, 22.9, 5.6, 2.4, MACHINE, 0.6);
	context.beginPath();
	context.arc(center, 24.1, 0.9, 0, Math.PI * 2);
	context.fillStyle = INK;
	context.fill();

	// A telescopic mast down to the wafer, drawn behind the tower
	if (slabTop > 30) {
		line(context, center - 1.5, 25.3, center - 1.5, slabTop - 6, INK, 2.2);
		line(context, center + 1.5, 25.3, center + 1.5, slabTop - 6, INK, 2.2);
		line(context, center - 1.5, 25.3, center - 1.5, slabTop - 6, MACHINE_LIGHT, 1);
		line(context, center + 1.5, 25.3, center + 1.5, slabTop - 6, MACHINE_LIGHT, 1);
		for (let braceY = 28; braceY < slabTop - 8; braceY += 7) {
			line(context, center - 1.5, braceY, center + 1.5, braceY + 2, INK, 0.45);
			line(context, center + 1.5, braceY, center - 1.5, braceY + 2, INK, 0.45);
		}
		block(context, center - 1.9, slabTop - 7, 3.8, 5, MACHINE_DARK, 0.5);
	}
}

/** The floor of the bay: hazard stripes, the wafer stage and its cables */
function drawStage(context: CanvasRenderingContext2D) {
	const floor = context.createLinearGradient(0, FLOOR_Y, 0, WORLD_HEIGHT);
	floor.addColorStop(0, '#77694a');
	floor.addColorStop(1, '#4b422c');
	context.fillStyle = floor;
	context.fillRect(0, FLOOR_Y, WORLD_WIDTH, WORLD_HEIGHT - FLOOR_Y);

	// Hazard band along the wall
	context.save();
	context.beginPath();
	context.rect(0, FLOOR_Y, WORLD_WIDTH, 3);
	context.clip();
	for (let x = -6; x < WORLD_WIDTH + 6; x += 6) {
		context.fillStyle = Math.floor(x / 6) % 2 === 0 ? '#f5c83a' : '#2b2416';
		context.beginPath();
		context.moveTo(x, FLOOR_Y);
		context.lineTo(x + 3, FLOOR_Y);
		context.lineTo(x + 6, FLOOR_Y + 3);
		context.lineTo(x + 3, FLOOR_Y + 3);
		context.closePath();
		context.fill();
	}
	context.restore();
	line(context, 0, FLOOR_Y, WORLD_WIDTH, FLOOR_Y, INK, 0.9);

	// Feet of the tools on the deck
	block(context, 4, 133, 10, 5, MACHINE_EDGE, 0.5);
	block(context, 86, 133, 10, 5, MACHINE_EDGE, 0.5);

	// The wafer stage: a lit disc under the tower
	context.beginPath();
	context.ellipse(50, 132.6, 33, 4.4, 0, 0, Math.PI * 2);
	context.fillStyle = '#3c3626';
	context.fill();
	context.lineWidth = 0.8;
	context.strokeStyle = INK;
	context.stroke();
	context.beginPath();
	context.ellipse(50, 132.1, 28.5, 3.5, 0, 0, Math.PI * 2);
	context.fillStyle = '#b9b09a';
	context.fill();
	context.stroke();
	context.beginPath();
	context.ellipse(50, 131.7, 24, 2.7, 0, 0, Math.PI * 2);
	context.fillStyle = '#d8d2c0';
	context.fill();
	context.lineWidth = 0.4;
	context.stroke();
	for (let i = 0; i < 3; i++) {
		context.beginPath();
		context.ellipse(50, 131.5, 19 - i * 5, 2.1 - i * 0.5, 0, 0, Math.PI * 2);
		context.strokeStyle = 'rgba(17,17,17,0.25)';
		context.lineWidth = 0.3;
		context.stroke();
	}

	// Cables running off to the sides
	for (const side of [-1, 1] as const) {
		context.beginPath();
		context.moveTo(50 + side * 27, 132.6);
		context.bezierCurveTo(50 + side * 38, 132.6, 50 + side * 38, 138, 50 + side * 47, 138);
		context.strokeStyle = INK;
		context.lineWidth = 1.3;
		context.stroke();
		context.strokeStyle = MACHINE_EDGE;
		context.lineWidth = 0.6;
		context.stroke();
	}
}

interface WaferLook {
	/** White dashed outline for the wafer still in the air */
	dashed?: boolean;
	/** A golden HBM wafer */
	gold?: boolean;
	/** Fades a falling piece */
	alpha?: number;
}

/** One wafer layer: a bar of silicon with a die grid, scribe lines and a lit top edge */
function waferLayer(
	context: CanvasRenderingContext2D,
	layer: Layer,
	y: number,
	index: number,
	look: WaferLook = {}
) {
	context.globalAlpha = look.alpha ?? 1;
	context.fillStyle = look.gold ? GOLD : layerColor(index);
	context.fillRect(layer.left, y, layer.width, LAYER_HEIGHT);

	// Die grid: two rows of small dies, a few of them catching the light
	const die = 3.3;
	const margin = 1.4;
	const columns = Math.max(1, Math.floor((layer.width - margin * 2) / die));
	const offset = (layer.width - columns * die) / 2;
	for (let row = 0; row < 2; row++) {
		for (let column = 0; column < columns; column++) {
			const lit = (column + row * 2 + index) % 4 === 0;
			context.fillStyle = lit ? 'rgba(255,255,255,0.34)' : 'rgba(17,17,17,0.16)';
			context.fillRect(
				layer.left + offset + column * die + 0.35,
				y + 1.35 + row * 2.35,
				die - 0.7,
				1.55
			);
		}
	}
	// Scribe lines between the dies
	context.strokeStyle = 'rgba(17,17,17,0.18)';
	context.lineWidth = 0.18;
	for (let column = 0; column <= columns; column++) {
		const x = layer.left + offset + column * die;
		context.beginPath();
		context.moveTo(x, y + 1.2);
		context.lineTo(x, y + LAYER_HEIGHT - 1.2);
		context.stroke();
	}

	// A lit top edge and a shadowed bottom edge give the wafer thickness
	context.fillStyle = 'rgba(255,255,255,0.42)';
	context.fillRect(layer.left + 0.6, y + 0.5, layer.width - 1.2, 0.7);
	context.fillStyle = 'rgba(17,17,17,0.28)';
	context.fillRect(layer.left + 0.6, y + LAYER_HEIGHT - 1.1, layer.width - 1.2, 0.6);

	if (look.gold) {
		// A glint across the golden layer so it reads as a prize, not just another bar
		context.fillStyle = GOLD_GLINT;
		context.fillRect(layer.left + 1.2, y + 1.6, Math.max(1, layer.width * 0.35), 0.9);
		context.fillRect(layer.left + 1.2, y + 3.4, Math.max(1, layer.width * 0.18), 0.7);
		// A tiny four-point star
		const cx = layer.left + layer.width * 0.72;
		const cy = y + 3.1;
		context.fillStyle = PAPER;
		context.beginPath();
		context.moveTo(cx, cy - 1.3);
		context.lineTo(cx + 0.4, cy - 0.4);
		context.lineTo(cx + 1.3, cy);
		context.lineTo(cx + 0.4, cy + 0.4);
		context.lineTo(cx, cy + 1.3);
		context.lineTo(cx - 0.4, cy + 0.4);
		context.lineTo(cx - 1.3, cy);
		context.lineTo(cx - 0.4, cy - 0.4);
		context.closePath();
		context.fill();
	}

	context.lineWidth = 0.9;
	context.strokeStyle = INK;
	context.strokeRect(layer.left, y, layer.width, LAYER_HEIGHT);

	if (look.dashed) {
		context.setLineDash([2, 1.6]);
		context.strokeStyle = PAPER;
		context.lineWidth = 0.5;
		context.strokeRect(layer.left + 0.5, y + 0.5, layer.width - 1, LAYER_HEIGHT - 1);
		context.setLineDash([]);
	}
	context.globalAlpha = 1;
}

/** The clamp that holds the sliding wafer, hanging off the mast */
function drawGripper(context: CanvasRenderingContext2D, slab: Layer, y: number) {
	block(context, slab.left - 1.8, y - 2.4, slab.width + 3.6, 1.7, MACHINE_DARK, 0.5);
	block(context, slab.left - 2.2, y - 1, 2.2, 1.8, MACHINE, 0.5);
	block(context, slab.left + slab.width, y - 1, 2.2, 1.8, MACHINE, 0.5);
	block(context, slab.left + slab.width / 2 - 1.1, y - 3.8, 2.2, 1.5, MACHINE_LIGHT, 0.4);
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
		// Warm sparks kicked up at both bottom corners, drifting out and settling back down
		const seconds = effect.ageMs / 1000;
		for (const [edge, dir] of [
			[effect.left, -1],
			[effect.left + effect.width, 1]
		] as const) {
			for (let i = 0; i < 3; i++) {
				context.globalAlpha = Math.max(0, (1 - t) * (0.7 - i * 0.16));
				context.fillStyle = i === 0 && effect.gold ? GOLD : '#f5c83a';
				const x = edge + dir * (2 + i * 1.8) * seconds * 16;
				const sparkY =
					y + LAYER_HEIGHT - 0.6 - (1 + i * 0.8) * seconds * 10 + 30 * seconds * seconds;
				const size = 1 + i * 0.25;
				context.fillRect(x - size / 2, sparkY - size / 2, size, size);
			}
		}
	}
	context.globalAlpha = 1;
}

/** A ghost of the layer that will slide next, parked at the top edge of the field */
function drawNextPreview(context: CanvasRenderingContext2D, stacker: StackerState, width: number) {
	if (width <= 0) return;
	const left = (FIELD_WIDTH - width) / 2;
	const y = 9;
	context.globalAlpha = 0.7;
	context.fillStyle = layerColor(stacker.layers.length);
	context.fillRect(left, y, width, 2.2);
	context.strokeStyle = INK;
	context.lineWidth = 0.4;
	context.strokeRect(left, y, width, 2.2);
	// Die ticks make it read as the next wafer, not a plain bar
	context.fillStyle = 'rgba(17,17,17,0.28)';
	for (let x = left + 1; x < left + width - 1; x += 2.4) context.fillRect(x, y + 0.7, 0.9, 0.8);
	// A small chevron under the bar says this is the layer that drops next
	const center = FIELD_WIDTH / 2;
	context.fillStyle = INK;
	context.beginPath();
	context.moveTo(center - 1.6, y + 3.4);
	context.lineTo(center + 1.6, y + 3.4);
	context.lineTo(center, y + 5.2);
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

	const running = stacker.status === 'running';
	const count = stacker.layers.length;
	const top = topLayer(stacker);
	const preview = running ? previewDrop(stacker) : null;
	const outcome = preview ? OUTCOME_COLORS[preview.kind] : OUTCOME_COLORS.miss;
	const column = preview ? activeColumn(stacker, preview.kind) : null;

	// The bay: walls and lamps, then the tools, the gantry and the floor
	drawBay(context);
	drawLeftTool(context);
	drawRightTool(context);
	drawGantry(context, stacker, running);
	drawStage(context);

	// The column the wafer would land in, tinted through the whole tower
	if (column) {
		context.globalAlpha = 0.07;
		context.fillStyle = outcome;
		context.fillRect(column.left, 0, column.width, FLOOR_Y);
		context.globalAlpha = 1;
	}

	// Laser guide lines at the edges of the layer to match, from the tower up to the sliding layer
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
		waferLayer(
			context,
			layer,
			layerY(index) + (landing && index === landing.index ? settle : 0),
			index
		)
	);

	if (running) {
		const slab = { left: stacker.slab.x, width: stacker.slab.width };
		waferLayer(context, slab, layerY(count), count, {
			dashed: true,
			gold: stacker.slab.gold === true
		});
		drawGripper(context, slab, layerY(count));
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
			const fall = extras.reducedMotion ? t * 6 : 0.5 * 260 * seconds * seconds;
			waferLayer(
				context,
				{ left: effect.left, width: effect.width },
				effect.y + fall,
				effect.color,
				{ alpha: 1 - t * t }
			);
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
			// A thin laser line shooting past both ends of the seam
			context.globalAlpha = (1 - t) * 0.6;
			context.fillStyle = '#f5c83a';
			context.fillRect(
				effect.left - grow * 6,
				effect.y + LAYER_HEIGHT / 2 - 0.3,
				effect.width + grow * 12,
				0.6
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
	// The litho bay in miniature
	const wall = context.createLinearGradient(x, y, x, y + size);
	wall.addColorStop(0, '#f4d97c');
	wall.addColorStop(0.7, '#d9ad4c');
	wall.addColorStop(1, '#8a7440');
	context.fillStyle = wall;
	context.fillRect(x, y, size, size);

	const scale = size / WORLD_WIDTH;
	const floor = size * 0.9;
	context.fillStyle = '#77694a';
	context.fillRect(x, y + floor, size, size - floor);
	context.strokeStyle = INK;
	context.lineWidth = Math.max(1, scale * 0.9);
	context.beginPath();
	context.moveTo(x, y + floor);
	context.lineTo(x + size, y + floor);
	context.stroke();

	// Hazard band and wafer stage in miniature
	context.save();
	context.beginPath();
	context.rect(x, y + floor, size, Math.max(1, scale * 3));
	context.clip();
	for (let stripe = 0; stripe < size; stripe += Math.max(3, scale * 6)) {
		context.fillStyle =
			Math.floor(stripe / Math.max(3, scale * 6)) % 2 === 0 ? '#f5c83a' : '#2b2416';
		context.fillRect(x + stripe, y + floor, Math.max(3, scale * 3), Math.max(1, scale * 3));
	}
	context.restore();
	context.beginPath();
	context.ellipse(
		x + size / 2,
		y + floor + scale * 4,
		size * 0.33,
		size * 0.045,
		0,
		0,
		Math.PI * 2
	);
	context.fillStyle = '#b9b09a';
	context.fill();
	context.lineWidth = Math.max(0.6, scale * 0.5);
	context.strokeStyle = INK;
	context.stroke();

	// Squash tall towers so they always fit
	const height = Math.min(
		LAYER_HEIGHT * scale,
		(floor * 0.85) / Math.max(1, stacker.layers.length)
	);
	context.lineJoin = 'round';
	stacker.layers.forEach((layer, index) => {
		context.fillStyle = layerColor(index);
		const left = x + layer.left * scale;
		const top = y + floor - (index + 1) * height;
		context.fillRect(left, top, layer.width * scale, height);
		context.strokeRect(left, top, layer.width * scale, height);
		// Die ticks, when a layer is tall enough to show them
		if (height > 4) {
			context.fillStyle = 'rgba(17,17,17,0.18)';
			for (let tick = left + 2; tick < left + layer.width * scale - 2; tick += 4)
				context.fillRect(tick, top + height * 0.34, 2, height * 0.32);
		}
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
