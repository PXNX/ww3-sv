/*
 * Canvas drawing for Spokesperson Whack, all in world units (see config.ts) and scaled by the
 * caller: the board's backdrop, a podium per cell, the figures popping up behind them, the
 * statement bubbles, short effects and the combo meter. Bloodless: bonked figures just see stars.
 * Every scene is layered by hand (no images): flat fills, ink outlines and a little warm light.
 */
import {
	CELL_HEIGHT,
	CELL_WIDTH,
	COLUMNS,
	FACT_CHECK_MS,
	FIELD_TOP,
	HOLE_COUNT,
	WORLD_HEIGHT,
	WORLD_WIDTH,
	isDecoy,
	type BoardId,
	type StatementCategory
} from './config';
import { cachedGradient } from '../gradients';
import { INK, PAPER, SAND, TIE_RED, YELLOW, drawFigure, type Pose } from './art';
import { holeBase, holeRect } from './layout';
import { comboActive, comboTimeLeft, currentMultiplier } from './scoring';
import { riseOf, type Mole, type WhackState } from './state';

const DISPLAY_FONT = "'Baloo 2', system-ui, sans-serif";
/** How far a figure sinks below its feet line when hidden (more than its height) */
const HIDE_DEPTH = 96;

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
	| { kind: 'bonk'; x: number; y: number; ageMs: number; durationMs: number }
	| { kind: 'ring'; x: number; y: number; ageMs: number; durationMs: number };

export interface SceneExtras {
	effects: readonly Effect[];
	/** Skip the flapping mouths and swaying banners */
	reducedMotion: boolean;
}

const NO_EXTRAS: SceneExtras = { effects: [], reducedMotion: true };

type Point = readonly [number, number];

function rect(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	fill: string
) {
	ctx.fillStyle = fill;
	ctx.fillRect(x, y, w, h);
}

function stroked(ctx: CanvasRenderingContext2D, fill: string, width = 2.5) {
	ctx.fillStyle = fill;
	ctx.fill();
	ctx.lineWidth = width;
	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';
	ctx.strokeStyle = INK;
	ctx.stroke();
}

function line(ctx: CanvasRenderingContext2D, a: Point, b: Point, width = 2.5, color = INK) {
	ctx.beginPath();
	ctx.moveTo(a[0], a[1]);
	ctx.lineTo(b[0], b[1]);
	ctx.lineWidth = width;
	ctx.lineCap = 'round';
	ctx.strokeStyle = color;
	ctx.stroke();
}

function ellipse(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	rx: number,
	ry: number,
	fill: string,
	width = 2.5
) {
	ctx.beginPath();
	ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
	ctx.fillStyle = fill;
	ctx.fill();
	if (width > 0) {
		ctx.lineWidth = width;
		ctx.strokeStyle = INK;
		ctx.stroke();
	}
}

function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
	ctx.beginPath();
	ctx.moveTo(x, y - r);
	ctx.lineTo(x + r * 0.7, y);
	ctx.lineTo(x, y + r);
	ctx.lineTo(x - r * 0.7, y);
	ctx.closePath();
	ctx.fill();
}

function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, points = 5) {
	ctx.beginPath();
	for (let i = 0; i < points * 2; i++) {
		const r = i % 2 === 0 ? radius : radius * 0.45;
		const angle = (Math.PI / points) * i - Math.PI / 2;
		const px = x + Math.cos(angle) * r;
		const py = y + Math.sin(angle) * r;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();
}

/** A soft three-lobed cloud */
function cloud(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	scale: number,
	fill = 'rgba(255, 248, 230, 0.7)'
) {
	ctx.fillStyle = fill;
	ctx.beginPath();
	ctx.ellipse(x, y, 24 * scale, 8 * scale, 0, 0, Math.PI * 2);
	ctx.ellipse(x - 12 * scale, y - 4 * scale, 12 * scale, 7 * scale, 0, 0, Math.PI * 2);
	ctx.ellipse(x + 10 * scale, y - 5 * scale, 14 * scale, 8 * scale, 0, 0, Math.PI * 2);
	ctx.fill();
}

/** A generic round patch with a chevron: a made-up emblem, not any real one */
function drawPatch(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
	ctx.beginPath();
	ctx.arc(x, y, r, 0, Math.PI * 2);
	stroked(ctx, color, 2.5);
	ctx.beginPath();
	ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
	ctx.lineWidth = 2;
	ctx.strokeStyle = PAPER;
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(x - r * 0.35, y + r * 0.2);
	ctx.lineTo(x, y - r * 0.25);
	ctx.lineTo(x + r * 0.35, y + r * 0.2);
	ctx.lineWidth = 3;
	ctx.lineCap = 'round';
	ctx.strokeStyle = PAPER;
	ctx.stroke();
}

/** A wall candle in its bracket, with a warm halo and a flickering flame */
function drawSconce(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	timeMs: number,
	calm: boolean
) {
	const glow = cachedGradient(ctx, `whack:sconce-glow:${x}:${y}`, (c) => {
		const g = c.createRadialGradient(x, y - 8, 2, x, y - 8, 30);
		g.addColorStop(0, 'rgba(255, 214, 120, 0.5)');
		g.addColorStop(1, 'rgba(255, 214, 120, 0)');
		return g;
	});
	ctx.fillStyle = glow;
	ctx.beginPath();
	ctx.arc(x, y - 8, 30, 0, Math.PI * 2);
	ctx.fill();
	// Bracket
	ctx.beginPath();
	ctx.moveTo(x, y + 12);
	ctx.quadraticCurveTo(x - 9, y + 8, x - 6, y - 2);
	ctx.lineWidth = 3;
	ctx.lineCap = 'round';
	ctx.strokeStyle = '#c9a227';
	ctx.stroke();
	// Candle
	ctx.beginPath();
	ctx.roundRect(x - 3, y - 10, 6, 15, 2);
	ctx.fillStyle = '#efe6d2';
	ctx.fill();
	ctx.lineWidth = 1.5;
	ctx.strokeStyle = INK;
	ctx.stroke();
	// Flame, a little taller and shorter as it gutters
	const flicker = calm ? 0 : Math.sin(timeMs / 90 + x) * 1.4;
	ctx.beginPath();
	ctx.moveTo(x, y - 23 - flicker);
	ctx.quadraticCurveTo(x + 4.5, y - 14, x, y - 9);
	ctx.quadraticCurveTo(x - 4.5, y - 14, x, y - 23 - flicker);
	ctx.fillStyle = '#ffb347';
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(x, y - 18 - flicker * 0.6);
	ctx.quadraticCurveTo(x + 2.2, y - 13, x, y - 10);
	ctx.quadraticCurveTo(x - 2.2, y - 13, x, y - 18 - flicker * 0.6);
	ctx.fillStyle = '#ffe9a8';
	ctx.fill();
}

function drawRegimeBackdrop(ctx: CanvasRenderingContext2D, timeMs: number, calm: boolean) {
	// Warm plaster wall with a damask pattern and a wooden wainscot
	rect(ctx, 0, 0, WORLD_WIDTH, FIELD_TOP, '#dccaa4');
	for (let x = 6; x < WORLD_WIDTH; x += 26)
		rect(ctx, x, 0, 2, FIELD_TOP, 'rgba(120, 90, 50, 0.10)');
	ctx.fillStyle = 'rgba(120, 90, 50, 0.14)';
	for (let row = 0; row < 5; row++) {
		for (let col = 0; col < 9; col++) {
			diamond(ctx, 14 + col * 42 + (row % 2) * 21, 16 + row * 27, 3);
		}
	}
	rect(ctx, 0, 126, WORLD_WIDTH, 30, '#a9763f');
	for (let x = 4; x < WORLD_WIDTH; x += 44) {
		ctx.strokeStyle = 'rgba(80, 50, 20, 0.25)';
		ctx.lineWidth = 2;
		ctx.strokeRect(x + 6, 130, 32, 22);
	}
	rect(ctx, 0, 156, WORLD_WIDTH, 6, '#6b4a2f');

	// Two spotlights sweeping down from the corners onto the stage
	for (const side of [0, 1]) {
		const x = side === 0 ? 26 : WORLD_WIDTH - 26;
		const gradient = cachedGradient(ctx, `whack:regime-spot:${side}:${x}:${FIELD_TOP}`, (c) => {
			const g = c.createLinearGradient(x, 0, side === 0 ? 190 : 170, FIELD_TOP);
			g.addColorStop(0, 'rgba(255, 244, 200, 0.30)');
			g.addColorStop(1, 'rgba(255, 244, 200, 0)');
			return g;
		});
		ctx.fillStyle = gradient;
		ctx.beginPath();
		ctx.moveTo(x - 6, 0);
		ctx.lineTo(x + 6, 0);
		ctx.lineTo(side === 0 ? 236 : 124, FIELD_TOP);
		ctx.lineTo(side === 0 ? 116 : 244, FIELD_TOP);
		ctx.closePath();
		ctx.fill();
	}

	// Heavy curtains with folds and gold tiebacks
	for (const side of [0, 1]) {
		const x = side === 0 ? 0 : WORLD_WIDTH - 62;
		ctx.beginPath();
		ctx.rect(x, 0, 62, FIELD_TOP);
		stroked(ctx, '#9b2d30', 3);
		for (let i = 1; i < 5; i++) {
			const fold = x + i * 12;
			rect(ctx, fold, 0, 4, FIELD_TOP, 'rgba(60, 0, 10, 0.28)');
			rect(ctx, fold + 4, 0, 2, FIELD_TOP, 'rgba(255, 180, 160, 0.12)');
		}
		ctx.beginPath();
		ctx.ellipse(side === 0 ? 62 : WORLD_WIDTH - 62, 96, 7, 20, 0, 0, Math.PI * 2);
		stroked(ctx, '#c9a227', 2.5);
	}

	// Scalloped valance across the top
	ctx.beginPath();
	ctx.moveTo(0, 0);
	ctx.lineTo(WORLD_WIDTH, 0);
	ctx.lineTo(WORLD_WIDTH, 18);
	for (let x = WORLD_WIDTH; x > 0; x -= 30) {
		ctx.quadraticCurveTo(x - 15, 34, x - 30, 18);
	}
	ctx.closePath();
	stroked(ctx, '#8f2329', 3);
	rect(ctx, 0, 0, WORLD_WIDTH, 7, '#c9a227');

	// The navy banner with a made-up patch, gently swaying
	const sway = calm ? 0 : Math.sin(timeMs / 700) * 2.5;
	ctx.beginPath();
	ctx.moveTo(104, 38);
	ctx.lineTo(256, 38);
	ctx.lineTo(256, 118 + sway);
	ctx.lineTo(180, 134 + sway * 0.5);
	ctx.lineTo(104, 118 - sway);
	ctx.closePath();
	stroked(ctx, '#22304f', 3);
	// Gold fringe along the bottom edge
	ctx.beginPath();
	ctx.moveTo(104, 118 - sway);
	ctx.lineTo(180, 134 + sway * 0.5);
	ctx.lineTo(256, 118 + sway);
	ctx.lineWidth = 3;
	ctx.strokeStyle = '#c9a227';
	ctx.stroke();
	for (let i = 0; i < 12; i++) {
		const t = i / 11;
		const fx = 104 + t * 152;
		const edge =
			t < 0.5
				? 118 - sway + t * 2 * (16 + sway * 1.5)
				: 134 + sway * 0.5 + (t - 0.5) * 2 * (-16 + sway * 0.5);
		line(ctx, [fx, edge], [fx, edge + 6], 1.5, '#c9a227');
	}
	drawPatch(ctx, 180, 74, 24, '#c9a227');
	rect(ctx, 92, 32, 176, 7, '#6b4a2f');

	// Candles on the wall between the curtains and the banner
	drawSconce(ctx, 74, 76, timeMs, calm);
	drawSconce(ctx, 286, 76, timeMs, calm);

	// Carpeted floor with gold rows
	rect(ctx, 0, FIELD_TOP, WORLD_WIDTH, WORLD_HEIGHT - FIELD_TOP, '#7d2a33');
	for (let row = 0; row < 3; row++)
		rect(ctx, 0, FIELD_TOP + row * CELL_HEIGHT, WORLD_WIDTH, 3, 'rgba(201, 162, 39, 0.55)');
	for (let x = 16; x < WORLD_WIDTH; x += 48)
		rect(ctx, x, FIELD_TOP + 10, 2, WORLD_HEIGHT - FIELD_TOP - 10, 'rgba(60, 0, 10, 0.18)');
}

function drawMilitantBackdrop(ctx: CanvasRenderingContext2D, timeMs: number, calm: boolean) {
	// Dusty dusk with hills, camouflage netting and a plain two-tone banner
	const sky = cachedGradient(ctx, `whack:militant-sky:${FIELD_TOP}`, (c) => {
		const g = c.createLinearGradient(0, 0, 0, FIELD_TOP);
		g.addColorStop(0, '#e6a86b');
		g.addColorStop(0.55, '#f0c286');
		g.addColorStop(1, '#f4dfae');
		return g;
	});
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, WORLD_WIDTH, FIELD_TOP);

	// The low sun and its halo
	ctx.beginPath();
	ctx.arc(250, 86, 38, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(255, 236, 180, 0.35)';
	ctx.fill();
	ctx.beginPath();
	ctx.arc(250, 86, 20, 0, Math.PI * 2);
	ctx.fillStyle = '#fbe9b9';
	ctx.fill();

	// Clouds drifting with the run time
	const drift = calm ? 0 : (timeMs / 1000) * 5;
	cloud(ctx, ((30 + drift) % 420) - 40, 34, 1);
	cloud(ctx, ((200 + drift * 0.7) % 420) - 40, 58, 0.75);
	cloud(ctx, ((320 + drift * 0.5) % 420) - 40, 22, 0.6);

	// Two birds, wings flapping
	const flap = calm ? 0 : Math.sin(timeMs / 240) * 1.5;
	for (const [bx, by] of [
		[96, 52],
		[120, 44]
	] as const) {
		ctx.beginPath();
		ctx.moveTo(bx - 5, by);
		ctx.quadraticCurveTo(bx - 2, by - 3 - flap, bx, by);
		ctx.quadraticCurveTo(bx + 2, by - 3 - flap, bx + 5, by);
		ctx.strokeStyle = 'rgba(60, 40, 20, 0.55)';
		ctx.lineWidth = 1.5;
		ctx.stroke();
	}

	// Two layers of hills
	ctx.beginPath();
	ctx.moveTo(0, FIELD_TOP);
	ctx.lineTo(0, 112);
	ctx.quadraticCurveTo(70, 68, 140, 114);
	ctx.quadraticCurveTo(220, 152, 290, 100);
	ctx.quadraticCurveTo(330, 82, 360, 102);
	ctx.lineTo(WORLD_WIDTH, FIELD_TOP);
	ctx.closePath();
	ctx.fillStyle = '#b58a5a';
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(0, FIELD_TOP);
	ctx.lineTo(0, 138);
	ctx.quadraticCurveTo(80, 108, 170, 140);
	ctx.quadraticCurveTo(250, 166, 360, 132);
	ctx.lineTo(WORLD_WIDTH, FIELD_TOP);
	ctx.closePath();
	ctx.fillStyle = '#9c7448';
	ctx.fill();

	// Camouflage net across the top, held up by two poles
	ctx.beginPath();
	ctx.moveTo(0, 0);
	ctx.lineTo(WORLD_WIDTH, 0);
	ctx.lineTo(WORLD_WIDTH, 38);
	for (let x = WORLD_WIDTH; x >= 0; x -= 40) {
		ctx.quadraticCurveTo(x - 20, 60, x - 40, 38);
	}
	ctx.closePath();
	stroked(ctx, '#6f7d55', 3);
	ctx.strokeStyle = 'rgba(45, 60, 30, 0.35)';
	ctx.lineWidth = 1;
	for (let x = -20; x < WORLD_WIDTH + 20; x += 20) {
		ctx.beginPath();
		ctx.moveTo(x, 0);
		ctx.lineTo(x + 18, 46);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(x + 20, 0);
		ctx.lineTo(x + 2, 46);
		ctx.stroke();
	}
	for (const [x, y, w] of [
		[40, 14, 26],
		[120, 28, 20],
		[200, 12, 30],
		[290, 26, 24],
		[330, 10, 16]
	]) {
		ctx.beginPath();
		ctx.ellipse(x, y, w, w * 0.4, 0.3, 0, Math.PI * 2);
		ctx.fillStyle = '#4b5a36';
		ctx.fill();
	}
	for (const x of [16, WORLD_WIDTH - 16]) rect(ctx, x - 3, 40, 6, FIELD_TOP - 40, '#5a432c');

	// A dark banner with a made-up patch, waving gently
	const wave = calm ? 0 : Math.sin(timeMs / 500) * 3;
	rect(ctx, 96, 52, 4, 94, '#5a432c');
	ctx.beginPath();
	ctx.moveTo(100, 56);
	ctx.quadraticCurveTo(140, 50 + wave, 180, 58);
	ctx.lineTo(180, 100);
	ctx.quadraticCurveTo(140, 92 - wave, 100, 100);
	ctx.closePath();
	stroked(ctx, '#2b2b2b', 2.5);
	drawPatch(ctx, 140, 77, 12, '#7a1f2b');

	// A tent on the left with a little pennant
	ctx.beginPath();
	ctx.moveTo(28, 150);
	ctx.lineTo(74, 92);
	ctx.lineTo(120, 150);
	ctx.closePath();
	stroked(ctx, '#8a7a4f', 2.5);
	ctx.beginPath();
	ctx.moveTo(62, 150);
	ctx.lineTo(74, 112);
	ctx.lineTo(86, 150);
	ctx.closePath();
	ctx.fillStyle = '#4b4230';
	ctx.fill();
	line(ctx, [74, 92], [74, 74], 2.5, '#5a432c');
	ctx.beginPath();
	ctx.moveTo(74, 74);
	ctx.quadraticCurveTo(84, 72 + wave, 92, 78);
	ctx.lineTo(74, 82);
	ctx.closePath();
	stroked(ctx, '#7a1f2b', 1.8);

	// A radio mast on the right with a dish and a blinking light
	line(ctx, [318, 150], [318, 66], 2.5, '#4b4230');
	line(ctx, [318, 76], [296, 92], 1.5, '#4b4230');
	line(ctx, [318, 76], [340, 92], 1.5, '#4b4230');
	ctx.beginPath();
	ctx.ellipse(306, 88, 10, 5, -0.5, 0, Math.PI * 2);
	stroked(ctx, '#c9c2a8', 2);
	const lit = calm || Math.floor(timeMs / 600) % 2 === 0;
	ctx.beginPath();
	ctx.arc(318, 62, 3, 0, Math.PI * 2);
	ctx.fillStyle = lit ? TIE_RED : '#7a1f2b';
	ctx.fill();
	if (lit) {
		const glow = cachedGradient(ctx, 'whack:mast-glow:318:62:12', (c) => {
			const g = c.createRadialGradient(318, 62, 1, 318, 62, 12);
			g.addColorStop(0, 'rgba(229, 72, 77, 0.55)');
			g.addColorStop(1, 'rgba(229, 72, 77, 0)');
			return g;
		});
		ctx.fillStyle = glow;
		ctx.beginPath();
		ctx.arc(318, 62, 12, 0, Math.PI * 2);
		ctx.fill();
	}

	// A ridge of sandbags where the stage meets the hills
	for (let i = 0; i < 8; i++) {
		const x = 10 + i * 46;
		const y = FIELD_TOP - 6 + (i % 2) * 3;
		ellipse(ctx, x, y, 24, 10, '#c9b27c', 2);
		line(ctx, [x - 12, y], [x + 12, y], 1.2, 'rgba(80, 60, 30, 0.5)');
	}

	// Dust motes floating in the evening light
	ctx.fillStyle = 'rgba(255, 244, 214, 0.5)';
	for (let i = 0; i < 12; i++) {
		const x = (i * 83 + (calm ? 0 : timeMs / 60)) % WORLD_WIDTH;
		const y = 40 + ((i * 47) % 110);
		ctx.beginPath();
		ctx.arc(x, y, 1 + (i % 2), 0, Math.PI * 2);
		ctx.fill();
	}

	// Dirt ground with pebbles and grass tufts
	rect(ctx, 0, FIELD_TOP, WORLD_WIDTH, WORLD_HEIGHT - FIELD_TOP, '#a58a63');
	ctx.fillStyle = 'rgba(80, 55, 30, 0.35)';
	for (let i = 0; i < 40; i++) {
		const x = (i * 97) % WORLD_WIDTH;
		const y = FIELD_TOP + ((i * 53) % (WORLD_HEIGHT - FIELD_TOP));
		ctx.beginPath();
		ctx.ellipse(x, y, 4 + (i % 3), 2 + (i % 2), 0, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.strokeStyle = 'rgba(90, 110, 50, 0.55)';
	ctx.lineWidth = 1.4;
	ctx.lineCap = 'round';
	for (let i = 0; i < 14; i++) {
		const x = 12 + ((i * 61) % (WORLD_WIDTH - 24));
		const y = FIELD_TOP + 20 + ((i * 89) % (WORLD_HEIGHT - FIELD_TOP - 30));
		ctx.beginPath();
		ctx.moveTo(x, y);
		ctx.lineTo(x - 3, y - 6);
		ctx.moveTo(x, y);
		ctx.lineTo(x + 1, y - 7);
		ctx.moveTo(x, y);
		ctx.lineTo(x + 4, y - 5);
		ctx.stroke();
	}
}

function drawDome(
	ctx: CanvasRenderingContext2D,
	x: number,
	baseY: number,
	size: number,
	color: string
) {
	// A tower with windows under an onion dome and a star finial
	const width = size * 0.7;
	const top = baseY - size * 0.9;
	rect(ctx, x - width / 2, top, width, size * 0.9, '#efe6d2');
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5;
	ctx.strokeRect(x - width / 2, top, width, size * 0.9);
	ctx.fillStyle = '#b9ae95';
	for (let i = 0; i < 2; i++) {
		ctx.beginPath();
		ctx.roundRect(x - 4, top + 12 + i * 15, 8, 9, 4);
		ctx.fill();
	}
	ctx.beginPath();
	ctx.moveTo(x - size * 0.5, top);
	ctx.bezierCurveTo(
		x - size * 0.6,
		top - size * 0.55,
		x - size * 0.1,
		top - size * 0.75,
		x,
		top - size * 1.25
	);
	ctx.bezierCurveTo(
		x + size * 0.1,
		top - size * 0.75,
		x + size * 0.6,
		top - size * 0.55,
		x + size * 0.5,
		top
	);
	ctx.closePath();
	stroked(ctx, color, 2.5);
	// A highlight down one side of the dome
	ctx.beginPath();
	ctx.moveTo(x - size * 0.32, top - size * 0.08);
	ctx.bezierCurveTo(
		x - size * 0.38,
		top - size * 0.5,
		x - size * 0.06,
		top - size * 0.68,
		x,
		top - size * 1.05
	);
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
	ctx.lineWidth = 2.5;
	ctx.stroke();
	// Mast and star
	line(ctx, [x, top - size * 1.25], [x, top - size * 1.6], 2.5);
	starPath(ctx, x, top - size * 1.68, 4.5);
	ctx.fillStyle = '#c9a227';
	ctx.fill();
	ctx.lineWidth = 1.2;
	ctx.strokeStyle = INK;
	ctx.stroke();
}

function drawClock(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, timeMs: number) {
	ctx.beginPath();
	ctx.arc(x, y, r, 0, Math.PI * 2);
	stroked(ctx, '#f4ecd8', 2);
	for (let i = 0; i < 12; i++) {
		const angle = (Math.PI / 6) * i;
		line(
			ctx,
			[x + Math.cos(angle) * (r - 3), y + Math.sin(angle) * (r - 3)],
			[x + Math.cos(angle) * (r - 1.5), y + Math.sin(angle) * (r - 1.5)],
			1,
			'#5a432c'
		);
	}
	// The minute hand hurries, the hour hand crawls
	const minute = ((timeMs / 1000) % 60) / 60;
	const hour = ((timeMs / 60000) % 12) / 12;
	for (const [t, length, width] of [
		[hour, r * 0.45, 2],
		[minute, r * 0.7, 1.4]
	] as const) {
		const angle = t * Math.PI * 2 - Math.PI / 2;
		line(
			ctx,
			[x, y],
			[x + Math.cos(angle) * length, y + Math.sin(angle) * length],
			width,
			'#3b2a20'
		);
	}
	ctx.beginPath();
	ctx.arc(x, y, 1.6, 0, Math.PI * 2);
	ctx.fillStyle = '#3b2a20';
	ctx.fill();
}

function drawKremlinBackdrop(ctx: CanvasRenderingContext2D, timeMs: number, calm: boolean) {
	// Cold sky, onion-domed towers and a crenellated red brick wall
	const sky = cachedGradient(ctx, `whack:kremlin-sky:${FIELD_TOP}`, (c) => {
		const g = c.createLinearGradient(0, 0, 0, FIELD_TOP);
		g.addColorStop(0, '#9fc3dc');
		g.addColorStop(1, '#e3eef5');
		return g;
	});
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, WORLD_WIDTH, FIELD_TOP);

	const drift = calm ? 0 : (timeMs / 1000) * 3;
	cloud(ctx, ((60 + drift) % 420) - 40, 26, 0.9, 'rgba(255, 255, 255, 0.65)');
	cloud(ctx, ((250 + drift * 0.6) % 420) - 40, 48, 0.7, 'rgba(255, 255, 255, 0.5)');

	drawDome(ctx, 62, 118, 40, '#c9a227');
	drawDome(ctx, 180, 118, 56, '#2e8b7a');
	drawDome(ctx, 298, 118, 40, '#c9a227');
	drawClock(ctx, 180, 96, 9, timeMs);

	const wallTop = 104;
	rect(ctx, 0, wallTop, WORLD_WIDTH, FIELD_TOP - wallTop, '#a8362d');
	for (let x = 0; x < WORLD_WIDTH; x += 30) {
		ctx.beginPath();
		ctx.rect(x + 3, wallTop - 14, 24, 16);
		stroked(ctx, '#a8362d', 2.5);
	}
	ctx.strokeStyle = '#7e231c';
	ctx.lineWidth = 1.5;
	for (let y = wallTop + 8; y < FIELD_TOP; y += 10) {
		ctx.beginPath();
		ctx.moveTo(0, y);
		ctx.lineTo(WORLD_WIDTH, y);
		ctx.stroke();
		const offset = ((y - wallTop) / 10) % 2 === 0 ? 0 : 14;
		for (let x = offset; x < WORLD_WIDTH; x += 28) {
			ctx.beginPath();
			ctx.moveTo(x, y);
			ctx.lineTo(x, y + 10);
			ctx.stroke();
		}
	}
	rect(ctx, 0, FIELD_TOP - 6, WORLD_WIDTH, 6, '#5a1a14');

	// Two red banners on the wall
	for (const x of [96, 264]) {
		ctx.beginPath();
		ctx.moveTo(x - 14, wallTop + 2);
		ctx.lineTo(x + 14, wallTop + 2);
		ctx.lineTo(x + 14, wallTop + 34);
		ctx.lineTo(x, wallTop + 44);
		ctx.lineTo(x - 14, wallTop + 34);
		ctx.closePath();
		stroked(ctx, '#9b2d30', 2);
		starPath(ctx, x, wallTop + 18, 6);
		ctx.fillStyle = '#c9a227';
		ctx.fill();
		ctx.lineWidth = 1.2;
		ctx.strokeStyle = INK;
		ctx.stroke();
	}

	// Marble hall floor, checkered per cell, with a red carpet down the middle
	for (let hole = 0; hole < HOLE_COUNT; hole++) {
		const cell = holeRect(hole);
		const light = (Math.floor(hole / COLUMNS) + (hole % COLUMNS)) % 2 === 0;
		rect(ctx, cell.x, cell.y, cell.width, cell.height, light ? '#d6cfc0' : '#aaa291');
	}
	const carpetX = CELL_WIDTH + 26;
	rect(ctx, carpetX, FIELD_TOP, CELL_WIDTH - 52, WORLD_HEIGHT - FIELD_TOP, '#8f2329');
	rect(ctx, carpetX + 4, FIELD_TOP, CELL_WIDTH - 60, WORLD_HEIGHT - FIELD_TOP, '#a8362d');
	rect(ctx, carpetX, FIELD_TOP, 2, WORLD_HEIGHT - FIELD_TOP, '#c9a227');
	rect(ctx, carpetX + CELL_WIDTH - 54, FIELD_TOP, 2, WORLD_HEIGHT - FIELD_TOP, '#c9a227');
	// A sheen across the marble
	const sheen = cachedGradient(
		ctx,
		`whack:kremlin-sheen:${FIELD_TOP}:${WORLD_WIDTH}x${WORLD_HEIGHT}`,
		(c) => {
			const g = c.createLinearGradient(0, FIELD_TOP, WORLD_WIDTH, WORLD_HEIGHT);
			g.addColorStop(0, 'rgba(255, 255, 255, 0)');
			g.addColorStop(0.5, 'rgba(255, 255, 255, 0.12)');
			g.addColorStop(1, 'rgba(255, 255, 255, 0)');
			return g;
		}
	);
	ctx.fillStyle = sheen;
	ctx.fillRect(0, FIELD_TOP, WORLD_WIDTH, WORLD_HEIGHT - FIELD_TOP);
}

function drawBackdrop(
	ctx: CanvasRenderingContext2D,
	board: BoardId,
	timeMs: number,
	calm: boolean
) {
	switch (board) {
		case 'regime':
			drawRegimeBackdrop(ctx, timeMs, calm);
			break;
		case 'militant':
			drawMilitantBackdrop(ctx, timeMs, calm);
			break;
		case 'kremlin':
			drawKremlinBackdrop(ctx, timeMs, calm);
			break;
	}
}

/** A microphone on a short stand, drawn in the podium's local space */
function drawMicrophone(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	tilt: number,
	length: number
) {
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(tilt);
	line(ctx, [0, 0], [0, -length], 2.2, '#33363b');
	ellipse(ctx, 0, -length - 3, 3.4, 4.6, '#33363b', 1.6);
	ctx.beginPath();
	ctx.arc(-1, -length - 4, 1.1, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
	ctx.fill();
	ctx.restore();
}

/** A little cream name plate with a scribble on it */
function drawNameplate(ctx: CanvasRenderingContext2D, x: number, y: number, width: number) {
	ctx.beginPath();
	ctx.roundRect(x, y, width, 7, 2);
	stroked(ctx, '#e9dfc4', 1.5);
	ctx.fillStyle = 'rgba(17, 17, 17, 0.55)';
	ctx.fillRect(x + 5, y + 3, width - 10, 1.4);
}

/** The front of one podium, drawn over the figure's lower part; the feet line is the origin */
function drawPodiumFront(ctx: CanvasRenderingContext2D, board: BoardId) {
	switch (board) {
		case 'regime':
			// A wooden lectern with a gold stripe, two microphones and a name plate
			ctx.beginPath();
			ctx.moveTo(-42, -2);
			ctx.lineTo(42, -2);
			ctx.lineTo(36, 24);
			ctx.lineTo(-36, 24);
			ctx.closePath();
			stroked(ctx, '#8a5a36', 2.5);
			rect(ctx, -39, 8, 78, 4, '#c9a227');
			for (let x = -32; x < 32; x += 11) rect(ctx, x, 13, 1, 8, 'rgba(60, 30, 10, 0.25)');
			ctx.beginPath();
			ctx.roundRect(-48, -9, 96, 9, 3);
			stroked(ctx, '#b07b4a', 2.5);
			drawNameplate(ctx, -16, 1, 32);
			drawMicrophone(ctx, -12, -9, -0.2, 23);
			drawMicrophone(ctx, 11, -9, 0.16, 19);
			break;
		case 'militant':
			// A low wall of sandbags with a field radio on top
			for (const [x, y, w] of [
				[-27, 2, 26],
				[27, 2, 26],
				[0, 16, 28]
			]) {
				ctx.beginPath();
				ctx.ellipse(x, y, w, 12, 0, 0, Math.PI * 2);
				stroked(ctx, '#c9b27c', 2.5);
				ctx.beginPath();
				ctx.moveTo(x - w * 0.5, y);
				ctx.lineTo(x + w * 0.5, y);
				ctx.lineWidth = 1.5;
				ctx.strokeStyle = 'rgba(80, 60, 30, 0.6)';
				ctx.stroke();
			}
			ctx.beginPath();
			ctx.roundRect(6, -8, 26, 18, 3);
			stroked(ctx, '#5b6b4a', 2);
			ellipse(ctx, 12, 0, 3, 3, '#c9c2a8', 1.2);
			line(ctx, [14, -4], [24, -4], 1.2, '#c9c2a8');
			line(ctx, [26, -8], [32, -30], 1.8, '#3b3a30');
			break;
		case 'kremlin':
			// A long dark desk with gold trim, a desk microphone and a name plate
			ctx.beginPath();
			ctx.roundRect(-50, -8, 100, 32, 4);
			stroked(ctx, '#6e2a2a', 2.5);
			rect(ctx, -48, -6, 96, 5, '#c9a227');
			drawNameplate(ctx, -18, 6, 36);
			drawMicrophone(ctx, 0, -8, 0, 17);
			// A small brass lamp with a green shade
			ctx.beginPath();
			ctx.arc(-34, -8, 3, 0, Math.PI * 2);
			stroked(ctx, '#c9a227', 1.5);
			ctx.beginPath();
			ctx.roundRect(-44, -22, 20, 9, 4);
			stroked(ctx, '#3f6f4f', 1.8);
			ctx.fillStyle = 'rgba(255, 236, 160, 0.5)';
			ctx.beginPath();
			ctx.moveTo(-40, -13);
			ctx.lineTo(-28, -13);
			ctx.lineTo(-24, -6);
			ctx.lineTo(-44, -6);
			ctx.closePath();
			ctx.fill();
			break;
	}
}

function poseFor(mole: Mole, timeMs: number, calm: boolean): Pose {
	return {
		seconds: timeMs / 1000,
		calm,
		phase: mole.id * 1.7,
		talking: !isDecoy(mole.kind) && mole.phase === 'up',
		dazed: mole.phase === 'whacked',
		variant: mole.id
	};
}

function drawMole(
	ctx: CanvasRenderingContext2D,
	board: BoardId,
	mole: Mole,
	timeMs: number,
	calm: boolean
) {
	const base = holeBase(mole.hole);
	const rise = riseOf(mole);
	ctx.save();
	ctx.translate(base.x, base.y);
	// Only what is above the feet line shows; the podium front covers the rest
	ctx.beginPath();
	ctx.rect(-CELL_WIDTH / 2, -140, CELL_WIDTH, 140);
	ctx.clip();
	if (rise > 0) {
		const shake =
			!calm && mole.phase === 'up' && mole.progress > 0.7 && mole.statement === 'lie'
				? Math.sin(timeMs / 35) * 1.6 * ((mole.progress - 0.7) / 0.3)
				: 0;
		ctx.save();
		ctx.translate(shake, (1 - rise) * HIDE_DEPTH);
		if (mole.phase === 'whacked' && !calm) {
			// A quick squash on the bonk, then settle
			const squash = Math.max(0, 1 - mole.phaseMs / 160);
			ctx.translate(0, squash * 2);
			ctx.scale(1 + squash * 0.12, 1 - squash * 0.18);
		}
		drawFigure(ctx, mole.kind, poseFor(mole, timeMs, calm));
		ctx.restore();
	}
	// Dust kicked up from the podium while the figure rises
	if (!calm && rise > 0 && rise < 0.65) {
		const kick = 1 - rise / 0.65;
		ctx.fillStyle = `rgba(201, 189, 166, ${0.45 * kick})`;
		for (const side of [-1, 1]) {
			ctx.beginPath();
			ctx.ellipse(
				side * (20 + (1 - rise) * 10),
				-2 - (1 - rise) * 6,
				7 * kick + 2,
				4 * kick + 1.5,
				0,
				0,
				Math.PI * 2
			);
			ctx.fill();
		}
	}
	ctx.restore();
	ctx.save();
	ctx.translate(base.x, base.y);
	drawPodiumFront(ctx, board);
	ctx.restore();
}

function drawEmptyPodium(ctx: CanvasRenderingContext2D, board: BoardId, hole: number) {
	const base = holeBase(hole);
	ctx.save();
	ctx.translate(base.x, base.y);
	drawPodiumFront(ctx, board);
	ctx.restore();
}

/** One colour per statement category, so the badge and the bar agree */
const CATEGORY_INK: Record<StatementCategory, string> = {
	lie: TIE_RED,
	correction: '#3f8a45',
	funding: '#2f6fb0'
};

/** The badge that tells the player what kind of statement this is: !, a tick or a magnifier */
function drawCategoryTag(
	ctx: CanvasRenderingContext2D,
	category: StatementCategory,
	x: number,
	y: number
) {
	const radius = 8;
	ctx.beginPath();
	ctx.arc(x, y, radius, 0, Math.PI * 2);
	stroked(ctx, CATEGORY_INK[category], 2);
	ctx.beginPath();
	ctx.arc(x, y, radius - 2, 0, Math.PI * 2);
	ctx.lineWidth = 0.8;
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
	ctx.stroke();
	ctx.fillStyle = PAPER;
	ctx.lineWidth = 1.8;
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	ctx.strokeStyle = PAPER;
	if (category === 'lie') {
		ctx.beginPath();
		ctx.moveTo(x, y - 3.6);
		ctx.lineTo(x, y + 0.8);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(x, y + 4.2, 1.1, 0, Math.PI * 2);
		ctx.fill();
	} else if (category === 'correction') {
		ctx.beginPath();
		ctx.moveTo(x - 3.6, y);
		ctx.lineTo(x - 1, y + 2.7);
		ctx.lineTo(x + 4, y - 3.1);
		ctx.stroke();
	} else {
		ctx.beginPath();
		ctx.arc(x - 0.9, y - 0.9, 3.1, 0, Math.PI * 2);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(x + 1.5, y + 1.5);
		ctx.lineTo(x + 4.2, y + 4.2);
		ctx.stroke();
	}
}

/**
 * The statement bubble: a bar that fills while the target talks. Lies and funding questions cost a
 * heart when it fills; a correction is doing its job, so its bar runs green and is safe.
 */
function drawBubble(ctx: CanvasRenderingContext2D, mole: Mole, timeMs: number, calm: boolean) {
	if (mole.phase !== 'up' || isDecoy(mole.kind)) return;
	const rise = riseOf(mole);
	if (rise < 0.5) return;
	const base = holeBase(mole.hole);
	const width = 68;
	const height = 17;
	const x = base.x - width / 2;
	const y = base.y - 86 * rise - height - 4;
	const correction = mole.statement === 'correction';
	const urgent = mole.progress > 0.7 && !correction;
	const blink = urgent && !calm && Math.floor(timeMs / 120) % 2 === 0;

	// A soft drop shadow, then the bubble with its tail
	ctx.beginPath();
	ctx.roundRect(x + 2, y + 2.5, width, height, 7);
	ctx.fillStyle = 'rgba(17, 17, 17, 0.22)';
	ctx.fill();
	ctx.beginPath();
	ctx.roundRect(x, y, width, height, 7);
	ctx.moveTo(base.x - 5, y + height);
	ctx.lineTo(base.x, y + height + 6);
	ctx.lineTo(base.x + 5, y + height);
	stroked(ctx, correction ? '#eaf4e5' : blink ? '#ffe3e3' : PAPER, 2.2);

	const trackX = x + 5;
	const trackY = y + 4.5;
	const trackW = width - 10;
	ctx.beginPath();
	ctx.roundRect(trackX, trackY, trackW, 8, 4);
	ctx.fillStyle = '#d8d8d8';
	ctx.fill();
	if (mole.progress > 0) {
		ctx.beginPath();
		ctx.roundRect(trackX, trackY, Math.max(8, trackW * mole.progress), 8, 4);
		ctx.fillStyle = correction
			? CATEGORY_INK.correction
			: mole.statement === 'funding'
				? CATEGORY_INK.funding
				: urgent
					? TIE_RED
					: YELLOW;
		ctx.fill();
		// A highlight on the filled part
		ctx.beginPath();
		ctx.roundRect(trackX + 1, trackY + 1, Math.max(6, trackW * mole.progress - 2), 2, 1);
		ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
		ctx.fill();
	}
	ctx.beginPath();
	ctx.roundRect(trackX, trackY, trackW, 8, 4);
	ctx.lineWidth = 1.5;
	ctx.strokeStyle = INK;
	ctx.stroke();

	drawCategoryTag(ctx, mole.statement, x - 2, y + height / 2);

	// A pulsing exclamation when the statement is about to get out
	if (urgent && !calm) {
		const pulse = 1 + Math.sin(timeMs / 90) * 0.18;
		ctx.save();
		ctx.translate(x + width - 4, y - 7);
		ctx.scale(pulse, pulse);
		starPath(ctx, 0, 0, 4.5);
		ctx.fillStyle = TIE_RED;
		ctx.fill();
		ctx.lineWidth = 1;
		ctx.strokeStyle = INK;
		ctx.stroke();
		ctx.restore();
	}
}

/** A ring around a funding question that fills while the player holds it */
function drawFactCheck(ctx: CanvasRenderingContext2D, state: WhackState) {
	const check = state.factCheck;
	if (!check) return;
	const mole = state.moles.find((candidate) => candidate.id === check.moleId);
	if (!mole) return;
	const base = holeBase(mole.hole);
	const progress = Math.min(1, check.heldMs / FACT_CHECK_MS);
	const radius = 36;
	const cy = base.y - 44;
	ctx.beginPath();
	ctx.arc(base.x, cy, radius, 0, Math.PI * 2);
	ctx.lineWidth = 5;
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
	ctx.stroke();
	// A rotating dashed guide, like a magnifier's rim
	ctx.save();
	ctx.setLineDash([5, 5]);
	ctx.lineDashOffset = -(state.timeMs / 25) % 10;
	ctx.beginPath();
	ctx.arc(base.x, cy, radius + 5, 0, Math.PI * 2);
	ctx.lineWidth = 1.5;
	ctx.strokeStyle = 'rgba(47, 111, 176, 0.6)';
	ctx.stroke();
	ctx.restore();
	ctx.beginPath();
	ctx.arc(base.x, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.max(0.02, progress) * Math.PI * 2);
	ctx.lineWidth = 5;
	ctx.lineCap = 'round';
	ctx.strokeStyle = CATEGORY_INK.funding;
	ctx.stroke();
	// The magnifier at the tip of the ring
	const tip = -Math.PI / 2 + Math.max(0.02, progress) * Math.PI * 2;
	const tx = base.x + Math.cos(tip) * radius;
	const ty = cy + Math.sin(tip) * radius;
	ctx.beginPath();
	ctx.arc(tx, ty, 4, 0, Math.PI * 2);
	ctx.fillStyle = PAPER;
	ctx.fill();
	ctx.lineWidth = 2;
	ctx.strokeStyle = CATEGORY_INK.funding;
	ctx.stroke();
	line(ctx, [tx + 2.5, ty + 2.5], [tx + 6, ty + 6], 2, CATEGORY_INK.funding);
}

/** A comic flame for the combo pill */
function drawFlame(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	timeMs: number,
	power: number
) {
	const flicker = Math.sin(timeMs / 80) * 1.2;
	ctx.beginPath();
	ctx.moveTo(x, y - 9 - flicker);
	ctx.quadraticCurveTo(x + 6, y - 2, x + 3, y + 3);
	ctx.quadraticCurveTo(x + 1, y + 5, x, y + 3);
	ctx.quadraticCurveTo(x - 1, y + 5, x - 3, y + 3);
	ctx.quadraticCurveTo(x - 6, y - 2, x, y - 9 - flicker);
	ctx.fillStyle = power >= 4 ? TIE_RED : '#ff9f43';
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(x, y - 3 - flicker * 0.5);
	ctx.quadraticCurveTo(x + 3, y + 1, x, y + 3);
	ctx.quadraticCurveTo(x - 3, y + 1, x, y - 3 - flicker * 0.5);
	ctx.fillStyle = YELLOW;
	ctx.fill();
}

function drawComboPill(ctx: CanvasRenderingContext2D, state: WhackState) {
	if (!comboActive(state.combo, state.timeMs)) return;
	const multiplier = currentMultiplier(state.combo, state.timeMs);
	const left = comboTimeLeft(state.combo, state.timeMs);
	const x = 10;
	const y = FIELD_TOP - 42;
	const width = 96;
	const height = 30;
	const hot = multiplier >= 3;

	if (hot) {
		const glow = cachedGradient(ctx, 'whack:combo-glow', (c) => {
			const g = c.createRadialGradient(
				x + width / 2,
				y + height / 2,
				6,
				x + width / 2,
				y + height / 2,
				width * 0.75
			);
			g.addColorStop(0, 'rgba(229, 72, 77, 0.4)');
			g.addColorStop(1, 'rgba(229, 72, 77, 0)');
			return g;
		});
		ctx.fillStyle = glow;
		ctx.fillRect(x - 20, y - 20, width + 40, height + 40);
	}

	ctx.beginPath();
	ctx.roundRect(x + 2, y + 2.5, width, height, 10);
	ctx.fillStyle = 'rgba(17, 17, 17, 0.25)';
	ctx.fill();
	ctx.beginPath();
	ctx.roundRect(x, y, width, height, 10);
	stroked(ctx, hot ? '#ffe9a8' : PAPER, 2.5);

	drawFlame(ctx, x + 16, y + height / 2 + 6, state.timeMs, multiplier);

	ctx.font = `700 15px ${DISPLAY_FONT}`;
	ctx.textAlign = 'left';
	ctx.textBaseline = 'middle';
	ctx.fillStyle = INK;
	ctx.fillText(`${state.combo.streak} · x${multiplier}`, x + 28, y + 11);

	ctx.beginPath();
	ctx.roundRect(x + 5, y + height - 8, width - 10, 4, 2);
	ctx.fillStyle = 'rgba(17, 17, 17, 0.15)';
	ctx.fill();
	ctx.beginPath();
	ctx.roundRect(x + 5, y + height - 8, Math.max(3, (width - 10) * left), 4, 2);
	ctx.fillStyle = hot ? TIE_RED : YELLOW;
	ctx.fill();
}

function burstPath(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	size: number,
	spikes: number,
	rotation: number
) {
	ctx.beginPath();
	for (let i = 0; i < spikes; i++) {
		const r = i % 2 === 0 ? size : size * 0.55;
		const angle = (Math.PI * 2 * i) / spikes + rotation;
		const px = x + Math.cos(angle) * r;
		const py = y + Math.sin(angle) * r;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();
}

function drawEffect(ctx: CanvasRenderingContext2D, effect: Effect) {
	const p = Math.min(1, effect.ageMs / effect.durationMs);
	switch (effect.kind) {
		case 'popup': {
			const combo = effect.text.startsWith('x');
			const penalty = effect.text.startsWith('-');
			const alpha = 1 - p * p;
			const pop = p < 0.14 ? 0.5 + (p / 0.14) * 0.85 : 1.35 - Math.min(0.35, (p - 0.14) * 0.9);
			ctx.save();
			ctx.globalAlpha = alpha;
			ctx.translate(effect.x, effect.y - 14 - p * 30);
			ctx.rotate(combo ? Math.sin(p * 12) * 0.06 : penalty ? Math.sin(p * 30) * 0.04 * (1 - p) : 0);
			ctx.scale(pop, pop);
			if (combo) {
				// A ring of rays spinning behind the multiplier
				ctx.save();
				ctx.rotate(effect.ageMs / 240);
				ctx.strokeStyle = 'rgba(245, 200, 58, 0.85)';
				ctx.lineWidth = 3;
				ctx.lineCap = 'round';
				for (let i = 0; i < 8; i++) {
					ctx.rotate(Math.PI / 4);
					ctx.beginPath();
					ctx.moveTo(17, 0);
					ctx.lineTo(24, 0);
					ctx.stroke();
				}
				ctx.restore();
			}
			ctx.font = `800 ${effect.big ? 26 : 18}px ${DISPLAY_FONT}`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.lineWidth = 5;
			ctx.lineJoin = 'round';
			ctx.strokeStyle = INK;
			ctx.fillStyle = combo ? '#ff9f43' : penalty ? TIE_RED : effect.big ? YELLOW : PAPER;
			ctx.strokeText(effect.text, 0, 0);
			ctx.fillText(effect.text, 0, 0);
			ctx.restore();
			break;
		}
		case 'bonk': {
			// Two comic bursts, one behind the other
			const size = 14 + p * 22;
			ctx.globalAlpha = 1 - p;
			burstPath(ctx, effect.x, effect.y, size, 16, p * 0.6);
			stroked(ctx, YELLOW, 2.5);
			ctx.globalAlpha = (1 - p) * 0.7;
			burstPath(ctx, effect.x, effect.y, size * 0.62, 12, -p * 0.9);
			stroked(ctx, PAPER, 1.8);
			ctx.globalAlpha = 1;
			break;
		}
		case 'ring': {
			ctx.globalAlpha = 1 - p;
			ctx.beginPath();
			ctx.arc(effect.x, effect.y, 12 + p * 30, 0, Math.PI * 2);
			ctx.lineWidth = 4;
			ctx.strokeStyle = TIE_RED;
			ctx.stroke();
			ctx.setLineDash([4, 6]);
			ctx.beginPath();
			ctx.arc(effect.x, effect.y, 18 + p * 36, 0, Math.PI * 2);
			ctx.lineWidth = 2;
			ctx.strokeStyle = '#ffb4a8';
			ctx.stroke();
			ctx.setLineDash([]);
			ctx.globalAlpha = 1;
			break;
		}
	}
}

/** Ages the paper towards the edges, so the bright stage sits in a darker room */
function drawVignette(ctx: CanvasRenderingContext2D) {
	const gradient = cachedGradient(ctx, `whack:vignette:${WORLD_WIDTH}x${WORLD_HEIGHT}`, (c) => {
		const g = c.createRadialGradient(
			WORLD_WIDTH / 2,
			WORLD_HEIGHT * 0.42,
			WORLD_WIDTH * 0.35,
			WORLD_WIDTH / 2,
			WORLD_HEIGHT * 0.45,
			WORLD_WIDTH * 0.8
		);
		g.addColorStop(0, 'rgba(17, 17, 17, 0)');
		g.addColorStop(1, 'rgba(17, 17, 17, 0.2)');
		return g;
	});
	ctx.fillStyle = gradient;
	ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
}

export function drawScene(ctx: CanvasRenderingContext2D, state: WhackState, extras: SceneExtras) {
	const calm = extras.reducedMotion;
	ctx.save();
	ctx.beginPath();
	ctx.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
	ctx.clip();
	drawBackdrop(ctx, state.board, state.timeMs, calm);

	// Back row first, so a figure's podium and bubble overlap what is behind it correctly
	const byHole = new Map(state.moles.map((mole) => [mole.hole, mole]));
	for (let hole = 0; hole < HOLE_COUNT; hole++) {
		const mole = byHole.get(hole);
		if (mole) drawMole(ctx, state.board, mole, state.timeMs, calm);
		else drawEmptyPodium(ctx, state.board, hole);
	}
	for (const mole of state.moles) drawBubble(ctx, mole, state.timeMs, calm);
	drawVignette(ctx);
	drawFactCheck(ctx, state);
	drawComboPill(ctx, state);
	for (const effect of extras.effects) drawEffect(ctx, effect);
	ctx.restore();
}

/** Draws the final field onto the shared score card */
export function drawScenePreview(
	ctx: CanvasRenderingContext2D,
	state: WhackState,
	x: number,
	y: number,
	size: number
) {
	const scale = size / WORLD_HEIGHT;
	ctx.save();
	ctx.beginPath();
	ctx.rect(x, y, size, size);
	ctx.clip();
	ctx.fillStyle = SAND;
	ctx.fillRect(x, y, size, size);
	ctx.translate(x + (size - WORLD_WIDTH * scale) / 2, y);
	ctx.scale(scale, scale);
	drawScene(ctx, state, NO_EXTRAS);
	ctx.restore();
}

/** Draws just a board's backdrop and an empty podium row, for the board picker thumbnails */
export function drawBoardThumbnail(
	ctx: CanvasRenderingContext2D,
	board: BoardId,
	width: number,
	height: number
) {
	ctx.save();
	ctx.beginPath();
	ctx.rect(0, 0, width, height);
	ctx.clip();
	const scale = width / WORLD_WIDTH;
	// Show the top of the backdrop and the first row of podiums
	ctx.scale(scale, scale);
	ctx.translate(0, -Math.max(0, FIELD_TOP + CELL_HEIGHT - height / scale));
	drawBackdrop(ctx, board, 0, true);
	for (let hole = 0; hole < COLUMNS; hole++) drawEmptyPodium(ctx, board, hole);
	ctx.restore();
}
