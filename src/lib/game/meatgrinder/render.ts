/*
 * Canvas drawing for Meat Grinder: a muddy, top-down Eastern Front battlefield in the app's
 * sticker style. Three lanes of trodden mud run between sandbagged trenches with duckboards,
 * firing steps and belts of barbed wire; enemies march out of the smoke at the top, the player's
 * command post (with the base's HP on its bunker) holds the bottom edge behind hedgehogs and
 * wire, and every lane has its gate banner on two posts. Squads are drawn as capped formations
 * of small outlined soldiers (or tanks) with a count badge, muzzle flashes and falling ash.
 *
 * Static scenery (ground, trenches, fort, fog, vignette) is pre-rendered to offscreen canvases
 * whenever the size changes; a frame only draws what moves. Particles live in a fixed pool, so a
 * long grind does not allocate per frame.
 */
import { BASE_Y, CONTACT_DIST, LANES, isPositiveGate, type Gate, type Unit } from './engine';

/** Horizontal padding of the field in CSS pixels; the send buttons line up with the lanes using it */
export const FIELD_PAD = 8;
/** Width of the trench between two lanes in CSS pixels */
export const DIVIDER = 12;

const INK = '#111111';
const PAPER = '#fffdf4';
const SAND = '#e8e1bc';
const KHAKI = '#7c8c5c';
const BLUE = '#4fa8d8';
const RED = '#e5484d';
const YELLOW = '#f5c83a';
const SKIN = '#f6c9a0';
const MUD = '#8b7a52';
const MUD_DARK = '#6a5a3a';
const MUD_LIGHT = '#a38f63';
const MUD_WET = '#7a6945';
const MUD_SHADOW = '#5b4b2f';
const PATH = '#9a865b';
const TRENCH = '#3a2e1f';
const PLANK = '#6b4e2e';
const BAG = '#d9cc98';
const BAG_SHADE = '#bfae78';
const WOOD = '#8a6239';
const PUDDLE = '#8d9b8c';
const PUDDLE_HI = '#c3cdbd';
const STEEL = '#6d655b';
const OLIVE = '#56633a';
const COAT = '#b1483c';
const COAT_DARK = '#8e332b';
const BRASS = '#c9a24a';
const CONCRETE = '#b9b5a0';
const CONCRETE_DARK = '#8f8b77';
const SNOW = '#f2efe4';
const EMBER = '#ff9a5a';
/** Marks a smoke particle that draws as dark soot instead of light dust */
const SOOT = 'soot';
const FONT = "'Baloo 2', 'Baloo Bhaijaan 2', ui-rounded, system-ui, sans-serif";

const MAX_PARTICLES = 260;
const MAX_BOOMS = 32;
const MAX_DECALS = 90;
const WAVE_BANNER_MS = 1600;
const STRIKE_MS = 1100;
const SHAKE_MS = 320;
/** Drifting ash flakes; a fixed count keeps the weather allocation-free */
const FLAKES = 42;

export function gateText(gate: Gate): string {
	return gate.kind === 'add'
		? `+${gate.amount}`
		: gate.kind === 'subtract'
			? `−${gate.amount}`
			: gate.kind === 'multiply'
				? `×${gate.amount}`
				: `÷${gate.amount}`;
}

/** Short count labels, so a horde of thousands still fits a badge */
export function compactCount(n: number): string {
	if (n < 1000) return String(n);
	return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0)}k`;
}

export interface FrameInput {
	status: 'ready' | 'playing' | 'paused' | 'over';
	units: readonly Unit[];
	gates: readonly Gate[];
	baseHp: number;
	maxHp: number;
	wave: number;
	waveLabel: (wave: number) => string;
}

interface Geo {
	w: number;
	h: number;
	laneW: number;
	/** The front edge of the fortification: where the engine's BASE_Y lands */
	baseLineY: number;
	gateY: number;
	signW: number;
	signH: number;
	signY: number;
	fogH: number;
	bunkerX: number;
	bunkerY: number;
	bunkerW: number;
	bunkerH: number;
}

interface Particle {
	alive: boolean;
	kind: 0 | 1 | 2; // 0 spark, 1 smoke, 2 dirt
	x: number;
	y: number;
	vx: number;
	vy: number;
	life: number;
	max: number;
	size: number;
	color: string;
}

interface Boom {
	alive: boolean;
	x: number;
	y: number;
	age: number;
	dur: number;
	size: number;
	delay: number;
	seed: number;
	smoked: boolean;
}

interface Decal {
	x: number;
	y: number;
	age: number;
	soviet: boolean;
	rot: number;
}

interface CrowdShape {
	vis: number;
	cols: number;
	rows: number;
	sx: number;
	sy: number;
	top: number;
	bottom: number;
	halfW: number;
	tank: boolean;
}

/** Small deterministic generator, so the scenery keeps its craters across resizes */
function seeded(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function roundRect(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	r: number
) {
	const rr = Math.min(r, w / 2, h / 2);
	ctx.beginPath();
	ctx.moveTo(x + rr, y);
	ctx.arcTo(x + w, y, x + w, y + h, rr);
	ctx.arcTo(x + w, y + h, x, y + h, rr);
	ctx.arcTo(x, y + h, x, y, rr);
	ctx.arcTo(x, y, x + w, y, rr);
	ctx.closePath();
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
	ctx.beginPath();
	for (let i = 0; i < 10; i++) {
		const a = -Math.PI / 2 + (i * Math.PI) / 5;
		const rad = i % 2 === 0 ? r : r * 0.45;
		ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
	}
	ctx.closePath();
	ctx.fillStyle = fill;
	ctx.fill();
}

/** The effect glyph on a gate medallion: +, −, × or ÷ */
function drawGateGlyph(ctx: CanvasRenderingContext2D, kind: Gate['kind'], x: number, y: number) {
	ctx.strokeStyle = INK;
	ctx.fillStyle = INK;
	ctx.lineWidth = 2.2;
	ctx.lineCap = 'round';
	ctx.beginPath();
	if (kind === 'add' || kind === 'subtract') {
		ctx.moveTo(x - 4.5, y);
		ctx.lineTo(x + 4.5, y);
		if (kind === 'add') {
			ctx.moveTo(x, y - 4.5);
			ctx.lineTo(x, y + 4.5);
		}
		ctx.stroke();
	} else if (kind === 'multiply') {
		ctx.moveTo(x - 4, y - 4);
		ctx.lineTo(x + 4, y + 4);
		ctx.moveTo(x + 4, y - 4);
		ctx.lineTo(x - 4, y + 4);
		ctx.stroke();
	} else {
		ctx.moveTo(x - 4.5, y);
		ctx.lineTo(x + 4.5, y);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(x, y - 2.8, 1.1, 0, Math.PI * 2);
		ctx.arc(x, y + 2.8, 1.1, 0, Math.PI * 2);
		ctx.fill();
	}
}

function makeCanvas(w: number, h: number, dpr: number) {
	const canvas = document.createElement('canvas');
	canvas.width = Math.max(1, Math.ceil(w * dpr));
	canvas.height = Math.max(1, Math.ceil(h * dpr));
	const ctx = canvas.getContext('2d')!;
	ctx.scale(dpr, dpr);
	return { canvas, ctx };
}

// ---------------------------------------------------------------------------------------------
// Sprites: one small canvas per look and walking frame, drawn once per device pixel ratio
// ---------------------------------------------------------------------------------------------

const SOLDIER_W = 14;
const SOLDIER_H = 18;
const TANK_W = 24;
const TANK_H = 28;

type Look = 'rifle' | 'mg' | 'armor' | 'conscript' | 'infantry' | 'elite' | 'tank';

/** Leg lengths of the four-step march cycle, so the squads walk instead of sliding */
const STRIDE: readonly (readonly [number, number])[] = [
	[4.8, 3.1],
	[4, 3.9],
	[3.1, 4.8],
	[3.9, 4]
];

function drawLegs(ctx: CanvasRenderingContext2D, frame: number) {
	const [a, b] = STRIDE[frame % 4];
	ctx.fillStyle = INK;
	ctx.fillRect(4.2, 12.4, 2.5, a);
	ctx.fillRect(7.3, 12.4, 2.5, b);
	// boots: a wider sole at the end of each leg
	ctx.fillRect(3.8, 12.4 + a - 1.2, 3.2, 1.7);
	ctx.fillRect(6.9, 12.4 + b - 1.2, 3.2, 1.7);
}

/** An enemy soldier, facing the player: greatcoat, belt, rifle with bayonet, helmet or fur hat */
function drawSoviet(ctx: CanvasRenderingContext2D, look: Look, frame: number) {
	const elite = look === 'elite';
	const conscript = look === 'conscript';
	const body = elite ? COAT_DARK : conscript ? '#c95a45' : COAT;
	drawLegs(ctx, frame);
	// greatcoat, with a shadowed hem
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.3;
	roundRect(ctx, 2.7, 7.2, 8.6, 6.9, 2);
	ctx.fillStyle = body;
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = 'rgba(17,17,17,0.2)';
	ctx.fillRect(3.3, 12.2, 7.4, 1.5);
	// belt and buckle
	ctx.fillStyle = '#4a3524';
	ctx.fillRect(2.9, 10.3, 8.2, 1.2);
	ctx.fillStyle = BRASS;
	ctx.fillRect(6.3, 10.2, 1.4, 1.4);
	// cartridge pouch
	roundRect(ctx, 8.7, 10.1, 2.3, 2.2, 0.6);
	ctx.fillStyle = '#6b4e2e';
	ctx.fill();
	ctx.lineWidth = 0.8;
	ctx.stroke();
	// rifle across the chest, bayonet fixed toward the player
	ctx.strokeStyle = '#3b2a1a';
	ctx.lineWidth = 1.6;
	ctx.beginPath();
	ctx.moveTo(1.6, 8.4);
	ctx.lineTo(11.9, 14);
	ctx.stroke();
	ctx.strokeStyle = STEEL;
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(11.9, 14);
	ctx.lineTo(13.4, 15.4);
	ctx.stroke();
	// head and face
	ctx.beginPath();
	ctx.arc(7, 5.5, 3.1, 0, Math.PI * 2);
	ctx.fillStyle = SKIN;
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.1;
	ctx.stroke();
	ctx.fillStyle = INK;
	ctx.fillRect(5.5, 6, 0.9, 0.9);
	ctx.fillRect(7.6, 6, 0.9, 0.9);
	// a grim mouth
	ctx.fillRect(6.4, 7.3, 1.4, 0.5);
	if (conscript) {
		// fur hat with ear flaps
		ctx.fillStyle = '#7a5a3a';
		roundRect(ctx, 3, 1.2, 8, 3.8, 1.6);
		ctx.fill();
		ctx.stroke();
		ctx.fillRect(3.2, 4, 1.6, 3.6);
		ctx.fillRect(9.2, 4, 1.6, 3.6);
		ctx.fillStyle = '#96704a';
		ctx.fillRect(3.6, 1.8, 6.8, 1);
		ctx.fillStyle = RED;
		ctx.fillRect(6.4, 2.3, 1.2, 1.2);
	} else if (elite) {
		// peaked cap with a dark visor and a gold star
		ctx.beginPath();
		ctx.arc(7, 4.4, 3.5, Math.PI, 0);
		ctx.lineTo(10.5, 4.6);
		ctx.lineTo(3.5, 4.6);
		ctx.closePath();
		ctx.fillStyle = '#3a3a3a';
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = '#262626';
		roundRect(ctx, 3.2, 4.5, 7.6, 1.4, 0.7);
		ctx.fill();
		ctx.stroke();
		star(ctx, 7, 2.7, 1.3, YELLOW);
	} else {
		// steel helmet with a red star and a highlight
		ctx.beginPath();
		ctx.arc(7, 5.1, 3.9, Math.PI, 0);
		ctx.lineTo(10.9, 5.5);
		ctx.lineTo(3.1, 5.5);
		ctx.closePath();
		ctx.fillStyle = OLIVE;
		ctx.fill();
		ctx.stroke();
		ctx.strokeStyle = 'rgba(255,255,255,0.28)';
		ctx.lineWidth = 0.8;
		ctx.beginPath();
		ctx.arc(7, 5.1, 2.8, Math.PI * 1.15, Math.PI * 1.55);
		ctx.stroke();
		star(ctx, 7, 3.2, 1.4, RED);
	}
}

/** A friendly soldier seen from behind, walking up the lane: netted helmet, pack, bedroll, rifle */
function drawFriendly(ctx: CanvasRenderingContext2D, look: Look, frame: number) {
	drawLegs(ctx, frame);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.3;
	// greatcoat back
	roundRect(ctx, 2.7, 7, 8.6, 7.1, 2);
	ctx.fillStyle = look === 'mg' ? '#3584b5' : BLUE;
	ctx.fill();
	ctx.stroke();
	// belt
	ctx.fillStyle = 'rgba(17,17,17,0.35)';
	ctx.fillRect(2.9, 10.6, 8.2, 1.1);
	// backpack with a strapped bedroll
	ctx.lineWidth = 1;
	roundRect(ctx, 4.5, 8.5, 5, 4.2, 1.2);
	ctx.fillStyle = KHAKI;
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = '#a99a6c';
	roundRect(ctx, 4.2, 7.9, 5.6, 1.6, 0.8);
	ctx.fill();
	ctx.stroke();
	// weapon: rifle over the shoulder, or a machine gun with a bipod
	if (look === 'mg') {
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(10.4, 12.6);
		ctx.lineTo(11.4, 1.4);
		ctx.stroke();
		ctx.lineWidth = 1.1;
		ctx.beginPath();
		ctx.moveTo(11.2, 2.2);
		ctx.lineTo(13, 0.8);
		ctx.moveTo(11.2, 2.2);
		ctx.lineTo(9.6, 0.8);
		ctx.stroke();
	} else {
		ctx.strokeStyle = '#3b2a1a';
		ctx.lineWidth = 1.4;
		ctx.beginPath();
		ctx.moveTo(10.6, 12.2);
		ctx.lineTo(12.1, 1.8);
		ctx.stroke();
	}
	// round helmet with a net, no face: it is the back of the head
	ctx.beginPath();
	ctx.arc(7, 4.8, 3.7, 0, Math.PI * 2);
	ctx.fillStyle = '#2f6f99';
	ctx.fill();
	ctx.lineWidth = 1.2;
	ctx.stroke();
	ctx.strokeStyle = 'rgba(17,17,17,0.4)';
	ctx.lineWidth = 0.7;
	ctx.beginPath();
	ctx.moveTo(3.6, 4.2);
	ctx.quadraticCurveTo(7, 6.8, 10.4, 4.2);
	ctx.moveTo(4.8, 2.4);
	ctx.quadraticCurveTo(7, 4.4, 9.2, 2.4);
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(6.1, 3.8, 1.5, Math.PI * 1.1, Math.PI * 1.7);
	ctx.strokeStyle = 'rgba(255,255,255,0.7)';
	ctx.lineWidth = 1;
	ctx.stroke();
}

/** A tank seen from above; `down` points the barrel at the player's base */
function drawTank(ctx: CanvasRenderingContext2D, down: boolean, frame: number) {
	const hull = down ? '#9b3a32' : '#3f8fc0';
	const turret = down ? '#b8473c' : '#5aa6d4';
	ctx.save();
	if (!down) {
		ctx.translate(TANK_W, TANK_H);
		ctx.rotate(Math.PI);
	}
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.4;
	for (const x of [1.2, 17.6]) {
		roundRect(ctx, x, 1.6, 5.2, 23, 2.2);
		ctx.fillStyle = '#3a3530';
		ctx.fill();
		ctx.stroke();
		// road wheels, turning with the march
		ctx.fillStyle = '#6d655b';
		for (let y = 4; y < 23; y += 4.2) {
			ctx.beginPath();
			ctx.arc(x + 2.6, y + ((frame * 1.05) % 4.2), 1.3, 0, Math.PI * 2);
			ctx.fill();
		}
		// tread plates
		ctx.strokeStyle = '#8a8177';
		ctx.lineWidth = 1;
		for (let y = 3 + frame; y < 23; y += 4) {
			ctx.beginPath();
			ctx.moveTo(x + 0.8, y);
			ctx.lineTo(x + 4.4, y);
			ctx.stroke();
		}
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1.4;
	}
	// hull with rivets
	roundRect(ctx, 5, 3.6, 14, 19, 3);
	ctx.fillStyle = hull;
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = 'rgba(17,17,17,0.4)';
	for (const y of [6, 10, 14]) {
		ctx.beginPath();
		ctx.arc(6.4, y, 0.6, 0, Math.PI * 2);
		ctx.arc(17.6, y, 0.6, 0, Math.PI * 2);
		ctx.fill();
	}
	// stowage box on the rear deck
	roundRect(ctx, 7.4, 18.4, 9.2, 3, 1);
	ctx.fillStyle = '#6b4e2e';
	ctx.fill();
	ctx.stroke();
	// barrel toward the travel direction (down in local space)
	roundRect(ctx, 10.5, 13.5, 3, 13.5, 1);
	ctx.fillStyle = '#3a3530';
	ctx.fill();
	ctx.stroke();
	roundRect(ctx, 9.4, 15, 5.2, 2.4, 1);
	ctx.fillStyle = '#4a453e';
	ctx.fill();
	ctx.stroke();
	// turret with a hatch, antenna and the national star
	ctx.beginPath();
	ctx.arc(12, 11.6, 5.2, 0, Math.PI * 2);
	ctx.fillStyle = turret;
	ctx.fill();
	ctx.stroke();
	roundRect(ctx, 10, 9.4, 4, 3, 1.2);
	ctx.fillStyle = 'rgba(255,255,255,0.28)';
	ctx.fill();
	ctx.stroke();
	star(ctx, 12, 13.9, 2.3, down ? YELLOW : PAPER);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 0.8;
	ctx.beginPath();
	ctx.moveTo(16.4, 9.6);
	ctx.lineTo(17.4, 5.4);
	ctx.stroke();
	ctx.restore();
}

function buildSprites(dpr: number): Map<string, HTMLCanvasElement> {
	const map = new Map<string, HTMLCanvasElement>();
	const looks: Look[] = ['rifle', 'mg', 'armor', 'conscript', 'infantry', 'elite', 'tank'];
	for (const look of looks) {
		for (const frame of [0, 1, 2, 3]) {
			const tank = look === 'tank' || look === 'armor';
			const { canvas, ctx } = makeCanvas(tank ? TANK_W : SOLDIER_W, tank ? TANK_H : SOLDIER_H, dpr);
			ctx.lineJoin = 'round';
			ctx.lineCap = 'round';
			if (tank) drawTank(ctx, look === 'tank', frame);
			else if (look === 'rifle' || look === 'mg') drawFriendly(ctx, look, frame);
			else drawSoviet(ctx, look, frame);
			map.set(look + frame, canvas);
		}
	}
	return map;
}

function buildPuff(dpr: number, rgb = '226, 218, 194'): HTMLCanvasElement {
	const { canvas, ctx } = makeCanvas(64, 64, dpr);
	const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
	g.addColorStop(0, `rgba(${rgb}, 1)`);
	g.addColorStop(0.55, `rgba(${rgb}, 0.7)`);
	g.addColorStop(1, `rgba(${rgb}, 0)`);
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, 64, 64);
	return canvas;
}

// ---------------------------------------------------------------------------------------------
// Static scenery
// ---------------------------------------------------------------------------------------------

function laneLeft(geo: Geo, lane: number) {
	return FIELD_PAD + lane * geo.laneW;
}

function laneCenter(geo: Geo, lane: number) {
	return FIELD_PAD + (lane + 0.5) * geo.laneW;
}

function sandbag(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
	roundRect(ctx, x - w / 2, y - h / 2, w, h, Math.min(w, h) * 0.45);
	ctx.fillStyle = BAG;
	ctx.fill();
	ctx.stroke();
}

function drawTrench(ctx: CanvasRenderingContext2D, x: number, top: number, bottom: number) {
	const half = DIVIDER / 2;
	// earth thrown up along both rims
	ctx.fillStyle = 'rgba(30, 20, 8, 0.22)';
	ctx.fillRect(x - half - 4, top, DIVIDER + 10, bottom - top);
	ctx.fillStyle = MUD_SHADOW;
	ctx.fillRect(x - half - 4, top, DIVIDER + 8, bottom - top);
	ctx.fillStyle = TRENCH;
	ctx.fillRect(x - half, top, DIVIDER, bottom - top);
	// muddy water in the sump
	ctx.fillStyle = 'rgba(92, 104, 94, 0.5)';
	for (let y = top + 16; y < bottom; y += 34) ctx.fillRect(x - half + 1, y, DIVIDER - 2, 7);
	// duckboards down the middle
	ctx.fillStyle = PLANK;
	for (let y = top + 3; y < bottom; y += 8) ctx.fillRect(x - half + 2.5, y, DIVIDER - 5, 3);
	ctx.fillStyle = 'rgba(17,17,17,0.32)';
	for (let y = top + 5; y < bottom; y += 8) ctx.fillRect(x - half + 2.5, y, DIVIDER - 5, 1);
	// revetment posts
	ctx.fillStyle = WOOD;
	for (let y = top + 8; y < bottom; y += 44) {
		ctx.fillRect(x - half + 1, y, 1.7, 13);
		ctx.fillRect(x + half - 2.7, y + 15, 1.7, 13);
	}
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(x - half, top);
	ctx.lineTo(x - half, bottom);
	ctx.moveTo(x + half, top);
	ctx.lineTo(x + half, bottom);
	ctx.stroke();
	// sandbags in short stacks along the rims, with gaps between the stacks
	ctx.lineWidth = 1.3;
	let i = 0;
	for (let y = top + 10; y < bottom - 10; y += 46, i++) {
		const side = i % 2 === 0 ? -1 : 1;
		const n = 2 + (i % 2);
		for (let k = 0; k < n; k++) sandbag(ctx, x + side * (half + 1), y + k * 10, 10, 10);
		sandbag(ctx, x - side * (half + 1), y + 26, 10, 10);
		if (i % 3 === 1) {
			// a helmet left on the parapet
			ctx.beginPath();
			ctx.arc(x - side * (half + 1), y + n * 10 + 1, 3.2, Math.PI, 0);
			ctx.fillStyle = OLIVE;
			ctx.fill();
			ctx.lineWidth = 1;
			ctx.stroke();
			ctx.lineWidth = 1.3;
		}
	}
	// a ladder down into the trench
	const ly = Math.round(top + (bottom - top) * 0.58);
	ctx.strokeStyle = WOOD;
	ctx.lineWidth = 1.6;
	ctx.beginPath();
	ctx.moveTo(x - half + 2, ly);
	ctx.lineTo(x - half + 2, ly + 20);
	ctx.moveTo(x + half - 2, ly);
	ctx.lineTo(x + half - 2, ly + 20);
	for (let k = 0; k < 5; k++) {
		ctx.moveTo(x - half + 2, ly + 3 + k * 4);
		ctx.lineTo(x + half - 2, ly + 3 + k * 4);
	}
	ctx.stroke();
}

function drawCrater(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, wet: boolean) {
	ctx.beginPath();
	ctx.ellipse(x, y, r * 1.35, r, 0, 0, Math.PI * 2);
	ctx.fillStyle = MUD_LIGHT;
	ctx.fill();
	ctx.strokeStyle = 'rgba(17,17,17,0.45)';
	ctx.lineWidth = 1.6;
	ctx.stroke();
	ctx.beginPath();
	ctx.ellipse(x, y + r * 0.12, r * 0.95, r * 0.66, 0, 0, Math.PI * 2);
	ctx.fillStyle = '#54452c';
	ctx.fill();
	if (wet) {
		ctx.beginPath();
		ctx.ellipse(x, y + r * 0.25, r * 0.6, r * 0.34, 0, 0, Math.PI * 2);
		ctx.fillStyle = '#76847c';
		ctx.fill();
		ctx.strokeStyle = 'rgba(255,255,255,0.45)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(x - r * 0.3, y + r * 0.18);
		ctx.lineTo(x + r * 0.05, y + r * 0.12);
		ctx.stroke();
	}
}

function drawWireBelt(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number) {
	// X-shaped stakes with two concertina coils looping between them
	const span = x1 - x0;
	ctx.strokeStyle = '#4a3620';
	ctx.lineWidth = 2;
	const stakes = Math.max(2, Math.round(span / 34));
	for (let i = 0; i <= stakes; i++) {
		const x = x0 + (span * i) / stakes;
		ctx.beginPath();
		ctx.moveTo(x - 4, y - 7);
		ctx.lineTo(x + 4, y + 7);
		ctx.moveTo(x + 4, y - 7);
		ctx.lineTo(x - 4, y + 7);
		ctx.stroke();
		// a scrap of cloth on every third stake
		if (i % 3 === 1) {
			ctx.fillStyle = 'rgba(229, 72, 77, 0.7)';
			ctx.fillRect(x - 1, y - 8, 3, 4);
		}
	}
	// two coils, one above the other
	for (const dy of [-3, 3]) {
		ctx.strokeStyle = 'rgba(40, 38, 34, 0.85)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		for (let x = x0; x <= x1; x += 6) {
			ctx.moveTo(x + 3.5, y + dy);
			ctx.ellipse(x, y + dy, 3.5, 4, 0.35, 0, Math.PI * 2);
		}
		ctx.stroke();
	}
	// barbs
	ctx.strokeStyle = 'rgba(40, 38, 34, 0.9)';
	ctx.lineWidth = 0.8;
	for (let x = x0 + 3; x <= x1; x += 12) {
		ctx.beginPath();
		ctx.moveTo(x - 2.5, y - 3);
		ctx.lineTo(x + 2.5, y + 3);
		ctx.moveTo(x + 2.5, y - 3);
		ctx.lineTo(x - 2.5, y + 3);
		ctx.stroke();
	}
}

/** A short run of duckboards laid over the mud */
function drawDuckboard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h = 9) {
	ctx.save();
	ctx.translate(x, y);
	ctx.fillStyle = 'rgba(30, 20, 8, 0.28)';
	roundRect(ctx, -w / 2 + 1.5, 1.5, w, h, 2);
	ctx.fill();
	ctx.fillStyle = PLANK;
	roundRect(ctx, -w / 2, 0, w, h, 2);
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.2;
	ctx.stroke();
	ctx.strokeStyle = 'rgba(17,17,17,0.4)';
	ctx.lineWidth = 0.8;
	for (let px = -w / 2 + 5; px < w / 2; px += 7) {
		ctx.beginPath();
		ctx.moveTo(px, 1.5);
		ctx.lineTo(px, h - 1.5);
		ctx.stroke();
	}
	ctx.fillStyle = '#3f3322';
	for (const px of [-w / 2 + 3, w / 2 - 3]) {
		ctx.beginPath();
		ctx.arc(px, h / 2, 0.9, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}

/** A muddy puddle with a pale sky reflection and a dark rim */
function drawPuddle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, squash = 0.55) {
	ctx.beginPath();
	ctx.ellipse(x, y, r, r * squash, 0, 0, Math.PI * 2);
	ctx.fillStyle = PUDDLE;
	ctx.fill();
	ctx.strokeStyle = 'rgba(17,17,17,0.35)';
	ctx.lineWidth = 1.2;
	ctx.stroke();
	ctx.beginPath();
	ctx.ellipse(
		x - r * 0.15,
		y - r * squash * 0.18,
		r * 0.6,
		r * squash * 0.45,
		-0.2,
		0,
		Math.PI * 2
	);
	ctx.fillStyle = PUDDLE_HI;
	ctx.globalAlpha = 0.55;
	ctx.fill();
	ctx.globalAlpha = 1;
	ctx.strokeStyle = 'rgba(255,255,255,0.35)';
	ctx.lineWidth = 0.8;
	ctx.beginPath();
	ctx.ellipse(
		x + r * 0.2,
		y + r * 0.1,
		r * 0.3,
		r * squash * 0.22,
		0,
		Math.PI * 0.1,
		Math.PI * 0.9
	);
	ctx.stroke();
}

/** A Czech hedgehog of crossed steel beams */
function drawHedgehog(ctx: CanvasRenderingContext2D, x: number, y: number, s = 1) {
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(s, s);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.4;
	ctx.beginPath();
	ctx.moveTo(-5, 4);
	ctx.lineTo(5, -4);
	ctx.moveTo(5, 4);
	ctx.lineTo(-5, -4);
	ctx.moveTo(0, -5.5);
	ctx.lineTo(0, 5.5);
	ctx.stroke();
	ctx.strokeStyle = STEEL;
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.moveTo(-4, 3.2);
	ctx.lineTo(4, -3.2);
	ctx.moveTo(4, 3.2);
	ctx.lineTo(-4, -3.2);
	ctx.stroke();
	ctx.restore();
}

/** A shattered tree: a leaning trunk with a few broken branches */
function drawDeadTree(ctx: CanvasRenderingContext2D, x: number, y: number, s = 1, lean = 0) {
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(s, s);
	ctx.strokeStyle = '#3f3322';
	ctx.lineCap = 'round';
	ctx.lineWidth = 3.4;
	ctx.beginPath();
	ctx.moveTo(0, 0);
	ctx.quadraticCurveTo(lean * 4, -14, lean * 8, -30);
	ctx.stroke();
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(lean * 4, -17);
	ctx.lineTo(lean * 4 + 9, -23);
	ctx.moveTo(lean * 5, -20);
	ctx.lineTo(lean * 5 - 8, -27);
	ctx.moveTo(lean * 6, -25);
	ctx.lineTo(lean * 6 + 5, -33);
	ctx.stroke();
	ctx.restore();
}

/** A telegraph pole with insulators and sagging wires running off to the next one */
function drawTelegraphPole(ctx: CanvasRenderingContext2D, x: number, y: number, h: number) {
	ctx.strokeStyle = '#4a3620';
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(x, y);
	ctx.lineTo(x, y - h);
	ctx.stroke();
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(x - 7, y - h + 8);
	ctx.lineTo(x + 7, y - h + 8);
	ctx.stroke();
	ctx.fillStyle = PAPER;
	for (const dx of [-5, 5]) {
		ctx.beginPath();
		ctx.arc(x + dx, y - h + 6, 1.2, 0, Math.PI * 2);
		ctx.fill();
	}
}

function buildBackground(geo: Geo, dpr: number): HTMLCanvasElement {
	const { w, h, laneW, baseLineY } = geo;
	const { canvas, ctx } = makeCanvas(w, h, dpr);
	const rnd = seeded(1917);
	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';

	// mud, a little darker toward the enemy side
	const ground = ctx.createLinearGradient(0, 0, 0, baseLineY);
	ground.addColorStop(0, '#776843');
	ground.addColorStop(0.5, MUD_WET);
	ground.addColorStop(1, '#93815a');
	ctx.fillStyle = ground;
	ctx.fillRect(0, 0, w, h);

	// trodden lane paths
	for (let lane = 0; lane < LANES; lane++) {
		const x = laneLeft(geo, lane) + DIVIDER / 2 + 5;
		ctx.fillStyle = PATH;
		roundRect(ctx, x, -10, laneW - DIVIDER - 10, baseLineY + 10, 14);
		ctx.globalAlpha = 0.55;
		ctx.fill();
		ctx.globalAlpha = 1;
	}

	// wet streaks and standing water: the field is churned to soup
	for (let i = 0; i < 7; i++) {
		const y = baseLineY * (0.1 + rnd() * 0.8);
		const x = FIELD_PAD + rnd() * (w - FIELD_PAD * 2);
		ctx.beginPath();
		ctx.ellipse(x, y, 12 + rnd() * 34, 3 + rnd() * 6, rnd() * 0.5 - 0.25, 0, Math.PI * 2);
		ctx.fillStyle = 'rgba(70, 78, 68, 0.18)';
		ctx.fill();
	}
	for (let i = 0; i < 6; i++) {
		drawPuddle(
			ctx,
			FIELD_PAD + 8 + rnd() * (w - FIELD_PAD * 2 - 16),
			baseLineY * (0.15 + rnd() * 0.72),
			7 + rnd() * 12,
			0.4 + rnd() * 0.25
		);
	}

	// tank ruts curving through the mud
	ctx.strokeStyle = 'rgba(70, 56, 34, 0.28)';
	ctx.lineWidth = 3;
	for (const off of [-6, 6]) {
		ctx.beginPath();
		let first = true;
		for (let y = baseLineY * 0.15; y < baseLineY * 0.92; y += 8) {
			const x = w * 0.32 + Math.sin(y / 90) * 26 + off + (rnd() - 0.5) * 2;
			if (first) {
				ctx.moveTo(x, y);
				first = false;
			} else ctx.lineTo(x, y);
		}
		ctx.stroke();
	}

	// mud blotches and grit
	for (let i = 0; i < Math.round((w * h) / 2600); i++) {
		const x = rnd() * w;
		const y = rnd() * baseLineY;
		const r = 4 + rnd() * 20;
		ctx.beginPath();
		ctx.ellipse(x, y, r * 1.4, r * 0.7, rnd() * 0.6 - 0.3, 0, Math.PI * 2);
		ctx.fillStyle = rnd() < 0.6 ? 'rgba(90, 74, 46, 0.22)' : 'rgba(184, 164, 116, 0.22)';
		ctx.fill();
	}
	for (let i = 0; i < Math.round((w * h) / 900); i++) {
		ctx.fillStyle = rnd() < 0.5 ? 'rgba(60, 46, 26, 0.35)' : 'rgba(214, 196, 150, 0.35)';
		ctx.fillRect(rnd() * w, rnd() * baseLineY, 1.5, 1.5);
	}

	// boot prints up the middle of each lane
	ctx.fillStyle = 'rgba(70, 56, 34, 0.22)';
	for (let lane = 0; lane < LANES; lane++) {
		const cx = laneCenter(geo, lane);
		for (let y = 10, k = 0; y < baseLineY - 20; y += 13, k++) {
			const x = cx + (k % 2 === 0 ? -6 : 6) + (rnd() - 0.5) * 10;
			ctx.beginPath();
			ctx.ellipse(x, y, 1.8, 3, 0, 0, Math.PI * 2);
			ctx.fill();
		}
	}

	// duckboard runs near the fort and below the gate line
	for (let lane = 0; lane < LANES; lane++) {
		const cx = laneCenter(geo, lane);
		const span = Math.min(laneW - DIVIDER - 16, 74);
		drawDuckboard(ctx, cx, baseLineY - 58, span);
		drawDuckboard(ctx, cx, geo.gateY + 34, span * 0.9);
	}

	// craters, kept off the gate line so signs stay clean
	for (let lane = 0; lane < LANES; lane++) {
		const placed: number[] = [];
		let tries = 0;
		while (placed.length < 3 && tries++ < 40) {
			const y = baseLineY * (0.1 + rnd() * 0.78);
			if (Math.abs(y - geo.gateY) < 44) continue;
			if (placed.some((p) => Math.abs(p - y) < 60)) continue;
			placed.push(y);
			const r = 8 + rnd() * Math.min(10, laneW * 0.08);
			const x = laneLeft(geo, lane) + DIVIDER + r * 1.4 + rnd() * (laneW - DIVIDER * 2 - r * 2.8);
			drawCrater(ctx, x, y, r, rnd() < 0.4);
		}
	}

	// broken planks and stones
	ctx.strokeStyle = INK;
	for (let i = 0; i < 10; i++) {
		const x = FIELD_PAD + rnd() * (w - FIELD_PAD * 2);
		const y = baseLineY * (0.12 + rnd() * 0.75);
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(rnd() * Math.PI);
		ctx.lineWidth = 1;
		if (rnd() < 0.5) {
			ctx.fillStyle = WOOD;
			ctx.fillRect(-6, -1.5, 12, 3);
			ctx.strokeRect(-6, -1.5, 12, 3);
		} else {
			ctx.beginPath();
			ctx.ellipse(0, 0, 3, 2.2, 0, 0, Math.PI * 2);
			ctx.fillStyle = '#a49c88';
			ctx.fill();
			ctx.stroke();
		}
		ctx.restore();
	}

	// dead trees and a telegraph line at the edges
	drawDeadTree(ctx, FIELD_PAD + 9, baseLineY * 0.2, 0.8, -1);
	drawDeadTree(ctx, w - FIELD_PAD - 12, baseLineY * 0.3, 0.9, 1);
	drawDeadTree(ctx, FIELD_PAD + 14, baseLineY * 0.66, 0.6, 1);
	drawTelegraphPole(ctx, w - 5, baseLineY * 0.58, 56);
	drawTelegraphPole(ctx, w - 5, baseLineY * 0.2, 46);
	ctx.strokeStyle = 'rgba(40, 30, 18, 0.5)';
	ctx.lineWidth = 1;
	for (const dx of [-5, 5]) {
		ctx.beginPath();
		ctx.moveTo(w - 5 + dx, baseLineY * 0.2 - 40);
		ctx.quadraticCurveTo(w - 9 + dx, baseLineY * 0.39, w - 5 + dx, baseLineY * 0.58 - 50);
		ctx.stroke();
	}

	// barbed wire in front of the fort, and a second belt further up the field
	for (let lane = 0; lane < LANES; lane++) {
		const x0 = laneLeft(geo, lane) + DIVIDER / 2 + 6;
		drawWireBelt(ctx, x0, x0 + laneW - DIVIDER - 12, baseLineY - 26);
	}
	ctx.globalAlpha = 0.7;
	for (let lane = 0; lane < LANES; lane++) {
		const x0 = laneLeft(geo, lane) + DIVIDER / 2 + 8;
		drawWireBelt(ctx, x0, x0 + laneW - DIVIDER - 16, geo.gateY + (baseLineY - geo.gateY) * 0.55);
	}
	ctx.globalAlpha = 1;

	// trench walls between and beside the lanes
	for (let i = 0; i <= LANES; i++) drawTrench(ctx, FIELD_PAD + i * laneW, -10, baseLineY + 4);

	// hedgehogs scattered in front of the wire
	drawHedgehog(ctx, laneCenter(geo, 0) - 14, baseLineY - 40, 0.8);
	drawHedgehog(ctx, laneCenter(geo, 1) + 18, baseLineY - 44, 0.7);
	drawHedgehog(ctx, laneCenter(geo, 2) - 10, baseLineY - 38, 0.9);

	// the fortification: an earth trench behind two rows of sandbags
	ctx.fillStyle = '#4e4030';
	ctx.fillRect(0, baseLineY, w, h - baseLineY);
	ctx.fillStyle = TRENCH;
	ctx.fillRect(0, baseLineY + 20, w, h - baseLineY - 20);
	ctx.fillStyle = PLANK;
	for (let x = 2; x < w; x += 9) ctx.fillRect(x, baseLineY + 26, 5, h - baseLineY - 30);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(0, baseLineY + 20);
	ctx.lineTo(w, baseLineY + 20);
	ctx.stroke();
	ctx.lineWidth = 1.5;
	for (let row = 1; row >= 0; row--) {
		const y = baseLineY + 4 + row * 9;
		for (let x = -8 + row * 10; x < w + 20; x += 20) {
			roundRect(ctx, x, y - 6, 19, 12, 5);
			ctx.fillStyle = row === 0 ? BAG : BAG_SHADE;
			ctx.fill();
			ctx.stroke();
		}
	}
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(0, baseLineY - 2);
	ctx.lineTo(w, baseLineY - 2);
	ctx.stroke();

	// the command post: concrete bunker with a cupola, radio mast, searchlight and an MG nest
	const { bunkerX: bx, bunkerY: by, bunkerW: bw, bunkerH: bh } = geo;

	// sandbagged apron in front of the bunker
	ctx.lineWidth = 1.2;
	for (let row = 0; row < 2; row++) {
		for (let x = Math.max(6, bx - 26) + row * 7; x < Math.min(w - 6, bx + bw + 26); x += 14) {
			sandbag(ctx, x, by + bh + 5 + row * 8, 13, 9);
		}
	}

	// shadow and body of the bunker
	ctx.fillStyle = INK;
	roundRect(ctx, bx + 3, by + 3, bw, bh, 10);
	ctx.fill();
	roundRect(ctx, bx, by, bw, bh, 10);
	ctx.fillStyle = CONCRETE;
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5;
	ctx.stroke();
	// concrete texture: aggregate speckles and a shaded foot
	ctx.fillStyle = 'rgba(17,17,17,0.08)';
	for (let i = 0; i < 18; i++) {
		ctx.fillRect(bx + 4 + rnd() * (bw - 8), by + 4 + rnd() * (bh - 8), 1.6, 1.6);
	}
	ctx.fillStyle = 'rgba(17,17,17,0.16)';
	ctx.fillRect(bx + 4, by + bh - 5, bw - 8, 4);
	ctx.fillStyle = 'rgba(255,255,255,0.35)';
	roundRect(ctx, bx + 5, by + 4, bw - 10, 4, 2);
	ctx.fill();

	// firing slit with a dark interior
	roundRect(ctx, bx + bw * 0.28, by + bh * 0.42, bw * 0.44, 5, 2);
	ctx.fillStyle = '#2a2622';
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.4;
	ctx.stroke();

	// cupola peeking over the roof
	const cx = bx + bw * 0.64;
	const cy = by + 2;
	ctx.beginPath();
	ctx.arc(cx, cy, 8, Math.PI, 0);
	ctx.closePath();
	ctx.fillStyle = CONCRETE_DARK;
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.stroke();
	ctx.fillStyle = '#2a2622';
	ctx.fillRect(cx - 4, cy - 3, 8, 2);
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(cx, cy - 8);
	ctx.lineTo(cx, cy - 13);
	ctx.stroke();

	// radio mast with a crossbar and a guy wire
	const mx = Math.min(w - 10, bx + bw - 8);
	const mtop = by - 34;
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.4;
	ctx.beginPath();
	ctx.moveTo(mx, by + 4);
	ctx.lineTo(mx, mtop);
	ctx.moveTo(mx - 7, mtop + 7);
	ctx.lineTo(mx + 7, mtop + 7);
	ctx.stroke();
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(mx, mtop + 14);
	ctx.lineTo(bx + bw - 2, by + 4);
	ctx.stroke();

	// searchlight on the right of the bunker
	const sx = Math.min(w - 16, bx + bw + 40);
	const sy = by + bh - 4;
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(sx - 5, sy + 7);
	ctx.lineTo(sx, sy - 2);
	ctx.lineTo(sx + 5, sy + 7);
	ctx.stroke();
	roundRect(ctx, sx - 7, sy - 10, 14, 9, 3);
	ctx.fillStyle = '#7a7f6a';
	ctx.fill();
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(sx, sy - 5.5, 3.4, 0, Math.PI * 2);
	ctx.fillStyle = '#fff3b8';
	ctx.fill();
	ctx.stroke();

	// MG nest on the left: a sandbag horseshoe with a barrel
	const gx = Math.max(12, bx - 20);
	const gy = by + bh - 2;
	ctx.lineWidth = 1.1;
	for (let i = 0; i < 5; i++) {
		const a = Math.PI + (i / 4) * Math.PI;
		sandbag(ctx, gx + Math.cos(a) * 13, gy + Math.sin(a) * 8 + 4, 11, 8);
	}
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(gx + 1, gy + 2);
	ctx.lineTo(gx - 1, gy - 9);
	ctx.stroke();
	ctx.strokeStyle = STEEL;
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(gx - 1, gy - 9);
	ctx.lineTo(gx - 1, gy - 13);
	ctx.stroke();

	// ammo crates and a fuel drum
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.2;
	roundRect(ctx, bx + bw + 4, by + bh - 12, 14, 9, 1.5);
	ctx.fillStyle = WOOD;
	ctx.fill();
	ctx.stroke();
	roundRect(ctx, bx + bw + 6, by + bh - 21, 11, 8, 1.5);
	ctx.fillStyle = '#a07a45';
	ctx.fill();
	ctx.stroke();
	ctx.beginPath();
	ctx.ellipse(bx + bw + 24, by + bh - 6, 6, 8, 0, 0, Math.PI * 2);
	ctx.fillStyle = '#5d6b4a';
	ctx.fill();
	ctx.stroke();

	// a flag beside the bunker, on a pole with a brass finial
	const fx = Math.max(14, bx - 64);
	const fy = by + bh;
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(fx, fy);
	ctx.lineTo(fx, fy - 52);
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(fx, fy - 54, 2.4, 0, Math.PI * 2);
	ctx.fillStyle = BRASS;
	ctx.fill();
	ctx.stroke();
	// waving flag
	ctx.beginPath();
	ctx.moveTo(fx, fy - 50);
	ctx.bezierCurveTo(fx + 10, fy - 56, fx + 20, fy - 44, fx + 30, fy - 50);
	ctx.lineTo(fx + 30, fy - 33);
	ctx.bezierCurveTo(fx + 20, fy - 27, fx + 10, fy - 39, fx, fy - 33);
	ctx.closePath();
	ctx.fillStyle = BLUE;
	ctx.fill();
	ctx.save();
	ctx.clip();
	ctx.fillStyle = YELLOW;
	ctx.fillRect(fx, fy - 44, 32, 10);
	ctx.restore();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.6;
	ctx.stroke();

	return canvas;
}

function buildOverlay(geo: Geo, dpr: number): HTMLCanvasElement {
	const { w, h, fogH } = geo;
	const { canvas, ctx } = makeCanvas(w, h, dpr);
	// smoke and fog where the enemy comes from
	const fog = ctx.createLinearGradient(0, 0, 0, fogH);
	fog.addColorStop(0, 'rgba(214, 206, 180, 0.97)');
	fog.addColorStop(0.35, 'rgba(214, 206, 180, 0.7)');
	fog.addColorStop(1, 'rgba(214, 206, 180, 0)');
	ctx.fillStyle = fog;
	ctx.fillRect(0, 0, w, fogH);
	// distant fires on the horizon, a warm glow under the smoke
	const glow = ctx.createRadialGradient(
		w * 0.72,
		fogH * 0.45,
		4,
		w * 0.72,
		fogH * 0.45,
		fogH * 1.4
	);
	glow.addColorStop(0, 'rgba(255, 154, 90, 0.16)');
	glow.addColorStop(1, 'rgba(255, 154, 90, 0)');
	ctx.fillStyle = glow;
	ctx.fillRect(0, 0, w, fogH * 1.6);
	// vignette
	const v = ctx.createRadialGradient(
		w / 2,
		h * 0.5,
		Math.min(w, h) * 0.4,
		w / 2,
		h * 0.5,
		Math.hypot(w, h) * 0.62
	);
	v.addColorStop(0, 'rgba(30, 20, 8, 0)');
	v.addColorStop(1, 'rgba(30, 20, 8, 0.42)');
	ctx.fillStyle = v;
	ctx.fillRect(0, 0, w, h);
	return canvas;
}

// ---------------------------------------------------------------------------------------------
// The renderer
// ---------------------------------------------------------------------------------------------

export class MeatGrinderRenderer {
	readonly reducedMotion: boolean;
	#geo: Geo | null = null;
	#dpr = 1;
	#bg: HTMLCanvasElement | null = null;
	#overlay: HTMLCanvasElement | null = null;
	#sprites: Map<string, HTMLCanvasElement> | null = null;
	#puff: HTMLCanvasElement | null = null;
	#soot: HTMLCanvasElement | null = null;
	#particles: Particle[] = [];
	#booms: Boom[] = [];
	#decals: Decal[] = [];
	#decalHead = 0;
	#prev = new Map<number, Unit>();
	#next = new Map<number, Unit>();
	#sorted: Unit[] = [];
	#contact = new Set<number>();
	#shape: CrowdShape = {
		vis: 0,
		cols: 0,
		rows: 0,
		sx: 0,
		sy: 0,
		top: 0,
		bottom: 0,
		halfW: 0,
		tank: false
	};
	#lastFrame = 0;
	#shakeMs = 0;
	#hurtMs = 0;
	#waveMs = 0;
	#strikeMs = 0;
	#prevWave = 1;
	#prevHp = Infinity;
	#rnd = seeded(7);

	constructor(reducedMotion = false) {
		this.reducedMotion = reducedMotion;
		for (let i = 0; i < MAX_PARTICLES; i++) {
			this.#particles.push({
				alive: false,
				kind: 0,
				x: 0,
				y: 0,
				vx: 0,
				vy: 0,
				life: 0,
				max: 1,
				size: 1,
				color: YELLOW
			});
		}
		for (let i = 0; i < MAX_BOOMS; i++) {
			this.#booms.push({
				alive: false,
				x: 0,
				y: 0,
				age: 0,
				dur: 1,
				size: 1,
				delay: 0,
				seed: 0,
				smoked: false
			});
		}
	}

	/** Clears every effect, for a new run */
	reset() {
		for (const p of this.#particles) p.alive = false;
		for (const b of this.#booms) b.alive = false;
		this.#decals.length = 0;
		this.#decalHead = 0;
		this.#prev.clear();
		this.#shakeMs = this.#hurtMs = this.#waveMs = this.#strikeMs = 0;
		this.#prevWave = 1;
		this.#prevHp = Infinity;
	}

	/** The airstrike just landed: a plane sweeps up the field and bombs every enemy squad */
	airstrike() {
		const geo = this.#geo;
		if (!geo) return;
		this.#strikeMs = STRIKE_MS;
		if (!this.reducedMotion) this.#shakeMs = SHAKE_MS;
		for (const u of this.#prev.values()) {
			if (u.side !== 'soviet') continue;
			const y = this.#y(u.y);
			const delay = this.reducedMotion ? 0 : (1 - y / geo.h) * STRIKE_MS * 0.6;
			this.#boom(laneCenter(geo, u.lane) + (this.#rnd() - 0.5) * 20, y, 30, delay);
		}
	}

	#layout(w: number, h: number): Geo {
		const fortH = Math.max(58, Math.min(84, Math.round(h * 0.12)));
		const baseLineY = h - fortH;
		const laneW = (w - FIELD_PAD * 2) / LANES;
		const gateY = (55 / BASE_Y) * baseLineY;
		const signW = Math.min(laneW - DIVIDER - 14, 100);
		const signH = 32;
		const bunkerW = Math.min(118, laneW - 8);
		const bunkerH = Math.min(38, fortH - 18);
		return {
			w,
			h,
			laneW,
			baseLineY,
			gateY,
			signW,
			signH,
			signY: gateY - 12,
			fogH: Math.max(70, h * 0.17),
			bunkerX: w / 2 - bunkerW / 2,
			bunkerY: baseLineY + Math.max(8, (fortH - bunkerH) / 2),
			bunkerW,
			bunkerH
		};
	}

	/** Engine y (0 top .. BASE_Y fort) to CSS pixels */
	#y(y: number) {
		return (y / BASE_Y) * (this.#geo?.baseLineY ?? 0);
	}

	#spawn(
		kind: 0 | 1 | 2,
		x: number,
		y: number,
		vx: number,
		vy: number,
		life: number,
		size: number,
		color: string
	) {
		for (const p of this.#particles) {
			if (p.alive) continue;
			p.alive = true;
			p.kind = kind;
			p.x = x;
			p.y = y;
			p.vx = vx;
			p.vy = vy;
			p.life = p.max = this.reducedMotion ? life * 0.6 : life;
			p.size = size;
			p.color = color;
			return;
		}
	}

	#boom(x: number, y: number, size: number, delay = 0) {
		for (const b of this.#booms) {
			if (b.alive) continue;
			b.alive = true;
			b.x = x;
			b.y = y;
			b.size = size;
			b.age = 0;
			b.delay = delay;
			b.dur = this.reducedMotion ? 380 : 560;
			b.seed = this.#rnd() * 10;
			b.smoked = false;
			return;
		}
	}

	#decal(x: number, y: number, soviet: boolean) {
		const d: Decal = this.#decals[this.#decalHead] ?? { x: 0, y: 0, age: 0, soviet, rot: 0 };
		d.x = x;
		d.y = y;
		d.age = 0;
		d.soviet = soviet;
		d.rot = this.#rnd() * Math.PI;
		this.#decals[this.#decalHead] = d;
		this.#decalHead = (this.#decalHead + 1) % MAX_DECALS;
	}

	/** Lays out a squad's formation around its centre: more soldiers draw a bigger block, capped */
	#measure(u: Unit, cy: number): CrowdShape {
		const s = this.#shape;
		const tank = u.kind === 'tank' || u.kind === 'armor';
		const vis = tank
			? Math.max(1, Math.min(6, u.count))
			: u.count <= 12
				? Math.max(1, u.count)
				: Math.min(28, Math.round(12 + Math.sqrt(u.count - 12) * 2));
		const maxCols = tank ? 3 : 7;
		const cols = Math.max(1, Math.min(maxCols, vis, Math.ceil(Math.sqrt(vis * 1.8))));
		const rows = Math.ceil(vis / cols);
		s.tank = tank;
		s.vis = vis;
		s.cols = cols;
		s.rows = rows;
		s.sx = tank ? 25 : 10.5;
		s.sy = tank ? 23 : 9;
		const ph = tank ? TANK_H : SOLDIER_H;
		const fh = (rows - 1) * s.sy;
		s.top = cy - fh / 2 - ph / 2;
		s.bottom = cy + fh / 2 + ph / 2;
		s.halfW = ((cols - 1) * s.sx + (tank ? TANK_W : SOLDIER_W)) / 2;
		return s;
	}

	frame(
		canvas: HTMLCanvasElement,
		ctx: CanvasRenderingContext2D,
		w: number,
		h: number,
		input: FrameInput,
		now: number
	) {
		if (w < 10 || h < 10) return;
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		const pw = Math.floor(w * dpr);
		const ph = Math.floor(h * dpr);
		if (canvas.width !== pw || canvas.height !== ph) {
			canvas.width = pw;
			canvas.height = ph;
		}
		if (!this.#geo || this.#geo.w !== w || this.#geo.h !== h || this.#dpr !== dpr) {
			const firstSprites = !this.#sprites || this.#dpr !== dpr;
			this.#geo = this.#layout(w, h);
			this.#dpr = dpr;
			this.#bg = buildBackground(this.#geo, dpr);
			this.#overlay = buildOverlay(this.#geo, dpr);
			if (firstSprites) {
				this.#sprites = buildSprites(dpr);
				this.#puff = buildPuff(dpr);
				this.#soot = buildPuff(dpr, '70, 62, 54');
			}
		}
		const geo = this.#geo;
		const dt = this.#lastFrame ? Math.min(50, now - this.#lastFrame) : 16;
		this.#lastFrame = now;
		const live = input.status === 'playing';
		const step = live ? dt : 0;
		const rm = this.reducedMotion;

		if (input.status === 'ready') this.reset();
		this.#track(input, geo, live);

		// timers
		if (input.wave > this.#prevWave && live) this.#waveMs = WAVE_BANNER_MS;
		this.#prevWave = input.wave;
		if (input.baseHp < this.#prevHp && this.#prevHp !== Infinity) {
			this.#hurtMs = 360;
			if (!rm) this.#shakeMs = SHAKE_MS;
		}
		this.#prevHp = input.baseHp;
		this.#shakeMs = Math.max(0, this.#shakeMs - dt);
		this.#hurtMs = Math.max(0, this.#hurtMs - dt);
		this.#waveMs = Math.max(0, this.#waveMs - dt);
		this.#strikeMs = Math.max(0, this.#strikeMs - dt);

		const shake = (this.#shakeMs / SHAKE_MS) * 5;
		const sx = shake ? (Math.random() - 0.5) * shake : 0;
		const sy = shake ? (Math.random() - 0.5) * shake : 0;
		ctx.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr);
		ctx.lineJoin = 'round';
		ctx.lineCap = 'round';
		if (shake) {
			ctx.fillStyle = MUD;
			ctx.fillRect(-8, -8, w + 16, h + 16);
		}
		ctx.drawImage(this.#bg!, 0, 0, w, h);

		this.#drawDecals(ctx, geo, step);
		this.#drawFortState(ctx, geo, input, now);
		this.#drawFortLights(ctx, geo, now);
		for (const gate of input.gates) this.#drawGatePosts(ctx, geo, gate);
		this.#drawUnits(ctx, geo, input, now);
		this.#drawParticles(ctx, step);
		for (const gate of input.gates) this.#drawGateSign(ctx, geo, gate, now);
		this.#drawBadges(ctx, geo);

		ctx.drawImage(this.#overlay!, 0, 0, w, h);
		this.#drawFogPuffs(ctx, geo, now);
		this.#drawBooms(ctx, step);
		this.#drawPlane(ctx, geo);
		this.#drawBaseHp(ctx, geo, input, now);
		this.#drawWeather(ctx, geo, now);
		if (this.#hurtMs > 0) {
			ctx.fillStyle = `rgba(229, 72, 77, ${(this.#hurtMs / 360) * 0.35})`;
			ctx.fillRect(0, geo.baseLineY - 30, w, h - geo.baseLineY + 30);
		}
		if (this.#strikeMs > STRIKE_MS - 160) {
			ctx.fillStyle = `rgba(255, 246, 214, ${((this.#strikeMs - (STRIKE_MS - 160)) / 160) * 0.55})`;
			ctx.fillRect(0, 0, w, h);
		}
		this.#drawWaveBanner(ctx, geo, input);
	}

	/** Compares the squads with the last frame to place kill sparks, wipe-outs and base hits */
	#track(input: FrameInput, geo: Geo, live: boolean) {
		const next = this.#next;
		next.clear();
		const lots = this.reducedMotion ? 0.5 : 1;
		for (const u of input.units) {
			next.set(u.id, u);
			if (!live) continue;
			const was = this.#prev.get(u.id);
			const cx = laneCenter(geo, u.lane);
			const cy = this.#y(u.y);
			if (!was) {
				if (u.side === 'friendly') {
					for (let i = 0; i < 6 * lots; i++) {
						this.#spawn(
							1,
							cx + (this.#rnd() - 0.5) * 40,
							cy + 6,
							(this.#rnd() - 0.5) * 30,
							-10 - this.#rnd() * 20,
							600,
							10 + this.#rnd() * 8,
							SAND
						);
					}
				}
				continue;
			}
			const lost = was.count - u.count;
			if (lost <= 0) continue;
			const shape = this.#measure(u, cy);
			const front = u.side === 'soviet' ? shape.bottom - 4 : shape.top + 4;
			const sparks = Math.min(5, 1 + Math.floor(lost / 3)) * lots;
			for (let i = 0; i < sparks; i++) {
				const x = cx + (this.#rnd() - 0.5) * shape.halfW * 1.8;
				this.#spawn(
					0,
					x,
					front,
					(this.#rnd() - 0.5) * 120,
					(this.#rnd() - 0.6) * 120,
					320 + this.#rnd() * 200,
					2 + this.#rnd() * 1.5,
					this.#rnd() < 0.5 ? YELLOW : '#ff8a4c'
				);
			}
			if (this.#rnd() < 0.3 * lots) {
				this.#spawn(
					1,
					cx + (this.#rnd() - 0.5) * shape.halfW * 2,
					front,
					(this.#rnd() - 0.5) * 16,
					-14,
					700,
					9 + this.#rnd() * 6,
					'#cfc6a8'
				);
			}
			if (this.#rnd() < Math.min(1, lost * 0.25)) {
				this.#decal(
					cx + (this.#rnd() - 0.5) * shape.halfW * 2,
					front + (this.#rnd() - 0.5) * 10,
					u.side === 'soviet'
				);
			}
		}
		if (live) {
			for (const [id, u] of this.#prev) {
				if (next.has(id)) continue;
				const cx = laneCenter(geo, u.lane);
				if (u.side === 'soviet' && u.y >= BASE_Y - 3) {
					// broke through: a blast on the parapet
					this.#boom(cx, geo.baseLineY, 34);
					for (let i = 0; i < 3 * lots; i++) {
						this.#spawn(
							1,
							cx + (this.#rnd() - 0.5) * 30,
							geo.baseLineY - 6,
							(this.#rnd() - 0.5) * 30,
							-30,
							1100,
							14,
							SOOT
						);
					}
					for (let i = 0; i < 10 * lots; i++) {
						this.#spawn(
							2,
							cx + (this.#rnd() - 0.5) * 30,
							geo.baseLineY,
							(this.#rnd() - 0.5) * 160,
							-60 - this.#rnd() * 140,
							700,
							2.5 + this.#rnd() * 2,
							MUD_DARK
						);
					}
				} else if (u.y > 2) {
					// a squad wiped out in the field
					const cy = this.#y(u.y);
					this.#boom(cx, cy, 20);
					for (let i = 0; i < 4 * lots; i++) {
						this.#spawn(
							1,
							cx + (this.#rnd() - 0.5) * 24,
							cy,
							(this.#rnd() - 0.5) * 30,
							-20,
							800,
							10 + this.#rnd() * 8,
							'#cfc6a8'
						);
					}
				}
			}
		}
		this.#next = this.#prev;
		this.#prev = next;
	}

	#drawDecals(ctx: CanvasRenderingContext2D, _geo: Geo, step: number) {
		for (const d of this.#decals) {
			d.age += step;
			const a = Math.max(0, 1 - d.age / 7000);
			if (a <= 0) continue;
			ctx.globalAlpha = a * 0.85;
			ctx.save();
			ctx.translate(d.x, d.y);
			ctx.rotate(d.rot);
			if (d.rot > Math.PI * 0.6) {
				// a rifle dropped in the mud
				ctx.strokeStyle = '#3b2a1a';
				ctx.lineWidth = 1.8;
				ctx.beginPath();
				ctx.moveTo(-5, 0);
				ctx.lineTo(5, 0);
				ctx.stroke();
				ctx.strokeStyle = INK;
				ctx.lineWidth = 0.8;
				ctx.beginPath();
				ctx.moveTo(5, 0);
				ctx.lineTo(7, -1.5);
				ctx.stroke();
				ctx.fillStyle = '#6b4e2e';
				ctx.fillRect(-6, -0.5, 3, 2.4);
			} else {
				// a dropped helmet
				ctx.beginPath();
				ctx.ellipse(0, 0, 3.6, 2.6, 0, 0, Math.PI * 2);
				ctx.fillStyle = d.soviet ? OLIVE : '#2f6f99';
				ctx.fill();
				ctx.strokeStyle = INK;
				ctx.lineWidth = 1;
				ctx.stroke();
			}
			ctx.restore();
		}
		ctx.globalAlpha = 1;
	}

	#drawGatePosts(ctx: CanvasRenderingContext2D, geo: Geo, gate: Gate) {
		const cx = laneCenter(geo, gate.lane);
		const half = geo.signW / 2 - 9;
		const gy = geo.gateY;
		const top = geo.signY - geo.signH / 2 - 6;
		// chalk line across the lane: crossing it applies the gate
		ctx.strokeStyle = 'rgba(255, 253, 244, 0.6)';
		ctx.lineWidth = 2;
		ctx.setLineDash([5, 6]);
		ctx.beginPath();
		ctx.moveTo(laneLeft(geo, gate.lane) + DIVIDER / 2 + 4, gy);
		ctx.lineTo(laneLeft(geo, gate.lane) + geo.laneW - DIVIDER / 2 - 4, gy);
		ctx.stroke();
		ctx.setLineDash([]);
		// little chevrons pointing up the lane
		ctx.strokeStyle = 'rgba(255, 253, 244, 0.5)';
		ctx.lineWidth = 1.6;
		for (let i = 0; i < 3; i++) {
			const ax = cx - 16 + i * 16;
			ctx.beginPath();
			ctx.moveTo(ax - 3, gy + 4);
			ctx.lineTo(ax, gy);
			ctx.lineTo(ax + 3, gy + 4);
			ctx.stroke();
		}
		ctx.lineWidth = 1.2;
		ctx.strokeStyle = INK;
		for (const x of [cx - half, cx + half]) {
			// shadow and sandbag footing
			ctx.fillStyle = 'rgba(30, 20, 8, 0.3)';
			ctx.beginPath();
			ctx.ellipse(x + 3, gy + 9, 7, 2.8, 0, 0, Math.PI * 2);
			ctx.fill();
			sandbag(ctx, x, gy + 7, 14, 7);
			// wooden post with a pointed top
			ctx.beginPath();
			ctx.moveTo(x - 3.2, top);
			ctx.lineTo(x, top - 5);
			ctx.lineTo(x + 3.2, top);
			ctx.lineTo(x + 3.2, gy + 8);
			ctx.lineTo(x - 3.2, gy + 8);
			ctx.closePath();
			ctx.fillStyle = WOOD;
			ctx.fill();
			ctx.strokeStyle = INK;
			ctx.lineWidth = 1.8;
			ctx.stroke();
			// a knot and a lit edge on the wood
			ctx.fillStyle = 'rgba(17,17,17,0.35)';
			ctx.beginPath();
			ctx.ellipse(x, gy - 22, 1, 2.4, 0, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = 'rgba(255,255,255,0.18)';
			ctx.fillRect(x - 2.2, top + 4, 1.4, gy - top - 8);
		}
	}

	#drawGateSign(ctx: CanvasRenderingContext2D, geo: Geo, gate: Gate, now: number) {
		const cx = laneCenter(geo, gate.lane);
		const positive = isPositiveGate(gate);
		const w = geo.signW;
		const h = geo.signH;
		const sway = this.reducedMotion ? 0 : Math.sin(now / 700 + gate.lane * 1.7) * 0.012;
		ctx.save();
		ctx.translate(cx, geo.signY);
		ctx.rotate((gate.lane - 1) * -0.035 + (positive ? 0.01 : -0.01) + sway);

		// the crossbeam the banner hangs from
		ctx.fillStyle = INK;
		roundRect(ctx, -w / 2 - 7, -h / 2 - 10, w + 14, 7, 3);
		ctx.fill();
		roundRect(ctx, -w / 2 - 6, -h / 2 - 11, w + 12, 6, 3);
		ctx.fillStyle = WOOD;
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1.4;
		ctx.stroke();

		// hanging ropes
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1.2;
		for (const x of [-w / 2 + 6, w / 2 - 6]) {
			ctx.beginPath();
			ctx.moveTo(x, -h / 2 - 5);
			ctx.lineTo(x, -h / 2 + 1);
			ctx.stroke();
		}

		// the banner cloth, swallowtailed at the bottom
		const cloth = () => {
			ctx.beginPath();
			ctx.moveTo(-w / 2, -h / 2);
			ctx.lineTo(w / 2, -h / 2);
			ctx.lineTo(w / 2, h / 2);
			ctx.lineTo(w * 0.18, h / 2 - 6);
			ctx.lineTo(0, h / 2);
			ctx.lineTo(-w * 0.18, h / 2 - 6);
			ctx.lineTo(-w / 2, h / 2);
			ctx.closePath();
		};
		// a drop shadow under the cloth
		ctx.save();
		ctx.translate(3, 3);
		cloth();
		ctx.fillStyle = INK;
		ctx.fill();
		ctx.restore();
		cloth();
		ctx.fillStyle = positive ? BLUE : RED;
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2.6;
		ctx.stroke();

		// a stitched line along the top
		ctx.strokeStyle = 'rgba(255,253,244,0.5)';
		ctx.lineWidth = 1;
		ctx.setLineDash([3, 3]);
		ctx.beginPath();
		ctx.moveTo(-w / 2 + 4, -h / 2 + 4);
		ctx.lineTo(w / 2 - 4, -h / 2 + 4);
		ctx.stroke();
		ctx.setLineDash([]);

		// effect medallion: the glyph on a paper disc
		const mx = -w / 2 + 17;
		ctx.beginPath();
		ctx.arc(mx, 0, 10, 0, Math.PI * 2);
		ctx.fillStyle = PAPER;
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		ctx.stroke();
		drawGateGlyph(ctx, gate.kind, mx, 0);

		// the amount, in bold
		ctx.font = `700 20px ${FONT}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		const label = gateText(gate);
		ctx.lineWidth = 4;
		ctx.strokeStyle = INK;
		ctx.strokeText(label, w * 0.16, 2);
		ctx.fillStyle = PAPER;
		ctx.fillText(label, w * 0.16, 2);

		// chevrons at the tail: up for a buff, down for a debuff
		ctx.strokeStyle = positive ? PAPER : YELLOW;
		ctx.lineWidth = 2;
		ctx.beginPath();
		const ax = w / 2 - 8;
		if (positive) {
			ctx.moveTo(ax - 4, -2);
			ctx.lineTo(ax, -6);
			ctx.lineTo(ax + 4, -2);
			ctx.moveTo(ax - 4, 4);
			ctx.lineTo(ax, 0);
			ctx.lineTo(ax + 4, 4);
		} else {
			ctx.moveTo(ax - 4, -4);
			ctx.lineTo(ax, 0);
			ctx.lineTo(ax + 4, -4);
			ctx.moveTo(ax - 4, 2);
			ctx.lineTo(ax, 6);
			ctx.lineTo(ax + 4, 2);
		}
		ctx.stroke();
		ctx.restore();
	}

	#drawUnits(ctx: CanvasRenderingContext2D, geo: Geo, input: FrameInput, now: number) {
		const rm = this.reducedMotion;
		const contact = this.#contact;
		contact.clear();
		const units = input.units;
		for (let i = 0; i < units.length; i++) {
			const a = units[i];
			if (a.count <= 0) continue;
			for (let j = i + 1; j < units.length; j++) {
				const b = units[j];
				if (b.count <= 0 || b.side === a.side || b.lane !== a.lane) continue;
				if (Math.abs(a.y - b.y) > CONTACT_DIST) continue;
				contact.add(a.id);
				contact.add(b.id);
				if (input.status === 'playing') this.#drawTracers(ctx, geo, a, b, now);
			}
		}

		const sorted = this.#sorted;
		sorted.length = 0;
		for (const u of units) if (u.count > 0) sorted.push(u);
		sorted.sort((a, b) => a.y - b.y);
		const sprites = this.#sprites!;
		const playing = input.status === 'playing';
		for (const u of sorted) {
			const cx = laneCenter(geo, u.lane);
			const cy = this.#y(u.y);
			const s = this.#measure(u, cy);
			const fighting = contact.has(u.id);
			// soft shadow under the whole squad
			ctx.fillStyle = 'rgba(30, 20, 8, 0.28)';
			ctx.beginPath();
			ctx.ellipse(cx + 2, s.bottom - 2, s.halfW + 3, 5, 0, 0, Math.PI * 2);
			ctx.fill();
			const look = u.kind;
			const pw = s.tank ? TANK_W : SOLDIER_W;
			const ph = s.tank ? TANK_H : SOLDIER_H;
			const first = s.top + ph / 2;
			let i = 0;
			for (let row = 0; row < s.rows; row++) {
				const inRow = Math.min(s.cols, s.vis - row * s.cols);
				const rowX = cx - ((inRow - 1) * s.sx) / 2;
				for (let col = 0; col < inRow; col++, i++) {
					const stagger = row % 2 === 1 && !s.tank ? 1.5 : 0;
					let x = rowX + col * s.sx + stagger;
					let y = first + row * s.sy;
					let frame = 0;
					if (!rm && playing) {
						frame = Math.floor(now / 180 + i * 0.5 + u.id * 0.37) % 4;
						if (fighting) {
							x += (Math.random() - 0.5) * 1.4;
							y += (Math.random() - 0.5) * 1.4;
						} else {
							y += Math.sin(now / 160 + i + u.id) * 0.6;
						}
					}
					ctx.drawImage(sprites.get(look + frame)!, x - pw / 2, y - ph / 2, pw, ph);
				}
			}
			// muzzle flashes and powder smoke along the front rank while fighting
			if (fighting && playing) {
				const front = u.side === 'soviet' ? s.bottom - 2 : s.top + 2;
				const dir = u.side === 'soviet' ? 1 : -1;
				const flashes = rm ? 1 : 2;
				for (let k = 0; k < flashes; k++) {
					if (!rm && Math.random() < 0.35) continue;
					const fx = cx + (Math.random() - 0.5) * s.halfW * 1.6;
					this.#muzzleFlash(ctx, fx, front + dir * 3, dir, now + k * 37);
				}
			}
		}
	}

	/** A cartoon muzzle flash: a hot core, a four-point star and a wisp of powder smoke */
	#muzzleFlash(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, now: number) {
		const t = this.reducedMotion ? 0.5 : (now / 90) % 1;
		const r = 3.2 + (1 - t) * 2.4;
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(Math.sin(now / 53) * 0.4 + (dir > 0 ? 0 : Math.PI));
		if (!this.reducedMotion) {
			ctx.globalAlpha = 0.35;
			ctx.fillStyle = '#cfc6a8';
			ctx.beginPath();
			ctx.arc(2, -4 - t * 4, 2.4 + t * 2, 0, Math.PI * 2);
			ctx.fill();
			ctx.globalAlpha = 1;
		}
		ctx.beginPath();
		for (let i = 0; i < 8; i++) {
			const a = (i / 8) * Math.PI * 2;
			const rad = i % 2 === 0 ? r * 1.8 : r * 0.5;
			ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
		}
		ctx.closePath();
		ctx.fillStyle = YELLOW;
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1;
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
		ctx.fillStyle = '#fff6c9';
		ctx.fill();
		ctx.restore();
	}

	#drawTracers(ctx: CanvasRenderingContext2D, geo: Geo, a: Unit, b: Unit, now: number) {
		const cx = laneCenter(geo, a.lane);
		const f = a.side === 'friendly' ? a : b;
		const s = a.side === 'friendly' ? b : a;
		const fy = this.#y(f.y);
		const sy = this.#y(s.y);
		const t = this.reducedMotion ? 0.5 : (now / 140) % 1;
		for (let i = 0; i < 4; i++) {
			const x = cx - 18 + i * 12;
			const p = (t + i * 0.27) % 1;
			const y0 = fy + (sy - fy) * p;
			const dir = i % 2 === 0 ? 1 : -1;
			ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 214, 90, 0.9)' : 'rgba(255, 138, 76, 0.85)';
			ctx.lineWidth = i % 2 === 0 ? 1.6 : 1.2;
			ctx.beginPath();
			ctx.moveTo(x, y0);
			ctx.lineTo(x, y0 + dir * 5);
			ctx.stroke();
		}
	}

	#drawBadges(ctx: CanvasRenderingContext2D, geo: Geo) {
		ctx.font = `700 13px ${FONT}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		const signTop = geo.signY - geo.signH / 2 - 4;
		const signBottom = geo.signY + geo.signH / 2 + 5;
		for (const u of this.#sorted) {
			const cx = laneCenter(geo, u.lane);
			const s = this.#measure(u, this.#y(u.y));
			const label = compactCount(u.count);
			const bw = Math.max(22, ctx.measureText(label).width + 12);
			const bh = 18;
			let by = s.top - bh - 1;
			// never cover a gate sign: slide below it instead
			if (by + bh > signTop && by < signBottom) by = signBottom;
			if (by < 2) by = 2;
			const bx = cx - bw / 2;
			ctx.fillStyle = INK;
			roundRect(ctx, bx + 2, by + 2, bw, bh, 7);
			ctx.fill();
			roundRect(ctx, bx, by, bw, bh, 7);
			ctx.fillStyle = u.side === 'friendly' ? BLUE : RED;
			ctx.fill();
			ctx.strokeStyle = INK;
			ctx.lineWidth = 2;
			ctx.stroke();
			ctx.fillStyle = PAPER;
			ctx.fillText(label, cx, by + bh / 2 + 1);
		}
	}

	#drawParticles(ctx: CanvasRenderingContext2D, step: number) {
		const puff = this.#puff!;
		const soot = this.#soot!;
		for (const p of this.#particles) {
			if (!p.alive) continue;
			p.life -= step;
			if (p.life <= 0) {
				p.alive = false;
				continue;
			}
			const dt = step / 1000;
			p.x += p.vx * dt;
			p.y += p.vy * dt;
			const t = p.life / p.max;
			if (p.kind === 0) {
				p.vy += 220 * dt;
				ctx.globalAlpha = t;
				ctx.fillStyle = p.color;
				ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
			} else if (p.kind === 1) {
				const r = p.size * (1.6 - t * 0.6);
				ctx.globalAlpha = t * 0.7;
				ctx.drawImage(p.color === SOOT ? soot : puff, p.x - r, p.y - r, r * 2, r * 2);
			} else {
				p.vy += 360 * dt;
				ctx.globalAlpha = Math.min(1, t * 1.5);
				ctx.fillStyle = p.color;
				ctx.beginPath();
				ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		ctx.globalAlpha = 1;
	}

	#drawBooms(ctx: CanvasRenderingContext2D, dt: number) {
		for (const b of this.#booms) {
			if (!b.alive) continue;
			if (b.delay > 0) {
				b.delay -= dt;
				continue;
			}
			if (!b.smoked && dt > 0) {
				b.smoked = true;
				for (let i = 0; i < (this.reducedMotion ? 2 : 5); i++) {
					this.#spawn(
						1,
						b.x + (this.#rnd() - 0.5) * b.size,
						b.y,
						(this.#rnd() - 0.5) * 40,
						-24,
						900,
						b.size * 0.5,
						SOOT
					);
				}
			}
			b.age += dt;
			const t = b.age / b.dur;
			if (t >= 1) {
				b.alive = false;
				continue;
			}
			const grow = this.reducedMotion ? 1 : 0.55 + Math.min(1, t * 3) * 0.6;
			const r = b.size * grow;
			ctx.globalAlpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
			// spiky cartoon blast: an ink outline, yellow fill, orange core
			ctx.beginPath();
			for (let i = 0; i < 16; i++) {
				const a = (i / 16) * Math.PI * 2 + b.seed;
				const rad = i % 2 === 0 ? r : r * (0.55 + 0.1 * Math.sin(b.seed + i));
				ctx.lineTo(b.x + Math.cos(a) * rad, b.y + Math.sin(a) * rad * 0.85);
			}
			ctx.closePath();
			ctx.fillStyle = YELLOW;
			ctx.fill();
			ctx.strokeStyle = INK;
			ctx.lineWidth = 2.5;
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(b.x, b.y, r * 0.38, 0, Math.PI * 2);
			ctx.fillStyle = '#ff8a4c';
			ctx.fill();
		}
		ctx.globalAlpha = 1;
	}

	#drawPlane(ctx: CanvasRenderingContext2D, geo: Geo) {
		if (this.#strikeMs <= 0 || this.reducedMotion) return;
		const t = 1 - this.#strikeMs / STRIKE_MS;
		const y = geo.h + 40 - t * (geo.h + 120);
		const x = geo.w / 2 + Math.sin(t * Math.PI) * 18;
		// engine trail, fading behind the plane
		for (let i = 1; i <= 4; i++) {
			ctx.globalAlpha = 0.28 - i * 0.05;
			ctx.beginPath();
			ctx.ellipse(x + Math.sin(i + t * 4) * 2, y + i * 24, 5 + i * 2, 2.4, 0, 0, Math.PI * 2);
			ctx.fillStyle = '#e8e1c4';
			ctx.fill();
		}
		ctx.globalAlpha = 1;
		// shadow on the ground, offset like a low sun
		this.#planeShape(ctx, x + 26, y + 34, 0.9, 'rgba(30, 20, 8, 0.3)', null);
		this.#planeShape(ctx, x, y, 1, KHAKI, INK);
	}

	#planeShape(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		s: number,
		fill: string,
		stroke: string | null
	) {
		ctx.save();
		ctx.translate(x, y);
		ctx.scale(s, s);
		ctx.beginPath();
		// fuselage, wings and tail, pointing up the field
		ctx.moveTo(0, -30);
		ctx.quadraticCurveTo(6, -24, 5, -8);
		ctx.lineTo(38, 0);
		ctx.lineTo(38, 7);
		ctx.lineTo(5, 6);
		ctx.lineTo(4, 20);
		ctx.lineTo(14, 26);
		ctx.lineTo(14, 31);
		ctx.lineTo(0, 28);
		ctx.lineTo(-14, 31);
		ctx.lineTo(-14, 26);
		ctx.lineTo(-4, 20);
		ctx.lineTo(-5, 6);
		ctx.lineTo(-38, 7);
		ctx.lineTo(-38, 0);
		ctx.lineTo(-5, -8);
		ctx.quadraticCurveTo(-6, -24, 0, -30);
		ctx.closePath();
		ctx.fillStyle = fill;
		ctx.fill();
		if (stroke) {
			ctx.strokeStyle = stroke;
			ctx.lineWidth = 2.5;
			ctx.stroke();
			star(ctx, 22, 3.5, 4, PAPER);
			star(ctx, -22, 3.5, 4, PAPER);
			ctx.beginPath();
			ctx.ellipse(0, -16, 2.6, 5, 0, 0, Math.PI * 2);
			ctx.fillStyle = '#bfe3f5';
			ctx.fill();
			ctx.lineWidth = 1.4;
			ctx.stroke();
			// spinning propeller disc at the nose
			ctx.beginPath();
			ctx.ellipse(0, -31, 9, 2.2, 0, 0, Math.PI * 2);
			ctx.fillStyle = 'rgba(255,253,244,0.55)';
			ctx.fill();
			ctx.strokeStyle = 'rgba(17,17,17,0.5)';
			ctx.lineWidth = 1;
			ctx.stroke();
		}
		ctx.restore();
	}

	#drawFogPuffs(ctx: CanvasRenderingContext2D, geo: Geo, now: number) {
		const puff = this.#puff!;
		const t = this.reducedMotion ? 0 : now / 1000;
		ctx.globalAlpha = 0.55;
		for (let i = 0; i < 7; i++) {
			const r = 38 + ((i * 37) % 30);
			const speed = 6 + (i % 3) * 4;
			const span = geo.w + r * 2;
			const x = ((((i * 97 + t * speed) % span) + span) % span) - r;
			const y = geo.fogH * (0.1 + ((i * 53) % 50) / 100);
			ctx.drawImage(puff, x - r, y - r * 0.6, r * 2, r * 1.2);
		}
		ctx.globalAlpha = 1;
	}

	/** Small living lights on the command post: the mast beacon and the sweeping searchlight */
	#drawFortLights(ctx: CanvasRenderingContext2D, geo: Geo, now: number) {
		const { bunkerX: bx, bunkerY: by, bunkerW: bw, bunkerH: bh } = geo;
		const mx = Math.min(geo.w - 10, bx + bw - 8);
		const mtop = by - 34;
		const blink = this.reducedMotion ? 1 : Math.max(0, Math.sin(now / 260));
		ctx.globalAlpha = 0.35 + blink * 0.65;
		ctx.beginPath();
		ctx.arc(mx, mtop - 2, 2.6, 0, Math.PI * 2);
		ctx.fillStyle = RED;
		ctx.fill();
		ctx.globalAlpha = blink * 0.3;
		ctx.beginPath();
		ctx.arc(mx, mtop - 2, 8, 0, Math.PI * 2);
		ctx.fill();
		ctx.globalAlpha = 1;
		// the searchlight's sweep over no man's land
		const sx = Math.min(geo.w - 16, bx + bw + 40);
		const sy = by + bh - 9.5;
		const sweep = this.reducedMotion ? 0 : Math.sin(now / 2600) * 0.45;
		ctx.save();
		ctx.translate(sx, sy);
		ctx.rotate(-Math.PI / 2 + sweep);
		ctx.fillStyle = 'rgba(255, 243, 184, 0.07)';
		ctx.beginPath();
		ctx.moveTo(-3, 0);
		ctx.lineTo(-geo.baseLineY * 0.16, -geo.baseLineY * 0.55);
		ctx.lineTo(geo.baseLineY * 0.16, -geo.baseLineY * 0.55);
		ctx.lineTo(3, 0);
		ctx.closePath();
		ctx.fill();
		ctx.fillStyle = 'rgba(255, 243, 184, 0.06)';
		ctx.beginPath();
		ctx.moveTo(-2, 0);
		ctx.lineTo(-geo.baseLineY * 0.06, -geo.baseLineY * 0.5);
		ctx.lineTo(geo.baseLineY * 0.06, -geo.baseLineY * 0.5);
		ctx.lineTo(2, 0);
		ctx.closePath();
		ctx.fill();
		ctx.restore();
	}

	/** Drifting ash over the field and the occasional distant gun flash on the horizon */
	#drawWeather(ctx: CanvasRenderingContext2D, geo: Geo, now: number) {
		// distant artillery: a soft flicker under the smoke
		const period = 5200;
		const phase = (now % period) / period;
		if (!this.reducedMotion && phase < 0.06) {
			const k = Math.sin((phase / 0.06) * Math.PI);
			ctx.fillStyle = `rgba(255, 214, 140, ${0.13 * k})`;
			ctx.beginPath();
			ctx.ellipse(geo.w * 0.24, geo.fogH * 0.55, 30, 10, 0, 0, Math.PI * 2);
			ctx.fill();
		}
		// ash flakes, drifting down and to the side
		const t = this.reducedMotion ? 0 : now / 1000;
		const span = geo.baseLineY + 16;
		const spanX = geo.w + 16;
		for (let i = 0; i < FLAKES; i++) {
			const speed = 9 + (i % 5) * 3;
			const drift = Math.sin(t * 0.7 + i) * (6 + (i % 3) * 3);
			const x = ((((i * 73.17 + drift + t * (4 + (i % 4))) % spanX) + spanX) % spanX) - 8;
			const y = ((i * 41.3 + t * speed) % span) - 8;
			const r = 0.7 + (i % 3) * 0.45;
			ctx.globalAlpha = 0.18 + (i % 4) * 0.06;
			ctx.beginPath();
			ctx.arc(x, y, r, 0, Math.PI * 2);
			ctx.fillStyle = i % 5 === 0 ? '#d8cbb0' : SNOW;
			ctx.fill();
		}
		ctx.globalAlpha = 1;
	}

	/** Damage on the command post: cracks, dust, smoke and fire as the base loses HP */
	#drawFortState(ctx: CanvasRenderingContext2D, geo: Geo, input: FrameInput, now: number) {
		const ratio = input.baseHp / input.maxHp;
		const { bunkerX: bx, bunkerY: by, bunkerW: bw, bunkerH: bh } = geo;

		// cracks spread across the concrete
		if (ratio < 0.75) {
			ctx.strokeStyle = INK;
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.moveTo(bx + bw * 0.18, by + 2);
			ctx.lineTo(bx + bw * 0.24, by + bh * 0.4);
			ctx.lineTo(bx + bw * 0.2, by + bh * 0.7);
			ctx.moveTo(bx + bw * 0.62, by + bh);
			ctx.lineTo(bx + bw * 0.58, by + bh * 0.58);
			if (ratio < 0.5) {
				ctx.moveTo(bx + bw * 0.86, by + bh);
				ctx.lineTo(bx + bw * 0.8, by + bh * 0.55);
				ctx.lineTo(bx + bw * 0.86, by + bh * 0.3);
				ctx.moveTo(bx + bw * 0.24, by + bh * 0.4);
				ctx.lineTo(bx + bw * 0.38, by + bh * 0.52);
				ctx.lineTo(bx + bw * 0.34, by + bh * 0.8);
			}
			ctx.stroke();
		}

		// a chipped corner with exposed rubble
		if (ratio < 0.5) {
			ctx.beginPath();
			ctx.moveTo(bx + bw, by + 2);
			ctx.lineTo(bx + bw - 10, by + 3);
			ctx.lineTo(bx + bw - 3, by + 12);
			ctx.closePath();
			ctx.fillStyle = '#7a7564';
			ctx.fill();
			ctx.strokeStyle = INK;
			ctx.lineWidth = 1.2;
			ctx.stroke();
		}

		// dust and smoke pouring off the roof
		const puff = this.#soot!;
		if (ratio < 0.5) {
			const t = this.reducedMotion ? 0.4 : (now / 1800) % 1;
			for (let k = 0; k < 3; k++) {
				const p = (t + k / 3) % 1;
				const r = 10 + p * 18;
				ctx.globalAlpha = (1 - p) * 0.7;
				ctx.drawImage(puff, bx + bw * 0.82 - r + p * 10, by - p * 46 - r, r * 2, r * 2);
			}
			ctx.globalAlpha = 1;
		}
		if (ratio < 0.35) {
			const t = this.reducedMotion ? 0.2 : (now / 1300 + 0.5) % 1;
			ctx.globalAlpha = (1 - t) * 0.5;
			const r = 6 + t * 10;
			ctx.drawImage(puff, bx + bw * 0.3 - r, by + bh * 0.3 + t * 18 - r, r * 2, r * 2);
			ctx.globalAlpha = 1;
		}

		// fire on the bunker roof, with rising embers
		if (ratio < 0.25) {
			const flick = this.reducedMotion ? 0 : Math.sin(now / 70) * 2;
			const fx = bx + 12;
			const fy = by + 2;
			ctx.beginPath();
			ctx.moveTo(fx - 7, fy);
			ctx.quadraticCurveTo(fx - 6, fy - 12, fx + flick, fy - 20);
			ctx.quadraticCurveTo(fx + 6, fy - 10, fx + 7, fy);
			ctx.closePath();
			ctx.fillStyle = EMBER;
			ctx.fill();
			ctx.strokeStyle = INK;
			ctx.lineWidth = 1.5;
			ctx.stroke();
			ctx.beginPath();
			ctx.moveTo(fx - 3, fy);
			ctx.quadraticCurveTo(fx, fy - 10, fx + flick * 0.5, fy - 11);
			ctx.quadraticCurveTo(fx + 3, fy - 5, fx + 3, fy);
			ctx.fillStyle = YELLOW;
			ctx.fill();
			if (!this.reducedMotion) {
				for (let k = 0; k < 4; k++) {
					const p = (now / 900 + k / 4) % 1;
					ctx.globalAlpha = (1 - p) * 0.8;
					ctx.beginPath();
					ctx.arc(
						fx + Math.sin(now / 200 + k * 2) * 6 * p,
						fy - p * 34,
						1.4 - p * 0.6,
						0,
						Math.PI * 2
					);
					ctx.fillStyle = k % 2 === 0 ? YELLOW : EMBER;
					ctx.fill();
				}
				ctx.globalAlpha = 1;
			}
		}
	}

	/** The base's HP on a plate on the bunker, with a small bar under the number */
	#drawBaseHp(ctx: CanvasRenderingContext2D, geo: Geo, input: FrameInput, now: number) {
		const { bunkerX: bx, bunkerY: by, bunkerW: bw, bunkerH: bh } = geo;
		const ratio = Math.max(0, Math.min(1, input.baseHp / input.maxHp));
		const pw = Math.min(bw - 14, 86);
		const ph = Math.min(bh - 8, 26);
		const px = bx + bw / 2 - pw / 2;
		const py = by + bh / 2 - ph / 2;
		const pulse = ratio <= 0.3 && !this.reducedMotion ? 1 + Math.sin(now / 160) * 0.04 : 1;
		ctx.save();
		ctx.translate(px + pw / 2, py + ph / 2);
		ctx.scale(pulse, pulse);
		ctx.translate(-pw / 2, -ph / 2);
		roundRect(ctx, 0, 0, pw, ph, 6);
		ctx.fillStyle = PAPER;
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		ctx.stroke();
		// heart
		const hx = 13;
		const hy = ph / 2 - 1;
		ctx.beginPath();
		ctx.moveTo(hx, hy + 6);
		ctx.bezierCurveTo(hx - 9, hy, hx - 5, hy - 7, hx, hy - 3);
		ctx.bezierCurveTo(hx + 5, hy - 7, hx + 9, hy, hx, hy + 6);
		ctx.closePath();
		ctx.fillStyle = RED;
		ctx.fill();
		ctx.lineWidth = 1.5;
		ctx.stroke();
		ctx.font = `700 16px ${FONT}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillStyle = ratio <= 0.3 ? '#b3262b' : INK;
		ctx.fillText(String(input.baseHp), pw / 2 + 8, ph / 2 - 1);
		// bar
		const barX = 24;
		const barW = pw - 30;
		ctx.fillStyle = 'rgba(17,17,17,0.15)';
		ctx.fillRect(barX, ph - 6, barW, 3);
		ctx.fillStyle = ratio > 0.5 ? '#3f9d55' : ratio > 0.25 ? YELLOW : RED;
		ctx.fillRect(barX, ph - 6, barW * ratio, 3);
		ctx.restore();
	}

	#drawWaveBanner(ctx: CanvasRenderingContext2D, geo: Geo, input: FrameInput) {
		if (this.#waveMs <= 0) return;
		const t = this.#waveMs / WAVE_BANNER_MS;
		const a = t > 0.85 ? (1 - t) / 0.15 : t < 0.2 ? t / 0.2 : 1;
		const pop = this.reducedMotion ? 1 : t > 0.85 ? 0.7 + ((1 - t) / 0.15) * 0.3 : 1;
		const text = input.waveLabel(input.wave);
		ctx.save();
		ctx.globalAlpha = Math.max(0, Math.min(1, a));
		ctx.translate(geo.w / 2, geo.h * 0.3);
		ctx.rotate(-0.05);
		ctx.scale(pop, pop);
		ctx.font = `700 30px ${FONT}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		const bw = ctx.measureText(text).width + 66;
		const bh = 46;

		// ribbon tails fluttering out behind the plate
		for (const side of [-1, 1]) {
			ctx.beginPath();
			ctx.moveTo(side * (bw / 2 - 8), -bh / 2 + 7);
			ctx.lineTo(side * (bw / 2 + 26), -bh / 2 + 3);
			ctx.lineTo(side * (bw / 2 + 18), 0);
			ctx.lineTo(side * (bw / 2 + 26), bh / 2 - 3);
			ctx.lineTo(side * (bw / 2 - 8), bh / 2 - 7);
			ctx.closePath();
			ctx.fillStyle = RED;
			ctx.fill();
			ctx.strokeStyle = INK;
			ctx.lineWidth = 2.5;
			ctx.stroke();
		}

		// the plate, notched at both ends
		const plate = () => {
			ctx.beginPath();
			ctx.moveTo(-bw / 2, -bh / 2);
			ctx.lineTo(bw / 2, -bh / 2);
			ctx.lineTo(bw / 2 - 10, 0);
			ctx.lineTo(bw / 2, bh / 2);
			ctx.lineTo(-bw / 2, bh / 2);
			ctx.lineTo(-bw / 2 + 10, 0);
			ctx.closePath();
		};
		ctx.save();
		ctx.translate(5, 5);
		plate();
		ctx.fillStyle = INK;
		ctx.fill();
		ctx.restore();
		plate();
		ctx.fillStyle = YELLOW;
		ctx.fill();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 3.5;
		ctx.stroke();

		// stitched trim and a star at each end
		ctx.strokeStyle = 'rgba(17,17,17,0.4)';
		ctx.lineWidth = 1;
		ctx.setLineDash([4, 4]);
		ctx.beginPath();
		ctx.moveTo(-bw / 2 + 14, -bh / 2 + 5);
		ctx.lineTo(bw / 2 - 14, -bh / 2 + 5);
		ctx.moveTo(-bw / 2 + 14, bh / 2 - 5);
		ctx.lineTo(bw / 2 - 14, bh / 2 - 5);
		ctx.stroke();
		ctx.setLineDash([]);
		star(ctx, -bw / 2 + 18, 0, 7, RED);
		star(ctx, bw / 2 - 18, 0, 7, RED);

		// the wave label
		ctx.fillStyle = INK;
		ctx.fillText(text, 0, 3);
		ctx.restore();
	}
}
