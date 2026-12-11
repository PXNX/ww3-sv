/*
 * Canvas drawing for Iron Dome Juggler, all in world units (see config.ts) and scaled by the
 * caller: the night sky and harbour, the small cartoon city with the value tag of every building,
 * the battery, incoming rockets with their smoke trails and faint dotted trajectory, interceptors,
 * interception blooms, and short effects. Everything is original cartoon art: the rockets, the
 * interceptors and the battery are made-up designs without any real markings, and nothing is
 * hurt: impacts are smoke and dust. A taller field (see field.ts) only adds sky above the
 * standard picture, at negative world y.
 */
import {
	BATTERY_X,
	GROUND_Y,
	TARGETS,
	WORLD_HEIGHT,
	WORLD_WIDTH,
	type TargetKind
} from './config.js';
import { WOBBLE_MS, type Particle, type Ring } from './fx.js';
import {
	NIGHT,
	drawNightGround,
	drawNightSea,
	drawNightSky,
	drawRadarScope,
	drawVignette,
	hash01
} from './night.js';
import { rocketPosition, type DomeState, type Rocket } from './state.js';
import { flightHeading, pointAt, remainingPath } from './trajectory.js';

export const INK = '#111111';
const PAPER = '#f2ecdc';
const SAND = '#c9bd9a';
const RED = '#d94a4f';
const YELLOW = '#f5c83a';
const ORANGE = '#f08a3c';
const TEAL = '#2f9e8f';
const BROWN = '#7a4a26';
const GREY = '#8a93a8';
const GREY_DARK = '#3c4354';
const WINDOW = '#ffd77a';
const WINDOW_COOL = '#bfe9ff';
const DISPLAY_FONT = "'Baloo 2', system-ui, sans-serif";
const TAU = Math.PI * 2;

export type Effect =
	| {
			kind: 'popup';
			x: number;
			y: number;
			text: string;
			big: boolean;
			/** Fill colour of the text */
			color: string;
			ageMs: number;
			durationMs: number;
	  }
	| {
			/** A starburst: a cartoon pop where an interceptor met a rocket, or smoke where one landed */
			kind: 'burst';
			x: number;
			y: number;
			radius: number;
			color: string;
			ageMs: number;
			durationMs: number;
	  }
	| {
			/** A tilted sticker that drops in from above the field for the start and the end of a wave */
			kind: 'banner';
			text: string;
			sub: string;
			color: string;
			ageMs: number;
			durationMs: number;
	  };

export interface SceneExtras {
	effects: readonly Effect[];
	/** Sparks, debris, smoke, water and shock rings from the dome's fx module */
	particles?: readonly Particle[];
	rings?: readonly Ring[];
	/** Wobble left per building in ms, indexed like TARGETS */
	wobble?: readonly number[];
	/** The battery's recoil in world units: positive pushes the launch tubes down */
	recoil?: number;
	reducedMotion: boolean;
	/** Running time in ms, for drifting clouds and waves (ignored with reduced motion) */
	timeMs: number;
}

export const NO_EXTRAS: SceneExtras = { effects: [], reducedMotion: true, timeMs: 0 };

function outline(ctx: CanvasRenderingContext2D, width = 2.5) {
	ctx.lineWidth = width;
	ctx.strokeStyle = INK;
	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';
	ctx.stroke();
}

function fillOutlined(ctx: CanvasRenderingContext2D, fill: string, width = 2.5) {
	ctx.fillStyle = fill;
	ctx.fill();
	outline(ctx, width);
}

function rect(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	fill: string,
	width = 2.5
) {
	ctx.beginPath();
	ctx.rect(x, y, w, h);
	fillOutlined(ctx, fill, width);
}

/** A lit pane with a warm halo, a frame and a cross of muntins */
function litWindow(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	color: string,
	glow = 0.22
) {
	ctx.beginPath();
	ctx.arc(x + w / 2, y + h / 2, Math.max(w, h) * 0.85, 0, TAU);
	ctx.fillStyle =
		color === WINDOW_COOL ? `rgba(191, 233, 255, ${glow})` : `rgba(255, 215, 122, ${glow})`;
	ctx.fill();
	ctx.beginPath();
	ctx.rect(x, y, w, h);
	ctx.fillStyle = color;
	ctx.fill();
	ctx.strokeStyle = 'rgba(11, 16, 32, 0.7)';
	ctx.lineWidth = 1;
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(x + w / 2, y);
	ctx.lineTo(x + w / 2, y + h);
	ctx.moveTo(x, y + h / 2);
	ctx.lineTo(x + w, y + h / 2);
	ctx.stroke();
}

/** A dark pane: a window with nobody home */
function darkWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
	ctx.beginPath();
	ctx.rect(x, y, w, h);
	ctx.fillStyle = '#2b3448';
	ctx.fill();
	ctx.strokeStyle = 'rgba(11, 16, 32, 0.7)';
	ctx.lineWidth = 1;
	ctx.stroke();
}

/** A five-pointed star, filled with the current style */
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
	ctx.beginPath();
	for (let i = 0; i < 10; i++) {
		const angle = -Math.PI / 2 + (i * Math.PI) / 5;
		const radius = i % 2 === 0 ? r : r * 0.45;
		const px = x + Math.cos(angle) * radius;
		const py = y + Math.sin(angle) * radius;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();
	ctx.fill();
}

/** Flickering embers in a ruin */
function emberDots(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	clock: { reducedMotion: boolean; timeMs: number },
	seed = 0
) {
	for (let i = 0; i < 3; i++) {
		const flicker = clock.reducedMotion
			? 0.6
			: 0.4 + 0.6 * Math.abs(Math.sin(clock.timeMs / 300 + i * 2 + seed));
		ctx.globalAlpha = flicker;
		ctx.fillStyle = i % 2 === 0 ? ORANGE : YELLOW;
		ctx.beginPath();
		ctx.arc(x - 8 + i * 8, y - 4 - i * 3, 1.6, 0, TAU);
		ctx.fill();
	}
	ctx.globalAlpha = 1;
}

function smoke(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	extras: SceneExtras,
	count = 3
) {
	const wobble = extras.reducedMotion ? 0 : Math.sin(extras.timeMs / 400 + x) * 3;
	for (let i = 0; i < count; i++) {
		ctx.beginPath();
		ctx.arc(x + wobble * (i + 1) * 0.4, y - i * 13, 6 + i * 2.5, 0, TAU);
		ctx.fillStyle = i === 0 ? 'rgba(120, 132, 158, 0.75)' : 'rgba(150, 162, 186, 0.55)';
		ctx.fill();
		ctx.strokeStyle = 'rgba(11, 16, 32, 0.5)';
		ctx.lineWidth = 1.5;
		ctx.stroke();
	}
}

function drawHouse(
	ctx: CanvasRenderingContext2D,
	x: number,
	ruined: boolean,
	clock: { reducedMotion: boolean; timeMs: number }
) {
	const left = x - 17;
	if (ruined) {
		rect(ctx, left, GROUND_Y - 12, 34, 12, GREY_DARK, 2.5);
		ctx.beginPath();
		ctx.moveTo(left + 2, GROUND_Y - 12);
		ctx.lineTo(left + 10, GROUND_Y - 26);
		ctx.lineTo(left + 17, GROUND_Y - 14);
		ctx.lineTo(left + 25, GROUND_Y - 22);
		ctx.lineTo(left + 32, GROUND_Y - 12);
		ctx.closePath();
		fillOutlined(ctx, GREY, 2.5);
		emberDots(ctx, x, GROUND_Y - 8, clock);
		return;
	}
	// The chimney first, so the roof overlaps its base
	rect(ctx, left + 23, GROUND_Y - 42, 7, 15, '#8a5a3b', 2);
	rect(ctx, left, GROUND_Y - 26, 34, 26, SAND, 2.5);
	ctx.beginPath();
	ctx.moveTo(left - 5, GROUND_Y - 26);
	ctx.lineTo(x, GROUND_Y - 42);
	ctx.lineTo(left + 39, GROUND_Y - 26);
	ctx.closePath();
	fillOutlined(ctx, RED, 2.5);
	// A little gutter along the roof edge
	ctx.beginPath();
	ctx.moveTo(left - 5, GROUND_Y - 26);
	ctx.lineTo(left + 39, GROUND_Y - 26);
	ctx.strokeStyle = 'rgba(11, 16, 32, 0.45)';
	ctx.lineWidth = 1.5;
	ctx.stroke();
	rect(ctx, x - 4, GROUND_Y - 15, 8, 15, BROWN, 2);
	litWindow(ctx, left + 5, GROUND_Y - 21, 8, 8, WINDOW);
	litWindow(ctx, left + 21, GROUND_Y - 21, 8, 8, WINDOW);
	// The round attic window under the gable
	ctx.beginPath();
	ctx.arc(x, GROUND_Y - 31, 3.4, 0, TAU);
	ctx.fillStyle = WINDOW;
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.5;
	ctx.stroke();
}

function drawHospital(
	ctx: CanvasRenderingContext2D,
	x: number,
	ruined: boolean,
	clock: { reducedMotion: boolean; timeMs: number }
) {
	const left = x - 28;
	if (ruined) {
		rect(ctx, left, GROUND_Y - 14, 56, 14, GREY_DARK, 2.5);
		ctx.beginPath();
		ctx.moveTo(left + 3, GROUND_Y - 14);
		ctx.lineTo(left + 12, GROUND_Y - 34);
		ctx.lineTo(left + 22, GROUND_Y - 18);
		ctx.lineTo(left + 32, GROUND_Y - 30);
		ctx.lineTo(left + 43, GROUND_Y - 16);
		ctx.lineTo(left + 53, GROUND_Y - 14);
		ctx.closePath();
		fillOutlined(ctx, GREY, 2.5);
		emberDots(ctx, x, GROUND_Y - 10, clock, 2);
		return;
	}
	rect(ctx, left, GROUND_Y - 42, 56, 42, PAPER, 3);
	// A floor band and the roof block
	ctx.fillStyle = 'rgba(11, 16, 32, 0.14)';
	ctx.fillRect(left + 2, GROUND_Y - 22, 52, 1.5);
	rect(ctx, left + 18, GROUND_Y - 50, 20, 8, GREY, 2.5);
	// The antenna and its red beacon
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.5;
	ctx.beginPath();
	ctx.moveTo(x, GROUND_Y - 50);
	ctx.lineTo(x, GROUND_Y - 55);
	ctx.stroke();
	const blink = clock.reducedMotion ? 1 : 0.5 + 0.5 * Math.sin(clock.timeMs / 220);
	ctx.fillStyle = `rgba(229, 72, 77, ${0.4 + blink * 0.6})`;
	ctx.beginPath();
	ctx.arc(x, GROUND_Y - 56, 2.2, 0, TAU);
	ctx.fill();
	// The teal cross on the wall
	ctx.beginPath();
	ctx.rect(x - 3.5, GROUND_Y - 39, 7, 18);
	ctx.rect(x - 9, GROUND_Y - 33.5, 18, 7);
	ctx.fillStyle = TEAL;
	ctx.fill();
	// Cool lit windows in two banks either side
	const columns = [left + 4, left + 13, left + 39, left + 48];
	for (let row = 0; row < 3; row++) {
		for (let column = 0; column < columns.length; column++) {
			const wy = GROUND_Y - 37 + row * 10;
			if (row === 2 && (column === 1 || column === 2)) continue;
			const outer = column === 0 || column === 3;
			litWindow(ctx, columns[column], wy, 8, 7, outer ? WINDOW_COOL : WINDOW);
		}
	}
	// The entrance with its canopy
	rect(ctx, x - 7, GROUND_Y - 15, 14, 15, '#3a4a66', 2);
	ctx.beginPath();
	ctx.moveTo(x - 10, GROUND_Y - 16);
	ctx.lineTo(x + 10, GROUND_Y - 16);
	ctx.lineTo(x + 8, GROUND_Y - 19);
	ctx.lineTo(x - 8, GROUND_Y - 19);
	ctx.closePath();
	fillOutlined(ctx, RED, 1.5);
}

function drawPlant(
	ctx: CanvasRenderingContext2D,
	x: number,
	ruined: boolean,
	blackout: boolean,
	extras: SceneExtras
) {
	const left = x - 30;
	rect(ctx, left, GROUND_Y - 16, 60, 16, GREY, 3);
	if (ruined) {
		ctx.beginPath();
		ctx.moveTo(x - 24, GROUND_Y - 16);
		ctx.lineTo(x - 14, GROUND_Y - 30);
		ctx.lineTo(x - 6, GROUND_Y - 20);
		ctx.lineTo(x + 6, GROUND_Y - 28);
		ctx.lineTo(x + 24, GROUND_Y - 16);
		ctx.closePath();
		fillOutlined(ctx, GREY_DARK, 2.5);
		emberDots(
			ctx,
			x,
			GROUND_Y - 12,
			{ reducedMotion: extras.reducedMotion, timeMs: extras.timeMs },
			4
		);
		return;
	}
	// A cooling tower and a chimney with a cloud of steam
	ctx.beginPath();
	ctx.moveTo(x - 24, GROUND_Y - 16);
	ctx.quadraticCurveTo(x - 14, GROUND_Y - 32, x - 18, GROUND_Y - 46);
	ctx.lineTo(x + 2, GROUND_Y - 46);
	ctx.quadraticCurveTo(x + 6, GROUND_Y - 32, x + 2, GROUND_Y - 16);
	ctx.closePath();
	fillOutlined(ctx, PAPER, 2.5);
	// A moonlit rim on the tower
	ctx.beginPath();
	ctx.moveTo(x - 17, GROUND_Y - 42);
	ctx.quadraticCurveTo(x - 12, GROUND_Y - 30, x - 20, GROUND_Y - 18);
	ctx.strokeStyle = 'rgba(191, 233, 255, 0.35)';
	ctx.lineWidth = 1.5;
	ctx.stroke();
	rect(ctx, x + 12, GROUND_Y - 44, 10, 28, RED, 2.5);
	// Hazard bands on the chimney
	ctx.fillStyle = YELLOW;
	ctx.fillRect(x + 13, GROUND_Y - 41, 8, 3);
	ctx.fillRect(x + 13, GROUND_Y - 33, 8, 3);
	if (!blackout) {
		smoke(ctx, x - 8, GROUND_Y - 52, extras, 2);
		smoke(ctx, x + 17, GROUND_Y - 48, extras, 1);
		// A yellow bolt on the wall: the lights are on
		ctx.beginPath();
		ctx.moveTo(x + 2, GROUND_Y - 14);
		ctx.lineTo(x - 4, GROUND_Y - 7);
		ctx.lineTo(x, GROUND_Y - 7);
		ctx.lineTo(x - 2, GROUND_Y - 1);
		ctx.lineTo(x + 5, GROUND_Y - 9);
		ctx.lineTo(x + 1, GROUND_Y - 9);
		ctx.closePath();
		fillOutlined(ctx, YELLOW, 1.5);
	} else {
		// Lights out: a dark wash over the plant
		ctx.fillStyle = 'rgba(5, 8, 18, 0.45)';
		ctx.fillRect(left, GROUND_Y - 50, 60, 50);
	}
	// Ground-floor windows, dark during a blackout
	for (let i = 0; i < 5; i++) {
		if (blackout) darkWindow(ctx, left + 5 + i * 11, GROUND_Y - 12, 6, 6);
		else litWindow(ctx, left + 5 + i * 11, GROUND_Y - 12, 6, 6, WINDOW, 0.16);
	}
	// A warning lamp on top of the tower
	const pulse = extras.reducedMotion ? 1 : 0.5 + 0.5 * Math.sin(extras.timeMs / 260);
	ctx.fillStyle = blackout ? `rgba(229, 72, 77, ${0.4 + pulse * 0.6})` : YELLOW;
	ctx.beginPath();
	ctx.arc(x - 8, GROUND_Y - 47, 2, 0, TAU);
	ctx.fill();
}

function drawTag(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	value: number,
	kind: TargetKind,
	ruined: boolean,
	pulse: number
) {
	const text = String(value);
	ctx.font = `bold 15px ${DISPLAY_FONT}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	const icon = !ruined && kind !== 'house';
	const textWidth = ctx.measureText(text).width;
	const width = Math.max(30, textWidth + 14 + (icon ? 11 : 0));
	// A soft beacon behind the tag of something worth protecting
	if (icon) {
		ctx.beginPath();
		ctx.arc(x, y, width * 0.72, 0, TAU);
		ctx.fillStyle =
			kind === 'hospital'
				? `rgba(245, 200, 58, ${0.1 + pulse * 0.1})`
				: `rgba(240, 138, 60, ${0.08 + pulse * 0.08})`;
		ctx.fill();
	}
	// A thin stem down to the roof
	ctx.beginPath();
	ctx.moveTo(x, y + 11);
	ctx.lineTo(x, y + 18);
	ctx.strokeStyle = 'rgba(17, 17, 17, 0.55)';
	ctx.lineWidth = 1.5;
	ctx.stroke();
	ctx.beginPath();
	ctx.roundRect(x - width / 2, y - 11, width, 22, 8);
	fillOutlined(
		ctx,
		ruined ? GREY_DARK : kind === 'hospital' ? YELLOW : kind === 'plant' ? '#ffd9a0' : PAPER,
		2.5
	);
	ctx.fillStyle = INK;
	ctx.fillText(text, icon ? x - 5 : x, y + 1);
	if (icon) {
		if (kind === 'hospital') {
			star(ctx, x + width / 2 - 10, y, 4.4);
		} else {
			ctx.save();
			ctx.translate(x + width / 2 - 10, y);
			ctx.rotate(Math.PI / 4);
			ctx.fillRect(-3, -3, 6, 6);
			ctx.restore();
		}
	}
}

function drawCity(ctx: CanvasRenderingContext2D, state: DomeState, extras: SceneExtras) {
	const clock = { reducedMotion: extras.reducedMotion, timeMs: extras.timeMs };
	TARGETS.forEach((target, index) => {
		const ruined = state.ruined[index];
		// A hit building rocks briefly, further the harder the hit
		const wobble = extras.wobble?.[index] ?? 0;
		const lean = wobble > 0 ? Math.sin(wobble / 24) * (wobble / WOBBLE_MS) * 3.5 : 0;
		const pulse = extras.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(extras.timeMs / 420 + index);
		ctx.save();
		ctx.translate(lean, 0);
		// A soft shadow under the building
		ctx.beginPath();
		ctx.ellipse(target.x, GROUND_Y + 1, target.halfWidth + 4, 4.5, 0, 0, TAU);
		ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
		ctx.fill();
		// The priority ring under what matters most
		if (!ruined && target.value >= 30) {
			ctx.beginPath();
			ctx.ellipse(target.x, GROUND_Y + 1.5, target.halfWidth + 6, 5.5, 0, 0, TAU);
			ctx.strokeStyle =
				target.kind === 'hospital'
					? `rgba(245, 200, 58, ${0.3 + pulse * 0.3})`
					: `rgba(240, 138, 60, ${0.22 + pulse * 0.22})`;
			ctx.lineWidth = 2;
			ctx.stroke();
		}
		if (target.kind === 'house') drawHouse(ctx, target.x, ruined, clock);
		else if (target.kind === 'hospital') drawHospital(ctx, target.x, ruined, clock);
		else drawPlant(ctx, target.x, ruined, state.blackoutMs > 0, extras);
		if (ruined) smoke(ctx, target.x, GROUND_Y - 28, extras, 2);
		const top = target.kind === 'house' ? 46 : target.kind === 'hospital' ? 60 : 72;
		drawTag(
			ctx,
			target.x,
			GROUND_Y - top - 12,
			ruined ? 0 : target.value,
			target.kind,
			ruined,
			pulse
		);
		ctx.restore();
	});
}

function drawBattery(ctx: CanvasRenderingContext2D, state: DomeState, extras: SceneExtras) {
	const recoil = extras.recoil ?? 0;
	const clock = { reducedMotion: extras.reducedMotion, timeMs: extras.timeMs };
	// A little hill of sandbags
	ctx.beginPath();
	ctx.ellipse(BATTERY_X, GROUND_Y, 25, 12, 0, Math.PI, 0);
	fillOutlined(ctx, '#2a4030', 2.5);
	for (let i = -3; i <= 3; i++) {
		ctx.beginPath();
		ctx.ellipse(BATTERY_X + i * 7, GROUND_Y - Math.abs(i) * 0.6 + 1, 5.2, 3, 0, 0, TAU);
		fillOutlined(ctx, i % 2 === 0 ? '#7c6c44' : '#948052', 1.6);
	}
	// A radar mast that scans the sky
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(BATTERY_X + 20, GROUND_Y);
	ctx.lineTo(BATTERY_X + 20, GROUND_Y - 26);
	ctx.stroke();
	ctx.save();
	ctx.translate(BATTERY_X + 20, GROUND_Y - 27);
	ctx.rotate(clock.reducedMotion ? -0.5 : Math.sin(clock.timeMs / 900) * 0.5);
	ctx.beginPath();
	ctx.ellipse(0, 0, 7, 3.5, -0.5, 0, TAU);
	ctx.fillStyle = GREY;
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.6;
	ctx.stroke();
	ctx.restore();
	// The shelter dome
	ctx.beginPath();
	ctx.arc(BATTERY_X, GROUND_Y - 6, 14, Math.PI, 0);
	ctx.closePath();
	fillOutlined(ctx, GREY, 2.5);
	// Three launch tubes, the fired one kicking down on its spring
	for (let i = 0; i < 3; i++) {
		const loaded = i < state.ammo.loaded;
		ctx.save();
		ctx.translate(BATTERY_X + (i - 1) * 9, GROUND_Y - 18 + recoil);
		ctx.rotate(-0.4 + i * 0.4 + recoil * 0.02);
		ctx.beginPath();
		ctx.roundRect(-3.5, -14, 7, 16, 2);
		fillOutlined(ctx, loaded ? PAPER : GREY_DARK, 2);
		ctx.restore();
	}
	// A muzzle flash while the recoil is strong
	if (recoil > 1.2) {
		const flash = Math.min(1, recoil / 4);
		ctx.beginPath();
		ctx.arc(BATTERY_X, GROUND_Y - 34, 4 + flash * 6, 0, TAU);
		ctx.fillStyle = `rgba(255, 243, 176, ${flash * 0.8})`;
		ctx.fill();
	}
	// A status lamp on the dome
	const blink = extras.reducedMotion ? 1 : 0.5 + 0.5 * Math.sin(extras.timeMs / 300);
	ctx.fillStyle = state.ammo.loaded > 0 ? `rgba(141, 224, 192, ${0.3 + blink * 0.7})` : '#ff6b5e';
	ctx.beginPath();
	ctx.arc(BATTERY_X - 10, GROUND_Y - 20, 1.8, 0, TAU);
	ctx.fill();
}

/** The dotted rest of the arc and the ring where it will land, hot when a building is under it */
function drawTrajectory(
	ctx: CanvasRenderingContext2D,
	rocket: Rocket,
	state: DomeState,
	extras: SceneExtras
) {
	const path = remainingPath(rocket.flight, rocket.elapsedMs, 26);
	const standing = rocket.targetIndex !== null && !state.ruined[rocket.targetIndex];
	const value = standing ? TARGETS[rocket.targetIndex!].value : 0;
	const hot = value > 0;
	const high = value >= 30;
	const timeLeft = Math.max(0, rocket.flight.flightMs - rocket.elapsedMs);
	const urgency = 1 - Math.min(1, timeLeft / 2200);
	const color = hot
		? high
			? 'rgba(245, 200, 58, 0.8)'
			: 'rgba(229, 72, 77, 0.75)'
		: 'rgba(150, 170, 200, 0.35)';
	const trace = (width: number) => {
		ctx.beginPath();
		path.forEach((point, index) => {
			if (index === 0) ctx.moveTo(point.x, point.y);
			else ctx.lineTo(point.x, point.y);
		});
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';
		ctx.lineWidth = width;
		ctx.stroke();
	};
	ctx.save();
	// A wide, faint underlay so the line reads against the night
	ctx.strokeStyle = hot ? 'rgba(229, 72, 77, 0.1)' : 'rgba(150, 170, 200, 0.08)';
	trace(6);
	// The dotted line itself, creeping towards the landing
	ctx.setLineDash([2, 8]);
	ctx.lineDashOffset = extras.reducedMotion ? 0 : -((extras.timeMs / 45) % 10);
	ctx.strokeStyle = color;
	trace(3);
	ctx.setLineDash([]);

	const end = path[path.length - 1];
	const markerPulse = extras.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(extras.timeMs / 140);
	const radius = 10 + urgency * 3 + (high ? 2 : 0);
	ctx.beginPath();
	ctx.ellipse(end.x, GROUND_Y + 2, radius, radius * 0.4, 0, 0, TAU);
	ctx.strokeStyle = color;
	ctx.lineWidth = 2.5;
	ctx.stroke();
	if (hot) {
		ctx.beginPath();
		ctx.ellipse(
			end.x,
			GROUND_Y + 2,
			radius * (0.4 + 0.3 * urgency),
			radius * 0.4 * (0.4 + 0.3 * urgency),
			0,
			0,
			TAU
		);
		ctx.globalAlpha = 0.5 + urgency * 0.5;
		ctx.stroke();
		ctx.globalAlpha = 1;
		for (const angle of [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2]) {
			const cos = Math.cos(angle);
			const sin = Math.sin(angle);
			ctx.beginPath();
			ctx.moveTo(end.x + cos * (radius + 2), GROUND_Y + 2 + sin * (radius * 0.4 + 1));
			ctx.lineTo(end.x + cos * (radius + 6), GROUND_Y + 2 + sin * (radius * 0.4 + 3));
			ctx.strokeStyle = color;
			ctx.lineWidth = 1.8;
			ctx.stroke();
		}
		if (high) {
			// A pulsing diamond above the ring: something valuable is under the arc
			ctx.save();
			ctx.translate(end.x, GROUND_Y - 14 - urgency * 4);
			ctx.rotate(Math.PI / 4);
			const size = 4 + markerPulse * 1.5;
			ctx.beginPath();
			ctx.rect(-size / 2, -size / 2, size, size);
			ctx.fillStyle = 'rgba(245, 200, 58, 0.85)';
			ctx.fill();
			ctx.strokeStyle = 'rgba(11, 16, 32, 0.7)';
			ctx.lineWidth = 1;
			ctx.stroke();
			ctx.restore();
		}
	}
	ctx.restore();
}

function drawRocket(ctx: CanvasRenderingContext2D, rocket: Rocket, extras: SceneExtras) {
	const at = rocketPosition(rocket);
	const heading = flightHeading(rocket.flight, rocket.elapsedMs);
	const fast = rocket.kind === 'fast';
	const progress = rocket.flight.flightMs > 0 ? rocket.elapsedMs / rocket.flight.flightMs : 1;
	const flicker = extras.reducedMotion
		? 1
		: 0.8 + 0.4 * Math.abs(Math.sin(extras.timeMs / 70 + rocket.id));

	// The smoke trail: puffs that spread and fade back along the flown path
	for (let i = 8; i >= 1; i--) {
		const back = pointAt(rocket.flight, progress - i * 0.008);
		const t = i / 8;
		ctx.beginPath();
		ctx.arc(back.x + (hash01(rocket.id * 9 + i) - 0.5) * 3, back.y, 2.2 + t * 4.5, 0, TAU);
		ctx.fillStyle =
			i % 2 === 0
				? `rgba(214, 219, 228, ${0.42 * (1 - t) + 0.05})`
				: `rgba(180, 190, 210, ${0.36 * (1 - t) + 0.04})`;
		ctx.fill();
	}
	// Embers dropping from the tail
	if (!extras.reducedMotion) {
		for (let i = 0; i < 2; i++) {
			const back = pointAt(rocket.flight, progress - 0.012 - i * 0.006);
			const jitter = hash01(rocket.id * 5 + i + Math.floor(extras.timeMs / 90));
			ctx.beginPath();
			ctx.arc(back.x + (jitter - 0.5) * 8, back.y + 4 + jitter * 5, 1.2, 0, TAU);
			ctx.fillStyle = i === 0 ? '#ffd23f' : '#ff9f1c';
			ctx.fill();
		}
	}

	ctx.save();
	ctx.translate(at.x, at.y);
	ctx.rotate(heading);
	// Speed streaks behind a fast rocket
	if (fast && !extras.reducedMotion) {
		ctx.strokeStyle = 'rgba(245, 200, 58, 0.35)';
		ctx.lineWidth = 1.2;
		for (let i = -1; i <= 1; i++) {
			ctx.beginPath();
			ctx.moveTo(-16, i * 4);
			ctx.lineTo(-26 - Math.abs(i) * 3, i * 4);
			ctx.stroke();
		}
	}
	// Flame: a hot core inside the outer cone
	ctx.beginPath();
	ctx.moveTo(-10, 0);
	ctx.lineTo(-18 * flicker - (fast ? 4 : 0), -3.5);
	ctx.lineTo(-18 * flicker - (fast ? 4 : 0), 3.5);
	ctx.closePath();
	fillOutlined(ctx, ORANGE, 1.5);
	ctx.beginPath();
	ctx.moveTo(-10, 0);
	ctx.lineTo(-14 * flicker, -1.8);
	ctx.lineTo(-14 * flicker, 1.8);
	ctx.closePath();
	ctx.fillStyle = '#fff3b0';
	ctx.fill();
	// Fins
	ctx.beginPath();
	ctx.moveTo(-9, 0);
	ctx.lineTo(-13, -8);
	ctx.lineTo(-3, -4);
	ctx.moveTo(-9, 0);
	ctx.lineTo(-13, 8);
	ctx.lineTo(-3, 4);
	fillOutlined(ctx, GREY_DARK, 2);
	// Body and nose cone
	ctx.beginPath();
	ctx.roundRect(-11, -4.5, 20, 9, 3);
	fillOutlined(ctx, fast ? YELLOW : RED, 2.5);
	// A stripe along the body
	ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
	ctx.fillRect(-7, -2.8, 9, 1.4);
	ctx.beginPath();
	ctx.moveTo(8, -4.5);
	ctx.quadraticCurveTo(15, -3.5, 17, 0);
	ctx.quadraticCurveTo(15, 3.5, 8, 4.5);
	ctx.closePath();
	fillOutlined(ctx, PAPER, 2.5);
	// A cockpit window and a nose light
	ctx.beginPath();
	ctx.arc(3, -1.5, 1.6, 0, TAU);
	ctx.fillStyle = WINDOW_COOL;
	ctx.fill();
	ctx.beginPath();
	ctx.arc(10, 0, 1, 0, TAU);
	ctx.fillStyle = '#fff3b0';
	ctx.fill();
	ctx.restore();

	if (rocket.interceptorId !== null) {
		// A locked-on bracket
		const r = 17 + (extras.reducedMotion ? 0 : Math.sin(extras.timeMs / 160) * 1.5);
		ctx.beginPath();
		ctx.arc(at.x, at.y, r, 0, TAU);
		ctx.setLineDash([4, 5]);
		ctx.strokeStyle = 'rgba(245, 200, 58, 0.7)';
		ctx.lineWidth = 2;
		ctx.stroke();
		ctx.setLineDash([]);
		for (let i = 0; i < 4; i++) {
			const angle = Math.PI / 4 + (i * Math.PI) / 2;
			ctx.beginPath();
			ctx.moveTo(at.x + Math.cos(angle) * (r + 2), at.y + Math.sin(angle) * (r + 2));
			ctx.lineTo(at.x + Math.cos(angle) * (r + 6), at.y + Math.sin(angle) * (r + 6));
			ctx.strokeStyle = 'rgba(245, 200, 58, 0.85)';
			ctx.lineWidth = 2;
			ctx.stroke();
		}
	}
}

function drawInterceptor(
	ctx: CanvasRenderingContext2D,
	interceptor: { x: number; y: number; heading: number; radius: number },
	extras: SceneExtras
) {
	const { x, y, heading } = interceptor;
	const size = 0.75 + interceptor.radius * 0.35;
	const flicker = extras.reducedMotion ? 1 : 0.7 + 0.5 * Math.abs(Math.sin(extras.timeMs / 50 + x));
	// The trail: three fading segments behind the engine
	for (let i = 3; i >= 1; i--) {
		const back = 14 + i * 10;
		ctx.beginPath();
		ctx.moveTo(x - Math.cos(heading) * back * 0.5, y - Math.sin(heading) * back * 0.5);
		ctx.lineTo(x - Math.cos(heading) * back, y - Math.sin(heading) * back);
		ctx.strokeStyle = `rgba(191, 233, 255, ${0.5 - i * 0.12})`;
		ctx.lineWidth = 3.5 - i * 0.7;
		ctx.lineCap = 'round';
		ctx.stroke();
	}
	// The engine glow
	ctx.beginPath();
	ctx.arc(x - Math.cos(heading) * 10, y - Math.sin(heading) * 10, 2.6 + flicker * 1.2, 0, TAU);
	ctx.fillStyle = '#fff3b0';
	ctx.fill();

	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(heading);
	ctx.scale(size, size);
	ctx.beginPath();
	ctx.moveTo(-8, 0);
	ctx.lineTo(-14, -3);
	ctx.lineTo(-14, 3);
	ctx.closePath();
	fillOutlined(ctx, YELLOW, 1.5);
	ctx.beginPath();
	ctx.roundRect(-8, -3, 14, 6, 2);
	fillOutlined(ctx, PAPER, 2);
	ctx.beginPath();
	ctx.moveTo(6, -3);
	ctx.lineTo(11, 0);
	ctx.lineTo(6, 3);
	ctx.closePath();
	fillOutlined(ctx, TEAL, 2);
	// A small canard near the nose
	ctx.beginPath();
	ctx.moveTo(1, -3);
	ctx.lineTo(-2, -6);
	ctx.lineTo(-4, -3);
	ctx.closePath();
	fillOutlined(ctx, YELLOW, 1.2);
	ctx.restore();
}

function starburst(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
	const points = 9;
	ctx.beginPath();
	for (let i = 0; i < points * 2; i++) {
		const angle = (i / (points * 2)) * Math.PI * 2;
		const r = i % 2 === 0 ? radius : radius * 0.55;
		const px = x + Math.cos(angle) * r;
		const py = y + Math.sin(angle) * r;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();
}

/** Ease out with a small overshoot, for things that drop or pop into place */
function easeOutBack(t: number): number {
	const c1 = 1.70158;
	const c3 = c1 + 1;
	const u = Math.min(1, Math.max(0, t)) - 1;
	return 1 + c3 * u * u * u + c1 * u * u;
}

/**
 * A layered interception bloom: a shock ring, a soft halo, the spiky star, a white-hot core and
 * a few charred flecks thrown out on fixed spokes.
 */
function drawBloom(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
	color: string,
	t: number
) {
	const grow = 0.35 + 0.65 * Math.min(1, t * 2.5);
	const fade = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
	ctx.save();
	ctx.globalAlpha = fade;
	// The outer shock ring
	ctx.beginPath();
	ctx.arc(x, y, radius * grow, 0, TAU);
	ctx.strokeStyle = color;
	ctx.lineWidth = 2;
	ctx.stroke();
	// A soft halo
	ctx.beginPath();
	ctx.arc(x, y, radius * grow * 0.7, 0, TAU);
	ctx.fillStyle = color;
	ctx.globalAlpha = fade * 0.18;
	ctx.fill();
	ctx.globalAlpha = fade;
	// The spiky star
	starburst(ctx, x, y, radius * (0.35 + 0.5 * Math.min(1, t * 3)));
	fillOutlined(ctx, color, 2);
	// The white-hot core, gone quickly
	ctx.beginPath();
	ctx.arc(x, y, Math.max(0.5, radius * 0.16 * (1 - t)), 0, TAU);
	ctx.fillStyle = '#fff8de';
	ctx.fill();
	// Debris flecks on fixed spokes
	ctx.fillStyle = color;
	for (let i = 0; i < 7; i++) {
		const angle = (i / 7) * TAU + 0.4;
		const distance = radius * grow * (0.55 + hash01(i + 3) * 0.4);
		const size = 2.4 * (1 - t) + 0.6;
		ctx.save();
		ctx.translate(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance);
		ctx.rotate(angle + t * 4);
		ctx.fillRect(-size / 2, -size / 4, size, size / 2);
		ctx.restore();
	}
	ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: readonly Particle[]) {
	for (const p of particles) {
		const t = p.ageMs / p.lifeMs;
		const fade = t > 0.75 ? Math.max(0, (1 - t) / 0.25) : 1;
		ctx.save();
		ctx.globalAlpha = fade;
		if (p.kind === 'smoke') {
			ctx.globalAlpha = fade * 0.42;
			ctx.fillStyle = p.color;
			ctx.beginPath();
			ctx.arc(p.x, p.y, p.size, 0, TAU);
			ctx.fill();
			// A lighter top edge so the puff has volume
			ctx.globalAlpha = fade * 0.12;
			ctx.fillStyle = '#ffffff';
			ctx.beginPath();
			ctx.arc(p.x - p.size * 0.25, p.y - p.size * 0.3, p.size * 0.6, 0, TAU);
			ctx.fill();
		} else if (p.kind === 'debris') {
			ctx.translate(p.x, p.y);
			ctx.rotate(p.rot);
			ctx.fillStyle = p.color;
			ctx.strokeStyle = INK;
			ctx.lineWidth = 1.2;
			ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
			ctx.strokeRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
		} else {
			// Sparks, embers and drops are drawn as a streak along their own motion
			ctx.strokeStyle = p.color;
			ctx.lineWidth = p.size;
			ctx.lineCap = 'round';
			const tail = p.kind === 'drop' ? 0.012 : p.kind === 'ember' ? 0.01 : 0.022;
			ctx.beginPath();
			ctx.moveTo(p.x - p.vx * tail, p.y - p.vy * tail);
			ctx.lineTo(p.x, p.y);
			ctx.stroke();
			if (p.kind === 'spark') {
				// A hot core at the head of the spark
				ctx.globalAlpha = fade * 0.5;
				ctx.fillStyle = '#fff3b0';
				ctx.beginPath();
				ctx.arc(p.x, p.y, Math.max(0.6, p.size * 0.7), 0, TAU);
				ctx.fill();
			}
		}
		ctx.restore();
	}
}

function drawRings(ctx: CanvasRenderingContext2D, rings: readonly Ring[]) {
	for (const ring of rings) {
		const t = Math.min(1, ring.ageMs / ring.lifeMs);
		const radius = ring.radius * (0.25 + 0.75 * t);
		const alpha = Math.max(0, 1 - t);
		ctx.save();
		ctx.globalAlpha = alpha;
		ctx.strokeStyle = ring.color;
		ctx.lineWidth = Math.max(1, ring.width * (1 - t * 0.6));
		ctx.beginPath();
		ctx.ellipse(ring.x, ring.y, radius, radius * 0.55, 0, 0, TAU);
		ctx.stroke();
		if (ring.width >= 2.5) {
			// A wider dashed echo turns a plain shock ring into a layered bloom
			ctx.globalAlpha = alpha * 0.45;
			ctx.setLineDash([5, 6]);
			ctx.beginPath();
			ctx.ellipse(ring.x, ring.y, radius * 1.3, radius * 0.72, 0, 0, TAU);
			ctx.stroke();
			ctx.setLineDash([]);
		}
		ctx.restore();
	}
}

function drawBanner(
	ctx: CanvasRenderingContext2D,
	effect: Extract<Effect, { kind: 'banner' }>,
	reduced: boolean,
	top: number
) {
	const t = Math.min(1, effect.ageMs / effect.durationMs);
	const enter = Math.min(1, effect.ageMs / 260);
	// It drops in from above the field, overshoots a touch and settles, then fades
	const drop = reduced ? 0 : (1 - easeOutBack(enter)) * -80;
	const fade = t > 0.8 ? Math.max(0, (1 - t) / 0.2) : 1;
	ctx.save();
	ctx.globalAlpha = fade;
	ctx.translate(WORLD_WIDTH / 2, top + 76 + drop);
	ctx.rotate(-0.018);
	ctx.font = `bold 24px ${DISPLAY_FONT}`;
	const width = Math.min(
		WORLD_WIDTH - 40,
		Math.max(170, ctx.measureText(effect.text).width + 44, ctx.measureText(effect.sub).width + 44)
	);
	const height = 64;
	// A hard shadow and a sticker panel, like the in-game cards
	ctx.fillStyle = INK;
	ctx.beginPath();
	ctx.roundRect(-width / 2 + 4, -height / 2 + 4, width, height, 14);
	ctx.fill();
	ctx.beginPath();
	ctx.roundRect(-width / 2, -height / 2, width, height, 14);
	fillOutlined(ctx, effect.color, 3);
	ctx.fillStyle = INK;
	ctx.fillText(effect.text, 0, -9);
	ctx.font = `bold 12px ${DISPLAY_FONT}`;
	ctx.globalAlpha = fade * 0.75;
	ctx.fillText(effect.sub.toUpperCase(), 0, 16);
	ctx.restore();
}

function drawEffects(
	ctx: CanvasRenderingContext2D,
	effects: readonly Effect[],
	reduced: boolean,
	top: number
) {
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	for (const effect of effects) {
		const t = Math.min(1, effect.ageMs / effect.durationMs);
		ctx.save();
		ctx.globalAlpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
		if (effect.kind === 'burst') {
			drawBloom(ctx, effect.x, effect.y, effect.radius, effect.color, t);
		} else if (effect.kind === 'banner') {
			drawBanner(ctx, effect, reduced, top);
		} else {
			// A popup lands with a small overshoot, then drifts up and fades
			const appear = Math.min(1, effect.ageMs / 150);
			const pop = reduced ? 1 : 0.7 + 0.3 * easeOutBack(appear);
			ctx.translate(effect.x, effect.y - (reduced ? 0 : t * 30));
			ctx.scale(pop, pop);
			ctx.font = `bold ${effect.big ? 22 : 16}px ${DISPLAY_FONT}`;
			ctx.lineWidth = 5;
			ctx.lineJoin = 'round';
			ctx.strokeStyle = INK;
			ctx.strokeText(effect.text, 0, 0);
			ctx.fillStyle = effect.color;
			ctx.fillText(effect.text, 0, 0);
		}
		ctx.restore();
	}
}

/**
 * Draws the whole scene; the context must already be scaled so that one unit is one world unit and
 * moved so that the field's top edge (state.field.top) is the top of the canvas
 */
export function drawScene(
	ctx: CanvasRenderingContext2D,
	state: DomeState,
	extras: SceneExtras = NO_EXTRAS
) {
	const clock = { reducedMotion: extras.reducedMotion, timeMs: extras.timeMs };
	drawNightSky(ctx, state.field, clock);
	drawNightSea(ctx, clock);
	drawNightGround(ctx, clock);
	drawBattery(ctx, state, extras);
	drawCity(ctx, state, extras);
	for (const rocket of state.rockets) drawTrajectory(ctx, rocket, state, extras);
	for (const rocket of state.rockets) drawRocket(ctx, rocket, extras);
	for (const interceptor of state.interceptors) drawInterceptor(ctx, interceptor, extras);
	drawParticles(ctx, extras.particles ?? []);
	drawRings(ctx, extras.rings ?? []);
	drawVignette(ctx, state.field);
	drawRadarScope(ctx, state, clock);
	drawEffects(ctx, extras.effects, extras.reducedMotion, state.field.top);
}

/** Draws the final scene onto the shared score card, centred on the city (the standard field's part of a taller sky) */
export function drawScenePreview(
	ctx: CanvasRenderingContext2D,
	state: DomeState,
	x: number,
	y: number,
	size: number
) {
	const scale = size / WORLD_HEIGHT;
	ctx.save();
	ctx.beginPath();
	ctx.rect(x, y, size, size);
	ctx.clip();
	ctx.fillStyle = NIGHT.skyMid;
	ctx.fillRect(x, y, size, size);
	ctx.translate(x + size / 2 - 300 * scale, y);
	ctx.scale(scale, scale);
	drawScene(ctx, state, NO_EXTRAS);
	ctx.restore();
}
