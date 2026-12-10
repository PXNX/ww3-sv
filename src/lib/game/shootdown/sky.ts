/*
 * Sky, airspace and ground band for Shahed Shootdown: a hazy dawn gradient, a pale sun, layered
 * ridge and treeline parallax, paper-cut clouds, birds, and the mustard ground with grass, stones,
 * a dirt track and a wire fence. Purely decorative scenery: it reads the world geometry from
 * shootdownStep.ts but never changes it, and every motion stops under reduced motion.
 */
import { createRandom } from '#lib/game/random.js';
import { GROUND_Y, WORLD_HEIGHT, WORLD_WIDTH } from './shootdownStep';
import {
	CLOUD,
	CLOUD_SHADOW,
	GROUND_DARK,
	GROUND_LIGHT,
	INK,
	KHAKI,
	MUSTARD,
	RIDGE_FAR,
	RIDGE_NEAR,
	SAND,
	SKY_HORIZON,
	SKY_LOW,
	SKY_MID,
	SKY_TOP,
	SUN,
	TREELINE
} from './palette';

const TAU = Math.PI * 2;

/** Structural shape of a cloud; render.ts owns the public Cloud type */
export interface CloudShape {
	x: number;
	y: number;
	scale: number;
}

// --- Precomputed scenery ---------------------------------------------------------------------

/** A ridgeline as heights above the horizon, smooth enough to read as rolling hills */
function ridgeLine(seed: number, count: number, baseY: number, amplitude: number): number[] {
	const random = createRandom(seed);
	const heights: number[] = [];
	let value = 0;
	for (let i = 0; i <= count; i++) {
		value = value * 0.55 + (random() - 0.5) * amplitude;
		heights.push(baseY - value);
	}
	return heights;
}

const FAR_RIDGE = ridgeLine(11, 13, GROUND_Y - 32, 46);
const NEAR_RIDGE = ridgeLine(29, 17, GROUND_Y - 12, 26);

const TREES = Array.from({ length: 30 }, (_, index) => {
	const random = createRandom(index + 70);
	return { height: 5 + random() * 6, width: 5 + random() * 4 };
});

const STONES = (() => {
	const random = createRandom(404);
	return Array.from({ length: 64 }, () => ({
		x: random() * WORLD_WIDTH,
		y: GROUND_Y + 7 + random() * (WORLD_HEIGHT - GROUND_Y - 14),
		r: 0.5 + random() * 1.4,
		tone: random()
	}));
})();

const TUFTS = (() => {
	const random = createRandom(808);
	return Array.from({ length: 34 }, () => ({
		x: random() * WORLD_WIDTH,
		height: 3 + random() * 5,
		lean: (random() - 0.5) * 4
	}));
})();

const BIRDS = [
	{ x: 34, y: 150, speed: 0.005, phase: 0, span: 5 },
	{ x: 210, y: 108, speed: 0.0035, phase: 2.1, span: 4 },
	{ x: 300, y: 186, speed: 0.006, phase: 4.2, span: 5.5 }
];

// Gradients are fixed to the world size, so caching one per context is safe and saves work
const skyGradients = new WeakMap<CanvasRenderingContext2D, CanvasGradient>();
const hazeGradients = new WeakMap<CanvasRenderingContext2D, CanvasGradient>();

function skyGradient(ctx: CanvasRenderingContext2D): CanvasGradient {
	let gradient = skyGradients.get(ctx);
	if (!gradient) {
		gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
		gradient.addColorStop(0, SKY_TOP);
		gradient.addColorStop(0.42, SKY_MID);
		gradient.addColorStop(0.74, SKY_LOW);
		gradient.addColorStop(1, SKY_HORIZON);
		skyGradients.set(ctx, gradient);
	}
	return gradient;
}

function hazeGradient(ctx: CanvasRenderingContext2D): CanvasGradient {
	let gradient = hazeGradients.get(ctx);
	if (!gradient) {
		gradient = ctx.createLinearGradient(0, GROUND_Y - 150, 0, GROUND_Y);
		gradient.addColorStop(0, 'rgba(236,226,198,0)');
		gradient.addColorStop(1, 'rgba(236,226,198,0.85)');
		hazeGradients.set(ctx, gradient);
	}
	return gradient;
}

// --- Sky -------------------------------------------------------------------------------------

/** One ridge silhouette, repeated across the width so the drift wraps without a seam */
function ridgePath(ctx: CanvasRenderingContext2D, heights: number[], offset: number, step: number) {
	const span = step * (heights.length - 1);
	for (const shift of [-offset, span - offset]) {
		ctx.moveTo(shift, GROUND_Y + 2);
		heights.forEach((y, index) => ctx.lineTo(shift + index * step, y));
		ctx.lineTo(shift + span, GROUND_Y + 2);
	}
	ctx.closePath();
}

function drawTreeline(ctx: CanvasRenderingContext2D, offset: number) {
	ctx.fillStyle = TREELINE;
	ctx.beginPath();
	for (const shift of [-offset, WORLD_WIDTH - offset]) {
		for (let x = -20; x < WORLD_WIDTH + 20; x += 14) {
			const tree = TREES[Math.abs(Math.round((x + shift) / 14)) % TREES.length];
			ctx.moveTo(x + shift, GROUND_Y + 1);
			ctx.lineTo(x + shift + tree.width / 2, GROUND_Y + 1 - tree.height);
			ctx.lineTo(x + shift + tree.width, GROUND_Y + 1);
		}
	}
	ctx.fill();
}

function drawBirds(ctx: CanvasRenderingContext2D, timeMs: number, reduced: boolean) {
	ctx.save();
	ctx.strokeStyle = 'rgba(17,17,17,0.32)';
	ctx.lineWidth = 1.4;
	ctx.lineCap = 'round';
	for (const bird of BIRDS) {
		const x = reduced ? bird.x : ((bird.x + timeMs * bird.speed) % (WORLD_WIDTH + 80)) - 40;
		const flap = reduced ? 0 : Math.sin(timeMs / 220 + bird.phase) * 2.2;
		ctx.beginPath();
		ctx.moveTo(x - bird.span, bird.y + flap);
		ctx.quadraticCurveTo(x - bird.span / 2, bird.y - flap, x, bird.y);
		ctx.quadraticCurveTo(x + bird.span / 2, bird.y - flap, x + bird.span, bird.y + flap);
		ctx.stroke();
	}
	ctx.restore();
}

/** The whole sky down to the ground line: gradient, sun, haze, ridges, treeline and birds */
export function drawAirspace(
	ctx: CanvasRenderingContext2D,
	timeMs: number,
	reduced: boolean
): void {
	ctx.fillStyle = skyGradient(ctx);
	ctx.fillRect(0, 0, WORLD_WIDTH, GROUND_Y);

	// Pale dawn sun with flat, concentric halos
	const sunX = 74;
	const sunY = 96;
	ctx.fillStyle = SUN;
	for (const [radius, alpha] of [
		[62, 0.14],
		[44, 0.2],
		[28, 0.3]
	] as const) {
		ctx.globalAlpha = alpha;
		ctx.beginPath();
		ctx.arc(sunX, sunY, radius, 0, TAU);
		ctx.fill();
	}
	ctx.globalAlpha = 1;
	ctx.beginPath();
	ctx.arc(sunX, sunY, 18, 0, TAU);
	ctx.fill();

	// Warm haze gathering at the horizon
	ctx.fillStyle = hazeGradient(ctx);
	ctx.fillRect(0, GROUND_Y - 150, WORLD_WIDTH, 150);

	// Two parallax ridges, the far one slower, then the treeline on the near one
	const farOffset = reduced ? 0 : (timeMs * 0.004) % WORLD_WIDTH;
	const nearOffset = reduced ? 0 : (timeMs * 0.009) % WORLD_WIDTH;
	ctx.fillStyle = RIDGE_FAR;
	ctx.beginPath();
	ridgePath(ctx, FAR_RIDGE, farOffset, WORLD_WIDTH / (FAR_RIDGE.length - 1));
	ctx.fill();
	ctx.fillStyle = RIDGE_NEAR;
	ctx.beginPath();
	ridgePath(ctx, NEAR_RIDGE, nearOffset, WORLD_WIDTH / (NEAR_RIDGE.length - 1));
	ctx.fill();
	drawTreeline(ctx, nearOffset);

	drawBirds(ctx, timeMs, reduced);
}

// --- Clouds ----------------------------------------------------------------------------------

/** Puffs of a paper-cut cloud, left to right, as offsets and radii */
const CLOUD_PUFFS: readonly (readonly [number, number, number])[] = [
	[-34, 5, 11],
	[-20, -2, 15],
	[-2, -7, 18],
	[18, -3, 15],
	[33, 3, 11],
	[44, 7, 7]
];

/** A soft layered cloud; the supplied sprite is used when it exists */
export function drawCloudShape(
	ctx: CanvasRenderingContext2D,
	cloud: CloudShape,
	image: HTMLImageElement | null,
	timeMs: number,
	reduced: boolean
): void {
	ctx.save();
	ctx.globalAlpha = 0.65 + Math.min(0.3, cloud.scale * 0.2);
	if (image) {
		const width = 80 * cloud.scale;
		ctx.drawImage(image, cloud.x - width / 2, cloud.y - width / 4, width, width / 2);
		ctx.restore();
		return;
	}
	ctx.translate(cloud.x, cloud.y + (reduced ? 0 : Math.sin(timeMs / 2600 + cloud.scale * 9) * 1.2));
	ctx.scale(cloud.scale, cloud.scale);

	// Shaded underside first, then the bright body a touch higher
	ctx.fillStyle = CLOUD_SHADOW;
	ctx.beginPath();
	for (const [dx, dy, r] of CLOUD_PUFFS) {
		ctx.moveTo(dx + r, dy + 3);
		ctx.arc(dx, dy + 3, r, 0, TAU);
	}
	ctx.rect(-34, 6, 78, 9);
	ctx.fill();

	ctx.fillStyle = CLOUD;
	ctx.beginPath();
	for (const [dx, dy, r] of CLOUD_PUFFS) {
		ctx.moveTo(dx + r, dy);
		ctx.arc(dx, dy, r, 0, TAU);
	}
	ctx.rect(-34, 3, 78, 8);
	ctx.fill();
	ctx.restore();
}

// --- Ground ----------------------------------------------------------------------------------

/** The mustard ground band: grass at the horizon, stones, a dirt track and a wire fence */
export function drawGroundBand(ctx: CanvasRenderingContext2D): void {
	ctx.fillStyle = MUSTARD;
	ctx.fillRect(-20, GROUND_Y, WORLD_WIDTH + 40, WORLD_HEIGHT - GROUND_Y + 20);

	// A pale dirt track running the width of the field
	ctx.globalAlpha = 0.5;
	ctx.fillStyle = GROUND_LIGHT;
	ctx.fillRect(-20, GROUND_Y + 28, WORLD_WIDTH + 40, 16);
	ctx.globalAlpha = 0.55;
	ctx.strokeStyle = SAND;
	ctx.lineWidth = 2;
	ctx.setLineDash([11, 9]);
	ctx.beginPath();
	ctx.moveTo(-20, GROUND_Y + 36);
	ctx.lineTo(WORLD_WIDTH + 20, GROUND_Y + 36);
	ctx.stroke();
	ctx.setLineDash([]);
	ctx.globalAlpha = 1;

	// Gravel and dry patches
	for (const stone of STONES) {
		ctx.fillStyle = stone.tone > 0.5 ? GROUND_DARK : GROUND_LIGHT;
		ctx.globalAlpha = stone.tone > 0.85 ? 0.75 : 0.4;
		ctx.beginPath();
		ctx.ellipse(stone.x, stone.y, stone.r * 1.7, stone.r, 0, 0, TAU);
		ctx.fill();
	}
	ctx.globalAlpha = 1;

	// Grass strip on the horizon, with tufts leaning over the line
	ctx.fillStyle = KHAKI;
	ctx.fillRect(-20, GROUND_Y, WORLD_WIDTH + 40, 5);
	for (const tuft of TUFTS) {
		ctx.strokeStyle = KHAKI;
		ctx.lineWidth = 1.4;
		ctx.lineCap = 'round';
		ctx.beginPath();
		ctx.moveTo(tuft.x, GROUND_Y + 1);
		ctx.quadraticCurveTo(
			tuft.x + tuft.lean / 2,
			GROUND_Y - tuft.height,
			tuft.x + tuft.lean,
			GROUND_Y - tuft.height - 1
		);
		ctx.stroke();
	}
	ctx.lineCap = 'butt';

	// Low wire fence along the bottom edge
	const fenceY = WORLD_HEIGHT - 7;
	ctx.strokeStyle = 'rgba(17,17,17,0.45)';
	ctx.lineWidth = 1;
	for (let x = 8; x < WORLD_WIDTH; x += 44) {
		ctx.beginPath();
		ctx.moveTo(x, fenceY - 8);
		ctx.lineTo(x, fenceY + 2);
		ctx.stroke();
	}
	for (const dy of [0, -5]) {
		ctx.beginPath();
		ctx.moveTo(-20, fenceY + dy);
		ctx.lineTo(WORLD_WIDTH + 20, fenceY + dy);
		ctx.stroke();
	}

	// Crisp ink horizon line
	ctx.fillStyle = INK;
	ctx.fillRect(-20, GROUND_Y - 1.5, WORLD_WIDTH + 40, 3);

	// A tiny silt shadow where the ground meets the bottom edge keeps the band grounded
	ctx.globalAlpha = 0.12;
	ctx.fillStyle = INK;
	ctx.fillRect(-20, WORLD_HEIGHT - 3, WORLD_WIDTH + 40, 3);
	ctx.globalAlpha = 1;
}
