/*
 * The landscape of Run Comrade: a layered sunrise field in perspective. Everything behind the
 * course is drawn here in layers that slide at different speeds as the runner advances, so the
 * world feels deep without ever touching the simulation:
 *
 *   sky (sun, glow, clouds, birds)   -> barely moves
 *   far ridge, mid ridge             -> slow
 *   tree line, barn, windmill        -> a little faster
 *   power poles, fence               -> faster still
 *   the field, the dirt track       -> the course's own perspective
 *   foreground grass                -> fastest, framing the bottom edge
 *
 * The weather (dawn warmth, fog grey) tints every layer, and reduced motion freezes the things
 * that only move for their own sake (rays, birds, blades) while the course still scrolls.
 */
import {
	DIRT,
	GRASS_DARK,
	GREEN,
	INK,
	OLIVE,
	OLIVE_DARK,
	PAPER,
	YELLOW,
	drawGrassTuft,
	drawPebble,
	mixColor
} from './art';
import { cachedGradient } from '../gradients';
import { VIEW_AHEAD, WORLD_HEIGHT, WORLD_WIDTH } from './config';
import { HORIZON_Y, groundY, laneX, scaleAt } from './projection';
import type { RunState } from './state';

const W = WORLD_WIDTH;

/** A small deterministic hash to [0, 1), so scenery keeps its look while it scrolls */
function hash(a: number, b: number): number {
	let h = Math.imul(a | 0, 0x45d9f3b) ^ Math.imul((b + 7) | 0, 0x119de1f3);
	h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
	h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
	return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

function wrap(value: number, period: number): number {
	return ((value % period) + period) % period;
}

/** A smooth hill line: a periodic height function, shifted by a phase that follows the distance */
function ridgeY(x: number, phase: number, base: number, amp1: number, amp2: number): number {
	return (
		base -
		(Math.sin(x * 0.011 + phase) * 0.5 + 0.5) * amp1 -
		(Math.sin(x * 0.029 + phase * 1.7 + 2) * 0.5 + 0.5) * amp2
	);
}

function drawRidge(
	ctx: CanvasRenderingContext2D,
	phase: number,
	base: number,
	amp1: number,
	amp2: number,
	color: string
) {
	ctx.beginPath();
	ctx.moveTo(0, HORIZON_Y + 2);
	for (let x = 0; x <= W + 6; x += 6) ctx.lineTo(x, ridgeY(x, phase, base, amp1, amp2));
	ctx.lineTo(W, HORIZON_Y + 2);
	ctx.closePath();
	ctx.fillStyle = color;
	ctx.fill();
}

function drawCloud(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	s: number,
	color: string,
	alpha = 1
) {
	ctx.save();
	ctx.globalAlpha *= alpha;
	ctx.fillStyle = color;
	ctx.beginPath();
	ctx.ellipse(x, y, 26 * s, 10 * s, 0, 0, Math.PI * 2);
	ctx.ellipse(x - 17 * s, y + 2 * s, 14 * s, 7 * s, 0, 0, Math.PI * 2);
	ctx.ellipse(x + 19 * s, y + 2 * s, 15 * s, 8 * s, 0, 0, Math.PI * 2);
	ctx.ellipse(x + 2 * s, y - 6 * s, 14 * s, 9 * s, 0, 0, Math.PI * 2);
	ctx.fill();
	// A soft underside
	ctx.fillStyle = 'rgba(110, 120, 150, 0.12)';
	ctx.beginPath();
	ctx.ellipse(x, y + 5 * s, 24 * s, 4.5 * s, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawSky(ctx: CanvasRenderingContext2D, state: RunState, reducedMotion: boolean) {
	const { dawn, fog } = state.weather;
	const time = reducedMotion ? 0 : state.timeMs / 1000;
	const top = mixColor(mixColor('#5fb6e6', '#7b5a8f', dawn), '#7c8591', fog);
	const middle = mixColor(mixColor('#9fd9ec', '#e58aa8', dawn), '#9aa3ab', fog);
	const low = mixColor(mixColor('#eef2cf', '#ffc98a', dawn), '#b8bfc4', fog);
	const sky = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
	sky.addColorStop(0, top);
	sky.addColorStop(0.6, middle);
	sky.addColorStop(1, low);
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, W, HORIZON_Y + 1);

	// The sun: a warm glow, a disc and a slow halo of rays
	const sunX = W - 72;
	const sunY = 54 + dawn * (HORIZON_Y - 82);
	const sunR = 22 + dawn * 12;
	const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 4.4);
	glow.addColorStop(0, `rgba(255, 232, 160, ${0.6 - fog * 0.45})`);
	glow.addColorStop(0.5, `rgba(255, 210, 140, ${0.18 - fog * 0.12})`);
	glow.addColorStop(1, 'rgba(255, 210, 140, 0)');
	ctx.fillStyle = glow;
	ctx.fillRect(0, 0, W, HORIZON_Y);
	if (fog < 0.92) {
		ctx.save();
		ctx.globalAlpha = 1 - fog * 0.8;
		ctx.translate(sunX, sunY);
		ctx.rotate(time * 0.02);
		ctx.strokeStyle = mixColor(YELLOW, '#ff8f45', dawn);
		ctx.lineCap = 'round';
		for (let i = 0; i < 10; i++) {
			const angle = (i / 10) * Math.PI * 2;
			const inner = sunR + 6;
			const outer = inner + (i % 2 ? 7 : 13);
			ctx.globalAlpha = (1 - fog * 0.8) * (i % 2 ? 0.26 : 0.42);
			ctx.lineWidth = i % 2 ? 1.6 : 2.4;
			ctx.beginPath();
			ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
			ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
			ctx.stroke();
		}
		ctx.restore();
		ctx.beginPath();
		ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
		ctx.fillStyle = mixColor(YELLOW, '#ff8f45', dawn);
		ctx.fill();
		ctx.lineWidth = 3;
		ctx.strokeStyle = INK;
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(sunX - sunR * 0.3, sunY - sunR * 0.3, sunR * 0.34, 0, Math.PI * 2);
		ctx.fillStyle = 'rgba(255,255,255,0.3)';
		ctx.fill();
	}

	// Clouds drifting almost with the camera
	const tint = mixColor(mixColor(PAPER, '#ffd0c0', dawn), '#c3c8cc', fog);
	const drift = state.distance * 0.12;
	for (let i = 0; i < 5; i++) {
		const x = wrap(i * 112 + 30 - drift, 560);
		const y = 34 + hash(i, 2) * 42;
		const s = 0.7 + hash(i, 3) * 0.6;
		drawCloud(ctx, x, y, s, tint, 0.9 - fog * 0.3);
	}

	// Birds, a few slow beats of the wings
	const flap = Math.sin(time * 5.5);
	for (let i = 0; i < 3; i++) {
		const x = wrap(96 + i * 74 - state.distance * 0.32, 520);
		const y = 62 + hash(i, 9) * 40 + Math.sin(time * 0.8 + i) * 3;
		const s = 0.7 + hash(i, 4) * 0.5;
		ctx.save();
		ctx.translate(x, y);
		ctx.scale(s, s);
		ctx.strokeStyle = 'rgba(30, 34, 40, 0.55)';
		ctx.lineWidth = 1.4;
		ctx.lineCap = 'round';
		ctx.beginPath();
		ctx.moveTo(-7, 0);
		ctx.quadraticCurveTo(-3, -3 - flap * 2, 0, 0);
		ctx.quadraticCurveTo(3, -3 - flap * 2, 7, 0);
		ctx.stroke();
		ctx.restore();
	}
}

function drawHills(ctx: CanvasRenderingContext2D, state: RunState, reducedMotion: boolean) {
	const { dawn, fog } = state.weather;
	// Two soft ridges, the far one almost the color of the sky
	drawRidge(
		ctx,
		state.distance * 0.004,
		HORIZON_Y - 20,
		26,
		10,
		mixColor(mixColor('#b9c99a', '#c9a6a0', dawn), '#aab0b4', fog)
	);
	drawRidge(
		ctx,
		state.distance * 0.011,
		HORIZON_Y - 8,
		18,
		8,
		mixColor(mixColor('#9db27a', '#b08a86', dawn), '#93999e', fog)
	);

	// The tree line: small round and pointed canopies on the horizon
	const offset = state.distance * 0.9;
	const spacing = 18;
	const count = 26;
	const period = spacing * count;
	const treeColor = mixColor(mixColor('#7f9860', '#966f6b', dawn), '#7d848a', fog);
	for (let i = 0; i < count; i++) {
		const x = wrap(i * spacing - offset, period);
		if (x > W + 14) continue;
		const h = 6 + hash(i, 5) * 9;
		const kind = hash(i, 6);
		ctx.fillStyle = treeColor;
		if (kind > 0.5) {
			ctx.beginPath();
			ctx.moveTo(x, HORIZON_Y + 2);
			ctx.lineTo(x - h * 0.32, HORIZON_Y + 2);
			ctx.lineTo(x, HORIZON_Y + 2 - h);
			ctx.lineTo(x + h * 0.32, HORIZON_Y + 2);
			ctx.closePath();
			ctx.fill();
		} else {
			ctx.beginPath();
			ctx.arc(x, HORIZON_Y + 2 - h * 0.7, h * 0.42, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillRect(x - 0.7, HORIZON_Y + 2 - h * 0.5, 1.4, h * 0.5);
		}
		ctx.fillStyle = 'rgba(17,17,17,0.12)';
		ctx.fillRect(x - 0.8, HORIZON_Y + 1, 1.6, 2);
	}

	// A barn and a windmill far off in the field, passing by every so often
	const landmark = state.distance * 0.55;
	const barnX = wrap(210 - landmark, 900);
	if (barnX < W + 90) drawBarn(ctx, barnX, HORIZON_Y + 2, dawn);
	const millX = wrap(650 - landmark, 900);
	if (millX < W + 70) drawWindmill(ctx, millX, HORIZON_Y + 2, state, dawn, reducedMotion);

	// Power poles with sagging wires
	const poleOffset = state.distance * 1.6;
	const poleSpacing = 130;
	const poles = 4;
	const polePeriod = poleSpacing * poles;
	const wireColor = mixColor('#5a5248', '#6d5a5e', dawn);
	for (let i = 0; i < poles; i++) {
		const x = wrap(i * poleSpacing - poleOffset, polePeriod);
		if (x > W + 12) continue;
		ctx.strokeStyle = mixColor('#6d5a42', '#7a5a56', dawn);
		ctx.lineWidth = 1.6;
		ctx.beginPath();
		ctx.moveTo(x, HORIZON_Y + 3);
		ctx.lineTo(x, HORIZON_Y - 24);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(x - 6, HORIZON_Y - 20);
		ctx.lineTo(x + 6, HORIZON_Y - 20);
		ctx.stroke();
		// The wire to the next pole, sagging in the middle
		ctx.strokeStyle = wireColor;
		ctx.lineWidth = 0.9;
		ctx.beginPath();
		ctx.moveTo(x, HORIZON_Y - 21);
		ctx.quadraticCurveTo(x + poleSpacing / 2, HORIZON_Y - 14, x + poleSpacing, HORIZON_Y - 21);
		ctx.stroke();
	}
}

function drawBarn(ctx: CanvasRenderingContext2D, x: number, y: number, dawn: number) {
	const wall = mixColor('#b5563e', '#a04a52', dawn);
	const roof = mixColor('#5a3a30', '#4a3240', dawn);
	ctx.save();
	ctx.translate(x, y);
	ctx.fillStyle = 'rgba(0,0,0,0.12)';
	ctx.beginPath();
	ctx.ellipse(0, 0, 30, 3, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = wall;
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.rect(-14, -22, 28, 22);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = roof;
	ctx.beginPath();
	ctx.moveTo(-17, -22);
	ctx.lineTo(0, -34);
	ctx.lineTo(17, -22);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();
	// Doors and a little hay
	ctx.fillStyle = mixColor('#7a3f2c', '#6a3340', dawn);
	ctx.fillRect(-6, -14, 12, 14);
	ctx.strokeRect(-6, -14, 12, 14);
	ctx.strokeStyle = 'rgba(255,255,255,0.35)';
	ctx.beginPath();
	ctx.moveTo(-6, -14);
	ctx.lineTo(6, 0);
	ctx.moveTo(6, -14);
	ctx.lineTo(-6, 0);
	ctx.stroke();
	// A silo beside it
	ctx.fillStyle = '#9a9a8a';
	ctx.strokeStyle = INK;
	ctx.beginPath();
	ctx.roundRect(16, -26, 10, 26, 4);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = '#7a7a6a';
	ctx.beginPath();
	ctx.ellipse(21, -26, 5, 2.4, 0, Math.PI, 0);
	ctx.fill();
	ctx.restore();
}

function drawWindmill(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	state: RunState,
	dawn: number,
	reducedMotion: boolean
) {
	const time = reducedMotion ? 0 : state.timeMs / 1000;
	ctx.save();
	ctx.translate(x, y);
	ctx.fillStyle = mixColor('#c8b28a', '#c09a96', dawn);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.moveTo(-7, 0);
	ctx.lineTo(-3.5, -32);
	ctx.lineTo(3.5, -32);
	ctx.lineTo(7, 0);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();
	// The cap and the sails, turning slowly
	ctx.translate(0, -33);
	const angle = reducedMotion ? 0.6 : time * 0.7 + state.distance * 0.02;
	for (let i = 0; i < 4; i++) {
		ctx.save();
		ctx.rotate(angle + (i / 4) * Math.PI * 2);
		ctx.fillStyle = mixColor('#e6dcc0', '#e6c8c0', dawn);
		ctx.beginPath();
		ctx.rect(0, -1.5, 16, 3);
		ctx.fill();
		ctx.stroke();
		ctx.strokeStyle = 'rgba(17,17,17,0.35)';
		ctx.lineWidth = 0.7;
		for (let k = 4; k < 15; k += 3) {
			ctx.beginPath();
			ctx.moveTo(k, -1.5);
			ctx.lineTo(k, 1.5);
			ctx.stroke();
		}
		ctx.restore();
	}
	ctx.beginPath();
	ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
	ctx.fillStyle = INK;
	ctx.fill();
	ctx.restore();
}

function drawField(ctx: CanvasRenderingContext2D, state: RunState, reducedMotion: boolean) {
	const { dawn, fog } = state.weather;
	const time = reducedMotion ? 0 : state.timeMs / 1000;
	const field = ctx.createLinearGradient(0, HORIZON_Y, 0, WORLD_HEIGHT);
	field.addColorStop(0, mixColor(mixColor('#b4b765', '#c9a86d', dawn), '#a3a8a4', fog));
	field.addColorStop(0.55, mixColor(mixColor('#8fa44c', '#a89a58', dawn), '#8f958f', fog));
	field.addColorStop(1, mixColor(mixColor('#6f8638', '#7f7440', dawn), '#767c76', fog));
	ctx.fillStyle = field;
	ctx.fillRect(0, HORIZON_Y, W, WORLD_HEIGHT - HORIZON_Y);

	// A warm band right at the horizon, so the field melts into the sky
	ctx.fillStyle = `rgba(255, 236, 170, ${0.22 - fog * 0.12})`;
	ctx.fillRect(0, HORIZON_Y, W, 14);

	// Scrolling bands, so speed can be felt
	const BAND = 3;
	const startBand = Math.floor((state.distance - 4) / BAND);
	for (let band = startBand; band * BAND < state.distance + VIEW_AHEAD; band++) {
		if (band % 2 !== 0) continue;
		const near = groundY(band * BAND - state.distance);
		const far = groundY((band + 1) * BAND - state.distance);
		if (near < HORIZON_Y || far > WORLD_HEIGHT) continue;
		ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
		ctx.fillRect(0, far, W, near - far);
	}

	// The dirt track the three lanes run along
	const farAhead = VIEW_AHEAD;
	const nearAhead = -3.5;
	ctx.beginPath();
	ctx.moveTo(laneX(-0.5, farAhead), groundY(farAhead));
	ctx.lineTo(laneX(2.5, farAhead), groundY(farAhead));
	ctx.lineTo(laneX(2.5, nearAhead), groundY(nearAhead));
	ctx.lineTo(laneX(-0.5, nearAhead), groundY(nearAhead));
	ctx.closePath();
	ctx.fillStyle = DIRT;
	ctx.fill();
	// A shaded shoulder on both sides
	for (const side of [-0.5, 2.5]) {
		ctx.beginPath();
		ctx.moveTo(laneX(side, farAhead), groundY(farAhead));
		ctx.lineTo(laneX(side + (side < 1 ? -0.08 : 0.08), farAhead), groundY(farAhead));
		ctx.lineTo(laneX(side + (side < 1 ? -0.08 : 0.08), nearAhead), groundY(nearAhead));
		ctx.lineTo(laneX(side, nearAhead), groundY(nearAhead));
		ctx.closePath();
		ctx.fillStyle = 'rgba(80, 54, 24, 0.25)';
		ctx.fill();
	}
	// Furrows down the middle of each lane
	ctx.strokeStyle = 'rgba(90, 62, 28, 0.35)';
	for (const lane of [0, 1, 2]) {
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.moveTo(laneX(lane, farAhead), groundY(farAhead));
		ctx.lineTo(laneX(lane, nearAhead), groundY(nearAhead));
		ctx.stroke();
	}
	// Dashed lane dividers, running toward the camera
	ctx.strokeStyle = 'rgba(255, 236, 190, 0.5)';
	for (const border of [0.5, 1.5]) {
		for (let ahead = nearAhead; ahead < farAhead; ahead += 2.2) {
			if (Math.floor((ahead + state.distance) / 1.1) % 2 !== 0) continue;
			ctx.lineWidth = Math.max(1, 2.4 * scaleAt(ahead));
			ctx.beginPath();
			ctx.moveTo(laneX(border, ahead), groundY(ahead));
			ctx.lineTo(laneX(border, ahead + 1.1), groundY(ahead + 1.1));
			ctx.stroke();
		}
	}
	// Ruts and stones along the track
	for (let ahead = nearAhead; ahead < 30; ahead += 2.4) {
		const k = Math.floor((state.distance + ahead) / 2.4);
		const s = scaleAt(ahead);
		const y = groundY(ahead);
		for (const side of [-0.66, 2.66]) {
			const h = hash(k, side < 0 ? 11 : 17);
			const x = laneX(side + (h - 0.5) * 0.18, ahead);
			drawPebble(ctx, x, y, (1.6 + h * 2.2) * s, h > 0.5 ? '#9a9a8a' : '#8a7a5a');
			if (h > 0.62) {
				drawGrassTuft(ctx, x + (h - 0.5) * 8 * s, y + 1 * s, s * 0.55, Math.sin(time + k) * 0.6);
			}
		}
	}
}

function drawFence(ctx: CanvasRenderingContext2D, state: RunState) {
	const spacing = 26;
	const count = 20;
	const period = spacing * count;
	const offset = state.distance * 3.2;
	const y = HORIZON_Y + 4;
	ctx.strokeStyle = 'rgba(120, 92, 60, 0.7)';
	ctx.lineWidth = 1;
	for (let i = 0; i < count; i++) {
		const x = wrap(i * spacing - offset, period);
		if (x > W + 6) continue;
		ctx.beginPath();
		ctx.moveTo(x, y);
		ctx.lineTo(x, y - 9);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(x, y - 6);
		ctx.lineTo(x + spacing, y - 6);
		ctx.moveTo(x, y - 2.5);
		ctx.lineTo(x + spacing, y - 2.5);
		ctx.stroke();
	}
}

function drawForeground(ctx: CanvasRenderingContext2D, state: RunState, reducedMotion: boolean) {
	const time = reducedMotion ? 0 : state.timeMs / 1000;
	// Big grass tufts streaming past along the bottom edge
	const offset = state.distance * 13;
	const spacing = 58;
	const count = 10;
	const period = spacing * count;
	for (let i = 0; i < count; i++) {
		const x = wrap(i * spacing + 12 - offset, period);
		if (x > W + 40) continue;
		const h = hash(i, 21);
		drawGrassTuft(
			ctx,
			x,
			WORLD_HEIGHT + 4,
			1.3 + h * 0.7,
			Math.sin(time * 1.4 + i) * 0.8,
			h > 0.5 ? GREEN : GRASS_DARK
		);
	}
	// Two framing stalks at the very edges, leaning in over the field
	for (const side of [-1, 1]) {
		const x = side < 0 ? 12 : W - 12;
		ctx.save();
		ctx.translate(x, WORLD_HEIGHT);
		ctx.rotate(side * -0.16);
		ctx.strokeStyle = INK;
		ctx.lineWidth = 6;
		ctx.lineCap = 'round';
		ctx.beginPath();
		ctx.moveTo(0, 0);
		ctx.quadraticCurveTo(side * 6, -90, side * 2, -170);
		ctx.stroke();
		ctx.strokeStyle = OLIVE_DARK;
		ctx.lineWidth = 3.4;
		ctx.stroke();
		for (let leaf = 0; leaf < 3; leaf++) {
			const ly = -40 - leaf * 40;
			ctx.beginPath();
			ctx.ellipse(side * 9, ly, 16, 6, side * -0.6, 0, Math.PI * 2);
			ctx.fillStyle = leaf % 2 ? GREEN : OLIVE;
			ctx.fill();
			ctx.strokeStyle = INK;
			ctx.lineWidth = 1.4;
			ctx.stroke();
		}
		ctx.restore();
	}
	// Pollen and seeds hanging in the air
	for (let i = 0; i < 14; i++) {
		const x = wrap(i * 43 + state.distance * 2.2 - time * 8, W + 60) - 30;
		const y = 190 + hash(i, 31) * 300 + Math.sin(time * 0.9 + i) * 8;
		const a = 0.16 + hash(i, 32) * 0.18;
		ctx.beginPath();
		ctx.arc(x, y, 1 + hash(i, 33) * 1.6, 0, Math.PI * 2);
		ctx.fillStyle = `rgba(255, 244, 190, ${a})`;
		ctx.fill();
	}
	// A warm vignette in the corners keeps the eye on the runner
	const vignette = cachedGradient(ctx, `runcomrade:vignette:${W}x${WORLD_HEIGHT}`, (c) => {
		const g = c.createRadialGradient(W / 2, 330, 150, W / 2, 330, 380);
		g.addColorStop(0, 'rgba(0,0,0,0)');
		g.addColorStop(1, 'rgba(30, 20, 10, 0.16)');
		return g;
	});
	ctx.fillStyle = vignette;
	ctx.fillRect(0, HORIZON_Y, W, WORLD_HEIGHT - HORIZON_Y);
}

/** Draws every background layer of the scene, back to front */
export function drawLandscape(
	ctx: CanvasRenderingContext2D,
	state: RunState,
	reducedMotion = true
): void {
	drawSky(ctx, state, reducedMotion);
	drawHills(ctx, state, reducedMotion);
	drawField(ctx, state, reducedMotion);
	drawFence(ctx, state);
	drawForeground(ctx, state, reducedMotion);
}
