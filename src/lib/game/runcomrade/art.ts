/*
 * Run Comrade sprites, drawn with canvas paths in the game's chunky cartoon style (thick ink outline,
 * flat colors). Every function takes the point where the thing touches the ground (x, y) and a scale
 * s (1 is the size at the runner's feet), so the same drawing serves the perspective course and the
 * small pictures in the how-to-play legend. Everything is original, generic and bloodless.
 *
 * The optional last arguments (a seed, a clock, a blink) only ever add life to a drawing; a call
 * without them gives the same still picture the legend uses.
 */
import { LANE_W } from './projection';

export const INK = '#111111';
export const PAPER = '#ffffff';
export const SAND = '#e8e1bc';
export const KHAKI = '#7c8c5c';
export const OLIVE = '#5f6f3c';
export const OLIVE_DARK = '#46532b';
export const TIE_RED = '#e5484d';
export const YELLOW = '#f5c83a';
export const MUSTARD = '#ddb93c';
export const SKIN = '#f6c9a0';
export const SLATE = '#6a7c9b';
export const DIRT = '#b99a62';
export const GREEN = '#6f9a3a';
export const GRASS_DARK = '#4f7030';
export const GRASS_LIGHT = '#a8bd82';
export const SKY_BLUE = '#7cc7ea';
export const CREAM = '#f6efd8';
export const WOOD = '#a87a45';
export const RUST = '#b4623a';

type Ctx = CanvasRenderingContext2D;

/** Blends two #rrggbb colors: the weather tints every part of the scene with it */
export function mixColor(from: string, to: string, amount: number): string {
	const t = Math.min(1, Math.max(0, amount));
	const channel = (hex: string, index: number) =>
		parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
	const part = (index: number) =>
		Math.round(channel(from, index) + (channel(to, index) - channel(from, index)) * t);
	return '#' + [0, 1, 2].map((index) => part(index).toString(16).padStart(2, '0')).join('');
}

function outline(ctx: Ctx, s: number, width = 2.2) {
	ctx.lineWidth = Math.max(0.8, width * Math.min(1, Math.max(0.45, s)));
	ctx.strokeStyle = INK;
	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';
}

function fillStroke(ctx: Ctx, fill: string, s: number, width?: number) {
	ctx.fillStyle = fill;
	ctx.fill();
	outline(ctx, s, width);
	ctx.stroke();
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
	ctx.beginPath();
	ctx.roundRect(x, y, w, h, r);
}

/** The path of a five-pointed (or n-pointed) star, without filling it */
function starPath(
	ctx: Ctx,
	x: number,
	y: number,
	outer: number,
	inner: number,
	points = 5,
	rotation = 0
) {
	ctx.beginPath();
	for (let i = 0; i < points * 2; i++) {
		const radius = i % 2 === 0 ? outer : inner;
		const angle = rotation + (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
		const px = x + Math.cos(angle) * radius;
		const py = y + Math.sin(angle) * radius;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();
}

/** A filled cartoon star, for impacts and stumbles */
export function drawStar(ctx: Ctx, x: number, y: number, r: number, color: string, rotation = 0) {
	starPath(ctx, x, y, r, r * 0.45, 5, rotation);
	ctx.fillStyle = color;
	ctx.fill();
	outline(ctx, 1, 1.3);
	ctx.stroke();
}

/** A four-point twinkle, for pickups and dust catching the light */
export function drawSparkle(ctx: Ctx, x: number, y: number, r: number, color = PAPER, alpha = 1) {
	ctx.save();
	ctx.globalAlpha *= alpha;
	ctx.beginPath();
	ctx.moveTo(x, y - r);
	ctx.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y);
	ctx.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
	ctx.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y);
	ctx.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r);
	ctx.closePath();
	ctx.fillStyle = color;
	ctx.fill();
	ctx.restore();
}

/** A soft round dust puff: a few offset ellipses, no outline */
export function drawDustPuff(ctx: Ctx, x: number, y: number, r: number, alpha = 0.3) {
	if (alpha <= 0 || r <= 0) return;
	ctx.save();
	ctx.globalAlpha *= alpha;
	ctx.fillStyle = CREAM;
	for (const [dx, dy, k] of [
		[0, 0, 1],
		[-r * 0.7, -r * 0.1, 0.65],
		[r * 0.65, -r * 0.2, 0.7],
		[-r * 0.2, -r * 0.45, 0.55]
	]) {
		ctx.beginPath();
		ctx.ellipse(x + dx, y + dy, r * k, r * k * 0.7, 0, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}

/** A drifting sunflower petal, used by the particle layer */
export function drawPetal(ctx: Ctx, x: number, y: number, r: number, rotation: number) {
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(rotation);
	ctx.beginPath();
	ctx.ellipse(0, 0, r, r * 0.42, 0, 0, Math.PI * 2);
	ctx.fillStyle = YELLOW;
	ctx.fill();
	ctx.lineWidth = Math.max(0.5, r * 0.16);
	ctx.strokeStyle = '#c99a1e';
	ctx.stroke();
	ctx.restore();
}

/** A tuft of grass blades, for the track edges and the foreground */
export function drawGrassTuft(ctx: Ctx, x: number, y: number, s: number, sway = 0, color = GREEN) {
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(s, s);
	ctx.beginPath();
	for (const [dx, h, bend] of [
		[-5, 12, -3],
		[-1, 17, -1],
		[3, 14, 2],
		[6, 9, 4]
	]) {
		ctx.moveTo(dx, 0);
		ctx.quadraticCurveTo(dx + bend * 0.3 + sway * 2, -h * 0.6, dx + bend + sway * 4, -h);
	}
	ctx.lineCap = 'round';
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.6;
	ctx.stroke();
	ctx.strokeStyle = color;
	ctx.lineWidth = 1.4;
	ctx.stroke();
	ctx.restore();
}

/** A small pebble with a highlight, scattered along the track */
export function drawPebble(ctx: Ctx, x: number, y: number, r: number, color = '#9a9a8a') {
	ctx.beginPath();
	ctx.ellipse(x, y, r, r * 0.62, 0, 0, Math.PI * 2);
	ctx.fillStyle = color;
	ctx.fill();
	ctx.beginPath();
	ctx.ellipse(x - r * 0.3, y - r * 0.2, r * 0.35, r * 0.2, 0, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(255,255,255,0.4)';
	ctx.fill();
}

/** A sunflower on a stalk; `height` is the stalk length at scale 1, `sway` an angle in radians */
export function drawSunflower(
	ctx: Ctx,
	x: number,
	y: number,
	s: number,
	height = 46,
	sway = 0,
	seed = 0
) {
	const top = { x: x + Math.sin(sway) * height * 0.18 * s, y: y - height * s };
	// Stalk
	ctx.beginPath();
	ctx.moveTo(x, y);
	ctx.quadraticCurveTo(x, y - height * 0.55 * s, top.x, top.y);
	ctx.strokeStyle = INK;
	ctx.lineWidth = Math.max(1.5, 5 * s);
	ctx.lineCap = 'round';
	ctx.stroke();
	ctx.strokeStyle = GREEN;
	ctx.lineWidth = Math.max(0.8, 2.8 * s);
	ctx.stroke();
	// Leaves, two pairs at different heights with a vein each (one leaf when tiny)
	const leaves: readonly (readonly [number, number])[] =
		s < 0.3
			? ([[1, 0.5]] as const)
			: ([
					[-1, 0.34],
					[1, 0.5],
					[-1, 0.62]
				] as const);
	for (const [side, at] of leaves) {
		const ly = y - height * at * s;
		ctx.beginPath();
		ctx.ellipse(x + side * 7 * s, ly, 7 * s, 3.2 * s, side * -0.5, 0, Math.PI * 2);
		fillStroke(ctx, GREEN, s, 1.4);
		ctx.beginPath();
		ctx.moveTo(x + side * 3 * s, ly);
		ctx.lineTo(x + side * 11 * s, ly - 1.4 * s);
		ctx.strokeStyle = GRASS_DARK;
		ctx.lineWidth = Math.max(0.5, 0.9 * s);
		ctx.stroke();
	}
	// Head: petals around a brown disc
	const r = 11 * s;
	const turn = seed * Math.PI * 2;
	if (s < 0.3) {
		ctx.beginPath();
		ctx.arc(top.x, top.y, r * 1.35, 0, Math.PI * 2);
		ctx.fillStyle = YELLOW;
		ctx.fill();
		ctx.beginPath();
		ctx.arc(top.x, top.y, r * 0.6, 0, Math.PI * 2);
		ctx.fillStyle = '#6b4423';
		ctx.fill();
		return;
	}
	const petals = s >= 0.5 ? 10 : 6;
	for (let i = 0; i < petals; i++) {
		const angle = turn + (i / petals) * Math.PI * 2;
		ctx.beginPath();
		ctx.ellipse(
			top.x + Math.cos(angle) * r * 1.05,
			top.y + Math.sin(angle) * r * 1.05,
			r * 0.62,
			r * 0.3,
			angle,
			0,
			Math.PI * 2
		);
		fillStroke(ctx, i % 2 ? YELLOW : MUSTARD, s, 1.2);
	}
	ctx.beginPath();
	ctx.arc(top.x, top.y, r * 0.78, 0, Math.PI * 2);
	fillStroke(ctx, '#6b4423', s, 1.6);
	if (s < 0.5) return;
	// Seeds in a spiral, shaded so the disc reads as a dome
	ctx.fillStyle = '#4a2e18';
	for (let i = 0; i < 9; i++) {
		const angle = turn + i * 2.399;
		const radius = r * 0.62 * Math.sqrt(i / 9);
		ctx.beginPath();
		ctx.arc(
			top.x + Math.cos(angle) * radius,
			top.y + Math.sin(angle) * radius,
			Math.max(0.5, r * 0.1),
			0,
			Math.PI * 2
		);
		ctx.fill();
	}
	ctx.beginPath();
	ctx.ellipse(top.x - r * 0.25, top.y - r * 0.3, r * 0.32, r * 0.18, -0.6, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(255,255,255,0.16)';
	ctx.fill();
	// Now and then a bee hovers by the head
	if (seed > 0.86) {
		const bx = top.x + r * 1.2;
		const by = top.y - r * 0.9;
		ctx.beginPath();
		ctx.ellipse(bx - 3 * s, by, 4 * s, 2.4 * s, -0.5, 0, Math.PI * 2);
		ctx.fillStyle = 'rgba(255,255,255,0.75)';
		ctx.fill();
		ctx.beginPath();
		ctx.ellipse(bx, by, 3.4 * s, 2.2 * s, 0.2, 0, Math.PI * 2);
		fillStroke(ctx, MUSTARD, s, 1);
		ctx.beginPath();
		ctx.moveTo(bx - 1 * s, by - 1.6 * s);
		ctx.lineTo(bx - 1 * s, by + 1.6 * s);
		ctx.strokeStyle = INK;
		ctx.lineWidth = Math.max(0.5, 0.8 * s);
		ctx.stroke();
	}
}

/** A ditch across a lane: a dark trench with a crumbly lip and warning stakes */
export function drawDitch(ctx: Ctx, x: number, y: number, s: number, time = 0) {
	const w = LANE_W * 0.9 * s;
	const h = 30 * s;
	// Dusty halo on the ground
	ctx.beginPath();
	ctx.ellipse(x, y + 2 * s, w * 0.62, h * 0.42, 0, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(90, 62, 28, 0.16)';
	ctx.fill();
	// Cracked lip around the hole
	ctx.beginPath();
	ctx.ellipse(x, y, w / 2 + 6 * s, h / 2 + 5 * s, 0, 0, Math.PI * 2);
	fillStroke(ctx, '#8a6a3a', s);
	ctx.beginPath();
	ctx.ellipse(x, y - 1 * s, w / 2 + 2 * s, h / 2 + 1.5 * s, 0, 0, Math.PI * 2);
	ctx.fillStyle = '#a4834e';
	ctx.fill();
	// The hole: a sunken wall on the near side and a dark bottom
	ctx.beginPath();
	ctx.ellipse(x, y + 3 * s, w / 2, h / 2, 0, 0, Math.PI * 2);
	fillStroke(ctx, '#2e1d10', s, 1.6);
	ctx.beginPath();
	ctx.ellipse(x, y + 6 * s, w / 2 - 2 * s, h / 2 - 2 * s, 0, 0, Math.PI);
	ctx.fillStyle = '#1c1109';
	ctx.fill();
	// Muddy water at the bottom, glinting as the light moves
	ctx.beginPath();
	ctx.ellipse(x - w * 0.1, y + h * 0.1, w * 0.24, h * 0.09, 0, 0, Math.PI * 2);
	ctx.fillStyle = '#4b6a8a';
	ctx.fill();
	ctx.beginPath();
	ctx.ellipse(
		x - w * 0.1 + Math.sin(time * 2.4) * 3 * s,
		y + h * 0.1,
		w * 0.09,
		h * 0.035,
		0,
		0,
		Math.PI * 2
	);
	ctx.fillStyle = 'rgba(180, 220, 255, 0.5)';
	ctx.fill();
	// Cracks running out from the lip
	ctx.strokeStyle = 'rgba(70, 44, 20, 0.55)';
	ctx.lineWidth = Math.max(0.8, 1.4 * s);
	for (const [angle, reach] of [
		[-0.5, 13],
		[0.35, 10],
		[2.5, 12],
		[3.4, 8]
	]) {
		ctx.beginPath();
		ctx.moveTo(x + Math.cos(angle) * w * 0.5, y + Math.sin(angle) * h * 0.5);
		ctx.lineTo(
			x + Math.cos(angle) * (w * 0.5 + reach * s),
			y + Math.sin(angle) * (h * 0.5 + reach * s * 0.4)
		);
		ctx.stroke();
	}
	// Stones at the lip
	for (const side of [-1, 1]) {
		ctx.beginPath();
		ctx.ellipse(x + side * (w / 2 + 2 * s), y - h * 0.3, 6 * s, 4 * s, 0, 0, Math.PI * 2);
		fillStroke(ctx, '#9a9a8a', s, 1.4);
	}
	// Two warning stakes with red-and-white tape
	for (const side of [-1, 1]) {
		const px = x + side * (w / 2 + 8 * s);
		ctx.beginPath();
		ctx.moveTo(px, y + 2 * s);
		ctx.lineTo(px + side * 2 * s, y - 26 * s);
		ctx.strokeStyle = INK;
		ctx.lineWidth = Math.max(1, 2.6 * s);
		ctx.stroke();
		ctx.strokeStyle = WOOD;
		ctx.lineWidth = Math.max(0.6, 1.4 * s);
		ctx.stroke();
		ctx.save();
		ctx.translate(px + side * 1 * s, y - 22 * s);
		ctx.rotate(side * 0.12);
		roundRect(ctx, -7 * s, -3 * s, 14 * s, 6 * s, 1.5 * s);
		fillStroke(ctx, TIE_RED, s, 1.2);
		ctx.beginPath();
		ctx.moveTo(-2 * s, -3 * s);
		ctx.lineTo(-5 * s, 3 * s);
		ctx.moveTo(3 * s, -3 * s);
		ctx.lineTo(0, 3 * s);
		ctx.strokeStyle = PAPER;
		ctx.lineWidth = Math.max(0.5, 1.6 * s);
		ctx.stroke();
		ctx.restore();
	}
	// Weeds at the edges
	drawGrassTuft(ctx, x - w * 0.55, y + 2 * s, s * 0.5, Math.sin(time));
	drawGrassTuft(ctx, x + w * 0.58, y + 3 * s, s * 0.44, Math.cos(time));
}

/** A tractor with a hazard-striped boom reaching over the lane at head height */
export function drawTractorArm(ctx: Ctx, x: number, y: number, s: number, time = 0) {
	const half = LANE_W * 0.5 * s;
	const beamY = y - 70 * s;
	// Ground shadow under the beam
	ctx.beginPath();
	ctx.ellipse(x, y, half * 0.95, 7 * s, 0, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(0,0,0,0.18)';
	ctx.fill();
	// Tractor body on the left edge
	roundRect(ctx, x - half - 8 * s, y - 46 * s, 38 * s, 30 * s, 6 * s);
	fillStroke(ctx, GREEN, s);
	roundRect(ctx, x - half - 2 * s, y - 70 * s, 24 * s, 26 * s, 5 * s);
	fillStroke(ctx, '#d9e6ee', s, 1.8);
	// Cab window glint
	ctx.beginPath();
	ctx.moveTo(x - half + 3 * s, y - 66 * s);
	ctx.lineTo(x - half + 9 * s, y - 66 * s);
	ctx.lineTo(x - half + 4 * s, y - 49 * s);
	ctx.lineTo(x - half, y - 49 * s);
	ctx.closePath();
	ctx.fillStyle = 'rgba(255,255,255,0.55)';
	ctx.fill();
	// Exhaust with a puff of smoke
	ctx.beginPath();
	ctx.moveTo(x - half + 29 * s, y - 66 * s);
	ctx.lineTo(x - half + 29 * s, y - 82 * s);
	ctx.strokeStyle = INK;
	ctx.lineWidth = Math.max(1, 2.4 * s);
	ctx.stroke();
	for (let i = 0; i < 3; i++) {
		const life = (time * 0.9 + i * 0.33) % 1;
		ctx.beginPath();
		ctx.arc(
			x - half + 29 * s + life * 8 * s,
			y - 84 * s - life * 16 * s,
			(2 + life * 4) * s,
			0,
			Math.PI * 2
		);
		ctx.fillStyle = `rgba(80, 80, 80, ${0.28 * (1 - life)})`;
		ctx.fill();
	}
	// Wheels: a big rear one with treads and a small front one
	for (const [wx, wy, wr] of [
		[x - half + 4 * s, y - 14 * s, 15 * s],
		[x - half + 30 * s, y - 10 * s, 9 * s]
	]) {
		ctx.beginPath();
		ctx.arc(wx, wy, wr, 0, Math.PI * 2);
		fillStroke(ctx, '#222222', s);
		ctx.beginPath();
		ctx.arc(wx, wy, wr * 0.42, 0, Math.PI * 2);
		fillStroke(ctx, MUSTARD, s, 1.4);
		ctx.beginPath();
		ctx.arc(wx, wy, wr * 0.16, 0, Math.PI * 2);
		ctx.fillStyle = INK;
		ctx.fill();
		for (let i = 0; i < 6; i++) {
			const angle = (i / 6) * Math.PI * 2 + time * 0.8;
			ctx.beginPath();
			ctx.moveTo(wx + Math.cos(angle) * wr * 0.45, wy + Math.sin(angle) * wr * 0.45);
			ctx.lineTo(wx + Math.cos(angle) * wr * 0.9, wy + Math.sin(angle) * wr * 0.9);
			ctx.strokeStyle = 'rgba(255,255,255,0.22)';
			ctx.lineWidth = Math.max(0.5, 1.2 * s);
			ctx.stroke();
		}
	}
	// Boom with warning stripes
	const left = x - half + 14 * s;
	const right = x + half + 8 * s;
	// Support cable from the tractor to the boom
	ctx.beginPath();
	ctx.moveTo(x - half + 10 * s, y - 68 * s);
	ctx.lineTo(left + 8 * s, beamY - 8 * s);
	ctx.strokeStyle = INK;
	ctx.lineWidth = Math.max(0.5, 1.2 * s);
	ctx.stroke();
	roundRect(ctx, left, beamY - 8 * s, right - left, 16 * s, 3 * s);
	fillStroke(ctx, YELLOW, s);
	ctx.save();
	roundRect(ctx, left, beamY - 8 * s, right - left, 16 * s, 3 * s);
	ctx.clip();
	ctx.fillStyle = INK;
	const stripe = 10 * s;
	for (let sx = left - 16 * s; sx < right; sx += stripe * 2) {
		ctx.beginPath();
		ctx.moveTo(sx, beamY + 9 * s);
		ctx.lineTo(sx + stripe, beamY + 9 * s);
		ctx.lineTo(sx + stripe + 12 * s, beamY - 9 * s);
		ctx.lineTo(sx + 12 * s, beamY - 9 * s);
		ctx.closePath();
		ctx.fill();
	}
	// A moving glint over the stripes
	const glint = ((time * 0.35) % 1) * (right - left);
	const shine = ctx.createLinearGradient(left + glint - 18 * s, 0, left + glint + 18 * s, 0);
	shine.addColorStop(0, 'rgba(255,255,255,0)');
	shine.addColorStop(0.5, 'rgba(255,255,255,0.4)');
	shine.addColorStop(1, 'rgba(255,255,255,0)');
	ctx.fillStyle = shine;
	ctx.fillRect(left, beamY - 8 * s, right - left, 16 * s);
	ctx.restore();
	roundRect(ctx, left, beamY - 8 * s, right - left, 16 * s, 3 * s);
	outline(ctx, s);
	ctx.stroke();
	// Amber beacon on top of the boom
	const blink = Math.sin(time * 7) > 0.2;
	ctx.beginPath();
	ctx.arc(left + 10 * s, beamY - 12 * s, 3.6 * s, 0, Math.PI * 2);
	fillStroke(ctx, blink ? '#ffb020' : '#8a5a10', s, 1);
	if (blink) {
		ctx.beginPath();
		ctx.arc(left + 10 * s, beamY - 12 * s, 7 * s, 0, Math.PI * 2);
		ctx.fillStyle = 'rgba(255, 176, 32, 0.25)';
		ctx.fill();
	}
	// Bucket hanging from the tip
	ctx.beginPath();
	ctx.moveTo(right - 12 * s, beamY + 8 * s);
	ctx.lineTo(right + 6 * s, beamY + 8 * s);
	ctx.lineTo(right + 2 * s, beamY + 22 * s);
	ctx.lineTo(right - 10 * s, beamY + 22 * s);
	ctx.closePath();
	fillStroke(ctx, '#7d7d7d', s, 1.8);
	ctx.beginPath();
	ctx.moveTo(right - 10 * s, beamY + 22 * s);
	ctx.lineTo(right - 8 * s, beamY + 27 * s);
	ctx.lineTo(right, beamY + 27 * s);
	ctx.lineTo(right + 2 * s, beamY + 22 * s);
	ctx.strokeStyle = INK;
	ctx.lineWidth = Math.max(0.6, 1.4 * s);
	ctx.stroke();
}

/** A cartoon landmine: a round shell, a few spikes and a blinking light */
export function drawMine(ctx: Ctx, x: number, y: number, s: number, blink = false) {
	const rx = 24 * s;
	const ry = 11 * s;
	// Scorched ground and a dashed danger ring
	ctx.beginPath();
	ctx.ellipse(x, y + 3 * s, rx * 1.2, ry * 1.05, 0, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(0,0,0,0.2)';
	ctx.fill();
	ctx.save();
	ctx.setLineDash([4 * s, 4 * s]);
	ctx.beginPath();
	ctx.ellipse(x, y + 1 * s, rx * 1.35, ry * 1.15, 0, 0, Math.PI * 2);
	ctx.strokeStyle = 'rgba(229, 72, 77, 0.45)';
	ctx.lineWidth = Math.max(0.6, 1.4 * s);
	ctx.stroke();
	ctx.restore();
	// Spikes
	for (let i = -2; i <= 2; i++) {
		ctx.beginPath();
		ctx.moveTo(x + i * 8 * s - 3 * s, y - ry * 0.4);
		ctx.lineTo(x + i * 8 * s, y - ry * 0.4 - 10 * s);
		ctx.lineTo(x + i * 8 * s + 3 * s, y - ry * 0.4);
		fillStroke(ctx, '#3b3b3b', s, 1.6);
	}
	// The shell
	ctx.beginPath();
	ctx.ellipse(x, y - 4 * s, rx, ry + 5 * s, 0, 0, Math.PI * 2);
	fillStroke(ctx, '#555a52', s);
	ctx.beginPath();
	ctx.ellipse(x, y - 7 * s, rx * 0.72, ry * 0.7, 0, Math.PI, 0);
	ctx.fillStyle = '#6b7066';
	ctx.fill();
	// Rivets
	for (const side of [-1, 1]) {
		ctx.beginPath();
		ctx.arc(x + side * rx * 0.6, y - 4 * s, 1.4 * s, 0, Math.PI * 2);
		ctx.fillStyle = '#3a3e38';
		ctx.fill();
	}
	ctx.beginPath();
	ctx.ellipse(x - rx * 0.35, y - 8 * s, rx * 0.3, ry * 0.3, -0.3, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(255,255,255,0.35)';
	ctx.fill();
	// The blinking detonator light
	ctx.beginPath();
	ctx.arc(x, y - 6 * s, 4.2 * s, 0, Math.PI * 2);
	fillStroke(ctx, blink ? '#ff5a5a' : '#8f2a2a', s, 1.4);
	if (blink) {
		ctx.beginPath();
		ctx.arc(x, y - 6 * s, 8 * s, 0, Math.PI * 2);
		ctx.fillStyle = 'rgba(255, 90, 90, 0.28)';
		ctx.fill();
	}
	// A little warning flag on a stick
	ctx.beginPath();
	ctx.moveTo(x + rx * 0.9, y - 2 * s);
	ctx.lineTo(x + rx * 0.9, y - 34 * s);
	outline(ctx, s, 2);
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(x + rx * 0.9, y - 34 * s);
	ctx.lineTo(x + rx * 0.9 + 14 * s, y - 29 * s);
	ctx.lineTo(x + rx * 0.9, y - 24 * s);
	ctx.closePath();
	fillStroke(ctx, TIE_RED, s, 1.4);
	ctx.beginPath();
	ctx.moveTo(x + rx * 0.9 + 6 * s, y - 32 * s);
	ctx.lineTo(x + rx * 0.9 + 6 * s, y - 27 * s);
	ctx.strokeStyle = PAPER;
	ctx.lineWidth = Math.max(0.6, 1.2 * s);
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(x + rx * 0.9 + 6 * s, y - 25.5 * s, 0.8 * s, 0, Math.PI * 2);
	ctx.fillStyle = PAPER;
	ctx.fill();
}

/** The helmet pickup: a plain olive helmet with a glowing rim */
export function drawHelmet(ctx: Ctx, x: number, y: number, s: number, glow = 0) {
	const r = 17 * s;
	if (glow > 0) {
		ctx.beginPath();
		ctx.arc(x, y - r * 0.6, r * (1.5 + glow * 0.25), 0, Math.PI * 2);
		ctx.fillStyle = `rgba(245, 200, 58, ${0.22 + glow * 0.16})`;
		ctx.fill();
		ctx.beginPath();
		ctx.arc(x, y - r * 0.6, r * (1.15 + glow * 0.15), 0, Math.PI * 2);
		ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
		ctx.fill();
	}
	// Strap hanging under the dome
	ctx.beginPath();
	ctx.moveTo(x - r * 0.9, y - r * 0.25);
	ctx.quadraticCurveTo(x, y + r * 0.35, x + r * 0.9, y - r * 0.25);
	ctx.strokeStyle = INK;
	ctx.lineWidth = Math.max(0.8, 2 * s);
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(x, y - r * 0.3, r, Math.PI, 0);
	ctx.closePath();
	fillStroke(ctx, OLIVE, s);
	// A raised crest along the top
	ctx.beginPath();
	ctx.arc(x, y - r * 0.3, r * 0.72, Math.PI * 1.08, Math.PI * 1.92);
	ctx.strokeStyle = OLIVE_DARK;
	ctx.lineWidth = Math.max(0.8, 3 * s);
	ctx.stroke();
	ctx.beginPath();
	ctx.ellipse(x, y - r * 0.3, r * 1.25, r * 0.3, 0, 0, Math.PI * 2);
	fillStroke(ctx, OLIVE_DARK, s);
	ctx.beginPath();
	ctx.arc(x - r * 0.3, y - r * 0.85, r * 0.2, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(255,255,255,0.4)';
	ctx.fill();
	// A generic round patch and a tiny star
	ctx.beginPath();
	ctx.arc(x + r * 0.35, y - r * 0.7, r * 0.2, 0, Math.PI * 2);
	fillStroke(ctx, TIE_RED, s, 1.2);
	drawStar(ctx, x + r * 0.35, y - r * 0.7, r * 0.09, YELLOW);
}

/** The rice bowl pickup: a bowl heaped with rice and a wisp of steam */
export function drawRiceBowl(ctx: Ctx, x: number, y: number, s: number, steam = 0) {
	const r = 17 * s;
	// Rice mound
	ctx.beginPath();
	ctx.arc(x, y - r * 0.8, r * 0.95, Math.PI, 0);
	ctx.closePath();
	fillStroke(ctx, PAPER, s, 1.8);
	ctx.fillStyle = '#d8d8c8';
	for (const [dx, dy] of [
		[-0.4, -1.3],
		[0.1, -1.55],
		[0.45, -1.2],
		[-0.1, -1.05]
	]) {
		ctx.beginPath();
		ctx.ellipse(x + dx * r, y + dy * r, r * 0.12, r * 0.06, 0.5, 0, Math.PI * 2);
		ctx.fill();
	}
	// Bowl
	ctx.beginPath();
	ctx.moveTo(x - r * 1.15, y - r * 0.85);
	ctx.quadraticCurveTo(x - r * 1.0, y, x, y);
	ctx.quadraticCurveTo(x + r * 1.0, y, x + r * 1.15, y - r * 0.85);
	ctx.closePath();
	fillStroke(ctx, '#d9e6ee', s);
	ctx.beginPath();
	ctx.moveTo(x - r * 1.05, y - r * 0.55);
	ctx.lineTo(x + r * 1.05, y - r * 0.55);
	outline(ctx, s, 3);
	ctx.strokeStyle = TIE_RED;
	ctx.stroke();
	// A little blue band and two dots on the porcelain
	ctx.beginPath();
	ctx.moveTo(x - r * 0.7, y - r * 0.18);
	ctx.quadraticCurveTo(x, y + r * 0.1, x + r * 0.7, y - r * 0.18);
	ctx.strokeStyle = '#4fa8d8';
	ctx.lineWidth = Math.max(0.6, 1.4 * s);
	ctx.stroke();
	for (const side of [-1, 1]) {
		ctx.beginPath();
		ctx.arc(x + side * r * 0.45, y - r * 0.32, Math.max(0.5, r * 0.07), 0, Math.PI * 2);
		ctx.fillStyle = '#4fa8d8';
		ctx.fill();
	}
	// Chopsticks resting across the rim
	ctx.save();
	ctx.translate(x + r * 0.5, y - r * 0.95);
	ctx.rotate(-0.35);
	for (const dy of [0, 3 * s]) {
		ctx.beginPath();
		ctx.moveTo(-r * 0.9, dy);
		ctx.lineTo(r * 0.9, dy - 2 * s);
		ctx.strokeStyle = INK;
		ctx.lineWidth = Math.max(0.7, 1.6 * s);
		ctx.stroke();
		ctx.strokeStyle = '#b98a52';
		ctx.lineWidth = Math.max(0.4, 0.9 * s);
		ctx.stroke();
	}
	ctx.restore();
	// Steam
	for (const dx of [-0.4, 0.3]) {
		ctx.beginPath();
		const wobble = Math.sin(steam * 4 + dx * 5) * r * 0.15;
		ctx.moveTo(x + dx * r, y - r * 1.9);
		ctx.quadraticCurveTo(x + dx * r + wobble, y - r * 2.2, x + dx * r, y - r * 2.5);
		ctx.strokeStyle = 'rgba(255,255,255,0.8)';
		ctx.lineWidth = Math.max(1, 2 * s);
		ctx.stroke();
	}
}

/** A Fake News pickup: a spinning golden coin with a tiny newspaper on it */
export function drawCoin(ctx: Ctx, x: number, y: number, s: number, spin = 0) {
	const r = 14 * s;
	// A horizontal squash so the spin reads from a distance
	const width = r * (0.25 + 0.75 * Math.abs(Math.cos(spin)));
	// The milled edge, seen when the coin is nearly edge-on
	ctx.beginPath();
	ctx.ellipse(x + r * 0.08, y - r * 0.94, width, r, 0, 0, Math.PI * 2);
	ctx.fillStyle = '#b8860b';
	ctx.fill();
	ctx.beginPath();
	ctx.ellipse(x, y - r, width, r, 0, 0, Math.PI * 2);
	fillStroke(ctx, YELLOW, s, 2);
	if (width > r * 0.45) {
		// An inner rim
		ctx.beginPath();
		ctx.ellipse(x, y - r, width * 0.82, r * 0.82, 0, 0, Math.PI * 2);
		ctx.strokeStyle = '#b8860b';
		ctx.lineWidth = Math.max(0.5, 1.2 * s);
		ctx.stroke();
		// Two lines of "print" and a headline, so it reads as news rather than gold
		ctx.beginPath();
		ctx.moveTo(x - width * 0.45, y - r * 1.35);
		ctx.lineTo(x + width * 0.45, y - r * 1.35);
		outline(ctx, s, 1.8);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(x - width * 0.45, y - r * 1.05);
		ctx.lineTo(x + width * 0.45, y - r * 1.05);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(x - width * 0.45, y - r * 0.75);
		ctx.lineTo(x + width * 0.1, y - r * 0.75);
		ctx.stroke();
		// A little masthead block
		ctx.fillStyle = 'rgba(17,17,17,0.55)';
		ctx.fillRect(x - width * 0.45, y - r * 1.48, width * 0.5, r * 0.08);
	}
	drawSparkle(ctx, x + width * 0.55, y - r * 1.5, r * 0.22, PAPER, width > r * 0.4 ? 1 : 0.4);
}

export interface RunnerPose {
	/** Leg and arm swing, any angle in radians that advances while running */
	stride: number;
	/** Height above the ground in screen units at scale 1 */
	lift: number;
	/** 0 upright to 1 fully ducked */
	crouch: number;
	/** Lean in radians (a stumble wobble) */
	tilt: number;
	/** Seen in a flat pose for the game-over card */
	shield: boolean;
	boost: boolean;
	/** The runner blinks while it cannot be hurt */
	alpha: number;
	/** 0 to 1: how far the head is turned back over the shoulder with a shocked face */
	glance: number;
	/** Draw the shocked face as a still picture (no moving sweat drops), for reduced motion */
	still: boolean;
	/** Seconds, for the little animations */
	time: number;
	/** 0 to 1: how fast the run is, for dust and motion lines (optional for old callers) */
	speed?: number;
	/** A tailwind is running, so the world streaks by */
	surge?: boolean;
}

export const IDLE_POSE: RunnerPose = {
	stride: 0,
	lift: 0,
	crouch: 0,
	tilt: 0,
	shield: false,
	boost: false,
	alpha: 1,
	glance: 0,
	still: true,
	time: 0,
	speed: 0,
	surge: false
};

/** The comic shocked face he shows when he glances back: wide eyes, open mouth, sweat drops */
function drawShockedFace(ctx: Ctx, amount: number, pose: RunnerPose) {
	ctx.save();
	ctx.translate(-2 * amount, -73);
	ctx.scale(amount, 1);
	ctx.beginPath();
	ctx.ellipse(0, 0, 9.5, 10, 0, 0, Math.PI * 2);
	fillStroke(ctx, '#fbd9b8', 1, 1.8);
	// Wide eyes with tiny pupils, looking back
	for (const side of [-1, 1]) {
		ctx.beginPath();
		ctx.ellipse(side * 3.8, -2, 3.3, 4.3, 0, 0, Math.PI * 2);
		fillStroke(ctx, PAPER, 1, 1.3);
		ctx.beginPath();
		ctx.arc(side * 3.8 - 0.8, -1.5, 1.2, 0, Math.PI * 2);
		ctx.fillStyle = INK;
		ctx.fill();
		// Raised eyebrow
		ctx.beginPath();
		ctx.moveTo(side * 3.8 - 3, -9);
		ctx.quadraticCurveTo(side * 3.8, -11.5, side * 3.8 + 3, -9);
		ctx.lineWidth = 1.4;
		ctx.strokeStyle = INK;
		ctx.stroke();
	}
	// Open mouth
	ctx.beginPath();
	ctx.ellipse(0, 6, 3.2, 4.2, 0, 0, Math.PI * 2);
	fillStroke(ctx, '#5a1a1a', 1, 1.4);
	ctx.restore();
	// Sweat drops flying off, or hanging still
	ctx.save();
	ctx.globalAlpha *= amount;
	[
		[-18, -86],
		[18, -82],
		[-16, -70]
	].forEach(([dx, dy], index) => {
		const fall = pose.still ? 0 : (pose.time * 26 + index * 7) % 9;
		const x = dx + Math.sign(dx) * fall * 0.4;
		const y = dy + fall;
		ctx.beginPath();
		ctx.moveTo(x, y - 5);
		ctx.quadraticCurveTo(x + 4, y + 1, x, y + 3);
		ctx.quadraticCurveTo(x - 4, y + 1, x, y - 5);
		fillStroke(ctx, '#8fd0ff', 1, 1.2);
	});
	ctx.restore();
}

/** A thick two-color limb: an ink underlay and the sleeve or trouser on top */
function limb(ctx: Ctx, points: readonly [number, number][], width: number, color: string) {
	ctx.beginPath();
	ctx.moveTo(points[0][0], points[0][1]);
	for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	ctx.strokeStyle = INK;
	ctx.lineWidth = width + 2.6;
	ctx.stroke();
	ctx.strokeStyle = color;
	ctx.lineWidth = width;
	ctx.stroke();
}

/** The cartoon soldier seen from behind: helmet, backpack, swinging arms and legs */
export function drawRunner(ctx: Ctx, x: number, y: number, s: number, pose: RunnerPose) {
	const speed = pose.speed ?? 0.55;
	const swing = Math.sin(pose.stride);
	const air = pose.lift > 4;
	const crouch = pose.crouch;
	const bounce = air ? 0 : Math.abs(Math.cos(pose.stride)) * 2.6;
	const t = pose.time;
	ctx.save();
	ctx.globalAlpha = pose.alpha;
	// Ground shadow, tighter in the air
	ctx.beginPath();
	const shadow = 1 - Math.min(0.5, pose.lift / 220);
	ctx.ellipse(x, y + 2 * s, 24 * s * shadow, 7 * s * shadow, 0, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(0,0,0,0.25)';
	ctx.fill();

	// Dust kicked up behind the boots
	if (!air && speed > 0.08) {
		for (let i = 0; i < 4; i++) {
			const phase = (((pose.stride - i * 1.15) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
			const life = phase / (Math.PI * 2);
			const alpha = (1 - life) * 0.24 * speed;
			drawDustPuff(
				ctx,
				x + (i % 2 ? 1 : -1) * (8 + life * 18) * s,
				y + 1 * s - life * 4 * s,
				(3 + life * 5) * s,
				alpha
			);
		}
	}

	ctx.translate(x, y - pose.lift * s + bounce * s);
	ctx.rotate(pose.tilt);
	// A duck folds the body down toward the boots
	ctx.scale(s, s * (1 - crouch * 0.38));

	// Legs, far one first
	for (const side of [-1, 1]) {
		const phase = side * swing;
		const reach = Math.max(-1, Math.min(1, phase));
		const hip: [number, number] = [side * 7.5, -31 + crouch * 8];
		const knee: [number, number] = [
			hip[0] + side * 1.5 + reach * 3,
			-18 - Math.max(0, reach) * 4 + crouch * 7
		];
		const foot: [number, number] = [
			hip[0] + reach * 9,
			-4 - Math.max(0, reach) * (air ? 14 : 8) + crouch * 3
		];
		limb(ctx, [hip, knee, foot], 7.5, OLIVE_DARK);
		ctx.save();
		ctx.translate(foot[0], foot[1]);
		ctx.rotate(reach * 0.28);
		roundRect(ctx, -7, -7, 15, 9, 4);
		fillStroke(ctx, '#2a2a2a', 1, 2);
		ctx.beginPath();
		ctx.moveTo(-5, 1);
		ctx.lineTo(6, 1);
		ctx.strokeStyle = '#555';
		ctx.lineWidth = 1.4;
		ctx.stroke();
		ctx.restore();
	}

	// The trailing scarf tails, behind the pack
	ctx.beginPath();
	ctx.moveTo(-5, -67);
	ctx.quadraticCurveTo(-12, -60 + swing * 3, -19 - speed * 4, -52 + Math.sin(pose.stride * 2) * 3);
	ctx.quadraticCurveTo(-12, -55, -4, -63);
	ctx.closePath();
	fillStroke(ctx, TIE_RED, 1, 1.4);
	ctx.beginPath();
	ctx.moveTo(4, -68);
	ctx.quadraticCurveTo(11, -62 - swing * 2, 17 + speed * 4, -56 + Math.cos(pose.stride * 2) * 3);
	ctx.quadraticCurveTo(10, -58, 3, -64);
	ctx.closePath();
	fillStroke(ctx, '#c8353a', 1, 1.2);

	// Arms behind the body
	for (const side of [-1, 1]) {
		const phase = -side * swing;
		const shoulder: [number, number] = [side * 15, -57];
		const elbow: [number, number] = [
			shoulder[0] + side * 3 + phase * 2,
			-46 + phase * 4 + crouch * 4
		];
		const fist: [number, number] = [
			shoulder[0] + side * 2 + phase * 5,
			-34 + phase * 8 + crouch * 8
		];
		limb(ctx, [shoulder, elbow, fist], 6.5, OLIVE);
		ctx.beginPath();
		ctx.arc(fist[0], fist[1], 4.4, 0, Math.PI * 2);
		fillStroke(ctx, SKIN, 1, 1.6);
	}

	// Body and backpack
	roundRect(ctx, -15, -65, 30, 40, 8);
	fillStroke(ctx, OLIVE, 1, 2.4);
	// Jacket seams and belt
	ctx.beginPath();
	ctx.moveTo(-11, -31);
	ctx.lineTo(11, -31);
	ctx.strokeStyle = OLIVE_DARK;
	ctx.lineWidth = 3;
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(0, -42, 12.5, Math.PI * 0.15, Math.PI * 0.85);
	ctx.strokeStyle = 'rgba(0,0,0,0.16)';
	ctx.lineWidth = 1.6;
	ctx.stroke();
	// Shoulder straps
	for (const side of [-1, 1]) {
		ctx.beginPath();
		ctx.moveTo(side * 7, -64);
		ctx.quadraticCurveTo(side * 12, -52, side * 8, -38);
		ctx.strokeStyle = '#7a6a43';
		ctx.lineWidth = 3.4;
		ctx.stroke();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 0.9;
		ctx.stroke();
	}
	// The pack
	roundRect(ctx, -11.5, -61, 23, 29, 6);
	fillStroke(ctx, '#a58b53', 1, 2.2);
	roundRect(ctx, -10, -58, 20, 10, 4);
	fillStroke(ctx, '#8c7442', 1, 1.6);
	// Buckles and a pocket
	for (const side of [-1, 1]) {
		roundRect(ctx, side * 8 - 2, -50, 4, 5, 1);
		fillStroke(ctx, MUSTARD, 1, 1);
	}
	roundRect(ctx, -7, -44, 14, 8, 3);
	fillStroke(ctx, '#8c7442', 1, 1.4);
	// A canteen on the side
	ctx.beginPath();
	ctx.ellipse(12, -40, 4, 6, 0.2, 0, Math.PI * 2);
	fillStroke(ctx, SLATE, 1, 1.4);
	// A bedroll on top of the pack
	roundRect(ctx, -14, -70, 28, 8, 4);
	fillStroke(ctx, '#7a6a43', 1, 2);
	for (const side of [-1, 1]) {
		ctx.beginPath();
		ctx.moveTo(side * 8, -70);
		ctx.lineTo(side * 8, -62);
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1;
		ctx.stroke();
	}

	// Head and helmet, bobbing a beat behind the stride
	const headBob = air ? 0 : Math.sin(pose.stride * 2) * 0.8;
	ctx.save();
	ctx.translate(0, headBob + crouch * 6);
	// Neck
	roundRect(ctx, -4, -71, 8, 8, 3);
	fillStroke(ctx, SKIN, 1, 1.6);
	ctx.beginPath();
	ctx.arc(0, -78, 11, 0, Math.PI * 2);
	fillStroke(ctx, SKIN, 1, 2.2);
	// An ear on the side, so the head has a front and a back
	ctx.beginPath();
	ctx.ellipse(9.5, -77, 2.6, 3.4, -0.2, 0, Math.PI * 2);
	fillStroke(ctx, '#e5b183', 1, 1.2);
	if (pose.glance > 0.2) drawShockedFace(ctx, Math.min(1, (pose.glance - 0.2) / 0.8), pose);
	ctx.beginPath();
	ctx.arc(0, -81, 13, Math.PI * 0.98, Math.PI * 0.02);
	ctx.closePath();
	fillStroke(ctx, OLIVE, 1, 2.4);
	ctx.beginPath();
	ctx.ellipse(0, -80, 15, 4, 0, 0, Math.PI * 2);
	fillStroke(ctx, OLIVE_DARK, 1, 2);
	// Helmet crest and star
	ctx.beginPath();
	ctx.arc(0, -82, 10.5, Math.PI * 1.1, Math.PI * 1.9);
	ctx.strokeStyle = OLIVE_DARK;
	ctx.lineWidth = 2;
	ctx.stroke();
	drawStar(ctx, 6, -85, 3.4, TIE_RED);
	// Chin strap
	ctx.beginPath();
	ctx.moveTo(-9, -73);
	ctx.quadraticCurveTo(0, -66, 9, -73);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.2;
	ctx.stroke();
	ctx.restore();

	// Stumble stars circling the helmet
	if (pose.tilt !== 0) {
		const spin = pose.still ? 0 : t * 7;
		for (let i = 0; i < 3; i++) {
			const angle = spin + (i / 3) * Math.PI * 2;
			drawStar(
				ctx,
				Math.cos(angle) * 19,
				-94 + Math.sin(angle) * 6,
				4.4,
				i % 2 ? YELLOW : PAPER,
				angle
			);
		}
	}
	ctx.restore();

	// Boost afterimages and speed streaks trail toward the camera (down the screen)
	if (pose.boost) {
		ctx.save();
		for (let k = 1; k <= 2; k++) {
			ctx.globalAlpha = 0.16 / k;
			roundRect(ctx, x - 13 * s, y - (58 - k * 9) * s + pose.lift * s * 0.2, 26 * s, 34 * s, 7 * s);
			ctx.fillStyle = YELLOW;
			ctx.fill();
		}
		ctx.globalAlpha = 0.6;
		ctx.strokeStyle = YELLOW;
		ctx.lineWidth = Math.max(1, 3 * s);
		ctx.lineCap = 'round';
		for (const dx of [-34, -20, 20, 34]) {
			const len = (26 + Math.abs(dx) * 0.4) * s;
			ctx.beginPath();
			ctx.moveTo(x + dx * s, y - (pose.lift + 66) * s);
			ctx.lineTo(x + dx * s * 1.12, y - (pose.lift + 66) * s + len);
			ctx.stroke();
		}
		ctx.restore();
	}
	if (pose.surge && !pose.boost) {
		ctx.save();
		ctx.globalAlpha = 0.28;
		ctx.strokeStyle = PAPER;
		ctx.lineWidth = Math.max(1, 2 * s);
		ctx.lineCap = 'round';
		for (const dx of [-40, -26, 26, 40]) {
			ctx.beginPath();
			ctx.moveTo(x + dx * s, y - 50 * s);
			ctx.lineTo(x + dx * s, y - 12 * s);
			ctx.stroke();
		}
		ctx.restore();
	}
	if (pose.shield) {
		ctx.save();
		ctx.beginPath();
		ctx.ellipse(x, y - (pose.lift + 46) * s, 38 * s, 56 * s, 0, 0, Math.PI * 2);
		const bubble = ctx.createRadialGradient(
			x - 12 * s,
			y - (pose.lift + 70) * s,
			4 * s,
			x,
			y - (pose.lift + 46) * s,
			56 * s
		);
		bubble.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
		bubble.addColorStop(0.6, 'rgba(160, 220, 255, 0.16)');
		bubble.addColorStop(1, 'rgba(120, 200, 255, 0.05)');
		ctx.fillStyle = bubble;
		ctx.fill();
		ctx.lineWidth = Math.max(1, 3 * s);
		ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
		ctx.stroke();
		ctx.beginPath();
		ctx.ellipse(x - 12 * s, y - (pose.lift + 70) * s, 9 * s, 16 * s, -0.5, 0, Math.PI * 2);
		ctx.fillStyle = 'rgba(255,255,255,0.4)';
		ctx.fill();
		for (let i = 0; i < 3; i++) {
			const angle = t * 2 + (i / 3) * Math.PI * 2;
			drawSparkle(
				ctx,
				x + Math.cos(angle) * 34 * s,
				y - (pose.lift + 46) * s + Math.sin(angle) * 50 * s,
				2.6 * s,
				'#d8f2ff',
				0.8
			);
		}
		ctx.restore();
	}
}

/** The chasing FPV drone: a little quadcopter with a lens, drawn from behind and above */
export function drawDrone(ctx: Ctx, x: number, y: number, s: number, phase: number) {
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(s, s);
	ctx.rotate(Math.sin(phase * 2.2) * 0.08);
	// Shadow below
	ctx.beginPath();
	ctx.ellipse(0, 34, 34, 7, 0, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(0,0,0,0.22)';
	ctx.fill();
	// Prop wash: little arcs under each rotor
	ctx.strokeStyle = 'rgba(255,255,255,0.3)';
	ctx.lineWidth = 1.4;
	for (const [dx, dy] of [
		[-34, -12],
		[34, -12],
		[-34, 14],
		[34, 14]
	]) {
		for (let i = 0; i < 2; i++) {
			ctx.beginPath();
			ctx.ellipse(dx, dy + 10 + i * 5, 12 - i * 3, 3, 0, 0.15 * Math.PI, 0.85 * Math.PI);
			ctx.stroke();
		}
	}
	// Arms
	ctx.lineCap = 'round';
	ctx.strokeStyle = INK;
	ctx.lineWidth = 7;
	ctx.beginPath();
	ctx.moveTo(-32, -10);
	ctx.lineTo(32, 12);
	ctx.moveTo(32, -10);
	ctx.lineTo(-32, 12);
	ctx.stroke();
	ctx.strokeStyle = '#3a3f4a';
	ctx.lineWidth = 3.4;
	ctx.stroke();
	// Motor housings
	for (const [dx, dy] of [
		[-34, -12],
		[34, -12],
		[-34, 14],
		[34, 14]
	]) {
		ctx.beginPath();
		ctx.roundRect(dx - 6, dy - 4, 12, 9, 3);
		fillStroke(ctx, '#2c3038', 1, 1.4);
	}
	// Rotors: blurred discs that flicker
	for (const [dx, dy] of [
		[-34, -12],
		[34, -12],
		[-34, 14],
		[34, 14]
	]) {
		ctx.beginPath();
		ctx.ellipse(dx, dy, 19, 6.5, 0, 0, Math.PI * 2);
		ctx.fillStyle = 'rgba(230, 236, 245, 0.55)';
		ctx.fill();
		ctx.lineWidth = 1.6;
		ctx.strokeStyle = INK;
		ctx.stroke();
		const spin = phase * 40 + dx;
		ctx.beginPath();
		ctx.moveTo(dx - Math.cos(spin) * 19, dy - Math.sin(spin) * 6.5);
		ctx.lineTo(dx + Math.cos(spin) * 19, dy + Math.sin(spin) * 6.5);
		ctx.strokeStyle = INK;
		ctx.stroke();
		// A second blade, half a turn on
		ctx.beginPath();
		ctx.moveTo(dx - Math.cos(spin + 1.6) * 15, dy - Math.sin(spin + 1.6) * 5);
		ctx.lineTo(dx + Math.cos(spin + 1.6) * 15, dy + Math.sin(spin + 1.6) * 5);
		ctx.strokeStyle = 'rgba(17,17,17,0.35)';
		ctx.stroke();
	}
	// Body and lens
	ctx.beginPath();
	ctx.roundRect(-15, -14, 30, 28, 9);
	fillStroke(ctx, '#4a5160', 1, 2.6);
	ctx.beginPath();
	ctx.roundRect(-11, -11, 22, 10, 4);
	ctx.fillStyle = 'rgba(255,255,255,0.12)';
	ctx.fill();
	// A tiny antenna
	ctx.beginPath();
	ctx.moveTo(0, -14);
	ctx.lineTo(2, -24);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.6;
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(2, -25, 2, 0, Math.PI * 2);
	ctx.fillStyle = TIE_RED;
	ctx.fill();
	// The camera lens, with a glint
	ctx.beginPath();
	ctx.arc(0, 4, 8, 0, Math.PI * 2);
	fillStroke(ctx, '#15181e', 1, 2);
	ctx.beginPath();
	ctx.arc(0, 4, 5, 0, Math.PI * 2);
	ctx.strokeStyle = '#3a4a63';
	ctx.lineWidth = 1.4;
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(-2.5, 1.5, 2.6, 0, Math.PI * 2);
	ctx.fillStyle = '#8fd0ff';
	ctx.fill();
	ctx.beginPath();
	ctx.arc(-3.4, 0.6, 1, 0, Math.PI * 2);
	ctx.fillStyle = PAPER;
	ctx.fill();
	// Blinking red light and a steady green one
	ctx.beginPath();
	ctx.arc(0, -8, 3.2, 0, Math.PI * 2);
	ctx.fillStyle = Math.sin(phase * 12) > 0 ? '#ff5a5a' : '#7a2a2a';
	ctx.fill();
	ctx.beginPath();
	ctx.arc(10, -6, 1.8, 0, Math.PI * 2);
	ctx.fillStyle = '#68e07a';
	ctx.fill();
	// Landing skids
	ctx.beginPath();
	ctx.moveTo(-9, 14);
	ctx.lineTo(-9, 19);
	ctx.lineTo(-14, 21);
	ctx.moveTo(9, 14);
	ctx.lineTo(9, 19);
	ctx.lineTo(14, 21);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.stroke();
	ctx.restore();
}
