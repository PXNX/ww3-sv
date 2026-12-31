/*
 * Canvas drawing for Iceberg Curling, all in world units (640 by 420) scaled by the caller: the
 * polar sea with drifting bergs and brash ice, the slab of Greenland ice with its frost, cracks and
 * scratches, the house with the glossy inlay and the realtor's "For Sale" sign, the breeze, seals
 * watching the stones and the lost penguin, granite stones with handles and sliding gloss, the
 * sweepers and their brushed arcs, hit rings, particles and floating text.
 *
 * Everything is decorative: this file only reads the game state and the effects, never changes
 * them. Textures come from small seeded generators so the rink looks the same on every frame, and
 * the whole ice slab is painted once into an offscreen layer and reused.
 */
import {
	DRIFT_Y0,
	DRIFT_Y1,
	HACK,
	HOG_Y,
	HOUSE,
	HOUSE_RADIUS,
	PENGUIN_R,
	RINGS,
	SEAL_R,
	SHEET_BOTTOM,
	SHEET_CX,
	SHEET_L,
	SHEET_R,
	STONE_R,
	WORLD_H,
	WORLD_W
} from './config';
import { cachedGradient } from '../gradients';
import { sealWobble, type Fx } from './fx';
import { speedOf } from './physics';
import type { CurlState, Stone } from './state';

export interface SceneLabels {
	forSale: string;
	sold: string;
}

export interface SceneOptions {
	labels: SceneLabels;
	/** Hint dots of the unswept path, or null while there is no hint */
	hint: { x: number; y: number }[] | null;
	/** A hint is shown during aiming; the aim arrow shows the throw while the player drags */
	dragging: boolean;
	/** Where the pointer is while dragging, for the slingshot band */
	pull?: { x: number; y: number } | null;
}

const TAU = Math.PI * 2;
const SIGN_Y = HOUSE.y;
const SHEET_W = SHEET_R - SHEET_L;

function roundedRect(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	r: number
) {
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.arcTo(x + w, y, x + w, y + h, r);
	ctx.arcTo(x + w, y + h, x, y + h, r);
	ctx.arcTo(x, y + h, x, y, r);
	ctx.arcTo(x, y, x + w, y, r);
	ctx.closePath();
}

/** A stable value in [0, 1) for a number: the same texture on every frame and every run */
const hash01 = (n: number) => {
	const value = Math.sin(n) * 43758.5453123;
	return value - Math.floor(value);
};

/** Tiny seeded random generator, used only to bake the static textures once */
function makeRng(seed: number) {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// ---------------------------------------------------------------------------------------------
// Baked ice textures: frost, cracks, scratches, trapped bubbles and pebbles
// ---------------------------------------------------------------------------------------------

interface Speck {
	x: number;
	y: number;
	r: number;
	a: number;
	light: boolean;
}

const FROST: Speck[] = (() => {
	const rng = makeRng(0x5eed01);
	const out: Speck[] = [];
	const push = (x: number, y: number, r: number, a: number, light = true) =>
		out.push({ x, y, r, a, light });
	for (let i = 0; i < 460; i++) {
		const x = SHEET_L + 3 + rng() * (SHEET_W - 6);
		const y = 6 + rng() * (SHEET_BOTTOM - 10);
		const edge = Math.min(x - SHEET_L, SHEET_R - x, y - 4, SHEET_BOTTOM - y);
		const keep = 0.16 + Math.max(0, 1 - edge / 72) * 0.84;
		if (rng() > keep) continue;
		push(x, y, 0.35 + rng() * 1.5, 0.05 + rng() * 0.2, rng() > 0.18);
	}
	// Little frost blossoms: a few crystals gathered around a point
	for (let c = 0; c < 30; c++) {
		const cx = SHEET_L + 10 + rng() * (SHEET_W - 20);
		const cy = 10 + rng() * (SHEET_BOTTOM - 20);
		const count = 3 + Math.floor(rng() * 5);
		for (let k = 0; k < count; k++) {
			const angle = rng() * TAU;
			const distance = rng() * 7;
			push(
				cx + Math.cos(angle) * distance,
				cy + Math.sin(angle) * distance,
				0.3 + rng() * 0.9,
				0.08 + rng() * 0.16
			);
		}
	}
	return out;
})();

interface Crack {
	points: { x: number; y: number }[];
	depth: number;
}

const CRACKS: Crack[] = (() => {
	const rng = makeRng(0xc4ac4);
	const out: Crack[] = [];
	for (let i = 0; i < 12; i++) {
		let x = SHEET_L + 16 + rng() * (SHEET_W - 32);
		let y = 14 + rng() * (SHEET_BOTTOM - 28);
		let angle = rng() * TAU;
		const points = [{ x, y }];
		const segments = 2 + Math.floor(rng() * 5);
		for (let s = 0; s < segments; s++) {
			angle += (rng() - 0.5) * 1.1;
			const length = 6 + rng() * 24;
			x += Math.cos(angle) * length;
			y += Math.sin(angle) * length;
			points.push({ x, y });
			if (rng() < 0.3) {
				// A branch splitting off the main crack
				const branch = [{ x, y }];
				let bx = x;
				let by = y;
				let branchAngle = angle + (rng() < 0.5 ? 1 : -1) * (0.5 + rng() * 0.7);
				const branchSegments = 2 + Math.floor(rng() * 3);
				for (let b = 0; b < branchSegments; b++) {
					branchAngle += (rng() - 0.5) * 0.9;
					const branchLength = 4 + rng() * 12;
					bx += Math.cos(branchAngle) * branchLength;
					by += Math.sin(branchAngle) * branchLength;
					branch.push({ x: bx, y: by });
				}
				out.push({ points: branch, depth: 0.55 });
			}
		}
		out.push({ points, depth: 1 });
	}
	return out;
})();

const SCRATCHES = (() => {
	const rng = makeRng(0x5c2a7c);
	return Array.from({ length: 22 }, () => {
		const x = SHEET_L + 10 + rng() * (SHEET_W - 20);
		const y = 10 + rng() * (SHEET_BOTTOM - 20);
		const angle = (rng() - 0.5) * 0.7 + (rng() < 0.5 ? 0 : Math.PI / 2);
		const length = 12 + rng() * 60;
		return {
			x0: x,
			y0: y,
			x1: x + Math.cos(angle) * length,
			y1: y + Math.sin(angle) * length,
			a: 0.04 + rng() * 0.09
		};
	});
})();

const BUBBLES = (() => {
	const rng = makeRng(0xb0bb1e);
	return Array.from({ length: 48 }, () => ({
		x: SHEET_L + 8 + rng() * (SHEET_W - 16),
		y: 8 + rng() * (SHEET_BOTTOM - 16),
		r: 0.6 + rng() * 1.8,
		a: 0.1 + rng() * 0.2
	}));
})();

const PEBBLES = (() => {
	const rng = makeRng(0x9eb1e5);
	return Array.from({ length: 26 }, () => ({
		x: SHEET_L + 8 + rng() * (SHEET_W - 16),
		y: 8 + rng() * (SHEET_BOTTOM - 16),
		r: 0.4 + rng() * 0.9,
		a: 0.06 + rng() * 0.12
	}));
})();

/** Paints the whole slab: thickness, surface, frost, cracks, scratches, bubbles and rim */
function paintSlab(ctx: CanvasRenderingContext2D) {
	const top = 4;
	const height = SHEET_BOTTOM - top;
	const width = SHEET_W;

	// A soft shadow and a cold glow in the water around the slab
	ctx.save();
	ctx.shadowColor = 'rgba(6, 24, 42, 0.45)';
	ctx.shadowBlur = 20;
	ctx.shadowOffsetY = 8;
	roundedRect(ctx, SHEET_L - 6, top + 2, width + 12, height, 22);
	ctx.fillStyle = '#7fc2df';
	ctx.fill();
	ctx.restore();

	// The ice below the waterline, in two lighter layers
	roundedRect(ctx, SHEET_L - 9, top + 11, width + 18, height, 20);
	ctx.fillStyle = '#4f8db3';
	ctx.fill();
	roundedRect(ctx, SHEET_L - 6, top + 6, width + 12, height, 20);
	ctx.fillStyle = '#79b6d5';
	ctx.fill();

	// The playing surface, a little warmer in the middle where the stones run
	roundedRect(ctx, SHEET_L, top, width, height, 16);
	const surface = ctx.createLinearGradient(SHEET_L, 0, SHEET_R, 0);
	surface.addColorStop(0, '#cfe9f8');
	surface.addColorStop(0.18, '#e7f6ff');
	surface.addColorStop(0.5, '#f5fcff');
	surface.addColorStop(0.82, '#e1f2fd');
	surface.addColorStop(1, '#c5e2f3');
	ctx.fillStyle = surface;
	ctx.fill();

	ctx.save();
	roundedRect(ctx, SHEET_L, top, width, height, 16);
	ctx.clip();

	// Frozen layers: broad, faint horizontal bands
	for (let i = 0; i < 7; i++) {
		const y = top + 12 + i * 58;
		ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.14)' : 'rgba(150, 200, 226, 0.1)';
		ctx.fillRect(SHEET_L, y, width, 24);
	}

	// Pebbles and bubbles caught in the ice
	for (const pebble of PEBBLES) {
		ctx.fillStyle = `rgba(96, 138, 164, ${pebble.a})`;
		ctx.beginPath();
		ctx.arc(pebble.x, pebble.y, pebble.r, 0, TAU);
		ctx.fill();
	}
	for (const bubble of BUBBLES) {
		ctx.strokeStyle = `rgba(255, 255, 255, ${bubble.a})`;
		ctx.lineWidth = 0.7;
		ctx.beginPath();
		ctx.arc(bubble.x, bubble.y, bubble.r, 0, TAU);
		ctx.stroke();
		ctx.fillStyle = `rgba(190, 225, 245, ${bubble.a * 0.5})`;
		ctx.beginPath();
		ctx.arc(bubble.x + 0.2, bubble.y + 0.2, bubble.r * 0.5, 0, TAU);
		ctx.fill();
	}

	// Long scratches from seasons of stones
	for (const scratch of SCRATCHES) {
		ctx.strokeStyle = `rgba(255, 255, 255, ${scratch.a})`;
		ctx.lineWidth = 0.8;
		ctx.beginPath();
		ctx.moveTo(scratch.x0, scratch.y0);
		ctx.lineTo(scratch.x1, scratch.y1);
		ctx.stroke();
	}

	// Cracks with a pale core and a soft blue halo
	for (const crack of CRACKS) {
		const [first, ...rest] = crack.points;
		ctx.beginPath();
		ctx.moveTo(first.x, first.y);
		for (const point of rest) ctx.lineTo(point.x, point.y);
		ctx.strokeStyle = `rgba(120, 170, 205, ${0.32 * crack.depth})`;
		ctx.lineWidth = 1.7;
		ctx.stroke();
		ctx.strokeStyle = `rgba(255, 255, 255, ${0.38 * crack.depth})`;
		ctx.lineWidth = 0.6;
		ctx.stroke();
	}

	// Frost: dense toward the edges, sparse and powdery in the middle
	for (const speck of FROST) {
		ctx.fillStyle = speck.light
			? `rgba(255, 255, 255, ${speck.a})`
			: `rgba(160, 205, 230, ${speck.a})`;
		ctx.beginPath();
		ctx.arc(speck.x, speck.y, speck.r, 0, TAU);
		ctx.fill();
	}

	ctx.restore();

	// The rim: a cool outline, a bright top-left edge and a shadow along the bottom-right
	roundedRect(ctx, SHEET_L, top, width, height, 16);
	ctx.lineWidth = 2.5;
	ctx.strokeStyle = 'rgba(70, 120, 160, 0.55)';
	ctx.stroke();

	roundedRect(ctx, SHEET_L + 1.5, top + 1.5, width - 3, height - 3, 14);
	const rim = ctx.createLinearGradient(SHEET_L, top, SHEET_R, SHEET_BOTTOM);
	rim.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
	rim.addColorStop(0.45, 'rgba(255, 255, 255, 0.12)');
	rim.addColorStop(1, 'rgba(80, 135, 175, 0.4)');
	ctx.strokeStyle = rim;
	ctx.lineWidth = 2;
	ctx.stroke();
}

// The slab never changes, so it is painted once into an offscreen layer and blitted every frame
let slabLayer: HTMLCanvasElement | null = null;
let slabFailed = false;

/** The slab layer is baked at twice the world size, so the frost stays crisp on high-DPI screens */
const SLAB_SCALE = 2;

function slab(): HTMLCanvasElement | null {
	if (slabLayer) return slabLayer;
	if (slabFailed || typeof document === 'undefined') return null;
	const canvas = document.createElement('canvas');
	canvas.width = WORLD_W * SLAB_SCALE;
	canvas.height = WORLD_H * SLAB_SCALE;
	const ctx = canvas.getContext('2d');
	if (!ctx) {
		slabFailed = true;
		return null;
	}
	ctx.scale(SLAB_SCALE, SLAB_SCALE);
	paintSlab(ctx);
	slabLayer = canvas;
	return slabLayer;
}

// ---------------------------------------------------------------------------------------------
// The polar sea: water bands, wave lines, drifting icebergs and brash ice
// ---------------------------------------------------------------------------------------------

interface Berg {
	x: number;
	y: number;
	scale: number;
	speed: number;
	phase: number;
	shape: number[];
}

const BERGS: Berg[] = (() => {
	const rng = makeRng(0x1cebe46);
	const make = (x: number, y: number, scale: number, speed: number): Berg => ({
		x,
		y,
		scale,
		speed,
		phase: rng() * TAU,
		shape: Array.from({ length: 10 }, () => 0.55 + rng() * 0.65)
	});
	return [
		make(62, 30, 1.7, 3.2),
		make(578, 128, 1.3, 2.3),
		make(92, 306, 1.15, 3.8),
		make(556, 342, 1.5, 2.7),
		make(118, 176, 0.8, 4.6),
		make(522, 34, 0.8, 4.1)
	];
})();

interface Floe {
	x: number;
	y: number;
	size: number;
	speed: number;
	phase: number;
	rot: number;
}

const FLOES: Floe[] = (() => {
	const rng = makeRng(0xf10e5);
	return Array.from({ length: 18 }, () => ({
		x: rng() < 0.5 ? 8 + rng() * (SHEET_L - 28) : SHEET_R + 14 + rng() * (WORLD_W - SHEET_R - 24),
		y: rng() * WORLD_H,
		size: 2 + rng() * 5,
		speed: 2 + rng() * 4,
		phase: rng() * TAU,
		rot: rng() * TAU
	}));
})();

function drawSea(ctx: CanvasRenderingContext2D, fx: Fx) {
	const gradient = cachedGradient(ctx, `curling:sea:${WORLD_W}x${WORLD_H}`, (c) => {
		const g = c.createLinearGradient(0, 0, 0, WORLD_H);
		g.addColorStop(0, '#1b5279');
		g.addColorStop(0.45, '#1d5f8a');
		g.addColorStop(1, '#0f3049');
		return g;
	});
	ctx.fillStyle = gradient;
	ctx.fillRect(-40, -40, WORLD_W + 80, WORLD_H + 80);

	// Slow colour pools, like open water under a pale polar sky
	ctx.save();
	ctx.globalAlpha = 0.16;
	ctx.fillStyle = '#7fc4e6';
	ctx.beginPath();
	ctx.ellipse(WORLD_W * 0.18, WORLD_H * 0.68, 170, 58, -0.25, 0, TAU);
	ctx.ellipse(WORLD_W * 0.88, WORLD_H * 0.24, 140, 46, 0.3, 0, TAU);
	ctx.fill();
	ctx.restore();

	const drift = fx.reduced ? 0 : fx.time;
	for (let row = 0; row < 15; row++) {
		const y = 10 + row * 29;
		const speed = 1.1 + (row % 4) * 0.32;
		const alpha = 0.1 + (row % 3) * 0.045;
		ctx.strokeStyle = `rgba(190, 230, 255, ${alpha})`;
		ctx.lineWidth = row % 3 === 0 ? 2 : 1.2;
		for (const side of [0, 1]) {
			const x0 = side === 0 ? -20 : SHEET_R + 8;
			const x1 = side === 0 ? SHEET_L - 8 : WORLD_W + 20;
			ctx.beginPath();
			for (let x = x0; x <= x1; x += 8) {
				const wave = Math.sin(x * 0.05 + row * 1.7 + drift * speed) * (2 + (row % 3));
				if (x === x0) ctx.moveTo(x, y + wave);
				else ctx.lineTo(x, y + wave);
			}
			ctx.stroke();
		}
	}

	// Small whitecaps scattered between the wave lines
	ctx.strokeStyle = 'rgba(235, 250, 255, 0.26)';
	ctx.lineWidth = 1.3;
	for (let i = 0; i < 24; i++) {
		const side = i % 2;
		const x =
			side === 0
				? 10 + hash01(i * 3.1) * (SHEET_L - 34)
				: SHEET_R + 16 + hash01(i * 3.1) * (WORLD_W - SHEET_R - 32);
		const y = 12 + hash01(i * 7.7) * (WORLD_H - 30);
		const bob = fx.reduced ? 0 : Math.sin(fx.time * 1.5 + i) * 1.5;
		ctx.beginPath();
		ctx.moveTo(x - 4, y + bob);
		ctx.quadraticCurveTo(x, y - 2 + bob, x + 4, y + bob);
		ctx.stroke();
	}
}

function drawBerg(ctx: CanvasRenderingContext2D, berg: Berg, fx: Fx) {
	const span = WORLD_H + 140;
	const time = fx.reduced ? 0 : fx.time;
	const y = fx.reduced ? berg.y : ((((berg.y + time * berg.speed) % span) + span) % span) - 70;
	const bob = fx.reduced ? 0 : Math.sin(time * 0.9 + berg.phase) * 1.6;
	ctx.save();
	ctx.translate(berg.x, y + bob);
	ctx.rotate(fx.reduced ? 0 : Math.sin(time * 0.22 + berg.phase) * 0.06);
	ctx.scale(berg.scale, berg.scale);

	ctx.fillStyle = 'rgba(6, 26, 44, 0.35)';
	ctx.beginPath();
	ctx.ellipse(2, 6, 19, 8, 0, 0, TAU);
	ctx.fill();

	// The blue-green mass under the waterline
	ctx.beginPath();
	for (let i = 0; i < berg.shape.length; i++) {
		const angle = (i / berg.shape.length) * TAU;
		const radius = 15 * berg.shape[i];
		const px = Math.cos(angle) * radius;
		const py = Math.sin(angle) * radius * 0.62;
		if (i === 0) ctx.moveTo(px, py + 4);
		else ctx.lineTo(px, py + 4);
	}
	ctx.closePath();
	ctx.fillStyle = 'rgba(96, 178, 214, 0.5)';
	ctx.fill();

	// The white ice above it
	ctx.beginPath();
	for (let i = 0; i < berg.shape.length; i++) {
		const angle = (i / berg.shape.length) * TAU;
		const radius = 13 * berg.shape[i];
		const px = Math.cos(angle) * radius;
		const py = Math.sin(angle) * radius * 0.58 - 1;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();
	const top = cachedGradient(ctx, 'curling:berg-top', (c) => {
		const g = c.createLinearGradient(0, -12, 0, 8);
		g.addColorStop(0, '#f4fdff');
		g.addColorStop(0.7, '#d8f0fb');
		g.addColorStop(1, '#a9d8ec');
		return g;
	});
	ctx.fillStyle = top;
	ctx.fill();
	ctx.lineWidth = 1;
	ctx.strokeStyle = 'rgba(70, 130, 170, 0.55)';
	ctx.stroke();

	// Facets of the iceberg
	ctx.strokeStyle = 'rgba(120, 180, 210, 0.5)';
	ctx.lineWidth = 0.9;
	ctx.beginPath();
	ctx.moveTo(-4, -6);
	ctx.lineTo(2, 1);
	ctx.lineTo(-1, 7);
	ctx.moveTo(2, 1);
	ctx.lineTo(9, -3);
	ctx.stroke();
	ctx.restore();
}

function drawFloe(ctx: CanvasRenderingContext2D, floe: Floe, fx: Fx) {
	const span = WORLD_H + 80;
	const time = fx.reduced ? 0 : fx.time;
	const y = fx.reduced ? floe.y : ((((floe.y + time * floe.speed) % span) + span) % span) - 40;
	const bob = fx.reduced ? 0 : Math.sin(time * 1.3 + floe.phase) * 1.2;
	ctx.save();
	ctx.translate(floe.x, y + bob);
	ctx.rotate(floe.rot + (fx.reduced ? 0 : Math.sin(time * 0.4 + floe.phase) * 0.2));
	const size = floe.size;
	ctx.fillStyle = 'rgba(8, 30, 52, 0.25)';
	ctx.beginPath();
	ctx.ellipse(1, 2, size * 1.3, size * 0.8, 0, 0, TAU);
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(-size, 0);
	ctx.lineTo(-size * 0.4, -size * 0.6);
	ctx.lineTo(size * 0.7, -size * 0.35);
	ctx.lineTo(size, size * 0.2);
	ctx.lineTo(0, size * 0.55);
	ctx.closePath();
	ctx.fillStyle = 'rgba(235, 249, 255, 0.85)';
	ctx.fill();
	ctx.strokeStyle = 'rgba(120, 180, 210, 0.6)';
	ctx.lineWidth = 0.7;
	ctx.stroke();
	ctx.restore();
}

function drawIcebergs(ctx: CanvasRenderingContext2D, fx: Fx) {
	for (const floe of FLOES) drawFloe(ctx, floe, fx);
	for (const berg of BERGS) drawBerg(ctx, berg, fx);
}

// ---------------------------------------------------------------------------------------------
// The ice: slab, moving drift lane, curling lines
// ---------------------------------------------------------------------------------------------

function drawSlab(ctx: CanvasRenderingContext2D) {
	const layer = slab();
	if (layer) ctx.drawImage(layer, 0, 0, WORLD_W, WORLD_H);
	else paintSlab(ctx);
}

function drawDrift(ctx: CanvasRenderingContext2D, state: CurlState, fx: Fx) {
	const drift = state.hazards.drift;
	if (!drift) return;
	const direction = Math.sign(drift.ax) || 1;
	ctx.save();
	ctx.beginPath();
	ctx.rect(SHEET_L + 2, DRIFT_Y0, SHEET_R - SHEET_L - 4, DRIFT_Y1 - DRIFT_Y0);
	ctx.clip();
	const band = cachedGradient(ctx, 'curling:drift-band', (c) => {
		const g = c.createLinearGradient(0, DRIFT_Y0, 0, DRIFT_Y1);
		g.addColorStop(0, 'rgba(48, 120, 175, 0.05)');
		g.addColorStop(0.5, 'rgba(48, 120, 175, 0.2)');
		g.addColorStop(1, 'rgba(48, 120, 175, 0.05)');
		return g;
	});
	ctx.fillStyle = band;
	ctx.fillRect(SHEET_L, DRIFT_Y0, SHEET_R - SHEET_L, DRIFT_Y1 - DRIFT_Y0);
	ctx.strokeStyle = 'rgba(40, 110, 170, 0.3)';
	ctx.lineWidth = 1;
	for (const y of [DRIFT_Y0 + 1, DRIFT_Y1 - 1]) {
		ctx.beginPath();
		ctx.moveTo(SHEET_L, y);
		ctx.lineTo(SHEET_R, y);
		ctx.stroke();
	}

	const offset = fx.reduced ? 0 : (((fx.time * 38 * direction) % 44) + 44) % 44;
	ctx.strokeStyle = 'rgba(40, 110, 170, 0.5)';
	ctx.lineWidth = 2.5;
	ctx.lineCap = 'round';
	for (let x = SHEET_L - 44; x < SHEET_R + 44; x += 44) {
		for (const y of [DRIFT_Y0 + 16, DRIFT_Y0 + 46]) {
			const px = x + offset;
			ctx.beginPath();
			ctx.moveTo(px - 6 * direction, y - 6);
			ctx.lineTo(px + 6 * direction, y);
			ctx.lineTo(px - 6 * direction, y + 6);
			ctx.stroke();
		}
	}

	// Little ice shards riding the moving lane
	for (let x = SHEET_L - 44; x < SHEET_R + 44; x += 44) {
		for (const y of [DRIFT_Y0 + 30, DRIFT_Y1 - 16]) {
			const px = x + offset * 1.25;
			ctx.fillStyle = 'rgba(230, 248, 255, 0.5)';
			ctx.beginPath();
			ctx.moveTo(px, y - 4);
			ctx.lineTo(px + 5, y);
			ctx.lineTo(px, y + 4);
			ctx.lineTo(px - 3, y);
			ctx.closePath();
			ctx.fill();
		}
	}
	ctx.restore();
}

function drawLines(ctx: CanvasRenderingContext2D) {
	ctx.save();
	ctx.strokeStyle = 'rgba(58, 112, 152, 0.45)';
	ctx.lineWidth = 2;
	ctx.setLineDash([]);

	// Hog line
	ctx.beginPath();
	ctx.moveTo(SHEET_L + 8, HOG_Y);
	ctx.lineTo(SHEET_R - 8, HOG_Y);
	ctx.stroke();

	// Tee line through the house and the back line behind it
	ctx.globalAlpha = 0.7;
	ctx.lineWidth = 1.4;
	for (const y of [HOUSE.y, 30]) {
		ctx.beginPath();
		ctx.moveTo(SHEET_L + 10, y);
		ctx.lineTo(SHEET_R - 10, y);
		ctx.stroke();
	}
	ctx.globalAlpha = 1;

	// Centre line from the back line to the hack
	ctx.setLineDash([6, 8]);
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.moveTo(SHEET_CX, 34);
	ctx.lineTo(SHEET_CX, HACK.y + 14);
	ctx.stroke();
	ctx.setLineDash([]);

	// Tick marks at the hog line ends
	ctx.lineWidth = 1.6;
	for (const x of [SHEET_L + 8, SHEET_R - 8]) {
		ctx.beginPath();
		ctx.moveTo(x, HOG_Y - 5);
		ctx.lineTo(x, HOG_Y + 5);
		ctx.stroke();
	}

	// The hack: a rubber foothold with two grips
	ctx.fillStyle = 'rgba(40, 90, 140, 0.4)';
	ctx.beginPath();
	ctx.ellipse(HACK.x, HACK.y + 14, 18, 5, 0, 0, TAU);
	ctx.fill();
	ctx.fillStyle = 'rgba(30, 70, 110, 0.55)';
	roundedRect(ctx, HACK.x - 10, HACK.y + 10, 20, 8, 3);
	ctx.fill();
	ctx.fillStyle = 'rgba(20, 55, 90, 0.55)';
	roundedRect(ctx, HACK.x - 7.5, HACK.y + 11.5, 5, 5, 1.5);
	ctx.fill();
	roundedRect(ctx, HACK.x + 2.5, HACK.y + 11.5, 5, 5, 1.5);
	ctx.fill();
	ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// The house with its glossy inlay and the realtor's sign
// ---------------------------------------------------------------------------------------------

function drawSign(ctx: CanvasRenderingContext2D, sold: boolean, labels: SceneLabels) {
	ctx.save();
	ctx.translate(HOUSE.x, SIGN_Y);

	// Shadow on the ice
	ctx.fillStyle = 'rgba(10, 40, 70, 0.22)';
	ctx.beginPath();
	ctx.ellipse(2, 15, sold ? 34 : 30, 6, sold ? -0.12 : 0, 0, TAU);
	ctx.fill();

	// The two posts, with a lit side
	for (const x of [-20, 16]) {
		ctx.fillStyle = '#6d4527';
		ctx.fillRect(x, 6, 4, 17);
		ctx.fillStyle = '#8a5a33';
		ctx.fillRect(x, 6, 1.5, 17);
	}
	ctx.fillStyle = '#7a5230';
	ctx.fillRect(-22, 8, 44, 3);

	ctx.save();
	ctx.rotate(sold ? -0.12 : 0);

	// Board shadow, board, ink border and the inner red rule
	ctx.fillStyle = 'rgba(10, 40, 70, 0.25)';
	roundedRect(ctx, -28, -8, 60, 26, 3);
	ctx.fill();
	roundedRect(ctx, -30, -11, 60, 26, 3);
	ctx.fillStyle = sold ? '#ffd23f' : '#fffbe8';
	ctx.fill();
	ctx.lineWidth = 2;
	ctx.strokeStyle = '#2b1d12';
	ctx.stroke();
	roundedRect(ctx, -27, -8, 54, 21, 2);
	ctx.lineWidth = 1;
	ctx.strokeStyle = sold ? 'rgba(155, 28, 28, 0.85)' : 'rgba(192, 38, 45, 0.75)';
	ctx.stroke();

	// Little screws in the corners
	ctx.fillStyle = 'rgba(43, 29, 18, 0.7)';
	for (const [sx, sy] of [
		[-25, -6],
		[25, -6],
		[-25, 9],
		[25, 9]
	] as const) {
		ctx.beginPath();
		ctx.arc(sx, sy, 0.9, 0, TAU);
		ctx.fill();
	}

	// A tiny roof over the text, like a realtor's logo
	ctx.fillStyle = sold ? '#9b1c1c' : '#c0262d';
	ctx.beginPath();
	ctx.moveTo(-6, -1);
	ctx.lineTo(0, -6);
	ctx.lineTo(6, -1);
	ctx.closePath();
	ctx.fill();
	ctx.fillRect(-4, -1, 8, 3);

	ctx.fillStyle = sold ? '#9b1c1c' : '#c0262d';
	ctx.font = 'bold 10px system-ui, sans-serif';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText(sold ? labels.sold : labels.forSale, 0, 7.5, 52);
	ctx.restore();

	// A little flag on the sold sign
	if (sold) {
		ctx.strokeStyle = '#2b1d12';
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		ctx.moveTo(-18, -8);
		ctx.lineTo(-18, -20);
		ctx.stroke();
		ctx.fillStyle = '#d8453f';
		ctx.beginPath();
		ctx.moveTo(-18, -20);
		ctx.lineTo(-8, -17);
		ctx.lineTo(-18, -14);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
	}
	ctx.restore();
}

function drawHouse(ctx: CanvasRenderingContext2D, state: CurlState, fx: Fx, labels: SceneLabels) {
	const sold = fx.sold >= 0 || (state.phase === 'summary' && state.results.at(-1)?.sold === true);
	const pulse = fx.housePulse;

	// The golden halo of a scored end
	if (pulse > 0) {
		const halo = ctx.createRadialGradient(
			HOUSE.x,
			HOUSE.y,
			HOUSE_RADIUS * 0.6,
			HOUSE.x,
			HOUSE.y,
			HOUSE_RADIUS + 40
		);
		halo.addColorStop(0, `rgba(255, 210, 63, ${0.35 * pulse})`);
		halo.addColorStop(1, 'rgba(255, 210, 63, 0)');
		ctx.fillStyle = halo;
		ctx.beginPath();
		ctx.arc(HOUSE.x, HOUSE.y, HOUSE_RADIUS + 40, 0, TAU);
		ctx.fill();
	}

	// Shadow under the rings
	ctx.fillStyle = 'rgba(10, 40, 70, 0.2)';
	ctx.beginPath();
	ctx.ellipse(HOUSE.x + 3, HOUSE.y + 5, HOUSE_RADIUS + 6, HOUSE_RADIUS + 4, 0, 0, TAU);
	ctx.fill();

	// A thin outer ring line beyond the outermost house ring
	ctx.strokeStyle = 'rgba(40, 90, 130, 0.35)';
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.arc(HOUSE.x, HOUSE.y, HOUSE_RADIUS + 5, 0, TAU);
	ctx.stroke();

	// From the outside in: blue, white, red, white button, each with a glossy falloff
	const colors: [string, string][] = [
		['#fdfefe', '#dcecf5'],
		['#e0564d', '#b02b26'],
		['#fdfefe', '#d9e9f3'],
		['#4e9ad3', '#276a9e']
	];
	for (let i = RINGS.length - 1; i >= 0; i--) {
		const radius = RINGS[i].r;
		const [light, dark] = colors[i];
		const fill = cachedGradient(ctx, `curling:house-ring:${i}`, (c) => {
			const g = c.createRadialGradient(
				HOUSE.x - radius * 0.45,
				HOUSE.y - radius * 0.55,
				Math.max(0.5, radius * 0.08),
				HOUSE.x,
				HOUSE.y,
				radius
			);
			g.addColorStop(0, light);
			g.addColorStop(1, dark);
			return g;
		});
		ctx.beginPath();
		ctx.arc(HOUSE.x, HOUSE.y, radius, 0, TAU);
		ctx.fillStyle = fill;
		ctx.fill();
		ctx.lineWidth = 1.4;
		ctx.strokeStyle = 'rgba(20, 50, 80, 0.45)';
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(HOUSE.x, HOUSE.y, Math.max(0.5, radius - 0.9), Math.PI * 1.05, Math.PI * 1.75);
		ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
		ctx.lineWidth = 1;
		ctx.stroke();
	}

	// A soft inner shadow at the rim, then a sweep of gloss across the whole house
	ctx.beginPath();
	ctx.arc(HOUSE.x, HOUSE.y, HOUSE_RADIUS, 0, TAU);
	const inset = cachedGradient(ctx, 'curling:house-inset', (c) => {
		const g = c.createRadialGradient(
			HOUSE.x,
			HOUSE.y,
			HOUSE_RADIUS * 0.7,
			HOUSE.x,
			HOUSE.y,
			HOUSE_RADIUS
		);
		g.addColorStop(0, 'rgba(20, 50, 80, 0)');
		g.addColorStop(1, 'rgba(20, 50, 80, 0.22)');
		return g;
	});
	ctx.fillStyle = inset;
	ctx.fill();

	ctx.save();
	ctx.beginPath();
	ctx.arc(HOUSE.x, HOUSE.y, HOUSE_RADIUS, 0, TAU);
	ctx.clip();
	const gloss = cachedGradient(ctx, 'curling:house-gloss', (c) => {
		const g = c.createLinearGradient(
			HOUSE.x - HOUSE_RADIUS,
			HOUSE.y - HOUSE_RADIUS,
			HOUSE.x + HOUSE_RADIUS * 0.4,
			HOUSE.y + HOUSE_RADIUS * 0.5
		);
		g.addColorStop(0, 'rgba(255, 255, 255, 0.38)');
		g.addColorStop(0.45, 'rgba(255, 255, 255, 0.06)');
		g.addColorStop(1, 'rgba(255, 255, 255, 0)');
		return g;
	});
	ctx.fillStyle = gloss;
	ctx.fillRect(HOUSE.x - HOUSE_RADIUS, HOUSE.y - HOUSE_RADIUS, HOUSE_RADIUS * 2, HOUSE_RADIUS * 2);
	ctx.restore();

	// Rays when an end was just scored
	if (pulse > 0) {
		ctx.save();
		ctx.translate(HOUSE.x, HOUSE.y);
		ctx.globalAlpha = pulse * 0.5;
		ctx.fillStyle = '#ffd23f';
		for (let i = 0; i < 12; i++) {
			const angle = (i / 12) * TAU + (fx.reduced ? 0 : fx.time * 0.4);
			const inner = HOUSE_RADIUS + 6 + (1 - pulse) * 10;
			const outer = inner + 8 + pulse * 12;
			ctx.beginPath();
			ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
			ctx.lineTo(Math.cos(angle + 0.06) * outer, Math.sin(angle + 0.06) * outer);
			ctx.lineTo(Math.cos(angle - 0.06) * outer, Math.sin(angle - 0.06) * outer);
			ctx.closePath();
			ctx.fill();
		}
		ctx.restore();
	}

	drawSign(ctx, sold, labels);
}

// ---------------------------------------------------------------------------------------------
// The breeze: drifting streaks over the ice and a windsock badge in the water
// ---------------------------------------------------------------------------------------------

function drawWind(ctx: CanvasRenderingContext2D, state: CurlState, fx: Fx) {
	const wind = state.hazards.wind;
	if (wind === 0) return;
	const direction = Math.sign(wind) || 1;
	const magnitude = Math.min(1, Math.abs(wind) / 6);
	const time = fx.reduced ? 0 : fx.time;

	// Long, soft streaks combing across the sheet
	ctx.save();
	ctx.beginPath();
	ctx.rect(SHEET_L + 4, 8, SHEET_W - 8, SHEET_BOTTOM - 12);
	ctx.clip();
	ctx.lineCap = 'round';
	for (let i = 0; i < 10; i++) {
		const y = 24 + hash01(i * 7.7) * 340;
		const speed = 26 + magnitude * 40 + hash01(i) * 20;
		const span = SHEET_W + 120;
		const offset = (((time * speed * direction + hash01(i * 3.3) * span) % span) + span) % span;
		const x = SHEET_L - 60 + offset;
		const length = 10 + magnitude * 22 + hash01(i * 1.7) * 10;
		ctx.globalAlpha = 0.08 + magnitude * 0.14;
		ctx.strokeStyle = '#eaf7ff';
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		ctx.moveTo(x, y);
		ctx.quadraticCurveTo(x + direction * length * 0.5, y - 2.5, x + direction * length, y);
		ctx.stroke();
	}
	ctx.restore();

	// A windsock badge floating in the water
	const cx = 64;
	const cy = 58;
	const sway = fx.reduced ? 0 : Math.sin(time * 3) * 1.6;
	ctx.save();
	ctx.translate(cx, cy);
	ctx.fillStyle = 'rgba(10, 36, 58, 0.5)';
	ctx.beginPath();
	ctx.arc(0, 0, 20, 0, TAU);
	ctx.fill();
	ctx.strokeStyle = 'rgba(220, 240, 255, 0.45)';
	ctx.lineWidth = 1.5;
	ctx.stroke();
	ctx.strokeStyle = 'rgba(220, 240, 255, 0.2)';
	ctx.lineWidth = 1;
	for (let i = 0; i < 8; i++) {
		const angle = (i / 8) * TAU;
		ctx.beginPath();
		ctx.moveTo(Math.cos(angle) * 16, Math.sin(angle) * 16);
		ctx.lineTo(Math.cos(angle) * 18.5, Math.sin(angle) * 18.5);
		ctx.stroke();
	}

	// Pole and windsock
	ctx.strokeStyle = '#eaf7ff';
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(-direction * 8, 11);
	ctx.lineTo(-direction * 8, -9);
	ctx.stroke();
	const rootX = -direction * 8;
	const tipX = rootX + direction * (14 + magnitude * 6);
	ctx.fillStyle = '#f3b61f';
	ctx.beginPath();
	ctx.moveTo(rootX, -9);
	ctx.lineTo(tipX, -11 + sway);
	ctx.lineTo(tipX, -4 + sway);
	ctx.lineTo(rootX, -3);
	ctx.closePath();
	ctx.fill();
	ctx.strokeStyle = 'rgba(43, 29, 18, 0.6)';
	ctx.lineWidth = 1;
	ctx.stroke();
	// Sock stripes
	ctx.strokeStyle = 'rgba(216, 69, 63, 0.9)';
	ctx.lineWidth = 1.4;
	for (let i = 1; i <= 2; i++) {
		const t = i / 3;
		ctx.beginPath();
		ctx.moveTo(rootX + direction * (14 + magnitude * 6) * t, -9 + t * 2);
		ctx.lineTo(rootX + direction * (14 + magnitude * 6) * t, -3 + t);
		ctx.stroke();
	}
	ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// Seals watching and the lost penguin
// ---------------------------------------------------------------------------------------------

function nearestStone(state: CurlState, x: number, y: number): Stone | undefined {
	let best: Stone | undefined;
	let bestDistance = Infinity;
	for (const stone of state.stones) {
		if (stone.status === 'sunk') continue;
		const distance = Math.hypot(stone.x - x, stone.y - y);
		if (distance < bestDistance) {
			bestDistance = distance;
			best = stone;
		}
	}
	return best;
}

function drawSeal(ctx: CanvasRenderingContext2D, state: CurlState, fx: Fx, index: number) {
	const seal = state.hazards.seals[index];
	if (!seal) return;
	const progress = Math.min(1, state.enter); // 1 at the edge, 0 resting
	const eased = progress * progress;
	const startX = seal.side < 0 ? SHEET_L - 50 : SHEET_R + 50;
	const x = seal.x + (startX - seal.x) * eased;

	// A wet streak where the seal slid in
	if (progress > 0) {
		ctx.strokeStyle = 'rgba(120, 170, 205, 0.4)';
		ctx.lineWidth = 8;
		ctx.lineCap = 'round';
		ctx.beginPath();
		ctx.moveTo(x, seal.y);
		ctx.lineTo(seal.x + (startX - seal.x) * Math.min(1, eased + 0.25), seal.y);
		ctx.stroke();
	}

	const wobble = sealWobble(fx, index);
	const facing = seal.side < 0 ? 1 : -1;
	const bob = fx.reduced ? 0 : Math.sin(fx.time * 2 + index * 1.7) * 0.8;
	// The seal follows the nearest stone with its eyes
	const target = nearestStone(state, seal.x, seal.y);
	const lookX = target ? Math.max(-1.6, Math.min(1.6, ((target.x - seal.x) * facing) / 50)) : 0;
	const lookY = target ? Math.max(-1, Math.min(1, (target.y - seal.y) / 80)) : 0;

	ctx.save();
	ctx.translate(x, seal.y + bob);
	ctx.rotate(wobble);
	ctx.scale(facing, 1);

	// A wet patch under the seal
	ctx.fillStyle = 'rgba(0, 30, 60, 0.18)';
	ctx.beginPath();
	ctx.ellipse(0, 5, SEAL_R * 1.45, SEAL_R * 0.75, 0, 0, TAU);
	ctx.fill();

	// Tail flippers
	ctx.fillStyle = '#7c8a98';
	ctx.strokeStyle = '#3a4652';
	ctx.lineWidth = 1.5;
	ctx.beginPath();
	ctx.moveTo(-SEAL_R * 1.1, 0);
	ctx.lineTo(-SEAL_R * 1.65, -6);
	ctx.lineTo(-SEAL_R * 1.55, 0);
	ctx.lineTo(-SEAL_R * 1.65, 6);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();

	// Body with a glossy back
	const body = cachedGradient(ctx, 'curling:seal-body', (c) => {
		const g = c.createRadialGradient(-4, -6, 2, 0, 0, SEAL_R * 1.4);
		g.addColorStop(0, '#b6c3cf');
		g.addColorStop(0.6, '#8a98a6');
		g.addColorStop(1, '#5b6874');
		return g;
	});
	ctx.fillStyle = body;
	ctx.beginPath();
	ctx.ellipse(0, 0, SEAL_R * 1.2, SEAL_R * 0.78, 0, 0, TAU);
	ctx.fill();
	ctx.strokeStyle = '#3a4652';
	ctx.lineWidth = 1.5;
	ctx.stroke();

	// Spots, stable per seal
	for (let k = 0; k < 9; k++) {
		const angle = hash01(index * 13.7 + k * 2.3) * TAU;
		const distance = Math.sqrt(hash01(index * 5.1 + k * 7.9));
		ctx.fillStyle = `rgba(58, 72, 86, ${0.18 + hash01(k) * 0.16})`;
		ctx.beginPath();
		ctx.ellipse(
			Math.cos(angle) * distance * SEAL_R * 0.9,
			Math.sin(angle) * distance * SEAL_R * 0.55,
			1.1 + hash01(k * 3.1) * 1.2,
			0.8 + hash01(k * 4.7) * 0.9,
			angle,
			0,
			TAU
		);
		ctx.fill();
	}

	// Belly
	ctx.fillStyle = 'rgba(214, 224, 233, 0.8)';
	ctx.beginPath();
	ctx.ellipse(2, 3, SEAL_R * 0.7, SEAL_R * 0.35, 0, 0, TAU);
	ctx.fill();

	// Head
	const surprised = (fx.sealReact[index] ?? 0) > 0;
	const head = cachedGradient(ctx, 'curling:seal-head', (c) => {
		const g = c.createRadialGradient(SEAL_R * 0.8, -4, 1, SEAL_R * 0.95, -1, SEAL_R * 0.7);
		g.addColorStop(0, '#b0bdc9');
		g.addColorStop(1, '#8795a3');
		return g;
	});
	ctx.fillStyle = head;
	ctx.beginPath();
	ctx.arc(SEAL_R * 0.95, -1, SEAL_R * 0.55, 0, TAU);
	ctx.fill();
	ctx.strokeStyle = '#3a4652';
	ctx.lineWidth = 1.3;
	ctx.stroke();

	// Eye, pupil turned toward the nearest stone
	ctx.fillStyle = '#f6fbff';
	ctx.beginPath();
	ctx.arc(SEAL_R * 1.12, -4, surprised ? 3 : 2.3, 0, TAU);
	ctx.fill();
	ctx.fillStyle = '#101820';
	ctx.beginPath();
	ctx.arc(SEAL_R * 1.12 + lookX * 0.7, -4 + lookY * 0.7, surprised ? 1.9 : 1.3, 0, TAU);
	ctx.fill();
	ctx.fillStyle = '#fff';
	ctx.beginPath();
	ctx.arc(SEAL_R * 1.12 + lookX * 0.7 - 0.5, -4.6 + lookY * 0.7, 0.5, 0, TAU);
	ctx.fill();

	// Nose
	ctx.fillStyle = '#101820';
	ctx.beginPath();
	ctx.arc(SEAL_R * 1.42, 0, 1.9, 0, TAU);
	ctx.fill();

	// Whiskers
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
	ctx.lineWidth = 0.8;
	for (const dy of [-1.5, 1.5]) {
		ctx.beginPath();
		ctx.moveTo(SEAL_R * 1.32, dy);
		ctx.lineTo(SEAL_R * 1.72, dy * 3);
		ctx.stroke();
	}

	// A surprised little mouth
	if (surprised) {
		ctx.fillStyle = '#101820';
		ctx.beginPath();
		ctx.ellipse(SEAL_R * 1.52, 4, 2.4, 2.9, 0, 0, TAU);
		ctx.fill();
	}
	ctx.restore();
}

function drawPenguin(ctx: CanvasRenderingContext2D, state: CurlState, fx: Fx) {
	const penguin = state.hazards.penguin;
	if (!penguin) return;
	const hurt = fx.penguinHurt > 0;
	const facing = penguin.vx >= 0 ? 1 : -1;
	const waddle = Math.sin(penguin.phase) * 0.28;
	ctx.save();
	ctx.translate(penguin.x, penguin.y);
	ctx.fillStyle = 'rgba(0, 30, 60, 0.2)';
	ctx.beginPath();
	ctx.ellipse(0, PENGUIN_R * 0.85, PENGUIN_R * 0.9, PENGUIN_R * 0.35, 0, 0, TAU);
	ctx.fill();
	ctx.rotate(hurt ? fx.penguinHurt * 14 : waddle);
	const squash = hurt ? 1 + Math.sin(fx.penguinHurt * 30) * 0.12 : 1;
	ctx.scale(facing * squash, 1 / squash);

	// Feet
	ctx.fillStyle = '#f2992e';
	ctx.beginPath();
	ctx.ellipse(-4, PENGUIN_R * 0.95, 4, 2, 0, 0, TAU);
	ctx.ellipse(4, PENGUIN_R * 0.95, 4, 2, 0, 0, TAU);
	ctx.fill();

	// Body, belly and wings
	const body = cachedGradient(ctx, 'curling:penguin-body', (c) => {
		const g = c.createRadialGradient(-3, -4, 2, 0, 0, PENGUIN_R * 1.2);
		g.addColorStop(0, '#3c4854');
		g.addColorStop(1, '#1d252d');
		return g;
	});
	ctx.fillStyle = body;
	ctx.beginPath();
	ctx.ellipse(0, 0, PENGUIN_R * 0.85, PENGUIN_R, 0, 0, TAU);
	ctx.fill();
	ctx.fillStyle = '#f4f7fa';
	ctx.beginPath();
	ctx.ellipse(1.5, 2, PENGUIN_R * 0.55, PENGUIN_R * 0.7, 0, 0, TAU);
	ctx.fill();
	ctx.fillStyle = '#26303a';
	ctx.beginPath();
	ctx.ellipse(-PENGUIN_R * 0.85, 1, 3, PENGUIN_R * 0.55, waddle, 0, TAU);
	ctx.ellipse(PENGUIN_R * 0.85, 1, 3, PENGUIN_R * 0.55, -waddle, 0, TAU);
	ctx.fill();

	// A red scarf, because this penguin is far from home
	ctx.fillStyle = '#d8453f';
	roundedRect(ctx, -5, -PENGUIN_R * 0.66, 10, 3.4, 1.7);
	ctx.fill();
	ctx.fillStyle = '#f3b61f';
	ctx.fillRect(-1, -PENGUIN_R * 0.66, 2, 3.4);
	ctx.fillStyle = '#d8453f';
	ctx.beginPath();
	ctx.moveTo(-5, -PENGUIN_R * 0.58);
	ctx.lineTo(-9, -PENGUIN_R * 0.32 + waddle * 2);
	ctx.lineTo(-5, -PENGUIN_R * 0.28);
	ctx.closePath();
	ctx.fill();

	// Eyes and beak
	ctx.fillStyle = '#fff';
	ctx.beginPath();
	ctx.arc(1, -PENGUIN_R * 0.45, 2.6, 0, TAU);
	ctx.arc(6, -PENGUIN_R * 0.45, 2.6, 0, TAU);
	ctx.fill();
	ctx.fillStyle = '#111';
	ctx.beginPath();
	ctx.arc(hurt ? 1.4 : 2, -PENGUIN_R * 0.45, hurt ? 1.8 : 1.2, 0, TAU);
	ctx.arc(hurt ? 6.4 : 7, -PENGUIN_R * 0.45, hurt ? 1.8 : 1.2, 0, TAU);
	ctx.fill();
	ctx.fillStyle = '#f2992e';
	ctx.beginPath();
	ctx.moveTo(3, -PENGUIN_R * 0.2);
	ctx.lineTo(10, -PENGUIN_R * 0.05);
	ctx.lineTo(3, PENGUIN_R * 0.1);
	ctx.closePath();
	ctx.fill();
	ctx.restore();

	// A speech bubble: a question mark now and then, an alarm when hit
	const asking = fx.penguinAlarm > 0 || (fx.time % 5 < 1.1 && !fx.reduced);
	if (asking) {
		ctx.save();
		ctx.translate(penguin.x + 10, penguin.y - PENGUIN_R - 12);
		ctx.fillStyle = '#fff';
		ctx.strokeStyle = '#26303a';
		ctx.lineWidth = 1.5;
		roundedRect(ctx, -8, -9, 16, 17, 5);
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = fx.penguinAlarm > 0 ? '#d8453f' : '#26303a';
		ctx.font = 'bold 12px system-ui, sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(fx.penguinAlarm > 0 ? '!' : '?', 0, 0.5);
		ctx.restore();
	}
}

// ---------------------------------------------------------------------------------------------
// Stones, trails, broom marks and sweepers
// ---------------------------------------------------------------------------------------------

function drawStone(ctx: CanvasRenderingContext2D, state: CurlState, fx: Fx, stone: Stone) {
	let alpha = 1;
	let scale = 1;
	if (stone.status === 'sunk') {
		const age = state.time - stone.sunkAt;
		if (age > 0.7) return;
		alpha = 1 - age / 0.7;
		scale = 1 - age / 1.4;
	}
	const squash = fx.squash[stone.id];
	const speed = speedOf(stone);
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.translate(stone.x, stone.y);
	ctx.scale(scale, scale);

	// Shadow
	ctx.fillStyle = 'rgba(10, 40, 70, 0.28)';
	ctx.beginPath();
	ctx.ellipse(2.5, 4.5, STONE_R * 1.08, STONE_R * 0.98, 0, 0, TAU);
	ctx.fill();

	if (squash) {
		ctx.rotate(Math.atan2(squash.ny, squash.nx));
		ctx.scale(1 - squash.amount * 0.5, 1 + squash.amount * 0.35);
		ctx.rotate(-Math.atan2(squash.ny, squash.nx));
	}

	// Granite body
	const body = cachedGradient(ctx, 'curling:stone-body', (c) => {
		const g = c.createRadialGradient(-4, -5, 1, 0, 0, STONE_R);
		g.addColorStop(0, '#b8bfc6');
		g.addColorStop(0.45, '#8a9198');
		g.addColorStop(1, '#454b52');
		return g;
	});
	ctx.fillStyle = body;
	ctx.beginPath();
	ctx.arc(0, 0, STONE_R, 0, TAU);
	ctx.fill();
	ctx.lineWidth = 1.5;
	ctx.strokeStyle = '#23272c';
	ctx.stroke();

	// Speckles of granite, stable per stone
	for (let k = 0; k < 13; k++) {
		const angle = hash01(stone.id * 17.3 + k) * TAU;
		const distance = Math.sqrt(hash01(stone.id * 5.1 + k * 2.7)) * STONE_R * 0.82;
		ctx.fillStyle = k % 3 === 0 ? 'rgba(235, 240, 245, 0.35)' : 'rgba(20, 25, 30, 0.28)';
		ctx.beginPath();
		ctx.arc(
			Math.cos(angle) * distance,
			Math.sin(angle) * distance,
			0.5 + hash01(k + stone.id) * 0.8,
			0,
			TAU
		);
		ctx.fill();
	}

	// A fixed gloss on the top-left of the stone
	ctx.beginPath();
	ctx.arc(-1, -1, STONE_R * 0.72, Math.PI * 1.05, Math.PI * 1.6);
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
	ctx.lineWidth = 2.2;
	ctx.stroke();

	// A sliding glint that shivers along the rim while the stone runs
	if (speed > 4) {
		const glint = fx.reduced ? 0 : Math.sin(fx.time * 9 + stone.id) * 0.6;
		const angle = Math.PI * 1.85 + glint;
		ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
		ctx.beginPath();
		ctx.ellipse(
			Math.cos(angle) * STONE_R * 0.6,
			Math.sin(angle) * STONE_R * 0.6,
			1.6,
			0.8,
			angle,
			0,
			TAU
		);
		ctx.fill();
	}

	// The handle, spinning with the stone
	ctx.rotate(stone.rot);
	ctx.fillStyle = 'rgba(10, 20, 30, 0.35)';
	roundedRect(ctx, -STONE_R * 0.62 + 1, -2.6 + 1.5, STONE_R * 1.24, 5.2, 2.6);
	ctx.fill();
	const handle = stone.gamble ? '#f3b61f' : stone.spin > 0 ? '#d8453f' : '#3b82c4';
	roundedRect(ctx, -STONE_R * 0.62, -2.6, STONE_R * 1.24, 5.2, 2.6);
	ctx.fillStyle = handle;
	ctx.fill();
	ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
	ctx.lineWidth = 1;
	ctx.stroke();
	// The raised grip in the middle
	ctx.beginPath();
	ctx.arc(0, 0, 3.3, 0, TAU);
	ctx.fillStyle = handle;
	ctx.fill();
	ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(-1, -1, 1.2, 0, TAU);
	ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
	ctx.fill();
	// A star on a gamble stone
	if (stone.gamble) {
		ctx.fillStyle = '#2b1d12';
		ctx.beginPath();
		for (let i = 0; i < 10; i++) {
			const angle = (i / 10) * TAU - Math.PI / 2;
			const radius = i % 2 === 0 ? 1.9 : 0.8;
			const px = Math.cos(angle) * radius;
			const py = Math.sin(angle) * radius;
			if (i === 0) ctx.moveTo(px, py);
			else ctx.lineTo(px, py);
		}
		ctx.closePath();
		ctx.fill();
	}
	ctx.restore();
}

function drawTrails(ctx: CanvasRenderingContext2D, fx: Fx) {
	ctx.lineCap = 'round';
	for (const id of Object.keys(fx.trails)) {
		const trail = fx.trails[Number(id)];
		for (let i = 1; i < trail.length; i++) {
			const fade = Math.max(0, 1 - trail[i].age / 1.4);
			ctx.strokeStyle = `rgba(255, 255, 255, ${0.55 * fade})`;
			ctx.lineWidth = 2 + 5 * fade;
			ctx.beginPath();
			ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
			ctx.lineTo(trail[i].x, trail[i].y);
			ctx.stroke();
		}
	}
}

function drawSweepMarks(ctx: CanvasRenderingContext2D, fx: Fx) {
	ctx.save();
	ctx.lineCap = 'round';
	for (const mark of fx.sweepMarks) {
		const fade = Math.max(0, mark.life / mark.max);
		const x0 = mark.x - mark.side * mark.length;
		ctx.beginPath();
		ctx.moveTo(x0, mark.y);
		ctx.quadraticCurveTo(
			mark.x - mark.side * mark.length * 0.4,
			mark.y - 4 - mark.tilt * 6,
			mark.x + mark.side * 3,
			mark.y - 2 + mark.tilt * 4
		);
		ctx.strokeStyle = `rgba(180, 225, 245, ${0.22 * fade})`;
		ctx.lineWidth = 3;
		ctx.stroke();
		ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 * fade})`;
		ctx.lineWidth = 1.4;
		ctx.stroke();
	}
	ctx.restore();
}

function drawSweepers(ctx: CanvasRenderingContext2D, state: CurlState, fx: Fx) {
	const stone = state.stones.find((candidate) => candidate.status === 'moving');
	if (!stone || state.phase !== 'sliding') return;
	const scrubbing = state.sweeping && state.sweepEnergy > 0;
	const stride = fx.reduced ? 0 : Math.sin(fx.time * (scrubbing ? 30 : 10));
	const speed = speedOf(stone);
	const lean = Math.min(1, speed / 90);
	const jackets = ['#d8453f', '#2f6fb0'];
	const hats = ['#f3b61f', '#eaf7ff'];
	for (let i = 0; i < 2; i++) {
		const side = i === 0 ? -1 : 1;
		const x = stone.x + side * (STONE_R + 17);
		const y = stone.y - STONE_R - 12 - lean * 7;
		const swing = scrubbing ? stride * 9 : stride * 1.4;
		ctx.save();
		ctx.translate(x, y);

		// Shadow, skates
		ctx.fillStyle = 'rgba(10, 40, 70, 0.22)';
		ctx.beginPath();
		ctx.ellipse(1, 8, 9, 4, 0, 0, TAU);
		ctx.fill();
		ctx.strokeStyle = '#24303c';
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.moveTo(-4, 7);
		ctx.lineTo(3, 7);
		ctx.moveTo(-2, 9);
		ctx.lineTo(5, 9);
		ctx.stroke();

		// Jacket
		ctx.fillStyle = jackets[i];
		roundedRect(ctx, -6, -6, 12, 13, 5);
		ctx.fill();
		ctx.strokeStyle = '#1b2733';
		ctx.lineWidth = 1.2;
		ctx.stroke();

		// Arm reaching for the broom
		ctx.strokeStyle = jackets[i];
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.moveTo(-side * 3, -2);
		ctx.lineTo(-side * 8, -6 + swing * 0.2);
		ctx.stroke();

		// Head and beanie
		ctx.fillStyle = '#f4d3b0';
		ctx.beginPath();
		ctx.arc(0, -9, 3.6, 0, TAU);
		ctx.fill();
		ctx.strokeStyle = '#1b2733';
		ctx.lineWidth = 1;
		ctx.stroke();
		ctx.fillStyle = hats[i];
		ctx.beginPath();
		ctx.arc(0, -10.5, 3.6, Math.PI, 0);
		ctx.fill();
		ctx.fillRect(-3.6, -10.5, 7.2, 1.4);
		ctx.fillStyle = '#fff';
		ctx.beginPath();
		ctx.arc(0, -13.4, 1.2, 0, TAU);
		ctx.fill();

		// Broom: handle and bristles
		const bx = -side * 7 + swing * 0.6;
		const by = -15;
		ctx.strokeStyle = '#7a5230';
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(-side * 4, -4);
		ctx.lineTo(bx, by);
		ctx.stroke();
		ctx.save();
		ctx.translate(bx, by);
		ctx.rotate(side * 0.35 + swing * 0.05);
		ctx.fillStyle = scrubbing ? '#f3d36a' : '#c9a74a';
		ctx.beginPath();
		ctx.moveTo(-7, 0);
		ctx.lineTo(7, 0);
		ctx.lineTo(5, 5);
		ctx.lineTo(-5, 5);
		ctx.closePath();
		ctx.fill();
		ctx.strokeStyle = '#8a6a24';
		ctx.lineWidth = 0.8;
		for (let bristle = -4; bristle <= 4; bristle += 2) {
			ctx.beginPath();
			ctx.moveTo(bristle, 0);
			ctx.lineTo(bristle * 0.8, 5);
			ctx.stroke();
		}
		ctx.restore();
		ctx.restore();
	}

	// Bright swept arcs in front of the stone while scrubbing
	if (scrubbing) {
		ctx.save();
		ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
		ctx.lineCap = 'round';
		for (let arc = 0; arc < 3; arc++) {
			const phase = fx.reduced ? 0 : stride * 0.12 + arc * 0.5;
			ctx.lineWidth = 2 - arc * 0.4;
			ctx.beginPath();
			ctx.arc(
				stone.x,
				stone.y,
				STONE_R + 11 + arc * 5,
				-Math.PI * 0.85 + phase,
				-Math.PI * 0.35 + phase
			);
			ctx.stroke();
		}
		ctx.restore();
	}
}

// ---------------------------------------------------------------------------------------------
// Aiming, hint and throw arrow
// ---------------------------------------------------------------------------------------------

function drawHint(ctx: CanvasRenderingContext2D, hint: { x: number; y: number }[]) {
	for (let i = 1; i < hint.length; i++) {
		const fade = 1 - (i / hint.length) * 0.7;
		ctx.fillStyle = `rgba(30, 80, 130, ${0.65 * fade})`;
		ctx.beginPath();
		ctx.arc(hint[i].x, hint[i].y, 2.4 * fade + 0.8, 0, TAU);
		ctx.fill();
	}
	const last = hint[hint.length - 1];
	if (hint.length > 1) {
		ctx.strokeStyle = 'rgba(30, 80, 130, 0.7)';
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.arc(last.x, last.y, STONE_R, 0, TAU);
		ctx.setLineDash([3, 4]);
		ctx.stroke();
		ctx.setLineDash([]);
	}
}

/** The slingshot band from the stone in the hack to the finger while the player pulls back */
function drawPull(ctx: CanvasRenderingContext2D, state: CurlState, pull: { x: number; y: number }) {
	ctx.save();
	ctx.setLineDash([4, 5]);
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
	ctx.lineWidth = 1.5;
	ctx.beginPath();
	ctx.moveTo(HACK.x, HACK.y);
	ctx.lineTo(pull.x, pull.y);
	ctx.stroke();
	ctx.setLineDash([]);
	const color = state.gamble ? '#f3b61f' : '#d8453f';
	ctx.strokeStyle = color;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.arc(pull.x, pull.y, 6, 0, TAU);
	ctx.stroke();
	ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
	ctx.beginPath();
	ctx.arc(pull.x, pull.y, 2, 0, TAU);
	ctx.fill();
	ctx.restore();
}

function drawAim(ctx: CanvasRenderingContext2D, state: CurlState, fx: Fx, dragging: boolean) {
	const rad = (state.angle * Math.PI) / 180;
	const dx = Math.sin(rad);
	const dy = -Math.cos(rad);
	const length = 22 + state.power * 54;
	const pulse = fx.reduced ? 0 : Math.sin(fx.time * 6) * 1.5;
	ctx.save();
	const color = state.gamble ? '#f3b61f' : '#d8453f';
	const gradient = ctx.createLinearGradient(
		HACK.x,
		HACK.y,
		HACK.x + dx * length,
		HACK.y + dy * length
	);
	gradient.addColorStop(0, color);
	gradient.addColorStop(1, state.gamble ? '#ffe08a' : '#ff8a7e');
	ctx.strokeStyle = gradient;
	ctx.fillStyle = color;
	ctx.lineWidth = dragging ? 4 : 3;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(HACK.x + dx * (STONE_R + 4), HACK.y + dy * (STONE_R + 4));
	const tx = HACK.x + dx * (length + pulse);
	const ty = HACK.y + dy * (length + pulse);
	ctx.lineTo(tx, ty);
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(tx + dx * 9, ty + dy * 9);
	ctx.lineTo(tx - dy * 7, ty + dx * 7);
	ctx.lineTo(tx + dy * 7, ty - dx * 7);
	ctx.closePath();
	ctx.fill();

	// Power pips along the shaft
	for (let i = 1; i <= 4; i++) {
		const t = i / 5;
		const px = HACK.x + dx * (STONE_R + 8 + (length - 8) * t);
		const py = HACK.y + dy * (STONE_R + 8 + (length - 8) * t);
		ctx.globalAlpha = state.power >= t ? 0.9 : 0.3;
		ctx.beginPath();
		ctx.arc(px, py, 1.6, 0, TAU);
		ctx.fill();
	}
	ctx.globalAlpha = 1;

	// A curl hint: a little arc on the side the stone will drift to
	ctx.lineWidth = 2;
	ctx.globalAlpha = 0.8;
	ctx.beginPath();
	const side = state.spin;
	ctx.arc(
		HACK.x,
		HACK.y,
		STONE_R + 9,
		-Math.PI / 2 - 0.9 * side,
		-Math.PI / 2 + 0.9 * side,
		side < 0
	);
	ctx.stroke();
	ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// Feedback: hit rings, particles and floating text
// ---------------------------------------------------------------------------------------------

function drawShockwaves(ctx: CanvasRenderingContext2D, fx: Fx) {
	for (const ring of fx.rings) {
		const t = 1 - ring.life / ring.max;
		const radius = 5 + t * (26 + ring.strength * 46);
		const alpha = (1 - t) * (fx.reduced ? 0.35 : 0.7);
		const color =
			ring.tone === 'gold'
				? '255, 210, 63'
				: ring.tone === 'splash'
					? '150, 215, 255'
					: ring.tone === 'red'
						? '255, 122, 112'
						: '235, 248, 255';
		ctx.strokeStyle = `rgba(${color}, ${alpha})`;
		ctx.lineWidth = Math.max(0.6, 3.2 * (1 - t));
		ctx.beginPath();
		ctx.arc(ring.x, ring.y, radius, 0, TAU);
		ctx.stroke();
		ctx.strokeStyle = `rgba(${color}, ${alpha * 0.35})`;
		ctx.lineWidth = Math.max(0.4, 1.6 * (1 - t));
		ctx.beginPath();
		ctx.arc(ring.x, ring.y, radius * 0.72, 0, TAU);
		ctx.stroke();
	}
}

function drawParticles(ctx: CanvasRenderingContext2D, fx: Fx) {
	for (const particle of fx.particles) {
		const fade = Math.max(0, particle.life / particle.max);
		if (particle.kind === 'star') {
			ctx.save();
			ctx.translate(particle.x, particle.y);
			ctx.rotate(particle.life * 6);
			ctx.fillStyle = `rgba(255, 210, 63, ${fade})`;
			ctx.beginPath();
			for (let i = 0; i < 5; i++) {
				const a = (i / 5) * TAU - Math.PI / 2;
				const b = a + Math.PI / 5;
				ctx.lineTo(Math.cos(a) * particle.size * 1.6, Math.sin(a) * particle.size * 1.6);
				ctx.lineTo(Math.cos(b) * particle.size * 0.7, Math.sin(b) * particle.size * 0.7);
			}
			ctx.closePath();
			ctx.fill();
			ctx.restore();
			continue;
		}
		if (particle.kind === 'scrub') {
			// A tiny broom hair, stretched along its velocity
			ctx.strokeStyle = `rgba(255, 255, 255, ${0.8 * fade})`;
			ctx.lineWidth = 1.2;
			ctx.beginPath();
			ctx.moveTo(particle.x, particle.y);
			ctx.lineTo(particle.x - particle.vx * 0.02, particle.y - particle.vy * 0.02);
			ctx.stroke();
			continue;
		}
		const color =
			particle.kind === 'splash'
				? `rgba(170, 220, 255, ${fade})`
				: particle.kind === 'spark'
					? `rgba(255, 255, 255, ${fade})`
					: `rgba(255, 255, 255, ${0.85 * fade})`;
		ctx.fillStyle = color;
		ctx.beginPath();
		ctx.arc(particle.x, particle.y, particle.size * (0.5 + fade * 0.5), 0, TAU);
		ctx.fill();
	}
}

function drawPopups(ctx: CanvasRenderingContext2D, fx: Fx) {
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	for (const popup of fx.popups) {
		const t = 1 - popup.life / popup.max;
		const pop = fx.reduced ? 1 : Math.min(1, t * 6) * (1 + Math.max(0, 0.25 - t) * 1.2);
		const size = popup.tone === 'big' ? 26 : 18;
		ctx.save();
		ctx.translate(popup.x, popup.y);
		ctx.rotate((1 - pop) * 0.06 - 0.03);
		ctx.scale(pop, pop);
		ctx.globalAlpha = Math.min(1, popup.life / 0.4);
		ctx.font = `800 ${size}px system-ui, sans-serif`;
		ctx.lineWidth = 5;
		ctx.lineJoin = 'round';
		ctx.strokeStyle = '#10243a';
		ctx.strokeText(popup.text, 0, 0);
		ctx.fillStyle =
			popup.tone === 'bad'
				? '#ff7a70'
				: popup.tone === 'good'
					? '#8cf08f'
					: popup.tone === 'big'
						? '#ffd23f'
						: '#ffffff';
		ctx.fillText(popup.text, 0, 0);
		ctx.restore();
	}
}

function drawVignette(ctx: CanvasRenderingContext2D) {
	const vignette = cachedGradient(ctx, `curling:vignette:${WORLD_W}x${WORLD_H}`, (c) => {
		const g = c.createRadialGradient(
			WORLD_W / 2,
			WORLD_H / 2,
			WORLD_H * 0.35,
			WORLD_W / 2,
			WORLD_H / 2,
			WORLD_H * 0.8
		);
		g.addColorStop(0, 'rgba(6, 20, 35, 0)');
		g.addColorStop(1, 'rgba(6, 20, 35, 0.28)');
		return g;
	});
	ctx.fillStyle = vignette;
	ctx.fillRect(0, 0, WORLD_W, WORLD_H);
}

/** Draws one whole frame */
export function drawScene(
	ctx: CanvasRenderingContext2D,
	state: CurlState,
	fx: Fx,
	{ labels, hint, dragging, pull = null }: SceneOptions
) {
	ctx.save();
	const zoom = fx.camera.zoom;
	ctx.translate(WORLD_W / 2 + fx.shakeX + fx.camera.x, WORLD_H / 2 + fx.shakeY + fx.camera.y);
	ctx.scale(zoom, zoom);
	ctx.translate(-WORLD_W / 2, -WORLD_H / 2);

	drawSea(ctx, fx);
	drawIcebergs(ctx, fx);
	drawSlab(ctx);
	drawDrift(ctx, state, fx);
	drawLines(ctx);
	drawHouse(ctx, state, fx, labels);
	drawWind(ctx, state, fx);
	drawSweepMarks(ctx, fx);
	drawTrails(ctx, fx);
	if (state.phase === 'aiming') {
		if (hint) drawHint(ctx, hint);
		if (pull) drawPull(ctx, state, pull);
		drawAim(ctx, state, fx, dragging);
		// The next stone waits in the hack
		drawStone(ctx, state, fx, {
			id: -1,
			x: HACK.x,
			y: HACK.y,
			vx: 0,
			vy: 0,
			spin: state.spin,
			gamble: state.gamble,
			status: 'rest',
			rot: 0,
			sunkAt: 0
		});
	}
	for (let i = 0; i < state.hazards.seals.length; i++) drawSeal(ctx, state, fx, i);
	for (const stone of state.stones) drawStone(ctx, state, fx, stone);
	drawPenguin(ctx, state, fx);
	drawSweepers(ctx, state, fx);
	drawShockwaves(ctx, fx);
	drawParticles(ctx, fx);
	drawPopups(ctx, fx);
	drawVignette(ctx);
	ctx.restore();

	if (fx.flash > 0) {
		ctx.fillStyle = `rgba(255, 255, 255, ${fx.flash * 0.5})`;
		ctx.fillRect(0, 0, WORLD_W, WORLD_H);
	}
}
