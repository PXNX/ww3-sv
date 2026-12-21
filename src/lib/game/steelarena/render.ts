/*
 * Steel Arena's canvas: the steppe battlefield seen from above, the player's hull and the hostile
 * armor, the harvest and every tracer between them. Purely visual - it reads the rules state and
 * never changes it. World units are CSS pixels at the default zoom.
 */
import {
	ARENA_SIZE,
	ARENA_WALL,
	CLASSES,
	DROP_FALL_MS,
	DROP_RADIUS,
	ENEMY_KINDS,
	PLAYER_TEAM,
	SHAPE_KINDS,
	type ArenaMode,
	type HullKind
} from './config';
import type { Ally, ArenaState, Bullet, Drop, Enemy, Mine, Shape } from './step';
import type { ArenaDecals } from './decals';
import { DROP_COLORS, drawArenaOverlay } from './overlay';
import { isPlayerCamo, playerReloadMs } from './step';
import type { AvatarLook } from '#lib/game/avatar/look.js';
import { drawAgentFace } from '#lib/game/avatar/face.js';

const INK = '#111111';
const PAPER = '#ffffff';
const SAND = '#e8e1bc';
const BLUE = '#4fa8d8';
const RED = '#e5484d';
const MUSTARD = '#ddb93c';
const YELLOW = '#f5c83a';
const STEEL = '#9aa3a8';

// -- Effects the store keeps -------------------------------------------------------------------

export type EffectKind = 'explosion' | 'smoke' | 'ring' | 'spark' | 'popup' | 'strike';

export interface Effect {
	kind: EffectKind;
	x: number;
	y: number;
	size: number;
	ageMs: number;
	durationMs: number;
	/** For popups, whose `size` is their scale */
	text?: string;
	/** For popups and rings */
	color?: string;
	/** For sparks */
	angle?: number;
	/** For strikes: the zone that fired, 0 blue or 1 red */
	team?: number;
}

export interface RenderExtras {
	width: number;
	height: number;
	cameraX: number;
	cameraY: number;
	zoom?: number;
	/** Milliseconds since the page opened, for idle motion */
	timeMs: number;
	reducedMotion: boolean;
	effects?: readonly Effect[];
	shakeX?: number;
	shakeY?: number;
	/** World point the mouse is over, drawn as a reticle */
	aim?: { x: number; y: number } | null;
	/** Squad mates playing the same match on another device */
	mates?: readonly Pick<
		Ally,
		'x' | 'y' | 'angle' | 'turret' | 'classId' | 'hp' | 'maxHp' | 'name' | 'shield' | 'camo'
	>[];
	/** Tread and scorch marks */
	decals?: ArenaDecals;
	/** Draws the map and the arrows, clear of the page's HUD */
	overlay?: { top: number; right: number };
	/** The player's agent, drawn as the driver of their tank */
	look?: AvatarLook;
}

/** Where the camera sits so the player is centered, clamped to the arena edges */
export function cameraFor(
	playerX: number,
	playerY: number,
	width: number,
	height: number,
	zoom = 1
): { x: number; y: number } {
	const halfW = width / (2 * zoom);
	const halfH = height / (2 * zoom);
	const x =
		halfW * 2 >= ARENA_SIZE
			? ARENA_SIZE / 2
			: Math.min(Math.max(playerX, halfW), ARENA_SIZE - halfW);
	const y =
		halfH * 2 >= ARENA_SIZE
			? ARENA_SIZE / 2
			: Math.min(Math.max(playerY, halfH), ARENA_SIZE - halfH);
	return { x, y };
}

/** Blends two #rrggbb colours, keeping the result a CSS colour string */
function mix(hex: string, towards: string, share: number): string {
	const parse = (value: string) => {
		const v = value.replace('#', '');
		return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
	};
	const [r1, g1, b1] = parse(hex);
	const [r2, g2, b2] = parse(towards);
	const channel = (a: number, b: number) => Math.round(a + (b - a) * share);
	return `rgb(${channel(r1, r2)}, ${channel(g1, g2)}, ${channel(b1, b2)})`;
}

/** Mixed colours are pure functions of their inputs, so they are worth remembering */
const mixedColors = new Map<string, string>();

function mixed(color: string, towards: string, share: number): string {
	const key = `${color}|${towards}|${share}`;
	const cached = mixedColors.get(key);
	if (cached) return cached;
	const value = mix(color, towards, share);
	mixedColors.set(key, value);
	return value;
}

/** A bubble's glossy gradient only depends on its colour and roughly its radius */
const vehicleGradients = new Map<string, CanvasGradient>();

function vehicleGradient(
	ctx: CanvasRenderingContext2D,
	color: string,
	radius: number
): CanvasGradient {
	const bucket = Math.max(8, Math.round(radius / 3) * 3);
	const key = `${color}|${bucket}`;
	let gradient = vehicleGradients.get(key);
	if (!gradient) {
		gradient = ctx.createRadialGradient(
			-bucket * 0.35,
			-bucket * 0.42,
			bucket * 0.06,
			0,
			0,
			bucket
		);
		gradient.addColorStop(0, mixed(color, PAPER, 0.78));
		gradient.addColorStop(0.45, mixed(color, PAPER, 0.3));
		gradient.addColorStop(0.82, color);
		gradient.addColorStop(1, mixed(color, INK, 0.3));
		vehicleGradients.set(key, gradient);
	}
	return gradient;
}

/** A spawn zone's tint, cached per colour and radius (drawn translated to the zone center) */
const zoneGradients = new Map<string, CanvasGradient>();

function zoneGradient(
	ctx: CanvasRenderingContext2D,
	color: string,
	radius: number
): CanvasGradient {
	const key = `${color}|${radius}`;
	let gradient = zoneGradients.get(key);
	if (!gradient) {
		gradient = ctx.createRadialGradient(0, 0, radius * 0.15, 0, 0, radius);
		gradient.addColorStop(0, withAlpha(color, 0.03));
		gradient.addColorStop(0.72, withAlpha(color, 0.1));
		gradient.addColorStop(1, withAlpha(color, 0.26));
		zoneGradients.set(key, gradient);
	}
	return gradient;
}

// -- Ground ------------------------------------------------------------------------------------

/** A tiny deterministic generator for decorative scatter (never the game's Random) */
function scatter(seed: number): () => number {
	let value = seed >>> 0;
	return () => {
		value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
		return value / 4294967296;
	};
}

interface Crater {
	x: number;
	y: number;
	radius: number;
	burnt: boolean;
}

const CRATERS: readonly Crater[] = (() => {
	const random = scatter(0x5f3759df);
	const craters: Crater[] = [];
	for (let i = 0; i < 54; i++) {
		craters.push({
			x: ARENA_WALL + random() * (ARENA_SIZE - ARENA_WALL * 2),
			y: ARENA_WALL + random() * (ARENA_SIZE - ARENA_WALL * 2),
			radius: 14 + random() * 48,
			burnt: random() < 0.35
		});
	}
	return craters;
})();

interface Scorch {
	x: number;
	y: number;
	radius: number;
}

const SCORCH: readonly Scorch[] = (() => {
	const random = scatter(0xc0ffee);
	const marks: Scorch[] = [];
	for (let i = 0; i < 26; i++) {
		marks.push({
			x: ARENA_WALL + random() * (ARENA_SIZE - ARENA_WALL * 2),
			y: ARENA_WALL + random() * (ARENA_SIZE - ARENA_WALL * 2),
			radius: 20 + random() * 55
		});
	}
	return marks;
})();

let groundTile: HTMLCanvasElement | null = null;
let groundPatternCache: CanvasPattern | null = null;

/** The steppe floor, baked once into a repeating tile */
function groundPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
	if (!groundTile) {
		groundTile = document.createElement('canvas');
		groundTile.width = 320;
		groundTile.height = 320;
		const tile = groundTile.getContext('2d');
		if (!tile) return null;
		tile.fillStyle = '#c8bb8b';
		tile.fillRect(0, 0, 320, 320);
		const random = scatter(0xbeef);
		for (let i = 0; i < 900; i++) {
			const x = random() * 320;
			const y = random() * 320;
			const r = 0.6 + random() * 2.6;
			const tone = random();
			tile.fillStyle =
				tone < 0.4 ? '#bfb17f' : tone < 0.7 ? '#a99e70' : tone < 0.9 ? '#d3c795' : '#978f63';
			tile.beginPath();
			tile.arc(x, y, r, 0, Math.PI * 2);
			tile.fill();
		}
		// Dry grass tufts
		tile.strokeStyle = '#8f8a58';
		tile.lineWidth = 1;
		for (let i = 0; i < 120; i++) {
			const x = random() * 320;
			const y = random() * 320;
			tile.beginPath();
			tile.moveTo(x, y);
			tile.lineTo(x - 1.5, y - 3.5);
			tile.moveTo(x, y);
			tile.lineTo(x + 2, y - 3);
			tile.stroke();
		}
	}
	groundPatternCache ??= ctx.createPattern(groundTile, 'repeat');
	return groundPatternCache;
}

// -- The arena walls ---------------------------------------------------------------------------

function drawWalls(
	ctx: CanvasRenderingContext2D,
	viewLeft: number,
	viewTop: number,
	viewWidth: number
): void {
	const size = ARENA_SIZE;
	ctx.fillStyle = '#5b5138';
	ctx.fillRect(0, 0, size, ARENA_WALL);
	ctx.fillRect(0, size - ARENA_WALL, size, ARENA_WALL);
	ctx.fillRect(0, 0, ARENA_WALL, size);
	ctx.fillRect(size - ARENA_WALL, 0, ARENA_WALL, size);

	// Inner lip and hazard dashes
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	ctx.strokeRect(ARENA_WALL, ARENA_WALL, size - ARENA_WALL * 2, size - ARENA_WALL * 2);
	ctx.strokeStyle = MUSTARD;
	ctx.lineWidth = 5;
	ctx.setLineDash([18, 16]);
	ctx.strokeRect(
		ARENA_WALL - 7,
		ARENA_WALL - 7,
		size - ARENA_WALL * 2 + 14,
		size - ARENA_WALL * 2 + 14
	);
	ctx.setLineDash([]);

	// Sandbag blocks along the inside of the wall
	const bag = 22;
	const from = Math.max(ARENA_WALL, Math.floor((viewLeft - bag) / bag) * bag);
	const to = Math.min(size - ARENA_WALL, viewLeft + viewWidth + bag);
	for (let x = viewTop < ARENA_WALL + 20 ? from : size; x < to; x += bag) {
		for (let row = 0; row < 2; row++) {
			const y = ARENA_WALL - 10 - row * 9;
			if (x > ARENA_WALL && x < size - ARENA_WALL - bag) {
				ctx.fillStyle = row % 2 === 0 ? '#b3a67a' : '#9c8f64';
				ctx.strokeStyle = 'rgba(17,17,17,0.5)';
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.roundRect(x + (row % 2) * 4, y, bag - 4, 8, 4);
				ctx.fill();
				ctx.stroke();
			}
		}
	}
}

// -- Shapes ------------------------------------------------------------------------------------

/** Turns #rrggbb into an rgba() string */
function withAlpha(hex: string, alpha: number): string {
	const value = hex.replace('#', '');
	const r = parseInt(value.slice(0, 2), 16);
	const g = parseInt(value.slice(2, 4), 16);
	const b = parseInt(value.slice(4, 6), 16);
	return `rgba(${r},${g},${b},${alpha})`;
}

/** A team's home ground: a tinted circle, a slow radar sweep and a flag at the center */
function drawZones(ctx: CanvasRenderingContext2D, state: ArenaState, timeMs: number): void {
	for (const zone of state.zones) {
		const color = zone.team === PLAYER_TEAM ? BLUE : RED;
		ctx.save();
		ctx.translate(zone.x, zone.y);
		ctx.fillStyle = zoneGradient(ctx, color, zone.radius);
		ctx.beginPath();
		ctx.arc(0, 0, zone.radius, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();

		// A radar sweep, so the zone reads as guarded
		const sweep = ((timeMs / 4200) % 1) * Math.PI * 2;
		ctx.fillStyle = withAlpha(color, 0.06);
		ctx.beginPath();
		ctx.moveTo(zone.x, zone.y);
		ctx.arc(zone.x, zone.y, zone.radius, sweep, sweep + 0.55);
		ctx.closePath();
		ctx.fill();

		ctx.strokeStyle = withAlpha(color, 0.6);
		ctx.lineWidth = 2.5;
		ctx.setLineDash([16, 12]);
		ctx.beginPath();
		ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
		ctx.stroke();
		ctx.setLineDash([]);
		ctx.strokeStyle = withAlpha(color, 0.3);
		ctx.lineWidth = 1.5;
		for (const share of [0.66, 0.33]) {
			ctx.beginPath();
			ctx.arc(zone.x, zone.y, zone.radius * share, 0, Math.PI * 2);
			ctx.stroke();
		}

		// The flag on the parade ground
		const wave = Math.sin(timeMs / 300 + zone.team) * 3;
		ctx.fillStyle = '#8c8054';
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.ellipse(zone.x, zone.y + 18, 16, 7, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.moveTo(zone.x, zone.y + 16);
		ctx.lineTo(zone.x, zone.y - 24);
		ctx.stroke();
		ctx.fillStyle = color;
		ctx.beginPath();
		ctx.moveTo(zone.x + 1, zone.y - 22);
		ctx.quadraticCurveTo(zone.x + 18, zone.y - 20 + wave, zone.x + 30, zone.y - 14);
		ctx.quadraticCurveTo(zone.x + 18, zone.y - 10 - wave, zone.x + 1, zone.y - 8);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
	}
}

// -- Shapes ------------------------------------------------------------------------------------

function drawCrate(ctx: CanvasRenderingContext2D, shape: Shape): void {
	const s = shape.radius;
	ctx.save();
	ctx.translate(shape.x, shape.y);
	ctx.rotate(shape.rotation);
	ctx.fillStyle = '#a97a45';
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.rect(-s * 0.8, -s * 0.8, s * 1.6, s * 1.6);
	ctx.fill();
	ctx.stroke();
	ctx.strokeStyle = '#7d562f';
	ctx.lineWidth = 1.5;
	for (let i = -1; i <= 1; i++) {
		ctx.beginPath();
		ctx.moveTo(-s * 0.8, i * s * 0.45);
		ctx.lineTo(s * 0.8, i * s * 0.45);
		ctx.stroke();
	}
	// Stencilled star
	ctx.fillStyle = MUSTARD;
	ctx.beginPath();
	for (let i = 0; i < 5; i++) {
		const angle = -Math.PI / 2 + (i * 2 * Math.PI * 2) / 5;
		const px = Math.cos(angle) * s * 0.34;
		const py = Math.sin(angle) * s * 0.34;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();
	ctx.fill();
	ctx.restore();
}

function drawSandbag(ctx: CanvasRenderingContext2D, shape: Shape): void {
	const s = shape.radius;
	ctx.save();
	ctx.translate(shape.x, shape.y);
	ctx.rotate(shape.rotation * 0.3);
	for (let ring = 0; ring < 2; ring++) {
		const radius = s * (0.72 - ring * 0.18);
		const count = 8 - ring * 2;
		for (let i = 0; i < count; i++) {
			const angle = (i / count) * Math.PI * 2 + ring * 0.3;
			const x = Math.cos(angle) * radius;
			const y = Math.sin(angle) * radius;
			ctx.fillStyle = ring === 0 ? '#c9b98a' : '#b6a678';
			ctx.strokeStyle = INK;
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.roundRect(x - s * 0.28, y - s * 0.17, s * 0.56, s * 0.34, s * 0.16);
			ctx.fill();
			ctx.stroke();
		}
	}
	ctx.fillStyle = '#8c7f55';
	ctx.beginPath();
	ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawFuel(ctx: CanvasRenderingContext2D, shape: Shape): void {
	const s = shape.radius;
	ctx.save();
	ctx.translate(shape.x, shape.y);
	ctx.rotate(shape.rotation * 0.2);
	ctx.fillStyle = '#7d8253';
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.arc(0, 0, s * 0.78, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.strokeStyle = '#5d613d';
	ctx.lineWidth = 1.5;
	ctx.beginPath();
	ctx.arc(0, 0, s * 0.52, 0, Math.PI * 2);
	ctx.stroke();
	ctx.fillStyle = MUSTARD;
	ctx.beginPath();
	ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2);
	ctx.fill();
	// Flame stencil
	ctx.fillStyle = INK;
	ctx.beginPath();
	ctx.moveTo(0, -s * 0.08);
	ctx.quadraticCurveTo(s * 0.12, s * 0.06, 0, s * 0.16);
	ctx.quadraticCurveTo(-s * 0.12, s * 0.06, 0, -s * 0.08);
	ctx.fill();
	ctx.restore();
}

function drawRadar(ctx: CanvasRenderingContext2D, shape: Shape, timeMs: number): void {
	const s = shape.radius;
	ctx.save();
	ctx.translate(shape.x, shape.y);
	ctx.fillStyle = '#6b7750';
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.roundRect(-s * 0.7, -s * 0.35, s * 1.4, s * 0.8, 4);
	ctx.fill();
	ctx.stroke();
	// Mast
	ctx.fillStyle = STEEL;
	ctx.beginPath();
	ctx.rect(-s * 0.08, -s * 0.75, s * 0.16, s * 0.45);
	ctx.fill();
	ctx.stroke();
	// Dish
	ctx.fillStyle = '#cfc7a8';
	ctx.beginPath();
	ctx.ellipse(0, -s * 0.8, s * 0.62, s * 0.3, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	// Sweep
	const sweep = (timeMs / 900) % (Math.PI * 2);
	ctx.strokeStyle = 'rgba(245,200,58,0.8)';
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(0, -s * 0.8);
	ctx.lineTo(Math.cos(sweep) * s * 0.55, -s * 0.8 + Math.sin(sweep) * s * 0.26);
	ctx.stroke();
	ctx.restore();
}

function drawShape(ctx: CanvasRenderingContext2D, shape: Shape, timeMs: number): void {
	switch (shape.kind) {
		case 'crate':
			drawCrate(ctx, shape);
			break;
		case 'sandbag':
			drawSandbag(ctx, shape);
			break;
		case 'fuel':
			drawFuel(ctx, shape);
			break;
		case 'radar':
			drawRadar(ctx, shape, timeMs);
			break;
	}
	if (shape.flashMs > 0) {
		ctx.save();
		ctx.globalAlpha = Math.min(0.7, shape.flashMs / 120);
		ctx.fillStyle = PAPER;
		ctx.beginPath();
		ctx.arc(shape.x, shape.y, shape.radius, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
	}
	// A thin damage ring, so a chipped heavy shape reads as chipped
	if (shape.hp < shape.maxHp) {
		ctx.save();
		ctx.strokeStyle = 'rgba(17,17,17,0.25)';
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.arc(shape.x, shape.y, shape.radius + 4, 0, Math.PI * 2);
		ctx.stroke();
		ctx.strokeStyle = SHAPE_KINDS[shape.kind].xp >= 20 ? MUSTARD : '#d8cfa7';
		ctx.beginPath();
		ctx.arc(
			shape.x,
			shape.y,
			shape.radius + 4,
			-Math.PI / 2,
			-Math.PI / 2 + (shape.hp / shape.maxHp) * Math.PI * 2
		);
		ctx.stroke();
		ctx.restore();
	}
}

/** A laid mine: a squat disc with a blinking fuse light once it is armed */
function drawMine(ctx: CanvasRenderingContext2D, mine: Mine, timeMs: number): void {
	const armed = mine.armMs <= 0;
	ctx.save();
	ctx.translate(mine.x, mine.y);
	ctx.fillStyle = 'rgba(17,17,17,0.18)';
	ctx.beginPath();
	ctx.ellipse(2, 3, 9, 6, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = armed ? '#3d3d33' : '#6b6b5a';
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.arc(0, 0, 7, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	if (armed) {
		const blink = (Math.sin(timeMs / 140) + 1) / 2;
		ctx.fillStyle = `rgba(229,72,77,${0.4 + blink * 0.6})`;
		ctx.beginPath();
		ctx.arc(0, 0, 3, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = 'rgba(229,72,77,0.3)';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.arc(0, 0, 12, 0, Math.PI * 2);
		ctx.stroke();
	} else {
		ctx.fillStyle = MUSTARD;
		ctx.beginPath();
		ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}

// -- Tanks -------------------------------------------------------------------------------------

interface VehicleStyle {
	hull: HullKind;
	radius: number;
	body: string;
	bodyDark: string;
	turret: string;
	barrels: number;
	spread: number;
	barrelLength: number;
	flashMs: number;
	friendly: boolean;
	/** The boss gets war paint and a crown of spikes */
	boss?: boolean;
	/** 0 to 1, how bright the muzzle flash is this frame */
	muzzle: number;
	/** The agent's look, drawn as the driver in the hatch of a player's tank */
	look?: AvatarLook;
}

function drawTracks(ctx: CanvasRenderingContext2D, radius: number, dark: string): void {
	const length = radius * 2.1;
	const width = radius * 0.58;
	for (const side of [-1, 1]) {
		const centerY = side * radius * 0.72;
		ctx.fillStyle = dark;
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.roundRect(-length / 2, centerY - width / 2, length, width, 4);
		ctx.fill();
		ctx.stroke();
		ctx.strokeStyle = 'rgba(255,255,255,0.18)';
		ctx.lineWidth = 1.5;
		for (let x = -length / 2 + 6; x < length / 2 - 3; x += 8) {
			ctx.beginPath();
			ctx.moveTo(x, centerY - width / 2 + 2);
			ctx.lineTo(x, centerY + width / 2 - 2);
			ctx.stroke();
		}
	}
}

function drawWheels(ctx: CanvasRenderingContext2D, radius: number, dark: string): void {
	for (const side of [-1, 1]) {
		for (let i = -1; i <= 1; i++) {
			const x = i * radius * 0.72;
			const y = side * radius * 0.78;
			ctx.fillStyle = '#2b2b25';
			ctx.strokeStyle = INK;
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.arc(x, y, radius * 0.26, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = dark;
			ctx.beginPath();
			ctx.arc(x, y, radius * 0.1, 0, Math.PI * 2);
			ctx.fill();
		}
	}
}

/** The hull plate, pointed at the front */
function hullPath(ctx: CanvasRenderingContext2D, radius: number): void {
	ctx.beginPath();
	ctx.moveTo(-radius * 0.95, -radius * 0.6);
	ctx.lineTo(radius * 0.45, -radius * 0.62);
	ctx.lineTo(radius * 1.02, 0);
	ctx.lineTo(radius * 0.45, radius * 0.62);
	ctx.lineTo(-radius * 0.95, radius * 0.6);
	ctx.closePath();
}

function drawHull(ctx: CanvasRenderingContext2D, style: VehicleStyle, timeMs: number): void {
	const { radius, hull } = style;
	switch (hull) {
		case 'tracks':
			drawTracks(ctx, radius, style.bodyDark);
			break;
		case 'wheels':
			drawWheels(ctx, radius, style.bodyDark);
			break;
		case 'truck': {
			// Three pairs of wheels under a long chassis
			for (const side of [-1, 1]) {
				for (let i = -1; i <= 1; i++) {
					ctx.fillStyle = '#2b2b25';
					ctx.strokeStyle = INK;
					ctx.lineWidth = 1.5;
					ctx.beginPath();
					ctx.arc(i * radius * 0.62, side * radius * 0.72, radius * 0.22, 0, Math.PI * 2);
					ctx.fill();
					ctx.stroke();
				}
			}
			break;
		}
		case 'drone':
		case 'quad':
			break;
	}

	if (hull === 'drone') {
		// A loitering wing: triangle body, tail fin, spinning prop
		ctx.fillStyle = style.body;
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(radius * 1.15, 0);
		ctx.lineTo(-radius * 0.75, -radius * 0.95);
		ctx.lineTo(-radius * 0.45, 0);
		ctx.lineTo(-radius * 0.75, radius * 0.95);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = style.bodyDark;
		ctx.beginPath();
		ctx.roundRect(-radius * 0.9, -radius * 0.12, radius * 0.6, radius * 0.24, 2);
		ctx.fill();
		ctx.stroke();
		ctx.strokeStyle = 'rgba(17,17,17,0.55)';
		ctx.lineWidth = 2;
		const prop = Math.sin(timeMs / 18) * radius * 0.8;
		ctx.beginPath();
		ctx.moveTo(-radius * 0.9, -prop);
		ctx.lineTo(-radius * 0.9, prop);
		ctx.stroke();
		ctx.fillStyle = RED;
		ctx.beginPath();
		ctx.arc(radius * 0.9, 0, radius * 0.16, 0, Math.PI * 2);
		ctx.fill();
		return;
	}

	if (hull === 'quad') {
		// FPV quad: X frame, four rotors, a camera eye
		ctx.fillStyle = style.bodyDark;
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		for (const [sx, sy] of [
			[-1, -1],
			[1, -1],
			[-1, 1],
			[1, 1]
		]) {
			const armAngle = Math.atan2(sy, sx);
			ctx.save();
			ctx.rotate(armAngle);
			ctx.fillStyle = style.bodyDark;
			ctx.strokeStyle = INK;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.roundRect(0, -radius * 0.11, radius * 0.82, radius * 0.22, 2);
			ctx.fill();
			ctx.stroke();
			ctx.translate(radius * 0.82, 0);
			ctx.fillStyle = 'rgba(255,255,255,0.35)';
			ctx.beginPath();
			ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
			ctx.fill();
			ctx.strokeStyle = 'rgba(17,17,17,0.45)';
			ctx.lineWidth = 1.5;
			ctx.stroke();
			ctx.restore();
		}
		ctx.fillStyle = style.body;
		ctx.beginPath();
		ctx.roundRect(-radius * 0.42, -radius * 0.32, radius * 0.84, radius * 0.64, 4);
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = '#2b2b25';
		ctx.beginPath();
		ctx.arc(radius * 0.3, 0, radius * 0.17, 0, Math.PI * 2);
		ctx.fill();
		return;
	}

	if (style.boss) {
		// Spikes all around the plate
		ctx.fillStyle = '#d9d4c2';
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		for (let i = 0; i < 10; i++) {
			const angle = (i / 10) * Math.PI * 2;
			ctx.save();
			ctx.rotate(angle);
			ctx.beginPath();
			ctx.moveTo(radius * 0.8, -radius * 0.14);
			ctx.lineTo(radius * 1.24, 0);
			ctx.lineTo(radius * 0.8, radius * 0.14);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			ctx.restore();
		}
	}

	// Ground vehicles share the hull plate
	hullPath(ctx, radius);
	ctx.fillStyle = style.body;
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5;
	ctx.stroke();
	// Panel seams
	ctx.strokeStyle = 'rgba(17,17,17,0.22)';
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(-radius * 0.25, -radius * 0.55);
	ctx.lineTo(-radius * 0.25, radius * 0.55);
	ctx.moveTo(radius * 0.3, -radius * 0.5);
	ctx.lineTo(radius * 0.3, radius * 0.5);
	ctx.stroke();
	if (style.boss) {
		// Hazard paint across the front plate
		ctx.save();
		hullPath(ctx, radius * 0.94);
		ctx.clip();
		ctx.fillStyle = YELLOW;
		for (let i = -3; i < 4; i++) {
			ctx.beginPath();
			ctx.moveTo(radius * 0.42, i * radius * 0.36);
			ctx.lineTo(radius * 0.95, i * radius * 0.36 + radius * 0.3);
			ctx.lineTo(radius * 0.95, i * radius * 0.36 + radius * 0.48);
			ctx.lineTo(radius * 0.42, i * radius * 0.36 + radius * 0.18);
			ctx.closePath();
			ctx.fill();
		}
		ctx.restore();
	}
	if (hull === 'truck') {
		// A cab at the front of the chassis
		ctx.fillStyle = style.bodyDark;
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.roundRect(radius * 0.35, -radius * 0.5, radius * 0.55, radius, 4);
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = '#cfe4ea';
		ctx.beginPath();
		ctx.roundRect(radius * 0.62, -radius * 0.3, radius * 0.16, radius * 0.6, 2);
		ctx.fill();
	}
}

function drawTurret(ctx: CanvasRenderingContext2D, style: VehicleStyle, muzzle: number): void {
	const { radius, barrels, spread, barrelLength } = style;
	// Barrel tips first so the turret dome sits over their roots
	for (let i = 0; i < barrels; i++) {
		const angle = (i - (barrels - 1) / 2) * spread;
		ctx.save();
		ctx.rotate(angle);
		// The gun kicks back when it fires
		ctx.translate(-muzzle * radius * 0.55, 0);
		ctx.fillStyle = '#4a4a42';
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		const width = Math.max(3.5, radius * 0.16);
		ctx.beginPath();
		ctx.roundRect(radius * 0.2, -width / 2, barrelLength, width, width / 2);
		ctx.fill();
		ctx.stroke();
		// Muzzle brake
		ctx.fillStyle = '#2b2b25';
		ctx.beginPath();
		ctx.roundRect(
			radius * 0.2 + barrelLength - width * 0.9,
			-width * 0.8,
			width * 1.3,
			width * 1.6,
			1.5
		);
		ctx.fill();
		if (muzzle > 0.12) {
			// A star of fire at the tip
			const tip = radius * 0.2 + barrelLength + 3;
			const flare = width * (1.6 + muzzle * 4);
			for (const [color, scale] of [
				['#e5682d', 1],
				[YELLOW, 0.7],
				[PAPER, 0.36]
			] as const) {
				ctx.fillStyle = color;
				ctx.beginPath();
				ctx.moveTo(tip - 2, -flare * 0.4 * scale);
				ctx.lineTo(tip + flare * 0.7 * scale, -flare * 0.62 * scale);
				ctx.lineTo(tip + flare * 0.8 * scale, -flare * 0.2 * scale);
				ctx.lineTo(tip + flare * 1.9 * scale, 0);
				ctx.lineTo(tip + flare * 0.8 * scale, flare * 0.2 * scale);
				ctx.lineTo(tip + flare * 0.7 * scale, flare * 0.62 * scale);
				ctx.lineTo(tip - 2, flare * 0.4 * scale);
				ctx.closePath();
				ctx.fill();
			}
		}
		ctx.restore();
	}
	// Turret dome
	ctx.fillStyle = style.turret;
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5;
	ctx.beginPath();
	ctx.arc(0, 0, radius * 0.52, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = style.bodyDark;
	ctx.beginPath();
	ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
	ctx.fill();
	// Commander's cupola
	ctx.strokeStyle = 'rgba(17,17,17,0.35)';
	ctx.lineWidth = 1.5;
	ctx.beginPath();
	ctx.arc(-radius * 0.2, -radius * 0.2, radius * 0.1, 0, Math.PI * 2);
	ctx.stroke();
}

function drawVehicle(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	angle: number,
	turret: number,
	style: VehicleStyle,
	timeMs: number
): void {
	const flying = style.hull === 'drone' || style.hull === 'quad';
	const hover = flying ? Math.sin(timeMs / 220) * 2 : 0;
	ctx.save();
	ctx.translate(x, y);
	// Ground shadow
	ctx.fillStyle = 'rgba(17,17,17,0.18)';
	ctx.beginPath();
	ctx.ellipse(4, 5 + hover, style.radius * 1.05, style.radius * 0.78, angle, 0, Math.PI * 2);
	ctx.fill();
	ctx.translate(0, -hover);
	ctx.save();
	ctx.rotate(angle);
	drawHull(ctx, style, timeMs);
	ctx.restore();
	ctx.save();
	ctx.rotate(turret);
	drawTurret(ctx, style, style.muzzle);
	ctx.restore();
	if (style.look) {
		// The driver in the hatch: a small head, kept upright whichever way the turret points
		drawAgentFace(ctx, 0, 0, Math.max(4.5, style.radius * 0.55), style.look);
	}
	if (style.flashMs > 0) {
		ctx.globalAlpha = Math.min(0.75, style.flashMs / 120);
		ctx.fillStyle = PAPER;
		ctx.beginPath();
		ctx.arc(0, 0, style.radius * 1.05, 0, Math.PI * 2);
		ctx.fill();
		ctx.globalAlpha = 1;
	}
	ctx.restore();
}

/** The flash of a gun that fired a moment ago */
function muzzleStyle(cooldownMs: number, reloadMs: number): number {
	if (reloadMs <= 0) return 0;
	const since = reloadMs - cooldownMs;
	if (since < 0 || since > 90) return 0;
	return 0.55 * (1 - since / 90);
}

function playerStyle(state: ArenaState, look?: AvatarLook): VehicleStyle {
	const cls = CLASSES[state.player.classId];
	return {
		hull: cls.hull,
		radius: state.player.radius,
		body: BLUE,
		bodyDark: '#2f6f92',
		turret: MUSTARD,
		barrels: cls.barrels,
		spread: cls.spread,
		barrelLength: cls.barrelLength,
		flashMs: state.player.flashMs,
		friendly: true,
		muzzle: muzzleStyle(state.player.cooldownMs, playerReloadMs(state)),
		look
	};
}

function enemyStyle(enemy: Enemy, mode: ArenaMode): VehicleStyle {
	const def = ENEMY_KINDS[enemy.kind];
	const drone = enemy.kind === 'shahed';
	const quad = enemy.kind === 'fpv';
	// In team deathmatch the player's team reads blue, the other red; in free-for-all everyone
	// but the player is hostile red.
	const ally = mode === 'tdm' && enemy.team === PLAYER_TEAM;
	if (def.boss) {
		return {
			hull: def.hull,
			radius: enemy.radius,
			body: '#5a2436',
			bodyDark: '#2e1420',
			turret: '#8f2f3f',
			barrels: def.volley,
			spread: 0.16,
			barrelLength: def.barrelLength,
			flashMs: enemy.flashMs,
			friendly: false,
			boss: true,
			muzzle: muzzleStyle(enemy.cooldownMs, def.reloadMs)
		};
	}
	const body = drone ? '#5c5f52' : quad ? '#6b6b63' : ally ? '#3f7fa6' : '#c2413f';
	const bodyDark = drone ? '#3f4238' : quad ? '#4a4a42' : ally ? '#2b5a78' : '#7e2a2a';
	return {
		hull: def.hull,
		radius: enemy.radius,
		body,
		bodyDark,
		turret: SAND,
		barrels: def.volley > 0 ? def.volley : 0,
		spread: def.volley > 1 ? 0.16 : 0,
		barrelLength: def.barrelLength,
		flashMs: enemy.flashMs,
		friendly: ally,
		muzzle: muzzleStyle(enemy.cooldownMs, def.reloadMs)
	};
}

function drawHealthBar(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
	hp: number,
	maxHp: number,
	friendly: boolean
): void {
	if (hp >= maxHp) return;
	const width = radius * 2;
	const height = 4;
	const left = x - width / 2;
	const top = y - radius - 10;
	ctx.fillStyle = 'rgba(17,17,17,0.55)';
	ctx.beginPath();
	ctx.roundRect(left - 1, top - 1, width + 2, height + 2, 2);
	ctx.fill();
	ctx.fillStyle = friendly ? YELLOW : RED;
	ctx.beginPath();
	ctx.roundRect(left, top, width * Math.max(0, hp / maxHp), height, 2);
	ctx.fill();
}

// -- Bullets -----------------------------------------------------------------------------------

function drawBullet(ctx: CanvasRenderingContext2D, bullet: Bullet, mode: ArenaMode): void {
	const angle = Math.atan2(bullet.vy, bullet.vx);
	// In team deathmatch the player's team fires pale blue tracers, the other side red ones
	const ally = mode === 'tdm' && bullet.owner === 'enemy' && bullet.team === PLAYER_TEAM;
	ctx.save();
	ctx.translate(bullet.x, bullet.y);
	ctx.rotate(angle);
	if (bullet.rocket) {
		// Smoke trail
		for (let i = 1; i <= 3; i++) {
			ctx.fillStyle = `rgba(90,90,80,${0.22 - i * 0.05})`;
			ctx.beginPath();
			ctx.arc(-i * 9, (i % 2 === 0 ? 1 : -1) * 1.5, 3.5 + i, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.fillStyle = bullet.owner === 'player' ? '#6b6b63' : '#4a4a42';
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.roundRect(-7, -2.6, 14, 5.2, 2);
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = bullet.owner === 'player' ? MUSTARD : ally ? BLUE : RED;
		ctx.beginPath();
		ctx.moveTo(7, 0);
		ctx.lineTo(2, -2.4);
		ctx.lineTo(2, 2.4);
		ctx.closePath();
		ctx.fill();
	} else {
		const color = bullet.owner === 'player' ? YELLOW : ally ? '#8fd8ff' : '#ff8a7a';
		const glow =
			bullet.owner === 'player'
				? 'rgba(245,200,58,0.35)'
				: ally
					? 'rgba(79,168,216,0.35)'
					: 'rgba(229,72,77,0.35)';
		ctx.fillStyle = glow;
		ctx.beginPath();
		ctx.arc(0, 0, bullet.radius * 2.4, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = color;
		ctx.strokeStyle = INK;
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.roundRect(
			-bullet.radius * 1.8,
			-bullet.radius * 0.8,
			bullet.radius * 3.6,
			bullet.radius * 1.6,
			bullet.radius
		);
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = PAPER;
		ctx.beginPath();
		ctx.arc(bullet.radius * 0.5, 0, bullet.radius * 0.45, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}

// -- Effects -----------------------------------------------------------------------------------

/** A cartoon blast: a flash, a boiling fireball that turns to smoke, and scrap flying off */
function drawExplosion(
	ctx: CanvasRenderingContext2D,
	effect: Effect,
	progress: number,
	fade: number
): void {
	const { x, y, size } = effect;
	const grow = 1 - (1 - progress) ** 3;
	const seed = x * 0.37 + y * 0.13;
	ctx.save();
	ctx.translate(x, y);
	// Smoke under the fire, drifting apart
	for (let i = 0; i < 6; i++) {
		const angle = (i / 6) * Math.PI * 2 + seed;
		const reach = size * (0.25 + grow * 0.75);
		ctx.fillStyle = `rgba(52,47,40,${fade * 0.45})`;
		ctx.beginPath();
		ctx.arc(
			Math.cos(angle) * reach,
			Math.sin(angle) * reach - progress * 10,
			size * (0.2 + progress * 0.22),
			0,
			Math.PI * 2
		);
		ctx.fill();
	}
	if (progress < 0.6) {
		const heat = 1 - progress / 0.6;
		const blobs = [
			{ color: '#e5682d', scale: 0.92 },
			{ color: YELLOW, scale: 0.68 },
			{ color: PAPER, scale: 0.36 }
		];
		for (const [index, { color, scale }] of blobs.entries()) {
			const radius = size * scale * (0.35 + grow * 0.65) * (0.45 + heat * 0.55);
			ctx.beginPath();
			for (let i = 0; i <= 18; i++) {
				const angle = (i / 18) * Math.PI * 2;
				const bump = 1 + 0.16 * Math.sin(i * 2.1 + seed + index);
				ctx.lineTo(Math.cos(angle) * radius * bump, Math.sin(angle) * radius * bump);
			}
			ctx.closePath();
			ctx.fillStyle = color;
			ctx.fill();
			if (index === 0) {
				ctx.strokeStyle = INK;
				ctx.lineWidth = 2.5;
				ctx.stroke();
			}
		}
	}
	// Scrap metal
	const scraps = Math.min(11, 4 + Math.round(size / 8));
	ctx.fillStyle = INK;
	ctx.globalAlpha = Math.min(1, fade * 1.8);
	for (let i = 0; i < scraps; i++) {
		const angle = (i / scraps) * Math.PI * 2 + seed * 1.7;
		const reach = size * (0.3 + grow * (0.9 + ((i * 37) % 10) * 0.07));
		const chunk = 2 + ((i * 13) % 4);
		ctx.save();
		ctx.translate(Math.cos(angle) * reach, Math.sin(angle) * reach);
		ctx.rotate(angle * 3 + progress * 9);
		ctx.fillRect(-chunk, -chunk * 0.6, chunk * 2, chunk * 1.2);
		ctx.restore();
	}
	ctx.restore();
}

/** A supply crate: a parachute while it falls, then a glowing box with its sign */
function drawDrop(ctx: CanvasRenderingContext2D, drop: Drop, timeMs: number, still: boolean): void {
	const color = DROP_COLORS[drop.kind];
	const fall = drop.fallMs / DROP_FALL_MS;
	// About to vanish: it blinks
	if (drop.lifeMs < 4000 && Math.floor(drop.lifeMs / 220) % 2 === 0) return;
	const bob = still ? 0 : Math.sin(timeMs / 260 + drop.id) * 2;
	ctx.save();
	ctx.translate(drop.x, drop.y);
	ctx.fillStyle = 'rgba(17,17,17,0.22)';
	ctx.beginPath();
	ctx.ellipse(0, 10, 15 * (1 - fall * 0.4), 6 * (1 - fall * 0.4), 0, 0, Math.PI * 2);
	ctx.fill();
	if (fall <= 0) {
		const pulse = still ? 0.5 : (Math.sin(timeMs / 240) + 1) / 2;
		ctx.strokeStyle = color;
		ctx.globalAlpha = 0.35 + pulse * 0.5;
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.arc(0, 0, DROP_RADIUS + 5 + pulse * 5, 0, Math.PI * 2);
		ctx.stroke();
		ctx.globalAlpha = 1;
	}
	ctx.translate(0, -fall * 120 + bob * (1 - fall));
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	if (fall > 0) {
		ctx.beginPath();
		ctx.moveTo(-11, -8);
		ctx.lineTo(-24, -40);
		ctx.moveTo(11, -8);
		ctx.lineTo(24, -40);
		ctx.stroke();
		ctx.fillStyle = PAPER;
		ctx.beginPath();
		ctx.arc(0, -40, 25, Math.PI, 0);
		ctx.closePath();
		ctx.fill();
		ctx.fillStyle = color;
		ctx.beginPath();
		ctx.ellipse(0, -40, 9, 25, 0, Math.PI, 0);
		ctx.fill();
		ctx.beginPath();
		ctx.arc(0, -40, 25, Math.PI, 0);
		ctx.closePath();
		ctx.stroke();
	}
	ctx.fillStyle = color;
	ctx.lineWidth = 2.5;
	ctx.beginPath();
	ctx.roundRect(-13, -13, 26, 26, 5);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = PAPER;
	ctx.lineWidth = 1.5;
	ctx.beginPath();
	if (drop.kind === 'repair') {
		ctx.rect(-3, -9, 6, 18);
		ctx.rect(-9, -3, 18, 6);
		ctx.fill();
	} else if (drop.kind === 'overdrive') {
		ctx.moveTo(3, -10);
		ctx.lineTo(-7, 2);
		ctx.lineTo(-1, 2);
		ctx.lineTo(-3, 10);
		ctx.lineTo(7, -2);
		ctx.lineTo(1, -2);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
	} else {
		ctx.moveTo(0, -9);
		ctx.lineTo(8, -6);
		ctx.quadraticCurveTo(8, 5, 0, 10);
		ctx.quadraticCurveTo(-8, 5, -8, -6);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
	}
	ctx.restore();
}

/** The bubble of an active shield */
function drawShield(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
	timeMs: number,
	/** 0 to 1, fades out at the end */
	strength: number
): void {
	const reach = radius + 11 + Math.sin(timeMs / 90) * 1.2;
	ctx.save();
	ctx.globalAlpha = strength;
	ctx.fillStyle = 'rgba(108,198,240,0.24)';
	ctx.strokeStyle = '#bfeaff';
	ctx.lineWidth = 3;
	ctx.beginPath();
	for (let i = 0; i <= 6; i++) {
		const angle = (i / 6) * Math.PI * 2 + timeMs / 900;
		ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
	}
	ctx.closePath();
	ctx.fill();
	ctx.stroke();
	ctx.restore();
}

function drawEffect(ctx: CanvasRenderingContext2D, effect: Effect): void {
	const progress = Math.min(1, effect.ageMs / effect.durationMs);
	const fade = 1 - progress;
	switch (effect.kind) {
		case 'explosion':
			drawExplosion(ctx, effect, progress, fade);
			break;
		case 'smoke': {
			ctx.fillStyle = `rgba(80,78,66,${fade * 0.4})`;
			ctx.beginPath();
			ctx.arc(
				effect.x + progress * 8,
				effect.y - progress * 16,
				effect.size * (0.6 + progress),
				0,
				Math.PI * 2
			);
			ctx.fill();
			break;
		}
		case 'ring': {
			// A shock wave racing outwards
			ctx.strokeStyle = effect.color ?? YELLOW;
			ctx.globalAlpha = fade;
			ctx.lineWidth = 2 + fade * 6;
			ctx.beginPath();
			ctx.arc(effect.x, effect.y, effect.size * (1 - (1 - progress) ** 3), 0, Math.PI * 2);
			ctx.stroke();
			ctx.globalAlpha = 1;
			break;
		}
		case 'spark': {
			const angle = effect.angle ?? 0;
			ctx.lineCap = 'round';
			for (let i = -2; i <= 2; i++) {
				const spread = angle + i * 0.42;
				const reach = effect.size * (0.5 + ((i * i * 7) % 5) * 0.16);
				const from = reach * progress;
				const to = reach * Math.min(1.2, progress + 0.45);
				ctx.strokeStyle = i % 2 === 0 ? `rgba(245,200,58,${fade})` : `rgba(255,255,255,${fade})`;
				ctx.lineWidth = 2.5 * fade + 0.5;
				ctx.beginPath();
				ctx.moveTo(effect.x + Math.cos(spread) * from, effect.y + Math.sin(spread) * from);
				ctx.lineTo(effect.x + Math.cos(spread) * to, effect.y + Math.sin(spread) * to);
				ctx.stroke();
			}
			ctx.lineCap = 'butt';
			break;
		}
		case 'popup': {
			ctx.save();
			// Pops in a little too big, settles, then floats off
			const pop = effect.ageMs < 110 ? 0.6 + (effect.ageMs / 110) * 0.65 : 1;
			ctx.globalAlpha = Math.min(1, fade * 2.2);
			ctx.translate(effect.x, effect.y - progress * 30);
			ctx.scale(pop * effect.size, pop * effect.size);
			ctx.font = '800 15px "Baloo 2", system-ui, sans-serif';
			ctx.textAlign = 'center';
			ctx.lineJoin = 'round';
			ctx.lineWidth = 4;
			ctx.strokeStyle = INK;
			ctx.fillStyle = effect.color ?? YELLOW;
			const text = effect.text ?? '';
			ctx.strokeText(text, 0, 0);
			ctx.fillText(text, 0, 0);
			ctx.restore();
			break;
		}
		case 'strike': {
			// A flamingo (blue zone) or a Geran (red zone) streaks in, then the impact blooms
			const color = (effect.team ?? 1) === 0 ? BLUE : RED;
			const angle = effect.angle ?? 0;
			const dirX = Math.cos(angle);
			const dirY = Math.sin(angle);
			const incoming = Math.min(1, progress / 0.55);
			const mx = effect.x - dirX * 300 * (1 - incoming);
			const my = effect.y - dirY * 300 * (1 - incoming);
			for (let i = 1; i <= 6; i++) {
				ctx.fillStyle = `rgba(120,110,90,${0.22 * (1 - i / 8)})`;
				ctx.beginPath();
				ctx.arc(mx - dirX * i * 13, my - dirY * i * 13, 4 - i * 0.4, 0, Math.PI * 2);
				ctx.fill();
			}
			ctx.save();
			ctx.translate(mx, my);
			ctx.rotate(angle);
			ctx.fillStyle = color;
			ctx.strokeStyle = INK;
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.moveTo(9, 0);
			ctx.lineTo(-6, -4);
			ctx.lineTo(-3, 0);
			ctx.lineTo(-6, 4);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			ctx.restore();
			if (progress > 0.55) {
				const boom = (progress - 0.55) / 0.45;
				const alpha = 1 - boom;
				ctx.fillStyle = `rgba(245,200,58,${alpha * 0.6})`;
				ctx.beginPath();
				ctx.arc(effect.x, effect.y, 10 + 36 * boom, 0, Math.PI * 2);
				ctx.fill();
				ctx.strokeStyle = `rgba(17,17,17,${alpha * 0.8})`;
				ctx.lineWidth = 2.5;
				ctx.beginPath();
				ctx.arc(effect.x, effect.y, 10 + 36 * boom, 0, Math.PI * 2);
				ctx.stroke();
			}
			break;
		}
	}
}

// -- The whole scene ---------------------------------------------------------------------------

/** Draws the arena into the canvas, in CSS pixels, with the camera already applied */
export function drawArena(
	ctx: CanvasRenderingContext2D,
	state: ArenaState,
	extras: RenderExtras
): void {
	const { width, height, timeMs, reducedMotion } = extras;
	const zoom = extras.zoom ?? 1;
	const cameraX = extras.cameraX + (extras.shakeX ?? 0);
	const cameraY = extras.cameraY + (extras.shakeY ?? 0);

	ctx.save();
	ctx.translate(width / 2, height / 2);
	ctx.scale(zoom, zoom);
	ctx.translate(-cameraX, -cameraY);

	const viewLeft = cameraX - width / (2 * zoom);
	const viewTop = cameraY - height / (2 * zoom);
	const viewWidth = width / zoom;
	const viewHeight = height / zoom;

	// Ground
	const pattern = groundPattern(ctx);
	ctx.fillStyle = pattern ?? '#c8bb8b';
	ctx.fillRect(viewLeft, viewTop, viewWidth, viewHeight);

	// A faint hex lattice, like the genre's graph paper
	hexPath(ctx, viewLeft, viewTop, viewWidth, viewHeight);
	ctx.strokeStyle = 'rgba(17,17,17,0.055)';
	ctx.lineWidth = 1;
	ctx.stroke();

	// Scorch marks and craters
	for (const mark of SCORCH) {
		if (!visible(mark.x, mark.y, mark.radius + 20, viewLeft, viewTop, viewWidth, viewHeight))
			continue;
		ctx.fillStyle = 'rgba(60,52,36,0.12)';
		ctx.beginPath();
		ctx.arc(mark.x, mark.y, mark.radius, 0, Math.PI * 2);
		ctx.fill();
	}
	for (const crater of CRATERS) {
		if (!visible(crater.x, crater.y, crater.radius + 10, viewLeft, viewTop, viewWidth, viewHeight))
			continue;
		ctx.fillStyle = crater.burnt ? '#6d6140' : '#a89a6a';
		ctx.beginPath();
		ctx.ellipse(crater.x, crater.y, crater.radius, crater.radius * 0.78, 0.4, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = crater.burnt ? '#4c422c' : '#8c8054';
		ctx.beginPath();
		ctx.ellipse(
			crater.x + 3,
			crater.y + 3,
			crater.radius * 0.68,
			crater.radius * 0.5,
			0.4,
			0,
			Math.PI * 2
		);
		ctx.fill();
	}

	drawWalls(ctx, viewLeft, viewTop, viewWidth);
	drawZones(ctx, state, timeMs);
	extras.decals?.draw(ctx, timeMs, (x, y, radius) =>
		visible(x, y, radius, viewLeft, viewTop, viewWidth, viewHeight)
	);

	for (const shape of state.shapes) {
		if (visible(shape.x, shape.y, shape.radius + 16, viewLeft, viewTop, viewWidth, viewHeight))
			drawShape(ctx, shape, timeMs);
	}
	for (const mine of state.mines) {
		if (visible(mine.x, mine.y, 20, viewLeft, viewTop, viewWidth, viewHeight))
			drawMine(ctx, mine, timeMs);
	}
	for (const drop of state.drops) {
		if (visible(drop.x, drop.y, 170, viewLeft, viewTop, viewWidth, viewHeight))
			drawDrop(ctx, drop, timeMs, reducedMotion);
	}
	for (const bullet of state.bullets) {
		if (visible(bullet.x, bullet.y, 20, viewLeft, viewTop, viewWidth, viewHeight))
			drawBullet(ctx, bullet, state.mode);
	}
	for (const enemy of state.enemies) {
		if (!visible(enemy.x, enemy.y, enemy.radius + 30, viewLeft, viewTop, viewWidth, viewHeight))
			continue;
		drawVehicle(
			ctx,
			enemy.x,
			enemy.y,
			enemy.angle,
			enemy.turret,
			enemyStyle(enemy, state.mode),
			timeMs
		);
		drawHealthBar(ctx, enemy.x, enemy.y, enemy.radius, enemy.hp, enemy.maxHp, false);
	}

	// Squad mates on another device: their hull, health and name, so they are not taken for enemies
	for (const mate of extras.mates ?? []) {
		const cls = CLASSES[mate.classId];
		if (!visible(mate.x, mate.y, cls.radius + 40, viewLeft, viewTop, viewWidth, viewHeight))
			continue;
		drawVehicle(
			ctx,
			mate.x,
			mate.y,
			mate.angle,
			mate.turret,
			{
				hull: cls.hull,
				radius: cls.radius,
				body: '#4f8f57',
				bodyDark: '#2f5f37',
				turret: MUSTARD,
				barrels: cls.barrels,
				spread: cls.spread,
				barrelLength: cls.barrelLength,
				flashMs: 0,
				friendly: true,
				muzzle: 0
			},
			timeMs
		);
		if (mate.shield) drawShield(ctx, mate.x, mate.y, cls.radius, timeMs, 1);
		drawHealthBar(ctx, mate.x, mate.y, cls.radius, mate.hp, mate.maxHp, true);
		ctx.save();
		ctx.font = '700 11px "Baloo 2", system-ui, sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		const label = mate.name.slice(0, 16);
		const labelWidth = ctx.measureText(label).width + 10;
		const labelY = mate.y - cls.radius - 26;
		ctx.fillStyle = 'rgba(17,17,17,0.55)';
		ctx.beginPath();
		ctx.roundRect(mate.x - labelWidth / 2, labelY - 8, labelWidth, 16, 5);
		ctx.fill();
		ctx.fillStyle = PAPER;
		ctx.fillText(label, mate.x, labelY);
		ctx.restore();
	}

	// A fallen player in a shared match watches the squad play on: no hull of their own
	if (!(state.persist && state.player.hp <= 0)) {
		const player = state.player;
		const camo = isPlayerCamo(state);
		ctx.save();
		if (camo) ctx.globalAlpha = 0.42;
		drawVehicle(
			ctx,
			player.x,
			player.y,
			player.angle,
			player.turret,
			playerStyle(state, extras.look),
			timeMs
		);
		ctx.restore();
		if (camo) {
			// A dashed ghost ring says the hull is hidden, not merely drawn faintly
			ctx.strokeStyle = 'rgba(124,140,92,0.85)';
			ctx.lineWidth = 2;
			ctx.setLineDash([4, 6]);
			ctx.beginPath();
			ctx.arc(player.x, player.y, player.radius + 12, 0, Math.PI * 2);
			ctx.stroke();
			ctx.setLineDash([]);
		}
		if (player.dashMs > 0) drawDash(ctx, state);
		if (player.overdriveMs > 0) {
			// Sparks licking off an overdriven gun
			ctx.strokeStyle = DROP_COLORS.overdrive;
			ctx.lineWidth = 3;
			const turn = timeMs / 130;
			for (let i = 0; i < 3; i++) {
				const from = turn + (i / 3) * Math.PI * 2;
				ctx.beginPath();
				ctx.arc(player.x, player.y, player.radius + 5, from, from + 0.9);
				ctx.stroke();
			}
		}
		if (player.shieldMs > 0) {
			const strength = Math.min(1, player.shieldMs / 400);
			drawShield(ctx, player.x, player.y, player.radius, timeMs, strength);
		}
		// The player's ring, so the blue hull reads as "you" at a glance
		ctx.strokeStyle = `rgba(245,200,58,${0.55 + (reducedMotion ? 0 : Math.sin(timeMs / 300) * 0.2)})`;
		ctx.lineWidth = 2;
		ctx.setLineDash([6, 5]);
		ctx.beginPath();
		ctx.arc(player.x, player.y, player.radius + 8, 0, Math.PI * 2);
		ctx.stroke();
		ctx.setLineDash([]);
		drawHealthBar(ctx, player.x, player.y, player.radius, player.hp, player.maxHp, true);
	}

	for (const effect of extras.effects ?? []) drawEffect(ctx, effect);

	if (extras.aim) {
		ctx.strokeStyle = 'rgba(245,200,58,0.9)';
		ctx.lineWidth = 2;
		const { x, y } = extras.aim;
		ctx.beginPath();
		ctx.arc(x, y, 8, 0, Math.PI * 2);
		ctx.moveTo(x - 13, y);
		ctx.lineTo(x - 4, y);
		ctx.moveTo(x + 4, y);
		ctx.lineTo(x + 13, y);
		ctx.moveTo(x, y - 13);
		ctx.lineTo(x, y - 4);
		ctx.moveTo(x, y + 4);
		ctx.lineTo(x, y + 13);
		ctx.stroke();
	}

	ctx.restore();

	// Screen-space finish: vignette and a red edge at low health
	drawVignette(ctx, width, height, state.player.hp / state.player.maxHp);
	if (extras.overlay) {
		drawArenaOverlay(ctx, state, {
			width,
			height,
			cameraX: extras.cameraX,
			cameraY: extras.cameraY,
			zoom,
			timeMs,
			top: extras.overlay.top,
			right: extras.overlay.right,
			mates: extras.mates ?? []
		});
	}
}

/** Speed lines behind a dashing hull */
function drawDash(ctx: CanvasRenderingContext2D, state: ArenaState): void {
	const { x, y, angle, radius } = state.player;
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(angle);
	ctx.lineCap = 'round';
	for (let i = -2; i <= 2; i++) {
		ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(245,200,58,0.85)';
		ctx.lineWidth = 3.5 - Math.abs(i) * 0.6;
		ctx.beginPath();
		ctx.moveTo(-radius * 1.3, i * radius * 0.36);
		ctx.lineTo(-radius * (3.4 - Math.abs(i) * 0.5), i * radius * 0.42);
		ctx.stroke();
	}
	ctx.restore();
}

function visible(
	x: number,
	y: number,
	radius: number,
	left: number,
	top: number,
	width: number,
	height: number
): boolean {
	return (
		x + radius >= left &&
		x - radius <= left + width &&
		y + radius >= top &&
		y - radius <= top + height
	);
}

/** One batched path for every hexagon edge in view */
function hexPath(
	ctx: CanvasRenderingContext2D,
	left: number,
	top: number,
	width: number,
	height: number
): void {
	const size = 46;
	const hexHeight = Math.sqrt(3) * size;
	const colStart = Math.floor(left / (size * 1.5)) - 1;
	const colEnd = Math.ceil((left + width) / (size * 1.5)) + 1;
	const rowStart = Math.floor(top / hexHeight) - 1;
	const rowEnd = Math.ceil((top + height) / hexHeight) + 1;
	ctx.beginPath();
	for (let col = colStart; col <= colEnd; col++) {
		for (let row = rowStart; row <= rowEnd; row++) {
			const cx = col * size * 1.5;
			const cy = row * hexHeight + (col % 2 === 0 ? 0 : hexHeight / 2);
			for (let edge = 0; edge < 6; edge++) {
				const angle = (Math.PI / 3) * edge;
				const x = cx + Math.cos(angle) * size;
				const y = cy + Math.sin(angle) * size;
				if (edge === 0) ctx.moveTo(x, y);
				else ctx.lineTo(x, y);
			}
			ctx.closePath();
		}
	}
}

let vignetteKey = '';
let vignetteGradient: CanvasGradient | null = null;
let dangerGradient: CanvasGradient | null = null;

function drawVignette(
	ctx: CanvasRenderingContext2D,
	width: number,
	height: number,
	healthShare: number
): void {
	const key = `${width}x${height}`;
	if (key !== vignetteKey) {
		vignetteKey = key;
		vignetteGradient = ctx.createRadialGradient(
			width / 2,
			height / 2,
			Math.min(width, height) * 0.35,
			width / 2,
			height / 2,
			Math.max(width, height) * 0.75
		);
		vignetteGradient.addColorStop(0, 'rgba(17,17,17,0)');
		vignetteGradient.addColorStop(1, 'rgba(17,17,17,0.35)');
		dangerGradient = ctx.createRadialGradient(
			width / 2,
			height / 2,
			Math.min(width, height) * 0.3,
			width / 2,
			height / 2,
			Math.max(width, height) * 0.7
		);
		dangerGradient.addColorStop(0, 'rgba(229,72,77,0)');
		dangerGradient.addColorStop(1, 'rgba(229,72,77,1)');
	}
	ctx.fillStyle = vignetteGradient!;
	ctx.fillRect(0, 0, width, height);
	if (healthShare < 0.34) {
		const danger = 1 - healthShare / 0.34;
		ctx.globalAlpha = 0.28 + danger * 0.25;
		ctx.fillStyle = dangerGradient!;
		ctx.fillRect(0, 0, width, height);
		ctx.globalAlpha = 1;
	}
}

/** A little tank badge for the score card: the player's hull over a patch of steppe */
export function drawArenaPreview(
	ctx: CanvasRenderingContext2D,
	state: ArenaState,
	x: number,
	y: number,
	size: number
): void {
	ctx.save();
	ctx.beginPath();
	ctx.arc(x, y, size / 2, 0, Math.PI * 2);
	ctx.clip();
	ctx.fillStyle = '#c8bb8b';
	ctx.fillRect(x - size / 2, y - size / 2, size, size);
	ctx.strokeStyle = 'rgba(17,17,17,0.08)';
	ctx.lineWidth = 1;
	for (let i = 0; i < 5; i++) {
		ctx.beginPath();
		ctx.arc(x, y, (size / 2) * (i / 5), 0, Math.PI * 2);
		ctx.stroke();
	}
	const scale = size / 70;
	ctx.translate(x, y);
	ctx.scale(scale, scale);
	const style = playerStyle(state);
	drawVehicle(ctx, 0, 0, -Math.PI / 2, -Math.PI / 2, style, 0);
	ctx.restore();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.arc(x, y, size / 2, 0, Math.PI * 2);
	ctx.stroke();
}
