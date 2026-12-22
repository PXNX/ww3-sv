/*
 * What floats over Pop the Bubble's board in screen space: a small map in the corner and arrows
 * along the edges toward the golden model and squad mates.
 */
import { WORLD_SIZE } from './config';
import { POWER_COLORS } from './props';
import { canEat, playerCells, type BubbleState } from './step';

const INK = '#111111';
const GOLD = '#f5c83a';
const MATE = '#3fbf7f';

export interface OverlayOptions {
	width: number;
	height: number;
	cameraX: number;
	cameraY: number;
	zoom: number;
	timeMs: number;
	/** Where the page's own HUD ends, in CSS pixels from the top */
	top: number;
	/** Safe distance from the right edge */
	right: number;
}

export function mapSize(width: number, height: number): number {
	return Math.round(Math.min(96, Math.max(62, Math.min(width, height) * 0.2)));
}

export function drawOverlay(
	ctx: CanvasRenderingContext2D,
	state: BubbleState,
	options: OverlayOptions
): void {
	for (const mate of state.mates) {
		if (mate.cells[0]) drawArrow(ctx, options, mate.cells[0], MATE, 11);
	}
	for (const ai of state.ais) if (ai.golden) drawArrow(ctx, options, ai, GOLD, 15);
	drawMap(ctx, state, options);
}

function drawArrow(
	ctx: CanvasRenderingContext2D,
	options: OverlayOptions,
	target: { x: number; y: number },
	color: string,
	size: number
): void {
	const { width, height, cameraX, cameraY, zoom, timeMs, top, right } = options;
	const sx = (target.x - cameraX) * zoom + width / 2;
	const sy = (target.y - cameraY) * zoom + height / 2;
	if (sx > 0 && sx < width && sy > 0 && sy < height) return;
	const inset = 24;
	let px = Math.min(width - inset, Math.max(inset, sx));
	const py = Math.min(height - inset, Math.max(top + inset, sy));
	// Clear of the map in the corner
	const map = mapSize(width, height);
	if (py < top + map + inset) px = Math.min(px, width - right - map - inset);
	ctx.save();
	ctx.translate(px, py);
	ctx.rotate(Math.atan2(sy - py, sx - px));
	const nudge = Math.sin(timeMs / 180) * 2;
	ctx.fillStyle = color;
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5;
	ctx.lineJoin = 'round';
	ctx.beginPath();
	ctx.moveTo(size + nudge, 0);
	ctx.lineTo(-size * 0.7 + nudge, -size * 0.8);
	ctx.lineTo(-size * 0.25 + nudge, 0);
	ctx.lineTo(-size * 0.7 + nudge, size * 0.8);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();
	ctx.restore();
}

function drawMap(ctx: CanvasRenderingContext2D, state: BubbleState, options: OverlayOptions): void {
	const { width, height, top, right, cameraX, cameraY, zoom, timeMs } = options;
	const size = mapSize(width, height);
	const scale = size / WORLD_SIZE;
	const playing = state.status === 'playing';
	ctx.save();
	ctx.translate(width - size - right, top);
	ctx.fillStyle = 'rgba(17,17,17,0.6)';
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.roundRect(0, 0, size, size, 7);
	ctx.fill();
	ctx.stroke();
	ctx.clip();
	ctx.strokeStyle = 'rgba(255,255,255,0.3)';
	ctx.lineWidth = 1;
	ctx.strokeRect(
		(cameraX - width / (2 * zoom)) * scale,
		(cameraY - height / (2 * zoom)) * scale,
		(width / zoom) * scale,
		(height / zoom) * scale
	);
	const dot = (at: { x: number; y: number }, radius: number, color: string) => {
		ctx.fillStyle = color;
		ctx.beginPath();
		ctx.arc(at.x * scale, at.y * scale, radius, 0, Math.PI * 2);
		ctx.fill();
	};
	for (const firewall of state.firewalls) dot(firewall, 1.6, 'rgba(229,72,77,0.6)');
	for (const power of state.powers) {
		ctx.fillStyle = POWER_COLORS[power.kind];
		ctx.fillRect(power.x * scale - 1.8, power.y * scale - 1.8, 3.6, 3.6);
	}
	for (const ai of state.ais) {
		if (ai.golden) dot(ai, 3.4 + Math.sin(timeMs / 160), GOLD);
		else {
			const danger = playing && canEat(ai, state.player);
			dot(ai, Math.max(1.8, ai.radius * scale), danger ? '#ff6a6a' : '#cfd6d0');
		}
	}
	for (const mate of state.mates) if (mate.cells[0]) dot(mate.cells[0], 3, MATE);
	if (playing) {
		for (const cell of playerCells(state)) dot(cell, Math.max(3, cell.radius * scale), '#4fc3ff');
	}
	ctx.restore();
}
