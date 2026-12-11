/*
 * The night backdrop of Iron Dome Juggler: a deep sky with stars and the moon over the harbour,
 * a distant skyline with lit windows, dark water, the city street and the radar scope in the
 * corner. Purely decorative: these layers read the field shape, the running clock and (for the
 * scope) the live rockets, but they never change a run and nothing here is tappable.
 */
import {
	BATTERY_X,
	FIELD_START,
	GROUND_Y,
	SEA_END,
	TARGETS,
	WORLD_HEIGHT,
	WORLD_WIDTH
} from './config.js';
import type { DomeField } from './field.js';
import type { DomeState } from './state.js';
import { flightPoint } from './trajectory.js';

/** The clock and the motion preference: all a decorative layer needs */
export interface SceneClock {
	reducedMotion: boolean;
	timeMs: number;
}

const TAU = Math.PI * 2;

/** The night palette shared by the backdrop, the city and the scope */
export const NIGHT = {
	skyTop: '#0a1122',
	skyMid: '#16233f',
	skyLow: '#33405f',
	ink: '#0b1020',
	star: '#fdf3cf',
	moon: '#f7ecc4',
	moonShade: '#ddd0a2',
	cloud: '#26324f',
	cloudRim: '#131b2e',
	water: '#0f2337',
	waterDeep: '#0a1828',
	waterLight: '#2f5a78',
	foam: '#9fc9d9',
	grass: '#263a2a',
	grassDark: '#1b2b1f',
	road: '#2a2f3d',
	roadLine: '#6b7280',
	window: '#ffd77a',
	windowCool: '#bfe9ff',
	silhouette: '#0d1628'
} as const;

/** A cheap deterministic 0..1 value for decorations, stable from frame to frame */
export function hash01(n: number): number {
	const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
}

/**
 * A linear gradient when the context makes one, else the flat fallback colour. The renderer's
 * tests draw on a fake context whose gradient factory returns nothing.
 */
export function linearGradient(
	ctx: CanvasRenderingContext2D,
	x0: number,
	y0: number,
	x1: number,
	y1: number,
	stops: readonly (readonly [number, string])[],
	fallback: string
): string | CanvasGradient {
	const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
	if (!gradient || typeof gradient.addColorStop !== 'function') return fallback;
	for (const [at, color] of stops) gradient.addColorStop(at, color);
	return gradient;
}

/** A radial glow, or fully transparent when the context has no gradients */
export function radialGradient(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
	stops: readonly (readonly [number, string])[],
	fallback = 'rgba(0, 0, 0, 0)'
): string | CanvasGradient {
	const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
	if (!gradient || typeof gradient.addColorStop !== 'function') return fallback;
	for (const [at, color] of stops) gradient.addColorStop(at, color);
	return gradient;
}

// Stars spread over the sky: x across the field, y a share of the sky band, a size and a phase
const STARS = Array.from({ length: 54 }, (_, index) => ({
	x: hash01(index * 5 + 1) * WORLD_WIDTH,
	y: hash01(index * 5 + 2),
	r: 0.6 + hash01(index * 5 + 3) * 1.3,
	phase: hash01(index * 5 + 4) * TAU,
	bright: hash01(index * 5 + 5) > 0.84
}));

interface Tower {
	x: number;
	width: number;
	height: number;
	antenna: number;
	windows: { x: number; y: number; warm: boolean }[];
}

// The far skyline behind the playable city, taller on the city side than across the bay
const TOWERS: Tower[] = (() => {
	const towers: Tower[] = [];
	let x = -10;
	let index = 0;
	while (x < WORLD_WIDTH + 10) {
		const width = 18 + hash01(index * 11 + 1) * 26;
		const far = x < SEA_END;
		const height = far ? 8 + hash01(index * 11 + 2) * 16 : 16 + hash01(index * 11 + 2) * 42;
		const antenna = hash01(index * 11 + 3) > 0.68 ? 6 + hash01(index * 11 + 4) * 10 : 0;
		const windows: { x: number; y: number; warm: boolean }[] = [];
		const columns = Math.floor((width - 8) / 7);
		const rows = Math.floor((height - 6) / 8);
		for (let row = 0; row < rows; row++) {
			for (let column = 0; column < columns; column++) {
				if (hash01(index * 31 + row * 7 + column * 13) > 0.55) {
					windows.push({
						x: 4 + column * 7,
						y: -height + 5 + row * 8,
						warm: hash01(index * 17 + row * 3 + column) > 0.2
					});
				}
			}
		}
		towers.push({ x, width, height, antenna, windows });
		x += width + 2 + hash01(index * 11 + 5) * 8;
		index++;
	}
	return towers;
})();

function drawMoon(ctx: CanvasRenderingContext2D, top: number, stretch: number) {
	const x = 74;
	const y = top + 74 * stretch;
	ctx.fillStyle = radialGradient(ctx, x, y, 54, [
		[0, 'rgba(247, 236, 196, 0.24)'],
		[0.5, 'rgba(247, 236, 196, 0.09)'],
		[1, 'rgba(247, 236, 196, 0)']
	] as const);
	ctx.beginPath();
	ctx.arc(x, y, 54, 0, TAU);
	ctx.fill();
	ctx.beginPath();
	ctx.arc(x, y, 16, 0, TAU);
	ctx.fillStyle = NIGHT.moon;
	ctx.fill();
	ctx.strokeStyle = 'rgba(11, 16, 32, 0.45)';
	ctx.lineWidth = 1.2;
	ctx.stroke();
	ctx.fillStyle = NIGHT.moonShade;
	for (const [dx, dy, r] of [
		[-5, -3, 3.2],
		[4, 4, 2.4],
		[5, -6, 1.8],
		[-3, 6, 1.4]
	] as const) {
		ctx.beginPath();
		ctx.arc(x + dx, y + dy, r, 0, TAU);
		ctx.fill();
	}
}

function drawShootingStar(
	ctx: CanvasRenderingContext2D,
	clock: SceneClock,
	top: number,
	stretch: number
) {
	if (clock.reducedMotion) return;
	const cycleMs = 7600;
	const activeMs = 620;
	const t = (clock.timeMs % cycleMs) / activeMs;
	if (t >= 1) return;
	const index = Math.floor(clock.timeMs / cycleMs);
	const x = 90 + hash01(index * 3 + 1) * 420;
	const y = top + (40 + hash01(index * 3 + 2) * 110) * stretch;
	const travel = 70 * t;
	ctx.save();
	ctx.globalAlpha = Math.sin(Math.min(1, t) * Math.PI) * 0.8;
	ctx.strokeStyle = NIGHT.star;
	ctx.lineWidth = 1.6;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(x - travel, y - travel * 0.35);
	ctx.lineTo(x - travel - 26, y - travel * 0.35 - 9);
	ctx.stroke();
	ctx.restore();
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
	const blobs = [
		[x, y, 14],
		[x + 20 * scale, y - 6 * scale, 18],
		[x + 42 * scale, y, 13]
	] as const;
	for (const [bx, by, radius] of blobs) {
		ctx.beginPath();
		ctx.arc(bx, by, radius * scale, 0, TAU);
		ctx.fillStyle = NIGHT.cloud;
		ctx.fill();
		ctx.strokeStyle = NIGHT.cloudRim;
		ctx.lineWidth = 1.5;
		ctx.stroke();
	}
	ctx.fillStyle = NIGHT.cloud;
	for (const [bx, by, radius] of blobs) {
		ctx.beginPath();
		ctx.arc(bx, by, radius * scale - 1, 0, TAU);
		ctx.fill();
	}
}

function drawSkyline(ctx: CanvasRenderingContext2D) {
	const base = GROUND_Y - 6;
	for (const tower of TOWERS) {
		ctx.fillStyle = NIGHT.silhouette;
		ctx.fillRect(tower.x, base - tower.height, tower.width, tower.height);
		ctx.fillStyle = 'rgba(120, 150, 200, 0.16)';
		ctx.fillRect(tower.x, base - tower.height, tower.width, 1);
		if (tower.antenna > 0) {
			ctx.fillStyle = NIGHT.silhouette;
			ctx.fillRect(
				tower.x + tower.width - 5,
				base - tower.height - tower.antenna,
				1.2,
				tower.antenna
			);
			ctx.fillStyle = 'rgba(229, 72, 77, 0.85)';
			ctx.fillRect(tower.x + tower.width - 5.4, base - tower.height - tower.antenna, 2, 2);
		}
		for (const window of tower.windows) {
			ctx.fillStyle = window.warm ? 'rgba(255, 215, 122, 0.42)' : 'rgba(191, 233, 255, 0.32)';
			ctx.fillRect(tower.x + window.x, base + window.y, 2.6, 2.2);
		}
	}
}

export function drawNightSky(ctx: CanvasRenderingContext2D, field: DomeField, clock: SceneClock) {
	const { top, stretch } = field;
	const skyHeight = GROUND_Y - top;
	ctx.fillStyle = linearGradient(
		ctx,
		0,
		top,
		0,
		GROUND_Y,
		[
			[0, NIGHT.skyTop],
			[0.55, NIGHT.skyMid],
			[1, NIGHT.skyLow]
		] as const,
		NIGHT.skyMid
	);
	ctx.fillRect(0, top, WORLD_WIDTH, skyHeight);

	// The warm haze of a city under the stars
	ctx.fillStyle = radialGradient(ctx, WORLD_WIDTH / 2, GROUND_Y, 280, [
		[0, 'rgba(245, 200, 58, 0.13)'],
		[1, 'rgba(245, 200, 58, 0)']
	] as const);
	ctx.fillRect(0, GROUND_Y - 130, WORLD_WIDTH, 130);

	for (const star of STARS) {
		const y = top + 10 + star.y * (skyHeight - 100);
		ctx.globalAlpha = clock.reducedMotion
			? 0.75
			: 0.5 + 0.4 * Math.abs(Math.sin(clock.timeMs / 900 + star.phase));
		ctx.fillStyle = NIGHT.star;
		if (star.bright) {
			ctx.fillRect(star.x - star.r * 2.4, y - 0.4, star.r * 4.8, 0.8);
			ctx.fillRect(star.x - 0.4, y - star.r * 2.4, 0.8, star.r * 4.8);
		}
		ctx.beginPath();
		ctx.arc(star.x, y, star.r, 0, TAU);
		ctx.fill();
	}
	ctx.globalAlpha = 1;

	drawMoon(ctx, top, stretch);
	drawShootingStar(ctx, clock, top, stretch);

	const drift = clock.reducedMotion ? 0 : (clock.timeMs / 1000) * 5;
	const wrap = WORLD_WIDTH + 140;
	for (const [x, y, scale] of [
		[40, 120, 1],
		[290, 72, 0.8],
		[480, 160, 0.9]
	] as const) {
		drawCloud(ctx, ((x + drift) % wrap) - 70, top + y * stretch, scale);
	}

	drawSkyline(ctx);
}

function drawLighthouse(ctx: CanvasRenderingContext2D, clock: SceneClock) {
	const x = 18;
	const base = GROUND_Y - 4;
	ctx.beginPath();
	ctx.ellipse(x, base, 14, 5, 0, 0, TAU);
	ctx.fillStyle = '#1b2a38';
	ctx.fill();

	// The beam sweeps the bay and stops under reduced motion
	const angle = clock.reducedMotion ? -0.6 : (clock.timeMs / 5200) % TAU;
	ctx.save();
	ctx.translate(x, base - 26);
	ctx.rotate(angle);
	ctx.fillStyle = 'rgba(245, 230, 176, 0.12)';
	ctx.beginPath();
	ctx.moveTo(0, 0);
	ctx.lineTo(56, -7);
	ctx.lineTo(56, 7);
	ctx.closePath();
	ctx.fill();
	ctx.restore();

	ctx.beginPath();
	ctx.moveTo(x - 5, base);
	ctx.lineTo(x - 3.5, base - 22);
	ctx.lineTo(x + 3.5, base - 22);
	ctx.lineTo(x + 5, base);
	ctx.closePath();
	ctx.fillStyle = '#e8e1bc';
	ctx.fill();
	ctx.strokeStyle = NIGHT.ink;
	ctx.lineWidth = 1.5;
	ctx.stroke();
	ctx.fillStyle = '#b8434a';
	ctx.fillRect(x - 4.6, base - 14, 9.2, 3.6);
	ctx.fillRect(x - 4.2, base - 6, 8.4, 3.6);

	ctx.fillStyle = '#2b3140';
	ctx.fillRect(x - 4.5, base - 28, 9, 6);
	ctx.fillStyle = '#f5c83a';
	ctx.fillRect(x - 3, base - 27, 6, 4);
	ctx.fillStyle = radialGradient(ctx, x, base - 25, 18, [
		[0, 'rgba(245, 200, 58, 0.5)'],
		[1, 'rgba(245, 200, 58, 0)']
	] as const);
	ctx.beginPath();
	ctx.arc(x, base - 25, 18, 0, TAU);
	ctx.fill();

	ctx.beginPath();
	ctx.moveTo(x - 5, base - 28);
	ctx.lineTo(x, base - 33);
	ctx.lineTo(x + 5, base - 28);
	ctx.closePath();
	ctx.fillStyle = '#b8434a';
	ctx.fill();
	ctx.strokeStyle = NIGHT.ink;
	ctx.stroke();
}

function drawBoat(ctx: CanvasRenderingContext2D) {
	const x = 68;
	const y = GROUND_Y + 18;
	ctx.beginPath();
	ctx.moveTo(x - 12, y);
	ctx.lineTo(x + 12, y);
	ctx.lineTo(x + 8, y + 5);
	ctx.lineTo(x - 9, y + 5);
	ctx.closePath();
	ctx.fillStyle = NIGHT.silhouette;
	ctx.fill();
	ctx.strokeStyle = 'rgba(11, 16, 32, 0.8)';
	ctx.lineWidth = 1;
	ctx.stroke();
	ctx.strokeStyle = NIGHT.silhouette;
	ctx.beginPath();
	ctx.moveTo(x, y);
	ctx.lineTo(x, y - 13);
	ctx.stroke();
	ctx.fillStyle = '#f5c83a';
	ctx.beginPath();
	ctx.arc(x + 2, y - 13, 1.6, 0, TAU);
	ctx.fill();
}

export function drawNightSea(ctx: CanvasRenderingContext2D, clock: SceneClock) {
	ctx.fillStyle = NIGHT.water;
	ctx.fillRect(0, GROUND_Y - 6, SEA_END, WORLD_HEIGHT - GROUND_Y + 6);
	ctx.fillStyle = NIGHT.waterDeep;
	ctx.fillRect(0, WORLD_HEIGHT - 16, SEA_END, 16);

	// The moon's path on the water, swaying with the tide
	const sway = clock.reducedMotion ? 0 : Math.sin(clock.timeMs / 520) * 2;
	for (let i = 0; i < 7; i++) {
		const width = 20 - i * 2.2;
		ctx.globalAlpha = 0.24 - i * 0.022;
		ctx.fillStyle = NIGHT.foam;
		ctx.fillRect(74 - width / 2 + sway * (i % 2 === 0 ? 1 : -1), GROUND_Y + 2 + i * 6, width, 1.3);
	}
	ctx.globalAlpha = 1;

	// Slow wave rows
	ctx.strokeStyle = NIGHT.waterLight;
	ctx.lineWidth = 2;
	ctx.lineCap = 'round';
	const bob = clock.reducedMotion ? 0 : Math.sin(clock.timeMs / 600) * 3;
	for (let row = 0; row < 3; row++) {
		const y = GROUND_Y + 10 + row * 17;
		ctx.globalAlpha = 0.55 - row * 0.1;
		ctx.beginPath();
		for (let x = 6 + (row % 2) * 14; x < SEA_END - 14; x += 36) {
			ctx.moveTo(x + bob, y);
			ctx.quadraticCurveTo(x + 9 + bob, y - 6, x + 18 + bob, y);
		}
		ctx.stroke();
	}
	ctx.globalAlpha = 1;

	drawBoat(ctx);
	drawLighthouse(ctx, clock);

	// The shoreline
	ctx.strokeStyle = NIGHT.ink;
	ctx.lineWidth = 2.5;
	ctx.beginPath();
	ctx.moveTo(0, GROUND_Y - 6);
	ctx.lineTo(SEA_END, GROUND_Y - 6);
	ctx.stroke();
}

function tree(ctx: CanvasRenderingContext2D, x: number) {
	ctx.fillStyle = NIGHT.grassDark;
	ctx.fillRect(x - 3, GROUND_Y - 20, 6, 20);
	ctx.beginPath();
	ctx.arc(x, GROUND_Y - 28, 13, 0, TAU);
	ctx.fillStyle = '#1d3122';
	ctx.fill();
	ctx.strokeStyle = NIGHT.ink;
	ctx.lineWidth = 1.5;
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(x - 3, GROUND_Y - 31, 8, Math.PI, Math.PI * 1.6);
	ctx.strokeStyle = 'rgba(140, 180, 150, 0.35)';
	ctx.stroke();
}

function lamp(ctx: CanvasRenderingContext2D, x: number, clock: SceneClock) {
	const flicker = clock.reducedMotion ? 0 : Math.sin(clock.timeMs / 600 + x) * 0.04;
	ctx.fillStyle = radialGradient(ctx, x, GROUND_Y + 6, 32, [
		[0, `rgba(245, 200, 58, ${0.24 + flicker})`],
		[1, 'rgba(245, 200, 58, 0)']
	] as const);
	ctx.beginPath();
	ctx.ellipse(x, GROUND_Y + 6, 32, 12, 0, 0, TAU);
	ctx.fill();
	ctx.strokeStyle = NIGHT.ink;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(x, GROUND_Y);
	ctx.lineTo(x, GROUND_Y - 30);
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(x, GROUND_Y - 32, 4, 0, TAU);
	ctx.fillStyle = NIGHT.window;
	ctx.fill();
	ctx.strokeStyle = NIGHT.ink;
	ctx.lineWidth = 1.5;
	ctx.stroke();
}

// One lamp in the empty field, clear of the last house
const FIELD_START_LAMP = 486;

export function drawNightGround(ctx: CanvasRenderingContext2D, clock: SceneClock) {
	ctx.fillStyle = NIGHT.grass;
	ctx.fillRect(SEA_END, GROUND_Y - 6, WORLD_WIDTH - SEA_END, WORLD_HEIGHT - GROUND_Y + 6);

	// A road through the city, with a dashed centre line
	ctx.fillStyle = NIGHT.road;
	ctx.fillRect(SEA_END + 12, GROUND_Y + 2, FIELD_START - SEA_END - 12, 16);
	ctx.strokeStyle = NIGHT.roadLine;
	ctx.lineWidth = 1.5;
	ctx.setLineDash([8, 9]);
	ctx.beginPath();
	ctx.moveTo(SEA_END + 12, GROUND_Y + 10);
	ctx.lineTo(FIELD_START, GROUND_Y + 10);
	ctx.stroke();
	ctx.setLineDash([]);

	// Grass tufts along the kerb and a darker band at the bottom of the picture
	ctx.strokeStyle = NIGHT.grassDark;
	ctx.lineWidth = 2;
	ctx.lineCap = 'round';
	for (let x = SEA_END + 20; x < WORLD_WIDTH - 10; x += 34) {
		const height = 3 + hash01(x) * 4;
		ctx.beginPath();
		ctx.moveTo(x, GROUND_Y + 24);
		ctx.lineTo(x - 1.5, GROUND_Y + 24 - height);
		ctx.moveTo(x + 3, GROUND_Y + 24);
		ctx.lineTo(x + 4, GROUND_Y + 24 - height * 0.7);
		ctx.stroke();
	}
	ctx.fillStyle = NIGHT.grassDark;
	ctx.fillRect(SEA_END, WORLD_HEIGHT - 10, WORLD_WIDTH - SEA_END, 10);

	// The ground line
	ctx.strokeStyle = NIGHT.ink;
	ctx.lineWidth = 2.5;
	ctx.beginPath();
	ctx.moveTo(SEA_END, GROUND_Y - 6);
	ctx.lineTo(WORLD_WIDTH, GROUND_Y - 6);
	ctx.stroke();

	tree(ctx, 518);
	tree(ctx, 590);
	ctx.beginPath();
	ctx.arc(554, GROUND_Y - 8, 11, 0, TAU);
	ctx.fillStyle = '#8a7434';
	ctx.fill();
	ctx.strokeStyle = NIGHT.ink;
	ctx.lineWidth = 2;
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(554, GROUND_Y - 8, 6, 0.4, Math.PI * 1.6);
	ctx.strokeStyle = 'rgba(11, 16, 32, 0.5)';
	ctx.lineWidth = 1;
	ctx.stroke();

	lamp(ctx, SEA_END + 8, clock);
	lamp(ctx, FIELD_START_LAMP, clock);
}

export function drawVignette(ctx: CanvasRenderingContext2D, field: DomeField) {
	const top = field.top;
	ctx.fillStyle = linearGradient(
		ctx,
		0,
		top,
		0,
		top + 56,
		[
			[0, 'rgba(4, 8, 18, 0.5)'],
			[1, 'rgba(4, 8, 18, 0)']
		] as const,
		'rgba(0, 0, 0, 0)'
	);
	ctx.fillRect(0, top, WORLD_WIDTH, 56);
	ctx.fillStyle = linearGradient(
		ctx,
		0,
		GROUND_Y + 20,
		0,
		WORLD_HEIGHT,
		[
			[0, 'rgba(4, 8, 18, 0)'],
			[1, 'rgba(4, 8, 18, 0.45)']
		] as const,
		'rgba(0, 0, 0, 0)'
	);
	ctx.fillRect(0, GROUND_Y + 20, WORLD_WIDTH, WORLD_HEIGHT - GROUND_Y - 20);
}

/**
 * The radar scope in the corner: range rings, a sweep and a blip for every rocket, warm for a
 * threat to a standing building and gold for the valuable ones. A HUD, never a hit area.
 */
export function drawRadarScope(ctx: CanvasRenderingContext2D, state: DomeState, clock: SceneClock) {
	const top = state.field.top;
	const radius = 27;
	const cx = WORLD_WIDTH - 46;
	const cy = top + 46;
	const sweep = clock.reducedMotion ? -Math.PI / 3 : (clock.timeMs / 1600) % TAU;

	ctx.save();
	ctx.beginPath();
	ctx.roundRect(cx - 40, cy - 38, 80, 76, 10);
	ctx.fillStyle = 'rgba(6, 13, 26, 0.55)';
	ctx.fill();
	ctx.strokeStyle = 'rgba(126, 170, 210, 0.4)';
	ctx.lineWidth = 1.5;
	ctx.stroke();

	ctx.beginPath();
	ctx.arc(cx, cy, radius, 0, TAU);
	ctx.fillStyle = 'rgba(10, 40, 44, 0.65)';
	ctx.fill();
	ctx.strokeStyle = 'rgba(110, 210, 190, 0.65)';
	ctx.lineWidth = 1.4;
	ctx.stroke();

	ctx.strokeStyle = 'rgba(110, 210, 190, 0.25)';
	ctx.lineWidth = 1;
	for (const ring of [radius / 3, (radius * 2) / 3]) {
		ctx.beginPath();
		ctx.arc(cx, cy, ring, 0, TAU);
		ctx.stroke();
	}
	ctx.beginPath();
	ctx.moveTo(cx - radius, cy);
	ctx.lineTo(cx + radius, cy);
	ctx.moveTo(cx, cy - radius);
	ctx.lineTo(cx, cy + radius);
	ctx.stroke();

	ctx.strokeStyle = 'rgba(110, 210, 190, 0.5)';
	for (let i = 0; i < 12; i++) {
		const angle = (i / 12) * TAU;
		const inner = radius - (i % 3 === 0 ? 5 : 3);
		ctx.beginPath();
		ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
		ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
		ctx.stroke();
	}

	ctx.beginPath();
	ctx.moveTo(cx, cy);
	ctx.arc(cx, cy, radius, sweep - 0.5, sweep);
	ctx.closePath();
	ctx.fillStyle = 'rgba(120, 230, 200, 0.1)';
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(cx, cy);
	ctx.lineTo(cx + Math.cos(sweep) * radius, cy + Math.sin(sweep) * radius);
	ctx.strokeStyle = 'rgba(140, 240, 210, 0.75)';
	ctx.lineWidth = 1.5;
	ctx.stroke();

	// Blips: where each rocket is in the field, coloured by what it threatens
	const mapX = (x: number) => cx + (x / WORLD_WIDTH - 0.5) * 2 * (radius - 4);
	const mapY = (y: number) => cy + ((y - top) / (GROUND_Y - top) - 0.5) * 2 * (radius - 4);
	for (const rocket of state.rockets) {
		const at = flightPoint(rocket.flight, rocket.elapsedMs);
		const value =
			rocket.targetIndex !== null && !state.ruined[rocket.targetIndex]
				? TARGETS[rocket.targetIndex!].value
				: 0;
		const color = value >= 30 ? '#f5c83a' : value > 0 ? '#ff6b5e' : 'rgba(160, 180, 205, 0.75)';
		const bx = mapX(at.x);
		const by = mapY(at.y);
		ctx.fillStyle = color;
		ctx.beginPath();
		ctx.arc(bx, by, value > 0 ? 2 : 1.4, 0, TAU);
		ctx.fill();
		if (value > 0) {
			ctx.strokeStyle = color;
			ctx.globalAlpha = 0.4;
			ctx.beginPath();
			ctx.arc(bx, by, 4, 0, TAU);
			ctx.stroke();
			ctx.globalAlpha = 1;
		}
	}

	// The battery itself, a little triangle near the bottom of the scope
	const bx = mapX(BATTERY_X);
	const by = mapY(GROUND_Y - 8);
	ctx.fillStyle = '#8de0c0';
	ctx.beginPath();
	ctx.moveTo(bx, by - 4);
	ctx.lineTo(bx - 3.5, by + 2);
	ctx.lineTo(bx + 3.5, by + 2);
	ctx.closePath();
	ctx.fill();

	// A soft phosphor glow on the glass
	ctx.fillStyle = radialGradient(ctx, cx, cy, radius, [
		[0, 'rgba(140, 240, 210, 0.06)'],
		[1, 'rgba(140, 240, 210, 0)']
	] as const);
	ctx.beginPath();
	ctx.arc(cx, cy, radius, 0, TAU);
	ctx.fill();
	ctx.restore();
}
