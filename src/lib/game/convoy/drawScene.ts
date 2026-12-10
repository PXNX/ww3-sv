/*
 * Canvas drawing for Convoy Runner, shared by the live playfield and the share card. A moonlit
 * night strait: layered swell with parallax, moon glitter, surf along the banks and a lighthouse
 * sweeping its beam over the water. Every craft is a little poster ship with ink outlines, cargo
 * and running lights; submarine escorts ping sonar and leave bubble trails, and a hit blooms
 * underwater like a depth charge. All idle motion stops under reduced motion.
 */
import { explosionFrames, loadImage, spriteSrc } from '#lib/theme/sprites.js';
import {
	DRONE_WARNING_AHEAD,
	FIELD_HEIGHT,
	FIELD_WIDTH,
	ITEM_SIZE,
	LANE_COUNT,
	SIDE_MARGIN,
	SHIPS,
	SPAWN_AHEAD,
	VIEW_AHEAD
} from './constants';
import { droneArrival, shoreInsetLanes, type Obstacle, type RunnerState } from './runnerStep';

const INK = '#111111';
const PAPER = '#ffffff';
const SAND = '#b6a878';
const DUNE = '#998b60';
const KHAKI = '#7c8c5c';
const WATER_DEEP = '#061624';
const WATER_MID = '#0b2438';
const WATER_NEAR = '#10314a';
const LANE_LINE = '#4d90b8';
const TIE_RED = '#e5484d';
const SKY = '#aeb4be';
const MUSTARD = '#ddb93c';
const EXPLOSION_YELLOW = '#f5c83a';
const OIL = '#20262e';
const SLATE = '#6a7c9b';
const FOAM = '#d8ecf7';
const LIGHT_GREEN = '#4ade80';
const MOON = '#f3ecc8';

/** Deterministic scatter, so scenery keeps its shape between frames */
function hash01(n: number): number {
	const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return v - Math.floor(v);
}

export interface ConvoySprites {
	tanker: HTMLImageElement | null;
	submarine: HTMLImageElement | null;
	mine: HTMLImageElement | null;
	explosion: HTMLImageElement | null;
}

let sprites: ConvoySprites = { tanker: null, submarine: null, mine: null, explosion: null };
let loading: Promise<ConvoySprites> | undefined;

/** Loads the sprites once; drawing works with shape fallbacks until they arrive */
export function loadConvoySprites(): Promise<ConvoySprites> {
	loading ??= Promise.all([
		loadImage(spriteSrc('tankerTop')),
		loadImage(spriteSrc('submarine')),
		loadImage(spriteSrc('mine')),
		loadImage(explosionFrames()[0])
	]).then(([tanker, submarine, mine, explosion]) => {
		sprites = { tanker, submarine, mine, explosion };
		return sprites;
	});
	return loading;
}

/** A short-lived visual effect, positioned in world units */
export interface ConvoyEffect {
	kind: 'explosion' | 'shield' | 'sparkle' | 'splash';
	x: number;
	y: number;
	ageMs: number;
	durationMs: number;
}

export interface SceneOptions {
	/** Size of the drawing area in canvas units (CSS pixels on the live canvas) */
	width: number;
	height: number;
	/** Extra scroll since the last logic step, for smooth motion between steps */
	scrollAhead?: number;
	effects?: readonly ConvoyEffect[];
	shakeMs?: number;
	reducedMotion?: boolean;
	/** Wall-clock time for idle animation such as blinking markers */
	timeMs?: number;
}

/**
 * How the field maps onto a drawing area of any shape. The lanes fit the narrower side and stay
 * centered; spare room shows more banks sideways, or more strait above and below the tanker.
 */
export interface ConvoyView {
	/** Canvas units per world unit */
	unit: number;
	/** Canvas x of the field's left edge; the banks carry on past both edges */
	left: number;
	/** Canvas y of the tanker's center */
	tankerY: number;
	/** World units visible ahead of and behind the tanker */
	ahead: number;
	behind: number;
}

/** Spare height may show this much more strait ahead; beyond it patterns have not spawned yet */
const MAX_EXTRA_AHEAD = SPAWN_AHEAD - VIEW_AHEAD - 0.5;

export function convoyView(width: number, height: number): ConvoyView {
	const unit = Math.min(width / FIELD_WIDTH, height / FIELD_HEIGHT);
	// Spare height is split evenly, so the tanker sits where it would in a centered field
	const spare = height / unit - FIELD_HEIGHT;
	const ahead = VIEW_AHEAD + Math.min(spare / 2, MAX_EXTRA_AHEAD);
	return {
		unit,
		left: (width - FIELD_WIDTH * unit) / 2,
		tankerY: ahead * unit,
		ahead,
		behind: height / unit - ahead
	};
}

/** Draws the whole field for a runner state into the rectangle (0, 0, width, height) */
export function drawScene(
	context: CanvasRenderingContext2D,
	runner: RunnerState,
	{
		width,
		height,
		scrollAhead = 0,
		effects = [],
		shakeMs = 0,
		reducedMotion = false,
		timeMs = 0
	}: SceneOptions
) {
	const view = convoyView(width, height);
	const { unit, left, tankerY } = view;
	const distance = runner.distance + scrollAhead;
	const line = Math.max(2, unit * 0.045);
	const toX = (lane: number) => left + (SIDE_MARGIN + 0.5 + lane) * unit;
	const toY = (y: number) => tankerY - (y - distance) * unit;

	context.save();
	context.lineJoin = 'round';
	context.lineCap = 'round';

	if (shakeMs > 0 && !reducedMotion) {
		const strength = (shakeMs / 280) * unit * 0.08;
		context.translate(Math.sin(timeMs * 0.09) * strength, Math.cos(timeMs * 0.11) * strength);
	}

	drawWater(context, view, width, height, distance, line, timeMs, reducedMotion);

	// Both banks at their current width; the lighthouse beams only fall on the water
	const inset = shoreInsetLanes(runner);
	const leftBank = left + (SIDE_MARGIN + inset.left) * unit;
	const rightBank = left + (FIELD_WIDTH - SIDE_MARGIN - inset.right) * unit;
	drawShallows(context, leftBank, rightBank, unit, height);
	const lighthouses = lighthouseSpots(view, width, height, distance, leftBank, rightBank);
	drawLighthouseBeams(
		context,
		lighthouses,
		timeMs,
		reducedMotion,
		leftBank,
		rightBank,
		width,
		height
	);

	// Obstacles, far ones first so nearer ones overlap them
	const visible = runner.obstacles
		.filter((obstacle) => obstacle.y - distance < view.ahead + DRONE_WARNING_AHEAD + 1)
		.sort((a, b) => b.y - a.y);
	// Drone warnings pin to the top of the regular field, below the HUD over any extra strait
	const topY = Math.max(line * 2, tankerY - VIEW_AHEAD * unit);
	for (const obstacle of visible) {
		const ahead = obstacle.y - distance;
		drawObstacle(context, obstacle, toX(obstacle.x), toY(obstacle.y), ahead, unit, line, {
			timeMs,
			reducedMotion,
			topY
		});
	}

	drawTanker(context, runner, toX(runner.x), tankerY, unit, line, reducedMotion, timeMs);

	for (const effect of effects) {
		drawEffect(context, effect, toX(effect.x), toY(effect.y), unit, line);
	}

	// Drawn last so a narrowing bank visibly reclaims anything still sitting on it
	drawShoreBanks(context, view, width, height, distance, line, leftBank, rightBank, lighthouses);

	context.restore();

	// A red rim flash sells a hit without moving anything; reduced motion keeps a soft tint
	if (shakeMs > 0) {
		const k = Math.min(1, shakeMs / 280);
		const rim = context.createRadialGradient(
			width / 2,
			height / 2,
			Math.min(width, height) * 0.3,
			width / 2,
			height / 2,
			Math.max(width, height) * 0.75
		);
		rim.addColorStop(0, 'rgba(229, 72, 77, 0)');
		rim.addColorStop(1, `rgba(229, 72, 77, ${(reducedMotion ? 0.12 : 0.3) * k})`);
		context.fillStyle = rim;
		context.fillRect(0, 0, width, height);
	}
}

/* ------------------------------------------------------------------------------ water */

function drawWater(
	context: CanvasRenderingContext2D,
	{ unit, left, tankerY, ahead, behind }: ConvoyView,
	width: number,
	height: number,
	distance: number,
	line: number,
	timeMs: number,
	reducedMotion: boolean
) {
	// One unit of overdraw on every side, so the screen shake never bares the edges
	const depth = context.createLinearGradient(0, -unit, 0, height + unit);
	depth.addColorStop(0, WATER_DEEP);
	depth.addColorStop(0.55, WATER_MID);
	depth.addColorStop(1, WATER_NEAR);
	context.fillStyle = depth;
	context.fillRect(-unit, -unit, width + 2 * unit, height + 2 * unit);

	drawMoonlight(context, width, height, unit, timeMs, reducedMotion);

	// Three layers of swell at different speeds: the far ones slow and faint, the near ones crisp
	const layers = [
		{ spacing: 1.45, speed: 0.32, amp: 0.05, alpha: 0.05, wave: 1.9 },
		{ spacing: 0.95, speed: 0.62, amp: 0.08, alpha: 0.07, wave: 1.3 },
		{ spacing: 0.6, speed: 1, amp: 0.11, alpha: 0.09, wave: 0.9 }
	];
	context.lineWidth = Math.max(1, line * 0.75);
	for (const layer of layers) {
		const scroll = distance * layer.speed;
		const offset = ((scroll % layer.spacing) + layer.spacing) % layer.spacing;
		context.strokeStyle = `rgba(159, 208, 239, ${layer.alpha})`;
		context.beginPath();
		for (let y = -unit + offset * unit; y < height + unit; y += layer.spacing * unit) {
			const row = Math.round((y + scroll * unit) / (layer.spacing * unit));
			const phase = reducedMotion ? row * 1.7 : row * 1.7 + timeMs / 1600;
			for (let x = -unit; x <= width + unit; x += unit * 0.35) {
				const yy = y + Math.sin(x / (unit * layer.wave) + phase) * layer.amp * unit;
				if (x <= -unit) context.moveTo(x, yy);
				else context.lineTo(x, yy);
			}
		}
		context.stroke();
	}

	// Short wave marks between the swells
	context.strokeStyle = 'rgba(143, 203, 235, 0.35)';
	context.lineWidth = Math.max(1, line * 0.6);
	const spacing = 0.7;
	const first = Math.floor((distance - behind) / spacing) - 1;
	const last = Math.ceil((distance + ahead) / spacing) + 1;
	const right = left + (FIELD_WIDTH - SIDE_MARGIN) * unit;
	for (let row = first; row <= last; row++) {
		const y = tankerY - (row * spacing - distance) * unit;
		const shift = (row % 2 === 0 ? 0.35 : 0.85) * unit;
		for (let x = left + SIDE_MARGIN * unit + shift; x < right; x += 1.1 * unit) {
			context.beginPath();
			context.arc(x, y, unit * 0.09, Math.PI * 0.15, Math.PI * 0.85);
			context.stroke();
		}
	}

	// Dashed lane dividers
	context.strokeStyle = LANE_LINE;
	context.globalAlpha = 0.55;
	context.lineWidth = line * 1.1;
	context.setLineDash([unit * 0.35, unit * 0.35]);
	context.lineDashOffset = -((distance * unit) % (unit * 0.7));
	for (let lane = 1; lane < LANE_COUNT; lane++) {
		const x = left + (SIDE_MARGIN + lane) * unit;
		context.beginPath();
		context.moveTo(x, -unit);
		context.lineTo(x, height + unit);
		context.stroke();
	}
	context.setLineDash([]);
	context.globalAlpha = 1;
}

/** A soft moon glow with a glitter path of short dashes, all in screen space */
function drawMoonlight(
	context: CanvasRenderingContext2D,
	width: number,
	height: number,
	unit: number,
	timeMs: number,
	reducedMotion: boolean
) {
	const moonX = width * 0.74;
	const moonY = height * 0.14;
	const glow = context.createRadialGradient(
		moonX,
		moonY,
		unit * 0.2,
		moonX,
		moonY,
		Math.max(width, height) * 0.55
	);
	glow.addColorStop(0, 'rgba(243, 236, 200, 0.15)');
	glow.addColorStop(0.4, 'rgba(243, 236, 200, 0.05)');
	glow.addColorStop(1, 'rgba(243, 236, 200, 0)');
	context.fillStyle = glow;
	context.fillRect(-unit, -unit, width + 2 * unit, height + 2 * unit);

	context.fillStyle = MOON;
	const rows = Math.max(10, Math.ceil((height - moonY) / (unit * 0.3)));
	for (let i = 0; i < rows; i++) {
		const t = i / rows;
		const y = moonY + t * (height - moonY);
		const spread = unit * (0.2 + t * 0.9);
		const w = unit * (0.05 + hash01(i * 3.7) * (0.1 + t * 0.12));
		const x = moonX + (hash01(i * 1.7) - 0.5) * spread * 2;
		const twinkle = reducedMotion ? 0.6 : 0.5 + 0.5 * Math.sin(timeMs / 520 + i * 1.9);
		context.globalAlpha = (0.26 - t * 0.15) * (0.4 + 0.6 * twinkle);
		context.fillRect(x - w / 2, y, w, Math.max(1, unit * 0.018));
	}
	context.globalAlpha = 1;
}

/* ------------------------------------------------------------------------------ banks */

interface LighthouseSpot {
	x: number;
	y: number;
	size: number;
	onLeft: boolean;
}

const LIGHTHOUSE_SPACING = 37;

/** Lighthouses sit on the sand at fixed points along the strait, one every stretch */
function lighthouseSpots(
	{ unit, tankerY, ahead, behind }: ConvoyView,
	width: number,
	height: number,
	distance: number,
	leftBank: number,
	rightBank: number
): LighthouseSpot[] {
	const spots: LighthouseSpot[] = [];
	const first = Math.floor((distance - behind) / LIGHTHOUSE_SPACING) - 1;
	const last = Math.ceil((distance + ahead) / LIGHTHOUSE_SPACING) + 1;
	for (let index = first; index <= last; index++) {
		const y = tankerY - (index * LIGHTHOUSE_SPACING + LIGHTHOUSE_SPACING / 2 - distance) * unit;
		if (y < -unit * 3 || y > height + unit * 3) continue;
		const onLeft = ((index % 2) + 2) % 2 === 0;
		const edge = onLeft ? leftBank : rightBank;
		const bankWidth = onLeft ? leftBank + unit : width + unit - rightBank;
		const size = Math.min(unit * 0.16, Math.max(unit * 0.06, bankWidth * 0.4));
		spots.push({ x: onLeft ? edge - size * 0.9 : edge + size * 0.9, y, size, onLeft });
	}
	return spots;
}

/** Two slow wedges of lamplight, clipped to the open water so the sand stays dark */
function drawLighthouseBeams(
	context: CanvasRenderingContext2D,
	spots: readonly LighthouseSpot[],
	timeMs: number,
	reducedMotion: boolean,
	leftBank: number,
	rightBank: number,
	width: number,
	height: number
) {
	if (spots.length === 0) return;
	context.save();
	context.beginPath();
	context.rect(leftBank, -1, rightBank - leftBank, height + 2);
	context.clip();
	for (const spot of spots) {
		const sweep = reducedMotion
			? (spot.onLeft ? 0 : Math.PI) - 0.4
			: timeMs / 2400 + (spot.onLeft ? 0 : Math.PI);
		for (const offset of [0, Math.PI]) {
			const angle = sweep + offset;
			const length = spot.size * 11;
			const spread = 0.14;
			const tipX = spot.x + Math.cos(angle) * length;
			const tipY = spot.y + Math.sin(angle) * length;
			const beam = context.createLinearGradient(spot.x, spot.y, tipX, tipY);
			beam.addColorStop(0, 'rgba(245, 200, 58, 0.16)');
			beam.addColorStop(1, 'rgba(245, 200, 58, 0)');
			context.fillStyle = beam;
			context.beginPath();
			context.moveTo(spot.x, spot.y);
			context.lineTo(
				spot.x + Math.cos(angle - spread) * length,
				spot.y + Math.sin(angle - spread) * length
			);
			context.lineTo(
				spot.x + Math.cos(angle + spread) * length,
				spot.y + Math.sin(angle + spread) * length
			);
			context.closePath();
			context.fill();
		}
	}
	context.restore();
}

function drawLighthouseTower(
	context: CanvasRenderingContext2D,
	spot: LighthouseSpot,
	line: number
) {
	const { x, y, size } = spot;
	// A rock, then the tower read from above as bold painted rings around the lamp
	context.beginPath();
	context.ellipse(x, y + size * 0.15, size * 1.05, size * 0.8, 0, 0, Math.PI * 2);
	outlined(context, SLATE, line * 0.8);
	context.beginPath();
	context.arc(x, y, size * 0.66, 0, Math.PI * 2);
	outlined(context, PAPER, line * 0.7);
	context.beginPath();
	context.arc(x, y, size * 0.45, 0, Math.PI * 2);
	outlined(context, TIE_RED, line * 0.6);
	context.beginPath();
	context.arc(x, y, size * 0.26, 0, Math.PI * 2);
	outlined(context, MUSTARD, line * 0.5);
	context.beginPath();
	context.arc(x, y, size * 0.12, 0, Math.PI * 2);
	context.fillStyle = EXPLOSION_YELLOW;
	context.fill();
}

/** Two faint bands of shallower water hugging each bank, under everything that floats */
function drawShallows(
	context: CanvasRenderingContext2D,
	leftBank: number,
	rightBank: number,
	unit: number,
	height: number
) {
	context.fillStyle = 'rgba(110, 180, 210, 0.08)';
	context.fillRect(leftBank, -unit, unit * 0.4, height + 2 * unit);
	context.fillRect(rightBank - unit * 0.4, -unit, unit * 0.4, height + 2 * unit);
	context.fillStyle = 'rgba(110, 180, 210, 0.1)';
	context.fillRect(leftBank, -unit, unit * 0.16, height + 2 * unit);
	context.fillRect(rightBank - unit * 0.16, -unit, unit * 0.16, height + 2 * unit);
}

/**
 * Sandy banks on both sides, wider while the shore has narrowed in around a squeeze. They reach
 * the canvas edges, with dune ripples scrolling along wherever the screen is wider than the field;
 * surf foams against the waterline and lighthouses stand on the sand.
 */
function drawShoreBanks(
	context: CanvasRenderingContext2D,
	{ unit, left, tankerY, ahead, behind }: ConvoyView,
	width: number,
	height: number,
	distance: number,
	line: number,
	leftBank: number,
	rightBank: number,
	lighthouses: readonly LighthouseSpot[]
) {
	context.fillStyle = SAND;
	context.fillRect(-unit, -unit, leftBank + unit, height + 2 * unit);
	context.fillRect(rightBank, -unit, width + unit - rightBank, height + 2 * unit);

	if (left > unit * 0.5) {
		const fieldRight = left + FIELD_WIDTH * unit;
		const spacing = 0.9;
		context.strokeStyle = DUNE;
		context.lineWidth = line * 1.2;
		const first = Math.floor((distance - behind) / spacing) - 1;
		const last = Math.ceil((distance + ahead) / spacing) + 1;
		for (let row = first; row <= last; row++) {
			const y = tankerY - (row * spacing - distance) * unit;
			const shift = (row % 2 === 0 ? 0.5 : 1.1) * unit;
			for (let offset = shift; offset < left + unit; offset += 1.2 * unit) {
				for (const x of [left - offset, fieldRight + offset]) {
					context.beginPath();
					context.arc(x, y, unit * 0.18, Math.PI * 1.15, Math.PI * 1.85);
					context.stroke();
				}
			}
		}
	}

	for (const spot of lighthouses) drawLighthouseTower(context, spot, line);

	// Surf scallops against the shoreline, scrolling with the water
	drawSurf(context, leftBank, -1, { tankerY, ahead, behind }, distance, unit, line);
	drawSurf(context, rightBank, 1, { tankerY, ahead, behind }, distance, unit, line);

	context.strokeStyle = INK;
	context.lineWidth = line * 1.5;
	context.beginPath();
	context.moveTo(leftBank, -unit);
	context.lineTo(leftBank, height + unit);
	context.moveTo(rightBank, -unit);
	context.lineTo(rightBank, height + unit);
	context.stroke();
}

/** Little foam arcs breaking against a bank edge */
function drawSurf(
	context: CanvasRenderingContext2D,
	x: number,
	side: -1 | 1,
	{ tankerY, ahead, behind }: Pick<ConvoyView, 'tankerY' | 'ahead' | 'behind'>,
	distance: number,
	unit: number,
	line: number
) {
	const spacing = 0.34;
	const first = Math.floor((distance - behind) / spacing) - 1;
	const last = Math.ceil((distance + ahead) / spacing) + 1;
	context.strokeStyle = 'rgba(216, 236, 247, 0.38)';
	context.lineWidth = Math.max(1, line * 0.55);
	context.beginPath();
	for (let row = first; row <= last; row++) {
		const y = tankerY - (row * spacing - distance) * unit;
		const radius = unit * (0.05 + (((row % 3) + 3) % 3) * 0.015);
		if (side < 0) {
			context.moveTo(x, y - radius);
			context.arc(x, y, radius, -Math.PI / 2, Math.PI / 2);
		} else {
			context.moveTo(x, y + radius);
			context.arc(x, y, radius, Math.PI / 2, Math.PI * 1.5);
		}
	}
	context.stroke();
}

/* ------------------------------------------------------------------------------ convoy ships */

/** Fills the current path and inks its outline */
function outlined(context: CanvasRenderingContext2D, fill: string, line: number) {
	context.fillStyle = fill;
	context.fill();
	context.strokeStyle = INK;
	context.lineWidth = line;
	context.stroke();
}

/** Draws an image centered at (x, y), optionally rotated, keeping its aspect ratio */
function drawSprite(
	context: CanvasRenderingContext2D,
	image: HTMLImageElement,
	x: number,
	y: number,
	width: number,
	rotation = 0
) {
	const height = width * (image.naturalHeight / image.naturalWidth || 1);
	context.save();
	context.translate(x, y);
	context.rotate(rotation);
	context.drawImage(image, -width / 2, -height / 2, width, height);
	context.restore();
}

function hullPath(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	halfW: number,
	halfL: number
) {
	context.beginPath();
	context.moveTo(x, y - halfL);
	context.quadraticCurveTo(x + halfW, y - halfL * 0.7, x + halfW, y - halfL * 0.15);
	context.lineTo(x + halfW, y + halfL * 0.8);
	context.quadraticCurveTo(x + halfW, y + halfL, x + halfW * 0.65, y + halfL);
	context.lineTo(x - halfW * 0.65, y + halfL);
	context.quadraticCurveTo(x - halfW, y + halfL, x - halfW, y + halfL * 0.8);
	context.lineTo(x - halfW, y - halfL * 0.15);
	context.quadraticCurveTo(x - halfW, y - halfL * 0.7, x, y - halfL);
	context.closePath();
}

function deckPath(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	halfW: number,
	halfL: number
) {
	context.beginPath();
	context.moveTo(x, y - halfL);
	context.quadraticCurveTo(x + halfW, y - halfL * 0.68, x + halfW, y - halfL * 0.1);
	context.lineTo(x + halfW, y + halfL * 0.78);
	context.quadraticCurveTo(x + halfW, y + halfL * 0.92, x + halfW * 0.5, y + halfL * 0.92);
	context.lineTo(x - halfW * 0.5, y + halfL * 0.92);
	context.quadraticCurveTo(x - halfW, y + halfL * 0.92, x - halfW, y + halfL * 0.78);
	context.lineTo(x - halfW, y - halfL * 0.1);
	context.quadraticCurveTo(x - halfW, y - halfL * 0.68, x, y - halfL);
	context.closePath();
}

/** A soft dot of light: a wide halo under a solid core */
function lamp(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
	color: string
) {
	context.save();
	context.globalAlpha = 0.2;
	context.fillStyle = color;
	context.beginPath();
	context.arc(x, y, radius * 2.6, 0, Math.PI * 2);
	context.fill();
	context.globalAlpha = 1;
	context.fillStyle = color;
	context.beginPath();
	context.arc(x, y, radius, 0, Math.PI * 2);
	context.fill();
	context.restore();
}

/** Red port, green starboard and a white mast light, as every ship at night carries */
function drawRunningLights(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	halfW: number,
	halfL: number,
	unit: number,
	timeMs: number,
	reducedMotion: boolean
) {
	const blink = reducedMotion || Math.floor(timeMs / 700) % 2 === 0;
	lamp(context, x - halfW, y - halfL * 0.08, unit * 0.035, TIE_RED);
	lamp(context, x + halfW, y - halfL * 0.08, unit * 0.035, LIGHT_GREEN);
	lamp(context, x, y + halfL * 0.38, unit * 0.04, blink ? PAPER : '#8a8a8a');
}

/** Foam spreading behind the stern, and the churn right under it */
function drawWake(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	halfW: number,
	halfL: number,
	unit: number,
	line: number,
	reducedMotion: boolean,
	timeMs: number
) {
	const sway = reducedMotion ? 0 : Math.sin(timeMs / 420) * unit * 0.02;
	context.save();
	context.lineWidth = Math.max(1, line * 0.7);
	context.strokeStyle = FOAM;
	for (let i = 0; i < 5; i++) {
		const t = i / 5;
		const yy = y + halfL + unit * (0.1 + t * 1.25);
		const spread = halfW * (0.7 + t * 2.4);
		context.globalAlpha = 0.4 * (1 - t) + 0.05;
		context.beginPath();
		context.moveTo(x - spread, yy + sway * t);
		context.quadraticCurveTo(x, yy - unit * 0.08, x + spread, yy + sway * t);
		context.stroke();
	}
	context.globalAlpha = 0.5;
	context.fillStyle = FOAM;
	context.beginPath();
	context.ellipse(x, y + halfL + unit * 0.06, halfW * 0.9, unit * 0.09, 0, 0, Math.PI * 2);
	context.fill();
	context.restore();
}

function drawTanker(
	context: CanvasRenderingContext2D,
	runner: RunnerState,
	x: number,
	y: number,
	unit: number,
	line: number,
	reducedMotion: boolean,
	timeMs: number
) {
	const flickering = runner.invulnerableMs > 0;
	// Flicker by skipping alternate frames; with reduced motion it just turns see-through
	if (flickering && !reducedMotion && Math.floor(runner.invulnerableMs / 90) % 2 === 1) return;

	context.save();
	if (flickering && reducedMotion) context.globalAlpha = 0.5;

	const halfW = SHIPS[runner.ship].halfWidth * unit;
	const halfL = halfW * (runner.ship === 'tug' ? 2.1 : runner.ship === 'corvette' ? 3.05 : 2.25);

	drawWake(context, x, y, halfW, halfL, unit, line, reducedMotion, timeMs);

	if (runner.escort)
		drawEscortSub(context, x + unit * 0.42, y + unit * 0.8, unit, line, timeMs, reducedMotion);

	if (runner.ship === 'corvette')
		drawCorvette(context, x, y, halfW, halfL, line, reducedMotion, timeMs);
	else if (runner.ship === 'tug') drawTug(context, x, y, halfW, halfL, line);
	else drawOilTanker(context, x, y, halfW, halfL, line);

	drawRunningLights(context, x, y, halfW, halfL, unit, timeMs, reducedMotion);

	// While invulnerable, a dashed halo marks the grace period
	if (flickering) {
		context.beginPath();
		context.ellipse(x, y, halfW * 1.9, halfL * 1.15, 0, 0, Math.PI * 2);
		context.strokeStyle = `rgba(255, 255, 255, ${
			reducedMotion ? 0.55 : 0.35 + 0.25 * Math.sin(timeMs / 90)
		})`;
		context.lineWidth = line * 1.1;
		context.setLineDash([unit * 0.12, unit * 0.09]);
		context.stroke();
		context.setLineDash([]);
	}
	context.restore();
}

/** The tanker: a long oil carrier with deck tanks, a manifold and its bridge aft */
function drawOilTanker(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	halfW: number,
	halfL: number,
	line: number
) {
	hullPath(context, x, y, halfW, halfL);
	outlined(context, '#37424e', line);
	deckPath(context, x, y, halfW * 0.72, halfL * 0.9);
	outlined(context, '#55636f', line * 0.65);

	// Cargo tanks down the middle, each with a red hatch
	for (let i = 0; i < 3; i++) {
		const cy = y + halfL * (-0.38 + i * 0.33);
		context.beginPath();
		context.arc(x, cy, halfW * 0.36, 0, Math.PI * 2);
		outlined(context, '#cfd8e0', line * 0.55);
		context.beginPath();
		context.arc(x, cy, halfW * 0.15, 0, Math.PI * 2);
		context.fillStyle = TIE_RED;
		context.fill();
	}

	// Manifold pipes along both rails
	context.strokeStyle = MUSTARD;
	context.lineWidth = Math.max(1, line * 0.45);
	for (const side of [-1, 1]) {
		context.beginPath();
		context.moveTo(x + side * halfW * 0.55, y - halfL * 0.52);
		context.lineTo(x + side * halfW * 0.55, y + halfL * 0.3);
		context.stroke();
	}

	// Bridge, windows and funnel at the stern
	context.beginPath();
	context.roundRect(x - halfW * 0.55, y + halfL * 0.62, halfW * 1.1, halfL * 0.26, halfW * 0.12);
	outlined(context, PAPER, line * 0.55);
	context.fillStyle = '#0ea5e9';
	context.fillRect(x - halfW * 0.36, y + halfL * 0.68, halfW * 0.72, halfL * 0.06);
	context.beginPath();
	context.roundRect(x - halfW * 0.2, y + halfL * 0.44, halfW * 0.4, halfL * 0.12, halfW * 0.1);
	outlined(context, TIE_RED, line * 0.45);

	// Bow anchor winch
	context.beginPath();
	context.arc(x, y - halfL * 0.62, halfW * 0.22, 0, Math.PI * 2);
	outlined(context, SLATE, line * 0.45);
}

/** The corvette: a slim grey escort with a bow turret and a turning radar */
function drawCorvette(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	halfW: number,
	halfL: number,
	line: number,
	reducedMotion: boolean,
	timeMs: number
) {
	hullPath(context, x, y, halfW, halfL);
	outlined(context, '#4b5a70', line);
	deckPath(context, x, y, halfW * 0.7, halfL * 0.9);
	outlined(context, '#7d8fa6', line * 0.6);

	// Bow turret with its barrel
	context.beginPath();
	context.arc(x, y - halfL * 0.32, halfW * 0.6, 0, Math.PI * 2);
	outlined(context, '#39485c', line * 0.6);
	context.strokeStyle = INK;
	context.lineWidth = line * 1.1;
	context.beginPath();
	context.moveTo(x, y - halfL * 0.32);
	context.lineTo(x, y - halfL * 0.85);
	context.stroke();

	// Bridge and funnel
	context.beginPath();
	context.roundRect(x - halfW * 0.5, y + halfL * 0.16, halfW, halfL * 0.22, halfW * 0.14);
	outlined(context, PAPER, line * 0.5);
	context.fillStyle = '#0ea5e9';
	context.fillRect(x - halfW * 0.32, y + halfL * 0.21, halfW * 0.64, halfL * 0.05);
	context.beginPath();
	context.roundRect(x - halfW * 0.16, y + halfL * 0.02, halfW * 0.32, halfL * 0.1, halfW * 0.08);
	outlined(context, TIE_RED, line * 0.4);

	// A radar sweep, still under reduced motion
	const sweep = reducedMotion ? 0.6 : timeMs / 500;
	context.strokeStyle = PAPER;
	context.lineWidth = Math.max(1, line * 0.5);
	context.beginPath();
	context.arc(x, y + halfL * 0.05, halfW * 0.55, sweep, sweep + 0.8);
	context.stroke();
	context.beginPath();
	context.arc(x, y + halfL * 0.05, halfW * 0.08, 0, Math.PI * 2);
	context.fillStyle = PAPER;
	context.fill();
}

/** The tug: a stubby little harbour boat with tyre fenders and a tow hook */
function drawTug(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	halfW: number,
	halfL: number,
	line: number
) {
	hullPath(context, x, y, halfW, halfL);
	outlined(context, '#a34a1f', line);
	deckPath(context, x, y, halfW * 0.7, halfL * 0.85);
	outlined(context, '#d98b4a', line * 0.6);

	// Tyres along the rails
	for (let i = 0; i < 3; i++) {
		const cy = y - halfL * 0.35 + i * halfL * 0.32;
		for (const side of [-1, 1]) {
			context.beginPath();
			context.arc(x + side * halfW, cy, halfW * 0.2, 0, Math.PI * 2);
			outlined(context, INK, line * 0.35);
		}
	}

	// Wheelhouse with big windows, and the tow hook aft
	context.beginPath();
	context.roundRect(x - halfW * 0.55, y - halfL * 0.12, halfW * 1.1, halfL * 0.34, halfW * 0.14);
	outlined(context, PAPER, line * 0.55);
	context.fillStyle = '#0ea5e9';
	context.fillRect(x - halfW * 0.38, y - halfL * 0.04, halfW * 0.76, halfL * 0.08);
	context.beginPath();
	context.arc(x, y + halfL * 0.72, halfW * 0.22, Math.PI * 0.2, Math.PI * 0.8);
	context.strokeStyle = INK;
	context.lineWidth = line * 0.8;
	context.stroke();
}

/** The escort submarine: hull, sail, periscope, bubble trail and a sonar ping */
function drawEscortSub(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	unit: number,
	line: number,
	timeMs: number,
	reducedMotion: boolean
) {
	const halfW = unit * 0.13;
	const halfL = unit * 0.3;
	const period = 2400;
	const phase = reducedMotion ? 0.5 : (timeMs % period) / period;
	const rings = reducedMotion ? [0.5] : [phase, (phase + 0.5) % 1];

	context.save();
	// Sonar pings spreading from the periscope
	context.lineWidth = Math.max(1, line * 0.6);
	for (const ring of rings) {
		context.beginPath();
		context.arc(x, y, unit * (0.3 + ring * 1.15), 0, Math.PI * 2);
		context.strokeStyle = `rgba(79, 168, 216, ${0.32 * (1 - ring)})`;
		context.stroke();
	}

	// A bubble trail behind the propeller
	context.fillStyle = FOAM;
	for (let i = 1; i <= 4; i++) {
		context.globalAlpha = 0.5 - i * 0.1;
		context.beginPath();
		context.arc(
			x + Math.sin(i * 2.1) * halfW * 0.5,
			y + halfL + i * unit * 0.1,
			unit * 0.018,
			0,
			Math.PI * 2
		);
		context.fill();
	}
	context.globalAlpha = 1;

	// Hull and deck line
	context.beginPath();
	context.ellipse(x, y, halfW, halfL, 0, 0, Math.PI * 2);
	outlined(context, '#2b3440', line * 0.75);
	context.beginPath();
	context.ellipse(x, y, halfW * 0.55, halfL * 0.8, 0, 0, Math.PI * 2);
	context.strokeStyle = SLATE;
	context.lineWidth = Math.max(1, line * 0.4);
	context.stroke();

	// Sail
	context.beginPath();
	context.roundRect(x - halfW * 0.42, y - halfL * 0.1, halfW * 0.84, halfL * 0.46, halfW * 0.3);
	outlined(context, MUSTARD, line * 0.5);

	// Periscope with its own tiny wake ring
	context.strokeStyle = INK;
	context.lineWidth = Math.max(1, line * 0.6);
	context.beginPath();
	context.moveTo(x, y - halfL * 0.1);
	context.lineTo(x, y - halfL * 0.8);
	context.stroke();
	context.beginPath();
	context.arc(x, y - halfL * 0.85, halfW * 0.24, 0, Math.PI * 2);
	outlined(context, MUSTARD, line * 0.4);
	context.beginPath();
	context.ellipse(x, y - halfL * 0.85, halfW * 0.55, halfW * 0.3, 0, 0, Math.PI * 2);
	context.strokeStyle = 'rgba(216, 236, 247, 0.65)';
	context.lineWidth = Math.max(1, line * 0.35);
	context.stroke();
	context.restore();
}

/* ------------------------------------------------------------------------------ obstacles */

function drawObstacle(
	context: CanvasRenderingContext2D,
	obstacle: Obstacle,
	x: number,
	y: number,
	ahead: number,
	unit: number,
	line: number,
	{ timeMs, reducedMotion, topY }: { timeMs: number; reducedMotion: boolean; topY: number }
) {
	const size = ITEM_SIZE[obstacle.kind];
	switch (obstacle.kind) {
		case 'mine': {
			const bob = reducedMotion ? 0 : Math.sin(timeMs / 400 + obstacle.id) * 0.12;
			const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(timeMs / 300 + obstacle.id);
			context.beginPath();
			context.arc(x, y, size.halfWidth * unit * (1.1 + pulse * 0.25), 0, Math.PI * 2);
			context.strokeStyle = `rgba(229, 72, 77, ${0.2 + pulse * 0.25})`;
			context.lineWidth = line;
			context.stroke();
			if (sprites.mine) drawSprite(context, sprites.mine, x, y, size.halfWidth * 2.2 * unit, bob);
			else {
				context.beginPath();
				context.arc(x, y, size.halfWidth * unit, 0, Math.PI * 2);
				outlined(context, TIE_RED, line);
			}
			break;
		}
		case 'gunboat':
			drawGunboat(context, x, y, unit, line, timeMs, reducedMotion);
			break;
		case 'drone':
			drawDrone(context, x, y, ahead, unit, line, { timeMs, reducedMotion, topY });
			break;
		case 'slick':
			drawSlick(context, obstacle.id, x, y, unit, line);
			break;
		case 'barrel':
			drawBarrel(context, x, y, unit, line, timeMs, reducedMotion);
			break;
		case 'escort':
			drawEscortPickup(context, x, y, unit, line, timeMs, reducedMotion);
			break;
	}
}

/** The mascot's gunboat: a small khaki boat heading down the strait, bow towards the tanker */
function drawGunboat(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	unit: number,
	line: number,
	timeMs: number,
	reducedMotion: boolean
) {
	const w = ITEM_SIZE.gunboat.halfWidth * unit;
	const h = ITEM_SIZE.gunboat.halfLength * unit;

	// Its wake trails above it: it is heading down the strait towards the tanker
	context.strokeStyle = 'rgba(216, 236, 247, 0.4)';
	context.lineWidth = Math.max(1, line * 0.6);
	for (let i = 1; i <= 3; i++) {
		const t = i / 4;
		context.beginPath();
		context.moveTo(x - w * (0.4 + t * 0.9), y - h - t * unit * 0.3);
		context.quadraticCurveTo(
			x,
			y - h - t * unit * 0.45,
			x + w * (0.4 + t * 0.9),
			y - h - t * unit * 0.3
		);
		context.stroke();
	}

	context.beginPath();
	context.moveTo(x - w, y - h);
	context.lineTo(x + w, y - h);
	context.lineTo(x + w, y + h * 0.35);
	context.quadraticCurveTo(x + w * 0.8, y + h * 0.85, x, y + h * 1.1);
	context.quadraticCurveTo(x - w * 0.8, y + h * 0.85, x - w, y + h * 0.35);
	context.closePath();
	outlined(context, KHAKI, line);

	// Cabin and a little deck cannon
	context.beginPath();
	context.rect(x - w * 0.55, y - h * 0.75, w * 1.1, h * 0.6);
	outlined(context, PAPER, line * 0.8);
	context.beginPath();
	context.arc(x, y + h * 0.3, w * 0.35, 0, Math.PI * 2);
	outlined(context, SLATE, line * 0.8);
	context.beginPath();
	context.moveTo(x, y + h * 0.3);
	context.lineTo(x, y + h * 0.8);
	context.strokeStyle = INK;
	context.lineWidth = line * 1.4;
	context.stroke();

	// A rack of depth charges on the stern, and a blinking mast light
	for (let i = -1; i <= 1; i++) {
		context.beginPath();
		context.arc(x + i * w * 0.45, y + h * 0.55, w * 0.16, 0, Math.PI * 2);
		outlined(context, MUSTARD, line * 0.4);
	}
	lamp(
		context,
		x,
		y - h * 0.35,
		unit * 0.03,
		reducedMotion || Math.floor(timeMs / 600) % 2 === 0 ? TIE_RED : '#7a2a2c'
	);
}

function drawDrone(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	ahead: number,
	unit: number,
	line: number,
	{ timeMs, reducedMotion, topY }: { timeMs: number; reducedMotion: boolean; topY: number }
) {
	const arrival = droneArrival(ahead);
	if (arrival < 1) {
		// Warning marker: a dashed red target ring with an exclamation mark, pinned to the top
		// edge while the drone is still beyond it
		const blinkOn = reducedMotion || Math.floor(timeMs / 180) % 2 === 0;
		const radius = unit * 0.3;
		const markerY = Math.max(y, topY + radius);
		context.save();
		context.globalAlpha = blinkOn ? 1 : 0.55;
		context.beginPath();
		context.arc(x, markerY, radius, 0, Math.PI * 2);
		context.fillStyle = PAPER;
		context.fill();
		context.setLineDash([unit * 0.09, unit * 0.07]);
		context.strokeStyle = TIE_RED;
		context.lineWidth = line * 1.3;
		context.stroke();
		context.setLineDash([]);
		context.fillStyle = TIE_RED;
		context.fillRect(x - unit * 0.035, markerY - radius * 0.6, unit * 0.07, radius * 0.75);
		context.beginPath();
		context.arc(x, markerY + radius * 0.45, unit * 0.045, 0, Math.PI * 2);
		context.fill();
		context.restore();
		if (arrival <= 0) return;
	}

	// The drone swoops down: it starts larger and higher, its shadow marks where it will be
	const lift = (1 - arrival) * unit * 0.9;
	const scale = 1 + (1 - arrival) * 0.5;
	context.beginPath();
	context.ellipse(x, y, unit * 0.26, unit * 0.12, 0, 0, Math.PI * 2);
	context.fillStyle = 'rgba(17, 17, 17, 0.28)';
	context.fill();

	const w = ITEM_SIZE.drone.halfWidth * unit * scale;
	const top = y - lift;

	// Rotor blur, spinning unless motion is reduced
	const rotor = reducedMotion ? 0 : timeMs / 40;
	context.strokeStyle = 'rgba(174, 180, 190, 0.55)';
	context.lineWidth = Math.max(1, line * 0.45);
	context.beginPath();
	context.ellipse(x, top - w * 0.05, w * 1.05, w * 0.16, Math.sin(rotor) * 0.1, 0, Math.PI * 2);
	context.stroke();

	context.beginPath();
	context.moveTo(x, top + w);
	context.lineTo(x + w, top - w * 0.7);
	context.lineTo(x, top - w * 0.35);
	context.lineTo(x - w, top - w * 0.7);
	context.closePath();
	outlined(context, SKY, line);
	context.beginPath();
	context.arc(x, top + w * 0.35, w * 0.16, 0, Math.PI * 2);
	outlined(context, TIE_RED, line * 0.7);
	lamp(
		context,
		x,
		top + w * 0.35,
		unit * 0.025,
		reducedMotion || Math.floor(timeMs / 400) % 2 === 0 ? TIE_RED : '#7a2a2c'
	);
}

function drawSlick(
	context: CanvasRenderingContext2D,
	id: number,
	x: number,
	y: number,
	unit: number,
	line: number
) {
	const { halfLength, halfWidth } = ITEM_SIZE.slick;
	const points = 9;
	context.beginPath();
	for (let i = 0; i <= points; i++) {
		const angle = (i / points) * Math.PI * 2;
		// A fixed wobble per slick, so its outline is irregular but stable
		const wobble = 0.82 + 0.18 * Math.sin(angle * 3 + id * 1.7);
		const px = x + Math.cos(angle) * halfWidth * 1.1 * unit * wobble;
		const py = y + Math.sin(angle) * halfLength * unit * wobble;
		if (i === 0) context.moveTo(px, py);
		else context.lineTo(px, py);
	}
	context.closePath();
	outlined(context, OIL, line);
	// A thin iridescent sheen so the black slick still reads on dark water
	context.beginPath();
	context.arc(
		x - halfWidth * 0.3 * unit,
		y - halfLength * 0.3 * unit,
		unit * 0.1,
		Math.PI,
		Math.PI * 1.7
	);
	context.strokeStyle = '#7dd3fc';
	context.lineWidth = line;
	context.stroke();
	context.beginPath();
	context.arc(
		x + halfWidth * 0.35 * unit,
		y + halfLength * 0.25 * unit,
		unit * 0.08,
		0,
		Math.PI * 0.9
	);
	context.strokeStyle = '#c084fc';
	context.stroke();
}

/** An oil barrel seen from above: a round lid with a rim and a filler cap */
function drawBarrel(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	unit: number,
	line: number,
	timeMs: number,
	reducedMotion: boolean
) {
	const radius = ITEM_SIZE.barrel.halfWidth * unit;
	const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(timeMs / 280);
	context.beginPath();
	context.arc(x, y, radius * (1.3 + pulse * 0.25), 0, Math.PI * 2);
	context.strokeStyle = `rgba(245, 200, 58, ${0.2 + pulse * 0.25})`;
	context.lineWidth = line;
	context.stroke();
	context.beginPath();
	context.arc(x, y, radius, 0, Math.PI * 2);
	outlined(context, MUSTARD, line);
	context.beginPath();
	context.arc(x, y, radius * 0.62, 0, Math.PI * 2);
	context.strokeStyle = INK;
	context.lineWidth = line * 0.7;
	context.stroke();
	context.beginPath();
	context.arc(x + radius * 0.3, y - radius * 0.3, radius * 0.18, 0, Math.PI * 2);
	outlined(context, INK, line * 0.5);
}

/** The escort pickup: a submarine in a golden bubble, pinging sonar */
function drawEscortPickup(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	unit: number,
	line: number,
	timeMs: number,
	reducedMotion: boolean
) {
	const { halfWidth } = ITEM_SIZE.escort;
	const pulse = reducedMotion ? 1 : 1 + Math.sin(timeMs / 180) * 0.08;

	// Sonar rings on the water around it
	for (let i = 0; i < 2; i++) {
		const p = reducedMotion ? 0.5 : (timeMs / 1600 + i * 0.5) % 1;
		context.beginPath();
		context.arc(x, y, halfWidth * unit * (1.2 + p * 1.7), 0, Math.PI * 2);
		context.strokeStyle = `rgba(221, 185, 60, ${0.4 * (1 - p)})`;
		context.lineWidth = line;
		context.stroke();
	}

	context.beginPath();
	context.arc(x, y, halfWidth * 1.35 * unit * pulse, 0, Math.PI * 2);
	context.fillStyle = MUSTARD;
	context.fill();
	context.strokeStyle = INK;
	context.lineWidth = line;
	context.setLineDash([unit * 0.1, unit * 0.08]);
	context.stroke();
	context.setLineDash([]);
	if (sprites.submarine) drawSprite(context, sprites.submarine, x, y, unit * 0.62, -Math.PI / 2);
	else {
		// Shape fallback until the sprite arrives: a small sub with a sail
		context.beginPath();
		context.ellipse(x, y, unit * 0.12, unit * 0.3, 0, 0, Math.PI * 2);
		outlined(context, '#2b3440', line * 0.7);
		context.beginPath();
		context.roundRect(x - unit * 0.05, y - unit * 0.08, unit * 0.1, unit * 0.16, unit * 0.04);
		outlined(context, MUSTARD, line * 0.5);
	}
}

/* ------------------------------------------------------------------------------ effects */

function drawEffect(
	context: CanvasRenderingContext2D,
	effect: ConvoyEffect,
	x: number,
	y: number,
	unit: number,
	line: number
) {
	const t = Math.min(1, effect.ageMs / effect.durationMs);
	context.save();
	context.globalAlpha = 1 - t;
	switch (effect.kind) {
		case 'explosion':
			drawDepthCharge(context, x, y, unit, line, t);
			break;
		case 'shield':
			drawShieldBurst(context, x, y, unit, line, t);
			break;
		case 'splash':
			drawSplash(context, x, y, unit, line, t);
			break;
		case 'sparkle':
			drawSparkle(context, x, y, unit, line, t);
			break;
	}
	context.restore();
}

/** A hit: an underwater bloom of pressure rings, foam, bubbles and the fireball on top */
function drawDepthCharge(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	unit: number,
	line: number,
	t: number
) {
	// A short white flash right at the hit, before the rings spread out
	if (t < 0.3) {
		const flash = 1 - t / 0.3;
		context.beginPath();
		context.arc(x, y, unit * (0.3 + t * 0.9), 0, Math.PI * 2);
		context.fillStyle = `rgba(255, 246, 201, ${0.5 * flash})`;
		context.fill();
	}

	// Underwater bloom: dark pressure rings pushed out ahead of the foam
	for (let i = 0; i < 3; i++) {
		const p = Math.min(1, Math.max(0, (t - i * 0.1) / (1 - i * 0.1)));
		if (p <= 0) continue;
		context.beginPath();
		context.arc(x, y, unit * (0.25 + p * (0.85 + i * 0.4)), 0, Math.PI * 2);
		context.strokeStyle = i % 2 === 0 ? 'rgba(126, 200, 235, 0.7)' : 'rgba(79, 168, 216, 0.5)';
		context.lineWidth = line * (1.6 - i * 0.35);
		context.stroke();
	}

	// Foam ring on the surface
	context.beginPath();
	context.arc(x, y, unit * (0.2 + t * 0.5), 0, Math.PI * 2);
	context.strokeStyle = FOAM;
	context.lineWidth = line * 1.4;
	context.stroke();

	// Bubbles thrown out by the blast
	for (let i = 0; i < 10; i++) {
		const angle = (i / 10) * Math.PI * 2 + i * 0.7;
		const dist = unit * (0.2 + t * (0.45 + hash01(i) * 0.5));
		context.beginPath();
		context.arc(
			x + Math.cos(angle) * dist,
			y + Math.sin(angle) * dist * 0.8,
			unit * (0.03 + hash01(i * 2) * 0.03),
			0,
			Math.PI * 2
		);
		context.fillStyle = 'rgba(216, 236, 247, 0.8)';
		context.fill();
	}

	if (sprites.explosion) drawSprite(context, sprites.explosion, x, y, unit * (0.7 + t * 0.6));
	else drawStarburst(context, x, y, unit * (0.35 + t * 0.3), line);
}

/** An escort taking a hit: a golden shield ring with hex facets and sparks */
function drawShieldBurst(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	unit: number,
	line: number,
	t: number
) {
	const radius = unit * (0.35 + t * 0.55);
	context.beginPath();
	context.arc(x, y, radius, 0, Math.PI * 2);
	context.strokeStyle = MUSTARD;
	context.lineWidth = line * 2;
	context.stroke();

	context.beginPath();
	for (let i = 0; i <= 6; i++) {
		const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
		const px = x + Math.cos(angle) * radius;
		const py = y + Math.sin(angle) * radius;
		if (i === 0) context.moveTo(px, py);
		else context.lineTo(px, py);
	}
	context.strokeStyle = PAPER;
	context.lineWidth = line;
	context.stroke();

	for (let i = 0; i < 6; i++) {
		const angle = (i / 6) * Math.PI * 2;
		context.beginPath();
		context.moveTo(x + Math.cos(angle) * radius * 0.8, y + Math.sin(angle) * radius * 0.8);
		context.lineTo(x + Math.cos(angle) * radius * 1.25, y + Math.sin(angle) * radius * 1.25);
		context.strokeStyle = MUSTARD;
		context.lineWidth = line;
		context.stroke();
	}
}

/** An oil slick splashing up around the tanker */
function drawSplash(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	unit: number,
	line: number,
	t: number
) {
	context.beginPath();
	context.ellipse(x, y, unit * (0.2 + t * 0.55), unit * (0.12 + t * 0.33), 0, 0, Math.PI * 2);
	context.strokeStyle = FOAM;
	context.lineWidth = line * 1.2;
	context.stroke();

	for (let i = 0; i < 8; i++) {
		const angle = -Math.PI / 2 + (i - 3.5) * 0.35;
		const dist = unit * t * (0.3 + hash01(i) * 0.3);
		context.beginPath();
		context.arc(
			x + Math.cos(angle) * dist,
			y + Math.sin(angle) * dist + unit * t * t * 0.15,
			unit * 0.025,
			0,
			Math.PI * 2
		);
		context.fillStyle = FOAM;
		context.fill();
	}
}

/** A pickup: golden rays and a bright core */
function drawSparkle(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	unit: number,
	line: number,
	t: number
) {
	const rays = 8;
	context.strokeStyle = EXPLOSION_YELLOW;
	context.lineWidth = line * 1.2;
	for (let i = 0; i < rays; i++) {
		const angle = (i / rays) * Math.PI * 2 + t;
		const inner = unit * (0.12 + t * 0.18);
		const outer = unit * (0.25 + t * (0.35 + hash01(i) * 0.2));
		context.beginPath();
		context.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
		context.lineTo(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer);
		context.stroke();
	}
	context.beginPath();
	context.arc(x, y, unit * (0.1 + t * 0.2), 0, Math.PI * 2);
	context.fillStyle = PAPER;
	context.fill();
}

function drawStarburst(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
	line: number
) {
	const rays = 10;
	context.beginPath();
	for (let i = 0; i <= rays * 2; i++) {
		const angle = (i / (rays * 2)) * Math.PI * 2;
		const r = i % 2 === 0 ? radius : radius * 0.55;
		const px = x + Math.cos(angle) * r;
		const py = y + Math.sin(angle) * r;
		if (i === 0) context.moveTo(px, py);
		else context.lineTo(px, py);
	}
	context.closePath();
	outlined(context, EXPLOSION_YELLOW, line);
}

/** Draws the final field into a square, for the share card */
export function drawConvoyBoard(
	context: CanvasRenderingContext2D,
	runner: RunnerState,
	x: number,
	y: number,
	size: number
) {
	context.save();
	context.translate(x, y);
	context.beginPath();
	context.rect(0, 0, size, size);
	context.clip();
	// Drawn steady: no flicker, shake or blinking on the still image; the banks fill the sides
	drawScene(
		context,
		{ ...runner, invulnerableMs: 0 },
		{ width: size, height: size, reducedMotion: true }
	);
	context.restore();
}
