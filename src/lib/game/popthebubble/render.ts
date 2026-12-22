/*
 * Pop the Bubble's canvas: a pale circuit-board world seen from above, RAM and GPU chips
 * scattered across it and glossy AI bubbles of every size. Purely visual - it reads the rules
 * state and never changes it.
 */
import type { AvatarLook } from '#lib/game/avatar/look.js';
import { drawAgentFace } from '#lib/game/avatar/face.js';
import {
	FIREWALL_RADIUS,
	MAGNET_POWER_REACH,
	MAX_RADIUS,
	POWER_RADIUS,
	START_RADIUS,
	WALL,
	WORLD_SIZE
} from './config';
import { stretchAlong, type BubbleMotion, type Motion } from './motion';
import { drawOverlay } from './overlay';
import { drawCrown, drawFirewall, drawLandmarks, drawPower } from './props';
import {
	canEat,
	distance,
	playerCells,
	type Bubble,
	type BubbleState,
	type MateBubble,
	type Pellet
} from './step';

const INK = '#111111';
const PAPER = '#ffffff';
const BLUE = '#4fa8d8';
const YELLOW = '#f5c83a';
const RAM_GREEN = '#3f8f5a';
const GPU_GOLD = '#d9a521';

/**
 * The AI companies of the cameo roster, as the same parody marks their flags carry. Each rival
 * bubble wears one, picked by its id, so the arena reads as a crowd of competing models.
 */
export const BRAND_ASSETS = [
	'/assets/flags/openai.svg',
	'/assets/flags/anthropic.svg',
	'/assets/flags/spacex.svg',
	'/assets/flags/meta.svg',
	'/assets/flags/novideo.svg'
] as const;

const brandImages: (HTMLImageElement | null)[] = BRAND_ASSETS.map(() => null);

/** Loads the company marks; the canvas redraws once they are ready */
export function loadBrandSprites(): Promise<void> {
	if (typeof document === 'undefined') return Promise.resolve();
	return Promise.all(
		BRAND_ASSETS.map(
			(source, index) =>
				new Promise<void>((resolve) => {
					if (brandImages[index]) return resolve();
					const image = new Image();
					image.onload = () => {
						brandImages[index] = image;
						resolve();
					};
					image.onerror = () => resolve();
					image.src = source;
				})
		)
	).then(() => undefined);
}

/** Squad mates' bubbles: friendly colours none of the rivals wear */
const MATE_COLORS = ['#3fbf7f', '#f08a24'] as const;

const BUBBLE_COLORS = [
	'#e5484d',
	'#ddb93c',
	'#7c8c5c',
	'#8e44ad',
	'#e17055',
	'#16a085',
	'#c0392b',
	'#b45cd6'
] as const;

/** The colours a soap film throws back */
const FILM_TINTS = ['rgba(255,150,220,0.34)', 'rgba(140,255,235,0.34)'] as const;

export type EffectKind = 'pop' | 'popup' | 'ring' | 'spark' | 'trail' | 'shards';

export interface Effect {
	kind: EffectKind;
	x: number;
	y: number;
	size: number;
	ageMs: number;
	durationMs: number;
	text?: string;
	angle?: number;
	color?: string;
}

export interface RenderExtras {
	width: number;
	height: number;
	cameraX: number;
	cameraY: number;
	zoom: number;
	timeMs: number;
	reducedMotion: boolean;
	effects?: readonly Effect[];
	shakeX?: number;
	shakeY?: number;
	/** The player's agent, drawn as the face of their bubble */
	look?: AvatarLook;
	/** Springs and stretching, tracked over the frames */
	motion?: BubbleMotion;
	/** Where the map may sit; left out where nothing floats over the board */
	overlay?: { top: number; right: number };
}

/** The view widens as the bubble grows, Agar-style; big bubbles may fill most of the screen */
export function zoomFor(radius: number): number {
	return Math.max(0.09, Math.min(1.15, 1.15 - (radius - START_RADIUS) * 0.005));
}

/** The size shown in the readout, never past the cap */
export function shownSize(radius: number): number {
	return Math.min(MAX_RADIUS, radius);
}

/**
 * How full the growth ring is: the share of the way to the next point of size, not the share of
 * the whole cap. It completes with every growth step and is full once the cap is reached.
 */
export function growthShare(radius: number): number {
	const shown = shownSize(radius);
	return shown >= MAX_RADIUS ? 1 : shown - Math.floor(shown);
}

/** Where the camera sits so the player is centered, clamped to the world edges */
export function cameraFor(
	playerX: number,
	playerY: number,
	width: number,
	height: number,
	zoom: number
): { x: number; y: number } {
	const halfW = width / (2 * zoom);
	const halfH = height / (2 * zoom);
	const x =
		halfW * 2 >= WORLD_SIZE
			? WORLD_SIZE / 2
			: Math.min(Math.max(playerX, halfW), WORLD_SIZE - halfW);
	const y =
		halfH * 2 >= WORLD_SIZE
			? WORLD_SIZE / 2
			: Math.min(Math.max(playerY, halfH), WORLD_SIZE - halfH);
	return { x, y };
}

// -- Colour helpers ----------------------------------------------------------------------------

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

function withAlpha(hex: string, alpha: number): string {
	const value = hex.replace('#', '');
	const r = parseInt(value.slice(0, 2), 16);
	const g = parseInt(value.slice(2, 4), 16);
	const b = parseInt(value.slice(4, 6), 16);
	return `rgba(${r},${g},${b},${alpha})`;
}

/** Mixed colours are pure functions of their inputs, so they are worth remembering */
const mixedColors = new Map<string, string>();

function mixed(color: string, towards: string, share: number): string {
	const key = `${color}|${towards}|${share}`;
	let value = mixedColors.get(key);
	if (!value) {
		value = mix(color, towards, share);
		mixedColors.set(key, value);
	}
	return value;
}

/** Gradients only depend on the colour and roughly the radius: cache them by both */
const bubbleGradients = new Map<string, CanvasGradient>();

function bubbleGradient(
	ctx: CanvasRenderingContext2D,
	color: string,
	radius: number
): CanvasGradient {
	const bucket = Math.max(6, Math.round(radius / 3) * 3);
	const key = `${color}|${bucket}`;
	let gradient = bubbleGradients.get(key);
	if (!gradient) {
		gradient = ctx.createRadialGradient(
			-bucket * 0.35,
			-bucket * 0.42,
			bucket * 0.06,
			0,
			0,
			bucket
		);
		gradient.addColorStop(0, mixed(color, PAPER, 0.8));
		gradient.addColorStop(0.45, mixed(color, PAPER, 0.3));
		gradient.addColorStop(0.82, color);
		gradient.addColorStop(1, mixed(color, INK, 0.3));
		bubbleGradients.set(key, gradient);
	}
	return gradient;
}

// -- Ground ------------------------------------------------------------------------------------

function scatter(seed: number): () => number {
	let value = seed >>> 0;
	return () => {
		value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
		return value / 4294967296;
	};
}

interface Mote {
	x: number;
	y: number;
	size: number;
	phase: number;
}

const MOTES: readonly Mote[] = (() => {
	const random = scatter(0x7a11);
	return Array.from({ length: 70 }, () => ({
		x: random() * WORLD_SIZE,
		y: random() * WORLD_SIZE,
		size: 0.8 + random() * 1.8,
		phase: random() * Math.PI * 2
	}));
})();

let boardTile: HTMLCanvasElement | null = null;
let boardPatternCache: CanvasPattern | null = null;

/** The PCB floor, baked once into a repeating tile */
function boardPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
	if (!boardTile) {
		boardTile = document.createElement('canvas');
		boardTile.width = 240;
		boardTile.height = 240;
		const tile = boardTile.getContext('2d');
		if (!tile) return null;
		tile.fillStyle = '#e9efe9';
		tile.fillRect(0, 0, 240, 240);
		tile.strokeStyle = 'rgba(17,17,17,0.05)';
		tile.lineWidth = 1;
		for (let i = 0; i <= 240; i += 30) {
			tile.beginPath();
			tile.moveTo(i, 0);
			tile.lineTo(i, 240);
			tile.stroke();
			tile.beginPath();
			tile.moveTo(0, i);
			tile.lineTo(240, i);
			tile.stroke();
		}
		// Copper traces with pads, all on the grid
		const random = scatter(0x51c7);
		for (let i = 0; i < 7; i++) {
			let x = Math.round(random() * 7) * 30;
			let y = Math.round(random() * 7) * 30;
			tile.strokeStyle = 'rgba(61,128,92,0.28)';
			tile.lineWidth = 2;
			tile.beginPath();
			tile.moveTo(x, y);
			for (let segment = 0; segment < 4; segment++) {
				if (random() < 0.5) x += (random() < 0.5 ? -1 : 1) * 30 * (1 + Math.floor(random() * 2));
				else y += (random() < 0.5 ? -1 : 1) * 30 * (1 + Math.floor(random() * 2));
				tile.lineTo(x, y);
			}
			tile.stroke();
			tile.fillStyle = 'rgba(61,128,92,0.4)';
			tile.beginPath();
			tile.arc(x, y, 3, 0, Math.PI * 2);
			tile.fill();
		}
	}
	boardPatternCache ??= ctx.createPattern(boardTile, 'repeat');
	return boardPatternCache;
}

function drawWall(ctx: CanvasRenderingContext2D): void {
	const size = WORLD_SIZE;
	ctx.fillStyle = '#3c4a3d';
	ctx.fillRect(0, 0, size, WALL);
	ctx.fillRect(0, size - WALL, size, WALL);
	ctx.fillRect(0, 0, WALL, size);
	ctx.fillRect(size - WALL, 0, WALL, size);
	// The gold connector edge of the board
	ctx.fillStyle = '#b99a2e';
	ctx.fillRect(WALL - 6, 0, 6, size);
	ctx.fillRect(size - WALL, 0, 6, size);
	ctx.fillRect(0, WALL - 6, size, 6);
	ctx.fillRect(0, size - WALL, size, 6);
	ctx.fillStyle = 'rgba(17,17,17,0.35)';
	for (let i = 0; i < size; i += 22) {
		ctx.fillRect(WALL - 6, i, 6, 10);
		ctx.fillRect(size - WALL, i, 6, 10);
		ctx.fillRect(i, WALL - 6, 10, 6);
		ctx.fillRect(i, size - WALL, 10, 6);
	}
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	ctx.strokeRect(WALL, WALL, size - WALL * 2, size - WALL * 2);
}

// -- Chips -------------------------------------------------------------------------------------

function drawPellet(ctx: CanvasRenderingContext2D, pellet: Pellet, timeMs: number): void {
	const bob = Math.sin(timeMs / 600 + pellet.x * 0.05) * 1.5;
	ctx.save();
	ctx.translate(pellet.x, pellet.y + bob);
	ctx.scale(1.35, 1.35);
	const rush = Math.hypot(pellet.vx, pellet.vy);
	if (rush > 20) {
		const angle = Math.atan2(pellet.vy, pellet.vx);
		ctx.save();
		ctx.rotate(angle);
		for (let i = 1; i <= 4; i++) {
			ctx.fillStyle = `rgba(217,165,33,${0.22 - i * 0.04})`;
			ctx.beginPath();
			ctx.arc(-i * 7, 0, 4 - i * 0.6, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.restore();
	}
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.5;
	if (pellet.kind === 'ram') {
		ctx.fillStyle = RAM_GREEN;
		ctx.beginPath();
		ctx.roundRect(-6, -3.5, 12, 7, 1.5);
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = '#d9c26a';
		for (const side of [-1, 1]) {
			for (let i = -1; i <= 1; i++) {
				ctx.fillRect(i * 3 - 0.8, side * 3.5 - (side < 0 ? 2 : 0), 1.6, 2);
			}
		}
		ctx.fillStyle = '#2b2b25';
		ctx.fillRect(-1.2, -1, 2.4, 2);
	} else {
		ctx.fillStyle = GPU_GOLD;
		ctx.beginPath();
		ctx.roundRect(-8, -5, 16, 10, 2);
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = '#2b2b25';
		ctx.beginPath();
		ctx.arc(-1, 0, 3.4, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = '#c8c8c0';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.arc(-1, 0, 1.8, 0, Math.PI * 2);
		ctx.stroke();
		ctx.fillStyle = '#d9c26a';
		for (let i = -2; i <= 2; i++) ctx.fillRect(i * 2.6 - 0.7, 4, 1.4, 2);
		ctx.fillStyle = 'rgba(255,255,255,0.4)';
		ctx.fillRect(3, -3.5, 3.5, 3);
	}
	ctx.restore();
}

// -- Bubbles -----------------------------------------------------------------------------------

function drawBubble(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
	color: string,
	timeMs: number,
	isPlayer: boolean,
	brand: number | null = null,
	motion?: Motion
): void {
	const wobble = Math.sin(timeMs / 280 + x * 0.03) * 0.03;
	ctx.save();
	ctx.translate(x, y);

	// Contact shadow on the board
	ctx.fillStyle = 'rgba(17,17,17,0.12)';
	ctx.beginPath();
	ctx.ellipse(5, 6, radius, radius * 0.92, 0, 0, Math.PI * 2);
	ctx.fill();

	// Soft outer glow
	const glow = ctx.createRadialGradient(0, 0, radius * 0.75, 0, 0, radius * 1.35);
	glow.addColorStop(0, withAlpha(color, 0.24));
	glow.addColorStop(1, withAlpha(color, 0));
	ctx.fillStyle = glow;
	ctx.beginPath();
	ctx.arc(0, 0, radius * 1.35, 0, Math.PI * 2);
	ctx.fill();

	stretchAlong(ctx, motion);
	ctx.scale(1 + wobble, 1 - wobble);

	// The film: bright at the top left, deep at the rim
	ctx.fillStyle = bubbleGradient(ctx, color, radius);
	ctx.beginPath();
	ctx.arc(0, 0, radius, 0, Math.PI * 2);
	ctx.fill();

	// An inner rim light, like a soap film catching the sky
	ctx.strokeStyle = 'rgba(255,255,255,0.5)';
	ctx.lineWidth = Math.max(1.5, radius * 0.05);
	ctx.beginPath();
	ctx.arc(0, 0, radius * 0.84, Math.PI * 0.1, Math.PI * 0.95);
	ctx.stroke();

	// Circuit veins inside, so a bubble reads as a machine
	if (radius > 26) {
		ctx.save();
		ctx.beginPath();
		ctx.arc(0, 0, radius - 3, 0, Math.PI * 2);
		ctx.clip();
		ctx.strokeStyle = 'rgba(17,17,17,0.14)';
		ctx.lineWidth = Math.max(1, radius * 0.015);
		const veins = Math.max(3, Math.round(radius / 28));
		for (let i = 0; i < veins; i++) {
			const angle = (i / veins) * Math.PI * 2 + radius * 0.01;
			const reach = radius * (0.35 + ((i * 37) % 50) / 100);
			ctx.beginPath();
			ctx.moveTo(0, 0);
			ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
			ctx.lineTo(
				Math.cos(angle) * reach + Math.cos(angle + 1.2) * radius * 0.22,
				Math.sin(angle) * reach + Math.sin(angle + 1.2) * radius * 0.22
			);
			ctx.stroke();
			ctx.fillStyle = 'rgba(17,17,17,0.18)';
			ctx.beginPath();
			ctx.arc(
				Math.cos(angle) * reach,
				Math.sin(angle) * reach,
				Math.max(1.2, radius * 0.025),
				0,
				Math.PI * 2
			);
			ctx.fill();
		}
		ctx.restore();
	}

	// A company mark for the rivals, a machine face for the player
	const logo = brand === null ? null : brandImages[brand];
	if (logo && radius > 20) {
		const badge = radius * 0.36;
		ctx.save();
		ctx.beginPath();
		ctx.arc(0, 0, badge, 0, Math.PI * 2);
		ctx.clip();
		ctx.fillStyle = PAPER;
		ctx.fillRect(-badge, -badge, badge * 2, badge * 2);
		ctx.drawImage(logo, -badge, -badge, badge * 2, badge * 2);
		ctx.restore();
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.arc(0, 0, badge, 0, Math.PI * 2);
		ctx.stroke();
	} else if (radius > 22) {
		const eye = radius * 0.1;
		const blink = Math.sin(timeMs / 900 + x * 0.02) > 0.96 ? 0.25 : 1;
		ctx.fillStyle = INK;
		for (const side of [-1, 1]) {
			ctx.beginPath();
			ctx.ellipse(side * radius * 0.2, -radius * 0.1, eye, eye * blink, 0, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.strokeStyle = INK;
		ctx.lineWidth = Math.max(1.5, radius * 0.035);
		ctx.beginPath();
		ctx.arc(0, radius * 0.08, radius * 0.2, 0.25 * Math.PI, 0.75 * Math.PI);
		ctx.stroke();
		// Antenna
		ctx.beginPath();
		ctx.moveTo(0, -radius * 0.96);
		ctx.lineTo(0, -radius * 0.72);
		ctx.stroke();
		ctx.fillStyle = isPlayer ? YELLOW : mix(color, PAPER, 0.6);
		ctx.beginPath();
		ctx.arc(0, -radius * 1.02, Math.max(2, radius * 0.06), 0, Math.PI * 2);
		ctx.fill();
	}

	// A soap film shimmers: two thin colour bands sliding around the rim
	if (radius > 16) {
		const spin = timeMs / 2400 + x * 0.004;
		ctx.lineWidth = Math.max(1.5, radius * 0.07);
		ctx.lineCap = 'round';
		for (const [band, tint] of FILM_TINTS.entries()) {
			ctx.strokeStyle = tint;
			ctx.beginPath();
			ctx.arc(0, 0, radius * (0.9 - band * 0.075), spin + band * 2.2, spin + band * 2.2 + 1.15);
			ctx.stroke();
		}
		ctx.lineCap = 'butt';
	}

	// Specular highlights: one big, one small, like any glossy ball
	ctx.fillStyle = 'rgba(255,255,255,0.55)';
	ctx.beginPath();
	ctx.ellipse(-radius * 0.34, -radius * 0.42, radius * 0.3, radius * 0.16, -0.6, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = 'rgba(255,255,255,0.26)';
	ctx.beginPath();
	ctx.ellipse(radius * 0.32, radius * 0.34, radius * 0.12, radius * 0.06, -0.6, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = INK;
	ctx.lineWidth = isPlayer ? 3 : 2.5;
	ctx.beginPath();
	ctx.arc(0, 0, radius, 0, Math.PI * 2);
	ctx.stroke();

	if (isPlayer) {
		ctx.strokeStyle = `rgba(245,200,58,${0.6 + Math.sin(timeMs / 300) * 0.2})`;
		ctx.lineWidth = 2.5;
		ctx.setLineDash([7, 6]);
		ctx.beginPath();
		ctx.arc(0, 0, radius + 7, 0, Math.PI * 2);
		ctx.stroke();
		ctx.setLineDash([]);
	}
	ctx.restore();
}

// -- Effects -----------------------------------------------------------------------------------

function drawEffect(ctx: CanvasRenderingContext2D, effect: Effect, zoom: number): void {
	const progress = Math.min(1, effect.ageMs / effect.durationMs);
	const fade = 1 - progress;
	switch (effect.kind) {
		case 'pop': {
			ctx.strokeStyle = `rgba(17,17,17,${fade * 0.7})`;
			ctx.lineWidth = 3;
			ctx.beginPath();
			ctx.arc(effect.x, effect.y, effect.size * (0.5 + progress), 0, Math.PI * 2);
			ctx.stroke();
			const drops = 14;
			for (let i = 0; i < drops; i++) {
				const angle = (i / drops) * Math.PI * 2 + effect.x;
				const spread = 0.8 + ((i * 7) % 5) * 0.16;
				const reach = effect.size * (0.4 + (1 - fade * fade) * spread);
				ctx.fillStyle = effect.color
					? withAlpha(effect.color, fade)
					: `rgba(255,255,255,${fade * 0.8})`;
				ctx.beginPath();
				ctx.arc(
					effect.x + Math.cos(angle) * reach,
					effect.y + Math.sin(angle) * reach,
					Math.max(2.5, effect.size * 0.07) * fade + 0.5,
					0,
					Math.PI * 2
				);
				ctx.fill();
			}
			break;
		}
		case 'trail': {
			ctx.fillStyle = withAlpha(effect.color ?? BLUE, fade * 0.32);
			ctx.strokeStyle = `rgba(255,255,255,${fade * 0.5})`;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.arc(effect.x, effect.y, effect.size * (0.35 + fade * 0.65), 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			break;
		}
		case 'shards': {
			for (let i = 0; i < 12; i++) {
				const angle = (i / 12) * Math.PI * 2 + effect.y;
				const reach = effect.size * (0.5 + (1 - fade * fade) * 1.6);
				const long = effect.size * 0.28 * fade;
				ctx.save();
				ctx.translate(effect.x + Math.cos(angle) * reach, effect.y + Math.sin(angle) * reach);
				ctx.rotate(angle);
				ctx.fillStyle = withAlpha(i % 2 ? '#e5484d' : '#ffb13d', fade);
				ctx.beginPath();
				ctx.moveTo(long, 0);
				ctx.lineTo(-long, -long * 0.6);
				ctx.lineTo(-long, long * 0.6);
				ctx.fill();
				ctx.restore();
			}
			break;
		}
		case 'ring': {
			ctx.strokeStyle = withAlpha(effect.color ?? BLUE, fade * 0.8);
			ctx.lineWidth = effect.color ? 5 * fade + 1 : 2;
			ctx.beginPath();
			ctx.arc(effect.x, effect.y, effect.size * (0.4 + progress), 0, Math.PI * 2);
			ctx.stroke();
			break;
		}
		case 'spark': {
			const angle = effect.angle ?? 0;
			ctx.strokeStyle = `rgba(79,168,216,${fade})`;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.moveTo(effect.x, effect.y);
			ctx.lineTo(
				effect.x + Math.cos(angle) * effect.size * (0.5 + progress),
				effect.y + Math.sin(angle) * effect.size * (0.5 + progress)
			);
			ctx.stroke();
			break;
		}
		case 'popup': {
			ctx.save();
			ctx.globalAlpha = Math.min(1, fade * 2);
			// Popups keep their size on screen however far the view has zoomed out
			const grow =
				progress < 0.18 ? 0.6 + (progress / 0.18) * 0.55 : 1.15 - Math.min(0.15, progress - 0.18);
			ctx.font = `800 ${(16 * effect.size * grow) / zoom}px system-ui, sans-serif`;
			ctx.textAlign = 'center';
			ctx.lineWidth = 4 / zoom;
			ctx.lineJoin = 'round';
			ctx.strokeStyle = INK;
			ctx.fillStyle = effect.color ?? YELLOW;
			const text = effect.text ?? '';
			const rise = effect.y - (progress * 30) / zoom;
			ctx.strokeText(text, effect.x, rise);
			ctx.fillText(text, effect.x, rise);
			ctx.restore();
			break;
		}
	}
}

// -- The whole scene ---------------------------------------------------------------------------

export function drawArena(
	ctx: CanvasRenderingContext2D,
	state: BubbleState,
	extras: RenderExtras
): void {
	const { width, height, zoom, timeMs } = extras;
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

	const pattern = boardPattern(ctx);
	ctx.fillStyle = pattern ?? '#e9efe9';
	ctx.fillRect(viewLeft, viewTop, viewWidth, viewHeight);

	const inView = (x: number, y: number, radius: number) =>
		visible(x, y, radius, viewLeft, viewTop, viewWidth, viewHeight);
	const { motion, reducedMotion } = extras;
	drawLandmarks(ctx, inView);

	// Dust drifting over the board
	ctx.fillStyle = 'rgba(17,17,17,0.09)';
	for (const mote of MOTES) {
		const drift = Math.sin(timeMs / 2200 + mote.phase) * 7;
		const x = mote.x + drift;
		const y = mote.y - drift * 0.6;
		if (!visible(x, y, 3, viewLeft, viewTop, viewWidth, viewHeight)) continue;
		ctx.beginPath();
		ctx.arc(x, y, mote.size, 0, Math.PI * 2);
		ctx.fill();
	}
	drawWall(ctx);

	for (const pellet of state.pellets) {
		if (!visible(pellet.x, pellet.y, 16, viewLeft, viewTop, viewWidth, viewHeight)) continue;
		drawPellet(ctx, pellet, timeMs);
	}

	for (const power of state.powers) {
		if (inView(power.x, power.y, POWER_RADIUS * 3)) drawPower(ctx, power, timeMs, reducedMotion);
	}

	// Out of the run (a mate's world going on), the player's own bubble is gone
	const cells = state.status === 'playing' ? playerCells(state) : [];
	const shielded = state.boosts.shield > 0;
	const firewallThreat = cells.some((cell) => canEat(cell, { radius: FIREWALL_RADIUS }));
	// Firewalls cover the small bubbles hiding in them, and lie under the big ones
	const drawFirewalls = () => {
		for (const firewall of state.firewalls) {
			if (!inView(firewall.x, firewall.y, FIREWALL_RADIUS * 1.3)) continue;
			drawFirewall(ctx, firewall, timeMs, firewallThreat && !shielded, reducedMotion);
		}
	};
	if (firewallThreat) drawFirewalls();

	// Small bubbles under big ones, so the big one is never hidden
	for (const ai of [...state.ais].sort((a, b) => a.radius - b.radius)) {
		const x = drawnX(ai);
		const y = drawnY(ai);
		if (!visible(x, y, ai.radius + 20, viewLeft, viewTop, viewWidth, viewHeight)) continue;
		const moving = motion?.get(ai.id);
		const radius = moving?.radius ?? ai.radius;
		if (ai.golden) {
			drawGolden(ctx, x, y, radius, timeMs, reducedMotion, moving);
			continue;
		}
		drawBubble(
			ctx,
			x,
			y,
			radius,
			BUBBLE_COLORS[ai.id % BUBBLE_COLORS.length],
			timeMs,
			false,
			ai.id % BRAND_ASSETS.length,
			moving
		);
		if (cells.length > 0) {
			// Who eats whom, at a glance: red runs after you, green is lunch
			const danger = !shielded && cells.some((cell) => canEat(ai, cell));
			const snack = !danger && cells.some((cell) => canEat(cell, ai));
			if (danger || snack) drawRim(ctx, x, y, radius, danger ? '#e5484d' : '#58c472', zoom);
		}
	}

	const king = biggestBubble(state);
	state.mates.forEach((mate, slot) => {
		drawMate(ctx, mate, MATE_COLORS[slot % MATE_COLORS.length], timeMs, inView, motion, king, zoom);
	});

	for (const cell of cells) {
		const moving = motion?.get(cell.id);
		const radius = moving?.radius ?? cell.radius;
		if (state.boosts.magnet > 0) {
			drawMagnetField(ctx, cell.x, cell.y, cell.radius + MAGNET_POWER_REACH, timeMs, reducedMotion);
		}
		const halo = ctx.createRadialGradient(
			cell.x,
			cell.y,
			cell.radius * 0.5,
			cell.x,
			cell.y,
			cell.radius * 2.6
		);
		halo.addColorStop(0, 'rgba(79,168,216,0.18)');
		halo.addColorStop(1, 'rgba(79,168,216,0)');
		ctx.fillStyle = halo;
		ctx.beginPath();
		ctx.arc(cell.x, cell.y, cell.radius * 2.6, 0, Math.PI * 2);
		ctx.fill();
		drawBubble(ctx, cell.x, cell.y, radius, BLUE, timeMs, true, null, moving);
		// The agent's face inside the bubble, so the player's blob reads as "you"
		if (extras.look) drawBubbleFace(ctx, cell.x, cell.y, radius, extras.look, timeMs, moving);
		// The last second of a shield flickers, so nobody trusts it too long
		const flicker = state.boosts.shield < 1000 && Math.floor(timeMs / 90) % 2 === 0;
		if (shielded && !flicker) drawShield(ctx, cell.x, cell.y, radius, timeMs);
	}
	if (!firewallThreat) drawFirewalls();
	if (king) crown(ctx, king, motion, zoom);

	for (const effect of extras.effects ?? []) drawEffect(ctx, effect, zoom);
	ctx.restore();

	drawVignette(ctx, width, height);
	const threat =
		!shielded &&
		state.ais.some((ai) =>
			cells.some((cell) => canEat(ai, cell) && distance(ai.x, ai.y, cell.x, cell.y) < 380)
		);
	drawThreat(ctx, width, height, timeMs, threat);
	if (extras.overlay) {
		drawOverlay(ctx, state, { width, height, cameraX, cameraY, zoom, timeMs, ...extras.overlay });
	}
}

function drawRim(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
	color: string,
	zoom: number
): void {
	ctx.strokeStyle = color;
	ctx.globalAlpha = 0.85;
	ctx.lineWidth = 3 / zoom;
	ctx.beginPath();
	ctx.arc(x, y, radius + 4 / zoom, 0, Math.PI * 2);
	ctx.stroke();
	ctx.globalAlpha = 1;
}

function drawGolden(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
	timeMs: number,
	still: boolean,
	moving: Motion | undefined
): void {
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(still ? 0 : timeMs / 1500);
	ctx.fillStyle = 'rgba(245,200,58,0.28)';
	ctx.beginPath();
	for (let i = 0; i < 20; i++) {
		const reach = radius * (i % 2 === 0 ? 2.5 : 1.3);
		ctx.lineTo(Math.cos((i / 20) * Math.PI * 2) * reach, Math.sin((i / 20) * Math.PI * 2) * reach);
	}
	ctx.closePath();
	ctx.fill();
	ctx.restore();
	drawBubble(ctx, x, y, radius, '#f5b81f', timeMs, false, null, moving);
	ctx.save();
	ctx.font = `800 ${radius * 1.05}px system-ui, sans-serif`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.lineWidth = Math.max(2, radius * 0.14);
	ctx.lineJoin = 'round';
	ctx.strokeStyle = INK;
	ctx.fillStyle = PAPER;
	ctx.strokeText('★', x, y);
	ctx.fillText('★', x, y);
	ctx.restore();
}

function drawShield(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
	timeMs: number
): void {
	const reach = radius * 1.14 + 8;
	ctx.save();
	ctx.translate(x, y);
	ctx.fillStyle = 'rgba(108,198,240,0.2)';
	ctx.strokeStyle = '#6cc6f0';
	ctx.lineWidth = 4;
	ctx.beginPath();
	ctx.arc(0, 0, reach, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.strokeStyle = PAPER;
	ctx.lineWidth = 3;
	ctx.lineCap = 'round';
	for (let i = 0; i < 3; i++) {
		const from = timeMs / 500 + (i / 3) * Math.PI * 2;
		ctx.beginPath();
		ctx.arc(0, 0, reach, from, from + 0.7);
		ctx.stroke();
	}
	ctx.restore();
}

/** Rings closing in on the bubble: everything inside them is on its way */
function drawMagnetField(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	reach: number,
	timeMs: number,
	still: boolean
): void {
	ctx.strokeStyle = '#ff7a86';
	ctx.lineWidth = 3;
	for (let i = 0; i < 3; i++) {
		const share = still ? (i + 1) / 3 : 1 - ((timeMs / 1100 + i / 3) % 1);
		ctx.globalAlpha = 0.45 * share;
		ctx.beginPath();
		ctx.arc(x, y, reach * share, 0, Math.PI * 2);
		ctx.stroke();
	}
	ctx.globalAlpha = 1;
}

/** The biggest bubble on the board, whoever that is: it wears the crown */
function biggestBubble(state: BubbleState): Bubble | null {
	let king: Bubble | null = null;
	for (const bubble of [
		...(state.status === 'playing' ? playerCells(state) : []),
		...state.mates.flatMap((mate) => mate.cells),
		...state.ais
	]) {
		if (!king || bubble.radius > king.radius) king = bubble;
	}
	return king;
}

const crownSize = (radius: number, zoom: number) => Math.max(9 / zoom, radius * 0.24);

function crown(
	ctx: CanvasRenderingContext2D,
	king: Bubble,
	motion: BubbleMotion | undefined,
	zoom: number
): void {
	const radius = motion?.get(king.id)?.radius ?? king.radius;
	drawCrown(ctx, drawnX(king), drawnY(king) - radius * 0.97, crownSize(king.radius, zoom));
}

const drawnX = (bubble: Bubble) => bubble.x + (bubble.ox ?? 0);
const drawnY = (bubble: Bubble) => bubble.y + (bubble.oy ?? 0);

/** A squad mate: their bubbles in a friendly colour, with their name over the main one */
function drawMate(
	ctx: CanvasRenderingContext2D,
	mate: MateBubble,
	color: string,
	timeMs: number,
	inView: (x: number, y: number, radius: number) => boolean,
	motion: BubbleMotion | undefined,
	king: Bubble | null,
	zoom: number
): void {
	mate.cells.forEach((cell, index) => {
		const x = drawnX(cell);
		const y = drawnY(cell);
		if (!inView(x, y, cell.radius + 40)) return;
		const moving = motion?.get(cell.id);
		const radius = moving?.radius ?? cell.radius;
		drawBubble(ctx, x, y, radius, color, timeMs, false, null, moving);
		if (mate.shield) drawShield(ctx, x, y, radius, timeMs);
		if (index !== 0) return;
		ctx.save();
		ctx.font = '800 14px system-ui, sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'bottom';
		ctx.lineWidth = 3.5;
		ctx.lineJoin = 'round';
		ctx.strokeStyle = INK;
		ctx.fillStyle = PAPER;
		const label = mate.name.length > 16 ? `${mate.name.slice(0, 15)}…` : mate.name;
		// The name moves up when the crown sits there
		const lift = king === cell ? crownSize(cell.radius, zoom) * 1.7 : 0;
		const top = y - cell.radius - 10 - lift;
		ctx.strokeText(label, x, top);
		ctx.fillText(label, x, top);
		ctx.restore();
	});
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

/**
 * The agent's face inside the player's bubble: warped by the same wobble the film has (a bit
 * stronger, as a lens would), then glossed over so it sits behind the soap film.
 */
function drawBubbleFace(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
	look: AvatarLook,
	timeMs: number,
	motion?: Motion
): void {
	const wobble = Math.sin(timeMs / 280 + x * 0.03) * 0.03;
	const face = radius * 0.42;
	ctx.save();
	ctx.translate(x, y);
	stretchAlong(ctx, motion);
	// The film bends what is behind it: the face breathes against the bubble's own wobble
	ctx.scale(1 + wobble * 2.4, 1 - wobble * 2.4);
	drawAgentFace(ctx, 0, 0, face, look);

	// The glass in front: a shine at the top left and a darker rim toward the edge
	ctx.beginPath();
	ctx.arc(0, 0, face * 1.35, 0, Math.PI * 2);
	const gloss = ctx.createRadialGradient(-face * 0.45, -face * 0.5, face * 0.1, 0, 0, face * 1.35);
	gloss.addColorStop(0, 'rgba(255,255,255,0.5)');
	gloss.addColorStop(0.5, 'rgba(255,255,255,0.1)');
	gloss.addColorStop(1, 'rgba(255,255,255,0)');
	ctx.fillStyle = gloss;
	ctx.fill();

	ctx.beginPath();
	ctx.arc(0, 0, face * 1.35, 0, Math.PI * 2);
	const rim = ctx.createRadialGradient(0, 0, face, 0, 0, face * 1.35);
	rim.addColorStop(0, 'rgba(17,17,17,0)');
	rim.addColorStop(1, 'rgba(17,17,17,0.22)');
	ctx.fillStyle = rim;
	ctx.fill();
	ctx.restore();
}

/** A pulsing red edge while a bigger bubble is close enough to eat you */
let threatKey = '';
let threatGradient: CanvasGradient | null = null;

function drawThreat(
	ctx: CanvasRenderingContext2D,
	width: number,
	height: number,
	timeMs: number,
	threat: boolean
): void {
	if (!threat) return;
	const pulse = 0.5 + Math.sin(timeMs / 180) * 0.5;
	const key = `${width}x${height}`;
	if (key !== threatKey || !threatGradient) {
		threatKey = key;
		threatGradient = ctx.createRadialGradient(
			width / 2,
			height / 2,
			Math.min(width, height) * 0.3,
			width / 2,
			height / 2,
			Math.max(width, height) * 0.7
		);
		threatGradient.addColorStop(0, 'rgba(229,72,77,0)');
		threatGradient.addColorStop(1, 'rgba(229,72,77,1)');
	}
	ctx.globalAlpha = 0.16 + pulse * 0.18;
	ctx.fillStyle = threatGradient;
	ctx.fillRect(0, 0, width, height);
	ctx.globalAlpha = 1;
}

let vignetteKey = '';
let vignetteGradient: CanvasGradient | null = null;

function drawVignette(ctx: CanvasRenderingContext2D, width: number, height: number): void {
	const key = `${width}x${height}`;
	if (key !== vignetteKey || !vignetteGradient) {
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
		vignetteGradient.addColorStop(1, 'rgba(17,17,17,0.3)');
	}
	ctx.fillStyle = vignetteGradient;
	ctx.fillRect(0, 0, width, height);
}

/** A little bubble badge for the shared score card */
export function drawArenaPreview(
	ctx: CanvasRenderingContext2D,
	state: BubbleState,
	x: number,
	y: number,
	size: number
): void {
	ctx.save();
	ctx.beginPath();
	ctx.arc(x, y, size / 2, 0, Math.PI * 2);
	ctx.clip();
	ctx.fillStyle = '#e9efe9';
	ctx.fillRect(x - size / 2, y - size / 2, size, size);
	ctx.strokeStyle = 'rgba(17,17,17,0.08)';
	ctx.lineWidth = 1;
	for (let i = 0; i <= 6; i++) {
		const offset = (i / 6) * size;
		ctx.beginPath();
		ctx.moveTo(x - size / 2 + offset, y - size / 2);
		ctx.lineTo(x - size / 2 + offset, y + size / 2);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(x - size / 2, y - size / 2 + offset);
		ctx.lineTo(x + size / 2, y - size / 2 + offset);
		ctx.stroke();
	}
	drawBubble(ctx, x, y, size * 0.32, BLUE, 0, true);
	ctx.restore();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.arc(x, y, size / 2, 0, Math.PI * 2);
	ctx.stroke();
}
