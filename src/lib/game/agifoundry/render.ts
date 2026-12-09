/*
 * Canvas drawing for AGI Foundry, in the app's chunky sticker look: ink outlines, hard offset
 * shadows and warm paper colours. The yard (concrete slabs, cables, paint, the fence, the lab's
 * shell and the scenery outside the fence) is painted once per resize onto an offscreen canvas;
 * every frame then only draws what moves on top of it. Effects live in fixed pools so a busy wave
 * does not allocate per frame.
 */
import {
	CARRY_CAP,
	DATACENTER_HP,
	ENEMY_KINDS,
	LAB,
	SIZE,
	TURRET_HP,
	TURRET_RANGE,
	WALL_HP,
	canBuild,
	type BuildKind,
	type Building,
	type Enemy,
	type FoundryEvent,
	type FoundryState
} from '#lib/game/agifoundry/foundry.js';

type Ctx = CanvasRenderingContext2D;

const TAU = Math.PI * 2;
const INK = '#111111';
const PAPER = '#ffffff';
const SAND = '#e8e1bc';
const KHAKI = '#7c8c5c';
const OLIVE = '#5f6f3c';
const OLIVE_DARK = '#46532b';
const RED = '#e5484d';
const YELLOW = '#f5c83a';
const MUSTARD = '#ddb93c';
const BLUE = '#4fa8d8';
const SLATE = '#6a7c9b';
const SKIN = '#f6c9a0';
const GPU_GREEN = '#76b947';
const FONT = "'Baloo 2', 'Baloo Bhaijaan 2', system-ui, sans-serif";

/** The lab's middle, where GPUs are banked */
const LAB_CX = (LAB.x0 + LAB.x1 + 1) / 2;
const LAB_CY = (LAB.y0 + LAB.y1 + 1) / 2;

/** A small deterministic hash to [0, 1), so the yard's speckles and cracks keep their place */
function hash(a: number, b: number): number {
	let h = Math.imul(a | 0, 0x45d9f3b) ^ Math.imul((b + 7) | 0, 0x119de1f3);
	h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
	h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
	return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[]) {
	ctx.beginPath();
	ctx.roundRect(x, y, w, h, r);
}

/** Fills the current path and gives it the ink outline */
function inked(ctx: Ctx, fill: string, lineWidth: number) {
	ctx.fillStyle = fill;
	ctx.fill();
	ctx.lineWidth = lineWidth;
	ctx.strokeStyle = INK;
	ctx.stroke();
}

function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string) {
	ctx.beginPath();
	ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
	ctx.fillStyle = fill;
	ctx.fill();
}

function easeOutBack(t: number): number {
	const c = 1.9;
	return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
}

function maxHpOf(kind: Building['kind']): number {
	return kind === 'wall' ? WALL_HP : kind === 'turret' ? TURRET_HP : DATACENTER_HP;
}

export interface FieldLayout {
	width: number;
	height: number;
	dpr: number;
	/** One tile in CSS pixels */
	s: number;
	/** Top-left corner of the arena */
	ox: number;
	oy: number;
}

/** The square arena is as large as the field allows, centred, with room for the fence */
export function fieldLayout(width: number, height: number, dpr: number): FieldLayout {
	const s = Math.max(1, Math.min(width, height) / (SIZE + 0.6));
	const side = s * SIZE;
	return { width, height, dpr, s, ox: (width - side) / 2, oy: (height - side) / 2 };
}

/* ------------------------------------------------------------------------------------------ */
/* Sprites, drawn around their own origin in "tile units": one tile is 40 units wide           */
/* ------------------------------------------------------------------------------------------ */

function drawCrateBody(ctx: Ctx, id: number, time: number, shine: boolean) {
	// The wooden crate, its lid catching the light, and Nvidia's green chip stencilled on the front
	rr(ctx, -12, -13, 24, 22, 4);
	inked(ctx, '#c98a4b', 2.4);
	rr(ctx, -12, -13, 24, 6, [4, 4, 0, 0]);
	inked(ctx, '#dfa569', 2);
	ctx.fillStyle = '#a86d36';
	ctx.fillRect(-10.8, -7, 3, 15);
	ctx.fillRect(7.8, -7, 3, 15);
	ctx.strokeStyle = 'rgba(90, 52, 20, 0.6)';
	ctx.lineWidth = 1.1;
	ctx.beginPath();
	ctx.moveTo(-7.8, 1);
	ctx.lineTo(7.8, 1);
	ctx.stroke();
	// The chip with its pins
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	for (let i = -1; i <= 1; i++) {
		ctx.moveTo(-7.5, 1 + i * 2.6);
		ctx.lineTo(-5, 1 + i * 2.6);
		ctx.moveTo(5, 1 + i * 2.6);
		ctx.lineTo(7.5, 1 + i * 2.6);
		ctx.moveTo(i * 2.6, -5.5);
		ctx.lineTo(i * 2.6, -3.5);
	}
	ctx.stroke();
	rr(ctx, -5, -4, 10, 10, 2);
	inked(ctx, GPU_GREEN, 1.6);
	rr(ctx, -2.4, -1.4, 4.8, 4.8, 1);
	ctx.fillStyle = '#2d5a1f';
	ctx.fill();
	// Nails
	ctx.fillStyle = INK;
	for (const [nx, ny] of [
		[-9.3, -10],
		[9.3, -10],
		[-9.3, 6.5],
		[9.3, 6.5]
	]) {
		ctx.fillRect(nx - 0.8, ny - 0.8, 1.6, 1.6);
	}
	if (!shine) return;
	// Now and then a glint sweeps across the crate
	const phase = ((time / 1000 + id * 0.73) % 2.8) / 0.55;
	if (phase >= 1) return;
	ctx.save();
	rr(ctx, -12, -13, 24, 22, 4);
	ctx.clip();
	ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
	const x = -26 + phase * 52;
	ctx.beginPath();
	ctx.moveTo(x, -14);
	ctx.lineTo(x + 6, -14);
	ctx.lineTo(x - 4, 10);
	ctx.lineTo(x - 10, 10);
	ctx.closePath();
	ctx.fill();
	ctx.restore();
}

function drawSandbags(ctx: Ctx, id: number, damage: number) {
	// Hard shadow, then the bags from the back row to the front
	rr(ctx, -15, -11, 33, 28, 7);
	ctx.fillStyle = 'rgba(17, 17, 17, 0.3)';
	ctx.fill();
	rr(ctx, -17, -13, 34, 28, 7);
	ctx.fillStyle = '#6f5f3e';
	ctx.fill();
	const bags: [number, number, number][] = [
		[-8, -13, 0],
		[-17, -5, 1],
		[-1, -5, 2],
		[-16, 3, 3],
		[0, 3, 4]
	];
	const tones = ['#d4bd86', '#c8af77', '#ceb57d'];
	for (const [bx, by, index] of bags) {
		// A broken wall loses its top bag, then one from the middle
		if (index === 0 && damage > 0.5) continue;
		if (index === 2 && damage > 0.78) continue;
		rr(ctx, bx, by, 17, 11, 5.5);
		inked(ctx, tones[Math.floor(hash(id, index) * 3)], 2.1);
		ctx.strokeStyle = 'rgba(95, 70, 35, 0.55)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(bx + 3.5, by + 7.2);
		ctx.lineTo(bx + 13.5, by + 7.2);
		ctx.stroke();
		ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
		ctx.beginPath();
		ctx.moveTo(bx + 4, by + 2.6);
		ctx.lineTo(bx + 11, by + 2.6);
		ctx.stroke();
		ctx.fillStyle = INK;
		ctx.fillRect(bx + 1.2, by + 4.5, 1.6, 2);
		ctx.fillRect(bx + 14.2, by + 4.5, 1.6, 2);
	}
}

function drawTurretSprite(ctx: Ctx, angle: number, flash: number) {
	// Concrete pad with bolts
	rr(ctx, -13, -11, 30, 28, 6);
	ctx.fillStyle = 'rgba(17, 17, 17, 0.3)';
	ctx.fill();
	rr(ctx, -15, -14, 30, 28, 6);
	inked(ctx, '#aeb1a6', 2.2);
	ctx.fillStyle = '#5b5f58';
	for (const [bx, by] of [
		[-11, -10],
		[11, -10],
		[-11, 10],
		[11, 10]
	]) {
		ctx.beginPath();
		ctx.arc(bx, by, 1.5, 0, TAU);
		ctx.fill();
	}
	ctx.beginPath();
	ctx.arc(0, 0, 11, 0, TAU);
	inked(ctx, OLIVE_DARK, 2.2);
	// The head turns toward its target; the barrels kick back on a shot
	ctx.save();
	ctx.rotate(angle);
	const recoil = flash * 3.5;
	rr(ctx, 3 - recoil, -5.2, 19, 3.8, 1.5);
	inked(ctx, '#3a3f4a', 1.8);
	rr(ctx, 3 - recoil, 1.4, 19, 3.8, 1.5);
	inked(ctx, '#3a3f4a', 1.8);
	ctx.fillStyle = INK;
	ctx.fillRect(19 - recoil, -5.6, 3.5, 4.6);
	ctx.fillRect(19 - recoil, 1, 3.5, 4.6);
	rr(ctx, -9, -8, 17, 16, 5);
	inked(ctx, KHAKI, 2.2);
	ctx.strokeStyle = 'rgba(17, 17, 17, 0.35)';
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(-5, -8);
	ctx.lineTo(-5, 8);
	ctx.stroke();
	ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
	ctx.fillRect(-7, -6, 9, 2);
	ctx.fillStyle = RED;
	ctx.beginPath();
	ctx.arc(3.5, 0, 1.8, 0, TAU);
	ctx.fill();
	if (flash > 0) {
		// Muzzle flash: a jagged star at the barrel tips
		ctx.save();
		ctx.translate(25 - recoil, 0);
		const r = 4 + flash * 6;
		ctx.beginPath();
		for (let i = 0; i < 10; i++) {
			const a = (i / 10) * TAU;
			const d = i % 2 === 0 ? r : r * 0.45;
			if (i === 0) ctx.moveTo(Math.cos(a) * d, Math.sin(a) * d);
			else ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
		}
		ctx.closePath();
		ctx.fillStyle = '#fff3b0';
		ctx.fill();
		ctx.lineWidth = 1.6;
		ctx.strokeStyle = '#f08a24';
		ctx.stroke();
		ctx.restore();
	}
	ctx.restore();
}

function drawDatacenterSprite(ctx: Ctx, id: number, time: number, animate: boolean) {
	rr(ctx, -12, -13, 30, 32, 5);
	ctx.fillStyle = 'rgba(17, 17, 17, 0.3)';
	ctx.fill();
	rr(ctx, -15, -16, 30, 32, 5);
	inked(ctx, '#2a3343', 2.4);
	rr(ctx, -15, -16, 30, 8, [5, 5, 0, 0]);
	inked(ctx, '#4a5770', 2);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.4;
	ctx.beginPath();
	for (let i = 0; i < 4; i++) {
		ctx.moveTo(-9 + i * 5, -13.5);
		ctx.lineTo(-7 + i * 5, -10.5);
	}
	ctx.stroke();
	// Three rack units with blinking status lights
	const tick = animate ? Math.floor(time / 170) : 0;
	const colors = ['#6be37a', BLUE, '#f5b84a'];
	for (let unit = 0; unit < 3; unit++) {
		const y = -5.5 + unit * 7;
		rr(ctx, -11.5, y, 23, 5.4, 1.5);
		ctx.fillStyle = '#10151e';
		ctx.fill();
		ctx.fillStyle = '#56627a';
		ctx.fillRect(4, y + 2.2, 6, 1);
		for (let led = 0; led < 3; led++) {
			const on = hash(id * 13 + unit * 3 + led, tick + led * 7) > 0.38;
			ctx.fillStyle = on ? colors[(unit + led) % 3] : '#26303f';
			ctx.fillRect(-9.5 + led * 3.6, y + 1.5, 2.4, 2.4);
		}
	}
}

/** Up to three cracks, more the more a building is damaged */
function drawCracks(ctx: Ctx, id: number, damage: number) {
	const count = damage > 0.66 ? 3 : damage > 0.33 ? 2 : damage > 0.08 ? 1 : 0;
	if (count === 0) return;
	ctx.strokeStyle = 'rgba(17, 17, 17, 0.8)';
	ctx.lineWidth = 1.5;
	ctx.lineJoin = 'round';
	for (let c = 0; c < count; c++) {
		let x = -10 + hash(id, c * 11) * 20;
		let y = -12 + hash(id, c * 11 + 1) * 6;
		ctx.beginPath();
		ctx.moveTo(x, y);
		for (let seg = 0; seg < 4; seg++) {
			x += (hash(id, c * 11 + seg + 2) - 0.5) * 9;
			y += 3.5 + hash(id, c * 11 + seg + 6) * 3;
			ctx.lineTo(x, y);
		}
		ctx.stroke();
	}
}

interface PlayerPose {
	facing: number;
	walk: number;
	moving: boolean;
	carrying: number;
	hurt: boolean;
	bob: number;
}

function drawWorker(ctx: Ctx, pose: PlayerPose) {
	ellipse(ctx, 0, 2, 11, 4.2, 'rgba(17, 17, 17, 0.28)');
	ctx.translate(0, -pose.bob);
	const swing = pose.moving ? Math.sin(pose.walk) * 2.4 : 0;
	// Legs
	rr(ctx, -6, -8 + swing, 5, 9, 2);
	inked(ctx, '#2b4a7a', 1.8);
	rr(ctx, 1, -8 - swing, 5, 9, 2);
	inked(ctx, '#2b4a7a', 1.8);
	const lifting = pose.carrying > 0;
	// Arms: down at the sides, or up holding the crates over the head
	ctx.fillStyle = SKIN;
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.8;
	for (const side of [-1, 1]) {
		ctx.beginPath();
		if (lifting) ctx.arc(side * 8, -29, 3, 0, TAU);
		else ctx.arc(side * 9.5, -10 - (side === 1 ? swing : -swing) * 0.5, 3, 0, TAU);
		ctx.fill();
		ctx.stroke();
	}
	if (lifting) {
		ctx.strokeStyle = '#f08a24';
		ctx.lineWidth = 3.6;
		ctx.beginPath();
		ctx.moveTo(-7, -15);
		ctx.lineTo(-8, -26);
		ctx.moveTo(7, -15);
		ctx.lineTo(8, -26);
		ctx.stroke();
	}
	// Hi-vis vest with a reflective stripe
	rr(ctx, -8.5, -18, 17, 12, 5);
	inked(ctx, '#f08a24', 2.2);
	ctx.fillStyle = '#fff5a8';
	ctx.fillRect(-8, -12.8, 16, 2.4);
	ctx.fillStyle = INK;
	ctx.fillRect(-0.6, -17.5, 1.2, 11);
	// Head, eyes looking where they walk, and the hard hat
	ctx.beginPath();
	ctx.arc(0, -22.5, 6.2, 0, TAU);
	inked(ctx, SKIN, 2);
	ctx.fillStyle = INK;
	ctx.beginPath();
	ctx.arc(-2 + pose.facing * 1.6, -22, 1.1, 0, TAU);
	ctx.arc(2 + pose.facing * 1.6, -22, 1.1, 0, TAU);
	ctx.fill();
	ctx.beginPath();
	ctx.arc(0, -24.5, 7, Math.PI, 0);
	ctx.closePath();
	inked(ctx, YELLOW, 2);
	rr(ctx, -9, -25.2, 18, 2.6, 1.3);
	inked(ctx, MUSTARD, 1.6);
	if (pose.hurt) {
		ctx.fillStyle = 'rgba(229, 72, 77, 0.45)';
		ctx.beginPath();
		ctx.arc(0, -15, 14, 0, TAU);
		ctx.fill();
	}
	if (lifting) {
		// The stack of crates held overhead: one small crate per pickup
		const crates = Math.min(4, Math.ceil(pose.carrying / 2));
		for (let i = 0; i < crates; i++) {
			const cx = (i % 2 === 0 ? -1 : 1) * 1.2;
			const cy = -35 - i * 6.2;
			rr(ctx, cx - 7, cy - 3, 14, 7, 1.8);
			inked(ctx, '#c98a4b', 1.7);
			ctx.fillStyle = GPU_GREEN;
			ctx.fillRect(cx - 2, cy - 1.2, 4, 3.4);
		}
	}
	ctx.translate(0, pose.bob);
}

/** One intruder of the given kind, feet at the origin, facing +x when facing is 1 */
function drawIntruder(
	ctx: Ctx,
	kind: Enemy['kind'],
	facing: number,
	walk: number,
	time: number,
	animate: boolean
) {
	const swing = Math.sin(walk) * 2.2;
	ellipse(ctx, 0, 2, kind === 'brute' ? 13 : 11, 4, 'rgba(17, 17, 17, 0.3)');
	if (kind === 'runner' && animate) {
		// Speed lines trailing behind
		ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
		ctx.lineWidth = 1.6;
		ctx.beginPath();
		for (let i = 0; i < 3; i++) {
			const x = -facing * (11 + i * 2);
			ctx.moveTo(x, -19 + i * 6);
			ctx.lineTo(x - facing * 7, -19 + i * 6);
		}
		ctx.stroke();
	}
	ctx.save();
	ctx.scale(facing, 1);
	if (kind === 'runner') ctx.rotate(0.16);
	const legColor = kind === 'regulator' ? '#2a2840' : kind === 'runner' ? '#2b2f3a' : '#1d2029';
	const legW = kind === 'brute' ? 6.5 : 5;
	rr(ctx, -legW - 0.5, -8 + swing, legW, 9, 2);
	inked(ctx, legColor, 1.8);
	rr(ctx, 0.5, -8 - swing, legW, 9, 2);
	inked(ctx, legColor, 1.8);

	if (kind === 'saboteur') {
		rr(ctx, -8, -18, 16, 12, 5);
		inked(ctx, '#2f3340', 2.2);
		ctx.fillStyle = RED;
		ctx.fillRect(-7.5, -14.5, 15, 2.6);
		// Crowbar in the front hand
		ctx.lineCap = 'round';
		ctx.strokeStyle = INK;
		ctx.lineWidth = 3.4;
		ctx.beginPath();
		ctx.moveTo(8, -10);
		ctx.lineTo(13, -23);
		ctx.lineTo(10.5, -25);
		ctx.stroke();
		ctx.strokeStyle = '#a7b0bb';
		ctx.lineWidth = 1.4;
		ctx.stroke();
		ctx.lineCap = 'butt';
		ctx.beginPath();
		ctx.arc(8.5, -10.5, 2.8, 0, TAU);
		inked(ctx, '#2f3340', 1.6);
		// Balaclava with an eye slit
		ctx.beginPath();
		ctx.arc(0, -22.5, 6.5, 0, TAU);
		inked(ctx, '#1d2029', 2);
		rr(ctx, -3.5, -24.6, 9, 3.4, 1.7);
		ctx.fillStyle = SKIN;
		ctx.fill();
		ctx.fillStyle = INK;
		ctx.fillRect(-1.2, -23.8, 1.6, 1.8);
		ctx.fillRect(2.6, -23.8, 1.6, 1.8);
	} else if (kind === 'runner') {
		rr(ctx, -7.5, -18, 15, 12, 5);
		inked(ctx, '#e0602f', 2.2);
		ctx.fillStyle = PAPER;
		ctx.fillRect(-5.5, -17.5, 1.6, 11);
		ctx.fillRect(3.9, -17.5, 1.6, 11);
		ctx.beginPath();
		ctx.arc(0, -22.5, 6, 0, TAU);
		inked(ctx, SKIN, 2);
		ctx.beginPath();
		ctx.arc(0, -24, 6.3, Math.PI, 0);
		ctx.closePath();
		inked(ctx, '#2b4a7a', 1.8);
		ctx.fillStyle = INK;
		ctx.fillRect(1.4, -22.5, 1.6, 1.8);
		ctx.fillRect(4.2, -22.5, 1.6, 1.8);
	} else if (kind === 'brute') {
		// Sledgehammer over the shoulder, behind the body
		ctx.lineCap = 'round';
		ctx.strokeStyle = INK;
		ctx.lineWidth = 4;
		ctx.beginPath();
		ctx.moveTo(10, -11);
		ctx.lineTo(-6, -33);
		ctx.stroke();
		ctx.strokeStyle = '#a0703c';
		ctx.lineWidth = 2;
		ctx.stroke();
		ctx.lineCap = 'butt';
		ctx.save();
		ctx.translate(-6, -33);
		ctx.rotate(-0.95);
		rr(ctx, -7, -4.5, 14, 9, 2);
		inked(ctx, '#6b7280', 2);
		ctx.restore();
		rr(ctx, -11, -20, 22, 15, 6);
		inked(ctx, '#8a2f2f', 2.4);
		ctx.fillStyle = 'rgba(17, 17, 17, 0.25)';
		ctx.fillRect(-10, -9, 20, 2.4);
		ctx.fillStyle = SKIN;
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		for (const side of [-1, 1]) {
			ctx.beginPath();
			ctx.arc(side * 12, -13, 4.4, 0, TAU);
			ctx.fill();
			ctx.stroke();
		}
		ctx.beginPath();
		ctx.arc(0, -25, 7, 0, TAU);
		inked(ctx, SKIN, 2.2);
		ctx.fillStyle = RED;
		ctx.fillRect(-7, -29.5, 14, 3);
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1.6;
		ctx.beginPath();
		ctx.moveTo(0, -25.6);
		ctx.lineTo(4, -24.6);
		ctx.moveTo(6.5, -25.6);
		ctx.lineTo(3, -24.6);
		ctx.stroke();
		ctx.fillStyle = INK;
		ctx.fillRect(1.6, -24, 1.6, 1.8);
		ctx.fillRect(4.6, -24, 1.6, 1.8);
	} else {
		// The Regulator: grey suit, red tie, glasses and a briefcase full of fines
		if (animate) {
			for (let i = 0; i < 3; i++) {
				const a = time / 900 + (i / 3) * TAU;
				ctx.save();
				ctx.translate(Math.cos(a) * 17, -34 + Math.sin(a) * 4);
				ctx.rotate(a * 0.6);
				rr(ctx, -3, -4, 6, 8, 0.8);
				inked(ctx, PAPER, 1.2);
				ctx.fillStyle = RED;
				ctx.fillRect(-1.8, -2, 3.6, 1);
				ctx.restore();
			}
		}
		rr(ctx, -10, -21, 20, 16, 5);
		inked(ctx, '#3d3a5c', 2.4);
		ctx.beginPath();
		ctx.moveTo(-3.5, -20.5);
		ctx.lineTo(3.5, -20.5);
		ctx.lineTo(0, -13);
		ctx.closePath();
		ctx.fillStyle = PAPER;
		ctx.fill();
		ctx.beginPath();
		ctx.moveTo(0, -19.5);
		ctx.lineTo(1.5, -13.5);
		ctx.lineTo(0, -11);
		ctx.lineTo(-1.5, -13.5);
		ctx.closePath();
		inked(ctx, RED, 1);
		rr(ctx, 6, -10, 11, 8, 1.6);
		inked(ctx, '#7a4e2a', 2);
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1.6;
		ctx.beginPath();
		ctx.arc(11.5, -10.5, 2.4, Math.PI, 0);
		ctx.stroke();
		ctx.fillStyle = YELLOW;
		ctx.fillRect(10.6, -7.2, 1.8, 1.8);
		ctx.beginPath();
		ctx.arc(0, -26, 6.5, 0, TAU);
		inked(ctx, SKIN, 2);
		ctx.beginPath();
		ctx.arc(0, -27.5, 6.8, Math.PI * 1.05, Math.PI * 1.95);
		ctx.closePath();
		inked(ctx, '#9aa3ad', 1.6);
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		ctx.arc(0.8, -25.5, 2, 0, TAU);
		ctx.moveTo(6.6, -25.5);
		ctx.arc(4.6, -25.5, 2, 0, TAU);
		ctx.moveTo(2.8, -25.5);
		ctx.lineTo(2.6, -25.5);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(1, -22.2);
		ctx.lineTo(4.5, -22.6);
		ctx.stroke();
	}
	ctx.restore();
}

/** How tall each kind stands, in tile units, for placing its health bar */
const HEAD_TOP: Record<Enemy['kind'], number> = {
	saboteur: 31,
	runner: 31,
	brute: 36,
	regulator: 40
};

/* ------------------------------------------------------------------------------------------ */
/* Effects                                                                                    */
/* ------------------------------------------------------------------------------------------ */

interface Spark {
	on: boolean;
	x: number;
	y: number;
	vx: number;
	vy: number;
	life: number;
	max: number;
	size: number;
	color: string;
}
interface Poof {
	on: boolean;
	x: number;
	y: number;
	age: number;
	dur: number;
	r: number;
	color: string;
}
interface Tracer {
	on: boolean;
	fx: number;
	fy: number;
	tx: number;
	ty: number;
	life: number;
}
interface FloatText {
	on: boolean;
	x: number;
	y: number;
	text: string;
	age: number;
	dur: number;
	color: string;
	big: boolean;
}

function pool<T extends { on: boolean }>(count: number, make: () => T): T[] {
	return Array.from({ length: count }, make);
}

function free<T extends { on: boolean }>(items: T[]): T | null {
	for (const item of items) if (!item.on) return item;
	return null;
}

interface TurretAim {
	angle: number;
	flashMs: number;
}

export interface FrameOptions {
	reducedMotion: boolean;
	buildKind: BuildKind | null;
}

export class FoundryRenderer {
	layout: FieldLayout = fieldLayout(1, 1, 1);
	#label: string;
	#ground: HTMLCanvasElement | null = null;
	#vignette: HTMLCanvasElement | null = null;
	#glowCyan: HTMLCanvasElement | null = null;
	#glowYellow: HTMLCanvasElement | null = null;
	#dirty = true;

	#sparks = pool<Spark>(220, () => ({
		on: false,
		x: 0,
		y: 0,
		vx: 0,
		vy: 0,
		life: 0,
		max: 1,
		size: 1,
		color: YELLOW
	}));
	#poofs = pool<Poof>(40, () => ({
		on: false,
		x: 0,
		y: 0,
		age: 0,
		dur: 1,
		r: 1,
		color: PAPER
	}));
	#tracers = pool<Tracer>(40, () => ({ on: false, fx: 0, fy: 0, tx: 0, ty: 0, life: 0 }));
	#floats = pool<FloatText>(24, () => ({
		on: false,
		x: 0,
		y: 0,
		text: '',
		age: 0,
		dur: 1,
		color: PAPER,
		big: false
	}));

	#aims = new Map<number, TurretAim>();
	#hitAt = new Map<number, number>();
	#crateBorn = new Map<number, number>();
	#lastEnemyId = 0;
	#lastCrateId = 0;
	#lastBuildingId = 0;
	#lastTime = -1;
	#prevBuildings: Building[] = [];
	#lastKill = { x: SIZE / 2, y: 1 };
	#swing = { x: 0, y: 0, at: -1e9, hit: false };
	#player = { x: LAB_CX, y: LAB_CY, facing: 1, walk: 0, movedAt: -1e9 };
	#shakeMs = 0;
	#flashMs = 0;
	#agiRingMs = 0;
	#now = 0;
	#order: Enemy[] = [];
	#sorted: Building[] = [];
	#probe = { x: 0, y: 0 };

	constructor(label: string) {
		this.#label = label;
	}

	/** Rebuild the painted layers on the next frame (for example once the web font has loaded) */
	invalidate() {
		this.#dirty = true;
	}

	resize(width: number, height: number, dpr: number) {
		const l = this.layout;
		if (!this.#dirty && l.width === width && l.height === height && l.dpr === dpr) return;
		this.layout = fieldLayout(width, height, dpr);
		this.#dirty = false;
		this.#ground = this.#paint(width, height, dpr, (ctx) => this.#paintGround(ctx));
		this.#vignette = this.#paint(width, height, dpr, (ctx) => {
			const g = ctx.createRadialGradient(
				width / 2,
				height / 2,
				Math.min(width, height) * 0.38,
				width / 2,
				height / 2,
				Math.hypot(width, height) * 0.56
			);
			g.addColorStop(0, 'rgba(16, 24, 39, 0)');
			g.addColorStop(1, 'rgba(16, 24, 39, 0.5)');
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, width, height);
		});
		this.#glowCyan = makeGlow('142, 220, 255');
		this.#glowYellow = makeGlow('255, 214, 90');
	}

	#paint(width: number, height: number, dpr: number, paint: (ctx: Ctx) => void) {
		const canvas = document.createElement('canvas');
		canvas.width = Math.max(1, Math.floor(width * dpr));
		canvas.height = Math.max(1, Math.floor(height * dpr));
		const ctx = canvas.getContext('2d');
		if (ctx) {
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			paint(ctx);
		}
		return canvas;
	}

	/** A point on the canvas (CSS pixels) in arena tiles */
	toArena(x: number, y: number): { x: number; y: number } {
		const { s, ox, oy } = this.layout;
		return { x: (x - ox) / s, y: (y - oy) / s };
	}

	/* ---- the painted yard ---- */

	#paintGround(ctx: Ctx) {
		const { width: W, height: H, s, ox, oy } = this.layout;
		const side = s * SIZE;
		// Outside the fence: trampled khaki grass
		ctx.fillStyle = '#8d9a62';
		ctx.fillRect(0, 0, W, H);
		const patches = Math.round((W * H) / 700);
		for (let i = 0; i < patches; i++) {
			const r = 2 + hash(i, 3) * s * 0.45;
			ellipse(
				ctx,
				hash(i, 1) * W,
				hash(i, 2) * H,
				r * 1.5,
				r,
				hash(i, 4) < 0.55 ? 'rgba(70, 83, 43, 0.16)' : 'rgba(232, 225, 188, 0.13)'
			);
		}
		ctx.strokeStyle = 'rgba(70, 83, 43, 0.55)';
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		for (let i = 0; i < patches / 3; i++) {
			const x = hash(i, 8) * W;
			const y = hash(i, 9) * H;
			ctx.moveTo(x - 2.5, y - 4);
			ctx.lineTo(x, y);
			ctx.lineTo(x + 2.5, y - 4);
		}
		ctx.stroke();

		// Roads along the top and bottom when the field is tall enough for them
		const top = oy;
		const bottom = H - (oy + side);
		const roads: number[] = [];
		if (top > s * 1.3) roads.push(top * 0.45);
		if (bottom > s * 1.3) roads.push(oy + side + bottom * 0.55);
		for (const ry of roads) this.#paintRoad(ctx, ry, W, s);
		if (roads.length > 0 && top > s * 1.3) this.#paintTruck(ctx, W * 0.24, roads[0], s);

		// Bushes and trees outside, never on the arena or a road
		const fenceGap = s * 0.55;
		for (let i = 0; i < 70; i++) {
			const x = hash(i, 21) * W;
			const y = hash(i, 22) * H;
			const r = s * (0.22 + hash(i, 23) * 0.22);
			if (
				x > ox - fenceGap - r &&
				x < ox + side + fenceGap + r &&
				y > oy - fenceGap - r &&
				y < oy + side + fenceGap + r
			)
				continue;
			if (roads.some((ry) => Math.abs(y - ry) < s * 0.55 + r)) continue;
			if (x < r || y < r || x > W - r || y > H - r) continue;
			this.#paintBush(ctx, x, y, r, i);
		}

		// The arena's hard shadow, then the concrete slabs
		ctx.fillStyle = 'rgba(17, 17, 17, 0.3)';
		ctx.fillRect(ox + s * 0.12, oy + s * 0.16, side, side);
		const tones = ['#d8cfae', '#d1c7a3', '#dcd4b5', '#cec39e'];
		for (let row = 0; row < SIZE; row++) {
			for (let col = 0; col < SIZE; col++) {
				const x = ox + col * s;
				const y = oy + row * s;
				ctx.fillStyle = tones[Math.floor(hash(col, row) * tones.length)];
				ctx.fillRect(x, y, s + 0.5, s + 0.5);
				for (let d = 0; d < 9; d++) {
					ctx.fillStyle = d % 3 === 0 ? 'rgba(255, 255, 255, 0.3)' : 'rgba(90, 78, 52, 0.16)';
					const size = 1 + hash(col * 31 + d, row) * 1.6;
					ctx.fillRect(
						x + hash(col + d * 7, row + 40) * s,
						y + hash(col, row * 9 + d) * s,
						size,
						size
					);
				}
				const roll = hash(col + 70, row + 70);
				if (roll < 0.07) {
					ellipse(
						ctx,
						x + s * (0.3 + hash(col, row + 1) * 0.4),
						y + s * (0.3 + hash(col + 1, row) * 0.4),
						s * 0.22,
						s * 0.13,
						'rgba(40, 36, 30, 0.13)'
					);
				} else if (roll < 0.22) {
					ctx.strokeStyle = 'rgba(85, 72, 50, 0.4)';
					ctx.lineWidth = 1;
					ctx.beginPath();
					let cx = x + s * (0.15 + hash(col, row + 5) * 0.3);
					let cy = y + s * (0.2 + hash(col + 5, row) * 0.2);
					ctx.moveTo(cx, cy);
					for (let seg = 0; seg < 3; seg++) {
						cx += s * (0.12 + hash(col + seg, row + 9) * 0.12);
						cy += s * (hash(col + 9, row + seg) - 0.3) * 0.25;
						ctx.lineTo(cx, cy);
					}
					ctx.stroke();
				}
			}
		}
		// Slab seams with a light bevel
		ctx.lineWidth = Math.max(1, s * 0.03);
		ctx.strokeStyle = 'rgba(120, 108, 80, 0.75)';
		ctx.beginPath();
		for (let i = 1; i < SIZE; i++) {
			ctx.moveTo(ox + i * s, oy);
			ctx.lineTo(ox + i * s, oy + side);
			ctx.moveTo(ox, oy + i * s);
			ctx.lineTo(ox + side, oy + i * s);
		}
		ctx.stroke();
		ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
		ctx.beginPath();
		for (let i = 1; i < SIZE; i++) {
			ctx.moveTo(ox + i * s + 1.2, oy);
			ctx.lineTo(ox + i * s + 1.2, oy + side);
			ctx.moveTo(ox, oy + i * s + 1.2);
			ctx.lineTo(ox + side, oy + i * s + 1.2);
		}
		ctx.stroke();

		this.#paintCables(ctx);
		this.#paintMarkings(ctx);
		this.#paintFence(ctx);
		this.#paintLab(ctx);
	}

	#paintRoad(ctx: Ctx, y: number, W: number, s: number) {
		const h = s * 0.9;
		ctx.fillStyle = 'rgba(17, 17, 17, 0.25)';
		ctx.fillRect(0, y - h / 2 + s * 0.08, W, h);
		ctx.fillStyle = '#5d6168';
		ctx.fillRect(0, y - h / 2, W, h);
		for (let i = 0; i < W / 3; i++) {
			ctx.fillStyle = i % 2 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.12)';
			ctx.fillRect(hash(i, 51) * W, y - h / 2 + hash(i, 52) * h, 1.6, 1.6);
		}
		ctx.strokeStyle = INK;
		ctx.lineWidth = Math.max(2, s * 0.06);
		ctx.beginPath();
		ctx.moveTo(0, y - h / 2);
		ctx.lineTo(W, y - h / 2);
		ctx.moveTo(0, y + h / 2);
		ctx.lineTo(W, y + h / 2);
		ctx.stroke();
		ctx.fillStyle = SAND;
		for (let x = s * 0.2; x < W; x += s * 0.9) {
			ctx.fillRect(x, y - s * 0.035, s * 0.45, s * 0.07);
		}
	}

	#paintTruck(ctx: Ctx, x: number, y: number, s: number) {
		// Nvidia's delivery truck parked on the road, where the crates come from
		ctx.save();
		ctx.translate(x, y);
		ctx.scale(s / 40, s / 40);
		rr(ctx, -34, -9, 66, 24, 5);
		ctx.fillStyle = 'rgba(17, 17, 17, 0.3)';
		ctx.fill();
		rr(ctx, -38, -14, 50, 24, 4);
		inked(ctx, '#f2efe2', 2.4);
		ctx.fillStyle = GPU_GREEN;
		ctx.fillRect(-36.5, -1, 47, 5);
		rr(ctx, -20, -10, 14, 9, 2);
		inked(ctx, GPU_GREEN, 1.6);
		ctx.fillStyle = '#2d5a1f';
		ctx.fillRect(-15.5, -7.5, 5, 4);
		rr(ctx, 12, -11, 16, 21, [2, 7, 7, 2]);
		inked(ctx, SLATE, 2.4);
		rr(ctx, 20, -8, 6, 15, [1, 4, 4, 1]);
		inked(ctx, '#bfe3f5', 1.6);
		ctx.fillStyle = INK;
		for (const wx of [-28, -2, 20]) {
			ctx.fillRect(wx - 4, -16.5, 8, 3);
			ctx.fillRect(wx - 4, 10, 8, 3);
		}
		ctx.restore();
	}

	#paintBush(ctx: Ctx, x: number, y: number, r: number, seed: number) {
		ellipse(ctx, x + r * 0.25, y + r * 0.35, r * 1.05, r * 0.75, 'rgba(17, 17, 17, 0.25)');
		const tree = hash(seed, 24) < 0.4;
		const fill = tree ? '#5f7a34' : '#6e8a3c';
		ctx.beginPath();
		const lobes = 5;
		for (let i = 0; i < lobes; i++) {
			const a = (i / lobes) * TAU + hash(seed, 25);
			ctx.moveTo(x + Math.cos(a) * r * 0.55 + r * 0.55, y + Math.sin(a) * r * 0.5);
			ctx.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.5, r * 0.55, 0, TAU);
		}
		ctx.fillStyle = fill;
		ctx.fill();
		ctx.lineWidth = Math.max(1.6, r * 0.12);
		ctx.strokeStyle = INK;
		ctx.stroke();
		ctx.fillStyle = fill;
		ctx.beginPath();
		ctx.arc(x, y, r * 0.62, 0, TAU);
		ctx.fill();
		ellipse(ctx, x - r * 0.25, y - r * 0.28, r * 0.28, r * 0.18, 'rgba(255, 255, 255, 0.25)');
	}

	#paintCables(ctx: Ctx) {
		const { s, ox, oy } = this.layout;
		const runs: [number, number][][] = [
			[
				[3.2, 7.1],
				[3.2, 4],
				[0, 4]
			],
			[
				[5.8, 7.1],
				[5.8, 2],
				[9, 2]
			],
			[
				[4.5, 7.1],
				[4.5, 6.3],
				[1.5, 6.3],
				[1.5, 9]
			]
		];
		ctx.lineJoin = 'round';
		ctx.lineCap = 'round';
		for (const [pass, color, width] of [
			[0, INK, 0.12],
			[1, '#2f3542', 0.075],
			[2, 'rgba(255, 255, 255, 0.2)', 0.022]
		] as const) {
			ctx.strokeStyle = color;
			ctx.lineWidth = Math.max(pass === 2 ? 0.8 : 2, s * width);
			ctx.beginPath();
			for (const run of runs) {
				const off = pass === 2 ? -s * 0.02 : 0;
				run.forEach(([x, y], i) => {
					const px = ox + x * s + off;
					const py = oy + y * s + off;
					if (i === 0) ctx.moveTo(px, py);
					else ctx.lineTo(px, py);
				});
			}
			ctx.stroke();
		}
		ctx.lineCap = 'butt';
		// Clips holding the cables down
		for (const run of runs) {
			for (let i = 1; i < run.length; i++) {
				const [ax, ay] = run[i - 1];
				const [bx, by] = run[i];
				const length = Math.hypot(bx - ax, by - ay);
				for (let d = 0.8; d < length; d += 1.4) {
					const t = d / length;
					const x = ox + (ax + (bx - ax) * t) * s;
					const y = oy + (ay + (by - ay) * t) * s;
					const vertical = ax === bx;
					rr(
						ctx,
						x - (vertical ? s * 0.1 : s * 0.04),
						y - (vertical ? s * 0.04 : s * 0.1),
						vertical ? s * 0.2 : s * 0.08,
						vertical ? s * 0.08 : s * 0.2,
						1
					);
					inked(ctx, '#9aa3ad', 1);
				}
			}
		}
	}

	#paintMarkings(ctx: Ctx) {
		const { s, ox, oy } = this.layout;
		const lx = ox + LAB.x0 * s;
		const ly = oy + LAB.y0 * s;
		const lw = (LAB.x1 - LAB.x0 + 1) * s;
		// Hazard stripes along the lab's front apron
		const bandY = ly - s * 0.3;
		const bandH = s * 0.2;
		ctx.save();
		rr(ctx, lx - s * 0.2, bandY, lw + s * 0.4, bandH, 2);
		ctx.clip();
		ctx.fillStyle = YELLOW;
		ctx.fillRect(lx - s * 0.2, bandY, lw + s * 0.4, bandH);
		ctx.fillStyle = INK;
		for (let x = lx - s * 0.6; x < lx + lw + s * 0.4; x += s * 0.28) {
			ctx.beginPath();
			ctx.moveTo(x, bandY + bandH);
			ctx.lineTo(x + s * 0.14, bandY + bandH);
			ctx.lineTo(x + s * 0.14 + bandH, bandY);
			ctx.lineTo(x + bandH, bandY);
			ctx.closePath();
			ctx.fill();
		}
		ctx.restore();
		rr(ctx, lx - s * 0.2, bandY, lw + s * 0.4, bandH, 2);
		ctx.lineWidth = Math.max(1.5, s * 0.04);
		ctx.strokeStyle = INK;
		ctx.stroke();
		// Painted corner ticks on a few slabs, like a loading yard
		ctx.strokeStyle = 'rgba(245, 200, 58, 0.7)';
		ctx.lineWidth = Math.max(1.5, s * 0.05);
		ctx.beginPath();
		for (const [cx, cy] of [
			[1, 1],
			[7, 1],
			[1, 6],
			[7, 6]
		]) {
			const x = ox + cx * s;
			const y = oy + cy * s;
			const k = s * 0.22;
			ctx.moveTo(x, y + k);
			ctx.lineTo(x, y);
			ctx.lineTo(x + k, y);
			ctx.moveTo(x + s - k, y + s);
			ctx.lineTo(x + s, y + s);
			ctx.lineTo(x + s, y + s - k);
		}
		ctx.stroke();
	}

	#paintFence(ctx: Ctx) {
		const { s, ox, oy } = this.layout;
		const side = s * SIZE;
		const band = s * 0.14;
		// Chain-link mesh in a band just outside the slabs
		ctx.save();
		ctx.beginPath();
		ctx.rect(ox - band, oy - band, side + band * 2, side + band * 2);
		ctx.rect(ox, oy, side, side);
		ctx.clip('evenodd');
		ctx.fillStyle = 'rgba(60, 66, 74, 0.35)';
		ctx.fillRect(ox - band, oy - band, side + band * 2, side + band * 2);
		ctx.strokeStyle = 'rgba(220, 226, 232, 0.65)';
		ctx.lineWidth = 0.9;
		ctx.beginPath();
		const step = Math.max(3, s * 0.09);
		for (let d = -side; d < side * 2; d += step) {
			ctx.moveTo(ox - band + d, oy - band);
			ctx.lineTo(ox - band + d + side + band * 2, oy + side + band);
			ctx.moveTo(ox - band + d, oy + side + band);
			ctx.lineTo(ox - band + d + side + band * 2, oy - band);
		}
		ctx.stroke();
		ctx.restore();
		ctx.lineWidth = Math.max(2, s * 0.055);
		ctx.strokeStyle = INK;
		ctx.strokeRect(ox - band, oy - band, side + band * 2, side + band * 2);
		ctx.strokeRect(ox, oy, side, side);
		// Posts at every slab corner along the edge, hazard caps on the corners
		const post = s * 0.24;
		for (let i = 0; i <= SIZE; i++) {
			for (const [px, py] of [
				[ox + i * s, oy - band / 2],
				[ox + i * s, oy + side + band / 2],
				[ox - band / 2, oy + i * s],
				[ox + side + band / 2, oy + i * s]
			]) {
				const corner = i === 0 || i === SIZE;
				const size = corner ? post * 1.35 : post;
				rr(ctx, px - size / 2, py - size / 2, size, size, size * 0.25);
				inked(ctx, corner ? RED : '#8a929b', Math.max(1.6, s * 0.045));
				if (!corner) {
					ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
					ctx.fillRect(px - size * 0.3, py - size * 0.3, size * 0.25, size * 0.25);
				} else {
					ctx.fillStyle = PAPER;
					ctx.fillRect(px - size * 0.5 + 1.5, py - size * 0.12, size - 3, size * 0.24);
				}
			}
		}
	}

	#labRect() {
		const { s, ox, oy } = this.layout;
		const inset = s * 0.1;
		return {
			x: ox + LAB.x0 * s + inset,
			y: oy + LAB.y0 * s + inset,
			w: (LAB.x1 - LAB.x0 + 1) * s - inset * 2,
			h: (LAB.y1 - LAB.y0 + 1) * s - inset * 2
		};
	}

	#paintLab(ctx: Ctx) {
		const { s } = this.layout;
		const { x, y, w, h } = this.#labRect();
		const lw = Math.max(2.2, s * 0.07);
		const front = s * 0.5;
		rr(ctx, x + s * 0.12, y + s * 0.16, w, h, s * 0.2);
		ctx.fillStyle = 'rgba(17, 17, 17, 0.4)';
		ctx.fill();
		// Roof, with a darker deck inside the parapet
		rr(ctx, x, y, w, h, s * 0.2);
		inked(ctx, SLATE, lw);
		rr(ctx, x + s * 0.12, y + s * 0.12, w - s * 0.24, h - front - s * 0.18, s * 0.12);
		ctx.fillStyle = '#56677f';
		ctx.fill();
		ctx.lineWidth = 1;
		ctx.strokeStyle = 'rgba(17, 17, 17, 0.5)';
		ctx.stroke();
		// Roof deck texture
		ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
		ctx.beginPath();
		for (let gx = x + s * 0.3; gx < x + w - s * 0.15; gx += s * 0.3) {
			ctx.moveTo(gx, y + s * 0.14);
			ctx.lineTo(gx, y + h - front - s * 0.08);
		}
		ctx.stroke();
		// Front wall with lit windows and the sign
		rr(ctx, x, y + h - front, w, front, [0, 0, s * 0.2, s * 0.2]);
		inked(ctx, '#3f4b60', lw);
		const win = s * 0.2;
		for (const wx of [0.12, 0.42, w / s - 0.62, w / s - 0.32]) {
			rr(ctx, x + wx * s, y + h - front + s * 0.14, win, win * 1.05, 2);
			inked(ctx, '#8ecae6', Math.max(1.2, s * 0.035));
			ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
			ctx.fillRect(x + wx * s + 2, y + h - front + s * 0.14 + 2, win * 0.3, win * 0.3);
		}
		const font = Math.max(9, Math.round(s * 0.27));
		ctx.font = `800 ${font}px ${FONT}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		const label = this.#label;
		const textW = Math.min(w * 0.42, ctx.measureText(label).width);
		const signW = textW + s * 0.26;
		const signH = font + s * 0.08;
		const sx = x + w / 2 - signW / 2;
		const sy = y + h - front / 2 - signH / 2;
		rr(ctx, sx + 2, sy + 2, signW, signH, 3);
		ctx.fillStyle = INK;
		ctx.fill();
		rr(ctx, sx, sy, signW, signH, 3);
		inked(ctx, YELLOW, Math.max(1.4, s * 0.04));
		ctx.fillStyle = INK;
		ctx.fillText(label, x + w / 2, sy + signH / 2 + 1, w * 0.42);

		// Server racks on the left of the roof
		const rack = this.#rackRect();
		rr(ctx, rack.x, rack.y, rack.w, rack.h, 3);
		inked(ctx, '#1f2633', Math.max(1.6, s * 0.05));
		ctx.strokeStyle = '#3a465a';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(rack.x + rack.w / 2, rack.y + 2);
		ctx.lineTo(rack.x + rack.w / 2, rack.y + rack.h - 2);
		for (let r = 1; r < 4; r++) {
			ctx.moveTo(rack.x + 2, rack.y + (rack.h / 4) * r);
			ctx.lineTo(rack.x + rack.w - 2, rack.y + (rack.h / 4) * r);
		}
		ctx.stroke();
		// Cooling unit on the right
		const fan = this.#fanSpot();
		rr(ctx, fan.x - fan.r * 1.3, fan.y - fan.r * 1.3, fan.r * 2.6, fan.r * 2.6, 3);
		inked(ctx, '#a7b0bb', Math.max(1.6, s * 0.05));
		ctx.beginPath();
		ctx.arc(fan.x, fan.y, fan.r, 0, TAU);
		inked(ctx, '#2a3343', Math.max(1.4, s * 0.04));
		// The delivery pad in the middle
		const pad = this.#padSpot();
		ctx.beginPath();
		ctx.arc(pad.x, pad.y, pad.r, 0, TAU);
		inked(ctx, '#2b3447', Math.max(1.8, s * 0.055));
		ctx.setLineDash([s * 0.09, s * 0.07]);
		ctx.strokeStyle = YELLOW;
		ctx.lineWidth = Math.max(1.5, s * 0.045);
		ctx.beginPath();
		ctx.arc(pad.x, pad.y, pad.r * 0.78, 0, TAU);
		ctx.stroke();
		ctx.setLineDash([]);
	}

	#rackRect() {
		const { s } = this.layout;
		const lab = this.#labRect();
		return { x: lab.x + s * 0.24, y: lab.y + s * 0.26, w: s * 0.5, h: s * 0.92 };
	}

	#fanSpot() {
		const { s } = this.layout;
		const lab = this.#labRect();
		return { x: lab.x + lab.w - s * 0.52, y: lab.y + s * 0.62, r: s * 0.22 };
	}

	#padSpot() {
		const { s } = this.layout;
		const lab = this.#labRect();
		return { x: lab.x + lab.w / 2, y: lab.y + s * 0.72, r: s * 0.46 };
	}

	/* ---- events from the store ---- */

	events(events: readonly FoundryEvent[], state: FoundryState | null, reducedMotion: boolean) {
		const now = performance.now();
		this.#now = now;
		for (const event of events) {
			switch (event.kind) {
				case 'shot': {
					const tracer = free(this.#tracers);
					if (tracer) {
						tracer.on = true;
						tracer.fx = event.from.x;
						tracer.fy = event.from.y;
						tracer.tx = event.to.x;
						tracer.ty = event.to.y;
						tracer.life = 140;
					}
					const turret = state?.buildings.find(
						(b) => b.kind === 'turret' && b.x + 0.5 === event.from.x && b.y + 0.5 === event.from.y
					);
					if (turret) {
						const aim = this.#aim(turret.id);
						aim.angle = Math.atan2(event.to.y - event.from.y, event.to.x - event.from.x);
						aim.flashMs = 90;
					}
					this.#hitNearest(state, event.to.x, event.to.y, now);
					this.#burst(event.to.x, event.to.y - 0.3, 4, 2.2, ['#fff3b0', YELLOW], 220);
					break;
				}
				case 'kill':
					this.#lastKill.x = event.x;
					this.#lastKill.y = event.y;
					this.#poof(event.x, event.y - 0.3, 0.55, 420, PAPER);
					this.#burst(event.x, event.y - 0.3, 10, 3.4, [YELLOW, RED, PAPER], 520);
					this.#float(event.x, event.y - 0.9, '+20', PAPER, false);
					break;
				case 'collect': {
					const p = state?.player;
					if (!p) break;
					this.#float(p.x, p.y - 1.1, `+${event.amount}`, '#a6ec7a', false);
					this.#burst(p.x, p.y - 0.4, 6, 2, [GPU_GREEN, PAPER], 380);
					break;
				}
				case 'deliver':
					this.#float(LAB_CX, LAB.y0 - 0.2, `+${event.amount}`, YELLOW, true);
					this.#poof(LAB_CX, LAB_CY - 0.3, 0.9, 480, YELLOW);
					break;
				case 'agi':
					this.#agiRingMs = 900;
					this.#shakeMs = Math.max(this.#shakeMs, 260);
					this.#float(SIZE / 2, SIZE / 2 - 0.5, `AGI ${event.level}`, '#8ecae6', true);
					this.#burst(LAB_CX, LAB_CY - 0.4, 22, 4.5, [BLUE, '#8ecae6', PAPER, YELLOW], 800);
					break;
				case 'hurt':
					this.#flashMs = 360;
					this.#shakeMs = Math.max(this.#shakeMs, 300);
					this.#burst(LAB_CX, LAB.y0 + 0.2, 10, 3, [RED, YELLOW, '#3a3f4a'], 520);
					this.#float(LAB_CX, LAB.y0 - 0.6, `-${event.amount}`, RED, true);
					break;
				case 'boss':
					this.#flashMs = 420;
					this.#shakeMs = Math.max(this.#shakeMs, 320);
					this.#poof(event.x, event.y, 1.1, 600, '#3d3a5c');
					break;
				case 'boss-down':
					this.#shakeMs = Math.max(this.#shakeMs, 300);
					this.#poof(this.#lastKill.x, this.#lastKill.y - 0.3, 1.4, 700, YELLOW);
					this.#burst(this.#lastKill.x, this.#lastKill.y - 0.4, 28, 5.5, [YELLOW, PAPER, RED], 900);
					break;
				case 'swing':
					this.#swing.x = event.x;
					this.#swing.y = event.y;
					this.#swing.at = now;
					this.#swing.hit = true;
					this.#hitNearest(state, event.x, event.y, now);
					this.#burst(event.x, event.y - 0.35, 7, 3, [PAPER, YELLOW], 300);
					break;
				case 'miss': {
					const p = state?.player;
					if (!p) break;
					this.#swing.x = p.x + this.#player.facing;
					this.#swing.y = p.y;
					this.#swing.at = now;
					this.#swing.hit = false;
					break;
				}
				default:
					break;
			}
		}
		if (reducedMotion) this.#shakeMs = Math.min(this.#shakeMs, 120);
	}

	#aim(id: number): TurretAim {
		let aim = this.#aims.get(id);
		if (!aim) {
			aim = { angle: -Math.PI / 2, flashMs: 0 };
			this.#aims.set(id, aim);
		}
		return aim;
	}

	#hitNearest(state: FoundryState | null, x: number, y: number, now: number) {
		if (!state) return;
		let best: Enemy | null = null;
		let bestD = 0.9;
		for (const enemy of state.enemies) {
			const d = Math.hypot(enemy.x - x, enemy.y - y);
			if (d < bestD) {
				bestD = d;
				best = enemy;
			}
		}
		if (best) this.#hitAt.set(best.id, now);
	}

	#burst(x: number, y: number, count: number, speed: number, colors: string[], life: number) {
		for (let i = 0; i < count; i++) {
			const spark = free(this.#sparks);
			if (!spark) return;
			const a = Math.random() * TAU;
			const v = speed * (0.4 + Math.random() * 0.6);
			spark.on = true;
			spark.x = x;
			spark.y = y;
			spark.vx = Math.cos(a) * v;
			spark.vy = Math.sin(a) * v - speed * 0.3;
			spark.max = life * (0.6 + Math.random() * 0.4);
			spark.life = spark.max;
			spark.size = 0.05 + Math.random() * 0.05;
			spark.color = colors[i % colors.length];
		}
	}

	#poof(x: number, y: number, r: number, dur: number, color: string) {
		const poof = free(this.#poofs);
		if (!poof) return;
		poof.on = true;
		poof.x = x;
		poof.y = y;
		poof.r = r;
		poof.dur = dur;
		poof.age = 0;
		poof.color = color;
	}

	#float(x: number, y: number, text: string, color: string, big: boolean) {
		const float = free(this.#floats);
		if (!float) return;
		float.on = true;
		float.x = x;
		float.y = y;
		float.text = text;
		float.color = color;
		float.big = big;
		float.age = 0;
		float.dur = big ? 1100 : 800;
	}

	#reset() {
		for (const list of [this.#sparks, this.#poofs, this.#tracers, this.#floats] as {
			on: boolean;
		}[][]) {
			for (const item of list) item.on = false;
		}
		this.#aims.clear();
		this.#hitAt.clear();
		this.#crateBorn.clear();
		this.#lastEnemyId = 0;
		this.#lastCrateId = 0;
		this.#lastBuildingId = 0;
		this.#prevBuildings = [];
		this.#shakeMs = 0;
		this.#flashMs = 0;
		this.#agiRingMs = 0;
		this.#player.walk = 0;
	}

	/** Notices what appeared or vanished since the last frame: spawn puffs, rubble, crate drops */
	#track(state: FoundryState, now: number, reducedMotion: boolean) {
		if (state.timeMs < this.#lastTime) this.#reset();
		this.#lastTime = state.timeMs;
		for (const enemy of state.enemies) {
			if (enemy.id > this.#lastEnemyId) {
				this.#lastEnemyId = enemy.id;
				this.#poof(enemy.x, enemy.y - 0.2, 0.5, 380, '#3a3f4a');
			}
		}
		for (const crate of state.crates) {
			if (crate.id > this.#lastCrateId) {
				this.#lastCrateId = crate.id;
				// The opening crates are already there; later ones drop in
				if (!reducedMotion && state.timeMs > 0) this.#crateBorn.set(crate.id, now);
			}
		}
		for (const [id, born] of this.#crateBorn) if (now - born > 1000) this.#crateBorn.delete(id);
		for (const building of state.buildings) {
			if (building.id > this.#lastBuildingId) {
				this.#lastBuildingId = building.id;
				this.#poof(building.x + 0.5, building.y + 0.6, 0.7, 420, SAND);
				this.#burst(building.x + 0.5, building.y + 0.7, 6, 1.8, [SAND, '#b99a62'], 400);
			}
		}
		if (this.#prevBuildings !== state.buildings) {
			for (const old of this.#prevBuildings) {
				if (state.buildings.some((b) => b.id === old.id)) continue;
				// Torn down: rubble flies
				this.#poof(old.x + 0.5, old.y + 0.5, 0.8, 500, '#9aa3ad');
				this.#burst(
					old.x + 0.5,
					old.y + 0.5,
					12,
					3.2,
					old.kind === 'wall' ? ['#c8af77', '#6f5f3e', INK] : ['#3a3f4a', '#9aa3ad', YELLOW],
					600
				);
				this.#aims.delete(old.id);
			}
			this.#prevBuildings = state.buildings;
		}
		// Who walked where: facing and the stride for the walk cycle
		const p = this.#player;
		const dx = state.player.x - p.x;
		const dy = state.player.y - p.y;
		const moved = Math.hypot(dx, dy);
		if (moved > 0.0005 && moved < 1) {
			p.walk += moved * 9;
			p.movedAt = now;
			if (Math.abs(dx) > 0.0005) p.facing = dx > 0 ? 1 : -1;
		}
		p.x = state.player.x;
		p.y = state.player.y;
	}

	/* ---- the frame ---- */

	draw(ctx: Ctx, state: FoundryState | null, now: number, dt: number, options: FrameOptions) {
		this.#now = now;
		const { width: W, height: H, s, ox, oy, dpr } = this.layout;
		const animate = !options.reducedMotion;
		const k = s / 40;

		this.#shakeMs = Math.max(0, this.#shakeMs - dt);
		this.#flashMs = Math.max(0, this.#flashMs - dt);
		this.#agiRingMs = Math.max(0, this.#agiRingMs - dt);
		const shake = this.#shakeMs > 0 ? (this.#shakeMs / 300) * s * 0.08 : 0;
		const sx = (Math.random() - 0.5) * shake;
		const sy = (Math.random() - 0.5) * shake;
		ctx.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr);
		ctx.clearRect(-20, -20, W + 40, H + 40);
		if (this.#ground) ctx.drawImage(this.#ground, 0, 0, W, H);

		if (state) {
			this.#track(state, now, options.reducedMotion);
			this.#drawLabLive(ctx, state, now, animate);
			if (options.buildKind) this.#drawBuildGrid(ctx, state, options.buildKind);
			if (state.target) this.#drawTarget(ctx, state.target.x, state.target.y, now, animate);

			// Crates
			for (const crate of state.crates) {
				const born = this.#crateBorn.get(crate.id);
				const age = born === undefined ? 1e9 : now - born;
				const drop = age < 450 ? (1 - easeOutBack(age / 450)) * 34 : 0;
				const bob = animate ? (Math.sin(now / 320 + crate.id) * 0.5 + 0.5) * 2.4 : 0;
				const lift = Math.max(-6, drop) + bob;
				ctx.save();
				ctx.translate(ox + (crate.x + 0.5) * s, oy + (crate.y + 0.5) * s);
				ctx.scale(k, k);
				ellipse(ctx, 0, 11, 13 - Math.max(0, lift) * 0.15, 4.2, 'rgba(17, 17, 17, 0.28)');
				ctx.translate(0, -lift);
				drawCrateBody(ctx, crate.id, now, animate);
				ctx.restore();
			}

			// Buildings, back rows first
			const sorted = this.#sorted;
			sorted.length = 0;
			for (const b of state.buildings) sorted.push(b);
			sorted.sort(byY);
			for (const b of sorted) this.#drawBuilding(ctx, b, state, now, dt, animate);

			// Intruders and the worker, sorted by depth
			const order = this.#order;
			order.length = 0;
			for (const e of state.enemies) order.push(e);
			order.sort(byY);
			let playerDrawn = false;
			for (const enemy of order) {
				if (!playerDrawn && enemy.y > state.player.y) {
					this.#drawPlayer(ctx, state, now, animate);
					playerDrawn = true;
				}
				this.#drawEnemy(ctx, enemy, state, now, animate);
			}
			if (!playerDrawn) this.#drawPlayer(ctx, state, now, animate);
			for (const enemy of order) this.#drawEnemyBar(ctx, enemy);
		}

		this.#drawEffects(ctx, dt);

		if (this.#flashMs > 0) {
			ctx.fillStyle = `rgba(229, 72, 77, ${(this.#flashMs / 360) * 0.3})`;
			ctx.fillRect(-20, -20, W + 40, H + 40);
		}
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		if (this.#vignette) ctx.drawImage(this.#vignette, 0, 0, W, H);
	}

	#drawLabLive(ctx: Ctx, state: FoundryState, now: number, animate: boolean) {
		const { s } = this.layout;
		const pad = this.#padSpot();
		const training = state.training;
		const carrying = state.player.carrying > 0;
		// The core glows; brighter and breathing while the AGI trains
		const breathe = animate ? 0.5 + 0.5 * Math.sin(now / (training ? 180 : 600)) : 0.5;
		if (this.#glowCyan) {
			const size = pad.r * (training ? 3.6 + breathe * 0.8 : 2.6);
			ctx.globalAlpha = training ? 0.55 + breathe * 0.35 : 0.3;
			ctx.drawImage(this.#glowCyan, pad.x - size / 2, pad.y - size / 2, size, size);
			ctx.globalAlpha = 1;
		}
		if (carrying && this.#glowYellow) {
			// Bring it home: the pad lights up while the worker carries GPUs
			const pulse = animate ? 0.5 + 0.5 * Math.sin(now / 160) : 1;
			const size = pad.r * (2.6 + pulse * 0.6);
			ctx.globalAlpha = 0.45 + pulse * 0.3;
			ctx.drawImage(this.#glowYellow, pad.x - size / 2, pad.y - size / 2, size, size);
			ctx.globalAlpha = 1;
			ctx.strokeStyle = YELLOW;
			ctx.lineWidth = Math.max(2, s * 0.06);
			ctx.beginPath();
			ctx.arc(pad.x, pad.y, pad.r * (1.05 + pulse * 0.12), 0, TAU);
			ctx.stroke();
		}
		// The AGI chip with the current level
		const chip = pad.r * 0.95;
		ctx.save();
		ctx.translate(pad.x, pad.y);
		ctx.strokeStyle = INK;
		ctx.lineWidth = Math.max(1.2, s * 0.035);
		ctx.beginPath();
		for (let i = -1; i <= 1; i++) {
			const o = i * chip * 0.26;
			ctx.moveTo(-chip * 0.62, o);
			ctx.lineTo(chip * 0.62, o);
			ctx.moveTo(o, -chip * 0.62);
			ctx.lineTo(o, chip * 0.62);
		}
		ctx.stroke();
		rr(ctx, -chip * 0.42, -chip * 0.42, chip * 0.84, chip * 0.84, chip * 0.14);
		inked(ctx, training ? '#8ecae6' : BLUE, Math.max(1.6, s * 0.05));
		ctx.fillStyle = INK;
		ctx.font = `800 ${Math.max(9, Math.round(chip * 0.5))}px ${FONT}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(String(state.agi.level), 0, chip * 0.04);
		ctx.restore();

		// Rack lights
		const rack = this.#rackRect();
		const tick = animate ? Math.floor(now / (training ? 110 : 260)) : 0;
		const led = Math.max(2, s * 0.06);
		for (let row = 0; row < 4; row++) {
			for (let col = 0; col < 2; col++) {
				for (let i = 0; i < 2; i++) {
					const on = hash(row * 4 + col * 2 + i, tick + row) > (training ? 0.3 : 0.5);
					ctx.fillStyle = on ? (i === 0 ? '#6be37a' : BLUE) : '#2a3343';
					ctx.fillRect(
						rack.x + col * (rack.w / 2) + 3 + i * (led + 2),
						rack.y + (rack.h / 4) * row + rack.h / 8 - led / 2,
						led,
						led
					);
				}
			}
		}
		// Cooling fan blades
		const fan = this.#fanSpot();
		const spin = animate ? now / (training ? 70 : 220) : 0.4;
		ctx.save();
		ctx.translate(fan.x, fan.y);
		ctx.rotate(spin);
		ctx.fillStyle = '#9aa3ad';
		for (let i = 0; i < 3; i++) {
			ctx.rotate(TAU / 3);
			ctx.beginPath();
			ctx.ellipse(fan.r * 0.45, 0, fan.r * 0.45, fan.r * 0.2, 0, 0, TAU);
			ctx.fill();
		}
		ctx.fillStyle = INK;
		ctx.beginPath();
		ctx.arc(0, 0, fan.r * 0.18, 0, TAU);
		ctx.fill();
		ctx.restore();
		// Antenna light on the roof corner
		const lab = this.#labRect();
		const blink = !animate || Math.floor(now / 500) % 2 === 0;
		ctx.beginPath();
		ctx.arc(lab.x + lab.w - s * 0.2, lab.y + s * 0.2, Math.max(2, s * 0.06), 0, TAU);
		inked(ctx, blink ? RED : '#6b2326', 1.2);

		if (this.#agiRingMs > 0) {
			const t = 1 - this.#agiRingMs / 900;
			ctx.globalAlpha = 1 - t;
			ctx.strokeStyle = '#8ecae6';
			ctx.lineWidth = Math.max(3, s * 0.12) * (1 - t);
			ctx.beginPath();
			ctx.arc(pad.x, pad.y, s * (0.5 + t * 4), 0, TAU);
			ctx.stroke();
			ctx.globalAlpha = 1;
		}
	}

	#drawBuildGrid(ctx: Ctx, state: FoundryState, kind: BuildKind) {
		const { s, ox, oy } = this.layout;
		ctx.setLineDash([s * 0.12, s * 0.08]);
		ctx.lineWidth = Math.max(1.5, s * 0.04);
		const probe = this.#probe;
		for (let y = 0; y < SIZE; y++) {
			for (let x = 0; x < SIZE; x++) {
				probe.x = x;
				probe.y = y;
				if (!canBuild(state, kind, probe)) continue;
				rr(ctx, ox + x * s + s * 0.1, oy + y * s + s * 0.1, s * 0.8, s * 0.8, s * 0.12);
				ctx.fillStyle = 'rgba(245, 200, 58, 0.16)';
				ctx.fill();
				ctx.strokeStyle = 'rgba(17, 17, 17, 0.38)';
				ctx.stroke();
			}
		}
		ctx.setLineDash([]);
		if (kind !== 'turret') return;
		// Show how far the turrets already standing reach
		for (const b of state.buildings) {
			if (b.kind !== 'turret') continue;
			ctx.beginPath();
			ctx.arc(ox + (b.x + 0.5) * s, oy + (b.y + 0.5) * s, TURRET_RANGE * s, 0, TAU);
			ctx.fillStyle = 'rgba(79, 168, 216, 0.08)';
			ctx.fill();
			ctx.strokeStyle = 'rgba(79, 168, 216, 0.6)';
			ctx.stroke();
		}
	}

	#drawTarget(ctx: Ctx, tx: number, ty: number, now: number, animate: boolean) {
		const { s, ox, oy } = this.layout;
		const x = ox + tx * s;
		const y = oy + ty * s;
		const pulse = animate ? (now % 700) / 700 : 0.4;
		ctx.strokeStyle = INK;
		ctx.lineWidth = Math.max(2.5, s * 0.08);
		ctx.beginPath();
		ctx.ellipse(x, y, s * 0.28, s * 0.14, 0, 0, TAU);
		ctx.stroke();
		ctx.strokeStyle = YELLOW;
		ctx.lineWidth = Math.max(1.4, s * 0.045);
		ctx.stroke();
		ctx.globalAlpha = 1 - pulse;
		ctx.beginPath();
		ctx.ellipse(x, y, s * (0.28 + pulse * 0.2), s * (0.14 + pulse * 0.1), 0, 0, TAU);
		ctx.stroke();
		ctx.globalAlpha = 1;
	}

	#drawBuilding(
		ctx: Ctx,
		b: Building,
		state: FoundryState,
		now: number,
		dt: number,
		animate: boolean
	) {
		const { s, ox, oy } = this.layout;
		const k = s / 40;
		const cx = ox + (b.x + 0.5) * s;
		const cy = oy + (b.y + 0.5) * s;
		const max = maxHpOf(b.kind);
		const damage = Math.max(0, 1 - b.hp / max);
		ctx.save();
		ctx.translate(cx, cy);
		if (b.kind === 'datacenter' && this.#glowCyan) {
			const size = s * 1.5;
			ctx.globalAlpha = 0.35;
			ctx.drawImage(this.#glowCyan, -size / 2, -size / 2 + s * 0.1, size, size);
			ctx.globalAlpha = 1;
		}
		ctx.scale(k, k);
		if (b.kind === 'wall') {
			drawSandbags(ctx, b.id, damage);
		} else if (b.kind === 'turret') {
			const aim = this.#aim(b.id);
			aim.flashMs = Math.max(0, aim.flashMs - dt);
			let goal: number | null = null;
			let best = TURRET_RANGE + 0.6;
			for (const enemy of state.enemies) {
				const d = Math.hypot(enemy.x - (b.x + 0.5), enemy.y - (b.y + 0.5));
				if (d < best) {
					best = d;
					goal = Math.atan2(enemy.y - (b.y + 0.5), enemy.x - (b.x + 0.5));
				}
			}
			if (goal === null && animate) goal = -Math.PI / 2 + Math.sin(now / 1400 + b.id) * 0.9;
			if (goal !== null) {
				let diff = goal - aim.angle;
				while (diff > Math.PI) diff -= TAU;
				while (diff < -Math.PI) diff += TAU;
				aim.angle += diff * Math.min(1, dt / 70);
			}
			drawTurretSprite(ctx, aim.angle, aim.flashMs / 90);
		} else {
			drawDatacenterSprite(ctx, b.id, now, animate);
			if (animate) {
				// Little bits of compute float up out of the vents
				for (let i = 0; i < 3; i++) {
					const phase = (now / 1300 + i / 3 + b.id * 0.37) % 1;
					ctx.globalAlpha = 1 - phase;
					ctx.fillStyle = i === 1 ? '#8ecae6' : '#6be37a';
					ctx.fillRect(-8 + i * 7, -18 - phase * 16, 3, 3);
				}
				ctx.globalAlpha = 1;
			}
		}
		drawCracks(ctx, b.id, damage);
		if (damage > 0) {
			// A small health bar while it is being chewed on
			rr(ctx, -13, -24, 26, 5, 2.5);
			inked(ctx, '#3b0d0d', 1.6);
			const frac = 1 - damage;
			if (frac > 0) {
				rr(ctx, -12.2, -23.2, 24.4 * frac, 3.4, 1.7);
				ctx.fillStyle = frac > 0.5 ? '#9bd36a' : frac > 0.25 ? YELLOW : RED;
				ctx.fill();
			}
		}
		ctx.restore();
	}

	#drawPlayer(ctx: Ctx, state: FoundryState, now: number, animate: boolean) {
		const { s, ox, oy } = this.layout;
		const k = s / 40;
		const p = state.player;
		const px = ox + p.x * s;
		const py = oy + p.y * s + s * 0.28;
		const moving = now - this.#player.movedAt < 90;
		const hurt = p.hurtMs > 0 && Math.floor(p.hurtMs / 80) % 2 === 0;
		ctx.save();
		ctx.translate(px, py);
		ctx.scale(k, k);
		drawWorker(ctx, {
			facing: this.#player.facing,
			walk: this.#player.walk,
			moving,
			carrying: p.carrying,
			hurt,
			bob: moving && animate ? Math.abs(Math.sin(this.#player.walk)) * 1.6 : 0
		});
		if (p.carrying > 0) {
			// How much is in hand: a pill beside the stack, red once the arms are full
			const full = p.carrying >= CARRY_CAP;
			const text = `${p.carrying}/${CARRY_CAP}`;
			ctx.font = `800 10px ${FONT}`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			const w = ctx.measureText(text).width + 8;
			rr(ctx, 9, -44, w, 13, 6.5);
			inked(ctx, full ? RED : GPU_GREEN, 1.8);
			ctx.fillStyle = full ? PAPER : INK;
			ctx.fillText(text, 9 + w / 2, -37.2);
		}
		ctx.restore();

		// The swing: a quick white arc toward what was hit
		const age = now - this.#swing.at;
		if (age < 200) {
			const t = age / 200;
			const angle = Math.atan2(this.#swing.y - p.y, this.#swing.x - p.x);
			const cy = oy + p.y * s - s * 0.2;
			ctx.save();
			ctx.translate(px, cy);
			ctx.rotate(angle);
			ctx.globalAlpha = 1 - t;
			ctx.lineCap = 'round';
			ctx.strokeStyle = INK;
			ctx.lineWidth = Math.max(4, s * 0.14);
			ctx.beginPath();
			ctx.arc(0, 0, s * 0.62, -1.1 + t * 0.6, 1.1 * (t * 2 - 1) + 0.4);
			ctx.stroke();
			ctx.strokeStyle = this.#swing.hit ? PAPER : '#d8dde3';
			ctx.lineWidth = Math.max(2, s * 0.07);
			ctx.stroke();
			ctx.restore();
		}
	}

	#drawEnemy(ctx: Ctx, enemy: Enemy, state: FoundryState, now: number, animate: boolean) {
		const { s, ox, oy } = this.layout;
		const spec = ENEMY_KINDS[enemy.kind];
		const size = spec.radius / ENEMY_KINDS.saboteur.radius;
		const k = (s / 40) * size;
		let ex = ox + enemy.x * s;
		let ey = oy + enemy.y * s + spec.radius * s * 0.7;
		const facing = LAB_CX >= enemy.x ? 1 : -1;
		const walk = now / (120 / spec.speed) + enemy.id;
		if (enemy.kind === 'regulator') {
			// A menacing red ring around the boss
			const pulse = animate ? 0.5 + 0.5 * Math.sin(now / 250) : 0.6;
			ctx.strokeStyle = `rgba(229, 72, 77, ${0.35 + pulse * 0.4})`;
			ctx.lineWidth = Math.max(2, s * 0.06);
			ctx.beginPath();
			ctx.ellipse(ex, ey, s * (0.6 + pulse * 0.08), s * (0.25 + pulse * 0.03), 0, 0, TAU);
			ctx.stroke();
		}
		let impact = false;
		if (enemy.attacking !== null) {
			// Chewing on a building: lunge at it, sparks on every blow
			const blocker = state.buildings.find((b) => b.id === enemy.attacking);
			if (blocker) {
				const dx = blocker.x + 0.5 - enemy.x;
				const dy = blocker.y + 0.5 - enemy.y;
				const d = Math.hypot(dx, dy) || 1;
				const blow = Math.max(0, Math.sin(now / 95 + enemy.id));
				ex += (dx / d) * blow * s * 0.1;
				ey += (dy / d) * blow * s * 0.1;
				impact = blow > 0.92;
				if (impact) {
					const ix = ox + (enemy.x + (dx / d) * 0.45) * s;
					const iy = oy + (enemy.y + (dy / d) * 0.45) * s - s * 0.1;
					drawStar(ctx, ix, iy, s * 0.16, '#fff3b0');
				}
			}
		}
		const hit = now - (this.#hitAt.get(enemy.id) ?? -1e9);
		ctx.save();
		ctx.translate(ex, ey);
		ctx.scale(k, k);
		if (hit < 110) ctx.scale(1.12, 0.9);
		const bob = animate && enemy.attacking === null ? Math.abs(Math.sin(walk)) * 1.2 : 0;
		ctx.translate(0, -bob);
		drawIntruder(ctx, enemy.kind, facing, enemy.attacking === null ? walk : 0, now, animate);
		if (hit < 110) {
			ctx.globalAlpha = 1 - hit / 110;
			drawStar(ctx, 0, -16, 9, PAPER);
			ctx.globalAlpha = 1;
		}
		ctx.restore();
	}

	#drawEnemyBar(ctx: Ctx, enemy: Enemy) {
		const { s, ox, oy } = this.layout;
		const spec = ENEMY_KINDS[enemy.kind];
		const size = spec.radius / ENEMY_KINDS.saboteur.radius;
		const boss = enemy.kind === 'regulator';
		const w = Math.max(s * 0.55, s * spec.radius * (boss ? 2.6 : 1.8));
		const h = Math.max(4, s * (boss ? 0.14 : 0.1));
		const x = ox + enemy.x * s - w / 2;
		const y = oy + enemy.y * s + spec.radius * s * 0.7 - HEAD_TOP[enemy.kind] * (s / 40) * size - h;
		const frac = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
		rr(ctx, x, y, w, h, h / 2);
		inked(ctx, '#3b0d0d', Math.max(1.3, s * 0.035));
		if (frac > 0) {
			rr(ctx, x + 1, y + 1, Math.max(0, (w - 2) * frac), h - 2, (h - 2) / 2);
			ctx.fillStyle = boss ? RED : frac > 0.6 ? '#9bd36a' : frac > 0.3 ? YELLOW : RED;
			ctx.fill();
		}
		if (boss) {
			drawStar(ctx, x - h * 0.2, y + h / 2, h * 1.2, YELLOW);
		}
	}

	#drawEffects(ctx: Ctx, dt: number) {
		const { s, ox, oy } = this.layout;
		const sec = dt / 1000;
		for (const t of this.#tracers) {
			if (!t.on) continue;
			t.life -= dt;
			if (t.life <= 0) {
				t.on = false;
				continue;
			}
			const a = t.life / 140;
			ctx.lineCap = 'round';
			ctx.globalAlpha = a;
			ctx.strokeStyle = INK;
			ctx.lineWidth = Math.max(3, s * 0.09);
			ctx.beginPath();
			ctx.moveTo(ox + t.fx * s, oy + t.fy * s);
			ctx.lineTo(ox + t.tx * s, oy + (t.ty - 0.3) * s);
			ctx.stroke();
			ctx.strokeStyle = '#ffe27a';
			ctx.lineWidth = Math.max(1.4, s * 0.045);
			ctx.stroke();
			ctx.globalAlpha = 1;
			ctx.lineCap = 'butt';
		}
		for (const p of this.#poofs) {
			if (!p.on) continue;
			p.age += dt;
			if (p.age >= p.dur) {
				p.on = false;
				continue;
			}
			const t = p.age / p.dur;
			const r = p.r * s * (0.3 + 0.7 * Math.sqrt(t));
			ctx.globalAlpha = 1 - t;
			for (let i = 0; i < 5; i++) {
				const a = (i / 5) * TAU + p.r;
				ctx.beginPath();
				ctx.arc(
					ox + p.x * s + Math.cos(a) * r * 0.6,
					oy + p.y * s + Math.sin(a) * r * 0.45,
					r * 0.42 * (1 - t * 0.5),
					0,
					TAU
				);
				ctx.fillStyle = p.color;
				ctx.fill();
				ctx.lineWidth = Math.max(1.2, s * 0.035);
				ctx.strokeStyle = INK;
				ctx.stroke();
			}
			ctx.globalAlpha = 1;
		}
		for (const p of this.#sparks) {
			if (!p.on) continue;
			p.life -= dt;
			if (p.life <= 0) {
				p.on = false;
				continue;
			}
			p.x += p.vx * sec;
			p.y += p.vy * sec;
			p.vy += 7 * sec;
			p.vx *= 1 - 1.5 * sec;
			const size = p.size * s;
			ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.6);
			ctx.fillStyle = INK;
			ctx.fillRect(ox + p.x * s - size / 2 - 1, oy + p.y * s - size / 2 - 1, size + 2, size + 2);
			ctx.fillStyle = p.color;
			ctx.fillRect(ox + p.x * s - size / 2, oy + p.y * s - size / 2, size, size);
		}
		ctx.globalAlpha = 1;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.lineJoin = 'round';
		for (const f of this.#floats) {
			if (!f.on) continue;
			f.age += dt;
			if (f.age >= f.dur) {
				f.on = false;
				continue;
			}
			const t = f.age / f.dur;
			const pop =
				t < 0.15 ? 0.6 + (t / 0.15) * 0.55 : t < 0.25 ? 1.15 - ((t - 0.15) / 0.1) * 0.15 : 1;
			const size = Math.max(13, s * (f.big ? 0.5 : 0.36)) * pop;
			ctx.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
			ctx.font = `800 ${Math.round(size)}px ${FONT}`;
			const x = ox + f.x * s;
			const y = oy + (f.y - t * 0.7) * s;
			ctx.lineWidth = Math.max(3, size * 0.22);
			ctx.strokeStyle = INK;
			ctx.strokeText(f.text, x, y);
			ctx.fillStyle = f.color;
			ctx.fillText(f.text, x, y);
		}
		ctx.globalAlpha = 1;
	}
}

function byY(a: { y: number }, b: { y: number }): number {
	return a.y - b.y;
}

function drawStar(ctx: Ctx, x: number, y: number, r: number, fill: string) {
	ctx.beginPath();
	for (let i = 0; i < 8; i++) {
		const a = (i / 8) * TAU - Math.PI / 2;
		const d = i % 2 === 0 ? r : r * 0.45;
		const px = x + Math.cos(a) * d;
		const py = y + Math.sin(a) * d;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();
	ctx.fillStyle = fill;
	ctx.fill();
	ctx.lineWidth = Math.max(1, r * 0.18);
	ctx.strokeStyle = INK;
	ctx.stroke();
}

function makeGlow(rgb: string): HTMLCanvasElement {
	const canvas = document.createElement('canvas');
	canvas.width = 96;
	canvas.height = 96;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
		g.addColorStop(0, `rgba(${rgb}, 0.9)`);
		g.addColorStop(0.45, `rgba(${rgb}, 0.35)`);
		g.addColorStop(1, `rgba(${rgb}, 0)`);
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 96, 96);
	}
	return canvas;
}

/** The palette's picture of a building: the same sprite the yard shows, as an image URL */
export function buildIcon(kind: BuildKind, px: number): string {
	const scale = 2;
	const canvas = document.createElement('canvas');
	canvas.width = px * scale;
	canvas.height = px * scale;
	const ctx = canvas.getContext('2d');
	if (!ctx) return '';
	ctx.scale(scale, scale);
	ctx.translate(px / 2, px / 2 + px * 0.04);
	const k = px / 42;
	ctx.scale(k, k);
	if (kind === 'wall') drawSandbags(ctx, 3, 0);
	else if (kind === 'turret') drawTurretSprite(ctx, -0.6, 0);
	else drawDatacenterSprite(ctx, 5, 0, false);
	return canvas.toDataURL();
}
