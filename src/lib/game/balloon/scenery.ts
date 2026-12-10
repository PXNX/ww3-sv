/*
 * The backdrop of Wandering Balloon: the sky wash and its sun, the cloud banks drifting in the
 * five wind layers, the parallax horizon (a mountain range, the prairie and a telephone line)
 * and a few ambient birds. It is purely decorative and drawn behind everything render.ts puts
 * on top. Every position is deterministic from the run seed and the track position, and the
 * whole backdrop freezes under reduced motion.
 */
import { GROUND_Y, LAYER_COUNT, TRACK_LENGTH, WORLD_WIDTH } from './config.js';
import { layerTop } from './field.js';
import { BROWN, hash, INK, PAPER, radialGradient, RED, verticalGradient, wrap } from './paint.js';
import type { BalloonState } from './state.js';

/** The sky is warmest at the horizon, where the cross-country haze sits */
const SKY_STOPS = [
	[0, '#6fa8da'],
	[0.5, '#a3c9e8'],
	[0.82, '#d5e4ef'],
	[1, '#f4e0b8']
] as const;

/** The sun and the glow around it */
const SUN_CORE = '#ffe9a3';
const SUN_RAY = 'rgba(245,200,58,0.5)';

export function drawSky(ctx: CanvasRenderingContext2D, state: BalloonState, still: boolean): void {
	const { field } = state;
	const sky = verticalGradient(ctx, field.top, GROUND_Y, SKY_STOPS);
	if (sky) {
		ctx.fillStyle = sky;
		ctx.fillRect(0, field.top, WORLD_WIDTH, GROUND_Y - field.top);
	} else {
		ctx.fillStyle = '#a3c9e8';
		ctx.fillRect(0, field.top, WORLD_WIDTH, GROUND_Y - field.top);
	}

	// The sun sits low in the east and drifts a little against the track
	const x = WORLD_WIDTH - 120 - (state.progress / TRACK_LENGTH) * 54;
	const y = field.top + Math.min(96, 58 + (GROUND_Y - field.top) * 0.08);
	const time = still ? 0 : state.timeMs / 1000;

	const glow = radialGradient(ctx, x, y, 10, 78, [
		[0, 'rgba(255,233,163,0.6)'],
		[1, 'rgba(255,233,163,0)']
	]);
	if (glow) {
		ctx.fillStyle = glow;
		ctx.beginPath();
		ctx.arc(x, y, 78, 0, Math.PI * 2);
		ctx.fill();
	}

	// Slow rays around the disc
	ctx.strokeStyle = SUN_RAY;
	ctx.lineWidth = 2;
	ctx.lineCap = 'round';
	for (let i = 0; i < 10; i++) {
		const angle = (i / 10) * Math.PI * 2 + time * 0.02;
		const inner = 23 + Math.sin(i * 3.1) * 3;
		const outer = inner + 9 + (i % 3) * 5;
		ctx.beginPath();
		ctx.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
		ctx.lineTo(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer);
		ctx.stroke();
	}

	ctx.fillStyle = SUN_CORE;
	ctx.beginPath();
	ctx.arc(x, y, 17, 0, Math.PI * 2);
	ctx.fill();
	ctx.strokeStyle = 'rgba(17,17,17,0.25)';
	ctx.lineWidth = 1.5;
	ctx.stroke();
	ctx.fillStyle = 'rgba(255,255,255,0.55)';
	ctx.beginPath();
	ctx.arc(x - 5, y - 6, 7, 0, Math.PI * 2);
	ctx.fill();
}

/**
 * One or two clouds per wind layer, drifting at a parallax factor of their own: thin cirrus high
 * up, fat cumulus low down. They wrap around a span wider than the screen, so the sky never
 * runs empty however long the run gets.
 */
export function drawCloudBanks(
	ctx: CanvasRenderingContext2D,
	state: BalloonState,
	still: boolean
): void {
	const { field } = state;
	const time = still ? 0 : state.timeMs / 1000;
	const span = WORLD_WIDTH + 200;
	for (let layer = 0; layer < LAYER_COUNT; layer++) {
		const count = layer < 2 ? 3 : 2;
		const factor = 0.12 + layer * 0.06;
		for (let k = 0; k < count; k++) {
			const x =
				wrap(hash(layer, k, 3) * span - state.progress * factor + time * (4 + layer * 2), span) -
				100;
			const y = layerTop(layer, field) + field.layerHeight * (0.18 + hash(layer, k, 5) * 0.58);
			const scale = 0.55 + hash(layer, k, 7) * 0.7;
			drawCloud(ctx, x, y, scale, layer);
		}
	}
}

function drawCloud(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	scale: number,
	layer: number
): void {
	if (layer <= 1) {
		// High cirrus: long, thin wisps
		ctx.fillStyle = 'rgba(255,255,255,0.4)';
		ctx.beginPath();
		ctx.ellipse(x, y, 60 * scale, 3.2 * scale, -0.03, 0, Math.PI * 2);
		ctx.ellipse(x + 26 * scale, y + 4 * scale, 34 * scale, 2.4 * scale, 0.04, 0, Math.PI * 2);
		ctx.fill();
		return;
	}
	// Lower cumulus: a flat base with rounded tops
	const w = (26 + layer * 5) * scale;
	const h = (9 + layer) * scale;
	ctx.fillStyle = 'rgba(255,255,255,0.75)';
	ctx.beginPath();
	ctx.roundRect(x - w, y - h * 0.4, w * 2, h, h * 0.5);
	ctx.ellipse(x - w * 0.45, y - h * 0.35, w * 0.5, h * 0.85, 0, 0, Math.PI * 2);
	ctx.ellipse(x + w * 0.1, y - h * 0.7, w * 0.55, h * 1.05, 0, 0, Math.PI * 2);
	ctx.ellipse(x + w * 0.6, y - h * 0.25, w * 0.42, h * 0.75, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = 'rgba(120,150,175,0.22)';
	ctx.beginPath();
	ctx.roundRect(x - w, y + h * 0.18, w * 2, h * 0.44, h * 0.22);
	ctx.fill();
}

/**
 * The horizon behind the ground strip: two mountain ranges at different parallaxes, the prairie
 * in front of them and the telephone line that follows the road east.
 */
export function drawHorizon(ctx: CanvasRenderingContext2D, state: BalloonState): void {
	const progress = state.progress;
	drawRidge(ctx, progress * 0.08, GROUND_Y + 3, 30, '#b9c9dc');
	drawRidge(ctx, progress * 0.16 + 420, GROUND_Y + 3, 20, '#9db4ca');

	// The prairie: a dusty band rolling along the horizon
	ctx.fillStyle = '#c8cf9b';
	ctx.beginPath();
	ctx.moveTo(0, GROUND_Y + 4);
	for (let x = 0; x <= WORLD_WIDTH + 10; x += 10) {
		const track = x + progress * 0.34;
		ctx.lineTo(x, GROUND_Y - 5 - Math.sin(track / 61) * 3 - Math.sin(track / 23) * 1.5);
	}
	ctx.lineTo(WORLD_WIDTH, GROUND_Y + 4);
	ctx.closePath();
	ctx.fill();
	ctx.fillStyle = 'rgba(94,140,74,0.5)';
	ctx.beginPath();
	ctx.moveTo(0, GROUND_Y + 4);
	for (let x = 0; x <= WORLD_WIDTH + 10; x += 10) {
		const track = x + progress * 0.5;
		ctx.lineTo(x, GROUND_Y + 1 - Math.sin(track / 37) * 2 - Math.sin(track / 15) * 1);
	}
	ctx.lineTo(WORLD_WIDTH, GROUND_Y + 4);
	ctx.closePath();
	ctx.fill();

	drawFarmBelt(ctx, progress);
	drawTelephoneLine(ctx, progress);
}

/** Tiny trees, barns and windmills along the prairie, a parallax step slower than the fields */
function drawFarmBelt(ctx: CanvasRenderingContext2D, progress: number): void {
	const span = WORLD_WIDTH + 160;
	const factor = 0.42;
	for (let i = 0; i < 6; i++) {
		const x = wrap(hash(i, 8, 2) * span - progress * factor, span) - 80;
		const y = GROUND_Y - 1;
		const kind = hash(i, 9, 4);
		if (kind < 0.4) {
			ctx.fillStyle = '#6f9a55';
			ctx.beginPath();
			ctx.arc(x, y - 7, 5, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = '#5a4a32';
			ctx.fillRect(x - 1, y - 4, 2, 4);
		} else if (kind < 0.7) {
			ctx.fillStyle = RED;
			ctx.fillRect(x - 4, y - 7, 8, 7);
			ctx.fillStyle = BROWN;
			ctx.beginPath();
			ctx.moveTo(x - 5, y - 7);
			ctx.lineTo(x, y - 11);
			ctx.lineTo(x + 5, y - 7);
			ctx.closePath();
			ctx.fill();
		} else {
			ctx.strokeStyle = INK;
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(x, y);
			ctx.lineTo(x, y - 10);
			ctx.stroke();
			ctx.fillStyle = PAPER;
			ctx.beginPath();
			ctx.arc(x, y - 12, 4, 0, Math.PI * 2);
			ctx.fill();
			ctx.strokeStyle = INK;
			ctx.stroke();
			ctx.beginPath();
			ctx.moveTo(x - 5, y - 12);
			ctx.lineTo(x + 5, y - 12);
			ctx.moveTo(x, y - 17);
			ctx.lineTo(x, y - 7);
			ctx.stroke();
		}
	}
}

/** One mountain silhouette, sampled as a rolling ridge that parallax-shifts with the track */
function drawRidge(
	ctx: CanvasRenderingContext2D,
	offset: number,
	baseY: number,
	amplitude: number,
	colour: string
): void {
	ctx.fillStyle = colour;
	ctx.beginPath();
	ctx.moveTo(0, baseY);
	for (let x = 0; x <= WORLD_WIDTH + 8; x += 8) {
		const track = x + offset;
		const height =
			amplitude *
			(0.42 +
				0.3 * Math.sin(track * 0.011) +
				0.18 * Math.sin(track * 0.027 + 2.1) +
				0.1 * Math.sin(track * 0.061 + 0.7));
		ctx.lineTo(x, baseY - Math.max(4, height));
	}
	ctx.lineTo(WORLD_WIDTH, baseY);
	ctx.closePath();
	ctx.fill();
}

/** Poles with sagging wires along the horizon, a classic cross-country sight */
function drawTelephoneLine(ctx: CanvasRenderingContext2D, progress: number): void {
	const spacing = 148;
	const shift = wrap(progress * 0.62, spacing);
	ctx.strokeStyle = 'rgba(17,17,17,0.45)';
	ctx.lineWidth = 1.6;
	ctx.lineCap = 'round';
	for (let i = -1; i < Math.ceil(WORLD_WIDTH / spacing) + 2; i++) {
		const x = i * spacing - shift;
		if (x < -spacing || x > WORLD_WIDTH + spacing) continue;
		const base = GROUND_Y + 1;
		const top = base - 24;
		ctx.beginPath();
		ctx.moveTo(x, base);
		ctx.lineTo(x, top);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(x - 7, top + 4);
		ctx.lineTo(x + 7, top + 4);
		ctx.stroke();
		// Wires to the next pole, sagging in the middle
		ctx.beginPath();
		for (const dy of [0, 4]) {
			ctx.moveTo(x - 6, top + 4 + dy);
			ctx.quadraticCurveTo(x + spacing / 2, top + 14 + dy, x + spacing - 6, top + 4 + dy);
		}
		ctx.stroke();
	}
}

/** A few far-off birds riding the same wind, flapping unless motion is reduced */
export function drawBirds(
	ctx: CanvasRenderingContext2D,
	state: BalloonState,
	still: boolean
): void {
	const time = still ? 0 : state.timeMs / 1000;
	const span = WORLD_WIDTH + 140;
	ctx.strokeStyle = 'rgba(17,17,17,0.35)';
	ctx.lineWidth = 1.6;
	ctx.lineCap = 'round';
	for (let i = 0; i < 4; i++) {
		const factor = 0.3 + i * 0.14;
		const x = wrap(hash(i, 2, 9) * span - state.progress * factor + time * (8 + i * 3), span) - 70;
		const y = 70 + hash(i, 4, 1) * (GROUND_Y - 160);
		const flap = still ? 0.4 : Math.abs(Math.sin(time * 4 + i * 1.7));
		const wing = 4 + flap * 3;
		ctx.beginPath();
		ctx.moveTo(x - 7, y);
		ctx.quadraticCurveTo(x - 3, y - wing, x, y);
		ctx.quadraticCurveTo(x + 3, y - wing, x + 7, y);
		ctx.stroke();
	}
}
