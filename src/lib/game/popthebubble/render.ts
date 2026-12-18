/*
 * Pop the Bubble's canvas: a pale circuit-board world seen from above, RAM and GPU chips
 * scattered across it and glossy AI bubbles of every size. Purely visual - it reads the rules
 * state and never changes it.
 */
import { START_RADIUS, WALL, WORLD_SIZE } from './config';
import type { BubbleState, Pellet } from './step';

const INK = '#111111';
const PAPER = '#ffffff';
const BLUE = '#4fa8d8';
const YELLOW = '#f5c83a';
const RAM_GREEN = '#3f8f5a';
const GPU_GOLD = '#d9a521';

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

export type EffectKind = 'pop' | 'popup' | 'ring' | 'spark';

export interface Effect {
	kind: EffectKind;
	x: number;
	y: number;
	size: number;
	ageMs: number;
	durationMs: number;
	text?: string;
	angle?: number;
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
}

/** The view widens as the bubble grows, Agar-style */
export function zoomFor(radius: number): number {
	return Math.max(0.55, Math.min(1.15, 1.15 - (radius - START_RADIUS) * 0.005));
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

// -- Ground ------------------------------------------------------------------------------------

function scatter(seed: number): () => number {
	let value = seed >>> 0;
	return () => {
		value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
		return value / 4294967296;
	};
}

let boardTile: HTMLCanvasElement | null = null;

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
	return ctx.createPattern(boardTile, 'repeat');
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
	isPlayer: boolean
): void {
	ctx.save();
	ctx.translate(x, y);

	// Contact shadow
	ctx.fillStyle = 'rgba(17,17,17,0.13)';
	ctx.beginPath();
	ctx.ellipse(4, 5, radius, radius * 0.92, 0, 0, Math.PI * 2);
	ctx.fill();

	const gradient = ctx.createRadialGradient(
		-radius * 0.35,
		-radius * 0.4,
		radius * 0.08,
		0,
		0,
		radius
	);
	gradient.addColorStop(0, mix(color, PAPER, 0.55));
	gradient.addColorStop(0.6, color);
	gradient.addColorStop(1, mix(color, INK, 0.25));
	ctx.fillStyle = gradient;
	ctx.beginPath();
	ctx.arc(0, 0, radius, 0, Math.PI * 2);
	ctx.fill();

	// Circuit veins inside, so a bubble reads as a machine
	if (radius > 26) {
		ctx.save();
		ctx.beginPath();
		ctx.arc(0, 0, radius - 3, 0, Math.PI * 2);
		ctx.clip();
		ctx.strokeStyle = 'rgba(17,17,17,0.16)';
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
			ctx.fillStyle = 'rgba(17,17,17,0.2)';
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

	// A small machine face
	if (radius > 22) {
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

	// Glossy highlight
	ctx.fillStyle = 'rgba(255,255,255,0.42)';
	ctx.beginPath();
	ctx.ellipse(-radius * 0.34, -radius * 0.4, radius * 0.26, radius * 0.15, -0.6, 0, Math.PI * 2);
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

function drawEffect(ctx: CanvasRenderingContext2D, effect: Effect): void {
	const progress = Math.min(1, effect.ageMs / effect.durationMs);
	const fade = 1 - progress;
	switch (effect.kind) {
		case 'pop': {
			ctx.strokeStyle = `rgba(17,17,17,${fade * 0.7})`;
			ctx.lineWidth = 3;
			ctx.beginPath();
			ctx.arc(effect.x, effect.y, effect.size * (0.5 + progress), 0, Math.PI * 2);
			ctx.stroke();
			for (let i = 0; i < 8; i++) {
				const angle = (i / 8) * Math.PI * 2;
				const reach = effect.size * (0.4 + progress * 1.2);
				ctx.fillStyle = `rgba(255,255,255,${fade * 0.8})`;
				ctx.beginPath();
				ctx.arc(
					effect.x + Math.cos(angle) * reach,
					effect.y + Math.sin(angle) * reach,
					2.5 * fade + 0.5,
					0,
					Math.PI * 2
				);
				ctx.fill();
			}
			break;
		}
		case 'ring': {
			ctx.strokeStyle = `rgba(79,168,216,${fade * 0.8})`;
			ctx.lineWidth = 2;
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
			ctx.globalAlpha = fade;
			ctx.font = '800 15px system-ui, sans-serif';
			ctx.textAlign = 'center';
			ctx.lineWidth = 3;
			ctx.strokeStyle = INK;
			ctx.fillStyle = YELLOW;
			const text = effect.text ?? '';
			ctx.strokeText(text, effect.x, effect.y - progress * 26);
			ctx.fillText(text, effect.x, effect.y - progress * 26);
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
	drawWall(ctx);

	for (const pellet of state.pellets) {
		if (!visible(pellet.x, pellet.y, 16, viewLeft, viewTop, viewWidth, viewHeight)) continue;
		drawPellet(ctx, pellet, timeMs);
	}

	// Small bubbles under big ones, so the big one is never hidden
	const ais = [...state.ais].sort((a, b) => a.radius - b.radius);
	for (const ai of ais) {
		if (!visible(ai.x, ai.y, ai.radius + 20, viewLeft, viewTop, viewWidth, viewHeight)) continue;
		drawBubble(
			ctx,
			ai.x,
			ai.y,
			ai.radius,
			BUBBLE_COLORS[ai.id % BUBBLE_COLORS.length],
			timeMs,
			false
		);
	}

	const player = state.player;
	drawBubble(ctx, player.x, player.y, player.radius, BLUE, timeMs, true);

	for (const effect of extras.effects ?? []) drawEffect(ctx, effect);
	ctx.restore();

	drawVignette(ctx, width, height);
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

function drawVignette(ctx: CanvasRenderingContext2D, width: number, height: number): void {
	const gradient = ctx.createRadialGradient(
		width / 2,
		height / 2,
		Math.min(width, height) * 0.35,
		width / 2,
		height / 2,
		Math.max(width, height) * 0.75
	);
	gradient.addColorStop(0, 'rgba(17,17,17,0)');
	gradient.addColorStop(1, 'rgba(17,17,17,0.3)');
	ctx.fillStyle = gradient;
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
