/*
 * Canvas drawing for Wandering Balloon, all in world units (see config.ts) and scaled by the
 * caller. The backdrop (sky, cloud banks, horizon) comes from scenery.ts; on top of it this file
 * draws the five wind layers with their streaks and indicators, the scrolling farmland with its
 * points of interest and the east coast, the hazards, the hot-air puffs, the patrol jets, the
 * balloon with its burner, the missile and short popups. Everything is original cartoon art:
 * the balloon, the missile and the jets are made-up designs without any real markings. A taller
 * field (see field.ts) adds sky above the standard picture, at negative world y, with taller
 * layers.
 */
import {
	BALLOON_RADIUS,
	BALLOON_X,
	CHUNK_LENGTH,
	GROUND_Y,
	JET_HALF_LENGTH,
	JET_WARN_MS,
	LAYER_COUNT,
	PHOTO_DWELL_MS,
	PHOTO_RANGE,
	PUFF_RADIUS,
	TRACK_LENGTH,
	WORLD_HEIGHT,
	WORLD_WIDTH
} from './config.js';
import type { Hazard, Poi, Puff } from './course.js';
import { jetRows, layerTop } from './field.js';
import {
	BROWN,
	DISPLAY_FONT,
	hash,
	INK,
	outline,
	PAPER,
	radialGradient,
	RED,
	SAND,
	SLATE,
	verticalGradient,
	wrap,
	YELLOW
} from './paint.js';
import { drawBirds, drawCloudBanks, drawHorizon, drawSky } from './scenery.js';
import { isBurning, missilePosition, screenX, type BalloonState, type Jet } from './state.js';
import { chunkOf, layerCentre, layerOf, windPattern } from './wind.js';

export { INK };

const GRASS = '#7fb85a';
const WATER = '#5bb4db';
const BEACH = '#e3c98a';
const STREAK = 'rgba(255,255,255,0.85)';
const BACK_STREAK = 'rgba(229,72,77,0.8)';
const LAYER_TINTS = ['#8fbde4', '#9cc6e8', '#abd0ec', '#bcdcef', '#d0e9f4'] as const;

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
	| {
			/** A speech bubble: the weather balloon's standard answer to everything */
			kind: 'bubble';
			x: number;
			y: number;
			text: string;
			ageMs: number;
			durationMs: number;
	  };

export interface SceneExtras {
	effects: readonly Effect[];
	reducedMotion: boolean;
}

export const NO_EXTRAS: SceneExtras = { effects: [], reducedMotion: true };

function star(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
	ctx.beginPath();
	for (let i = 0; i < 8; i++) {
		const angle = (i / 8) * Math.PI * 2 - Math.PI / 2;
		const r = i % 2 === 0 ? radius : radius * 0.32;
		ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
	}
	ctx.closePath();
}

/** A plain wind arrow with a head, used at the chunk boundaries */
function arrow(ctx: CanvasRenderingContext2D, x: number, y: number, speed: number, colour: string) {
	const length = Math.max(8, Math.abs(speed) * 0.32);
	const dir = speed < 0 ? -1 : 1;
	ctx.strokeStyle = colour;
	ctx.fillStyle = colour;
	ctx.lineWidth = 3;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(x, y);
	ctx.lineTo(x + dir * length, y);
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(x + dir * (length + 7), y);
	ctx.lineTo(x + dir * (length - 1), y - 5);
	ctx.lineTo(x + dir * (length - 1), y + 5);
	ctx.closePath();
	ctx.fill();
}

/**
 * The wind indicator at the left edge: a small paper chip per layer, its arrow as long as the
 * wind is fast and a chevron per speed step. The layer the balloon is in gets the solid chip.
 */
function windChip(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	speed: number,
	current: boolean
) {
	const dir = speed < 0 ? -1 : 1;
	const colour = speed < 0 ? RED : INK;
	const length = 12 + Math.min(30, Math.abs(speed) * 0.24);
	const chevrons = Math.min(3, Math.max(1, Math.round(Math.abs(speed) / 45)));

	ctx.fillStyle = current ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.5)';
	ctx.beginPath();
	ctx.roundRect(x - 1, y - 8, length + 16, 16, 8);
	ctx.fill();
	if (current) {
		ctx.strokeStyle = 'rgba(17,17,17,0.55)';
		ctx.lineWidth = 1.2;
		ctx.stroke();
	}

	ctx.strokeStyle = colour;
	ctx.lineWidth = 2.2;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(x + 4, y);
	ctx.lineTo(x + 4 + dir * length, y);
	ctx.stroke();
	for (let i = 0; i < chevrons; i++) {
		const cx = x + 4 + dir * (length - i * 5);
		ctx.beginPath();
		ctx.moveTo(cx - dir * 4, y - 4);
		ctx.lineTo(cx, y);
		ctx.lineTo(cx - dir * 4, y + 4);
		ctx.stroke();
	}
}

/** Arrow colour: red for a headwind, ink for a tailwind */
function arrowColour(speed: number): string {
	return speed < 0 ? RED : INK;
}

/**
 * The five wind layers: a translucent tint each, a warm haze near the horizon, soft seams, the
 * drifting streaks and the wind indicators at the left edge.
 */
function drawWind(ctx: CanvasRenderingContext2D, state: BalloonState, still: boolean): void {
	const { field } = state;
	for (let layer = 0; layer < LAYER_COUNT; layer++) {
		ctx.fillStyle = LAYER_TINTS[layer];
		ctx.globalAlpha = 0.32;
		ctx.fillRect(0, layerTop(layer, field), WORLD_WIDTH, field.layerHeight + 1);
	}
	ctx.globalAlpha = 1;

	const haze = verticalGradient(ctx, GROUND_Y - 150, GROUND_Y, [
		[0, 'rgba(244,224,184,0)'],
		[1, 'rgba(244,224,184,0.55)']
	]);
	if (haze) {
		ctx.fillStyle = haze;
		ctx.fillRect(0, GROUND_Y - 150, WORLD_WIDTH, 150);
	}

	// Seams between the layers: a soft dashed line, not a hard rule
	ctx.strokeStyle = 'rgba(255,255,255,0.55)';
	ctx.lineWidth = 1.6;
	ctx.setLineDash([12, 9]);
	ctx.beginPath();
	for (let layer = 1; layer < LAYER_COUNT; layer++) {
		ctx.moveTo(0, layerTop(layer, field));
		ctx.lineTo(WORLD_WIDTH, layerTop(layer, field));
	}
	ctx.stroke();
	ctx.setLineDash([]);

	const first = chunkOf(state.progress - BALLOON_X);
	const last = chunkOf(state.progress + WORLD_WIDTH);
	const time = still ? 0 : state.timeMs / 1000;
	// Taller layers get more streaks, so they look as windy as the standard ones
	const streaks = Math.round(5 * field.stretch);
	for (let chunk = first; chunk <= last; chunk++) {
		const pattern = windPattern(state.seed, chunk);
		const start = chunk * CHUNK_LENGTH;
		for (let layer = 0; layer < LAYER_COUNT; layer++) {
			const wind = pattern[layer];
			ctx.strokeStyle = wind < 0 ? BACK_STREAK : STREAK;
			ctx.lineWidth = 3;
			ctx.lineCap = 'round';
			for (let k = 0; k < streaks; k++) {
				const along = (hash(chunk, layer, k) * CHUNK_LENGTH + wind * time) % CHUNK_LENGTH;
				const x = screenX(state, start + (along < 0 ? along + CHUNK_LENGTH : along));
				const y = layerTop(layer, field) + 14 + hash(layer, k, chunk) * (field.layerHeight - 28);
				if (x < -60 || x > WORLD_WIDTH + 60) continue;
				const length = 14 + Math.abs(wind) * 0.35;
				ctx.beginPath();
				ctx.moveTo(x, y);
				ctx.lineTo(x + length, y);
				ctx.stroke();
			}
		}
		// A chunk boundary: a dotted line, and the new winds as arrows right behind it
		if (chunk > 0) {
			const x = screenX(state, start);
			if (x > -30 && x < WORLD_WIDTH + 30) {
				ctx.strokeStyle = 'rgba(17,17,17,0.35)';
				ctx.lineWidth = 2;
				ctx.setLineDash([3, 7]);
				ctx.beginPath();
				ctx.moveTo(x, field.top);
				ctx.lineTo(x, GROUND_Y);
				ctx.stroke();
				ctx.setLineDash([]);
				for (let layer = 0; layer < LAYER_COUNT; layer++) {
					arrow(
						ctx,
						x + 10,
						layerCentre(layer, field),
						pattern[layer],
						arrowColour(pattern[layer])
					);
				}
			}
		}
	}

	// The winds of the current stretch, always visible at the left edge
	const current = windPattern(state.seed, chunkOf(state.progress));
	const inLayer = layerOf(state.y, field);
	for (let layer = 0; layer < LAYER_COUNT; layer++) {
		windChip(ctx, 6, layerCentre(layer, field), current[layer], layer === inLayer);
	}
}

/**
 * The ground strip: a rolling horizon lip, patchwork fields with furrows and hedgerows, a dirt
 * road with its fence, foreground grass, and the two coasts at either end of the track.
 */
function drawGround(ctx: CanvasRenderingContext2D, state: BalloonState, still: boolean): void {
	const { progress } = state;
	const grass = verticalGradient(ctx, GROUND_Y, WORLD_HEIGHT, [
		[0, '#9ccd74'],
		[1, '#5f9a45']
	]);
	ctx.fillStyle = grass ?? GRASS;
	ctx.fillRect(0, GROUND_Y, WORLD_WIDTH, WORLD_HEIGHT - GROUND_Y);

	// The horizon lip that the prairie sits on
	ctx.fillStyle = 'rgba(46,90,40,0.5)';
	ctx.beginPath();
	ctx.moveTo(0, GROUND_Y + 16);
	for (let x = 0; x <= WORLD_WIDTH; x += 16) {
		const track = x + progress;
		ctx.lineTo(x, GROUND_Y + 6 + Math.sin(track / 53) * 3 + Math.sin(track / 19) * 1.5);
	}
	ctx.lineTo(WORLD_WIDTH, GROUND_Y + 18);
	ctx.closePath();
	ctx.fill();

	// Patchwork fields scrolling past, each with furrows and a hedgerow
	const FIELD = 110;
	const first = Math.floor((progress - BALLOON_X) / FIELD) - 1;
	const last = Math.floor((progress - BALLOON_X + WORLD_WIDTH) / FIELD) + 1;
	for (let k = first; k <= last; k++) {
		const x = k * FIELD - progress + BALLOON_X;
		const tone = hash(k, 1, 4);
		ctx.fillStyle =
			tone < 0.3 ? '#a8d47e' : tone < 0.55 ? '#e2c98c' : tone < 0.8 ? '#8fc268' : '#c9b06f';
		ctx.fillRect(x, GROUND_Y + 8, FIELD + 1, 31);
		ctx.strokeStyle = 'rgba(46,90,40,0.18)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		for (let row = 0; row < 3; row++) {
			const y = GROUND_Y + 15 + row * 8;
			ctx.moveTo(x + 4, y);
			ctx.lineTo(x + FIELD - 4, y);
		}
		ctx.stroke();
		ctx.strokeStyle = 'rgba(46,90,40,0.55)';
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(x, GROUND_Y + 8);
		ctx.lineTo(x, GROUND_Y + 39);
		ctx.stroke();
	}

	// The road along the bottom, with its fence
	ctx.fillStyle = 'rgba(176,138,90,0.55)';
	ctx.fillRect(0, GROUND_Y + 36, WORLD_WIDTH, 5);
	ctx.strokeStyle = 'rgba(255,255,255,0.4)';
	ctx.lineWidth = 1.5;
	ctx.setLineDash([9, 13]);
	ctx.lineDashOffset = -progress;
	ctx.beginPath();
	ctx.moveTo(0, GROUND_Y + 38.5);
	ctx.lineTo(WORLD_WIDTH, GROUND_Y + 38.5);
	ctx.stroke();
	ctx.setLineDash([]);
	ctx.lineDashOffset = 0;
	const POST = 34;
	const shift = wrap(progress, POST);
	ctx.strokeStyle = 'rgba(70,48,28,0.6)';
	ctx.lineWidth = 1.5;
	for (let x = -shift; x < WORLD_WIDTH + POST; x += POST) {
		ctx.beginPath();
		ctx.moveTo(x, GROUND_Y + 33);
		ctx.lineTo(x, GROUND_Y + 42);
		ctx.stroke();
	}

	// Foreground grass tufts, a little faster than the fields
	ctx.strokeStyle = 'rgba(46,90,40,0.55)';
	ctx.lineWidth = 1.6;
	ctx.lineCap = 'round';
	for (let i = 0; i < 16; i++) {
		const x = wrap(hash(i, 4, 7) * WORLD_WIDTH - progress * 1.15, WORLD_WIDTH);
		const y = WORLD_HEIGHT - 2 - hash(i, 5, 8) * 5;
		ctx.beginPath();
		ctx.moveTo(x, y);
		ctx.lineTo(x - 2, y - 5);
		ctx.moveTo(x, y);
		ctx.lineTo(x + 1, y - 6);
		ctx.moveTo(x, y);
		ctx.lineTo(x + 4, y - 4);
		ctx.stroke();
	}

	drawCoast(ctx, state, still);
}

/** Short white wave crests over a stretch of sea */
function seaWaves(
	ctx: CanvasRenderingContext2D,
	left: number,
	right: number,
	state: BalloonState,
	still: boolean
): void {
	if (right - left < 12) return;
	const time = still ? 0 : state.timeMs / 1000;
	ctx.strokeStyle = 'rgba(255,255,255,0.7)';
	ctx.lineWidth = 2;
	ctx.lineCap = 'round';
	for (let row = 0; row < 3; row++) {
		const y = GROUND_Y + 13 + row * 13;
		const offset = wrap(time * (6 + row * 3) + state.progress * 0.2, 34);
		ctx.beginPath();
		for (let x = left + 8 - offset; x < right; x += 34) {
			ctx.moveTo(x, y);
			ctx.quadraticCurveTo(x + 7, y - 4, x + 14, y);
		}
		ctx.stroke();
	}
}

/**
 * The west coast at the start of the track and the east coast at its end: beach, sea, waves,
 * a little pier at the start and a lighthouse with a handful of houses at the finish.
 */
function drawCoast(ctx: CanvasRenderingContext2D, state: BalloonState, still: boolean): void {
	const west = screenX(state, 0);
	if (west > -40) {
		const shore = Math.max(0, west - 26);
		ctx.fillStyle = WATER;
		ctx.fillRect(-40, GROUND_Y - 1, shore + 40, WORLD_HEIGHT - GROUND_Y + 1);
		ctx.fillStyle = BEACH;
		ctx.fillRect(shore, GROUND_Y, Math.max(0, Math.min(26, west + 14)), WORLD_HEIGHT - GROUND_Y);
		ctx.strokeStyle = 'rgba(17,17,17,0.6)';
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(shore, GROUND_Y);
		ctx.lineTo(shore, WORLD_HEIGHT);
		ctx.stroke();
		seaWaves(ctx, -40, shore, state, still);
		// A little pier reaching into the water
		ctx.fillStyle = BROWN;
		ctx.fillRect(Math.max(0, shore - 54), GROUND_Y + 10, 54, 5);
		ctx.fillStyle = 'rgba(17,17,17,0.4)';
		for (let x = Math.max(0, shore - 52); x < shore; x += 12) {
			ctx.fillRect(x, GROUND_Y + 15, 2, 14);
		}
	}

	const coast = screenX(state, TRACK_LENGTH);
	if (coast < WORLD_WIDTH + 60) {
		const shore = Math.min(WORLD_WIDTH, Math.max(0, coast));
		ctx.fillStyle = BEACH;
		ctx.fillRect(shore - 22, GROUND_Y, 22, WORLD_HEIGHT - GROUND_Y);
		ctx.fillStyle = WATER;
		ctx.fillRect(shore, GROUND_Y - 1, WORLD_WIDTH - shore + 40, WORLD_HEIGHT - GROUND_Y + 1);
		ctx.strokeStyle = 'rgba(17,17,17,0.6)';
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(shore, GROUND_Y);
		ctx.lineTo(shore, WORLD_HEIGHT);
		ctx.stroke();
		seaWaves(ctx, shore, WORLD_WIDTH + 40, state, still);

		// A warm evening glow over the water once the run reaches the coast
		if (state.finished) {
			const glow = radialGradient(ctx, shore + 80, GROUND_Y + 8, 10, 140, [
				[0, 'rgba(255,214,140,0.5)'],
				[1, 'rgba(255,214,140,0)']
			]);
			if (glow) {
				ctx.fillStyle = glow;
				ctx.beginPath();
				ctx.arc(shore + 80, GROUND_Y + 8, 140, 0, Math.PI * 2);
				ctx.fill();
			}
		}

		// The lighthouse on its rock, with a slow beam
		const lx = shore + 30;
		if (lx < WORLD_WIDTH + 20) {
			const ly = GROUND_Y + 6;
			const beam = still ? 0.35 : (Math.sin(state.timeMs / 1400) + 1) / 2;
			ctx.fillStyle = `rgba(255,246,201,${0.18 + beam * 0.22})`;
			ctx.beginPath();
			ctx.moveTo(lx, ly - 30);
			ctx.lineTo(lx - 40 - beam * 30, ly - 40);
			ctx.lineTo(lx - 40 - beam * 30, ly - 24);
			ctx.closePath();
			ctx.fill();
			ctx.fillStyle = '#8b8f98';
			ctx.beginPath();
			ctx.ellipse(lx, ly + 12, 20, 7, 0, 0, Math.PI * 2);
			ctx.fill();
			outline(ctx, 2);
			ctx.fillStyle = PAPER;
			ctx.beginPath();
			ctx.moveTo(lx - 8, ly + 8);
			ctx.lineTo(lx + 8, ly + 8);
			ctx.lineTo(lx + 5, ly - 26);
			ctx.lineTo(lx - 5, ly - 26);
			ctx.closePath();
			ctx.fill();
			outline(ctx, 2);
			ctx.fillStyle = RED;
			for (let band = 0; band < 2; band++) {
				ctx.fillRect(lx - 7 + band * 0.5, ly - 8 - band * 12, 14 - band, 5);
			}
			ctx.fillStyle = YELLOW;
			ctx.beginPath();
			ctx.arc(lx, ly - 30, 4, 0, Math.PI * 2);
			ctx.fill();
			outline(ctx, 1.6);
			ctx.fillStyle = INK;
			ctx.beginPath();
			ctx.moveTo(lx - 7, ly - 34);
			ctx.lineTo(lx + 7, ly - 34);
			ctx.lineTo(lx, ly - 40);
			ctx.closePath();
			ctx.fill();
		}

		// A couple of houses on the shore
		for (const [dx, roof] of [
			[-44, RED],
			[-66, SLATE]
		] as const) {
			const hx = shore + dx;
			if (hx < -30) continue;
			ctx.fillStyle = PAPER;
			ctx.fillRect(hx, GROUND_Y + 14, 16, 12);
			outline(ctx, 1.6);
			ctx.fillStyle = roof;
			ctx.beginPath();
			ctx.moveTo(hx - 2, GROUND_Y + 15);
			ctx.lineTo(hx + 8, GROUND_Y + 7);
			ctx.lineTo(hx + 18, GROUND_Y + 15);
			ctx.closePath();
			ctx.fill();
			outline(ctx, 1.6);
			ctx.fillStyle = INK;
			ctx.fillRect(hx + 6, GROUND_Y + 19, 4, 7);
		}
	}
}

/** One point of interest, its photo sparkles and the viewfinder that fills while hovering */
function drawPoi(
	ctx: CanvasRenderingContext2D,
	state: BalloonState,
	poi: Poi,
	still: boolean
): void {
	const x = screenX(state, poi.x);
	if (x < -80 || x > WORLD_WIDTH + 80) return;
	const y = GROUND_Y + 2;
	ctx.save();
	ctx.translate(x, y);
	if (poi.kind === 'farm') drawFarm(ctx);
	else if (poi.kind === 'silo') drawSilos(ctx);
	else if (poi.kind === 'lake') drawLake(ctx, state, still);
	else drawStadium(ctx, state, still);
	ctx.restore();
	drawPhotoSpot(ctx, state, poi, x, y, still);
}

function drawFarm(ctx: CanvasRenderingContext2D): void {
	// Hay bales by the fence
	ctx.fillStyle = '#e3c98a';
	for (const dx of [-32, -25]) {
		ctx.beginPath();
		ctx.arc(dx, 24, 5, 0, Math.PI * 2);
		ctx.fill();
		outline(ctx, 1.6);
	}
	// The barn
	ctx.fillStyle = RED;
	ctx.beginPath();
	ctx.rect(-22, 4, 44, 30);
	ctx.fill();
	outline(ctx);
	ctx.fillStyle = BROWN;
	ctx.beginPath();
	ctx.moveTo(-27, 6);
	ctx.lineTo(0, -12);
	ctx.lineTo(27, 6);
	ctx.closePath();
	ctx.fill();
	outline(ctx);
	// Roof planks
	ctx.strokeStyle = 'rgba(17,17,17,0.3)';
	ctx.lineWidth = 1;
	ctx.beginPath();
	for (let i = -18; i <= 18; i += 9) {
		ctx.moveTo(i, 4);
		ctx.lineTo(i * 0.55, -5);
	}
	ctx.stroke();
	// The big door with its cross brace
	ctx.fillStyle = PAPER;
	ctx.fillRect(-8, 16, 16, 18);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.strokeRect(-8, 16, 16, 18);
	ctx.beginPath();
	ctx.moveTo(-8, 16);
	ctx.lineTo(8, 34);
	ctx.moveTo(8, 16);
	ctx.lineTo(-8, 34);
	ctx.stroke();
	// Cupola and weather vane
	ctx.fillStyle = PAPER;
	ctx.fillRect(-4, -18, 8, 7);
	outline(ctx, 1.5);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.4;
	ctx.beginPath();
	ctx.moveTo(0, -18);
	ctx.lineTo(0, -27);
	ctx.stroke();
	ctx.fillStyle = RED;
	ctx.beginPath();
	ctx.moveTo(0, -27);
	ctx.lineTo(8, -24);
	ctx.lineTo(0, -21);
	ctx.closePath();
	ctx.fill();
	outline(ctx, 1.2);
}

function drawSilos(ctx: CanvasRenderingContext2D): void {
	for (const [dx, h] of [
		[-15, 42],
		[13, 34]
	] as const) {
		ctx.fillStyle = '#c9ced6';
		ctx.beginPath();
		ctx.rect(dx - 11, 34 - h, 22, h);
		ctx.fill();
		outline(ctx);
		// The dome
		ctx.fillStyle = '#9aa3b0';
		ctx.beginPath();
		ctx.ellipse(dx, 34 - h, 11, 6, 0, Math.PI, 0);
		ctx.fill();
		outline(ctx);
		// A hoop and the shadow side
		ctx.strokeStyle = 'rgba(17,17,17,0.28)';
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		ctx.moveTo(dx - 11, 34 - h + 10);
		ctx.lineTo(dx + 11, 34 - h + 10);
		ctx.moveTo(dx - 11, 34 - h + 22);
		ctx.lineTo(dx + 11, 34 - h + 22);
		ctx.stroke();
		ctx.fillStyle = 'rgba(17,17,17,0.12)';
		ctx.fillRect(dx + 2, 34 - h + 2, 9, h - 2);
	}
	// Conveyor between the two silos
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(-4, 0);
	ctx.lineTo(2, -16);
	ctx.lineTo(24, -16);
	ctx.stroke();
	ctx.fillStyle = YELLOW;
	ctx.beginPath();
	ctx.arc(3, -17, 3, 0, Math.PI * 2);
	ctx.fill();
	outline(ctx, 1.4);
}

function drawLake(ctx: CanvasRenderingContext2D, state: BalloonState, still: boolean): void {
	// Reeds at the shore
	ctx.strokeStyle = '#4e7a3a';
	ctx.lineWidth = 1.6;
	ctx.lineCap = 'round';
	for (const dx of [-38, -33, 34, 39]) {
		ctx.beginPath();
		ctx.moveTo(dx, 30);
		ctx.lineTo(dx + 2, 16);
		ctx.stroke();
	}
	// The water, with a paler middle
	ctx.fillStyle = WATER;
	ctx.beginPath();
	ctx.ellipse(0, 22, 40, 14, 0, 0, Math.PI * 2);
	ctx.fill();
	outline(ctx);
	ctx.fillStyle = 'rgba(255,255,255,0.35)';
	ctx.beginPath();
	ctx.ellipse(-6, 19, 22, 6, 0, 0, Math.PI * 2);
	ctx.fill();
	// Reflection dashes, drifting
	const drift = still ? 0 : Math.sin(state.timeMs / 500) * 3;
	ctx.strokeStyle = 'rgba(255,255,255,0.7)';
	ctx.lineWidth = 1.6;
	ctx.beginPath();
	ctx.moveTo(-24 + drift, 25);
	ctx.quadraticCurveTo(-18 + drift, 22, -12 + drift, 25);
	ctx.moveTo(8 - drift, 29);
	ctx.quadraticCurveTo(15 - drift, 26, 22 - drift, 29);
	ctx.stroke();
	// A little dock
	ctx.fillStyle = BROWN;
	ctx.fillRect(18, 18, 16, 3);
	ctx.fillRect(28, 21, 2, 8);
	// The lake is very interesting: it has a suspiciously square shoreline marker
	ctx.fillStyle = PAPER;
	ctx.fillRect(-8, 8, 16, 11);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.strokeRect(-8, 8, 16, 11);
	ctx.fillStyle = INK;
	ctx.font = `bold 11px ${DISPLAY_FONT}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText('?', 0, 14);
}

function drawStadium(ctx: CanvasRenderingContext2D, state: BalloonState, still: boolean): void {
	// A dirt lot with the oval field on it
	ctx.fillStyle = '#d9d3b8';
	ctx.beginPath();
	ctx.ellipse(0, 22, 44, 16, 0, 0, Math.PI * 2);
	ctx.fill();
	outline(ctx);
	ctx.fillStyle = GRASS;
	ctx.beginPath();
	ctx.ellipse(0, 22, 28, 8, 0, 0, Math.PI * 2);
	ctx.fill();
	outline(ctx, 2);
	ctx.strokeStyle = 'rgba(255,255,255,0.7)';
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.moveTo(0, 15);
	ctx.lineTo(0, 29);
	ctx.stroke();
	// Floodlights, blinking at dusk
	const lit = still || Math.floor(state.timeMs / 700) % 2 === 0;
	for (const dx of [-36, 36]) {
		ctx.fillStyle = INK;
		ctx.fillRect(dx - 2, -6, 4, 28);
		ctx.fillStyle = lit ? YELLOW : 'rgba(245,200,58,0.35)';
		ctx.fillRect(dx - 7, -12, 14, 6);
		outline(ctx, 1.4);
		if (lit) {
			ctx.fillStyle = 'rgba(245,200,58,0.18)';
			ctx.beginPath();
			ctx.moveTo(dx - 6, -12);
			ctx.lineTo(dx + 6, -12);
			ctx.lineTo(dx + 16, 6);
			ctx.lineTo(dx - 16, 6);
			ctx.closePath();
			ctx.fill();
		}
	}
}

/**
 * The photo spot over a point of interest: four-point sparkles, a camera viewfinder with corner
 * brackets that fills while the balloon hovers, and a little instant photo once it is taken.
 */
function drawPhotoSpot(
	ctx: CanvasRenderingContext2D,
	state: BalloonState,
	poi: Poi,
	x: number,
	y: number,
	still: boolean
): void {
	if (poi.photographed) {
		ctx.save();
		ctx.translate(x, y - 40);
		ctx.rotate(-0.07);
		ctx.fillStyle = PAPER;
		ctx.fillRect(-14, -14, 28, 32);
		outline(ctx, 2);
		const thumbnail =
			poi.kind === 'lake'
				? WATER
				: poi.kind === 'farm'
					? RED
					: poi.kind === 'silo'
						? '#c9ced6'
						: GRASS;
		ctx.fillStyle = thumbnail;
		ctx.fillRect(-11, -11, 22, 18);
		ctx.fillStyle = 'rgba(17,17,17,0.15)';
		ctx.fillRect(-11, -11, 22, 5);
		ctx.strokeStyle = '#2f9e5f';
		ctx.lineWidth = 3;
		ctx.lineCap = 'round';
		ctx.beginPath();
		ctx.moveTo(-5, 12);
		ctx.lineTo(-1, 16);
		ctx.lineTo(6, 8);
		ctx.stroke();
		ctx.restore();
		return;
	}

	if (Math.abs(poi.x - state.progress) > PHOTO_RANGE + 30) return;
	const inRange = Math.abs(poi.x - state.progress) <= PHOTO_RANGE;
	const fill = Math.min(1, poi.dwellMs / PHOTO_DWELL_MS);
	const pulse = still ? 0 : Math.sin(state.timeMs / 140) * 1.5;

	// Sparkles around the spot
	const twinkle = still ? 0.7 : 0.5 + Math.sin(state.timeMs / 180) * 0.5;
	for (let i = 0; i < 4; i++) {
		const angle = (i / 4) * Math.PI * 2 + (still ? 0 : state.timeMs / 900);
		const sx = x + Math.cos(angle) * (52 + pulse * 2);
		const sy = y - 14 + Math.sin(angle) * 30;
		ctx.fillStyle = i % 2 === 0 ? PAPER : YELLOW;
		star(ctx, sx, sy, 3.5 + twinkle * 3);
		ctx.fill();
	}

	// Corner brackets, red once the balloon is in range
	const left = x - PHOTO_RANGE;
	const right = x + PHOTO_RANGE;
	const top = y - 26 - pulse;
	const bottom = y + 34 + pulse;
	const corner = 12;
	ctx.strokeStyle = inRange ? RED : INK;
	ctx.lineWidth = 3;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(left, top + corner);
	ctx.lineTo(left, top);
	ctx.lineTo(left + corner, top);
	ctx.moveTo(right - corner, top);
	ctx.lineTo(right, top);
	ctx.lineTo(right, top + corner);
	ctx.moveTo(right, bottom - corner);
	ctx.lineTo(right, bottom);
	ctx.lineTo(right - corner, bottom);
	ctx.moveTo(left + corner, bottom);
	ctx.lineTo(left, bottom);
	ctx.lineTo(left, bottom - corner);
	ctx.stroke();

	// The shutter bar fills with the dwell time
	ctx.fillStyle = 'rgba(17,17,17,0.22)';
	ctx.fillRect(left, bottom + 4, right - left, 4);
	ctx.fillStyle = inRange ? RED : SLATE;
	ctx.fillRect(left, bottom + 4, (right - left) * fill, 4);
}

function drawHazard(
	ctx: CanvasRenderingContext2D,
	state: BalloonState,
	hazard: Hazard,
	still: boolean
): void {
	const x = screenX(state, hazard.x);
	if (x < -80 || x > WORLD_WIDTH + 80) return;
	ctx.save();
	ctx.globalAlpha = hazard.spent ? 0.28 : 1;
	ctx.translate(x, hazard.y);
	if (hazard.kind === 'crow') drawCrow(ctx, state, hazard, still);
	else if (hazard.kind === 'cloud') drawStorm(ctx, state, hazard, still);
	else drawKite(ctx, state, hazard, still);
	ctx.restore();
}

function drawCrow(
	ctx: CanvasRenderingContext2D,
	state: BalloonState,
	hazard: Hazard,
	still: boolean
): void {
	const flap = still ? 0.5 : Math.sin(state.timeMs / 90 + hazard.phase);
	// The far wing, behind the body
	ctx.fillStyle = '#3a3a46';
	ctx.beginPath();
	ctx.moveTo(2, 0);
	ctx.lineTo(-10, -6 - flap * 3);
	ctx.lineTo(4, -6);
	ctx.closePath();
	ctx.fill();
	outline(ctx, 2);
	// Tail feathers
	ctx.fillStyle = '#2a2a33';
	ctx.beginPath();
	ctx.moveTo(10, -2);
	ctx.lineTo(22, -6);
	ctx.lineTo(20, 2);
	ctx.lineTo(11, 5);
	ctx.closePath();
	ctx.fill();
	outline(ctx, 2);
	// The body
	ctx.beginPath();
	ctx.ellipse(0, 0, 14, 8.5, -0.08, 0, Math.PI * 2);
	ctx.fill();
	outline(ctx);
	// The near wing, beating
	ctx.beginPath();
	ctx.moveTo(-2, -2);
	ctx.lineTo(-14, -12 - flap * 8);
	ctx.lineTo(6, -5);
	ctx.closePath();
	ctx.fill();
	outline(ctx, 2);
	// Head and beak
	ctx.beginPath();
	ctx.arc(-10, -4, 6, 0, Math.PI * 2);
	ctx.fill();
	outline(ctx, 2);
	ctx.fillStyle = YELLOW;
	ctx.beginPath();
	ctx.moveTo(-15, -4);
	ctx.lineTo(-24, -1);
	ctx.lineTo(-15, 2);
	ctx.closePath();
	ctx.fill();
	outline(ctx, 1.6);
	// The eye
	ctx.fillStyle = PAPER;
	ctx.beginPath();
	ctx.arc(-11, -6, 2.6, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = INK;
	ctx.beginPath();
	ctx.arc(-11.5, -6, 1.3, 0, Math.PI * 2);
	ctx.fill();
}

function drawStorm(
	ctx: CanvasRenderingContext2D,
	state: BalloonState,
	hazard: Hazard,
	still: boolean
): void {
	const flash = still ? 0 : Math.max(0, Math.sin(state.timeMs / 210 + hazard.phase)) ** 10;
	// The charging cell
	ctx.fillStyle = '#5a6474';
	ctx.beginPath();
	ctx.arc(-18, 6, 16, 0, Math.PI * 2);
	ctx.arc(2, -6, 22, 0, Math.PI * 2);
	ctx.arc(22, 6, 16, 0, Math.PI * 2);
	ctx.rect(-18, 6, 40, 16);
	ctx.fill();
	outline(ctx);
	// Lit tops
	ctx.fillStyle = `rgba(255,255,255,${0.16 + flash * 0.5})`;
	ctx.beginPath();
	ctx.arc(-18, 2, 11, Math.PI, 0);
	ctx.arc(2, -10, 16, Math.PI, 0);
	ctx.arc(22, 3, 11, Math.PI, 0);
	ctx.fill();
	// Rain, slanted
	ctx.strokeStyle = 'rgba(79,168,216,0.8)';
	ctx.lineWidth = 2;
	ctx.lineCap = 'round';
	ctx.beginPath();
	for (let i = 0; i < 4; i++) {
		const rx = -22 + i * 14;
		const ry = 24 + (i % 2) * 6;
		ctx.moveTo(rx, ry);
		ctx.lineTo(rx - 4, ry + 10);
	}
	ctx.stroke();
	// The bolt
	ctx.fillStyle = YELLOW;
	ctx.beginPath();
	ctx.moveTo(2, 10);
	ctx.lineTo(-6, 26);
	ctx.lineTo(2, 24);
	ctx.lineTo(-2, 38);
	ctx.lineTo(12, 20);
	ctx.lineTo(4, 22);
	ctx.closePath();
	ctx.fill();
	outline(ctx, 2);
	// Charge sparks when it is about to flash
	if (flash > 0.2) {
		ctx.strokeStyle = `rgba(245,200,58,${flash})`;
		ctx.lineWidth = 1.6;
		ctx.beginPath();
		ctx.moveTo(-30, -2);
		ctx.lineTo(-36, -8);
		ctx.lineTo(-31, -10);
		ctx.moveTo(30, 14);
		ctx.lineTo(36, 8);
		ctx.lineTo(31, 5);
		ctx.stroke();
	}
}

function drawKite(
	ctx: CanvasRenderingContext2D,
	state: BalloonState,
	hazard: Hazard,
	still: boolean
): void {
	const wave = still ? 0 : Math.sin(state.timeMs / 260 + hazard.phase) * 4;
	// The string, curving away below the kite
	ctx.strokeStyle = 'rgba(17,17,17,0.45)';
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.moveTo(0, 14);
	ctx.bezierCurveTo(-8, 26, 10 + wave, 36, 2 + wave, 52);
	ctx.stroke();
	// The tail with its bows
	ctx.strokeStyle = INK;
	ctx.beginPath();
	ctx.moveTo(0, 16);
	ctx.quadraticCurveTo(-6 + wave, 28, 4 + wave, 40);
	ctx.stroke();
	for (const [bx, by] of [
		[-3 + wave, 26],
		[2 + wave, 34]
	] as const) {
		ctx.fillStyle = YELLOW;
		ctx.beginPath();
		ctx.moveTo(bx, by);
		ctx.lineTo(bx - 4, by - 3);
		ctx.lineTo(bx - 4, by + 3);
		ctx.closePath();
		ctx.moveTo(bx, by);
		ctx.lineTo(bx + 4, by - 3);
		ctx.lineTo(bx + 4, by + 3);
		ctx.closePath();
		ctx.fill();
		outline(ctx, 1.2);
	}
	ctx.rotate(-0.2);
	// The diamond, four coloured panels
	ctx.fillStyle = RED;
	ctx.beginPath();
	ctx.moveTo(0, -18);
	ctx.lineTo(13, 0);
	ctx.lineTo(0, 18);
	ctx.lineTo(-13, 0);
	ctx.closePath();
	ctx.fill();
	outline(ctx);
	ctx.fillStyle = YELLOW;
	ctx.beginPath();
	ctx.moveTo(0, -18);
	ctx.lineTo(13, 0);
	ctx.lineTo(0, 0);
	ctx.closePath();
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(0, 18);
	ctx.lineTo(-13, 0);
	ctx.lineTo(0, 0);
	ctx.closePath();
	ctx.fill();
	// The spars
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.6;
	ctx.beginPath();
	ctx.moveTo(0, -18);
	ctx.lineTo(0, 18);
	ctx.moveTo(-13, 0);
	ctx.lineTo(13, 0);
	ctx.stroke();
}

function drawPuff(
	ctx: CanvasRenderingContext2D,
	state: BalloonState,
	puff: Puff,
	still: boolean
): void {
	if (puff.taken) return;
	const x = screenX(state, puff.x);
	if (x < -40 || x > WORLD_WIDTH + 40) return;
	const bob = still ? 0 : Math.sin(state.timeMs / 300 + puff.x) * 3;
	const y = puff.y + bob;

	const glow = radialGradient(ctx, x, y, 2, PUFF_RADIUS * 2.2, [
		[0, 'rgba(255,179,71,0.5)'],
		[1, 'rgba(255,179,71,0)']
	]);
	if (glow) {
		ctx.fillStyle = glow;
		ctx.beginPath();
		ctx.arc(x, y, PUFF_RADIUS * 2.2, 0, Math.PI * 2);
		ctx.fill();
	}
	// Little bubbles rising around the thermal
	ctx.fillStyle = 'rgba(255,255,255,0.6)';
	for (const [dx, dy, r] of [
		[-14, -8, 2.6],
		[12, -12, 2],
		[-9, 13, 1.8]
	] as const) {
		ctx.beginPath();
		ctx.arc(x + dx, y + dy - (still ? 0 : (state.timeMs / 90) % 6), r, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.fillStyle = '#ffb347';
	ctx.beginPath();
	ctx.arc(x, y, PUFF_RADIUS, 0, Math.PI * 2);
	ctx.fill();
	outline(ctx);
	ctx.fillStyle = YELLOW;
	ctx.beginPath();
	ctx.arc(x, y + 2, PUFF_RADIUS * 0.55, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = INK;
	ctx.font = `bold 11px ${DISPLAY_FONT}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText('+', x, y + 1);
}

function drawJet(
	ctx: CanvasRenderingContext2D,
	state: BalloonState,
	jet: Jet,
	still: boolean
): void {
	const { field } = state;
	const rows = jetRows(jet.layer, field);
	if (jet.ageMs < JET_WARN_MS) {
		// The warning: the whole layer blinks red and an arrow points in from the right
		const blink = still || Math.floor(jet.ageMs / 160) % 2 === 0;
		if (blink) {
			ctx.fillStyle = 'rgba(229,72,77,0.22)';
			ctx.fillRect(0, layerTop(jet.layer, field), WORLD_WIDTH, field.layerHeight);
			ctx.strokeStyle = 'rgba(229,72,77,0.7)';
			ctx.lineWidth = 2;
			ctx.setLineDash([8, 8]);
			ctx.beginPath();
			ctx.moveTo(0, layerTop(jet.layer, field) + 2);
			ctx.lineTo(WORLD_WIDTH, layerTop(jet.layer, field) + 2);
			ctx.moveTo(0, layerTop(jet.layer, field) + field.layerHeight - 2);
			ctx.lineTo(WORLD_WIDTH, layerTop(jet.layer, field) + field.layerHeight - 2);
			ctx.stroke();
			ctx.setLineDash([]);
		}
		for (const y of rows) {
			ctx.fillStyle = RED;
			ctx.beginPath();
			ctx.moveTo(WORLD_WIDTH - 40, y);
			ctx.lineTo(WORLD_WIDTH - 12, y - 14);
			ctx.lineTo(WORLD_WIDTH - 12, y + 14);
			ctx.closePath();
			ctx.fill();
			outline(ctx);
		}
		return;
	}
	for (const y of rows) drawJetAt(ctx, jet.x, y);
}

/** One jet flying west, its tail at x */
function drawJetAt(ctx: CanvasRenderingContext2D, tail: number, y: number): void {
	const nose = tail - JET_HALF_LENGTH * 2;
	// Speed lines behind it
	ctx.strokeStyle = 'rgba(255,255,255,0.8)';
	ctx.lineWidth = 3;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(tail + 8, y - 4);
	ctx.lineTo(tail + 40, y - 4);
	ctx.moveTo(tail + 14, y + 4);
	ctx.lineTo(tail + 50, y + 4);
	ctx.stroke();
	// The afterburner
	ctx.fillStyle = YELLOW;
	ctx.beginPath();
	ctx.moveTo(tail, y - 4);
	ctx.lineTo(tail + 16, y);
	ctx.lineTo(tail, y + 4);
	ctx.closePath();
	ctx.fill();
	// The fuselage
	ctx.fillStyle = '#9aa3b0';
	ctx.beginPath();
	ctx.moveTo(nose, y);
	ctx.quadraticCurveTo(nose + 18, y - 11, tail - 14, y - 9);
	ctx.lineTo(tail, y - 18);
	ctx.lineTo(tail, y + 4);
	ctx.lineTo(tail - 14, y + 9);
	ctx.quadraticCurveTo(nose + 18, y + 11, nose, y);
	ctx.closePath();
	ctx.fill();
	outline(ctx);
	// The swept wing
	ctx.fillStyle = '#6a7c9b';
	ctx.beginPath();
	ctx.moveTo(tail - 36, y);
	ctx.lineTo(tail - 22, y + 20);
	ctx.lineTo(tail - 14, y + 20);
	ctx.lineTo(tail - 20, y);
	ctx.closePath();
	ctx.fill();
	outline(ctx, 2);
	// The canopy
	ctx.fillStyle = YELLOW;
	ctx.beginPath();
	ctx.ellipse(nose + 20, y - 3, 7, 4, 0, 0, Math.PI * 2);
	ctx.fill();
	outline(ctx, 2);
}

function drawBalloon(ctx: CanvasRenderingContext2D, state: BalloonState, still: boolean): void {
	const blink =
		state.invulnerableMs > 0 && !still && Math.floor(state.invulnerableMs / 100) % 2 === 0;
	const x = BALLOON_X;
	const y = state.y;
	const R = BALLOON_RADIUS;
	const lean = still ? 0 : Math.sin(state.swing) * 14;
	const burning = isBurning(state);
	ctx.save();
	ctx.globalAlpha = blink ? 0.35 : 1;

	// Burner glow, then the flame itself
	if (burning) {
		const glow = radialGradient(ctx, x, y + R + 8, 3, 34, [
			[0, 'rgba(255,179,71,0.55)'],
			[1, 'rgba(255,179,71,0)']
		]);
		if (glow) {
			ctx.fillStyle = glow;
			ctx.beginPath();
			ctx.arc(x, y + R + 8, 34, 0, Math.PI * 2);
			ctx.fill();
		}
	}
	// The burner flame first, so the basket and envelope sit in front of it: it licks up from
	// the burner into the mouth of the envelope
	if (burning) {
		const flicker = still ? 0 : Math.sin(state.timeMs / 45) * 2;
		ctx.fillStyle = YELLOW;
		ctx.beginPath();
		ctx.moveTo(x - 5, y + R + 12);
		ctx.quadraticCurveTo(x - 4, y + R + 4, x, y + R - 3 - flicker);
		ctx.quadraticCurveTo(x + 4, y + R + 4, x + 5, y + R + 12);
		ctx.closePath();
		ctx.fill();
		outline(ctx, 2);
		ctx.fillStyle = RED;
		ctx.beginPath();
		ctx.moveTo(x - 2.5, y + R + 12);
		ctx.quadraticCurveTo(x - 2, y + R + 7, x, y + R + 1 - flicker * 0.6);
		ctx.quadraticCurveTo(x + 2, y + R + 7, x + 2.5, y + R + 12);
		ctx.closePath();
		ctx.fill();
		if (!still) {
			ctx.fillStyle = 'rgba(255,179,71,0.8)';
			for (let i = 0; i < 3; i++) {
				const rise = (state.timeMs / 8 + i * 29) % 8;
				ctx.beginPath();
				ctx.arc(
					x + Math.sin(i * 2.1 + state.timeMs / 200) * 5,
					y + R + 10 - rise,
					1.3,
					0,
					Math.PI * 2
				);
				ctx.fill();
			}
		}
	}
	// Ropes down to the basket
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(x - 12, y + R - 4);
	ctx.lineTo(x - 7 + lean, y + R + 12);
	ctx.moveTo(x + 12, y + R - 4);
	ctx.lineTo(x + 7 + lean, y + R + 12);
	ctx.stroke();
	// The basket, woven
	ctx.fillStyle = BROWN;
	ctx.beginPath();
	ctx.roundRect(x - 10 + lean, y + R + 12, 20, 12, 2);
	ctx.fill();
	outline(ctx, 2);
	ctx.strokeStyle = 'rgba(17,17,17,0.35)';
	ctx.lineWidth = 1;
	ctx.beginPath();
	for (let i = 1; i < 3; i++) {
		ctx.moveTo(x - 10 + lean, y + R + 12 + i * 4);
		ctx.lineTo(x + 10 + lean, y + R + 12 + i * 4);
	}
	ctx.stroke();
	ctx.fillStyle = '#b07a45';
	ctx.fillRect(x - 11 + lean, y + R + 11, 22, 3);
	// Instrument box, antenna and its blinking light
	ctx.fillStyle = SLATE;
	ctx.fillRect(x - 6 + lean, y + R + 7, 12, 5);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.4;
	ctx.beginPath();
	ctx.moveTo(x + lean, y + R + 7);
	ctx.lineTo(x + lean, y + R + 1);
	ctx.stroke();
	const lit = still || Math.floor(state.timeMs / 600) % 2 === 0;
	ctx.fillStyle = lit ? RED : 'rgba(229,72,77,0.3)';
	ctx.beginPath();
	ctx.arc(x + lean, y + R, 1.6, 0, Math.PI * 2);
	ctx.fill();
	// A pennant showing which way the wind blows
	const dir = state.wind < 0 ? -1 : 1;
	ctx.fillStyle = YELLOW;
	ctx.beginPath();
	ctx.moveTo(x + 10 + lean, y + R + 14);
	ctx.lineTo(x + 10 + lean + dir * 12, y + R + 17);
	ctx.lineTo(x + 10 + lean, y + R + 20);
	ctx.closePath();
	ctx.fill();
	outline(ctx, 1.4);

	// The envelope, with sewn gores and a highlight
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate((still ? 0 : state.swing) * 0.12);
	ctx.fillStyle = RED;
	ctx.beginPath();
	ctx.ellipse(0, 0, R * 0.92, R, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.save();
	ctx.clip();
	ctx.fillStyle = '#fdf1d8';
	for (const gx of [-12, 0, 12]) ctx.fillRect(gx - 3, -R, 6, R * 2);
	ctx.fillStyle = 'rgba(255,255,255,0.32)';
	ctx.beginPath();
	ctx.ellipse(-7, -7, 6, 9, -0.5, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = 'rgba(17,17,17,0.1)';
	ctx.fillRect(-R, 2, R * 2, 3);
	ctx.restore();
	ctx.beginPath();
	ctx.ellipse(0, 0, R * 0.92, R, 0, 0, Math.PI * 2);
	outline(ctx, 3);
	// A patch, because it has been up there a while
	ctx.fillStyle = '#fdf1d8';
	ctx.fillRect(6, -13, 6, 6);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.2;
	ctx.strokeRect(6, -13, 6, 6);
	// Sunglasses, because it is just a weather balloon
	ctx.fillStyle = INK;
	ctx.fillRect(-12, -6, 10, 6);
	ctx.fillRect(2, -6, 10, 6);
	ctx.fillRect(-3, -5, 6, 2);
	// And a content little smile
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.4;
	ctx.beginPath();
	ctx.arc(0, 2, 5, 0.15 * Math.PI, 0.85 * Math.PI);
	ctx.stroke();
	ctx.restore();
	ctx.restore();
}

function drawMissile(ctx: CanvasRenderingContext2D, state: BalloonState, still: boolean): void {
	const { x, y } = missilePosition(state);
	const angle = Math.atan2(state.y - (GROUND_Y + 6), BALLOON_X - (WORLD_WIDTH + 30));
	// The smoke trail behind it
	ctx.fillStyle = 'rgba(200,200,205,0.5)';
	for (let i = 1; i <= 5; i++) {
		const t = i / 6;
		const px = x - Math.cos(angle) * i * 13;
		const py = y - Math.sin(angle) * i * 13;
		ctx.beginPath();
		ctx.arc(px, py, 6 - t * 3, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(angle);
	const flame = still ? 0 : Math.sin(state.timeMs / 40) * 2;
	ctx.fillStyle = YELLOW;
	ctx.beginPath();
	ctx.moveTo(8, 0);
	ctx.lineTo(18 + flame, -3);
	ctx.lineTo(18 + flame, 3);
	ctx.closePath();
	ctx.fill();
	ctx.fillStyle = PAPER;
	ctx.beginPath();
	ctx.moveTo(-10, 0);
	ctx.lineTo(-5, -4);
	ctx.lineTo(8, -4);
	ctx.lineTo(8, 4);
	ctx.lineTo(-5, 4);
	ctx.closePath();
	ctx.fill();
	outline(ctx, 2);
	ctx.fillStyle = RED;
	ctx.fillRect(2, -6, 5, 3);
	ctx.fillRect(2, 3, 5, 3);
	ctx.restore();
}

function drawBurst(ctx: CanvasRenderingContext2D, x: number, y: number): void {
	ctx.fillStyle = YELLOW;
	ctx.beginPath();
	for (let i = 0; i < 16; i++) {
		const radius = i % 2 === 0 ? 40 : 20;
		const angle = (i / 16) * Math.PI * 2;
		ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
	}
	ctx.closePath();
	ctx.fill();
	outline(ctx, 3);
	ctx.fillStyle = RED;
	ctx.beginPath();
	ctx.arc(x, y, 12, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = PAPER;
	ctx.beginPath();
	ctx.arc(x - 3, y - 3, 3, 0, Math.PI * 2);
	ctx.fill();
}

function drawEffects(ctx: CanvasRenderingContext2D, effects: readonly Effect[]): void {
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	for (const effect of effects) {
		const t = effect.ageMs / effect.durationMs;
		ctx.save();
		ctx.globalAlpha = t < 0.75 ? 1 : Math.max(0, 1 - (t - 0.75) * 4);
		if (effect.kind === 'popup') {
			const rise = t * 26;
			ctx.font = `bold ${effect.big ? 22 : 16}px ${DISPLAY_FONT}`;
			ctx.lineWidth = 5;
			ctx.lineJoin = 'round';
			ctx.strokeStyle = INK;
			ctx.strokeText(effect.text, effect.x, effect.y - rise);
			ctx.fillStyle = PAPER;
			ctx.fillText(effect.text, effect.x, effect.y - rise);
		} else {
			ctx.font = `bold 14px ${DISPLAY_FONT}`;
			const width = ctx.measureText(effect.text).width + 20;
			const x = Math.min(WORLD_WIDTH - width / 2 - 6, Math.max(width / 2 + 6, effect.x));
			ctx.fillStyle = PAPER;
			ctx.beginPath();
			ctx.roundRect(x - width / 2, effect.y - 14, width, 28, 10);
			ctx.fill();
			outline(ctx, 2.5);
			// The tail pointing back at the balloon
			ctx.beginPath();
			ctx.moveTo(x - width / 2 + 6, effect.y + 12);
			ctx.lineTo(x - width / 2 - 2, effect.y + 20);
			ctx.lineTo(x - width / 2 + 16, effect.y + 13);
			ctx.closePath();
			ctx.fill();
			outline(ctx, 2);
			ctx.fillStyle = INK;
			ctx.fillText(effect.text, x, effect.y);
		}
		ctx.restore();
	}
}

/** Draws the whole scene; the context must already be scaled so that one unit is one world unit */
export function drawScene(
	ctx: CanvasRenderingContext2D,
	state: BalloonState,
	extras: SceneExtras = NO_EXTRAS
): void {
	const still = extras.reducedMotion;
	drawSky(ctx, state, still);
	drawCloudBanks(ctx, state, still);
	drawWind(ctx, state, still);
	drawHorizon(ctx, state);
	drawGround(ctx, state, still);
	drawBirds(ctx, state, still);
	for (const poi of state.course.pois) drawPoi(ctx, state, poi, still);
	for (const puff of state.course.puffs) drawPuff(ctx, state, puff, still);
	for (const hazard of state.course.hazards) {
		if (hazard.active) drawHazard(ctx, state, hazard, still);
	}
	for (const jet of state.jets) drawJet(ctx, state, jet, still);
	if (state.phase === 'fly') drawBalloon(ctx, state, still);
	else if (state.phase === 'finale') {
		drawBalloon(ctx, state, true);
		drawMissile(ctx, state, still);
	} else drawBurst(ctx, BALLOON_X, state.y);
	drawEffects(ctx, extras.effects);
}

/** Draws the final scene onto the shared score card, centred on the balloon */
export function drawScenePreview(
	ctx: CanvasRenderingContext2D,
	state: BalloonState,
	x: number,
	y: number,
	size: number
): void {
	// A taller field shows whole, a little smaller
	const scale = size / state.field.height;
	ctx.save();
	ctx.beginPath();
	ctx.rect(x, y, size, size);
	ctx.clip();
	ctx.fillStyle = SAND;
	ctx.fillRect(x, y, size, size);
	ctx.translate(x + size / 2 - BALLOON_X * scale, y - state.field.top * scale);
	ctx.scale(scale, scale);
	drawScene(ctx, state, NO_EXTRAS);
	ctx.restore();
}
