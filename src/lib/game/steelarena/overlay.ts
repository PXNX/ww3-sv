/*
 * What floats over Steel Arena's battlefield in screen space: a small map in the corner and
 * arrows along the edges toward the things worth driving to (crates, the boss, squad mates).
 */
import { ARENA_SIZE, ENEMY_KINDS, PLAYER_TEAM } from './config';
import type { Ally, ArenaState } from './step';

const INK = '#111111';
export const DROP_COLORS = { repair: '#7fc36a', overdrive: '#f5a53a', shield: '#6cc6f0' } as const;

const BLUE = '#4fa8d8';
const RED = '#e5484d';
const YELLOW = '#f5c83a';
const MATE = '#7fd08a';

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
	mates: readonly Pick<Ally, 'x' | 'y'>[];
}

export function drawArenaOverlay(
	ctx: CanvasRenderingContext2D,
	state: ArenaState,
	options: OverlayOptions
): void {
	const boss = state.enemies.find((enemy) => ENEMY_KINDS[enemy.kind].boss);
	drawArrows(ctx, state, options, boss);
	drawMap(ctx, state, options);
}

function drawArrows(
	ctx: CanvasRenderingContext2D,
	state: ArenaState,
	options: OverlayOptions,
	boss: { x: number; y: number } | undefined
): void {
	const { width, height, cameraX, cameraY, zoom, timeMs, top, right } = options;
	const inset = 24;
	const map = mapSize(width, height);
	const point = (x: number, y: number, color: string, size: number) => {
		const sx = (x - cameraX) * zoom + width / 2;
		const sy = (y - cameraY) * zoom + height / 2;
		if (sx > 0 && sx < width && sy > top && sy < height) return;
		let px = Math.min(width - inset, Math.max(inset, sx));
		const py = Math.min(height - inset, Math.max(top + inset, sy));
		// Clear of the map in the corner
		if (py < top + map + inset) px = Math.min(px, width - right - map - inset);
		const angle = Math.atan2(sy - py, sx - px);
		ctx.save();
		ctx.translate(px, py);
		ctx.rotate(angle);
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
	};
	for (const drop of state.drops) point(drop.x, drop.y, DROP_COLORS[drop.kind], 10);
	for (const mate of options.mates) point(mate.x, mate.y, MATE, 11);
	if (boss) point(boss.x, boss.y, RED, 15);
}

function mapSize(width: number, height: number): number {
	return Math.round(Math.min(92, Math.max(62, Math.min(width, height) * 0.2)));
}

function drawMap(ctx: CanvasRenderingContext2D, state: ArenaState, options: OverlayOptions): void {
	const { width, height, top, right, cameraX, cameraY, zoom, timeMs } = options;
	const size = mapSize(width, height);
	const scale = size / ARENA_SIZE;
	ctx.save();
	ctx.translate(width - size - right, top);
	ctx.fillStyle = 'rgba(17,17,17,0.55)';
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.roundRect(0, 0, size, size, 7);
	ctx.fill();
	ctx.stroke();
	ctx.clip();
	for (const zone of state.zones) {
		ctx.fillStyle = zone.team === PLAYER_TEAM ? 'rgba(79,168,216,0.4)' : 'rgba(229,72,77,0.4)';
		ctx.beginPath();
		ctx.arc(zone.x * scale, zone.y * scale, zone.radius * scale, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.strokeStyle = 'rgba(255,255,255,0.3)';
	ctx.lineWidth = 1;
	ctx.strokeRect(
		(cameraX - width / (2 * zoom)) * scale,
		(cameraY - height / (2 * zoom)) * scale,
		(width / zoom) * scale,
		(height / zoom) * scale
	);
	const dot = (x: number, y: number, radius: number, color: string) => {
		ctx.fillStyle = color;
		ctx.beginPath();
		ctx.arc(x * scale, y * scale, radius, 0, Math.PI * 2);
		ctx.fill();
	};
	for (const enemy of state.enemies) {
		const friend = enemy.team === state.playerTeam;
		if (ENEMY_KINDS[enemy.kind].boss) {
			dot(enemy.x, enemy.y, 4.5 + Math.sin(timeMs / 160), RED);
		} else dot(enemy.x, enemy.y, 1.8, friend ? BLUE : '#ff8a7a');
	}
	for (const drop of state.drops) {
		ctx.fillStyle = DROP_COLORS[drop.kind];
		ctx.fillRect(drop.x * scale - 2, drop.y * scale - 2, 4, 4);
	}
	for (const mate of options.mates) dot(mate.x, mate.y, 2.8, MATE);
	if (state.player.hp > 0) dot(state.player.x, state.player.y, 3, YELLOW);
	ctx.restore();
}
