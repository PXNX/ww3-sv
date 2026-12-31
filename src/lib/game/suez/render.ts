/*
 * Canvas drawing for Suez Stuck, all in world units (see config.ts) and scaled by the caller:
 * the desert canal and its water, the waiting ships and their captains' moods, the tiny
 * excavator, the green-hulled "Ever Stuck" with its cargo stacks, grab handles and tow lines,
 * the mud gripping the hull, the wake of a freed ship, and short effects. Everything is original
 * cartoon art: the ship is a made-up design with no real vessel's livery or branding.
 */
import { cachedGradient } from '../gradients';
import { ENDS, endPoint, type Body, type End } from './body';
import { contactsFor, type Canal } from './canal';
import {
	DIG_ANIMATION_MS,
	NOSE_LENGTH,
	QUEUE_CAPACITY,
	ROWS,
	SAIL_DONE_MS,
	SHIP_NAME,
	TILE,
	WORLD_HEIGHT,
	WORLD_WIDTH,
	levelParams
} from './config';
import { drawAtmosphere, drawScenery, INK, SAND } from './scenery';
import type { SuezState } from './state';
import { tideAt } from './tides.js';

export { INK };

const PAPER = '#ffffff';
const HULL = '#2f9e5f';
const HULL_DARK = '#1f6b40';
const DECK = '#58c488';
const BOX_COLOURS = ['#e5484d', '#f5c83a', '#4fa8d8', '#e8e1bc', '#d9822b', '#7c8c5c'] as const;
const QUEUE_HULLS = ['#4fa8d8', '#e5484d', '#f5c83a', '#d9822b', '#7a6bb3'] as const;
const DIGGER = '#f5c83a';
const DISPLAY_FONT = "'Baloo 2', system-ui, sans-serif";

export type Effect =
	| {
			kind: 'popup';
			x: number;
			y: number;
			text: string;
			big: boolean;
			ageMs: number;
			durationMs: number;
	  }
	| { kind: 'dust'; x: number; y: number; size: number; ageMs: number; durationMs: number }
	| { kind: 'ring'; x: number; y: number; ageMs: number; durationMs: number };

export interface SceneExtras {
	effects: readonly Effect[];
	reducedMotion: boolean;
	/** Real time in milliseconds, for the water ripples */
	timeMs: number;
}

export const NO_EXTRAS: SceneExtras = { effects: [], reducedMotion: true, timeMs: 0 };

function channelCentre(canal: Canal, row: number): number {
	let lo = canal.cols;
	let hi = -1;
	for (let col = 0; col < canal.cols; col++) {
		if (!isWater(canal, col, row)) {
			lo = Math.min(lo, col);
			hi = Math.max(hi, col);
		}
	}
	return hi < lo ? WORLD_WIDTH / 2 : ((lo + hi + 1) / 2) * TILE;
}

/** Local water test, so the renderer does not depend on the collision helpers for decoration */
function isWater(canal: Canal, col: number, row: number): boolean {
	if (col < 0 || col >= canal.cols) return false;
	if (row < 0 || row >= canal.rows) return true;
	return canal.solid[row * canal.cols + col] === 0;
}

function outline(ctx: CanvasRenderingContext2D, fill: string, width = 2.5) {
	ctx.fillStyle = fill;
	ctx.fill();
	ctx.lineWidth = width;
	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';
	ctx.strokeStyle = INK;
	ctx.stroke();
}

/* ------------------------------------------------------------------ queue */

type Mood = 'happy' | 'neutral' | 'worried' | 'angry';

function queueMood(index: number, crowded: boolean): Mood {
	const pressure = index / Math.max(1, QUEUE_CAPACITY - 1) + (crowded ? 0.35 : 0);
	if (pressure > 0.85) return 'angry';
	if (pressure > 0.55) return 'worried';
	if (pressure > 0.3) return 'neutral';
	return 'happy';
}

/** The captain's face on the bridge roof: a mood for every place in the line */
function drawMood(ctx: CanvasRenderingContext2D, mood: Mood, y: number) {
	ctx.fillStyle = INK;
	for (const x of [-2.4, 2.4]) {
		ctx.beginPath();
		ctx.arc(x, y - 1.6, 0.9, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.1;
	ctx.lineCap = 'round';
	ctx.beginPath();
	if (mood === 'happy') {
		ctx.arc(0, y + 0.4, 2.6, 0.15 * Math.PI, 0.85 * Math.PI);
	} else if (mood === 'neutral') {
		ctx.moveTo(-2, y + 2);
		ctx.lineTo(2, y + 2);
	} else if (mood === 'worried') {
		ctx.arc(0, y + 3.4, 2.4, 1.15 * Math.PI, 1.85 * Math.PI);
	} else {
		ctx.moveTo(-2.2, y + 3);
		ctx.lineTo(2.2, y + 1.4);
		ctx.moveTo(-4, y - 3.4);
		ctx.lineTo(-1.4, y - 2.4);
		ctx.moveTo(4, y - 3.4);
		ctx.lineTo(1.4, y - 2.4);
	}
	ctx.stroke();
}

/** One small waiting ship, seen from above, bow up, centred on (x, y) */
function drawQueueShip(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	index: number,
	mood: Mood,
	timeMs: number,
	still: boolean
) {
	const length = 42;
	const beam = 18;
	const bob = still ? 0 : Math.sin(timeMs / 540 + index * 1.6) * 1.4;
	ctx.save();
	ctx.translate(x, y + bob);

	// Shadow and the wash under the stern
	ctx.fillStyle = 'rgba(10,40,50,0.18)';
	ctx.beginPath();
	ctx.ellipse(1, 5, beam * 0.55, length * 0.42, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.strokeStyle = 'rgba(234,250,245,0.4)';
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.moveTo(-beam / 2 + 2, length / 2 + 3);
	ctx.quadraticCurveTo(0, length / 2 + 7, beam / 2 - 2, length / 2 + 3);
	ctx.stroke();

	// Bow wave
	ctx.strokeStyle = 'rgba(234,250,245,0.65)';
	ctx.lineWidth = 1.4;
	ctx.beginPath();
	ctx.moveTo(-beam / 2 - 2, -length / 2 + 12);
	ctx.quadraticCurveTo(-beam / 2 + 2, -length / 2 + 5, 0, -length / 2 - 2);
	ctx.quadraticCurveTo(beam / 2 - 2, -length / 2 + 5, beam / 2 + 2, -length / 2 + 12);
	ctx.stroke();

	// Hull
	ctx.beginPath();
	ctx.moveTo(0, -length / 2);
	ctx.quadraticCurveTo(beam / 2, -length / 2 + 10, beam / 2, -length / 2 + 16);
	ctx.lineTo(beam / 2, length / 2 - 3);
	ctx.quadraticCurveTo(beam / 2, length / 2, 0, length / 2);
	ctx.quadraticCurveTo(-beam / 2, length / 2, -beam / 2, length / 2 - 3);
	ctx.lineTo(-beam / 2, -length / 2 + 16);
	ctx.quadraticCurveTo(-beam / 2, -length / 2 + 10, 0, -length / 2);
	ctx.closePath();
	outline(ctx, QUEUE_HULLS[index % QUEUE_HULLS.length], 2);

	// Deck
	ctx.beginPath();
	ctx.moveTo(0, -length / 2 + 5);
	ctx.quadraticCurveTo(beam / 2 - 4, -length / 2 + 12, beam / 2 - 4, -length / 2 + 17);
	ctx.lineTo(beam / 2 - 4, length / 2 - 6);
	ctx.quadraticCurveTo(beam / 2 - 4, length / 2 - 4, 0, length / 2 - 4);
	ctx.quadraticCurveTo(-beam / 2 + 4, length / 2 - 4, -beam / 2 + 4, length / 2 - 6);
	ctx.lineTo(-beam / 2 + 4, -length / 2 + 17);
	ctx.quadraticCurveTo(-beam / 2 + 4, -length / 2 + 12, 0, -length / 2 + 5);
	ctx.closePath();
	ctx.fillStyle = 'rgba(255,255,255,0.35)';
	ctx.fill();

	// Cargo blocks
	for (let row = 0; row < 3; row++) {
		for (const side of [-1, 1] as const) {
			const bx = side === -1 ? -6 : 1;
			const by = -10 + row * 7;
			ctx.fillStyle = BOX_COLOURS[(index * 3 + row + (side === -1 ? 0 : 2)) % BOX_COLOURS.length];
			ctx.fillRect(bx, by, 5, 6);
			ctx.strokeStyle = INK;
			ctx.lineWidth = 0.8;
			ctx.strokeRect(bx, by, 5, 6);
		}
	}

	// Bridge at the stern, with the captain's mood on its roof
	ctx.beginPath();
	ctx.roundRect(-6.5, length / 2 - 15, 13, 10, 2);
	outline(ctx, PAPER, 1.6);
	ctx.fillStyle = '#3d7ea6';
	ctx.fillRect(-4.5, length / 2 - 13, 3, 2.5);
	ctx.fillRect(1.5, length / 2 - 13, 3, 2.5);
	drawMood(ctx, mood, length / 2 - 9.5);

	// Funnel, steaming harder the grumpier the captain
	ctx.beginPath();
	ctx.roundRect(-2.5, length / 2 - 20, 5, 5, 1.5);
	outline(ctx, '#e5484d', 1.4);
	if (!still) {
		const puffs = mood === 'angry' ? 3 : 1;
		for (let i = 0; i < puffs; i++) {
			const phase = (timeMs / 1200 + i / puffs + index * 0.13) % 1;
			ctx.fillStyle = `rgba(240,244,244,${0.28 * (1 - phase)})`;
			ctx.beginPath();
			ctx.arc(
				Math.sin(phase * 5 + i) * 3,
				length / 2 - 22 - phase * 12,
				1.5 + phase * 3,
				0,
				Math.PI * 2
			);
			ctx.fill();
		}
	}
	ctx.restore();
}

function drawQueue(
	ctx: CanvasRenderingContext2D,
	state: SuezState,
	timeMs: number,
	still: boolean
) {
	const shown = Math.min(state.queue.waiting, QUEUE_CAPACITY - 1);
	const crowded = state.queue.waiting >= QUEUE_CAPACITY - 1;
	const x = channelCentre(state.canal, ROWS - 1);
	// Back to front, so the next ship in line sits on top
	for (let i = shown - 1; i >= 0; i--) {
		const sway = i % 2 === 0 ? 0 : i % 4 === 1 ? -1.5 : 1.5;
		drawQueueShip(
			ctx,
			x + sway,
			WORLD_HEIGHT - 28 - i * 42,
			i,
			queueMood(i, crowded),
			timeMs,
			still
		);
	}
}

/* -------------------------------------------------------------- excavator */

function drawExcavator(
	ctx: CanvasRenderingContext2D,
	state: SuezState,
	timeMs: number,
	still: boolean
) {
	const { x, y, digMs } = state.excavator;
	const digging = digMs > 0;
	const dig = digging ? 1 - digMs / DIG_ANIMATION_MS : 0;
	const swing = digging ? Math.sin(dig * Math.PI) : 0;
	ctx.save();
	ctx.translate(x, y);

	// Shadow
	ctx.fillStyle = 'rgba(17,17,17,0.18)';
	ctx.beginPath();
	ctx.ellipse(2, 9, 16, 5, 0, 0, Math.PI * 2);
	ctx.fill();

	// Spoil pile beside the tracks
	ctx.fillStyle = '#c9a868';
	ctx.strokeStyle = 'rgba(17,17,17,0.35)';
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.ellipse(-17, 9, 6, 3.4, -0.2, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = '#a9854f';
	ctx.beginPath();
	ctx.arc(-19, 8.4, 1.1, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	ctx.arc(-15.4, 9.6, 0.9, 0, Math.PI * 2);
	ctx.fill();

	// Cooldown ring with tick marks, or a green blip when ready
	if (state.cooldownMs > 0) {
		const full = levelParams(state.level).excavatorCooldownMs;
		const share = Math.min(1, state.cooldownMs / full);
		ctx.strokeStyle = 'rgba(17,17,17,0.18)';
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.arc(0, 2, 20, 0, Math.PI * 2);
		ctx.stroke();
		ctx.strokeStyle = 'rgba(17,17,17,0.6)';
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.arc(0, 2, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share);
		ctx.stroke();
		for (let i = 0; i < 8; i++) {
			const angle = (i / 8) * Math.PI * 2;
			ctx.strokeStyle = 'rgba(17,17,17,0.35)';
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(Math.cos(angle) * 17, 2 + Math.sin(angle) * 17);
			ctx.lineTo(Math.cos(angle) * 19, 2 + Math.sin(angle) * 19);
			ctx.stroke();
		}
	} else {
		ctx.fillStyle = 'rgba(47,158,95,0.9)';
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.arc(16, -12, 2.4, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
	}

	// Tracks and wheels
	ctx.beginPath();
	ctx.roundRect(-14, 3, 28, 9, 4.5);
	outline(ctx, '#3b3b3b', 2);
	ctx.fillStyle = '#777777';
	for (let i = 0; i < 4; i++) {
		ctx.beginPath();
		ctx.arc(-9 + i * 6, 7.5, 1.8, 0, Math.PI * 2);
		ctx.fill();
	}

	// Body
	ctx.beginPath();
	ctx.roundRect(-12, -7, 21, 12, 3);
	outline(ctx, DIGGER, 2);
	ctx.fillStyle = 'rgba(255,255,255,0.28)';
	ctx.fillRect(-10, -5, 17, 2);

	// Cab
	ctx.beginPath();
	ctx.roundRect(-5, -16, 12, 10, 2);
	outline(ctx, DIGGER, 2);
	ctx.beginPath();
	ctx.roundRect(-3, -14, 8, 5, 1);
	outline(ctx, '#bfe3f2', 1.2);

	// Exhaust and its puff
	ctx.fillStyle = INK;
	ctx.fillRect(6.5, -12, 2, 5);
	if (!still && (digging || state.cooldownMs > 0)) {
		const puff = (timeMs / 900) % 1;
		ctx.fillStyle = `rgba(120,120,120,${0.35 * (1 - puff)})`;
		ctx.beginPath();
		ctx.arc(7.5 + Math.sin(puff * 4) * 2, -13 - puff * 8, 1.5 + puff * 2.5, 0, Math.PI * 2);
		ctx.fill();
	}

	// Arm and bucket
	const elbow = { x: -19 - swing * 2, y: -12 + swing * 10 };
	const tip = { x: -25 + swing * 4, y: -3 + swing * 8 };
	ctx.strokeStyle = INK;
	ctx.lineWidth = 5;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(-10, -4);
	ctx.lineTo(elbow.x, elbow.y);
	ctx.lineTo(tip.x, tip.y);
	ctx.stroke();
	ctx.strokeStyle = DIGGER;
	ctx.lineWidth = 2.2;
	ctx.beginPath();
	ctx.moveTo(-10, -4);
	ctx.lineTo(elbow.x, elbow.y);
	ctx.lineTo(tip.x, tip.y);
	ctx.stroke();

	ctx.beginPath();
	ctx.moveTo(tip.x - 1, tip.y - 2);
	ctx.lineTo(tip.x + 4, tip.y + 1);
	ctx.lineTo(tip.x + 1, tip.y + 5);
	ctx.lineTo(tip.x - 3, tip.y + 3);
	ctx.closePath();
	outline(ctx, DIGGER, 1.6);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1;
	for (let i = 0; i < 2; i++) {
		ctx.beginPath();
		ctx.moveTo(tip.x + 1 + i * 2, tip.y + 3);
		ctx.lineTo(tip.x + 2 + i * 2, tip.y + 6);
		ctx.stroke();
	}

	// Dirt flying out of the bucket
	if (digging && swing > 0.25) {
		for (let i = 0; i < 3; i++) {
			const fly = (dig * 7 + i * 2) % 4;
			ctx.fillStyle = '#a9854f';
			ctx.beginPath();
			ctx.arc(tip.x - 2 - fly * 2, tip.y + 4 - fly * 2 + i, 1.4, 0, Math.PI * 2);
			ctx.fill();
		}
	}
	ctx.restore();
}

/* ------------------------------------------------------------------- ship */

/** The Ever Stuck's hull: a long rectangle with a curved, pointed bow */
function hullPath(ctx: CanvasRenderingContext2D, half: number, side: number) {
	ctx.beginPath();
	ctx.moveTo(-half, -side);
	ctx.lineTo(half - NOSE_LENGTH, -side);
	ctx.quadraticCurveTo(half - NOSE_LENGTH * 0.35, -side * 0.75, half, 0);
	ctx.quadraticCurveTo(half - NOSE_LENGTH * 0.35, side * 0.75, half - NOSE_LENGTH, side);
	ctx.lineTo(-half, side);
	ctx.closePath();
}

/** Containers stacked on the deck: a fixed pattern, so the ship does not flicker */
function drawContainers(ctx: CanvasRenderingContext2D, body: Body) {
	const half = body.length / 2;
	const side = body.beam / 2;
	const start = -half + 44;
	const end = half - NOSE_LENGTH - 8;
	let index = 0;
	for (let x = start; x + 13 <= end; x += 14, index++) {
		for (const row of [-1, 1] as const) {
			const y = row === -1 ? -side + 4 : side - 12;
			const colour = BOX_COLOURS[(index * 2 + (row === -1 ? 0 : 3)) % BOX_COLOURS.length];
			ctx.fillStyle = 'rgba(17,17,17,0.28)';
			ctx.fillRect(x + 1, y + 1, 13, 8);
			ctx.fillStyle = colour;
			ctx.fillRect(x, y, 13, 8);
			ctx.strokeStyle = INK;
			ctx.lineWidth = 0.9;
			ctx.strokeRect(x + 0.45, y + 0.45, 12.1, 7.1);
			ctx.strokeStyle = 'rgba(255,255,255,0.28)';
			ctx.lineWidth = 0.6;
			for (let k = 3; k < 12; k += 3) {
				ctx.beginPath();
				ctx.moveTo(x + k, y + 1);
				ctx.lineTo(x + k, y + 7);
				ctx.stroke();
			}
		}
	}
}

function drawNameBand(ctx: CanvasRenderingContext2D, half: number) {
	const start = -half + 42;
	const end = half - NOSE_LENGTH - 10;
	ctx.fillStyle = HULL_DARK;
	ctx.fillRect(start, -5, end - start, 10);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1;
	ctx.strokeRect(start, -5, end - start, 10);
	ctx.fillStyle = PAPER;
	ctx.font = `700 7.5px ${DISPLAY_FONT}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText(SHIP_NAME, (start + end) / 2, 0.5);
}

function drawBridge(
	ctx: CanvasRenderingContext2D,
	half: number,
	side: number,
	timeMs: number,
	still: boolean
) {
	const funnelX = -half + 13;
	// Smoke drifting off the funnel
	for (let i = 0; i < 3; i++) {
		const phase = still ? (i + 1) / 4 : (timeMs / 1600 + i / 3) % 1;
		ctx.fillStyle = `rgba(235,240,240,${0.22 * (1 - phase)})`;
		ctx.beginPath();
		ctx.arc(funnelX - phase * 24, Math.sin(phase * 5 + i) * 3, 2 + phase * 5, 0, Math.PI * 2);
		ctx.fill();
	}
	// The bridge block
	ctx.beginPath();
	ctx.roundRect(-half + 4, -side + 3, 32, side * 2 - 6, 3);
	outline(ctx, PAPER, 2.5);
	ctx.fillStyle = 'rgba(17,17,17,0.08)';
	ctx.fillRect(-half + 8, -side + 7, 24, side * 2 - 14);
	// Windows along the forward face
	for (let i = 0; i < 4; i++) {
		ctx.fillStyle = '#3d7ea6';
		ctx.fillRect(-half + 30, -side + 8 + i * 7, 4, 4);
		ctx.strokeStyle = INK;
		ctx.lineWidth = 0.8;
		ctx.strokeRect(-half + 30, -side + 8 + i * 7, 4, 4);
	}
	// Lifeboats
	for (const y of [-side + 5, side - 10]) {
		ctx.beginPath();
		ctx.roundRect(-half + 20, y, 9, 5, 2.5);
		outline(ctx, '#f08a3c', 1.4);
	}
	// Funnel: a red circle with a dark throat
	ctx.beginPath();
	ctx.arc(funnelX, 0, 6.5, 0, Math.PI * 2);
	outline(ctx, '#e5484d', 2);
	ctx.beginPath();
	ctx.arc(funnelX, 0, 3, 0, Math.PI * 2);
	ctx.fillStyle = INK;
	ctx.fill();
	// Radar mast, its bar turning unless reduced motion
	const mastX = -half + 24;
	ctx.fillStyle = INK;
	ctx.beginPath();
	ctx.arc(mastX, 0, 1.6, 0, Math.PI * 2);
	ctx.fill();
	const spin = still ? 0.6 : timeMs / 900;
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.4;
	ctx.beginPath();
	ctx.moveTo(mastX - Math.cos(spin) * 6, -Math.sin(spin) * 6);
	ctx.lineTo(mastX + Math.cos(spin) * 6, Math.sin(spin) * 6);
	ctx.stroke();
}

function drawBowDetails(ctx: CanvasRenderingContext2D, half: number, side: number) {
	// A white bulwark curling into the nose
	ctx.beginPath();
	ctx.moveTo(half - NOSE_LENGTH + 4, -side * 0.55);
	ctx.quadraticCurveTo(half - 6, -side * 0.4, half - 2, 0);
	ctx.quadraticCurveTo(half - 6, side * 0.4, half - NOSE_LENGTH + 4, side * 0.55);
	ctx.strokeStyle = 'rgba(255,255,255,0.7)';
	ctx.lineWidth = 2;
	ctx.stroke();
	// The anchor winch
	ctx.fillStyle = '#d9d9d9';
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.roundRect(half - NOSE_LENGTH - 6, -6, 10, 12, 2);
	ctx.fill();
	ctx.stroke();
	ctx.lineWidth = 1.6;
	ctx.beginPath();
	ctx.moveTo(half - NOSE_LENGTH - 1, -3);
	ctx.lineTo(half - NOSE_LENGTH - 1, 3);
	ctx.moveTo(half - NOSE_LENGTH - 4, 0);
	ctx.lineTo(half - NOSE_LENGTH + 2, 0);
	ctx.stroke();
	// Rust streaks running off the hull edge
	ctx.strokeStyle = 'rgba(90,60,30,0.3)';
	ctx.lineWidth = 1;
	for (let i = 0; i < 3; i++) {
		const x = -half + 55 + i * 28;
		ctx.beginPath();
		ctx.moveTo(x, side - 1);
		ctx.lineTo(x - 2, side + 1.5);
		ctx.stroke();
	}
}

function drawShip(ctx: CanvasRenderingContext2D, state: SuezState, timeMs: number, still: boolean) {
	const body = state.body;
	const half = body.length / 2;
	const side = body.beam / 2;
	ctx.save();
	ctx.translate(body.x, body.y);
	ctx.rotate(body.angle);

	// Shadow on the water
	ctx.save();
	ctx.translate(3, 4);
	hullPath(ctx, half, side);
	ctx.fillStyle = 'rgba(10,40,50,0.22)';
	ctx.fill();
	ctx.restore();

	// Foam pushed out around the hull
	hullPath(ctx, half, side);
	ctx.strokeStyle = 'rgba(234,250,245,0.55)';
	ctx.lineWidth = 6;
	ctx.lineJoin = 'round';
	ctx.stroke();
	ctx.strokeStyle = 'rgba(255,255,255,0.35)';
	ctx.lineWidth = 2;
	ctx.stroke();

	// Hull
	hullPath(ctx, half, side);
	const paint = cachedGradient(ctx, `suez:hull:${side}`, (c) => {
		const g = c.createLinearGradient(0, -side, 0, side);
		g.addColorStop(0, '#45b878');
		g.addColorStop(0.5, HULL);
		g.addColorStop(1, '#1e6a3f');
		return g;
	});
	ctx.fillStyle = paint;
	ctx.fill();
	ctx.lineWidth = 3;
	ctx.lineJoin = 'round';
	ctx.strokeStyle = INK;
	ctx.stroke();

	// Deck
	ctx.beginPath();
	ctx.moveTo(-half + 3, -side + 3);
	ctx.lineTo(half - NOSE_LENGTH - 2, -side + 3);
	ctx.quadraticCurveTo(half - NOSE_LENGTH + 6, -side * 0.5, half - 8, 0);
	ctx.quadraticCurveTo(half - NOSE_LENGTH + 6, side * 0.5, half - NOSE_LENGTH - 2, side - 3);
	ctx.lineTo(-half + 3, side - 3);
	ctx.closePath();
	ctx.fillStyle = DECK;
	ctx.fill();

	// Deck plating under the cargo
	ctx.strokeStyle = 'rgba(17,17,17,0.12)';
	ctx.lineWidth = 0.8;
	for (let x = -half + 46; x < half - NOSE_LENGTH - 8; x += 14) {
		ctx.beginPath();
		ctx.moveTo(x, -side + 4);
		ctx.lineTo(x, side - 4);
		ctx.stroke();
	}

	drawContainers(ctx, body);
	drawNameBand(ctx, half);
	drawBridge(ctx, half, side, timeMs, still);
	drawBowDetails(ctx, half, side);
	ctx.restore();
}

/** The mud gripping the hull where it is dug into a bank */
function drawMud(ctx: CanvasRenderingContext2D, state: SuezState) {
	const contacts = contactsFor(state.canal, state.body)
		.sort((a, b) => b.depth - a.depth)
		.slice(0, 4);
	for (const contact of contacts) {
		const size = Math.min(9, 4 + contact.depth * 0.6);
		const rotation = Math.atan2(contact.normal.y, contact.normal.x);
		ctx.save();
		ctx.translate(contact.point.x, contact.point.y);
		ctx.fillStyle = '#b08a4f';
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.ellipse(
			contact.normal.x * 2,
			contact.normal.y * 2,
			size,
			size * 0.65,
			rotation,
			0,
			Math.PI * 2
		);
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = '#8a6a33';
		ctx.beginPath();
		ctx.arc(-2, 1, 1.5, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.arc(2.5, -1, 1.1, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
	}
}

/* ---------------------------------------------------------------- handles */

function drawHandles(
	ctx: CanvasRenderingContext2D,
	state: SuezState,
	timeMs: number,
	still: boolean
) {
	for (const end of ENDS) drawHandle(ctx, state, end, timeMs, still);
}

function drawHandle(
	ctx: CanvasRenderingContext2D,
	state: SuezState,
	end: End,
	timeMs: number,
	still: boolean
) {
	const at = endPoint(state.body, end);
	const hold = state.holds.find((candidate) => candidate.end === end);
	if (hold) {
		// A slack tow line from the end to the finger, with a knot at the finger
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2.2;
		ctx.setLineDash([5, 4]);
		ctx.beginPath();
		ctx.moveTo(at.x, at.y);
		ctx.quadraticCurveTo(
			(at.x + hold.pointer.x) / 2,
			(at.y + hold.pointer.y) / 2 + 5,
			hold.pointer.x,
			hold.pointer.y
		);
		ctx.stroke();
		ctx.setLineDash([]);
		ctx.beginPath();
		ctx.arc(hold.pointer.x, hold.pointer.y, 10, 0, Math.PI * 2);
		ctx.fillStyle = 'rgba(245,200,58,0.35)';
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(hold.pointer.x, hold.pointer.y, 3.5, 0, Math.PI * 2);
		ctx.fillStyle = '#f5c83a';
		ctx.fill();
		ctx.stroke();
	}
	const pulse = hold || still ? 0 : Math.sin(timeMs / 350) * 1.2;
	const radius = (hold ? 9 : 7) + pulse;
	ctx.beginPath();
	ctx.arc(at.x, at.y, radius, 0, Math.PI * 2);
	outline(ctx, hold ? '#f5c83a' : PAPER, 2.5);
	// Inner dashed ring
	ctx.strokeStyle = 'rgba(17,17,17,0.55)';
	ctx.lineWidth = 1;
	ctx.setLineDash([2, 2.5]);
	ctx.beginPath();
	ctx.arc(at.x, at.y, radius - 3, 0, Math.PI * 2);
	ctx.stroke();
	ctx.setLineDash([]);
	// A small cross, so it reads as something to drag
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.6;
	ctx.beginPath();
	ctx.moveTo(at.x - 3.5, at.y);
	ctx.lineTo(at.x + 3.5, at.y);
	ctx.moveTo(at.x, at.y - 3.5);
	ctx.lineTo(at.x, at.y + 3.5);
	ctx.stroke();
}

/* ---------------------------------------------------------------- sailing */

/** The satisfying moment: foam rings, an opening wake, sparkles and gulls as the ship floats free */
function drawSail(ctx: CanvasRenderingContext2D, state: SuezState, timeMs: number, still: boolean) {
	const t = Math.min(1, state.sailMs / SAIL_DONE_MS);
	const stern = endPoint(state.body, 'stern');
	ctx.save();

	// The channel opening up: a soft light down the water
	const beam = ctx.createLinearGradient(0, state.body.y, 0, WORLD_HEIGHT);
	beam.addColorStop(0, `rgba(255,248,190,${0.22 * (1 - t)})`);
	beam.addColorStop(1, 'rgba(255,248,190,0)');
	ctx.fillStyle = beam;
	ctx.fillRect(WORLD_WIDTH * 0.25, state.body.y, WORLD_WIDTH * 0.5, WORLD_HEIGHT - state.body.y);

	// Rings of foam left behind the stern
	const ringCount = still ? 1 : 3;
	for (let i = 0; i < ringCount; i++) {
		const phase = still ? 0.5 : (t * 1.4 + i / ringCount) % 1;
		ctx.strokeStyle = `rgba(234,250,245,${(1 - phase) * 0.55})`;
		ctx.lineWidth = 2.5;
		ctx.beginPath();
		ctx.ellipse(
			stern.x,
			stern.y + 14 + phase * 70,
			12 + phase * 34,
			5 + phase * 14,
			state.body.angle + Math.PI / 2,
			0,
			Math.PI * 2
		);
		ctx.stroke();
	}

	// The wake opening into a V
	ctx.strokeStyle = 'rgba(255,255,255,0.65)';
	ctx.lineWidth = 3;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(stern.x, stern.y);
	ctx.lineTo(stern.x - 16 - t * 22, stern.y + 26 + t * 40);
	ctx.moveTo(stern.x, stern.y);
	ctx.lineTo(stern.x + 16 + t * 22, stern.y + 26 + t * 40);
	ctx.stroke();

	// Sparkles around the freed hull
	for (let i = 0; i < 10; i++) {
		const angle = i * 2.4 + (still ? 0 : t * 6);
		const radius = state.body.length * 0.5 + 6 + ((i * 13) % 20);
		const x = state.body.x + Math.cos(angle) * radius;
		const y = state.body.y + Math.sin(angle) * radius * 0.6;
		const twinkle = still ? 0.7 : 0.4 + 0.6 * Math.abs(Math.sin(timeMs / 300 + i));
		ctx.fillStyle = `rgba(255,248,190,${twinkle * (1 - t)})`;
		ctx.beginPath();
		ctx.moveTo(x, y - 3);
		ctx.lineTo(x + 1, y - 1);
		ctx.lineTo(x + 3, y);
		ctx.lineTo(x + 1, y + 1);
		ctx.lineTo(x, y + 3);
		ctx.lineTo(x - 1, y + 1);
		ctx.lineTo(x - 3, y);
		ctx.lineTo(x - 1, y - 1);
		ctx.closePath();
		ctx.fill();
	}

	// Gulls wheeling over the open water
	if (!still) {
		ctx.strokeStyle = 'rgba(17,17,17,0.55)';
		ctx.lineWidth = 1.5;
		for (let i = 0; i < 2; i++) {
			const gx = 70 + i * 170 + Math.sin(timeMs / 2000 + i) * 20;
			const gy = 60 + i * 40 + Math.cos(timeMs / 2400 + i) * 8;
			ctx.beginPath();
			ctx.arc(gx - 4, gy, 4, Math.PI * 1.1, Math.PI * 1.9);
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(gx + 4, gy, 4, Math.PI * 1.1, Math.PI * 1.9);
			ctx.stroke();
		}
	}
	ctx.restore();
}

/* ---------------------------------------------------------------- effects */

function drawEffects(ctx: CanvasRenderingContext2D, effects: readonly Effect[]) {
	for (const effect of effects) {
		const progress = Math.min(1, effect.ageMs / effect.durationMs);
		ctx.save();
		ctx.globalAlpha = Math.max(0, 1 - progress * progress);
		if (effect.kind === 'dust') {
			const size = effect.size * (0.6 + progress);
			ctx.fillStyle = '#d8b97a';
			ctx.beginPath();
			ctx.arc(effect.x, effect.y - progress * 10, size, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = '#a9854f';
			ctx.beginPath();
			ctx.arc(effect.x + 2, effect.y - progress * 8, size * 0.45, 0, Math.PI * 2);
			ctx.fill();
		} else if (effect.kind === 'ring') {
			ctx.strokeStyle = '#e5484d';
			ctx.lineWidth = 4;
			ctx.beginPath();
			ctx.arc(effect.x, effect.y, 10 + progress * 40, 0, Math.PI * 2);
			ctx.stroke();
			ctx.strokeStyle = 'rgba(255,255,255,0.8)';
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.arc(effect.x, effect.y, 6 + progress * 30, 0, Math.PI * 2);
			ctx.stroke();
		} else {
			const rise = progress * 30;
			ctx.font = `700 ${effect.big ? 26 : 16}px ${DISPLAY_FONT}`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.lineJoin = 'round';
			ctx.lineWidth = 5;
			ctx.strokeStyle = INK;
			ctx.strokeText(effect.text, effect.x, effect.y - rise);
			ctx.fillStyle = effect.big ? '#f5c83a' : PAPER;
			ctx.fillText(effect.text, effect.x, effect.y - rise);
		}
		ctx.restore();
	}
}

/** Draws the whole field in world units: the caller sets the transform that maps them to pixels */
export function drawScene(ctx: CanvasRenderingContext2D, state: SuezState, extras: SceneExtras) {
	const still = extras.reducedMotion;
	const tide = tideAt(state.levelTimeMs);
	ctx.save();
	ctx.beginPath();
	ctx.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
	ctx.clip();
	drawScenery(ctx, state.canal, extras.timeMs, still, tide.level);
	drawQueue(ctx, state, extras.timeMs, still);
	drawExcavator(ctx, state, extras.timeMs, still);
	drawShip(ctx, state, extras.timeMs, still);
	if (state.phase !== 'sailing') drawMud(ctx, state);
	if (state.phase === 'stuck') drawHandles(ctx, state, extras.timeMs, still);
	if (state.phase === 'sailing') drawSail(ctx, state, extras.timeMs, still);
	drawAtmosphere(ctx, extras.timeMs, still);
	drawEffects(ctx, extras.effects);
	ctx.restore();
}

/** The final field on the shared score card: a square crop around the ship */
export function drawScenePreview(
	ctx: CanvasRenderingContext2D,
	state: SuezState,
	x: number,
	y: number,
	size: number
) {
	const scale = size / WORLD_HEIGHT;
	ctx.save();
	ctx.beginPath();
	ctx.rect(x, y, size, size);
	ctx.clip();
	// The world is narrower than the square crop: the margins carry the desert on
	ctx.fillStyle = SAND;
	ctx.fillRect(x, y, size, size);
	ctx.translate(x + (size - WORLD_WIDTH * scale) / 2, y);
	ctx.scale(scale, scale);
	drawScene(ctx, state, NO_EXTRAS);
	ctx.restore();
}
