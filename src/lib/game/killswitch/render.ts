/*
 * Canvas drawing for Starlink Kill Switch, in world units (see state.ts) scaled by the caller.
 * A mission-control tactical screen: a night sky with aurora, parallax stars and hills, a whole
 * Starlink constellation overhead that beams data down to every linked target, a radar grid with
 * range rings and a sweep, a road and a lake along the bottom, a SpaceX-ish rocket on the left and
 * an expanded refinery skyline on the right under a charging geofence dome. Machines get thick ink
 * outlines like the other modes; the sky and the lake are outline-free. Scanlines, corner brackets
 * and a vignette finish the screen. All purely decorative motion (parallax, pings, packets, sweep,
 * waves) stands still when reduced motion is on.
 */
import { cachedGradient } from '../gradients';
import { createRandom } from '#lib/game/random.js';
import {
	FENCE_CHARGE,
	LAKE_Y,
	REFINERY_X,
	ROAD_Y,
	STARTING_LIVES,
	WORLD_HEIGHT,
	WORLD_WIDTH,
	targetRadius,
	type CivilianKind,
	type DroneKind,
	type KillState,
	type Target
} from './state';

const INK = '#111111';
const PAPER = '#ffffff';
const TIE_RED = '#e5484d';
const EXPLOSION_YELLOW = '#f5c83a';
const LINK = '#37d4ff';
const DRONE_GREY = '#3b4048';
const FLAME = '#f0772f';
const AMBER = '#f5a623';
const GREEN = '#5ee6a8';
const STEEL = '#9aa3b2';
const DISPLAY_FONT = "'Baloo 2', system-ui, sans-serif";

export type Effect =
	| { kind: 'burst'; x: number; y: number; size: number; ageMs: number; durationMs: number }
	| { kind: 'splash'; x: number; ageMs: number; durationMs: number }
	| {
			kind: 'popup';
			x: number;
			y: number;
			text: string;
			color: string;
			/** Font size in world units, 20 when omitted */
			size?: number;
			ageMs: number;
			durationMs: number;
	  }
	| { kind: 'ping'; x: number; y: number; color?: string; ageMs: number; durationMs: number }
	/** A cut link: the beam from the satellite snaps and crackles */
	| {
			kind: 'snap';
			x1: number;
			y1: number;
			x2: number;
			y2: number;
			ageMs: number;
			durationMs: number;
	  }
	| {
			kind: 'ring';
			x: number;
			y: number;
			size: number;
			color: string;
			ageMs: number;
			durationMs: number;
	  }
	| {
			kind: 'sparks';
			x: number;
			y: number;
			size: number;
			color: string;
			count: number;
			seed: number;
			ageMs: number;
			durationMs: number;
	  }
	/** The whole screen tinted for a moment */
	| { kind: 'flash'; color: string; strength: number; ageMs: number; durationMs: number };

export interface SceneExtras {
	effects: readonly Effect[];
	timeMs: number;
	shakeX: number;
	shakeY: number;
	reducedMotion?: boolean;
	/** The geofence line being dragged, if any */
	preview: { x1: number; y1: number; x2: number; y2: number } | null;
}

const STAR_LAYERS = [
	{ speed: 1.5, alpha: 0.4, size: 0.9 },
	{ speed: 4, alpha: 0.65, size: 1.3 },
	{ speed: 8, alpha: 0.9, size: 1.9 }
] as const;

const STARS = (() => {
	const random = createRandom(5);
	return Array.from({ length: 84 }, (_, i) => ({
		layer: i % 3,
		x: random() * WORLD_WIDTH,
		y: random() * 250,
		phase: random() * Math.PI * 2
	}));
})();

/** Five satellites crawl along the top; each target beams to the nearest one */
function satellites(ambientMs: number) {
	return [0, 1, 2, 3, 4].map((i) => ({
		x: (((ambientMs / 1000) * (5 + i * 1.7) + i * 141) % (WORLD_WIDTH + 80)) - 40,
		y: 18 + (i % 3) * 9 + (i >= 3 ? 5 : 0)
	}));
}

/** Where a cut link's beam starts: the satellite nearest to x */
export function beamOrigin(ambientMs: number, x: number): { x: number; y: number } {
	const sats = satellites(ambientMs);
	let nearest = sats[0];
	for (const sat of sats) {
		if (Math.abs(sat.x - x) < Math.abs(nearest.x - x)) nearest = sat;
	}
	return nearest;
}

/** Height of a target's link badge above its centre */
export function badgeOffset(target: Pick<Target, 'civilian' | 'kind'>): number {
	if (target.civilian) return target.kind === 'heli' ? 40 : 44;
	return target.kind === 'swarm' ? 22 : target.kind === 'hardened' ? 38 : 30;
}

function outline(context: CanvasRenderingContext2D, width = 3) {
	context.lineWidth = width;
	context.lineJoin = 'round';
	context.lineCap = 'round';
	context.strokeStyle = INK;
}

function roundRect(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	r: number
) {
	context.beginPath();
	context.roundRect(x, y, w, h, r);
}

/** A seamless ridge: a sum of sines whose periods divide the world width, drifting sideways */
function ridge(
	context: CanvasRenderingContext2D,
	offset: number,
	base: number,
	amplitude: number,
	seed: number,
	fill: string
) {
	context.fillStyle = fill;
	context.beginPath();
	context.moveTo(-20, LAKE_Y);
	for (let x = -20; x <= WORLD_WIDTH + 20; x += 10) {
		const t = ((x + offset) / WORLD_WIDTH) * Math.PI * 2;
		const y =
			base - amplitude * (0.55 * Math.sin(t * 2 + seed) + 0.45 * Math.sin(t * 3 + seed * 2.3));
		context.lineTo(x, y);
	}
	context.lineTo(WORLD_WIDTH + 20, LAKE_Y);
	context.closePath();
	context.fill();
}

/** Soft aurora ribbons drifting over the sky; the clock is frozen under reduced motion */
function drawAurora(context: CanvasRenderingContext2D, ambientMs: number) {
	const drift = ambientMs / 1000;
	const bands = [
		{ y: 116, amp: 15, color: '#3ddc97', alpha: 0.1, speed: 6 },
		{ y: 150, amp: 11, color: '#37d4ff', alpha: 0.08, speed: 9 }
	];
	for (const band of bands) {
		const gradient = cachedGradient(context, `killswitch:aurora:${band.y}:${band.color}`, (c) => {
			const g = c.createLinearGradient(0, band.y - 26, 0, band.y + 34);
			g.addColorStop(0, 'rgba(0,0,0,0)');
			g.addColorStop(0.55, band.color);
			g.addColorStop(1, 'rgba(0,0,0,0)');
			return g;
		});
		context.globalAlpha = band.alpha;
		context.fillStyle = gradient;
		context.beginPath();
		context.moveTo(-20, band.y + 34);
		for (let x = -20; x <= WORLD_WIDTH + 20; x += 16) {
			context.lineTo(
				x,
				band.y + Math.sin(x / 90 + drift / band.speed) * band.amp + Math.sin(x / 37 - drift / 5) * 3
			);
		}
		context.lineTo(WORLD_WIDTH + 20, band.y + 34);
		context.closePath();
		context.fill();
	}
	context.globalAlpha = 1;
}

function drawBackground(context: CanvasRenderingContext2D, ambientMs: number) {
	const sky = cachedGradient(context, 'killswitch:sky', (c) => {
		const g = c.createLinearGradient(0, 0, 0, 320);
		g.addColorStop(0, '#05081c');
		g.addColorStop(0.55, '#16234f');
		g.addColorStop(1, '#3d4b8f');
		return g;
	});
	context.fillStyle = sky;
	context.fillRect(-20, -20, WORLD_WIDTH + 40, 350);

	drawAurora(context, ambientMs);

	// Three star layers drifting at different speeds: the nearer, the faster
	for (const star of STARS) {
		const layer = STAR_LAYERS[star.layer];
		const x =
			(((star.x - (ambientMs / 1000) * layer.speed) % WORLD_WIDTH) + WORLD_WIDTH) % WORLD_WIDTH;
		const twinkle = 0.6 + 0.4 * Math.sin(ambientMs / 700 + star.phase);
		context.globalAlpha = layer.alpha * twinkle;
		context.fillStyle = PAPER;
		context.fillRect(x, star.y, layer.size, layer.size);
		// The nearest layer gets a small four-point glint
		if (star.layer === 2 && twinkle > 0.85) {
			context.globalAlpha = (twinkle - 0.85) * 2.4;
			context.fillRect(x - 2, star.y + 0.45, 6, 0.8);
			context.fillRect(x + 0.45, star.y - 2, 0.8, 6);
		}
	}
	context.globalAlpha = 1;

	// Moon, with a soft halo
	context.fillStyle = 'rgba(244,239,214,0.08)';
	context.beginPath();
	context.arc(96, 78, 42, 0, Math.PI * 2);
	context.fill();
	context.fillStyle = 'rgba(244,239,214,0.12)';
	context.beginPath();
	context.arc(96, 78, 30, 0, Math.PI * 2);
	context.fill();
	context.fillStyle = '#f4efd6';
	context.beginPath();
	context.arc(96, 78, 22, 0, Math.PI * 2);
	context.fill();
	context.fillStyle = '#d9d3b4';
	for (const [dx, dy, r] of [
		[-6, -5, 5],
		[7, 6, 4],
		[3, -9, 2.5]
	]) {
		context.beginPath();
		context.arc(96 + dx, 78 + dy, r, 0, Math.PI * 2);
		context.fill();
	}

	// Two ranges of hills, the far one slower
	const drift = ambientMs / 1000;
	ridge(context, drift * 3, 290, 26, 0.8, '#1d2c4d');
	ridge(context, drift * 8, 304, 22, 2.4, '#16233a');

	// Road, with street lamps and a guard rail
	context.fillStyle = '#2a2f3d';
	context.fillRect(-20, ROAD_Y - 18, WORLD_WIDTH + 40, 50);
	context.strokeStyle = '#d8cf7a';
	context.lineWidth = 2;
	context.setLineDash([14, 12]);
	context.lineDashOffset = -drift * 26;
	context.beginPath();
	context.moveTo(-20, ROAD_Y + 9);
	context.lineTo(WORLD_WIDTH + 20, ROAD_Y + 9);
	context.stroke();
	context.setLineDash([]);
	context.lineDashOffset = 0;
	context.strokeStyle = '#4b5568';
	context.lineWidth = 2;
	context.beginPath();
	context.moveTo(-20, ROAD_Y - 14);
	context.lineTo(WORLD_WIDTH + 20, ROAD_Y - 14);
	context.stroke();
	for (let x = 34; x < WORLD_WIDTH; x += 118) {
		context.strokeStyle = INK;
		context.lineWidth = 2.5;
		context.beginPath();
		context.moveTo(x, ROAD_Y - 14);
		context.lineTo(x, ROAD_Y - 52);
		context.stroke();
		context.fillStyle = 'rgba(245,200,58,0.16)';
		context.beginPath();
		context.arc(x + 3, ROAD_Y - 54, 15, 0, Math.PI * 2);
		context.fill();
		context.fillStyle = AMBER;
		context.beginPath();
		context.arc(x + 3, ROAD_Y - 54, 3.4, 0, Math.PI * 2);
		context.fill();
	}

	// Lake, with rows of waves that move faster the nearer they are
	const lake = cachedGradient(context, 'killswitch:lake', (c) => {
		const g = c.createLinearGradient(0, LAKE_Y, 0, WORLD_HEIGHT);
		g.addColorStop(0, '#1b5a8c');
		g.addColorStop(1, '#0d2a4d');
		return g;
	});
	context.fillStyle = lake;
	context.fillRect(-20, LAKE_Y, WORLD_WIDTH + 40, WORLD_HEIGHT - LAKE_Y + 20);
	for (let row = 0; row < 3; row++) {
		context.strokeStyle = `rgba(255,255,255,${0.12 + row * 0.05})`;
		context.lineWidth = 1.5;
		context.beginPath();
		for (let x = -20; x <= WORLD_WIDTH + 20; x += 8) {
			const y =
				LAKE_Y +
				14 +
				row * 18 +
				Math.sin(x / 26 + (ambientMs / 600) * (1 + row * 0.5) + row * 2) * 2.2;
			if (x === -20) context.moveTo(x, y);
			else context.lineTo(x, y);
		}
		context.stroke();
	}
	// Moon glitter and the warm lights of the refinery, shimmering on the water
	for (let i = 0; i < 7; i++) {
		context.fillStyle = `rgba(244,239,214,${Math.max(0, 0.18 - i * 0.02)})`;
		const w = 10 + i * 3;
		context.fillRect(96 - w / 2 + Math.sin(ambientMs / 900 + i) * 3, LAKE_Y + 8 + i * 7, w, 1.5);
	}
	const lights = [
		{ x: 560, color: 'rgba(245,166,35,' },
		{ x: 584, color: 'rgba(229,72,77,' },
		{ x: 606, color: 'rgba(245,200,58,' },
		{ x: 626, color: 'rgba(55,212,255,' }
	];
	lights.forEach((light, i) => {
		for (let row = 0; row < 4; row++) {
			context.fillStyle = `${light.color}${0.12 - row * 0.02})`;
			context.fillRect(
				light.x + Math.sin(ambientMs / 700 + i + row) * 4,
				LAKE_Y + 6 + row * 11,
				9 - row * 1.5,
				1.6
			);
		}
	});
}

/** A shooting star every few seconds; nothing at all when the clock is frozen */
function drawShootingStar(context: CanvasRenderingContext2D, ambientMs: number) {
	if (ambientMs === 0) return;
	const cycle = 7200;
	const phase = (ambientMs % cycle) / cycle;
	if (phase > 0.16) return;
	const t = phase / 0.16;
	const x = 120 + t * 240;
	const y = 34 + t * 66;
	const trail = context.createLinearGradient(x - 70, y - 19, x, y);
	trail.addColorStop(0, 'rgba(255,255,255,0)');
	trail.addColorStop(1, `rgba(255,255,255,${0.8 * (1 - t)})`);
	context.strokeStyle = trail;
	context.lineWidth = 2;
	context.beginPath();
	context.moveTo(x - 70, y - 19);
	context.lineTo(x, y);
	context.stroke();
}

function drawSatellite(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	ambientMs: number,
	index: number
) {
	context.save();
	context.translate(x, y);
	// Motion trail, fading out behind
	const trail = cachedGradient(context, 'killswitch:satellite-trail', (c) => {
		const g = c.createLinearGradient(-46, 0, -4, 0);
		g.addColorStop(0, 'rgba(55,212,255,0)');
		g.addColorStop(1, 'rgba(55,212,255,0.28)');
		return g;
	});
	context.strokeStyle = trail;
	context.lineWidth = 1;
	context.beginPath();
	context.moveTo(-46, 0);
	context.lineTo(-6, 0);
	context.stroke();
	// Solar panels with cells
	context.fillStyle = '#3d5fb8';
	context.fillRect(-19, -3, 13, 6);
	context.fillRect(6, -3, 13, 6);
	context.strokeStyle = 'rgba(255,255,255,0.4)';
	context.lineWidth = 0.7;
	for (let i = 1; i < 3; i++) {
		context.beginPath();
		context.moveTo(-19 + i * 4.3, -3);
		context.lineTo(-19 + i * 4.3, 3);
		context.moveTo(6 + i * 4.3, -3);
		context.lineTo(6 + i * 4.3, 3);
		context.stroke();
	}
	// Body and antenna
	context.fillStyle = '#c3cde8';
	roundRect(context, -5, -4, 10, 8, 2);
	context.fill();
	context.strokeStyle = INK;
	context.lineWidth = 1;
	context.stroke();
	context.fillStyle = '#dfe6f7';
	context.beginPath();
	context.arc(0, 5, 2.2, 0, Math.PI);
	context.fill();
	// Status light
	if (Math.sin(ambientMs / 320 + index * 2.1) > 0.15) {
		context.fillStyle = GREEN;
		context.beginPath();
		context.arc(0, -6, 1.6, 0, Math.PI * 2);
		context.fill();
	}
	context.restore();
}

/** Faint links between neighbouring satellites, so the sky reads as one constellation */
function drawConstellation(
	context: CanvasRenderingContext2D,
	sats: { x: number; y: number }[],
	ambientMs: number
) {
	context.save();
	context.setLineDash([2, 5]);
	context.lineWidth = 1;
	for (let i = 0; i < sats.length - 1; i++) {
		const a = sats[i];
		const b = sats[i + 1];
		const distance = Math.hypot(a.x - b.x, a.y - b.y);
		if (distance > 340) continue;
		context.strokeStyle = `rgba(120,190,255,${0.2 * (1 - distance / 340)})`;
		context.beginPath();
		context.moveTo(a.x, a.y);
		context.lineTo(b.x, b.y);
		context.stroke();
	}
	context.setLineDash([]);
	// Data nodes drifting along the links
	for (const sat of sats) {
		const pulse = 0.5 + 0.5 * Math.sin(ambientMs / 500 + sat.x / 40);
		context.fillStyle = `rgba(120,190,255,${0.15 + pulse * 0.25})`;
		context.beginPath();
		context.arc(sat.x, sat.y, 2.4 + pulse, 0, Math.PI * 2);
		context.fill();
	}
	context.restore();
}

/** Every satellite sends out a slow ring now and then, as if pinging the ground */
function drawSatellitePings(
	context: CanvasRenderingContext2D,
	sats: { x: number; y: number }[],
	ambientMs: number
) {
	context.lineWidth = 1.5;
	sats.forEach((sat, i) => {
		const phase = ((ambientMs + i * 900) % 2700) / 2700;
		context.strokeStyle = `rgba(55,212,255,${0.5 * (1 - phase)})`;
		context.beginPath();
		context.arc(sat.x, sat.y, 5 + phase * 26, Math.PI * 0.1, Math.PI * 0.9);
		context.stroke();
	});
}

/**
 * The tactical screen under everything: a faint grid, range rings and a slow sweep around the
 * refinery, plus bearing ticks along the top edge. The sweep freezes with reduced motion.
 */
function drawTacticalGrid(context: CanvasRenderingContext2D, ambientMs: number) {
	context.save();
	context.lineWidth = 1;
	// Grid
	context.strokeStyle = 'rgba(120,200,255,0.055)';
	context.beginPath();
	for (let x = 0; x <= WORLD_WIDTH; x += 64) {
		context.moveTo(x, 0);
		context.lineTo(x, LAKE_Y);
	}
	for (let y = 0; y <= LAKE_Y; y += 60) {
		context.moveTo(0, y);
		context.lineTo(WORLD_WIDTH, y);
	}
	context.stroke();
	// Range rings, centered on the refinery
	const centerX = REFINERY_X + 30;
	const centerY = 332;
	context.setLineDash([3, 7]);
	[80, 150, 220, 290].forEach((radius) => {
		context.strokeStyle = `rgba(229,72,77,${0.16 - (radius / 290) * 0.08})`;
		context.beginPath();
		context.arc(centerX, centerY, radius, Math.PI, Math.PI * 2);
		context.stroke();
	});
	context.setLineDash([]);
	// Sweep: a fan of rays crawling around the upper half
	const sweep = Math.PI + ((ambientMs / 7000) % 1) * Math.PI;
	for (let i = 0; i < 5; i++) {
		const angle = sweep - i * 0.04;
		context.strokeStyle = `rgba(55,212,255,${0.16 - i * 0.028})`;
		context.beginPath();
		context.moveTo(centerX, centerY);
		context.lineTo(centerX + Math.cos(angle) * 300, centerY + Math.sin(angle) * 300);
		context.stroke();
	}
	// Bearing ticks along the top edge
	context.strokeStyle = 'rgba(120,200,255,0.22)';
	for (let x = 10; x < WORLD_WIDTH; x += 40) {
		const long = Math.round((x - 10) / 40) % 4 === 0;
		context.beginPath();
		context.moveTo(x, 0);
		context.lineTo(x, long ? 9 : 5);
		context.stroke();
	}
	context.restore();
}

function drawRocket(context: CanvasRenderingContext2D, timeMs: number) {
	context.save();
	context.translate(20, LAKE_Y - 4);
	// Launch tower
	outline(context, 2);
	context.fillStyle = '#4b5568';
	context.fillRect(18, -118, 8, 118);
	context.strokeRect(18, -118, 8, 118);
	// Starship-ish stack
	context.fillStyle = '#d9dee8';
	roundRect(context, -8, -96, 22, 86, 4);
	context.fill();
	context.stroke();
	context.beginPath();
	context.moveTo(-8, -96);
	context.quadraticCurveTo(3, -122, 14, -96);
	context.closePath();
	context.fill();
	context.stroke();
	context.fillStyle = INK;
	context.fillRect(-8, -62, 22, 3);
	context.fillRect(-8, -40, 22, 3);
	// Idle engine glow
	context.fillStyle = FLAME;
	context.globalAlpha = 0.6 + 0.3 * Math.sin(timeMs / 140);
	context.beginPath();
	context.moveTo(-2, -10);
	context.lineTo(3, 6);
	context.lineTo(8, -10);
	context.closePath();
	context.fill();
	context.restore();
}

function drawRefinery(context: CanvasRenderingContext2D, timeMs: number, lives: number) {
	const lost = Math.max(0, STARTING_LIVES - lives);
	context.save();
	outline(context, 2.5);

	// Ground pad and the pipe rack running along it
	context.fillStyle = '#151d2b';
	context.fillRect(524, 334, 120, 18);
	context.fillStyle = '#39445a';
	roundRect(context, 528, 326, 112, 7, 2);
	context.fill();
	context.stroke();
	for (let x = 534; x <= 636; x += 13) {
		context.fillStyle = '#2a3344';
		context.fillRect(x, 333, 3, 7);
	}

	// Distillation column with a domed cap, trays and lit windows
	context.fillStyle = lost > 2 ? '#3b3232' : STEEL;
	roundRect(context, 556, 200, 20, 136, 8);
	context.fill();
	context.stroke();
	context.beginPath();
	context.arc(566, 200, 10, Math.PI, Math.PI * 2);
	context.fill();
	context.stroke();
	context.strokeStyle = INK;
	context.lineWidth = 1.5;
	for (let y = 218; y < 326; y += 14) {
		context.beginPath();
		context.moveTo(558, y);
		context.lineTo(574, y);
		context.stroke();
	}
	for (let i = 0; i < 6; i++) {
		const lit = (i + Math.floor(timeMs / 900)) % 4 !== 0;
		context.fillStyle = lit ? EXPLOSION_YELLOW : '#4d5566';
		context.fillRect(561, 208 + i * 19, 4, 6);
	}
	context.strokeStyle = INK;
	context.lineWidth = 2.5;

	// Chimney with a blinking aircraft beacon
	context.fillStyle = '#7b8597';
	context.fillRect(590, 218, 7, 118);
	context.strokeRect(590, 218, 7, 118);
	context.fillRect(587, 214, 13, 6);
	context.strokeRect(587, 214, 13, 6);
	const blink = Math.sin(timeMs / 260) > 0;
	context.fillStyle = blink ? TIE_RED : 'rgba(229,72,77,0.28)';
	context.beginPath();
	context.arc(593.5, 210, 3.4, 0, Math.PI * 2);
	context.fill();
	if (blink) {
		context.fillStyle = 'rgba(229,72,77,0.16)';
		context.beginPath();
		context.arc(593.5, 210, 11, 0, Math.PI * 2);
		context.fill();
	}

	// Sphere tank tucked in behind the storage tanks
	context.fillStyle = '#8d97a8';
	context.beginPath();
	context.arc(632, 302, 10, 0, Math.PI * 2);
	context.fill();
	context.stroke();
	context.beginPath();
	context.arc(632, 302, 10, Math.PI * 1.1, Math.PI * 1.55);
	context.stroke();
	context.fillStyle = '#2a3344';
	context.fillRect(629, 312, 6, 14);

	// Storage tanks: each lost heart darkens one and leaves a fire behind
	const tanks = [
		{ x: 582, y: 292, w: 24, h: 42 },
		{ x: 610, y: 306, w: 20, h: 28 }
	];
	tanks.forEach((tank, i) => {
		context.fillStyle = lost > i ? '#3b3232' : STEEL;
		roundRect(context, tank.x, tank.y, tank.w, tank.h, 7);
		context.fill();
		context.stroke();
		context.beginPath();
		context.moveTo(tank.x + 2, tank.y + tank.h * 0.35);
		context.lineTo(tank.x + tank.w - 2, tank.y + tank.h * 0.35);
		context.stroke();
	});

	// Flare stack, burning all the while
	context.fillStyle = '#6a7384';
	context.fillRect(548, 238, 6, 98);
	context.strokeRect(548, 238, 6, 98);
	context.fillStyle = FLAME;
	const flicker = 1 + 0.15 * Math.sin(timeMs / 90);
	context.beginPath();
	context.ellipse(551, 228, 6 * flicker, 12 * flicker, 0, 0, Math.PI * 2);
	context.fill();
	context.fillStyle = EXPLOSION_YELLOW;
	context.beginPath();
	context.ellipse(551, 230, 3, 7 * flicker, 0, 0, Math.PI * 2);
	context.fill();

	// Steam drifting off the column
	for (let puff = 0; puff < 3; puff++) {
		const age = (((timeMs / 1800 + puff / 3) % 1) + 1) % 1;
		context.globalAlpha = 0.28 * (1 - age);
		context.fillStyle = '#c9d2e0';
		context.beginPath();
		context.arc(
			566 + Math.sin(age * 4 + puff) * 7 + age * 8,
			196 - age * 52,
			5 + age * 9,
			0,
			Math.PI * 2
		);
		context.fill();
	}
	context.globalAlpha = 1;

	// One fire per lost heart
	for (let i = 0; i < lost; i++) {
		const fx = [566, 594, 620][i];
		const fy = [312, 296, 308][i];
		for (let puff = 0; puff < 4; puff++) {
			const age = (((timeMs / 1400 + puff / 4 + i * 0.3) % 1) + 1) % 1;
			context.globalAlpha = 0.45 * (1 - age);
			context.fillStyle = '#2a2a30';
			context.beginPath();
			context.arc(
				fx + Math.sin(age * 5 + i) * 6 + age * 10,
				fy - 14 - age * 70,
				7 + age * 14,
				0,
				Math.PI * 2
			);
			context.fill();
		}
		context.globalAlpha = 1;
		const wobble = 1 + 0.2 * Math.sin(timeMs / 80 + i);
		context.fillStyle = TIE_RED;
		context.beginPath();
		context.ellipse(fx, fy, 11 * wobble, 20 * wobble, 0, 0, Math.PI * 2);
		context.fill();
		context.fillStyle = EXPLOSION_YELLOW;
		context.beginPath();
		context.ellipse(fx, fy + 4, 6, 11 * wobble, 0, 0, Math.PI * 2);
		context.fill();
	}
	context.restore();
}

/** The charged geofence dome over the refinery: pips around the base show how charged it is */
function drawGeofence(context: CanvasRenderingContext2D, state: KillState, timeMs: number) {
	const charge = state.fence ? FENCE_CHARGE : state.charge;
	const level = charge / FENCE_CHARGE;
	const centerX = REFINERY_X + 42;
	const centerY = 338;
	const pulse = 1 + Math.sin(timeMs / 420) * 0.012;
	context.save();
	// Dome
	context.setLineDash([7, 9]);
	context.lineDashOffset = -timeMs / 60;
	context.strokeStyle = `rgba(55,212,255,${0.14 + level * 0.4})`;
	context.lineWidth = state.fence ? 3 : 2;
	context.beginPath();
	context.ellipse(centerX, centerY, 104 * pulse, 150 * pulse, 0, Math.PI, Math.PI * 2);
	context.stroke();
	context.strokeStyle = `rgba(55,212,255,${0.06 + level * 0.2})`;
	context.beginPath();
	context.ellipse(centerX, centerY, 86, 126, 0, Math.PI, Math.PI * 2);
	context.stroke();
	// Base ring with one pip per cut needed
	context.setLineDash([]);
	context.strokeStyle = `rgba(55,212,255,${0.22 + level * 0.4})`;
	context.lineWidth = 2;
	context.beginPath();
	context.ellipse(centerX, centerY, 104, 14, 0, 0, Math.PI * 2);
	context.stroke();
	for (let i = 0; i < FENCE_CHARGE; i++) {
		const from = Math.PI + (i / FENCE_CHARGE) * Math.PI + 0.04;
		const to = from + Math.PI / FENCE_CHARGE - 0.08;
		context.strokeStyle = i < charge ? LINK : 'rgba(55,212,255,0.16)';
		context.lineWidth = i < charge ? 4 : 2;
		context.beginPath();
		context.ellipse(centerX, centerY, 104, 14, 0, from, to);
		context.stroke();
	}
	context.restore();
}

function drawLinkBadge(context: CanvasRenderingContext2D, target: Target, timeMs: number) {
	if (target.state === 'falling') return;
	context.save();
	context.translate(0, -badgeOffset(target));
	const dead = target.state === 'stalled';
	const offline = target.state === 'offline';
	const blink = offline && Math.floor(timeMs / 160) % 2 === 0;
	context.fillStyle = dead || offline ? TIE_RED : LINK;
	if (blink) context.fillStyle = EXPLOSION_YELLOW;
	outline(context, 2);
	context.beginPath();
	context.arc(0, 0, 10, 0, Math.PI * 2);
	context.fill();
	context.stroke();
	context.strokeStyle = PAPER;
	context.lineWidth = 2;
	if (dead || offline) {
		context.beginPath();
		context.moveTo(-4, -4);
		context.lineTo(4, 4);
		context.moveTo(4, -4);
		context.lineTo(-4, 4);
		context.stroke();
	} else {
		context.beginPath();
		context.arc(0, 3, 3, Math.PI * 1.15, Math.PI * 1.85);
		context.stroke();
		context.beginPath();
		context.arc(0, 3, 7, Math.PI * 1.2, Math.PI * 1.8);
		context.stroke();
		context.fillStyle = PAPER;
		context.beginPath();
		context.arc(0, 3, 1.5, 0, Math.PI * 2);
		context.fill();
	}
	if (offline) {
		// A pulsing ring tells the player this one needs a tap to come back
		context.strokeStyle = EXPLOSION_YELLOW;
		context.lineWidth = 2;
		context.beginPath();
		context.arc(0, 0, 13 + 3 * Math.sin(timeMs / 120), 0, Math.PI * 2);
		context.stroke();
	}
	context.restore();
}

const DRONE_SCALE: Record<DroneKind, number> = { drone: 1, fast: 0.85, swarm: 0.62, hardened: 1.2 };
const DRONE_COLOR: Record<DroneKind, string> = {
	drone: DRONE_GREY,
	fast: '#5c2f33',
	swarm: '#4a4f3a',
	hardened: '#2d3b57'
};

function drawDrone(context: CanvasRenderingContext2D, target: Target, timeMs: number) {
	const kind = target.kind as DroneKind;
	const flying = target.state === 'flying';
	const angle = flying ? Math.atan2(target.vy, target.vx) : target.spin;
	const scale = DRONE_SCALE[kind];

	if (flying && kind === 'fast') {
		// Speed streaks behind the fast ones
		context.strokeStyle = 'rgba(255,255,255,0.35)';
		context.lineWidth = 1.5;
		for (let i = -1; i <= 1; i++) {
			context.beginPath();
			context.moveTo(-24, i * 8);
			context.lineTo(-48 - Math.abs(i) * -6, i * 8);
			context.stroke();
		}
	}

	context.save();
	context.rotate(angle);
	context.scale(scale, scale);
	outline(context, 2.5 / scale);
	context.fillStyle =
		target.flashMs > 0 && Math.floor(timeMs / 50) % 2 === 0 ? PAPER : DRONE_COLOR[kind];
	// Delta wing with the nose to the right
	context.beginPath();
	context.moveTo(20, 0);
	context.lineTo(-16, -17);
	context.lineTo(-10, 0);
	context.lineTo(-16, 17);
	context.closePath();
	context.fill();
	context.stroke();
	context.fillStyle = TIE_RED;
	context.fillRect(8, -2, 8, 4);
	if (kind === 'hardened') {
		// Armour plates
		context.fillStyle = '#6f7d99';
		context.fillRect(-6, -6, 10, 12);
		context.strokeRect(-6, -6, 10, 12);
	}
	// Little propeller blur at the back
	context.strokeStyle = INK;
	context.lineWidth = 2 / scale;
	context.beginPath();
	const prop = Math.sin(timeMs / 30 + target.id) * 7;
	context.moveTo(-13, -prop);
	context.lineTo(-13, prop);
	context.stroke();
	if (!flying) {
		context.fillStyle = FLAME;
		context.beginPath();
		context.arc(-12, 0, 5 + Math.sin(timeMs / 40) * 1.5, 0, Math.PI * 2);
		context.fill();
	}
	context.restore();

	if (flying) {
		// Blinking navigation strobe on the tail
		const strobe = Math.sin(timeMs / 170 + target.id * 1.7) > 0.55;
		context.fillStyle = strobe ? TIE_RED : 'rgba(229,72,77,0.25)';
		context.beginPath();
		context.arc(-14 * scale, 0, 2.1, 0, Math.PI * 2);
		context.fill();
		if (strobe) {
			context.fillStyle = 'rgba(229,72,77,0.16)';
			context.beginPath();
			context.arc(-14 * scale, 0, 6, 0, Math.PI * 2);
			context.fill();
		}
	}

	if (flying && kind === 'hardened') {
		// The jammer shield: whole at full strength, cracked after the first cut
		const cracked = target.hp < 2;
		context.strokeStyle = cracked ? 'rgba(245,200,58,0.9)' : 'rgba(55,212,255,0.9)';
		context.lineWidth = 3;
		context.setLineDash(cracked ? [7, 7] : []);
		context.beginPath();
		context.arc(0, 0, 36 + Math.sin(timeMs / 160) * 1.5, 0, Math.PI * 2);
		context.stroke();
		context.setLineDash([]);
		if (target.flashMs > 0) {
			context.globalAlpha = target.flashMs / 320;
			context.fillStyle = 'rgba(255,255,255,0.7)';
			context.beginPath();
			context.arc(0, 0, 36, 0, Math.PI * 2);
			context.fill();
			context.globalAlpha = 1;
		}
	}
}

function drawWheel(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	r: number,
	timeMs: number
) {
	context.fillStyle = '#23262f';
	context.beginPath();
	context.arc(x, y, r, 0, Math.PI * 2);
	context.fill();
	context.stroke();
	context.fillStyle = '#c9ced9';
	context.beginPath();
	context.arc(x, y, r * 0.4, 0, Math.PI * 2);
	context.fill();
	context.strokeStyle = INK;
	context.lineWidth = 1.5;
	const spin = timeMs / 120;
	context.beginPath();
	context.moveTo(x + Math.cos(spin) * r * 0.4, y + Math.sin(spin) * r * 0.4);
	context.lineTo(x - Math.cos(spin) * r * 0.4, y - Math.sin(spin) * r * 0.4);
	context.stroke();
}

function drawCivilian(context: CanvasRenderingContext2D, kind: CivilianKind, timeMs: number) {
	outline(context, 2.5);
	switch (kind) {
		case 'van':
			context.fillStyle = '#f2f2ee';
			roundRect(context, -26, -18, 52, 26, 5);
			context.fill();
			context.stroke();
			context.fillStyle = '#8fd0e8';
			context.fillRect(10, -14, 12, 10);
			context.strokeRect(10, -14, 12, 10);
			context.fillStyle = TIE_RED;
			context.fillRect(-22, -8, 26, 5);
			drawWheel(context, -14, 9, 6, timeMs);
			drawWheel(context, 14, 9, 6, timeMs);
			break;
		case 'tractor':
			context.fillStyle = '#4c9a4a';
			roundRect(context, -8, -10, 30, 14, 4);
			context.fill();
			context.stroke();
			context.fillStyle = '#3c7c3a';
			roundRect(context, -22, -26, 22, 22, 4);
			context.fill();
			context.stroke();
			context.fillStyle = '#8fd0e8';
			context.fillRect(-18, -22, 14, 11);
			drawWheel(context, -14, 6, 11, timeMs);
			drawWheel(context, 16, 9, 6, timeMs);
			break;
		case 'bus':
			context.fillStyle = '#f2c230';
			roundRect(context, -34, -22, 68, 30, 5);
			context.fill();
			context.stroke();
			context.fillStyle = '#8fd0e8';
			for (let i = 0; i < 5; i++) context.fillRect(-29 + i * 12, -17, 9, 9);
			context.fillStyle = INK;
			context.fillRect(-34, -2, 68, 3);
			drawWheel(context, -20, 9, 6, timeMs);
			drawWheel(context, 20, 9, 6, timeMs);
			break;
		case 'boat': {
			const bob = Math.sin(timeMs / 420) * 2;
			context.translate(0, bob);
			context.fillStyle = '#e5ede8';
			context.beginPath();
			context.moveTo(-26, -4);
			context.lineTo(26, -4);
			context.lineTo(18, 10);
			context.lineTo(-18, 10);
			context.closePath();
			context.fill();
			context.stroke();
			context.fillStyle = TIE_RED;
			roundRect(context, -8, -18, 16, 14, 3);
			context.fill();
			context.stroke();
			context.beginPath();
			context.moveTo(12, -4);
			context.lineTo(12, -26);
			context.stroke();
			context.fillStyle = EXPLOSION_YELLOW;
			context.beginPath();
			context.moveTo(12, -26);
			context.lineTo(24, -16);
			context.lineTo(12, -8);
			context.closePath();
			context.fill();
			context.stroke();
			break;
		}
		case 'heli': {
			// A news helicopter: round white cabin, red stripe, a spinning rotor
			const bob = Math.sin(timeMs / 300) * 1.5;
			context.translate(0, bob);
			context.fillStyle = '#f2f2ee';
			context.beginPath();
			context.ellipse(0, 0, 22, 14, 0, 0, Math.PI * 2);
			context.fill();
			context.stroke();
			context.fillStyle = '#8fd0e8';
			context.beginPath();
			context.ellipse(11, -2, 9, 8, 0, 0, Math.PI * 2);
			context.fill();
			context.stroke();
			context.fillStyle = TIE_RED;
			context.fillRect(-14, 3, 16, 4);
			context.beginPath();
			context.moveTo(-18, -2);
			context.lineTo(-40, -8);
			context.lineTo(-40, 0);
			context.closePath();
			context.fillStyle = '#f2f2ee';
			context.fill();
			context.stroke();
			context.beginPath();
			context.moveTo(-14, 18);
			context.lineTo(14, 18);
			context.moveTo(-8, 14);
			context.lineTo(-8, 18);
			context.moveTo(8, 14);
			context.lineTo(8, 18);
			context.stroke();
			const blade = 30 * Math.abs(Math.cos(timeMs / 55));
			context.beginPath();
			context.moveTo(0, -14);
			context.lineTo(0, -18);
			context.moveTo(-blade, -18);
			context.lineTo(blade, -18);
			context.stroke();
			break;
		}
	}
}

function drawTarget(context: CanvasRenderingContext2D, target: Target, timeMs: number) {
	context.save();
	context.translate(target.x, target.y);
	if (target.state === 'flying' || target.state === 'offline') {
		// A faint disc shows how much room a finger has around the target
		context.fillStyle = target.civilian ? 'rgba(255,255,255,0.05)' : 'rgba(255,120,120,0.09)';
		context.beginPath();
		context.arc(0, 0, targetRadius(target), 0, Math.PI * 2);
		context.fill();
		// Radar lock-on brackets at the corners
		const reach = targetRadius(target) * 0.72;
		const tick = 7;
		context.strokeStyle = target.civilian ? 'rgba(255,255,255,0.3)' : 'rgba(229,72,77,0.35)';
		context.lineWidth = 2;
		for (const [sx, sy] of [
			[-1, -1],
			[1, -1],
			[-1, 1],
			[1, 1]
		] as const) {
			context.beginPath();
			context.moveTo(sx * reach - sx * tick, sy * reach);
			context.lineTo(sx * reach, sy * reach);
			context.lineTo(sx * reach, sy * reach - sy * tick);
			context.stroke();
		}
	}
	if (target.civilian) {
		context.save();
		// Vehicles driving left face left
		if (target.vx < 0) context.scale(-1, 1);
		drawCivilian(context, target.kind as CivilianKind, timeMs);
		context.restore();
		if (target.state === 'stalled') {
			// A stalled vehicle smokes
			for (let puff = 0; puff < 3; puff++) {
				const age = (((target.stateMs / 700 + puff / 3) % 1) + 1) % 1;
				context.globalAlpha = 0.5 * (1 - age);
				context.fillStyle = '#555a66';
				context.beginPath();
				context.arc(puff * 5 - 5, -20 - age * 26, 5 + age * 7, 0, Math.PI * 2);
				context.fill();
			}
			context.globalAlpha = 1;
		}
	} else {
		drawDrone(context, target, timeMs);
	}
	drawLinkBadge(context, target, timeMs);
	context.restore();
}

/** A falling drone leaves a trail of smoke along the way it came */
function drawTrail(context: CanvasRenderingContext2D, target: Target) {
	const age = Math.min(1, target.stateMs / 900);
	context.save();
	for (let i = 1; i <= 5; i++) {
		const back = i * 0.045;
		const x = target.x - target.vx * back;
		const y = target.y - target.vy * back;
		context.globalAlpha = 0.5 * (1 - i / 6) * (1 - age * 0.3);
		context.fillStyle = i % 2 ? '#3a3a40' : '#68626a';
		context.beginPath();
		context.arc(x, y, 9 - i, 0, Math.PI * 2);
		context.fill();
	}
	context.restore();
}

function drawBeams(
	context: CanvasRenderingContext2D,
	state: KillState,
	sats: { x: number; y: number }[],
	ambientMs: number
) {
	context.save();
	for (const target of state.targets) {
		if (target.state !== 'flying') continue;
		let nearest = sats[0];
		for (const sat of sats) {
			if (Math.abs(sat.x - target.x) < Math.abs(nearest.x - target.x)) nearest = sat;
		}
		const endX = target.x;
		const endY = target.y - badgeOffset(target);
		const friendly = target.civilian;
		// Soft under-glow along the whole beam
		context.strokeStyle = friendly ? 'rgba(55,212,255,0.1)' : 'rgba(55,212,255,0.18)';
		context.lineWidth = 4;
		context.beginPath();
		context.moveTo(nearest.x, nearest.y + 4);
		context.lineTo(endX, endY);
		context.stroke();
		// The dashed core: data marching from the satellite down to the target
		context.strokeStyle = friendly ? 'rgba(55,212,255,0.3)' : 'rgba(55,212,255,0.6)';
		context.lineWidth = 1.4;
		context.setLineDash([3, 5]);
		context.lineDashOffset = -(ambientMs / 40) % 8;
		context.beginPath();
		context.moveTo(nearest.x, nearest.y + 4);
		context.lineTo(endX, endY);
		context.stroke();
		context.setLineDash([]);
		// Packets sliding down the link
		if (ambientMs > 0) {
			for (let packet = 0; packet < 2; packet++) {
				const t = (ambientMs / 1100 + packet * 0.5 + target.id * 0.13) % 1;
				const x = nearest.x + (endX - nearest.x) * t;
				const y = nearest.y + 4 + (endY - nearest.y - 4) * t;
				context.globalAlpha = 0.85 * (1 - Math.abs(t - 0.5) * 0.8);
				context.fillStyle = packet === 0 ? PAPER : LINK;
				context.beginPath();
				context.arc(x, y, 1.7, 0, Math.PI * 2);
				context.fill();
			}
			context.globalAlpha = 1;
		}
	}
	context.restore();
}

function drawFence(context: CanvasRenderingContext2D, state: KillState, timeMs: number) {
	const fence = state.fence;
	if (!fence) return;
	const fade = Math.min(1, fence.leftMs / 800);
	context.save();
	context.globalAlpha = fade;
	context.strokeStyle = LINK;
	context.lineWidth = 4;
	context.shadowColor = LINK;
	context.shadowBlur = 12;
	context.setLineDash([10, 8]);
	context.lineDashOffset = -timeMs / 40;
	context.beginPath();
	context.moveTo(fence.x1, fence.y1);
	context.lineTo(fence.x2, fence.y2);
	context.stroke();
	// Posts at both ends, each with a pulse ring
	context.setLineDash([]);
	for (const [x, y] of [
		[fence.x1, fence.y1],
		[fence.x2, fence.y2]
	]) {
		const pulse = 8 + Math.sin(timeMs / 180) * 3;
		context.strokeStyle = 'rgba(55,212,255,0.5)';
		context.lineWidth = 2;
		context.beginPath();
		context.arc(x, y, pulse, 0, Math.PI * 2);
		context.stroke();
		context.fillStyle = PAPER;
		context.beginPath();
		context.arc(x, y, 5, 0, Math.PI * 2);
		context.fill();
	}
	context.restore();
}

function drawEffect(context: CanvasRenderingContext2D, effect: Effect) {
	const progress = Math.min(1, effect.ageMs / effect.durationMs);
	context.save();
	switch (effect.kind) {
		case 'burst': {
			const r = effect.size * (0.35 + 0.65 * progress);
			context.globalAlpha = 1 - progress;
			context.fillStyle = FLAME;
			context.beginPath();
			context.arc(effect.x, effect.y, r, 0, Math.PI * 2);
			context.fill();
			context.fillStyle = EXPLOSION_YELLOW;
			context.beginPath();
			context.arc(effect.x, effect.y, r * 0.55, 0, Math.PI * 2);
			context.fill();
			break;
		}
		case 'splash': {
			context.globalAlpha = 1 - progress;
			context.strokeStyle = PAPER;
			context.lineWidth = 2.5;
			context.beginPath();
			context.ellipse(effect.x, LAKE_Y + 3, 8 + progress * 34, 3 + progress * 7, 0, 0, Math.PI * 2);
			context.stroke();
			context.fillStyle = PAPER;
			for (let i = -2; i <= 2; i++) {
				const lift = Math.sin(progress * Math.PI) * (24 - Math.abs(i) * 6);
				context.beginPath();
				context.arc(effect.x + i * 7 * (0.5 + progress), LAKE_Y - lift, 2.4, 0, Math.PI * 2);
				context.fill();
			}
			break;
		}
		case 'popup': {
			const base = effect.size ?? 20;
			// A quick overshoot at the start makes the number feel like it pops out
			const pop = 1 + 0.4 * Math.max(0, 1 - progress * 5);
			context.globalAlpha = 1 - progress * progress;
			context.font = `800 ${base * pop}px ${DISPLAY_FONT}`;
			context.textAlign = 'center';
			context.lineJoin = 'round';
			context.lineWidth = 4;
			context.strokeStyle = INK;
			context.fillStyle = effect.color;
			const y = effect.y - 26 - progress * 30;
			context.strokeText(effect.text, effect.x, y);
			context.fillText(effect.text, effect.x, y);
			break;
		}
		case 'ping':
			context.globalAlpha = 0.55 * (1 - progress);
			context.strokeStyle = effect.color ?? PAPER;
			context.lineWidth = 2;
			context.beginPath();
			context.arc(effect.x, effect.y, 6 + progress * 16, 0, Math.PI * 2);
			context.stroke();
			break;
		case 'snap': {
			// A jagged flash along the old beam, which then fades
			context.globalAlpha = 1 - progress;
			context.strokeStyle = progress < 0.4 ? PAPER : LINK;
			context.lineWidth = 3 - progress * 2;
			context.shadowColor = LINK;
			context.shadowBlur = 8;
			context.beginPath();
			const steps = 7;
			const dx = effect.x2 - effect.x1;
			const dy = effect.y2 - effect.y1;
			const length = Math.hypot(dx, dy) || 1;
			context.moveTo(effect.x1, effect.y1);
			for (let i = 1; i < steps; i++) {
				const t = i / steps;
				const jitter = (i % 2 ? 1 : -1) * 7 * (1 - progress);
				context.lineTo(
					effect.x1 + dx * t - (dy / length) * jitter,
					effect.y1 + dy * t + (dx / length) * jitter
				);
			}
			context.lineTo(effect.x2, effect.y2);
			context.stroke();
			break;
		}
		case 'ring':
			context.globalAlpha = 1 - progress;
			context.strokeStyle = effect.color;
			context.lineWidth = 4 * (1 - progress) + 1;
			context.beginPath();
			context.arc(effect.x, effect.y, effect.size * (0.25 + 0.75 * progress), 0, Math.PI * 2);
			context.stroke();
			break;
		case 'sparks': {
			context.globalAlpha = 1 - progress;
			context.fillStyle = effect.color;
			for (let i = 0; i < effect.count; i++) {
				const angle = (i / effect.count) * Math.PI * 2 + effect.seed;
				const reach = effect.size * (0.55 + (0.45 * ((i * 7) % 5)) / 4);
				const x = effect.x + Math.cos(angle) * reach * progress;
				const y = effect.y + Math.sin(angle) * reach * progress + 38 * progress * progress;
				context.fillRect(x - 1.5, y - 1.5, 3, 3);
			}
			break;
		}
		case 'flash':
			context.globalAlpha = effect.strength * (1 - progress);
			context.fillStyle = effect.color;
			context.fillRect(-20, -20, WORLD_WIDTH + 40, WORLD_HEIGHT + 40);
			break;
	}
	context.restore();
}

/** Chevron tape along the refinery line, marching towards the refinery */
function drawWarningLine(context: CanvasRenderingContext2D, ambientMs: number) {
	context.save();
	context.strokeStyle = 'rgba(229,72,77,0.4)';
	context.lineWidth = 2;
	context.setLineDash([6, 8]);
	context.beginPath();
	context.moveTo(REFINERY_X, 40);
	context.lineTo(REFINERY_X, 300);
	context.stroke();
	context.setLineDash([]);
	context.strokeStyle = 'rgba(229,72,77,0.5)';
	for (let i = 0; i < 5; i++) {
		const y = 64 + ((i * 46 + ambientMs / 40) % 224);
		context.beginPath();
		context.moveTo(REFINERY_X - 5, y);
		context.lineTo(REFINERY_X + 5, y + 6);
		context.lineTo(REFINERY_X - 5, y + 12);
		context.stroke();
	}
	context.restore();
}

/** CRT finish over the whole tactical screen: scanlines, a rolling band, vignette and brackets */
function drawScreenOverlay(context: CanvasRenderingContext2D, ambientMs: number) {
	context.save();
	// Scanlines
	context.fillStyle = 'rgba(3,8,20,0.07)';
	for (let y = 0; y < WORLD_HEIGHT; y += 4) context.fillRect(0, y, WORLD_WIDTH, 1.4);
	// A slow band rolling down the screen
	if (ambientMs > 0) {
		const roll = ((ambientMs / 38) % (WORLD_HEIGHT + 120)) - 60;
		const band = context.createLinearGradient(0, roll - 40, 0, roll + 40);
		band.addColorStop(0, 'rgba(55,212,255,0)');
		band.addColorStop(0.5, 'rgba(55,212,255,0.05)');
		band.addColorStop(1, 'rgba(55,212,255,0)');
		context.fillStyle = band;
		context.fillRect(0, roll - 40, WORLD_WIDTH, 80);
	}
	// Vignette: stacked translucent frames
	for (let i = 0; i < 6; i++) {
		context.fillStyle = `rgba(2,5,14,${0.05 + i * 0.018})`;
		context.fillRect(i * 7, 0, 7, WORLD_HEIGHT);
		context.fillRect(WORLD_WIDTH - (i + 1) * 7, 0, 7, WORLD_HEIGHT);
		context.fillRect(0, i * 7, WORLD_WIDTH, 7);
		context.fillRect(0, WORLD_HEIGHT - (i + 1) * 7, WORLD_WIDTH, 7);
	}
	// Corner brackets
	context.strokeStyle = 'rgba(55,212,255,0.45)';
	context.lineWidth = 2;
	const margin = 10;
	const arm = 18;
	const corners = [
		{ x: margin, y: margin, dx: 1, dy: 1 },
		{ x: WORLD_WIDTH - margin, y: margin, dx: -1, dy: 1 },
		{ x: margin, y: WORLD_HEIGHT - margin, dx: 1, dy: -1 },
		{ x: WORLD_WIDTH - margin, y: WORLD_HEIGHT - margin, dx: -1, dy: -1 }
	];
	for (const corner of corners) {
		context.beginPath();
		context.moveTo(corner.x + corner.dx * arm, corner.y);
		context.lineTo(corner.x, corner.y);
		context.lineTo(corner.x, corner.y + corner.dy * arm);
		context.stroke();
	}
	context.restore();
}

export function drawScene(
	context: CanvasRenderingContext2D,
	state: KillState,
	extras: SceneExtras
) {
	const ambientMs = extras.reducedMotion ? 0 : extras.timeMs;
	context.save();
	context.translate(extras.shakeX, extras.shakeY);
	drawBackground(context, ambientMs);
	drawShootingStar(context, ambientMs);
	drawTacticalGrid(context, ambientMs);
	const sats = satellites(ambientMs);
	drawConstellation(context, sats, ambientMs);
	drawBeams(context, state, sats, ambientMs);
	sats.forEach((sat, index) => drawSatellite(context, sat.x, sat.y, ambientMs, index));
	if (!extras.reducedMotion) drawSatellitePings(context, sats, ambientMs);
	drawRocket(context, extras.timeMs);
	drawWarningLine(context, ambientMs);
	drawRefinery(context, extras.timeMs, state.lives);
	drawGeofence(context, state, extras.timeMs);

	// Vehicles under drones, so a low drone never hides the link of a van
	for (const target of state.targets)
		if (target.civilian) drawTarget(context, target, extras.timeMs);
	for (const target of state.targets) {
		if (target.civilian) continue;
		if (target.state === 'falling') drawTrail(context, target);
		drawTarget(context, target, extras.timeMs);
	}
	drawFence(context, state, extras.timeMs);
	if (extras.preview) {
		context.strokeStyle = 'rgba(55,212,255,0.8)';
		context.lineWidth = 3;
		context.setLineDash([6, 6]);
		context.beginPath();
		context.moveTo(extras.preview.x1, extras.preview.y1);
		context.lineTo(extras.preview.x2, extras.preview.y2);
		context.stroke();
		context.setLineDash([]);
	}
	for (const effect of extras.effects) drawEffect(context, effect);
	drawScreenOverlay(context, ambientMs);
	context.restore();
}

/** Draws the final scene onto the shared score card: the whole world, fitted into a square */
export function drawScenePreview(
	context: CanvasRenderingContext2D,
	state: KillState,
	extras: SceneExtras,
	x: number,
	y: number,
	size: number
) {
	const scale = size / WORLD_WIDTH;
	const height = WORLD_HEIGHT * scale;
	context.save();
	context.beginPath();
	context.rect(x, y, size, size);
	context.clip();
	context.translate(x, y + (size - height) / 2);
	context.scale(scale, scale);
	drawScene(context, state, extras);
	context.restore();
}
