/*
 * Grain Corridor renderer. Pure drawing: it reads the game state and the effects and paints a
 * night sea in the 640 x 420 world, scaled to fit the canvas (the sea and the banks carry on past
 * the world edges, so no letterbox bars show). Static scenery is keyed to the distance sailed,
 * so it scrolls with the water and parallax layers move at different rates.
 *
 * The crossing reads as the Black Sea at night: four layers of swell under a moon path, a
 * wheat-field coast with farms and mills, channel marks framing the safe lane, a port skyline of
 * silos and gantry cranes at every leg's end, mines with contact horns, patrol boats sweeping
 * searchlights and gulls drifting over the water.
 */
import { cachedGradient } from '../gradients.js';
import {
	BUOY_RADIUS,
	CRATE_RADIUS,
	DRONE_RADIUS,
	MINE_RADIUS,
	PATROL_RADIUS,
	SHIPS,
	SHIP_Y,
	SWEEPER_RADIUS,
	WORLD_HEIGHT,
	WORLD_WIDTH,
	type ShipId
} from './config.js';
import { FLASH_MS, SHAKE_MS, type Fx } from './effects.js';
import { corridor, waveAt, waveThreat, type Entity, type GrainState } from './state.js';

export interface SceneOptions {
	/** Canvas size in CSS pixels */
	width: number;
	height: number;
	/** performance.now(): drives bobbing, pulses and blinking */
	timeMs: number;
	/** Seconds since the last logic step, to smooth the scroll between steps */
	ahead: number;
	reducedMotion: boolean;
	fx: Fx;
	/** The port gate banner text */
	portLabel: string;
}

export interface WorldView {
	scale: number;
	left: number;
	top: number;
}

/** The fit of the 640 x 420 world on a canvas, centred */
export function worldView(width: number, height: number): WorldView {
	const scale = Math.max(0.1, Math.min(width / WORLD_WIDTH, height / WORLD_HEIGHT));
	return {
		scale,
		left: (width - WORLD_WIDTH * scale) / 2,
		top: (height - WORLD_HEIGHT * scale) / 2
	};
}

/** World x under a canvas x */
export function worldXAt(view: WorldView, canvasX: number): number {
	return (canvasX - view.left) / view.scale;
}

function hash(n: number): number {
	const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return v - Math.floor(v);
}

function clamp01(v: number): number {
	return Math.min(1, Math.max(0, v));
}

/** Lightens (k > 0) or darkens (k < 0) a #rrggbb colour */
function shade(hex: string, k: number): string {
	const n = parseInt(hex.slice(1), 16);
	const channel = (c: number) =>
		Math.round(Math.min(255, Math.max(0, k >= 0 ? c + (255 - c) * k : c * (1 + k))));
	return `rgb(${channel((n >> 16) & 255)},${channel((n >> 8) & 255)},${channel(n & 255)})`;
}

interface Bounds {
	x0: number;
	y0: number;
	x1: number;
	y1: number;
}

/* ------------------------------------------------------------------------- sea and banks */

function drawSea(
	ctx: CanvasRenderingContext2D,
	b: Bounds,
	dist: number,
	t: number,
	camShift: number,
	storm: number,
	reduced: boolean
) {
	const w = b.x1 - b.x0;
	const h = b.y1 - b.y0;
	const water = cachedGradient(ctx, `grain:sea-water:${b.y0}:${b.y1}:${storm}`, (c) => {
		const g = c.createLinearGradient(0, b.y0, 0, b.y1);
		g.addColorStop(0, storm > 0 ? '#040d18' : '#061829');
		g.addColorStop(0.5, storm > 0 ? '#082238' : '#0b3048');
		g.addColorStop(1, storm > 0 ? '#0d3450' : '#124f68');
		return g;
	});
	ctx.fillStyle = water;
	ctx.fillRect(b.x0, b.y0, w, h);

	// Deep pools and long shadows drifting with the sea
	for (let i = 0; i < 6; i++) {
		const rx = 220 + hash(i) * 260;
		const ry = rx * (0.22 + hash(i + 1) * 0.16);
		const y = b.y0 + ((hash(i + 4) * 900 + dist * (0.2 + hash(i + 8) * 0.25)) % (h + ry * 2)) - ry;
		const x = b.x0 + hash(i + 12) * w;
		ctx.fillStyle = `rgba(2,16,28,${0.08 + hash(i + 2) * 0.06})`;
		ctx.beginPath();
		ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
		ctx.fill();
	}

	// Moonlight spread over the water, and its glitter path
	const moonX = WORLD_WIDTH * 0.68;
	const moon = cachedGradient(ctx, `grain:moon:${b.y0}:${storm}`, (c) => {
		const g = c.createRadialGradient(moonX, b.y0 + 30, 10, moonX, b.y0 + 30, 430);
		g.addColorStop(0, `rgba(190,225,255,${0.16 - storm * 0.08})`);
		g.addColorStop(1, 'rgba(190,225,255,0)');
		return g;
	});
	ctx.fillStyle = moon;
	ctx.fillRect(b.x0, b.y0, w, h);

	for (let i = 0; i < 28; i++) {
		const gx = moonX + (hash(i) - 0.5) * (110 + hash(i + 3) * 170);
		const gy = b.y0 + ((hash(i + 40) * 1000 + dist * (0.4 + hash(i + 6) * 0.7)) % (h + 30)) - 15;
		const flick = reduced ? 0.5 : 0.3 + 0.7 * Math.abs(Math.sin(t / (420 + hash(i + 9) * 520) + i));
		const len = 3 + hash(i + 13) * 10;
		ctx.fillStyle = `rgba(210,238,255,${flick * (0.4 - storm * 0.16)})`;
		ctx.fillRect(gx - len / 2, gy, len, 1.3);
	}

	// Four layers of swell: the far ones slow and faint, the near ones fast and bright
	const layers = [
		{ spacing: 74, speed: 0.24, amp: 1.5, alpha: 0.05, parallax: 0.2, width: 1 },
		{ spacing: 50, speed: 0.42, amp: 2.1, alpha: 0.07, parallax: 0.42, width: 1.1 },
		{ spacing: 35, speed: 0.66, amp: 2.8, alpha: 0.1, parallax: 0.68, width: 1.3 },
		{ spacing: 24, speed: 0.95, amp: 3.4, alpha: 0.13, parallax: 1, width: 1.5 }
	];
	for (const layer of layers) {
		const scroll = dist * layer.speed;
		const offset = scroll % layer.spacing;
		const base = Math.floor(scroll / layer.spacing);
		const shift = camShift * layer.parallax;
		ctx.lineWidth = layer.width;
		for (let k = -1; b.y0 + offset + k * layer.spacing < b.y1; k++) {
			const y = b.y0 + offset + k * layer.spacing;
			const row = k - base;
			const seed = hash(row * 7.3 + layer.spacing);
			if (seed < 0.16) continue;
			const alpha = layer.alpha * (0.55 + seed * 0.9) + storm * 0.03;
			const phase = reduced
				? row * 1.7
				: row * 1.7 + (t / (1100 + layer.spacing * 9)) * (row % 2 === 0 ? 1 : -1);
			const amp = layer.amp * (1 + storm * 0.9);
			ctx.strokeStyle = `rgba(190,230,255,${alpha})`;
			ctx.beginPath();
			const x0 = b.x0 - 24;
			ctx.moveTo(x0, y + Math.sin((x0 - shift) / 58 + phase) * amp);
			for (let x = x0 + 24; x < b.x1 + 24; x += 24) {
				ctx.lineTo(x, y + Math.sin((x - shift) / 58 + phase) * amp);
			}
			ctx.stroke();
			// A crest catches the light on some rows
			if (seed > 0.7) {
				const cx = b.x0 + hash(row + 5.1) * (b.x1 - b.x0);
				const cy = y + Math.sin((cx - shift) / 58 + phase) * amp;
				ctx.strokeStyle = `rgba(235,250,255,${alpha * (storm > 0 ? 1.4 : 0.9)})`;
				ctx.beginPath();
				ctx.moveTo(cx - 7, cy - 1);
				ctx.quadraticCurveTo(cx, cy - 2.4, cx + 7, cy - 1);
				ctx.stroke();
			}
		}
	}
}

function coastX(side: -1 | 1, left: number, right: number, u: number): number {
	const wobble = 3 + 3 * Math.sin(u / 31) + 2 * Math.sin(u / 13 + 2) + 1.5 * Math.sin(u / 7 + 1);
	return side < 0 ? left - wobble : right + wobble;
}

/* ------------------------------------------------ little pieces of the wheat coast */

function drawPoplar(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
	ctx.fillStyle = '#15251a';
	for (let i = 0; i < 3; i++) {
		const px = x + (i - 1) * s * 0.9;
		const ph = s * (1.6 + hash(i + x * 0.1) * 0.7);
		ctx.beginPath();
		ctx.ellipse(px, y - ph * 0.5, s * 0.22, ph * 0.5, 0, 0, Math.PI * 2);
		ctx.fill();
	}
}

function drawHayBales(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
	for (let i = 0; i < 2; i++) {
		const bx = x + (i - 0.5) * s * 1.1;
		ctx.fillStyle = '#6b5a28';
		ctx.beginPath();
		ctx.ellipse(bx, y - s * 0.28, s * 0.36, s * 0.28, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = 'rgba(210,180,100,0.35)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.arc(bx, y - s * 0.28, s * 0.18, 0, Math.PI * 2);
		ctx.stroke();
	}
}

function drawFarmhouse(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	s: number,
	t: number,
	reduced: boolean
) {
	const w = s * 1.5;
	const h = s * 0.9;
	ctx.fillStyle = '#2e2b22';
	ctx.fillRect(x - w / 2, y - h, w, h);
	// Pitched roof
	ctx.fillStyle = '#1b1915';
	ctx.beginPath();
	ctx.moveTo(x - w / 2 - 2, y - h);
	ctx.lineTo(x, y - h - s * 0.55);
	ctx.lineTo(x + w / 2 + 2, y - h);
	ctx.closePath();
	ctx.fill();
	// Warm windows and a chimney
	const flick = reduced ? 0.9 : 0.75 + 0.25 * Math.sin(t / 700 + x);
	ctx.fillStyle = `rgba(255,196,110,${flick})`;
	ctx.fillRect(x - w * 0.2, y - h * 0.6, w * 0.16, h * 0.28);
	ctx.fillRect(x + w * 0.08, y - h * 0.6, w * 0.16, h * 0.28);
	ctx.fillStyle = '#1b1915';
	ctx.fillRect(x + w * 0.22, y - h - s * 0.52, s * 0.16, s * 0.35);
}

function drawWindmill(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	s: number,
	t: number,
	reduced: boolean
) {
	ctx.fillStyle = '#332f26';
	ctx.beginPath();
	ctx.moveTo(x - s * 0.35, y);
	ctx.lineTo(x - s * 0.2, y - s * 1.5);
	ctx.lineTo(x + s * 0.2, y - s * 1.5);
	ctx.lineTo(x + s * 0.35, y);
	ctx.closePath();
	ctx.fill();
	ctx.fillStyle = '#1f1d18';
	ctx.beginPath();
	ctx.arc(x, y - s * 1.5, s * 0.24, Math.PI, 0);
	ctx.fill();
	const spin = reduced ? 0.5 : t / 1400;
	ctx.strokeStyle = 'rgba(220,210,190,0.55)';
	ctx.lineWidth = 1.4;
	for (let i = 0; i < 4; i++) {
		const a = spin + (i * Math.PI) / 2;
		ctx.beginPath();
		ctx.moveTo(x, y - s * 1.5);
		ctx.lineTo(x + Math.cos(a) * s * 1.1, y - s * 1.5 + Math.sin(a) * s * 1.1);
		ctx.stroke();
	}
	circle(ctx, x, y - s * 1.5, 1.4, '#d8cba8');
}

function drawSiloCluster(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	s: number,
	t: number,
	reduced: boolean
) {
	for (let i = 0; i < 3; i++) {
		const sx = x + (i - 1) * s * 0.7;
		const h = s * (1.2 + hash(i + x * 0.1) * 0.7);
		const w = s * 0.55;
		ctx.fillStyle = i === 1 ? '#4a4c46' : '#3b3d38';
		ctx.fillRect(sx - w / 2, y - h, w, h);
		ctx.beginPath();
		ctx.arc(sx, y - h, w / 2, Math.PI, 0);
		ctx.fill();
		const blink = reduced ? 1 : 0.6 + 0.4 * Math.sin(t / 600 + i);
		circle(ctx, sx, y - h - 2, 1.3, `rgba(255,190,90,${blink})`);
	}
	// A conveyor running between the silos
	ctx.strokeStyle = '#2c2e2a';
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(x - s * 0.9, y - s * 0.9);
	ctx.lineTo(x + s * 0.9, y - s * 1.2);
	ctx.stroke();
}

function drawSunflowers(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	s: number,
	t: number,
	reduced: boolean
) {
	for (let i = 0; i < 7; i++) {
		const fx = x + (hash(i + 3) - 0.5) * s * 3;
		const fy = y - hash(i + 7) * s * 0.8;
		const sway = reduced ? 0 : Math.sin(t / 900 + i) * 0.8;
		ctx.strokeStyle = 'rgba(70,80,40,0.7)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(fx, y);
		ctx.lineTo(fx + sway, fy);
		ctx.stroke();
		circle(ctx, fx + sway, fy, 2, 'rgba(220,190,70,0.75)');
		circle(ctx, fx + sway, fy, 0.9, 'rgba(60,45,20,0.9)');
	}
}

function drawHarborLight(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	s: number,
	t: number,
	reduced: boolean
) {
	ctx.fillStyle = '#d9d4c7';
	ctx.fillRect(x - 2.5, y - s * 1.6, 5, s * 1.6);
	ctx.fillStyle = '#c0392b';
	ctx.fillRect(x - 3, y - s * 1.0, 6, 3);
	if (!reduced) {
		const angle = t / 900 + x;
		const beam = ctx.createRadialGradient(x, y - s * 1.6, 2, x, y - s * 1.6, s * 4);
		beam.addColorStop(0, 'rgba(255,244,180,0.35)');
		beam.addColorStop(1, 'rgba(255,244,180,0)');
		ctx.fillStyle = beam;
		ctx.beginPath();
		ctx.moveTo(x, y - s * 1.6);
		ctx.arc(x, y - s * 1.6, s * 4, angle - 0.14, angle + 0.14);
		ctx.closePath();
		ctx.fill();
	}
	circle(ctx, x, y - s * 1.7, 2.2, '#fff6c2');
}

function drawBanks(
	ctx: CanvasRenderingContext2D,
	b: Bounds,
	dist: number,
	t: number,
	reduced: boolean
) {
	const { left, right } = corridor(dist);
	for (const side of [-1, 1] as const) {
		const far = side < 0 ? b.x0 - 30 : b.x1 + 30;
		const path = new Path2D();
		const edge = new Path2D();
		path.moveTo(far, b.y0 - 12);
		for (let y = b.y0 - 12; y <= b.y1 + 12; y += 12) {
			const x = coastX(side, left, right, y - dist);
			path.lineTo(x, y);
			if (y === b.y0 - 12) edge.moveTo(x, y);
			else edge.lineTo(x, y);
		}
		path.lineTo(far, b.y1 + 12);
		path.closePath();

		ctx.save();
		ctx.lineJoin = 'round';
		// Shallows, then the land, then the surf line along the shore
		ctx.lineWidth = 24;
		ctx.strokeStyle = 'rgba(90,190,205,0.1)';
		ctx.stroke(edge);
		ctx.lineWidth = 13;
		ctx.strokeStyle = 'rgba(110,210,220,0.15)';
		ctx.stroke(edge);
		ctx.lineWidth = 5;
		ctx.strokeStyle = 'rgba(160,235,240,0.18)';
		ctx.stroke(edge);
		ctx.fillStyle = '#20231a';
		ctx.fill(path);

		// The fields inland: golden bands and swaying wheat, clipped to the land
		ctx.save();
		ctx.clip(path);
		const band = ctx.createLinearGradient(
			side < 0 ? left : right,
			0,
			side < 0 ? left - 130 : right + 130,
			0
		);
		band.addColorStop(0, 'rgba(58,54,30,0.92)');
		band.addColorStop(0.5, 'rgba(74,66,34,0.72)');
		band.addColorStop(1, 'rgba(36,36,24,0.4)');
		ctx.fillStyle = band;
		ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
		// Furrow lines following the shore
		for (let i = 1; i <= 7; i++) {
			ctx.save();
			ctx.translate(side * (8 + i * 9), 0);
			ctx.strokeStyle = i % 2 === 0 ? 'rgba(180,150,70,0.07)' : 'rgba(30,30,18,0.12)';
			ctx.lineWidth = i % 2 === 0 ? 3 : 2;
			ctx.stroke(edge);
			ctx.restore();
		}
		// Wheat stalks near the shore, swaying in the wind
		const stalkSpacing = 11;
		const stalkScroll = dist * 0.92;
		const stalkFrom = Math.floor((b.y0 - stalkScroll) / stalkSpacing) - 1;
		const stalkTo = Math.floor((b.y1 - stalkScroll) / stalkSpacing) + 1;
		for (let n = stalkFrom; n <= stalkTo; n++) {
			const y = n * stalkSpacing + stalkScroll;
			const x = coastX(side, left, right, y - dist) + side * (5 + hash(n * 1.7) * 34);
			const sway = reduced ? 0 : Math.sin(t / 820 + n * 0.6 + side) * 1.3;
			const h = 3 + hash(n + 4) * 3;
			ctx.strokeStyle = `rgba(214,176,86,${0.2 + hash(n + 8) * 0.28})`;
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(x, y);
			ctx.lineTo(x + sway, y - h);
			ctx.moveTo(x - 1.4, y);
			ctx.lineTo(x - 1.4 + sway * 0.8, y - h * 0.8);
			ctx.stroke();
		}
		ctx.restore();

		// Farms, mills, silos and lights along the shore, keyed to the sea
		const spacing = 108;
		const scroll = dist * 0.72;
		const from = Math.floor((b.y0 - scroll) / spacing) - 1;
		const to = Math.floor((b.y1 - scroll) / spacing) + 1;
		for (let n = from; n <= to; n++) {
			const h = hash(n * 2.3 + (side < 0 ? 0.5 : 7.5));
			const y = n * spacing + scroll + hash(n + 9) * 26;
			const inland = 26 + hash(n + 3) * 62;
			const x = coastX(side, left, right, y - dist) + side * inland;
			if (h < 0.16) drawPoplar(ctx, x, y, 7 + hash(n) * 4);
			else if (h < 0.3) drawHayBales(ctx, x, y, 7 + hash(n + 1) * 3);
			else if (h < 0.46) drawFarmhouse(ctx, x, y, 8 + hash(n + 2) * 4, t, reduced);
			else if (h < 0.6) drawWindmill(ctx, x, y, 8 + hash(n + 4) * 4, t, reduced);
			else if (h < 0.74) drawSiloCluster(ctx, x, y, 8 + hash(n + 5) * 4, t, reduced);
			else if (h < 0.86) drawSunflowers(ctx, x, y, 6 + hash(n + 6) * 3, t, reduced);
			else drawHarborLight(ctx, x, y, 9 + hash(n + 7) * 3, t, reduced);
		}

		// Surf: a bright line on the shore and slower foam just off it
		ctx.lineWidth = 2;
		ctx.setLineDash([12, 9]);
		ctx.lineDashOffset = reduced ? 0 : -t / 55;
		ctx.strokeStyle = 'rgba(230,250,255,0.45)';
		ctx.stroke(edge);
		ctx.save();
		ctx.translate(-side * 5, 0);
		ctx.lineWidth = 1.2;
		ctx.setLineDash([5, 14]);
		ctx.lineDashOffset = reduced ? 0 : t / 80;
		ctx.strokeStyle = 'rgba(200,240,250,0.25)';
		ctx.stroke(edge);
		ctx.restore();
		ctx.setLineDash([]);
		ctx.restore();
	}
}

/* ------------------------------------------------------------------------------- the port */

function drawPortCrane(
	ctx: CanvasRenderingContext2D,
	cx: number,
	baseY: number,
	inw: number,
	t: number,
	reduced: boolean
) {
	const H = 54;
	ctx.strokeStyle = '#d9a93a';
	ctx.lineWidth = 2.4;
	ctx.beginPath();
	ctx.moveTo(cx - 12, baseY);
	ctx.lineTo(cx - 12, baseY - H);
	ctx.moveTo(cx + 12, baseY);
	ctx.lineTo(cx + 12, baseY - H);
	// Cross braces
	ctx.moveTo(cx - 12, baseY - 10);
	ctx.lineTo(cx + 12, baseY - 30);
	ctx.moveTo(cx + 12, baseY - 10);
	ctx.lineTo(cx - 12, baseY - 30);
	ctx.stroke();
	ctx.fillStyle = '#d9a93a';
	ctx.fillRect(cx - 16, baseY - H - 5, 32, 5);
	// The boom reaches over the channel
	ctx.strokeStyle = '#e3b23c';
	ctx.lineWidth = 2.2;
	ctx.beginPath();
	ctx.moveTo(cx - 12, baseY - H);
	ctx.lineTo(cx + inw * 64, baseY - H - 10);
	ctx.stroke();
	// Mast and back stay
	ctx.lineWidth = 1.4;
	ctx.beginPath();
	ctx.moveTo(cx, baseY - H - 5);
	ctx.lineTo(cx, baseY - H - 24);
	ctx.moveTo(cx, baseY - H - 24);
	ctx.lineTo(cx + inw * 50, baseY - H - 8);
	ctx.stroke();
	// Trolley with its cable and spreader, sliding along the boom
	const slide = reduced ? 0.4 : 0.3 + 0.25 * Math.sin(t / 2600);
	const tx = cx + inw * 64 * slide;
	const ty = baseY - H - 10 + 10 * slide;
	ctx.fillStyle = '#f2c14e';
	ctx.fillRect(tx - 4, ty, 8, 5);
	ctx.strokeStyle = 'rgba(230,220,190,0.65)';
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(tx, ty + 5);
	ctx.lineTo(tx, ty + 24);
	ctx.stroke();
	ctx.fillStyle = '#3a3f45';
	ctx.fillRect(tx - 6, ty + 24, 12, 4);
	// A warning light at the boom tip
	const blink = reduced ? 1 : Math.sin(t / 320 + cx) > 0 ? 1 : 0.15;
	circle(ctx, cx + inw * 64, baseY - H - 12, 1.7, `rgba(255,90,70,${blink})`);
}

function drawPortSide(
	ctx: CanvasRenderingContext2D,
	side: -1 | 1,
	x: number,
	y: number,
	t: number,
	reduced: boolean
) {
	const out = side;
	const inw = -side;
	const whW = 76;
	const whX = x + out * 6;
	const whLeft = out < 0 ? whX - whW : whX;

	// A warehouse behind the quay with warm windows
	ctx.fillStyle = '#262b31';
	ctx.fillRect(whLeft, y - 36, whW, 28);
	ctx.fillStyle = '#1b1f24';
	ctx.fillRect(whLeft - 2, y - 40, whW + 4, 5);
	ctx.fillStyle = '#343a41';
	for (let i = 0; i < 4; i++) ctx.fillRect(whLeft + 6 + i * 18, y - 32, 12, 10);
	for (let i = 0; i < 4; i++) {
		const lit = reduced || hash(i + y) > 0.35;
		ctx.fillStyle = lit ? 'rgba(255,190,100,0.75)' : 'rgba(80,90,100,0.5)';
		ctx.fillRect(whLeft + 8 + i * 18, y - 30, 8, 4);
	}

	// Grain silos: cylinders with domed caps, rim light and a lamp
	for (let i = 0; i < 3; i++) {
		const sx = x + out * (92 + i * 19);
		const h = 40 + hash(i + (side < 0 ? 1 : 6)) * 26;
		const w = 15;
		ctx.fillStyle = i === 1 ? '#565c63' : i === 2 ? '#464b52' : '#3d4249';
		ctx.fillRect(sx - w / 2, y - 10 - h, w, h);
		ctx.beginPath();
		ctx.arc(sx, y - 10 - h, w / 2, Math.PI, 0);
		ctx.fill();
		ctx.fillStyle = 'rgba(210,225,240,0.18)';
		ctx.fillRect(sx - w / 2, y - 10 - h, 2, h);
		ctx.fillStyle = 'rgba(20,24,28,0.35)';
		for (let band = 1; band < 4; band++) {
			ctx.fillRect(sx - w / 2, y - 10 - h + (h * band) / 4, w, 1.5);
		}
		const blink = reduced ? 1 : 0.55 + 0.45 * Math.sin(t / 640 + i);
		circle(ctx, sx, y - 12 - h, 1.4, `rgba(255,190,90,${blink})`);
	}
	// A conveyor from the silos down to the quay
	ctx.strokeStyle = '#2c3036';
	ctx.lineWidth = 2.4;
	ctx.beginPath();
	ctx.moveTo(x + out * 118, y - 26);
	ctx.lineTo(x + out * 40, y - 30);
	ctx.stroke();

	// The quay reaching into the channel
	const qLeft = out < 0 ? x - 118 : x - 30;
	ctx.fillStyle = '#3a4148';
	ctx.fillRect(qLeft, y - 8, 148, 20);
	ctx.fillStyle = '#4c545c';
	ctx.fillRect(qLeft, y - 8, 148, 4);
	ctx.fillStyle = 'rgba(10,14,18,0.4)';
	for (let i = 0; i < 10; i++) ctx.fillRect(qLeft + 8 + i * 14, y - 4, 1, 14);
	// Bollards along the edge
	ctx.fillStyle = '#20252b';
	for (let i = 0; i < 5; i++) {
		const bx = qLeft + 12 + i * 28;
		ctx.beginPath();
		ctx.ellipse(bx, y - 8, 2.6, 1.6, 0, 0, Math.PI * 2);
		ctx.fill();
	}

	drawPortCrane(ctx, x + inw * 10, y - 8, inw, t, reduced);

	// Quay lights and their reflections in the water
	for (let i = 0; i < 4; i++) {
		const rx = qLeft + 20 + i * 32;
		const flick = reduced ? 1 : 0.6 + 0.4 * Math.sin(t / 500 + i);
		ctx.fillStyle = `rgba(255,190,100,${0.16 * flick})`;
		ctx.fillRect(rx, y + 12, 4, 18);
		ctx.fillStyle = `rgba(255,220,150,${0.7 * flick})`;
		ctx.fillRect(rx + 1, y - 6, 2, 2);
	}

	// The breakwater light at the quay tip: red to port, green to starboard
	const tipX = x + inw * 26;
	const blink = reduced ? 1 : Math.sin(t / 480 + side) > 0 ? 1 : 0.15;
	const rgb = side < 0 ? '255,80,70' : '90,255,150';
	const glow = ctx.createRadialGradient(tipX, y - 14, 1, tipX, y - 14, 16);
	glow.addColorStop(0, `rgba(${rgb},${0.4 * blink})`);
	glow.addColorStop(1, `rgba(${rgb},0)`);
	ctx.fillStyle = glow;
	ctx.fillRect(tipX - 16, y - 30, 32, 32);
	circle(ctx, tipX, y - 14, 2.1, `rgba(${rgb},${blink})`);
}

/** The gate across the channel where a port takes the hold */
function drawPort(
	ctx: CanvasRenderingContext2D,
	state: GrainState,
	dist: number,
	t: number,
	label: string,
	reduced: boolean
) {
	const y = SHIP_Y - (state.nextMilestone - dist);
	if (y < -170 || y > WORLD_HEIGHT + 130) return;
	const { left, right } = corridor(dist);

	for (const side of [-1, 1] as const) {
		drawPortSide(ctx, side, side < 0 ? left : right, y, t, reduced);
	}

	// A line of lanterns and chequered floats between the quays
	const span = right - left;
	const count = Math.max(3, Math.floor(span / 30));
	for (let i = 0; i <= count; i++) {
		const gx = left + 10 + ((span - 20) * i) / count;
		const bob = reduced ? 0 : Math.sin(t / 420 + i * 0.8) * 1.4;
		const lit = reduced || Math.sin(t / 260 + i * 0.9) > -0.2;
		ctx.fillStyle = i % 2 === 0 ? '#f6f1e3' : '#d6452f';
		ctx.beginPath();
		ctx.ellipse(gx, y + bob, 5, 3, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = '#2b3038';
		ctx.fillRect(gx - 0.8, y - 7 + bob, 1.6, 8);
		if (lit) {
			const glow = ctx.createRadialGradient(gx, y - 9 + bob, 0.5, gx, y - 9 + bob, 9);
			glow.addColorStop(0, 'rgba(255,225,120,0.7)');
			glow.addColorStop(1, 'rgba(255,225,120,0)');
			ctx.fillStyle = glow;
			ctx.fillRect(gx - 9, y - 18 + bob, 18, 18);
			circle(ctx, gx, y - 9 + bob, 1.6, '#fff3c0');
		}
		ctx.fillStyle = 'rgba(255,220,130,0.18)';
		ctx.fillRect(gx - 1.5, y + 6, 3, 10);
	}

	ctx.font = '800 15px system-ui, sans-serif';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.lineWidth = 4;
	ctx.strokeStyle = 'rgba(5,12,20,0.9)';
	ctx.strokeText(label, WORLD_WIDTH / 2, y - 20);
	ctx.fillStyle = '#ffe9a0';
	ctx.fillText(label, WORLD_WIDTH / 2, y - 20);
}

/* ------------------------------------------------------------------------ the safe lane */

/** The channel marks and soft edge glow that frame the water the ship can use */
function drawLane(
	ctx: CanvasRenderingContext2D,
	b: Bounds,
	dist: number,
	t: number,
	reduced: boolean
) {
	const { left, right } = corridor(dist);
	for (const side of [-1, 1] as const) {
		const x = side < 0 ? left : right;
		const glow = ctx.createLinearGradient(x, 0, x - side * 34, 0);
		glow.addColorStop(0, 'rgba(120,230,200,0.1)');
		glow.addColorStop(1, 'rgba(120,230,200,0)');
		ctx.fillStyle = glow;
		ctx.fillRect(side < 0 ? x : x - 34, b.y0, 34, b.y1 - b.y0);
	}

	const spacing = 86;
	const from = Math.floor((b.y0 - dist) / spacing) - 1;
	const to = Math.floor((b.y1 - dist) / spacing) + 1;
	for (let n = from; n <= to; n++) {
		const y = n * spacing + dist;
		for (const side of [-1, 1] as const) {
			const x = (side < 0 ? left : right) - side * 7;
			const green = side > 0;
			const blink = reduced || Math.sin(t / 500 + n * 1.7) > 0;
			// A little nun buoy with its light
			ctx.fillStyle = 'rgba(10,16,22,0.5)';
			ctx.beginPath();
			ctx.ellipse(x + 1, y + 6, 5, 3, 0, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = green ? '#3fae6a' : '#d6452f';
			ctx.beginPath();
			ctx.moveTo(x - 3.4, y + 4);
			ctx.lineTo(x, y - 3);
			ctx.lineTo(x + 3.4, y + 4);
			ctx.closePath();
			ctx.fill();
			ctx.fillStyle = '#2b3038';
			ctx.fillRect(x - 0.7, y - 9, 1.4, 7);
			if (blink) {
				const rgb = green ? '110,255,170' : '255,120,100';
				const halo = ctx.createRadialGradient(x, y - 10, 0.5, x, y - 10, 8);
				halo.addColorStop(0, `rgba(${rgb},0.5)`);
				halo.addColorStop(1, `rgba(${rgb},0)`);
				ctx.fillStyle = halo;
				ctx.fillRect(x - 8, y - 18, 16, 16);
				circle(ctx, x, y - 10, 1.4, `rgb(${rgb})`);
			}
		}
	}
}

/* ------------------------------------------------------------------------------- the gulls */

function drawGulls(ctx: CanvasRenderingContext2D, b: Bounds, t: number, reduced: boolean) {
	ctx.strokeStyle = 'rgba(225,238,248,0.55)';
	ctx.lineWidth = 1.3;
	for (let i = 0; i < 5; i++) {
		const speed = 6 + hash(i + 2) * 10;
		const span = b.x1 - b.x0 + 80;
		const drift = reduced ? 0 : t / 1000;
		const x = b.x0 + ((hash(i) * 1000 + drift * speed) % span) - 40;
		const y =
			b.y0 + 40 + hash(i + 5) * (b.y1 - b.y0 - 80) + (reduced ? 0 : Math.sin(t / 2400 + i) * 12);
		const flap = reduced ? 0 : Math.sin(t / 190 + i * 1.9) * 0.5;
		const size = 4 + hash(i + 7) * 3;
		ctx.beginPath();
		ctx.moveTo(x - size, y + flap * size);
		ctx.quadraticCurveTo(x - size * 0.4, y - size * 0.5, x, y);
		ctx.quadraticCurveTo(x + size * 0.4, y - size * 0.5, x + size, y + flap * size);
		ctx.stroke();
	}
}

/* ---------------------------------------------------------------------------- the entities */

function circle(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	r: number,
	fill: string | CanvasGradient
) {
	ctx.fillStyle = fill;
	ctx.beginPath();
	ctx.arc(x, y, r, 0, Math.PI * 2);
	ctx.fill();
}

function drawMine(
	ctx: CanvasRenderingContext2D,
	e: Entity,
	y: number,
	t: number,
	reduced: boolean
) {
	const r = MINE_RADIUS;
	const bob = reduced ? 0 : Math.sin(t / 520 + e.id * 1.7) * 1.6;
	// A mine that is closing on the ship pulses faster and redder
	const urgency = y < SHIP_Y ? clamp01(1 - (SHIP_Y - y) / 260) : 0;
	const period = 1000 - 560 * urgency;
	const phase = ((t + e.id * 137) % period) / period;
	ctx.save();
	ctx.translate(e.x, y + bob);

	// Drifting mines leave ripples behind them
	if (e.vx !== 0) {
		ctx.strokeStyle = 'rgba(220,245,255,0.22)';
		ctx.lineWidth = 1.4;
		for (let i = 1; i <= 2; i++) {
			ctx.beginPath();
			ctx.ellipse(-Math.sign(e.vx) * (8 + i * 8), 8 + i * 3, r + i * 3, 4, 0, 0, Math.PI * 2);
			ctx.stroke();
		}
	}

	if (!reduced || urgency > 0.5) {
		ctx.strokeStyle = `rgba(255,70,60,${(1 - phase) * (0.25 + 0.55 * urgency)})`;
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.arc(0, 0, r + 3 + phase * 20, 0, Math.PI * 2);
		ctx.stroke();
	}

	// Shadow on the water
	ctx.fillStyle = 'rgba(0,0,0,0.32)';
	ctx.beginPath();
	ctx.ellipse(1, 6, r * 1.05, r * 0.45, 0, 0, Math.PI * 2);
	ctx.fill();

	// The mooring chain slipping into the sea
	ctx.strokeStyle = 'rgba(30,36,44,0.9)';
	ctx.lineWidth = 1.4;
	ctx.beginPath();
	ctx.moveTo(0, r - 2);
	ctx.quadraticCurveTo(4, r + 7, 1, r + 13);
	ctx.stroke();
	circle(ctx, 1, r + 13, 2, '#3a4148');

	// Contact horns all around the body
	for (let i = 0; i < 8; i++) {
		const a = (i / 8) * Math.PI * 2 + e.id * 0.6;
		ctx.save();
		ctx.rotate(a);
		ctx.fillStyle = '#525a66';
		ctx.beginPath();
		ctx.moveTo(r - 3, -2.4);
		ctx.lineTo(r + 5.5, -0.9);
		ctx.lineTo(r + 5.5, 0.9);
		ctx.lineTo(r - 3, 2.4);
		ctx.closePath();
		ctx.fill();
		circle(ctx, r + 6, 0, 1.5, '#9aa4b2');
		ctx.restore();
	}

	// The body, the equator band and its rivets
	const body = ctx.createRadialGradient(-4, -5, 2, 0, 0, r);
	body.addColorStop(0, '#9aa3b0');
	body.addColorStop(0.55, '#5a626e');
	body.addColorStop(1, '#242932');
	circle(ctx, 0, 0, r, body);
	ctx.strokeStyle = 'rgba(20,24,30,0.7)';
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.ellipse(0, 1, r - 1, r * 0.42, 0, 0, Math.PI * 2);
	ctx.stroke();
	for (let i = 0; i < 6; i++) {
		const a = (i / 6) * Math.PI * 2 + 0.4;
		circle(ctx, Math.cos(a) * (r - 4), Math.sin(a) * (r - 4), 0.9, 'rgba(190,200,210,0.5)');
	}

	// The lamp on top
	const blink = reduced ? 1 : Math.sin((t / period) * Math.PI * 2 + e.id) > 0 ? 1 : 0.25;
	const lampColor = e.vx !== 0 ? '255,170,40' : '255,50,40';
	const glow = ctx.createRadialGradient(0, -1, 0.5, 0, -1, 9);
	glow.addColorStop(0, `rgba(${lampColor},${0.5 * blink})`);
	glow.addColorStop(1, `rgba(${lampColor},0)`);
	ctx.fillStyle = glow;
	ctx.fillRect(-9, -10, 18, 18);
	circle(ctx, 0, -1, 3.2, `rgba(${lampColor},${blink})`);
	ctx.restore();
}

function drawDrone(
	ctx: CanvasRenderingContext2D,
	e: Entity,
	y: number,
	t: number,
	reduced: boolean
) {
	const sway = reduced ? 0 : Math.cos((t + e.phase) / 650) * 0.35;
	ctx.save();
	ctx.translate(e.x, y);
	// Its shadow slides over the water
	ctx.fillStyle = 'rgba(0,0,0,0.25)';
	ctx.beginPath();
	ctx.ellipse(8, 16, DRONE_RADIUS, 6, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.rotate(sway);
	ctx.fillStyle = '#20252d';
	ctx.beginPath();
	ctx.moveTo(0, 14);
	ctx.lineTo(-17, -6);
	ctx.lineTo(-6, -4);
	ctx.lineTo(0, -12);
	ctx.lineTo(6, -4);
	ctx.lineTo(17, -6);
	ctx.closePath();
	ctx.fill();
	ctx.strokeStyle = '#586270';
	ctx.lineWidth = 1.2;
	ctx.stroke();
	circle(ctx, 0, 2, 3, '#ff3b30');
	if (!reduced) {
		const spin = t / 30;
		ctx.strokeStyle = 'rgba(200,210,225,0.45)';
		ctx.lineWidth = 2;
		for (const px of [-14, 14]) {
			ctx.beginPath();
			ctx.ellipse(px, -7, 6, 1.6, spin, 0, Math.PI * 2);
			ctx.stroke();
		}
	}
	ctx.restore();
}

function drawPatrol(
	ctx: CanvasRenderingContext2D,
	e: Entity,
	y: number,
	t: number,
	reduced: boolean
) {
	const angle = Math.atan2(e.vy, e.vx);
	ctx.save();
	ctx.translate(e.x, y);
	ctx.rotate(angle);
	// A wake behind it
	ctx.strokeStyle = 'rgba(235,248,255,0.38)';
	ctx.lineWidth = 2;
	for (const s of [-1, 1]) {
		ctx.beginPath();
		ctx.moveTo(-18, s * 4);
		ctx.lineTo(-50, s * 12);
		ctx.stroke();
	}
	// The searchlight sweeping ahead of the bow
	const sweep = reduced ? 0 : Math.sin(t / 1100 + e.id) * 0.5;
	const reach = 150;
	const cone = ctx.createRadialGradient(8, 0, 4, 8, 0, reach);
	cone.addColorStop(0, 'rgba(255,246,200,0.3)');
	cone.addColorStop(0.55, 'rgba(255,246,200,0.12)');
	cone.addColorStop(1, 'rgba(255,246,200,0)');
	ctx.fillStyle = cone;
	ctx.beginPath();
	ctx.moveTo(8, 0);
	ctx.arc(8, 0, reach, sweep - 0.13, sweep + 0.13);
	ctx.closePath();
	ctx.fill();
	// Hull
	ctx.fillStyle = '#4d5764';
	ctx.beginPath();
	ctx.moveTo(26, 0);
	ctx.lineTo(10, -PATROL_RADIUS * 0.55);
	ctx.lineTo(-22, -PATROL_RADIUS * 0.55);
	ctx.lineTo(-24, 0);
	ctx.lineTo(-22, PATROL_RADIUS * 0.55);
	ctx.lineTo(10, PATROL_RADIUS * 0.55);
	ctx.closePath();
	ctx.fill();
	ctx.strokeStyle = '#20262e';
	ctx.lineWidth = 1.5;
	ctx.stroke();
	// Deck and cabin
	ctx.fillStyle = '#6e7987';
	ctx.beginPath();
	ctx.moveTo(18, 0);
	ctx.lineTo(8, -PATROL_RADIUS * 0.34);
	ctx.lineTo(-18, -PATROL_RADIUS * 0.34);
	ctx.lineTo(-19, 0);
	ctx.lineTo(-18, PATROL_RADIUS * 0.34);
	ctx.lineTo(8, PATROL_RADIUS * 0.34);
	ctx.closePath();
	ctx.fill();
	ctx.fillStyle = '#c9cfd8';
	ctx.fillRect(-12, -5, 14, 10);
	ctx.fillStyle = '#ffd98a';
	ctx.fillRect(-9, -3.5, 3, 3);
	ctx.fillRect(-4, -3.5, 3, 3);
	ctx.fillStyle = '#c0392b';
	ctx.fillRect(-13, -1.5, 3, 3);
	// Radar, spinning
	const spin = reduced ? 0.7 : t / 260;
	ctx.strokeStyle = '#d8dee6';
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(-5, -5);
	ctx.lineTo(-5, -12);
	ctx.stroke();
	ctx.save();
	ctx.translate(-5, -12);
	ctx.rotate(spin);
	ctx.beginPath();
	ctx.moveTo(-5, 0);
	ctx.lineTo(5, 0);
	ctx.stroke();
	ctx.restore();
	// Red and blue deck lights, with their glow
	const on = reduced ? true : Math.floor(t / 160) % 2 === 0;
	const red = on ? '255,59,48' : '59,107,255';
	const blue = on ? '59,107,255' : '255,59,48';
	for (const [ly, rgb] of [
		[-7, red],
		[7, blue]
	] as const) {
		const glow = ctx.createRadialGradient(-6, ly, 0.5, -6, ly, 9);
		glow.addColorStop(0, `rgba(${rgb},0.55)`);
		glow.addColorStop(1, `rgba(${rgb},0)`);
		ctx.fillStyle = glow;
		ctx.fillRect(-15, ly - 9, 18, 18);
		circle(ctx, -6, ly, 2.4, `rgb(${rgb})`);
	}
	ctx.restore();
}

function drawCrate(
	ctx: CanvasRenderingContext2D,
	e: Entity,
	y: number,
	t: number,
	reduced: boolean
) {
	const r = CRATE_RADIUS;
	const bob = reduced ? 0 : Math.sin(t / 460 + e.id) * 2;
	const tilt = reduced ? 0 : Math.sin(t / 700 + e.id * 2) * 0.14;
	ctx.save();
	ctx.translate(e.x, y + bob);
	const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r + 12);
	glow.addColorStop(0, 'rgba(255,214,90,0.4)');
	glow.addColorStop(1, 'rgba(255,214,90,0)');
	ctx.fillStyle = glow;
	ctx.fillRect(-r - 14, -r - 14, (r + 14) * 2, (r + 14) * 2);
	ctx.rotate(tilt);
	ctx.fillStyle = '#8a5a2b';
	ctx.fillRect(-r + 1, -r + 3, r * 2 - 2, r * 2 - 5);
	ctx.strokeStyle = '#5a3817';
	ctx.lineWidth = 1.4;
	ctx.strokeRect(-r + 1, -r + 3, r * 2 - 2, r * 2 - 5);
	ctx.beginPath();
	ctx.moveTo(-r + 1, 0);
	ctx.lineTo(r - 1, 0);
	ctx.stroke();
	// The grain sack on top
	ctx.fillStyle = '#f0c24a';
	ctx.beginPath();
	ctx.ellipse(0, -r + 3, r - 3, 6, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = '#d19a2a';
	ctx.fillRect(-1.2, -r - 3, 2.4, 4);
	ctx.restore();
}

function drawBuoy(
	ctx: CanvasRenderingContext2D,
	e: Entity,
	y: number,
	t: number,
	reduced: boolean
) {
	const bob = reduced ? 0 : Math.sin(t / 420 + e.id) * 2.4;
	const pulse = reduced ? 0.7 : 0.55 + 0.45 * Math.sin(t / 240);
	ctx.save();
	ctx.translate(e.x, y + bob);
	// Water ring and glow
	ctx.strokeStyle = 'rgba(255,150,170,0.22)';
	ctx.lineWidth = 1.4;
	ctx.beginPath();
	ctx.ellipse(0, 8, BUOY_RADIUS + 6, 5, 0, 0, Math.PI * 2);
	ctx.stroke();
	const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, BUOY_RADIUS + 16);
	glow.addColorStop(0, `rgba(255,120,150,${0.22 * pulse})`);
	glow.addColorStop(1, 'rgba(255,120,150,0)');
	ctx.fillStyle = glow;
	ctx.fillRect(
		-BUOY_RADIUS - 16,
		-BUOY_RADIUS - 16,
		(BUOY_RADIUS + 16) * 2,
		(BUOY_RADIUS + 16) * 2
	);
	ctx.fillStyle = 'rgba(0,0,0,0.25)';
	ctx.beginPath();
	ctx.ellipse(1, 6, BUOY_RADIUS * 0.9, 4, 0, 0, Math.PI * 2);
	ctx.fill();
	// The tower
	ctx.fillStyle = '#f2f2f2';
	ctx.beginPath();
	ctx.moveTo(-BUOY_RADIUS + 3, 8);
	ctx.lineTo(-6, -10);
	ctx.lineTo(6, -10);
	ctx.lineTo(BUOY_RADIUS - 3, 8);
	ctx.closePath();
	ctx.fill();
	ctx.strokeStyle = '#8d2630';
	ctx.lineWidth = 1.4;
	ctx.stroke();
	ctx.fillStyle = '#d6452f';
	ctx.fillRect(-BUOY_RADIUS + 6, -2, BUOY_RADIUS * 2 - 12, 5);
	// Lamp
	ctx.fillStyle = '#3a3f45';
	ctx.fillRect(-1.5, -13, 3, 4);
	circle(ctx, 0, -14, 2.6, `rgba(255,90,120,${0.55 + 0.45 * pulse})`);
	// A little heart: this one repairs
	ctx.fillStyle = '#ff5c7c';
	ctx.beginPath();
	ctx.moveTo(0, -19);
	ctx.bezierCurveTo(-8, -26, -12, -17, 0, -12);
	ctx.bezierCurveTo(12, -17, 8, -26, 0, -19);
	ctx.fill();
	ctx.restore();
}

function drawSweeperPickup(
	ctx: CanvasRenderingContext2D,
	e: Entity,
	y: number,
	t: number,
	reduced: boolean
) {
	const bob = reduced ? 0 : Math.sin(t / 500 + e.id) * 2;
	ctx.save();
	ctx.translate(e.x, y + bob);
	circle(ctx, 0, 0, SWEEPER_RADIUS + 10, 'rgba(100,255,180,0.16)');
	if (!reduced) {
		const ring = (t / 900 + e.id * 0.3) % 1;
		ctx.strokeStyle = `rgba(120,255,190,${(1 - ring) * 0.4})`;
		ctx.lineWidth = 1.4;
		ctx.beginPath();
		ctx.arc(0, 0, SWEEPER_RADIUS + 4 + ring * 14, Math.PI * 1.15, Math.PI * 1.85);
		ctx.stroke();
	}
	ctx.fillStyle = '#2f8f6f';
	ctx.beginPath();
	ctx.moveTo(0, -SWEEPER_RADIUS - 2);
	ctx.lineTo(9, 4);
	ctx.lineTo(7, SWEEPER_RADIUS);
	ctx.lineTo(-7, SWEEPER_RADIUS);
	ctx.lineTo(-9, 4);
	ctx.closePath();
	ctx.fill();
	ctx.strokeStyle = '#124c3a';
	ctx.lineWidth = 1.4;
	ctx.stroke();
	ctx.fillStyle = '#eafff6';
	ctx.fillRect(-1.8, -3, 3.6, 10);
	ctx.fillRect(-5, 0, 10, 3.6);
	// A sweeping net out behind
	ctx.strokeStyle = 'rgba(180,255,220,0.5)';
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.moveTo(-7, SWEEPER_RADIUS);
	ctx.lineTo(-15, SWEEPER_RADIUS + 10);
	ctx.moveTo(7, SWEEPER_RADIUS);
	ctx.lineTo(15, SWEEPER_RADIUS + 10);
	ctx.stroke();
	ctx.restore();
}

function drawEntity(
	ctx: CanvasRenderingContext2D,
	e: Entity,
	y: number,
	t: number,
	reduced: boolean
) {
	// Things fade in at the top so they never pop into view
	const alpha = clamp01((y + 30) / 50);
	if (alpha <= 0) return;
	ctx.globalAlpha = alpha;
	switch (e.kind) {
		case 'mine':
			drawMine(ctx, e, y, t, reduced);
			break;
		case 'drone':
			drawDrone(ctx, e, y, t, reduced);
			break;
		case 'patrol':
			drawPatrol(ctx, e, y, t, reduced);
			break;
		case 'crate':
			drawCrate(ctx, e, y, t, reduced);
			break;
		case 'buoy':
			drawBuoy(ctx, e, y, t, reduced);
			break;
		case 'sweeper':
			drawSweeperPickup(ctx, e, y, t, reduced);
			break;
	}
	ctx.globalAlpha = 1;
}

/** A pulsing arrow at the bank where a patrol boat is about to come in */
function drawPatrolWarning(ctx: CanvasRenderingContext2D, e: Entity, dist: number, t: number) {
	const { left, right } = corridor(dist);
	const side = e.vx > 0 ? -1 : 1;
	const x = side < 0 ? left + 20 : right - 20;
	const y = Math.max(34, e.y + 20);
	const pulse = 0.55 + 0.45 * Math.sin(t / 90);
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(-side, 1);
	ctx.fillStyle = `rgba(255,60,50,${pulse})`;
	ctx.strokeStyle = 'rgba(40,0,0,0.9)';
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(14, 0);
	ctx.lineTo(-6, -12);
	ctx.lineTo(-6, 12);
	ctx.closePath();
	ctx.stroke();
	ctx.fill();
	ctx.fillStyle = '#fff';
	ctx.font = '800 13px system-ui, sans-serif';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText('!', -1, 1);
	ctx.restore();
}

/* ------------------------------------------------------------------------------- the ships */

interface ShipLook {
	hull: string;
	trim: string;
	deck: string;
	length: number;
	width: number;
	hatches: number;
	/** Blunt bow for the bulker */
	blunt: boolean;
}

const LOOKS: Record<ShipId, ShipLook> = {
	coaster: {
		hull: '#d8dde4',
		trim: '#c0392b',
		deck: '#8e99a8',
		length: 38,
		width: 17,
		hatches: 2,
		blunt: false
	},
	freighter: {
		hull: '#b73a2e',
		trim: '#f2f2f2',
		deck: '#7d8795',
		length: 48,
		width: 22,
		hatches: 3,
		blunt: false
	},
	bulker: {
		hull: '#1f4f8f',
		trim: '#e3b23c',
		deck: '#6c7686',
		length: 58,
		width: 30,
		hatches: 4,
		blunt: true
	}
};

export function drawShip(
	ctx: CanvasRenderingContext2D,
	shipId: ShipId,
	x: number,
	y: number,
	roll: number,
	t: number,
	fill: number,
	reduced: boolean,
	hullOnly = false
) {
	const look = LOOKS[shipId];
	const L = look.length;
	const W = look.width;
	const cargo = clamp01(fill);
	const bob = reduced ? 0 : Math.sin(t / 430) * 1.2;
	ctx.save();
	ctx.translate(x, y + bob);
	if (!hullOnly) {
		// Wake: a diverging foam trail from the stern plus the propeller wash
		ctx.strokeStyle = 'rgba(235,248,255,0.45)';
		ctx.lineWidth = 2.2;
		ctx.setLineDash([14, 10]);
		ctx.lineDashOffset = reduced ? 0 : t / 45;
		for (const s of [-1, 1]) {
			ctx.beginPath();
			ctx.moveTo(s * (W / 2 - 3), L / 2 - 4);
			ctx.quadraticCurveTo(s * (W / 2 + 10), L / 2 + 26, s * (W / 2 + 24), L / 2 + 66);
			ctx.stroke();
		}
		ctx.setLineDash([]);
		ctx.strokeStyle = 'rgba(235,248,255,0.25)';
		ctx.lineWidth = 1.4;
		ctx.beginPath();
		ctx.moveTo(0, L / 2 + 2);
		ctx.lineTo(0, L / 2 + 34);
		ctx.stroke();
		ctx.fillStyle = 'rgba(235,248,255,0.3)';
		ctx.beginPath();
		ctx.ellipse(0, L / 2 + 4, W * 0.42, 5, 0, 0, Math.PI * 2);
		ctx.fill();
		// Bow wave
		ctx.strokeStyle = 'rgba(235,248,255,0.4)';
		ctx.lineWidth = 1.8;
		for (const s of [-1, 1]) {
			ctx.beginPath();
			ctx.moveTo(s * 3, -L / 2 + 2);
			ctx.quadraticCurveTo(s * (W / 2 + 8), -L / 2 + 14, s * (W / 2 + 16), -L / 2 + 34);
			ctx.stroke();
		}
		// A soft glow ahead of the bow lantern
		const bow = ctx.createRadialGradient(0, -L / 2, 2, 0, -L / 2, 26);
		bow.addColorStop(0, 'rgba(255,255,255,0.38)');
		bow.addColorStop(1, 'rgba(255,255,255,0)');
		ctx.fillStyle = bow;
		ctx.fillRect(-28, -L / 2 - 26, 56, 52);
		const lamp = ctx.createRadialGradient(0, -L / 2 - 34, 4, 0, -L / 2 - 34, 74);
		lamp.addColorStop(0, 'rgba(255,240,190,0.16)');
		lamp.addColorStop(1, 'rgba(255,240,190,0)');
		ctx.fillStyle = lamp;
		ctx.fillRect(-74, -L / 2 - 108, 148, 148);
	}
	ctx.rotate(roll);
	// Shadow under the hull
	ctx.fillStyle = 'rgba(0,0,0,0.3)';
	ctx.beginPath();
	ctx.ellipse(2, 5, W / 2 + 3, L / 2 + 3, 0, 0, Math.PI * 2);
	ctx.fill();
	// Hull
	ctx.beginPath();
	if (look.blunt) {
		ctx.moveTo(-W / 2 + 4, -L / 2);
		ctx.lineTo(W / 2 - 4, -L / 2);
		ctx.quadraticCurveTo(W / 2 + 1, -L / 2 + 6, W / 2, -L / 2 + 14);
	} else {
		ctx.moveTo(0, -L / 2 - 6);
		ctx.quadraticCurveTo(W / 2 + 2, -L / 2 + 8, W / 2, -L / 2 + 16);
	}
	ctx.lineTo(W / 2, L / 2 - 4);
	ctx.quadraticCurveTo(W / 2 - 2, L / 2, W / 2 - 6, L / 2);
	ctx.lineTo(-W / 2 + 6, L / 2);
	ctx.quadraticCurveTo(-W / 2 + 2, L / 2, -W / 2, L / 2 - 4);
	ctx.lineTo(-W / 2, -L / 2 + 16);
	if (look.blunt) {
		ctx.quadraticCurveTo(-W / 2 - 1, -L / 2 + 6, -W / 2 + 4, -L / 2);
	} else {
		ctx.quadraticCurveTo(-W / 2 - 2, -L / 2 + 8, 0, -L / 2 - 6);
	}
	ctx.closePath();
	const hull = ctx.createLinearGradient(-W / 2, 0, W / 2, 0);
	hull.addColorStop(0, shade(look.hull, -0.28));
	hull.addColorStop(0.42, look.hull);
	hull.addColorStop(1, shade(look.hull, 0.2));
	ctx.fillStyle = hull;
	ctx.fill();
	ctx.lineWidth = 1.6;
	ctx.strokeStyle = 'rgba(10,18,28,0.85)';
	ctx.stroke();

	// Deck
	const deckW = W - 8;
	ctx.fillStyle = look.deck;
	ctx.fillRect(-deckW / 2, -L / 2 + 10, deckW, L - 24);
	ctx.strokeStyle = 'rgba(0,0,0,0.18)';
	ctx.lineWidth = 0.8;
	for (let py = -L / 2 + 14; py < L / 2 - 14; py += 6) {
		ctx.beginPath();
		ctx.moveTo(-deckW / 2 + 1, py);
		ctx.lineTo(deckW / 2 - 1, py);
		ctx.stroke();
	}

	// Holds, heaped with grain as the cargo comes aboard
	const hatchTop = -L / 2 + 12;
	const hatchH = Math.max(4, (L - 26) / look.hatches - 3);
	for (let i = 0; i < look.hatches; i++) {
		const hy = hatchTop + i * (hatchH + 3);
		const share = clamp01(cargo * look.hatches - i);
		ctx.fillStyle = '#1d232b';
		ctx.fillRect(-deckW / 2 + 3, hy, deckW - 6, hatchH);
		if (share > 0) {
			const mound = hatchH * (0.3 + share * 0.62);
			const grain = ctx.createLinearGradient(0, hy + hatchH - mound, 0, hy + hatchH);
			grain.addColorStop(0, '#ffe28a');
			grain.addColorStop(0.5, '#f0c24a');
			grain.addColorStop(1, '#a97a1c');
			ctx.fillStyle = grain;
			ctx.beginPath();
			ctx.moveTo(-deckW / 2 + 4, hy + hatchH);
			ctx.quadraticCurveTo(0, hy + hatchH - mound * 1.5, deckW / 2 - 4, hy + hatchH);
			ctx.closePath();
			ctx.fill();
			// Kernel speckles
			ctx.fillStyle = 'rgba(120,80,20,0.35)';
			for (let g = 0; g < 8; g++) {
				const gx = -deckW / 2 + 6 + hash(g + i * 9) * (deckW - 12);
				const gy = hy + hatchH - hash(g + i * 13) * mound * 0.9;
				ctx.fillRect(gx, gy, 1.2, 0.8);
			}
			// A full hold spills a little over the coaming
			if (share >= 0.98) {
				ctx.fillStyle = '#f4c542';
				ctx.beginPath();
				ctx.ellipse(0, hy + 1, deckW * 0.3, 2.6, 0, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		// Coaming and a cross beam
		ctx.strokeStyle = '#58616d';
		ctx.lineWidth = 1.2;
		ctx.strokeRect(-deckW / 2 + 2.5, hy - 0.5, deckW - 5, hatchH + 1);
		ctx.fillStyle = 'rgba(90,100,112,0.8)';
		ctx.fillRect(-deckW / 2 + 3, hy + hatchH / 2 - 0.6, deckW - 6, 1.2);
	}

	// Stern house: bridge block, funnel, mast with a turning radar
	const bridgeTop = L / 2 - 13;
	ctx.fillStyle = '#e7e2d6';
	ctx.fillRect(-deckW / 2 + 1, bridgeTop, deckW - 2, 10);
	ctx.fillStyle = '#2b3540';
	for (let i = 0; i < 3; i++) {
		ctx.fillRect(-deckW / 2 + 4 + i * ((deckW - 8) / 3), bridgeTop + 2, (deckW - 8) / 3 - 1.5, 3);
	}
	ctx.fillStyle = 'rgba(255,214,140,0.85)';
	ctx.fillRect(-deckW / 2 + 5, bridgeTop + 2.5, 2.4, 2);
	ctx.fillRect(deckW / 2 - 8, bridgeTop + 2.5, 2.4, 2);
	// Funnel
	ctx.fillStyle = look.trim;
	ctx.beginPath();
	ctx.ellipse(0, bridgeTop + 3, 4.2, 4.8, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = '#1b222b';
	ctx.beginPath();
	ctx.ellipse(0, bridgeTop + 2.4, 3, 3.2, 0, 0, Math.PI * 2);
	ctx.fill();
	// Smoke drifting off the funnel
	if (!hullOnly && !reduced) {
		for (let i = 0; i < 4; i++) {
			const age = ((t / 1000 + i * 0.85) % 3.4) / 3.4;
			const alpha = (1 - age) * 0.22;
			circle(
				ctx,
				Math.sin(age * 5 + i) * 4,
				bridgeTop + 8 + age * 26,
				2.5 + age * 7,
				`rgba(150,160,175,${alpha})`
			);
		}
	}
	ctx.strokeStyle = '#c9cfd8';
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(0, bridgeTop - 5);
	ctx.lineTo(0, bridgeTop - 15);
	ctx.stroke();
	const spin = reduced ? 0.6 : t / 480;
	ctx.save();
	ctx.translate(0, bridgeTop - 15);
	ctx.rotate(spin);
	ctx.beginPath();
	ctx.moveTo(-4, 0);
	ctx.lineTo(4, 0);
	ctx.stroke();
	ctx.restore();

	// Foremast, windlass and the railings along the deck
	ctx.strokeStyle = '#c9cfd8';
	ctx.beginPath();
	ctx.moveTo(0, -L / 2 + 13);
	ctx.lineTo(0, -L / 2 + 3);
	ctx.stroke();
	circle(ctx, 0, -L / 2 + 2, 1.6, '#fff3c0');
	ctx.fillStyle = '#3a4148';
	ctx.fillRect(-3, -L / 2 + 14, 6, 3);
	ctx.strokeStyle = 'rgba(220,228,238,0.35)';
	ctx.lineWidth = 0.7;
	ctx.beginPath();
	for (let ry = -L / 2 + 16; ry < L / 2 - 4; ry += 4) {
		ctx.moveTo(-deckW / 2 - 1, ry);
		ctx.lineTo(-deckW / 2 - 1, ry + 2);
		ctx.moveTo(deckW / 2 + 1, ry);
		ctx.lineTo(deckW / 2 + 1, ry + 2);
	}
	ctx.stroke();

	// Navigation lights
	circle(ctx, -W / 2 + 2, -L / 2 + 16, 1.8, '#ff4d4d');
	circle(ctx, W / 2 - 2, -L / 2 + 16, 1.8, '#4dff88');
	ctx.restore();
}

/* ------------------------------------------------------------------------------ effects */

function drawFx(ctx: CanvasRenderingContext2D, fx: Fx) {
	for (const r of fx.rings) {
		const p = r.ageMs / r.lifeMs;
		const eased = 1 - (1 - p) * (1 - p);
		ctx.strokeStyle = r.color;
		ctx.globalAlpha = (1 - p) * 0.85;
		if (r.kind === 'pulse') {
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.ellipse(r.x, r.y, r.radius * eased, r.radius * eased * 0.45, 0, 0, Math.PI * 2);
			ctx.stroke();
		} else if (r.kind === 'sweep') {
			ctx.lineWidth = 4 * (1 - p) + 1;
			ctx.beginPath();
			ctx.arc(r.x, r.y, r.radius * eased, Math.PI * 1.18, Math.PI * 1.82);
			ctx.stroke();
		} else {
			ctx.lineWidth = r.kind === 'shock' ? 5 * (1 - p) + 1 : 2.5;
			ctx.beginPath();
			ctx.arc(r.x, r.y, r.radius * eased, 0, Math.PI * 2);
			ctx.stroke();
		}
	}
	ctx.globalAlpha = 1;
	for (const p of fx.particles) {
		const k = p.ageMs / p.lifeMs;
		switch (p.kind) {
			case 'spark':
				ctx.globalCompositeOperation = 'lighter';
				ctx.globalAlpha = 1 - k;
				circle(ctx, p.x, p.y, p.size * (1 - k * 0.5), p.color);
				ctx.globalCompositeOperation = 'source-over';
				break;
			case 'debris':
			case 'grain':
				ctx.save();
				ctx.translate(p.x, p.y);
				ctx.rotate(p.rot);
				ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
				ctx.fillStyle = p.color;
				if (p.kind === 'grain') ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
				else ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
				ctx.restore();
				break;
			case 'smoke':
				ctx.globalAlpha = 0.5 * (1 - k);
				circle(ctx, p.x, p.y, p.size * (0.6 + k), p.color);
				break;
			case 'drop':
				ctx.globalAlpha = 0.9 * (1 - k * k);
				circle(ctx, p.x, p.y, p.size, p.color);
				break;
			case 'foam':
				ctx.globalAlpha = 0.5 * (1 - k);
				ctx.fillStyle = p.color;
				ctx.beginPath();
				ctx.ellipse(p.x, p.y, p.size * (1 + k * 1.6), p.size * 0.7, 0, 0, Math.PI * 2);
				ctx.fill();
				break;
			case 'bubble':
				ctx.globalAlpha = 0.6 * (1 - k);
				ctx.strokeStyle = p.color;
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
				ctx.stroke();
				break;
		}
	}
	ctx.globalAlpha = 1;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.lineJoin = 'round';
	for (const text of fx.texts) {
		const k = text.ageMs / text.lifeMs;
		const pop = k < 0.12 ? 0.6 + (k / 0.12) * 0.55 : 1.15 - Math.min(0.15, (k - 0.12) * 0.4);
		ctx.save();
		ctx.translate(text.x, text.y);
		ctx.scale(pop, pop);
		ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
		ctx.font = `800 ${text.big ? 21 : 14}px system-ui, sans-serif`;
		ctx.lineWidth = 4;
		ctx.strokeStyle = 'rgba(4,10,20,0.9)';
		ctx.strokeText(text.text, 0, 0);
		ctx.fillStyle = text.color;
		ctx.fillText(text.text, 0, 0);
		ctx.restore();
	}
	ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------------------------ the scene */

export function drawScene(ctx: CanvasRenderingContext2D, state: GrainState, o: SceneOptions) {
	const { width, height, timeMs: t, fx } = o;
	const reduced = o.reducedMotion;
	const view = worldView(width, height);
	const dist = state.distance + state.speed * o.ahead;
	const storm = waveThreat(waveAt(dist)) === 'storm' ? 1 : 0;
	const spec = SHIPS[state.shipId];

	const shakeK = fx.shakeMs > 0 ? fx.shakeMs / SHAKE_MS : 0;
	const shakeX = shakeK > 0 ? Math.sin(t / 17) * fx.shakeStrength * shakeK * view.scale : 0;
	const shakeY = shakeK > 0 ? Math.cos(t / 13) * fx.shakeStrength * shakeK * view.scale : 0;
	// The camera leans a little towards the ship, so the layers slide against each other
	const camShift = reduced ? 0 : (WORLD_WIDTH / 2 - state.shipX) * 0.05;

	const bounds: Bounds = {
		x0: -view.left / view.scale,
		y0: -view.top / view.scale,
		x1: (width - view.left) / view.scale,
		y1: (height - view.top) / view.scale
	};

	ctx.save();
	ctx.translate(view.left + shakeX, view.top + shakeY);
	ctx.scale(view.scale, view.scale);

	drawSea(ctx, bounds, dist, t, camShift, storm, reduced);
	ctx.save();
	ctx.translate(camShift * 0.8, 0);
	drawBanks(ctx, bounds, dist, t, reduced);
	drawPort(ctx, state, dist, t, o.portLabel, reduced);
	ctx.restore();
	drawLane(ctx, bounds, dist, t, reduced);
	drawGulls(ctx, bounds, t, reduced);

	ctx.save();
	ctx.translate(camShift, 0);
	// Wake foam sits under everything that floats
	const entities = state.entities.toSorted((a, b) => a.y - b.y);
	for (const e of entities) {
		if (e.warnMs > 0) {
			drawPatrolWarning(ctx, e, dist, t);
			continue;
		}
		const x = e.x + (e.kind === 'patrol' || (e.kind === 'mine' && e.vx !== 0) ? e.vx * o.ahead : 0);
		const y = e.y + e.vy * o.ahead;
		drawEntity(ctx, x === e.x ? e : { ...e, x }, y, t, reduced);
	}

	const lean = (state.targetX - state.shipX) * 0.0035;
	const roll = reduced ? 0 : Math.max(-0.22, Math.min(0.22, lean)) + Math.sin(t / 620) * 0.025;
	const flicker = state.invulnMs > 0 && !reduced && Math.floor(t / 90) % 2 === 0;
	if (!state.over) {
		ctx.globalAlpha = flicker ? 0.35 : 1;
		const shipX = state.shipX + (state.targetX - state.shipX) * Math.min(1, o.ahead * spec.steer);
		drawShip(
			ctx,
			state.shipId,
			shipX,
			SHIP_Y,
			roll,
			t,
			spec.hold > 0 ? state.hold / spec.hold : 0,
			reduced
		);
		ctx.globalAlpha = 1;
	}
	drawFx(ctx, fx);
	ctx.restore();

	ctx.restore();

	// Screen-space finish: night vignette, rain and lightning, the hit flash
	const vignette = cachedGradient(ctx, `grain:vignette:${width}x${height}:${storm}`, (c) => {
		const g = c.createRadialGradient(
			width / 2,
			height * 0.55,
			Math.min(width, height) * 0.45,
			width / 2,
			height * 0.55,
			Math.max(width, height) * 0.8
		);
		g.addColorStop(0, 'rgba(2,8,18,0)');
		g.addColorStop(1, `rgba(2,8,18,${0.55 + storm * 0.15})`);
		return g;
	});
	ctx.fillStyle = vignette;
	ctx.fillRect(0, 0, width, height);

	if (storm && !reduced) {
		ctx.strokeStyle = 'rgba(190,215,235,0.3)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		for (let i = 0; i < 70; i++) {
			const x = (hash(i) * (width + 80) - ((t * 0.12) % 80)) % width;
			const y = (hash(i + 99) * height + t * 0.7) % height;
			ctx.moveTo(x, y);
			ctx.lineTo(x - 5, y + 14);
		}
		ctx.stroke();
		const bolt = Math.sin(t / 2300) * Math.sin(t / 770);
		if (bolt > 0.93) {
			ctx.fillStyle = `rgba(220,235,255,${(bolt - 0.93) * 5})`;
			ctx.fillRect(0, 0, width, height);
		}
	}

	if (fx.flashMs > 0) {
		const k = fx.flashMs / FLASH_MS;
		const flash = ctx.createRadialGradient(
			width / 2,
			height / 2,
			Math.min(width, height) * 0.2,
			width / 2,
			height / 2,
			Math.max(width, height) * 0.75
		);
		flash.addColorStop(0, 'rgba(255,255,255,0)');
		flash.addColorStop(1, hexAlpha(fx.flashColor, k * (reduced ? 0.25 : 0.55)));
		ctx.fillStyle = flash;
		ctx.fillRect(0, 0, width, height);
	}
}

function hexAlpha(hex: string, alpha: number): string {
	const n = parseInt(hex.slice(1), 16);
	return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${clamp01(alpha).toFixed(3)})`;
}
