/*
 * Canvas drawing for Radar Slice, all in world units (see config.ts) and scaled by the caller:
 * the coastal lookout and radar sky from scene.ts, the flyers with their engine streaks and
 * pickup halos, the two halves of sliced ones with their cross-sections, the blade ribbon with
 * its sparks, and short effects (score popups, puffs, juice, shockwaves, wave banners).
 * Bloodless: pieces just tumble apart.
 */
import { cachedGradient } from '../gradients';
import { HALF_LIFE_MS, WORLD_HEIGHT, WORLD_WIDTH, isPickup, specOf } from './config';
import {
	FLAG_BLUE,
	INK,
	MUSTARD,
	PAPER,
	SAND,
	TIE_RED,
	YELLOW,
	drawCutFace,
	drawSilhouette,
	type Pose
} from './art';
import { drawSea, drawSky } from './scene';
import type { Half, SliceState } from './state';

const DISPLAY_FONT = "'Baloo 2', system-ui, sans-serif";

/** How long a blade ribbon point stays visible */
export const RIBBON_FADE_MS = 320;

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
	| { kind: 'puff'; x: number; y: number; size: number; ageMs: number; durationMs: number }
	| { kind: 'splash'; x: number; y: number; ageMs: number; durationMs: number }
	/** A juice droplet or scrap with its own gravity, thrown by a cut */
	| {
			kind: 'spark';
			x: number;
			y: number;
			vx: number;
			vy: number;
			size: number;
			color: string;
			ageMs: number;
			durationMs: number;
	  }
	/** A bright line across a cut flyer */
	| {
			kind: 'slash';
			x: number;
			y: number;
			angle: number;
			length: number;
			ageMs: number;
			durationMs: number;
	  }
	/** An expanding shockwave ring */
	| {
			kind: 'ring';
			x: number;
			y: number;
			radius: number;
			color: string;
			ageMs: number;
			durationMs: number;
	  }
	/** A wave title across the middle of the field */
	| { kind: 'banner'; text: string; sub: string; ageMs: number; durationMs: number };

/** One point of the blade ribbon the player's pointer drew */
export interface RibbonPoint {
	x: number;
	y: number;
	/** Simulation time it was drawn */
	t: number;
}

export interface SceneExtras {
	effects: readonly Effect[];
	/** Skip the radar sweep, parallax and flicker */
	reducedMotion: boolean;
	/** The blade ribbon, oldest point first */
	ribbon: readonly RibbonPoint[];
	/** Screen shake offset in world units */
	shake: { x: number; y: number };
	/** Strength of the slow-motion focus tint, 0 to 1 */
	focus: number;
	/** Clean-slice streak, heating the blade up (optional: the store may omit it) */
	combo?: number;
	/** Decaying 0..1 red flash after a lost heart (optional) */
	hurt?: number;
}

const NO_EXTRAS: SceneExtras = {
	effects: [],
	reducedMotion: true,
	ribbon: [],
	shake: { x: 0, y: 0 },
	focus: 0
};

function poseAt(timeMs: number, calm: boolean, phase = 0): Pose {
	return { seconds: timeMs / 1000 + phase, calm };
}

/** A stable pseudo-random 0..1 from a number, for deterministic sparks and puffs */
function hash(n: number): number {
	const value = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return value - Math.floor(value);
}

/** How visible a ribbon point still is, clamped so the canvas never gets an invalid alpha */
function ribbonFade(t: number, timeMs: number): number {
	return Math.max(0, Math.min(1, 1 - (timeMs - t) / RIBBON_FADE_MS));
}

/** A four-point sparkle */
function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, fill: string) {
	ctx.beginPath();
	ctx.moveTo(x, y - size);
	ctx.quadraticCurveTo(x + size * 0.16, y - size * 0.16, x + size, y);
	ctx.quadraticCurveTo(x + size * 0.16, y + size * 0.16, x, y + size);
	ctx.quadraticCurveTo(x - size * 0.16, y + size * 0.16, x - size, y);
	ctx.quadraticCurveTo(x - size * 0.16, y - size * 0.16, x, y - size);
	ctx.closePath();
	ctx.fillStyle = fill;
	ctx.fill();
}

/** One flyer with its halo, speed streak or dent flash, drawn in its own frame */
function drawFlyer(
	ctx: CanvasRenderingContext2D,
	flyer: SliceState['flyers'][number],
	timeMs: number,
	calm: boolean
) {
	const spec = specOf(flyer.kind);
	const { radius } = spec;
	const dent = timeMs - flyer.hitMs;
	ctx.save();
	ctx.translate(flyer.x, flyer.y);

	// Pickups breathe a soft colored halo so they stand out from the traffic
	if (isPickup(flyer.kind)) {
		const pulse = calm ? 0.5 : (Math.sin(timeMs / 240 + flyer.phase) + 1) / 2;
		const color = flyer.kind === 'focus' ? FLAG_BLUE : TIE_RED;
		ctx.globalAlpha = 0.16 + pulse * 0.14;
		ctx.beginPath();
		ctx.arc(0, 0, radius * (1.25 + pulse * 0.25), 0, Math.PI * 2);
		ctx.fillStyle = color;
		ctx.fill();
		ctx.globalAlpha = 0.55;
		ctx.beginPath();
		ctx.arc(0, 0, radius * (1.15 + pulse * 0.12), 0, Math.PI * 2);
		ctx.lineWidth = 1.5;
		ctx.strokeStyle = PAPER;
		ctx.stroke();
		ctx.globalAlpha = 1;
	}

	// A speed streak behind anything that flies nose first
	if (spec.pointsForward && !calm) {
		const speed = Math.hypot(flyer.vx, flyer.vy);
		const length = Math.min(34, speed * 0.09);
		if (length > 4) {
			ctx.save();
			ctx.rotate(flyer.angle);
			const streak = ctx.createLinearGradient(-radius, 0, -radius - length, 0);
			streak.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
			streak.addColorStop(1, 'rgba(255, 255, 255, 0)');
			ctx.strokeStyle = streak;
			ctx.lineWidth = radius * 0.32;
			ctx.lineCap = 'round';
			ctx.beginPath();
			ctx.moveTo(-radius * 0.8, 0);
			ctx.lineTo(-radius - length, 0);
			ctx.stroke();
			ctx.restore();
		}
	}

	// A dented armoured flyer flashes white for a moment
	if (flyer.hitSwipe >= 0 && dent < 160 && !calm) {
		const fade = Math.max(0, Math.min(1, 1 - dent / 160));
		ctx.globalAlpha = fade;
		ctx.beginPath();
		ctx.arc(0, 0, radius * 1.3, 0, Math.PI * 2);
		ctx.fillStyle = PAPER;
		ctx.fill();
		ctx.strokeStyle = YELLOW;
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(-radius * 0.7, -radius * 0.3);
		ctx.lineTo(-radius * 0.1, radius * 0.1);
		ctx.lineTo(-radius * 0.35, radius * 0.55);
		ctx.moveTo(radius * 0.2, -radius * 0.6);
		ctx.lineTo(radius * 0.05, -radius * 0.1);
		ctx.lineTo(radius * 0.5, radius * 0.15);
		ctx.stroke();
		ctx.globalAlpha = 1;
	}

	ctx.rotate(flyer.angle);
	if (flyer.vx < 0 && !spec.pointsForward && spec.tumble === 0) ctx.scale(-1, 1);
	drawSilhouette(ctx, flyer.kind, radius, {
		...poseAt(timeMs, calm, flyer.phase),
		hp: flyer.hp
	});

	// A little glint riding the nose of the healthy threats
	if (!calm && spec.pointsForward) {
		ctx.globalAlpha = 0.5 + Math.sin(timeMs / 180 + flyer.phase) * 0.2;
		sparkle(ctx, radius * 0.9, -radius * 0.15, 2.4, PAPER);
		ctx.globalAlpha = 1;
	}
	ctx.restore();
}

/** One side of a sliced flyer, faded out and showing its cut cross-section */
function drawHalf(ctx: CanvasRenderingContext2D, half: Half, pose: Pose) {
	const { radius } = specOf(half.kind);
	const fade = Math.min(1, (HALF_LIFE_MS - half.ageMs) / (HALF_LIFE_MS * 0.35));
	ctx.save();
	ctx.globalAlpha = Math.max(0, fade);
	ctx.translate(half.x, half.y);
	ctx.rotate(half.angle);
	// Keep only this side of the cut line
	ctx.rotate(half.cut);
	ctx.beginPath();
	ctx.rect(-200, half.side === 1 ? 0 : -200, 400, 200);
	ctx.clip();
	ctx.save();
	ctx.rotate(-half.cut);
	ctx.scale(half.facing, 1);
	drawSilhouette(ctx, half.kind, radius, { ...pose, hp: 1 });
	ctx.restore();
	// The cross-section sits on the cut line, in the frame where it is horizontal
	drawCutFace(ctx, half.kind, radius);
	ctx.restore();
}

/** The blade: a tapering ribbon with a glow, an inked edge, a hot core and shed sparks */
function drawRibbon(
	ctx: CanvasRenderingContext2D,
	ribbon: readonly RibbonPoint[],
	timeMs: number,
	focus: number,
	combo: number
) {
	if (ribbon.length === 0) return;
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	const heat = Math.min(1, combo / 12);
	const focusing = focus > 0;
	const core = focusing || heat > 0.55 ? YELLOW : PAPER;
	const glow = focusing ? '#f59e0b' : heat > 0.25 ? '#ff7a3d' : FLAG_BLUE;

	if (ribbon.length === 1) {
		const alpha = ribbonFade(ribbon[0].t, timeMs);
		ctx.globalAlpha = alpha;
		ctx.beginPath();
		ctx.arc(ribbon[0].x, ribbon[0].y, 7, 0, Math.PI * 2);
		ctx.fillStyle = core;
		ctx.fill();
		ctx.lineWidth = 2;
		ctx.strokeStyle = INK;
		ctx.stroke();
		sparkle(ctx, ribbon[0].x, ribbon[0].y, 10, core);
		ctx.globalAlpha = 1;
		return;
	}

	const layers = [
		{ width: 24, color: glow, alpha: 0.2 },
		{ width: 14, color: glow, alpha: 0.45 },
		{ width: 8.5, color: INK, alpha: 1 },
		{ width: 4.5, color: core, alpha: 1 }
	];
	for (const layer of layers) {
		for (let i = 1; i < ribbon.length; i++) {
			const a = ribbon[i - 1];
			const b = ribbon[i];
			const alpha = ribbonFade(b.t, timeMs);
			if (alpha <= 0) continue;
			const taper = (i / ribbon.length) * 0.85 + 0.15;
			ctx.globalAlpha = layer.alpha * alpha;
			ctx.beginPath();
			ctx.moveTo(a.x, a.y);
			ctx.lineTo(b.x, b.y);
			ctx.lineWidth = layer.width * taper;
			ctx.strokeStyle = layer.color;
			ctx.stroke();
		}
	}

	// Sparks peeling off the blade, flickering deterministically
	for (let i = 1; i < ribbon.length; i++) {
		const a = ribbon[i - 1];
		const b = ribbon[i];
		const alpha = ribbonFade(b.t, timeMs);
		if (alpha <= 0) continue;
		const dx = b.x - a.x;
		const dy = b.y - a.y;
		const length = Math.hypot(dx, dy) || 1;
		const h = hash(i * 13.7 + Math.floor(timeMs / 70));
		if (h < 0.42) continue;
		const side = hash(i * 3.1) > 0.5 ? 1 : -1;
		const off = (4 + h * 10) * side;
		const size = 1.1 + h * 2.1;
		ctx.globalAlpha = alpha * (0.45 + h * 0.55);
		ctx.beginPath();
		ctx.arc(b.x + (-dy / length) * off, b.y + (dx / length) * off, size, 0, Math.PI * 2);
		ctx.fillStyle = h > 0.8 ? YELLOW : core;
		ctx.fill();
	}

	// The tip sparkle at the pointer
	const tip = ribbon[ribbon.length - 1];
	const tipAlpha = ribbonFade(tip.t, timeMs);
	if (tipAlpha > 0) {
		ctx.globalAlpha = tipAlpha;
		ctx.save();
		ctx.translate(tip.x, tip.y);
		ctx.rotate((timeMs / 260) % (Math.PI * 2));
		sparkle(ctx, 0, 0, 6 + Math.sin(timeMs / 80) * 1.6, core);
		ctx.restore();
	}
	ctx.globalAlpha = 1;
}

/** Blue wash and a dashed frame while time is slowed */
function drawFocus(ctx: CanvasRenderingContext2D, focus: number, timeMs: number, calm: boolean) {
	if (focus <= 0) return;
	const vignette = ctx.createRadialGradient(
		WORLD_WIDTH / 2,
		WORLD_HEIGHT / 2,
		WORLD_HEIGHT * 0.25,
		WORLD_WIDTH / 2,
		WORLD_HEIGHT / 2,
		WORLD_HEIGHT * 0.65
	);
	vignette.addColorStop(0, 'rgba(60, 100, 200, 0)');
	vignette.addColorStop(1, `rgba(40, 70, 190, ${0.35 * focus})`);
	ctx.fillStyle = vignette;
	ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
	ctx.globalAlpha = 0.6 * focus;
	ctx.setLineDash([10, 12]);
	ctx.lineDashOffset = calm ? 0 : -timeMs / 60;
	ctx.lineWidth = 3;
	ctx.strokeStyle = PAPER;
	ctx.strokeRect(4, 4, WORLD_WIDTH - 8, WORLD_HEIGHT - 8);
	ctx.setLineDash([]);
	// Slow-motion ticks drifting inward from the frame
	ctx.lineWidth = 2;
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
	const drift = calm ? 0 : (timeMs / 14) % 30;
	for (let i = 0; i < 12; i++) {
		const x = 20 + i * 29;
		ctx.beginPath();
		ctx.moveTo(x, 4);
		ctx.lineTo(x + 6, 12);
		ctx.moveTo(x + 20, WORLD_HEIGHT - 4);
		ctx.lineTo(x + 26, WORLD_HEIGHT - 12);
		ctx.stroke();
	}
	ctx.globalAlpha = 0.25 * focus;
	ctx.beginPath();
	ctx.arc(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, 40 + drift, 0, Math.PI * 2);
	ctx.strokeStyle = PAPER;
	ctx.stroke();
	ctx.globalAlpha = 1;
}

/** The red vignette, cracks and brief white flash when a heart is lost */
function drawHurt(ctx: CanvasRenderingContext2D, hurt: number, calm: boolean) {
	if (hurt <= 0) return;
	const cx = WORLD_WIDTH / 2;
	const cy = WORLD_HEIGHT / 2;
	const vignette = ctx.createRadialGradient(
		cx,
		cy,
		WORLD_HEIGHT * 0.18,
		cx,
		cy,
		WORLD_HEIGHT * 0.7
	);
	vignette.addColorStop(0, 'rgba(229, 72, 77, 0)');
	vignette.addColorStop(0.62, `rgba(229, 72, 77, ${0.16 * hurt})`);
	vignette.addColorStop(1, `rgba(150, 14, 24, ${0.6 * hurt})`);
	ctx.fillStyle = vignette;
	ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

	if (!calm) {
		// Jagged cracks running in from the edges
		ctx.globalAlpha = hurt * 0.75;
		ctx.strokeStyle = '#6e0a12';
		ctx.lineWidth = 2;
		for (let i = 0; i < 6; i++) {
			const edge = i % 4;
			const along = hash(i * 9.3) * WORLD_WIDTH;
			let x = edge === 0 || edge === 2 ? along : edge === 1 ? WORLD_WIDTH : 0;
			let y = edge === 0 ? 0 : edge === 2 ? WORLD_HEIGHT : along;
			ctx.beginPath();
			ctx.moveTo(x, y);
			for (let step = 0; step < 4; step++) {
				x += (hash(i * 31 + step) - 0.5) * 40 + (edge === 1 ? -18 : edge === 3 ? 18 : 0);
				y += (hash(i * 17 + step) - 0.5) * 40 + (edge === 2 ? -18 : edge === 0 ? 18 : 0);
				ctx.lineTo(x, y);
			}
			ctx.stroke();
		}
		ctx.globalAlpha = 1;
	}

	// The first instant is a flat white-red flash
	if (hurt > 0.72) {
		ctx.fillStyle = `rgba(255, 230, 230, ${(hurt - 0.72) * 1.4})`;
		ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
	}
}

function drawEffect(ctx: CanvasRenderingContext2D, effect: Effect) {
	const p = Math.min(1, effect.ageMs / effect.durationMs);
	switch (effect.kind) {
		case 'popup': {
			const fade = 1 - p * p;
			ctx.globalAlpha = fade;
			ctx.font = `700 ${effect.big ? 27 : 17}px ${DISPLAY_FONT}`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.lineJoin = 'round';
			const y = effect.y - 14 - p * 30;
			// Pops in a little oversized, then settles
			const pop = 1 + Math.max(0, 1 - p * 6) * 0.55;
			ctx.save();
			ctx.translate(effect.x, y);
			ctx.rotate(effect.big ? -0.06 : 0);
			ctx.scale(pop, pop);
			if (effect.big) {
				// A starburst behind combo and bonus popups
				ctx.save();
				ctx.globalAlpha = fade * 0.55;
				ctx.beginPath();
				for (let i = 0; i < 16; i++) {
					const angle = (i / 16) * Math.PI * 2;
					const radius = i % 2 === 0 ? 30 : 13;
					const px = Math.cos(angle) * radius;
					const py = Math.sin(angle) * radius;
					if (i === 0) ctx.moveTo(px, py);
					else ctx.lineTo(px, py);
				}
				ctx.closePath();
				ctx.fillStyle = YELLOW;
				ctx.fill();
				ctx.restore();
			}
			ctx.lineWidth = 6;
			ctx.strokeStyle = INK;
			ctx.strokeText(effect.text, 0, 0);
			const fill = cachedGradient(ctx, `slice:popup-fill:${effect.big}`, (c) => {
				const g = c.createLinearGradient(0, -12, 0, 12);
				if (effect.big) {
					g.addColorStop(0, '#fff3b0');
					g.addColorStop(0.55, YELLOW);
					g.addColorStop(1, MUSTARD);
				} else {
					g.addColorStop(0, PAPER);
					g.addColorStop(1, SAND);
				}
				return g;
			});
			ctx.fillStyle = fill;
			ctx.fillText(effect.text, 0, 0);
			ctx.restore();
			ctx.globalAlpha = 1;
			break;
		}
		case 'puff': {
			// A little cluster of smoke rings instead of one flat disc
			for (let i = 0; i < 4; i++) {
				const angle = (i / 4) * Math.PI * 2 + 0.6;
				const spread = effect.size * (0.18 + p * 0.35) * (i === 0 ? 0.4 : 1);
				const size = effect.size * (0.55 + p * 0.8) * (i === 0 ? 1 : 0.6 + hash(i) * 0.3);
				ctx.globalAlpha = (1 - p) * (i === 0 ? 0.9 : 0.65);
				ctx.beginPath();
				ctx.arc(
					effect.x + Math.cos(angle) * spread,
					effect.y + Math.sin(angle) * spread,
					Math.max(1, size),
					0,
					Math.PI * 2
				);
				ctx.fillStyle = PAPER;
				ctx.fill();
				ctx.lineWidth = 2.4;
				ctx.strokeStyle = INK;
				ctx.stroke();
			}
			ctx.globalAlpha = 1;
			break;
		}
		case 'spark': {
			const speed = Math.hypot(effect.vx, effect.vy);
			const nx = speed > 1 ? effect.vx / speed : 0;
			const ny = speed > 1 ? effect.vy / speed : 0;
			const trail = Math.min(16, speed * 0.05);
			ctx.globalAlpha = 1 - p * p;
			ctx.strokeStyle = effect.color;
			ctx.lineWidth = effect.size * 0.7;
			ctx.lineCap = 'round';
			ctx.beginPath();
			ctx.moveTo(effect.x, effect.y);
			ctx.lineTo(effect.x - nx * trail, effect.y - ny * trail);
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(effect.x, effect.y, Math.max(0.6, effect.size * (1 - p * 0.5)), 0, Math.PI * 2);
			ctx.fillStyle = effect.color;
			ctx.fill();
			ctx.lineWidth = 1.2;
			ctx.strokeStyle = INK;
			ctx.stroke();
			// A tiny glint on the leading edge
			ctx.beginPath();
			ctx.arc(
				effect.x - effect.size * 0.25,
				effect.y - effect.size * 0.25,
				Math.max(0.3, effect.size * 0.25),
				0,
				Math.PI * 2
			);
			ctx.fillStyle = PAPER;
			ctx.fill();
			ctx.globalAlpha = 1;
			break;
		}
		case 'slash': {
			ctx.save();
			ctx.globalAlpha = 1 - p;
			ctx.translate(effect.x, effect.y);
			ctx.rotate(effect.angle);
			const half = effect.length * (0.5 + p * 0.5);
			ctx.lineCap = 'round';
			// Glow, colored edge, white hot core
			for (const [width, color, alpha] of [
				[16, 'rgba(255, 230, 120, 0.35)', 1],
				[8, YELLOW, 1],
				[3, PAPER, 1]
			] as const) {
				ctx.globalAlpha = (1 - p) * alpha;
				ctx.lineWidth = width * (1 - p) + 1;
				ctx.strokeStyle = color;
				ctx.beginPath();
				ctx.moveTo(-half, 0);
				ctx.lineTo(half, 0);
				ctx.stroke();
			}
			ctx.globalAlpha = 1 - p;
			sparkle(ctx, 0, 0, 7 * (1 - p) + 2, PAPER);
			ctx.restore();
			break;
		}
		case 'ring': {
			const radius = effect.radius * (0.2 + p * 0.8);
			ctx.globalAlpha = 0.9 * (1 - p);
			ctx.beginPath();
			ctx.arc(effect.x, effect.y, radius, 0, Math.PI * 2);
			ctx.lineWidth = 6 * (1 - p) + 1;
			ctx.strokeStyle = effect.color;
			ctx.stroke();
			ctx.globalAlpha = 0.35 * (1 - p);
			ctx.beginPath();
			ctx.arc(effect.x, effect.y, radius * 0.72, 0, Math.PI * 2);
			ctx.lineWidth = 2;
			ctx.strokeStyle = PAPER;
			ctx.stroke();
			ctx.globalAlpha = 1;
			break;
		}
		case 'banner': {
			const slide = p < 0.15 ? 1 - p / 0.15 : p > 0.85 ? (p - 0.85) / 0.15 : 0;
			ctx.globalAlpha = 1 - slide;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.lineJoin = 'round';
			const x = WORLD_WIDTH / 2 + slide * 90 * (p < 0.5 ? -1 : 1);
			const y = WORLD_HEIGHT * 0.37;
			ctx.font = `700 26px ${DISPLAY_FONT}`;
			const textWidth = ctx.measureText(effect.text).width;
			const width = Math.max(170, textWidth + 58);
			const height = 48;
			ctx.save();
			ctx.translate(x, y);
			// The ribbon band with notched ends
			ctx.beginPath();
			ctx.moveTo(-width / 2, -height / 2);
			ctx.lineTo(width / 2, -height / 2);
			ctx.lineTo(width / 2 - 13, 0);
			ctx.lineTo(width / 2, height / 2);
			ctx.lineTo(-width / 2, height / 2);
			ctx.lineTo(-width / 2 + 13, 0);
			ctx.closePath();
			ctx.fillStyle = YELLOW;
			ctx.fill();
			ctx.lineWidth = 5;
			ctx.strokeStyle = INK;
			ctx.stroke();
			ctx.setLineDash([6, 6]);
			ctx.lineWidth = 1.5;
			ctx.strokeStyle = 'rgba(17, 17, 17, 0.5)';
			ctx.beginPath();
			ctx.moveTo(-width / 2 + 24, -height / 2 + 6);
			ctx.lineTo(width / 2 - 24, -height / 2 + 6);
			ctx.moveTo(-width / 2 + 24, height / 2 - 6);
			ctx.lineTo(width / 2 - 24, height / 2 - 6);
			ctx.stroke();
			ctx.setLineDash([]);
			ctx.fillStyle = INK;
			ctx.fillText(effect.text, 0, -3);
			ctx.restore();
			if (effect.sub) {
				ctx.font = `700 15px ${DISPLAY_FONT}`;
				const subWidth = ctx.measureText(effect.sub).width + 24;
				ctx.beginPath();
				ctx.roundRect(x - subWidth / 2, y + 27, subWidth, 24, 12);
				ctx.fillStyle = PAPER;
				ctx.fill();
				ctx.lineWidth = 2.5;
				ctx.strokeStyle = INK;
				ctx.stroke();
				ctx.fillStyle = INK;
				ctx.fillText(effect.sub, x, y + 40);
			}
			ctx.globalAlpha = 1;
			break;
		}
		case 'splash': {
			// Foam ring on the water with droplets thrown up
			ctx.globalAlpha = 1 - p;
			ctx.lineWidth = 3;
			ctx.strokeStyle = PAPER;
			ctx.beginPath();
			ctx.ellipse(effect.x, effect.y, 12 + p * 30, 3 + p * 8, 0, 0, Math.PI * 2);
			ctx.stroke();
			ctx.globalAlpha = (1 - p) * 0.5;
			ctx.beginPath();
			ctx.ellipse(effect.x, effect.y, 6 + p * 18, 2 + p * 4, 0, 0, Math.PI * 2);
			ctx.stroke();
			ctx.globalAlpha = 1 - p;
			ctx.lineCap = 'round';
			for (let i = 0; i < 5; i++) {
				const side = (i - 2) / 2;
				const lift = 18 + hash(i) * 16;
				const height = Math.sin(p * Math.PI) * lift;
				const spread = side * (10 + p * 26);
				ctx.beginPath();
				ctx.moveTo(effect.x + side * 6, effect.y);
				ctx.quadraticCurveTo(
					effect.x + spread * 0.7,
					effect.y - height,
					effect.x + spread,
					effect.y - Math.max(0, height - 8)
				);
				ctx.lineWidth = 2.4 - Math.abs(side);
				ctx.stroke();
				ctx.beginPath();
				ctx.arc(
					effect.x + spread,
					effect.y - Math.max(0, height - 8),
					Math.max(0.6, 1.8 - Math.abs(side) * 0.5),
					0,
					Math.PI * 2
				);
				ctx.fillStyle = PAPER;
				ctx.fill();
			}
			ctx.globalAlpha = 1;
			break;
		}
	}
}

/** A soft edge vignette that keeps the eye on the middle of the field */
function drawVignette(ctx: CanvasRenderingContext2D) {
	const cx = WORLD_WIDTH / 2;
	const cy = WORLD_HEIGHT * 0.45;
	const vignette = cachedGradient(ctx, `slice:vignette:${WORLD_WIDTH}x${WORLD_HEIGHT}`, (c) => {
		const g = c.createRadialGradient(cx, cy, WORLD_HEIGHT * 0.28, cx, cy, WORLD_HEIGHT * 0.8);
		g.addColorStop(0, 'rgba(17, 17, 17, 0)');
		g.addColorStop(1, 'rgba(17, 17, 17, 0.14)');
		return g;
	});
	ctx.fillStyle = vignette;
	ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
}

export function drawScene(ctx: CanvasRenderingContext2D, state: SliceState, extras: SceneExtras) {
	const calm = extras.reducedMotion;
	ctx.save();
	ctx.beginPath();
	ctx.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
	ctx.clip();
	ctx.translate(extras.shake.x, extras.shake.y);
	drawSky(ctx, state.timeMs, calm);

	for (const flyer of state.flyers) drawFlyer(ctx, flyer, state.timeMs, calm);
	for (const half of state.halves) drawHalf(ctx, half, poseAt(state.timeMs, true));

	drawSea(ctx, state.timeMs, calm);
	drawVignette(ctx);
	for (const effect of extras.effects) drawEffect(ctx, effect);
	drawFocus(ctx, extras.focus, state.timeMs, calm);
	drawRibbon(ctx, extras.ribbon, state.timeMs, extras.focus, extras.combo ?? 0);
	drawHurt(ctx, extras.hurt ?? 0, calm);
	ctx.restore();
}

/** Draws the final field onto the shared score card */
export function drawScenePreview(
	ctx: CanvasRenderingContext2D,
	state: SliceState,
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
