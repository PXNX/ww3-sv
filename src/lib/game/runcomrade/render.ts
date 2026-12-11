/*
 * Canvas drawing for Run Comrade: a sunrise sunflower field in perspective with the runner at the
 * bottom, obstacles and pickups coming down the three lanes, rows of sunflowers along the lane
 * borders (thicker the further you run), the chasing drone peeking in at the bottom edge and short
 * cartoon effects. Everything is in screen units (see config.ts WORLD_WIDTH x WORLD_HEIGHT).
 *
 * Background scenery lives in scenery.ts and cosmetic particles in particles.ts; this file
 * composes them with the course objects and the feedback effects the store emits.
 */
import {
	JUMP_MS,
	MAX_SPEED,
	STUMBLE_ANIM_MS,
	STUMBLE_GRACE_MS,
	VIEW_AHEAD,
	WORLD_HEIGHT,
	WORLD_WIDTH,
	type Lane
} from './config';
import {
	INK,
	PAPER,
	SAND,
	TIE_RED,
	YELLOW,
	drawCoin,
	drawDitch,
	drawDrone,
	drawDustPuff,
	drawHelmet,
	drawMine,
	drawRiceBowl,
	drawRunner,
	drawSparkle,
	drawStar,
	drawSunflower,
	drawTractorArm,
	type RunnerPose
} from './art';
import { densityAt, speedAt } from './patterns';
import { glanceAmount } from './glance';
import { opacityAt, visibility } from './weather';
import { HORIZON_Y, RUNNER_Y, groundY, laneX, scaleAt } from './projection';
import { isAirborne, isDucking, type RunState } from './state';
import { drawLandscape } from './scenery';
import { drawParticles, type Particle } from './particles';

export { mixColor } from './art';

const DISPLAY_FONT = "'Baloo 2', system-ui, sans-serif";

export type Effect =
	| {
			kind: 'popup';
			x: number;
			y: number;
			text: string;
			big: boolean;
			ageMs: number;
			durationMs: number;
	  }
	| { kind: 'poof'; x: number; y: number; ageMs: number; durationMs: number }
	| { kind: 'ring'; x: number; y: number; ageMs: number; durationMs: number };

export interface SceneExtras {
	effects: readonly Effect[];
	/** Skip the swaying flowers and the camera bob */
	reducedMotion: boolean;
	/** Short-lived cosmetic particles spawned by the canvas (dust, sparks, shock rings) */
	particles?: readonly Particle[];
}

const NO_EXTRAS: SceneExtras = { effects: [], reducedMotion: true };

/** Positions (in lanes) of the rows of sunflowers: the lane borders plus the field around them */
const FLOWER_ROWS = [-2.1, -1.4, -0.5, 0.5, 1.5, 2.5, 3.4, 4.1];
const FLOWER_SPACING = 1.6;
const TALL_SPACING = 1.1;
const TALL_HEIGHT = 104;
const CULL_BEHIND = -3.5;

/** A small deterministic hash to [0, 1), so flowers keep their place and look while scrolling */
function hash(a: number, b: number): number {
	let h = Math.imul(a | 0, 0x45d9f3b) ^ Math.imul((b + 7) | 0, 0x119de1f3);
	h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
	h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
	return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** A long, soft morning shadow stretching away from the low sun (to the left) */
function drawLongShadow(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	s: number,
	dawn: number,
	width: number
) {
	if (dawn < 0.05) return;
	ctx.beginPath();
	ctx.ellipse(
		x - width * 0.9 * s * dawn,
		y + 2 * s,
		width * s * (0.4 + dawn * 1.1),
		5 * s,
		0,
		0,
		Math.PI * 2
	);
	ctx.fillStyle = `rgba(60, 30, 70, ${0.22 * dawn})`;
	ctx.fill();
}

type Item =
	| { z: number; kind: 'flower'; lane: number; height: number; seed: number }
	| { z: number; kind: 'ditch' | 'arm' | 'mine'; lane: Lane }
	| { z: number; kind: 'helmet' | 'rice' | 'coin'; lane: Lane }
	| { z: number; kind: 'runner' };

export function runnerPose(state: RunState, reducedMotion = true): RunnerPose {
	const runner = state.runner;
	const t = runner.jumpMs >= 0 ? Math.min(1, runner.jumpMs / JUMP_MS) : 0;
	const hop = 4 * t * (1 - t);
	const stumbling = runner.stumbleMs > 0;
	const grace = runner.graceMs > 0 && !stumbling;
	return {
		// Reduced motion keeps one still mid-stride pose instead of a cycling run
		stride: reducedMotion ? 1.15 : state.distance * 1.5,
		lift: isAirborne(runner) ? hop * 96 : 0,
		crouch: isDucking(runner) ? 1 : 0,
		tilt: stumbling ? Math.sin((runner.stumbleMs / STUMBLE_ANIM_MS) * Math.PI * 5) * 0.32 : 0,
		shield: state.power.shield,
		boost: state.power.boostMs > 0,
		alpha: grace && Math.floor(runner.graceMs / (STUMBLE_GRACE_MS / 7)) % 2 === 0 ? 0.45 : 1,
		// With reduced motion the glance is a still shocked pose instead of a turn
		glance: reducedMotion ? (glanceAmount(state.glance) > 0 ? 1 : 0) : glanceAmount(state.glance),
		still: reducedMotion,
		time: reducedMotion ? 0 : state.timeMs / 1000,
		speed: Math.min(1, state.speed / MAX_SPEED),
		surge: state.surge.leftMs > 0
	};
}

function collectItems(state: RunState): Item[] {
	const items: Item[] = [{ z: state.distance, kind: 'runner' }];
	const from = state.distance + CULL_BEHIND;
	const to = state.distance + VIEW_AHEAD;

	// Rows of sunflowers: more of them are in bloom the further the run has come
	const first = Math.ceil(from / FLOWER_SPACING);
	const last = Math.floor(to / FLOWER_SPACING);
	for (let k = first; k <= last; k++) {
		FLOWER_ROWS.forEach((lane, row) => {
			const z = k * FLOWER_SPACING + hash(k, row) * 0.9;
			if (z < from || z > to) return;
			const keep = 0.42 + 0.58 * densityAt(z);
			if (hash(k, row + 40) > keep) return;
			items.push({
				z,
				kind: 'flower',
				lane: lane + (hash(k, row + 80) - 0.5) * 0.18,
				height: 38 + hash(k, row + 120) * 16,
				seed: hash(k, row + 160)
			});
		});
	}

	// Tall sunflowers along the borders of the lanes where they hide the drone
	for (const patch of state.field.patches) {
		if (patch.zEnd < from || patch.zStart > to) continue;
		const borders = new Set<number>();
		for (const lane of patch.lanes) {
			borders.add(lane - 0.5);
			borders.add(lane + 0.5);
		}
		const startK = Math.ceil(patch.zStart / TALL_SPACING);
		for (let k = startK; k * TALL_SPACING <= patch.zEnd; k++) {
			const z = k * TALL_SPACING;
			if (z < from || z > to) continue;
			for (const lane of borders) {
				items.push({
					z: z + hash(k, lane * 10) * 0.5,
					kind: 'flower',
					lane: lane + (hash(k, lane * 10 + 3) - 0.5) * 0.14,
					height: TALL_HEIGHT + hash(k, lane * 10 + 6) * 24,
					seed: hash(k, lane * 10 + 9)
				});
			}
		}
	}

	for (const row of state.field.rows) {
		if (row.z < from || row.z > to) continue;
		for (const lane of [0, 1, 2] as const) {
			const kind = row.cells[lane];
			if (kind !== null && !row.spent[lane]) items.push({ z: row.z, kind, lane });
		}
	}
	for (const pickup of state.field.pickups) {
		if (pickup.taken || pickup.z < from || pickup.z > to) continue;
		items.push({ z: pickup.z, kind: pickup.kind, lane: pickup.lane });
	}
	items.sort((a, b) => b.z - a.z);
	return items;
}

/** A soft aura under a pickup, with a couple of orbiting sparkles */
function drawPickupAura(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	s: number,
	time: number,
	color: string
) {
	ctx.save();
	const fade = ctx.globalAlpha;
	ctx.globalAlpha = fade * 0.5;
	ctx.beginPath();
	ctx.ellipse(x, y, 24 * s, 7 * s, 0, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(0,0,0,0.14)';
	ctx.fill();
	ctx.beginPath();
	ctx.arc(x, y - 16 * s, (22 + Math.sin(time * 3) * 3) * s, 0, Math.PI * 2);
	ctx.fillStyle = color;
	ctx.globalAlpha = fade * 0.14;
	ctx.fill();
	ctx.globalAlpha = fade * 0.8;
	for (let i = 0; i < 3; i++) {
		const angle = time * 1.6 + (i / 3) * Math.PI * 2;
		drawSparkle(
			ctx,
			x + Math.cos(angle) * 20 * s,
			y - 18 * s + Math.sin(angle) * 9 * s,
			2.4 * s,
			i % 2 ? PAPER : YELLOW,
			0.7
		);
	}
	ctx.restore();
}

function drawItem(ctx: CanvasRenderingContext2D, state: RunState, item: Item, extras: SceneExtras) {
	const ahead = item.z - state.distance;
	const s = scaleAt(ahead);
	const y = groundY(ahead);
	const time = extras.reducedMotion ? 0 : state.timeMs / 1000;
	const dawn = state.weather.dawn;
	if (item.kind === 'runner') {
		const runnerX = laneX(state.runner.x, 0);
		drawLongShadow(ctx, runnerX, RUNNER_Y, 1, dawn, 40);
		drawRunner(ctx, runnerX, RUNNER_Y, 1, runnerPose(state, extras.reducedMotion));
		return;
	}
	// Fog fades things out, but never closer than a runner needs to see them
	const fade = opacityAt(ahead, visibility(state.weather, speedAt(state.distance)));
	if (fade <= 0) return;
	if (fade < 1) ctx.globalAlpha = fade;
	drawLongShadow(ctx, laneX(item.lane, ahead), y, s, dawn, item.kind === 'flower' ? 24 : 38);
	if (item.kind === 'flower') {
		const x = laneX(item.lane, ahead);
		drawSunflower(
			ctx,
			x,
			y,
			s,
			item.height,
			Math.sin(time * 1.6 + item.seed * 6.28) * 0.28,
			item.seed
		);
	} else {
		const x = laneX(item.lane, ahead);
		switch (item.kind) {
			case 'ditch':
				drawDitch(ctx, x, y, s, time + item.z);
				break;
			case 'arm':
				drawTractorArm(ctx, x, y, s, time + item.z);
				break;
			case 'mine':
				drawMine(ctx, x, y, s, Math.sin(time * 9 + item.z) > 0);
				break;
			case 'helmet':
				drawPickupAura(ctx, x, y, s, time + item.z, YELLOW);
				drawHelmet(ctx, x, y - (16 + Math.sin(time * 4 + item.z) * 4) * s, s, 1);
				break;
			case 'rice':
				drawPickupAura(ctx, x, y, s, time + item.z, '#8fd0ff');
				drawRiceBowl(ctx, x, y - (16 + Math.sin(time * 4 + item.z) * 4) * s, s, time);
				break;
			case 'coin':
				drawPickupAura(ctx, x, y, s, time * 1.4 + item.z, YELLOW);
				drawCoin(ctx, x, y - (12 + Math.sin(time * 5 + item.z) * 4) * s, s, time * 2.4 + item.z);
				break;
		}
	}
	if (fade < 1) ctx.globalAlpha = 1;
}

/**
 * Fog haze over the far field, the dark tint of heavy fog and the warm light of dawn. Fog shades the
 * distance hard so that anything far enough away simply dissolves into the grey; things close to the
 * runner stay readable.
 */
function drawAtmosphere(ctx: CanvasRenderingContext2D, state: RunState, extras: SceneExtras) {
	const { dawn, fog } = state.weather;
	const time = extras.reducedMotion ? 0 : state.timeMs / 1000;
	if (fog > 0.01) {
		// A slow drift in the density, skipped for reduced motion
		const drift = extras.reducedMotion ? 1 : 1 + 0.06 * Math.sin(state.timeMs / 1100);
		const reach = groundY(visibility(state.weather, speedAt(state.distance)) * 0.55);
		const haze = ctx.createLinearGradient(0, 0, 0, reach);
		const alpha = Math.min(1, fog * 0.98 * drift);
		haze.addColorStop(0, `rgba(186, 193, 202, ${alpha * 0.7})`);
		haze.addColorStop(HORIZON_Y / reach, `rgba(186, 193, 202, ${alpha})`);
		haze.addColorStop(1, 'rgba(186, 193, 202, 0)');
		ctx.fillStyle = haze;
		ctx.fillRect(0, 0, WORLD_WIDTH, reach);
		// Low banks of fog drifting across the field
		ctx.save();
		ctx.globalAlpha = 0.18 * fog;
		ctx.fillStyle = '#dfe5ea';
		for (let i = 0; i < 4; i++) {
			const x = ((i * 137 + state.distance * (2 + i * 0.4)) % (WORLD_WIDTH + 160)) - 80;
			const y = HORIZON_Y + 30 + i * 46;
			ctx.beginPath();
			ctx.ellipse(x, y, 90 + i * 18, 12 + i * 3, 0, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.restore();
		ctx.fillStyle = `rgba(10, 16, 34, ${0.5 * fog})`;
		ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
	}
	if (dawn > 0.01) {
		const warm = ctx.createLinearGradient(0, HORIZON_Y, 0, WORLD_HEIGHT);
		warm.addColorStop(0, `rgba(255, 150, 90, ${0.24 * dawn})`);
		warm.addColorStop(0.5, `rgba(255, 140, 80, ${0.1 * dawn})`);
		warm.addColorStop(1, 'rgba(255, 140, 80, 0)');
		ctx.fillStyle = warm;
		ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
		// Light rays fanning from the low sun, very soft
		ctx.save();
		ctx.globalAlpha = 0.1 * dawn;
		ctx.fillStyle = '#ffe3a3';
		for (let i = 0; i < 4; i++) {
			const spread = 0.16 + i * 0.09;
			ctx.beginPath();
			ctx.moveTo(WORLD_WIDTH - 72, 54 + dawn * (HORIZON_Y - 82));
			ctx.lineTo(WORLD_WIDTH - 72 - Math.cos(spread + time * 0.01) * 520, HORIZON_Y + 260);
			ctx.lineTo(WORLD_WIDTH - 72 - Math.cos(spread + 0.04) * 520, HORIZON_Y + 260);
			ctx.closePath();
			ctx.fill();
		}
		ctx.restore();
	}
}

/** Where the chasing drone hangs on screen, null while it is too far away to see */
export function dronePlacement(state: RunState): { x: number; y: number; scale: number } | null {
	if (state.hidden) return null;
	const close = Math.min(1, Math.max(0, (9 - state.drone.gap) / 9));
	if (state.drone.gap >= 9) return null;
	const wobble = Math.sin(state.drone.phase * 3.1) * 16 * (1 - close * 0.5);
	return {
		x: laneX(state.drone.x, 0) + wobble,
		y: WORLD_HEIGHT + 30 - close * 170,
		scale: 0.75 + close * 0.85
	};
}

/** The drone's pursuit: a red sight line, motion streaks and a pulsing danger vignette */
function drawChase(
	ctx: CanvasRenderingContext2D,
	state: RunState,
	drone: { x: number; y: number; scale: number }
) {
	const close = Math.min(1, Math.max(0, (9 - state.drone.gap) / 9));
	if (close <= 0.02) return;
	const runnerX = laneX(state.runner.x, 0);
	// The red sight line from the lens to the runner's heels
	ctx.save();
	const beam = ctx.createLinearGradient(drone.x, drone.y, runnerX, RUNNER_Y);
	beam.addColorStop(0, `rgba(255, 70, 70, ${0.42 * close})`);
	beam.addColorStop(1, `rgba(255, 70, 70, 0)`);
	ctx.strokeStyle = beam;
	ctx.lineWidth = 2 + close * 2;
	ctx.setLineDash([5, 7]);
	ctx.beginPath();
	ctx.moveTo(drone.x, drone.y - 8);
	ctx.lineTo(runnerX, RUNNER_Y - 4);
	ctx.stroke();
	ctx.setLineDash([]);
	// A pulsing dot right behind the heels
	const pulse = 0.5 + Math.sin(state.drone.phase * 9) * 0.5;
	ctx.beginPath();
	ctx.arc(runnerX, RUNNER_Y - 4, 2 + pulse * 2.4, 0, Math.PI * 2);
	ctx.fillStyle = `rgba(255, 80, 80, ${0.5 + pulse * 0.4})`;
	ctx.fill();
	// Speed streaks either side of the drone
	ctx.strokeStyle = `rgba(255, 255, 255, ${0.2 + close * 0.3})`;
	ctx.lineCap = 'round';
	for (let i = 0; i < 5; i++) {
		const side = i % 2 ? 1 : -1;
		const y = drone.y + (hash(i, 3) - 0.5) * 70;
		const length = 14 + hash(i, 4) * 26 + close * 20;
		ctx.lineWidth = 1.4 + hash(i, 5) * 1.6;
		ctx.beginPath();
		ctx.moveTo(drone.x + side * (30 + hash(i, 6) * 30), y);
		ctx.lineTo(drone.x + side * (30 + hash(i, 6) * 30 + length), y - length * 0.4);
		ctx.stroke();
	}
	ctx.restore();
	// Red vignette while it is close
	if (close > 0.35) {
		const edge = ctx.createRadialGradient(
			WORLD_WIDTH / 2,
			WORLD_HEIGHT * 0.7,
			140,
			WORLD_WIDTH / 2,
			WORLD_HEIGHT * 0.7,
			360
		);
		const strength = (close - 0.35) / 0.65;
		edge.addColorStop(0, 'rgba(229, 72, 77, 0)');
		edge.addColorStop(1, `rgba(229, 72, 77, ${0.22 * strength})`);
		ctx.fillStyle = edge;
		ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
	}
}

function drawCover(ctx: CanvasRenderingContext2D, state: RunState, extras: SceneExtras) {
	// Tall stalks in the foreground while the runner is among tall sunflowers: the drone is behind them
	const time = extras.reducedMotion ? 0 : state.timeMs / 1000;
	const center = laneX(state.runner.x, 0);
	for (const [dx, scale, height, seed] of [
		[-150, 1.5, 190, 0.2],
		[-88, 1.3, 130, 0.6],
		[92, 1.3, 140, 0.4],
		[152, 1.5, 200, 0.8]
	]) {
		drawSunflower(
			ctx,
			center + dx,
			WORLD_HEIGHT + 24,
			scale,
			height / scale,
			Math.sin(time * 2 + dx) * 0.3,
			seed
		);
	}
}

/** A jagged comic burst behind a big popup */
function drawComicBurst(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
	fill: string,
	alpha: number
) {
	ctx.save();
	ctx.globalAlpha *= alpha;
	ctx.beginPath();
	const points = 12;
	for (let i = 0; i < points * 2; i++) {
		const angle = (i / (points * 2)) * Math.PI * 2;
		const r = i % 2 === 0 ? radius : radius * 0.68;
		const px = x + Math.cos(angle) * r * 1.25;
		const py = y + Math.sin(angle) * r * 0.62;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();
	ctx.fillStyle = fill;
	ctx.fill();
	ctx.lineWidth = 3.5;
	ctx.strokeStyle = INK;
	ctx.lineJoin = 'round';
	ctx.stroke();
	ctx.restore();
}

function drawEffects(ctx: CanvasRenderingContext2D, effects: readonly Effect[]) {
	for (const effect of effects) {
		const progress = Math.min(1, effect.ageMs / effect.durationMs);
		ctx.save();
		if (effect.kind === 'popup') {
			const y = effect.y - progress * 40;
			if (effect.big) {
				drawComicBurst(ctx, effect.x, y - 6, 30 + (1 - progress) * 8, PAPER, (1 - progress) * 0.65);
			}
			ctx.globalAlpha = 1 - progress * progress;
			ctx.font = `700 ${effect.big ? 26 : 19}px ${DISPLAY_FONT}`;
			ctx.textAlign = 'center';
			ctx.lineJoin = 'round';
			ctx.lineWidth = 5;
			ctx.strokeStyle = INK;
			ctx.strokeText(effect.text, effect.x, y);
			ctx.fillStyle = effect.big ? YELLOW : PAPER;
			ctx.fillText(effect.text, effect.x, y);
		} else if (effect.kind === 'poof') {
			ctx.globalAlpha = 1 - progress;
			for (let i = 0; i < 6; i++) {
				const angle = (i / 6) * Math.PI * 2 + 0.4;
				const reach = 10 + progress * 34;
				ctx.beginPath();
				ctx.arc(
					effect.x + Math.cos(angle) * reach,
					effect.y + Math.sin(angle) * reach * 0.7,
					9 + progress * 12,
					0,
					Math.PI * 2
				);
				ctx.fillStyle = i % 2 ? '#d8d2c0' : PAPER;
				ctx.fill();
				ctx.lineWidth = 2;
				ctx.strokeStyle = INK;
				ctx.stroke();
			}
			// A few chips and stars flying out of the puff
			for (let i = 0; i < 5; i++) {
				const angle = (i / 5) * Math.PI * 2 + 0.9;
				const reach = 8 + progress * 52;
				drawStar(
					ctx,
					effect.x + Math.cos(angle) * reach,
					effect.y + Math.sin(angle) * reach * 0.65,
					3 + (1 - progress) * 3,
					i % 2 ? YELLOW : TIE_RED,
					angle
				);
			}
		} else {
			ctx.globalAlpha = 1 - progress;
			ctx.beginPath();
			ctx.arc(effect.x, effect.y, 16 + progress * 54, 0, Math.PI * 2);
			ctx.lineWidth = 6 * (1 - progress) + 1;
			ctx.strokeStyle = TIE_RED;
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(effect.x, effect.y, 8 + progress * 34, 0, Math.PI * 2);
			ctx.lineWidth = 3 * (1 - progress) + 0.5;
			ctx.strokeStyle = PAPER;
			ctx.stroke();
			for (let i = 0; i < 6; i++) {
				const angle = (i / 6) * Math.PI * 2 + progress * 2;
				drawSparkle(
					ctx,
					effect.x + Math.cos(angle) * (12 + progress * 48),
					effect.y + Math.sin(angle) * (12 + progress * 48) * 0.7,
					3 * (1 - progress) + 1,
					i % 2 ? YELLOW : PAPER
				);
			}
		}
		ctx.restore();
	}
}

/** The tumbling chunks of obstacles smashed during a boost */
function drawDebris(ctx: CanvasRenderingContext2D, state: RunState) {
	for (const piece of state.debris) {
		const ahead = piece.z - state.distance;
		if (ahead < -8 || ahead > 40) continue;
		const s = scaleAt(ahead);
		const x = laneX(piece.lane, ahead);
		const y = groundY(ahead) - piece.height * s;
		ctx.save();
		ctx.globalAlpha = Math.max(0, 1 - piece.ageMs / 850);
		ctx.translate(x, y);
		ctx.rotate(piece.spin);
		switch (piece.kind) {
			case 'ditch':
				drawDitch(ctx, 0, 0, s * 0.55);
				break;
			case 'arm':
				drawTractorArm(ctx, 0, 0, s * 0.55);
				break;
			case 'mine':
				drawMine(ctx, 0, 0, s * 0.55, false);
				break;
		}
		ctx.restore();
		// A little dust where the chunk is now
		drawDustPuff(ctx, x, y + 4, 5 * s, 0.16 * (1 - piece.ageMs / 850));
	}
}

/** Wind streaks that sell a boost or a tailwind, drawn over the field but under the text */
function drawSpeedLines(ctx: CanvasRenderingContext2D, state: RunState, extras: SceneExtras) {
	const boost = state.power.boostMs > 0;
	const surge = state.surge.leftMs > 0;
	if (!boost && !surge) return;
	const strength = boost ? 1 : 0.55;
	const time = extras.reducedMotion ? 0 : state.timeMs / 1000;
	ctx.save();
	ctx.lineCap = 'round';
	for (let i = 0; i < 9; i++) {
		const x =
			((hash(i, 1) * WORLD_WIDTH + state.distance * (14 + hash(i, 2) * 18)) % (WORLD_WIDTH + 120)) -
			60;
		const y = 190 + hash(i, 3) * 330 + Math.sin(time * 3 + i) * 8;
		const length = (18 + hash(i, 4) * 42) * (boost ? 1.4 : 1);
		const alpha = (0.14 + hash(i, 5) * 0.18) * strength;
		ctx.strokeStyle = boost ? `rgba(255, 232, 120, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;
		ctx.lineWidth = 1.2 + hash(i, 6) * 2;
		ctx.beginPath();
		ctx.moveTo(x, y);
		ctx.lineTo(x - length, y + length * 0.22);
		ctx.stroke();
	}
	ctx.restore();
}

/** Draws the whole scene; the caller sets the transform so one unit is one world unit */
export function drawScene(
	ctx: CanvasRenderingContext2D,
	state: RunState,
	extras: SceneExtras = NO_EXTRAS
) {
	ctx.save();
	ctx.beginPath();
	ctx.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
	ctx.clip();
	drawLandscape(ctx, state, extras.reducedMotion);
	for (const item of collectItems(state)) drawItem(ctx, state, item, extras);
	drawDebris(ctx, state);
	drawAtmosphere(ctx, state, extras);
	drawSpeedLines(ctx, state, extras);
	if (extras.particles) drawParticles(ctx, extras.particles);

	const drone = dronePlacement(state);
	if (drone) {
		// A red glow at the bottom edge warns that the drone is nearly there
		const danger = Math.min(1, Math.max(0, 1 - state.drone.gap / 4));
		if (danger > 0) {
			const pulse = 0.75 + Math.sin(state.drone.phase * 8) * 0.25;
			const glow = ctx.createLinearGradient(0, WORLD_HEIGHT - 110, 0, WORLD_HEIGHT);
			glow.addColorStop(0, 'rgba(229, 72, 77, 0)');
			glow.addColorStop(1, `rgba(229, 72, 77, ${0.5 * danger * pulse})`);
			ctx.fillStyle = glow;
			ctx.fillRect(0, WORLD_HEIGHT - 110, WORLD_WIDTH, 110);
		}
		drawChase(ctx, state, drone);
		ctx.globalAlpha = 1 - state.weather.fog * 0.35;
		drawDrone(ctx, drone.x, drone.y, drone.scale, state.drone.phase);
		ctx.globalAlpha = 1;
	}
	if (state.covered) drawCover(ctx, state, extras);

	drawEffects(ctx, extras.effects);
	ctx.restore();
}

/** Draws the final scene onto the shared score card */
export function drawScenePreview(
	ctx: CanvasRenderingContext2D,
	state: RunState,
	x: number,
	y: number,
	size: number
) {
	const scale = size / WORLD_HEIGHT;
	ctx.save();
	ctx.beginPath();
	ctx.rect(x, y, size, size);
	ctx.clip();
	ctx.fillStyle = SAND;
	ctx.fillRect(x, y, size, size);
	ctx.translate(x + (size - WORLD_WIDTH * scale) / 2, y);
	ctx.scale(scale, scale);
	drawScene(ctx, state, NO_EXTRAS);
	ctx.restore();
}
