/*
 * Canvas drawing for Shahed Shootdown. Everything is drawn in world units (see shootdownStep.ts)
 * and scaled by the caller. Drones, missiles, the blimp, the boss and the bunkers are original
 * flat shapes with thick ink outlines on machines; the sky, clouds and ground are outline-free
 * scenery (drawn by sky.ts) and the radar HUD lives in hud.ts. Supplied sprites replace a
 * machine's fallback shape once they exist.
 *
 * The scene is purely visual: it reads the simulation state but never writes to it. The one bit
 * of memory it keeps is a WeakMap used to notice a missile that left the sky without hitting
 * anything, so a miss can puff out at the top edge; it is dropped with the state object.
 */
import { explosionFrames, loadImage, spriteSrc } from '#lib/theme/sprites.js';
import { createRandom } from '#lib/game/random.js';
import { CANVAS_ASSETS, suppliedShootdownAsset, type ShootdownAssetId } from './assets';
import { drawEdgeTicks, drawRadar, drawReloadRing } from './hud';
import { drawAirspace, drawCloudShape, drawGroundBand } from './sky';
import {
	BLIMP_HEIGHT,
	BLIMP_TOP,
	BLIMP_WIDTH,
	BOSS_HEIGHT,
	BOSS_WIDTH,
	BUNKER_COLUMNS,
	BUNKER_HEIGHT,
	BUNKER_WIDTH,
	DRONE_HEIGHT,
	DRONE_WIDTH,
	GROUND_Y,
	LAUNCHER_HEIGHT,
	LAUNCHER_TOP,
	MISSILE_HEIGHT,
	MISSILE_WIDTH,
	SANDBAG_HEIGHT,
	SANDBAG_HIT_POINTS,
	SANDBAG_WIDTH,
	WORLD_HEIGHT,
	WORLD_WIDTH,
	droneRect,
	type Blimp,
	type Boss,
	type Diver,
	type Missile,
	type ShootdownState,
	type Wreck
} from './shootdownStep';
import {
	BOSS_GREY,
	DARK_SMOKE,
	DISPLAY_FONT,
	DRONE_GREY,
	EXPLOSION_YELLOW,
	FLAME,
	INK,
	KHAKI,
	PAPER,
	SAND,
	SANDBAG,
	SKIN,
	SMOKE,
	TIE_RED
} from './palette';

const TAU = Math.PI * 2;

// --- Clouds ----------------------------------------------------------------------------------

export interface Cloud {
	x: number;
	y: number;
	scale: number;
	/** Relative drift speed, so clouds at different heights drift at different rates */
	drift: number;
}

/** A spread of clouds at different heights and sizes, the same every game */
export function createClouds(): Cloud[] {
	const random = createRandom(7);
	return Array.from({ length: 9 }, (_, index) => ({
		x: random() * WORLD_WIDTH,
		y: 32 + index * 34 + random() * 26,
		scale: 0.55 + random() * 0.75,
		drift: 0.45 + random() * 0.95
	}));
}

/** Moves clouds sideways, wrapping around the playfield */
export function driftClouds(clouds: Cloud[], dtMs: number, speed: number) {
	for (const cloud of clouds) {
		cloud.x += (cloud.drift * speed * dtMs) / 1000;
		if (cloud.x > WORLD_WIDTH + 60) cloud.x = -60;
	}
}

// --- Effects and sprites ---------------------------------------------------------------------

export type Effect =
	| { kind: 'explosion'; x: number; y: number; size: number; ageMs: number; durationMs: number }
	| { kind: 'popup'; x: number; y: number; text: string; ageMs: number; durationMs: number }
	| { kind: 'dust'; x: number; y: number; ageMs: number; durationMs: number };

type ExplosionEffect = Extract<Effect, { kind: 'explosion' }>;
type PopupEffect = Extract<Effect, { kind: 'popup' }>;
type DustEffect = Extract<Effect, { kind: 'dust' }>;

export interface SceneSprites {
	launcher: HTMLImageElement | null;
	explosions: HTMLImageElement[];
	supplied: Partial<Record<ShootdownAssetId, HTMLImageElement>>;
}

export interface SceneExtras {
	clouds: readonly Cloud[];
	effects: readonly Effect[];
	/** Running time in milliseconds, for blinking warnings */
	timeMs: number;
	shakeX?: number;
	shakeY?: number;
	/** Stops parallax, sweeps and debris; set from the game's reduced-motion flag */
	reducedMotion?: boolean;
	/** A static capture for the score card, so it records no miss marks */
	preview?: boolean;
}

let sprites: SceneSprites = { launcher: null, explosions: [], supplied: {} };
let loading: Promise<SceneSprites> | undefined;

/** Loads the launcher, explosion frames and any supplied sprites once, then reuses them */
export function loadSceneSprites(): Promise<SceneSprites> {
	loading ??= (async () => {
		const [launcher, explosions, supplied] = await Promise.all([
			loadImage(spriteSrc('patriotLauncher')),
			Promise.all(explosionFrames().map(loadImage)),
			Promise.all(
				CANVAS_ASSETS.map(async (id) => {
					const src = suppliedShootdownAsset(id);
					return [id, src ? await loadImage(src) : null] as const;
				})
			)
		]);
		sprites = {
			launcher,
			explosions: explosions.filter((image): image is HTMLImageElement => image !== null),
			supplied: Object.fromEntries(supplied.filter(([, image]) => image !== null))
		};
		return sprites;
	})();
	return loading;
}

export function sceneSprites(): SceneSprites {
	return sprites;
}

// --- Machines --------------------------------------------------------------------------------

interface DartOptions {
	angle?: number;
	fill?: string;
	outline?: string;
	mega?: boolean;
	timeMs?: number;
	warning?: boolean;
	blinkOn?: boolean;
	alpha?: number;
}

/**
 * The Shahed delta: a swept wing with panel seams, a spine, a nose sensor, a spinning tail
 * propeller and a blinking port light. Warning drones carry a rotating dashed reticle.
 */
function drawShahed(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	width: number,
	height: number,
	options: DartOptions = {}
): void {
	const { angle = 0, mega = false } = options;
	const image = sprites.supplied[mega ? 'shahedMega' : 'shahed'];
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(angle);
	if (options.alpha !== undefined) ctx.globalAlpha = options.alpha;
	if (image) {
		ctx.drawImage(image, -width / 2, -height / 2, width, height);
		ctx.restore();
		return;
	}

	const halfW = width / 2;
	const halfH = height / 2;
	const timeMs = options.timeMs ?? 0;
	ctx.lineJoin = 'round';
	ctx.lineWidth = mega ? 3.2 : 2.2;
	ctx.strokeStyle = options.outline ?? INK;
	ctx.fillStyle = options.fill ?? (mega ? BOSS_GREY : DRONE_GREY);

	// Delta wing silhouette, nose down
	ctx.beginPath();
	ctx.moveTo(0, halfH);
	ctx.lineTo(halfW, -halfH * 0.78);
	ctx.lineTo(halfW * 0.34, -halfH * 0.55);
	ctx.lineTo(0, -halfH * 0.86);
	ctx.lineTo(-halfW * 0.34, -halfH * 0.55);
	ctx.lineTo(-halfW, -halfH * 0.78);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();

	// Panel seams on the wings
	ctx.strokeStyle = 'rgba(255,255,255,0.26)';
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.moveTo(0, halfH * 0.82);
	ctx.lineTo(halfW * 0.72, -halfH * 0.52);
	ctx.moveTo(0, halfH * 0.82);
	ctx.lineTo(-halfW * 0.72, -halfH * 0.52);
	ctx.stroke();

	// Center spine and nose sensor
	ctx.fillStyle = 'rgba(255,255,255,0.16)';
	ctx.beginPath();
	ctx.moveTo(0, halfH * 0.9);
	ctx.lineTo(halfW * 0.14, -halfH * 0.5);
	ctx.lineTo(-halfW * 0.14, -halfH * 0.5);
	ctx.closePath();
	ctx.fill();
	ctx.fillStyle = INK;
	ctx.beginPath();
	ctx.ellipse(0, halfH * 0.58, halfW * 0.1, halfH * 0.12, 0, 0, TAU);
	ctx.fill();
	ctx.fillStyle = 'rgba(255,255,255,0.6)';
	ctx.beginPath();
	ctx.arc(-halfW * 0.03, halfH * 0.54, halfW * 0.03, 0, TAU);
	ctx.fill();

	// Spinning tail propeller
	ctx.save();
	ctx.translate(0, -halfH * 0.8);
	ctx.rotate(timeMs / 26);
	ctx.strokeStyle = 'rgba(17,17,17,0.55)';
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.ellipse(0, 0, halfW * 0.34, halfH * 0.09, 0, 0, TAU);
	ctx.stroke();
	ctx.restore();

	// Wingtip finlets
	ctx.strokeStyle = INK;
	ctx.lineWidth = mega ? 2.4 : 1.8;
	ctx.beginPath();
	ctx.moveTo(halfW, -halfH * 0.78);
	ctx.lineTo(halfW, -halfH * 1.08);
	ctx.moveTo(-halfW, -halfH * 0.78);
	ctx.lineTo(-halfW, -halfH * 1.08);
	ctx.stroke();

	// Blinking port light
	if (options.blinkOn) {
		ctx.fillStyle = TIE_RED;
		ctx.beginPath();
		ctx.arc(halfW - 1, -halfH * 0.72, 1.6, 0, TAU);
		ctx.fill();
	}

	// Warning reticle
	if (options.warning) {
		ctx.globalAlpha = options.blinkOn ? 0.9 : 0.45;
		ctx.strokeStyle = TIE_RED;
		ctx.lineWidth = 1.6;
		ctx.setLineDash([3, 3]);
		ctx.lineDashOffset = -(timeMs / 40) % 6;
		ctx.beginPath();
		ctx.arc(0, 0, halfW * 1.25, 0, TAU);
		ctx.stroke();
		ctx.setLineDash([]);
	}
	ctx.restore();
}

/** The Mega-Shahed: the dart grown into an armored airship with a pulsing core */
function drawBoss(
	ctx: CanvasRenderingContext2D,
	boss: Boss,
	timeMs: number,
	blinkOn: boolean
): void {
	const cx = boss.x + BOSS_WIDTH / 2;
	const cy = boss.y + BOSS_HEIGHT / 2;
	const damage = 1 - boss.hitPoints / boss.maxHitPoints;

	// Damage smoke pours off the hull as its hit points fall
	if (damage > 0) {
		for (let i = 0; i < 4; i++) {
			const rise = (timeMs / 900 + i / 4) % 1;
			ctx.globalAlpha = damage * 0.4 * (1 - rise);
			ctx.fillStyle = i % 2 ? SMOKE : DARK_SMOKE;
			ctx.beginPath();
			ctx.arc(cx + Math.sin(i * 2.1 + timeMs / 400) * 10, cy - 8 - rise * 28, 3 + rise * 7, 0, TAU);
			ctx.fill();
		}
		ctx.globalAlpha = 1;
	}

	drawShahed(ctx, cx, cy, BOSS_WIDTH, BOSS_HEIGHT, {
		mega: true,
		fill: BOSS_GREY,
		timeMs,
		blinkOn
	});

	ctx.save();
	ctx.translate(cx, cy);
	ctx.lineJoin = 'round';

	// Armor plates along the spine
	ctx.strokeStyle = INK;
	ctx.lineWidth = 1.5;
	for (let i = 0; i < 3; i++) {
		ctx.fillStyle = i % 2 ? '#23262b' : '#353a41';
		ctx.beginPath();
		ctx.roundRect(-8, -11 + i * 8, 16, 6, 2);
		ctx.fill();
		ctx.stroke();
	}

	// Pulsing red core, faster as the hull weakens
	const pulse = 0.55 + 0.45 * Math.sin(timeMs / (140 - damage * 80));
	ctx.globalAlpha = 0.5 + pulse * 0.5;
	ctx.fillStyle = TIE_RED;
	ctx.beginPath();
	ctx.arc(0, 2, 4.5, 0, TAU);
	ctx.fill();
	ctx.fillStyle = EXPLOSION_YELLOW;
	ctx.beginPath();
	ctx.arc(0, 2, 2.2, 0, TAU);
	ctx.fill();
	ctx.globalAlpha = 1;

	// Twin engine propellers
	for (const side of [-1, 1]) {
		ctx.save();
		ctx.translate(side * BOSS_WIDTH * 0.26, -2);
		ctx.rotate((timeMs / 30) * side);
		ctx.strokeStyle = 'rgba(17,17,17,0.6)';
		ctx.lineWidth = 1.4;
		ctx.beginPath();
		ctx.ellipse(0, 0, 7, 1.6, 0, 0, TAU);
		ctx.stroke();
		ctx.restore();
	}
	ctx.restore();

	// Hit point pips above the Mega-Shahed: filled for remaining, hollow for lost. The row is
	// clamped into the playfield so a boss at the edge keeps all its pips readable.
	const pip = 6;
	const gap = 2;
	const total = boss.maxHitPoints * (pip + gap) - gap;
	const startX = Math.min(Math.max(cx - total / 2, 4), WORLD_WIDTH - total - 4);
	ctx.save();
	ctx.lineWidth = 1.5;
	ctx.strokeStyle = INK;
	for (let i = 0; i < boss.maxHitPoints; i++) {
		ctx.fillStyle = i < boss.hitPoints ? TIE_RED : PAPER;
		const x = startX + i * (pip + gap);
		ctx.fillRect(x, boss.y - 12, pip, pip);
		ctx.strokeRect(x, boss.y - 12, pip, pip);
	}
	ctx.restore();
}

/** The mascot blimp: a striped envelope, tail fins, a gondola with windows and a propeller */
function drawBlimp(ctx: CanvasRenderingContext2D, blimp: Blimp, timeMs: number): void {
	const image = sprites.supplied.blimp;
	if (image) {
		ctx.drawImage(image, blimp.x, BLIMP_TOP, BLIMP_WIDTH, BLIMP_HEIGHT);
		return;
	}
	const cx = blimp.x + BLIMP_WIDTH / 2;
	const cy = BLIMP_TOP + BLIMP_HEIGHT / 2;
	const back = -blimp.direction;
	ctx.save();
	ctx.translate(cx, cy);
	ctx.lineJoin = 'round';
	ctx.lineWidth = 2.5;
	ctx.strokeStyle = INK;

	// Tail fins
	ctx.fillStyle = TIE_RED;
	ctx.beginPath();
	ctx.moveTo(back * 18, 0);
	ctx.lineTo(back * 31, -11);
	ctx.lineTo(back * 29, 0);
	ctx.lineTo(back * 31, 11);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();

	// Envelope
	ctx.beginPath();
	ctx.ellipse(0, -2, BLIMP_WIDTH / 2 - 3, BLIMP_HEIGHT / 2 - 4, 0, 0, TAU);
	ctx.fillStyle = SKIN;
	ctx.fill();
	ctx.stroke();

	// A red band, clipped to the envelope
	ctx.save();
	ctx.beginPath();
	ctx.ellipse(0, -2, BLIMP_WIDTH / 2 - 3, BLIMP_HEIGHT / 2 - 4, 0, 0, TAU);
	ctx.clip();
	ctx.fillStyle = TIE_RED;
	ctx.fillRect(-BLIMP_WIDTH / 2, -6, BLIMP_WIDTH, 5);
	ctx.restore();

	// Gondola with paper windows
	ctx.fillStyle = KHAKI;
	ctx.beginPath();
	ctx.roundRect(-10, 7, 20, 7, 2);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = PAPER;
	for (let i = 0; i < 3; i++) ctx.fillRect(-7 + i * 6, 9, 3, 2.5);

	// Spinning propeller at the gondola's back
	ctx.save();
	ctx.translate(back * 11, 10);
	ctx.rotate(timeMs / 26);
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.ellipse(0, 0, 1, 4, 0, 0, TAU);
	ctx.stroke();
	ctx.restore();
	ctx.restore();
}

/** The interceptor missile: a finned rocket with a flickering flame and a smoking trail */
function drawMissile(ctx: CanvasRenderingContext2D, missile: Missile, timeMs: number): void {
	const { x, y } = missile;
	const half = MISSILE_WIDTH / 2;
	const tail = y + MISSILE_HEIGHT;

	// Smoke trail behind the tail, drifting and spreading as it lags
	ctx.save();
	for (let i = 0; i < 7; i++) {
		const drift = Math.sin(timeMs / 55 + i * 1.7) * (1.5 + i * 0.7);
		ctx.globalAlpha = 0.5 * (1 - i / 7);
		ctx.fillStyle = i < 2 ? SMOKE : 'rgba(228,230,234,0.9)';
		ctx.beginPath();
		ctx.arc(x + drift, tail + 5 + i * 8, 2.4 + i * 1.05, 0, TAU);
		ctx.fill();
	}
	ctx.globalAlpha = 0.45;
	ctx.strokeStyle = PAPER;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(x, tail);
	ctx.lineTo(x, tail + 30);
	ctx.stroke();
	ctx.restore();

	// Flickering exhaust flame
	const flicker = 6 + Math.sin(timeMs / 24) * 2.2;
	ctx.fillStyle = FLAME;
	ctx.beginPath();
	ctx.moveTo(x - 3, tail);
	ctx.lineTo(x, tail + flicker + 3);
	ctx.lineTo(x + 3, tail);
	ctx.closePath();
	ctx.fill();
	ctx.fillStyle = EXPLOSION_YELLOW;
	ctx.beginPath();
	ctx.moveTo(x - 1.5, tail);
	ctx.lineTo(x, tail + flicker * 0.6);
	ctx.lineTo(x + 1.5, tail);
	ctx.closePath();
	ctx.fill();

	// Body, nose cone, band and tail fins
	ctx.lineJoin = 'round';
	ctx.lineWidth = 1.8;
	ctx.strokeStyle = INK;
	ctx.fillStyle = PAPER;
	ctx.beginPath();
	ctx.moveTo(x, y - 4);
	ctx.quadraticCurveTo(x + half + 1, y + 2, x + half, y + 10);
	ctx.lineTo(x + half, tail);
	ctx.lineTo(x - half, tail);
	ctx.lineTo(x - half, y + 10);
	ctx.quadraticCurveTo(x - half - 1, y + 2, x, y - 4);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = TIE_RED;
	ctx.beginPath();
	ctx.moveTo(x, y - 4);
	ctx.lineTo(x + half, y + 3.5);
	ctx.lineTo(x - half, y + 3.5);
	ctx.closePath();
	ctx.fill();
	ctx.fillStyle = DRONE_GREY;
	ctx.fillRect(x - half, y + 8, half * 2, 2.5);
	ctx.fillStyle = TIE_RED;
	for (const side of [-1, 1]) {
		ctx.beginPath();
		ctx.moveTo(x + side * half, tail - 4);
		ctx.lineTo(x + side * (half + 3), tail + 1);
		ctx.lineTo(x + side * half, tail + 1);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
	}

	// Muzzle flash while the missile is still leaving the launcher
	if (tail > LAUNCHER_TOP - 26) {
		ctx.save();
		ctx.translate(x, tail + 2);
		ctx.globalAlpha = 0.8;
		fillStar(ctx, 8 + Math.sin(timeMs / 30) * 2, 0.4, 4, EXPLOSION_YELLOW);
		ctx.restore();
	}
}

/** The launcher on the ground: the supplied sprite, or a chunky truck with a missile rack */
function drawLauncher(ctx: CanvasRenderingContext2D, x: number, visible: boolean): void {
	if (!visible) return;
	const width = 70;
	const height = (width * 104) / 170;
	const bottom = LAUNCHER_TOP + LAUNCHER_HEIGHT + 4;
	if (sprites.launcher) {
		ctx.drawImage(sprites.launcher, x - width / 2, bottom - height, width, height);
		return;
	}
	ctx.save();
	ctx.translate(x, bottom);
	ctx.lineJoin = 'round';
	ctx.lineWidth = 2.5;
	ctx.strokeStyle = INK;

	// Wheels
	ctx.fillStyle = INK;
	for (const side of [-1, 1]) {
		ctx.beginPath();
		ctx.arc(side * 22, -5, 6, 0, TAU);
		ctx.fill();
	}

	// Truck bed
	ctx.fillStyle = KHAKI;
	ctx.beginPath();
	ctx.roundRect(-28, -18, 56, 13, 3);
	ctx.fill();
	ctx.stroke();

	// Angled launcher rack with four missile tubes
	ctx.save();
	ctx.translate(0, -18);
	ctx.rotate(-0.28);
	ctx.fillStyle = '#5c6745';
	ctx.beginPath();
	ctx.roundRect(-20, -16, 40, 16, 3);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = PAPER;
	for (let i = 0; i < 2; i++) {
		for (let j = 0; j < 2; j++) {
			ctx.beginPath();
			ctx.roundRect(-16 + i * 17, -13 + j * 6, 12, 4, 2);
			ctx.fill();
			ctx.stroke();
		}
	}
	ctx.restore();

	// Hazard stripe on the bumper
	ctx.fillStyle = EXPLOSION_YELLOW;
	ctx.fillRect(-28, -19, 56, 3);
	ctx.restore();
}

/** Sandbag bunkers with a soft shadow and a highlight on every bag */
function drawBunkers(ctx: CanvasRenderingContext2D, state: ShootdownState): void {
	ctx.save();

	// Shadows first, so overlapping bags stay clean
	ctx.fillStyle = 'rgba(17,17,17,0.16)';
	for (const bunker of state.bunkers) {
		ctx.beginPath();
		ctx.ellipse(
			bunker.x + BUNKER_WIDTH / 2,
			bunker.y + BUNKER_HEIGHT + 2,
			BUNKER_WIDTH / 2,
			3,
			0,
			0,
			TAU
		);
		ctx.fill();
	}

	ctx.lineWidth = 1.5;
	ctx.strokeStyle = INK;
	for (const bunker of state.bunkers) {
		bunker.sandbags.forEach((hitPoints, index) => {
			if (hitPoints <= 0) return;
			const x = bunker.x + (index % BUNKER_COLUMNS) * SANDBAG_WIDTH;
			const y = bunker.y + Math.floor(index / BUNKER_COLUMNS) * SANDBAG_HEIGHT;
			// Damaged sandbags turn paler, so damage does not rely on color alone: they also shrink
			const damaged = hitPoints < SANDBAG_HIT_POINTS;
			const inset = damaged ? 1 : 0;
			ctx.fillStyle = damaged ? SAND : SANDBAG;
			ctx.beginPath();
			ctx.roundRect(
				x + inset,
				y + inset,
				SANDBAG_WIDTH - inset * 2,
				SANDBAG_HEIGHT - inset * 2,
				2.5
			);
			ctx.fill();
			ctx.stroke();
			ctx.strokeStyle = 'rgba(255,255,255,0.35)';
			ctx.beginPath();
			ctx.moveTo(x + 2, y + 2);
			ctx.lineTo(x + SANDBAG_WIDTH - 2, y + 2);
			ctx.stroke();
			ctx.strokeStyle = INK;
		});
	}
	ctx.restore();
}

/** The dive warning: a pulsing triangle over the target, with a dashed line to the ground */
function drawWarningMarker(
	ctx: CanvasRenderingContext2D,
	x: number,
	blinkOn: boolean,
	timeMs: number
): void {
	const y = LAUNCHER_TOP - 26;
	ctx.save();
	ctx.lineJoin = 'round';
	ctx.lineWidth = 2.5;
	ctx.strokeStyle = INK;
	ctx.fillStyle = blinkOn ? TIE_RED : EXPLOSION_YELLOW;
	ctx.beginPath();
	ctx.moveTo(x, y - 10);
	ctx.lineTo(x + 11, y + 9);
	ctx.lineTo(x - 11, y + 9);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = INK;
	ctx.fillRect(x - 1.3, y - 4, 2.6, 7);
	ctx.fillRect(x - 1.3, y + 4.5, 2.6, 2.6);

	// Pulsing ring around the marker
	ctx.strokeStyle = TIE_RED;
	ctx.globalAlpha = blinkOn ? 0.75 : 0.35;
	ctx.lineWidth = 1.8;
	ctx.beginPath();
	ctx.arc(x, y, 15 + Math.sin(timeMs / 130) * 2, 0, TAU);
	ctx.stroke();
	ctx.globalAlpha = 1;

	// Dashed guide line down to the ground
	ctx.setLineDash([4, 4]);
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(x, y + 12);
	ctx.lineTo(x, GROUND_Y);
	ctx.stroke();
	ctx.restore();
}

/** A diving drone with an exhaust trail along its flight path */
function drawDiver(
	ctx: CanvasRenderingContext2D,
	diver: Diver,
	timeMs: number,
	reduced: boolean
): void {
	const angle = Math.atan2(diver.vy, diver.vx) - Math.PI / 2;
	const back = Math.atan2(-diver.vy, -diver.vx);
	ctx.save();
	for (let i = 0; i < 6; i++) {
		const distance = 10 + i * 7;
		const jitter = reduced ? 0 : Math.sin(timeMs / 70 + i * 1.9) * 1.8;
		ctx.globalAlpha = 0.42 * (1 - i / 6);
		ctx.fillStyle = i < 2 ? FLAME : SMOKE;
		ctx.beginPath();
		ctx.arc(
			diver.x + Math.cos(back) * distance + jitter,
			diver.y + Math.sin(back) * distance + Math.cos(timeMs / 90 + i) * 1.2,
			2 + i * 0.8,
			0,
			TAU
		);
		ctx.fill();
	}
	ctx.restore();
	drawShahed(ctx, diver.x, diver.y, DRONE_WIDTH, DRONE_HEIGHT, { angle, timeMs });
}

/** A destroyed drone tumbling down with a short smoke trail, fading out as it falls */
function drawWreck(ctx: CanvasRenderingContext2D, wreck: Wreck, timeMs: number): void {
	const fade = Math.max(0, 1 - wreck.ageMs / 1400);
	for (let i = 0; i < 4; i++) {
		ctx.globalAlpha = fade * 0.3 * (1 - i / 4);
		ctx.fillStyle = i % 2 ? SMOKE : DARK_SMOKE;
		ctx.beginPath();
		ctx.arc(wreck.x - wreck.vx * 0.02 * i, wreck.y - wreck.vy * 0.02 * i, 2 + i, 0, TAU);
		ctx.fill();
	}
	ctx.globalAlpha = 1;
	drawShahed(
		ctx,
		wreck.x,
		wreck.y,
		wreck.mega ? BOSS_WIDTH : DRONE_WIDTH,
		wreck.mega ? BOSS_HEIGHT : DRONE_HEIGHT,
		{ angle: wreck.angle, fill: DRONE_GREY, mega: wreck.mega, timeMs, alpha: fade }
	);
}

// --- Effects ---------------------------------------------------------------------------------

/** A filled star with alternating outer and inner radii */
function fillStar(
	ctx: CanvasRenderingContext2D,
	radius: number,
	inner: number,
	points: number,
	fill: string
): void {
	ctx.beginPath();
	for (let i = 0; i < points * 2; i++) {
		const r = i % 2 === 0 ? radius : radius * inner;
		const angle = (i / (points * 2)) * TAU - Math.PI / 2;
		const x = Math.cos(angle) * r;
		const y = Math.sin(angle) * r;
		if (i === 0) ctx.moveTo(x, y);
		else ctx.lineTo(x, y);
	}
	ctx.closePath();
	ctx.fillStyle = fill;
	ctx.fill();
}

interface Shard {
	angle: number;
	speed: number;
	spin: number;
	size: number;
	tone: number;
}

// Debris is deterministic per explosion, so it is rolled once and reused every frame
const shardCache = new WeakMap<ExplosionEffect, Shard[]>();

function shardsOf(effect: ExplosionEffect): Shard[] {
	let shards = shardCache.get(effect);
	if (!shards) {
		const random = createRandom(
			(Math.round(effect.x) * 7919 + Math.round(effect.y) * 131 + 17) >>> 0
		);
		shards = Array.from({ length: 9 }, () => ({
			angle: random() * TAU,
			speed: 0.4 + random() * 0.9,
			spin: (random() - 0.5) * 12,
			size: 2 + random() * 4,
			tone: random()
		}));
		shardCache.set(effect, shards);
	}
	return shards;
}

function easeOutBack(t: number): number {
	const c = 1.70158;
	return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
}

/** A layered burst: shockwave, rolling smoke, hot fire, tumbling debris and sparks */
function drawExplosion(
	ctx: CanvasRenderingContext2D,
	effect: ExplosionEffect,
	reduced: boolean
): void {
	const progress = Math.min(1, effect.ageMs / effect.durationMs);
	const size = effect.size;
	const ease = 1 - (1 - progress) * (1 - progress);
	ctx.save();
	ctx.translate(effect.x, effect.y);

	// Shockwave ring
	if (!reduced) {
		ctx.globalAlpha = (1 - progress) * 0.6;
		ctx.strokeStyle = PAPER;
		ctx.lineWidth = 2.5 * (1 - progress) + 0.5;
		ctx.beginPath();
		ctx.arc(0, 0, size * (0.25 + ease * 0.85), 0, TAU);
		ctx.stroke();
	}

	// Rolling smoke puffs behind the fire
	for (let i = 0; i < 6; i++) {
		const angle = (i / 6) * TAU + 0.4;
		const radius = size * (0.12 + ease * 0.42);
		const puff = size * (0.11 + progress * 0.16) * (i % 2 ? 0.8 : 1.1);
		ctx.globalAlpha = (1 - progress) * 0.34;
		ctx.fillStyle = i % 2 ? DARK_SMOKE : SMOKE;
		ctx.beginPath();
		ctx.arc(
			Math.cos(angle) * radius,
			Math.sin(angle) * radius - size * progress * 0.12,
			puff,
			0,
			TAU
		);
		ctx.fill();
	}

	const frames = sprites.explosions;
	if (frames.length > 0) {
		const scale = 0.35 + 0.65 * Math.min(1, progress / 0.4);
		const frame = frames[Math.min(frames.length - 1, Math.floor(progress * frames.length))];
		ctx.globalAlpha = progress < 0.5 ? 1 : Math.max(0, 1 - (progress - 0.5) / 0.5);
		ctx.drawImage(frame, (-size * scale) / 2, (-size * scale) / 2, size * scale, size * scale);
	} else {
		// Layered fire: flame, hot yellow, white core
		const burst = size * (0.3 + 0.7 * Math.min(1, progress / 0.25));
		ctx.globalAlpha = progress < 0.7 ? 1 : Math.max(0, 1 - (progress - 0.7) / 0.3);
		fillStar(ctx, burst * 0.52, 0.6, 10, FLAME);
		fillStar(ctx, burst * 0.38, 0.62, 9, EXPLOSION_YELLOW);
		fillStar(ctx, burst * 0.22, 0.55, 8, PAPER);
	}

	// Tumbling debris thrown from the burst
	if (!reduced) {
		ctx.globalAlpha = (1 - progress) * 0.85;
		for (const shard of shardsOf(effect)) {
			const distance = size * shard.speed * ease;
			ctx.save();
			ctx.translate(
				Math.cos(shard.angle) * distance,
				Math.sin(shard.angle) * distance + size * 0.3 * progress * progress
			);
			ctx.rotate(shard.spin * progress);
			ctx.fillStyle = shard.tone > 0.72 ? TIE_RED : shard.tone > 0.4 ? DARK_SMOKE : DRONE_GREY;
			ctx.fillRect(-shard.size / 2, -shard.size / 4, shard.size, shard.size / 2);
			ctx.restore();
		}

		// Sparks streaking out of the core
		ctx.globalAlpha = 1 - progress;
		ctx.fillStyle = EXPLOSION_YELLOW;
		for (let i = 0; i < 6; i++) {
			const angle = (i / 6) * TAU + 0.9;
			const distance = size * (0.15 + ease * (0.5 + (i % 3) * 0.12));
			ctx.beginPath();
			ctx.arc(
				Math.cos(angle) * distance,
				Math.sin(angle) * distance,
				1.4 * (1 - progress) + 0.4,
				0,
				TAU
			);
			ctx.fill();
		}
	}
	ctx.restore();
}

/** A sticker-like score tag that pops in, hangs, then drifts up and fades */
function drawPopup(ctx: CanvasRenderingContext2D, effect: PopupEffect): void {
	const progress = Math.min(1, effect.ageMs / effect.durationMs);
	const pop = progress < 0.2 ? easeOutBack(progress / 0.2) : 1;
	ctx.save();
	ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (progress - 0.55) / 0.45));
	ctx.translate(effect.x, effect.y - 20 - progress * 18);
	ctx.scale(pop, pop);
	ctx.rotate(-0.06);
	ctx.font = `bold 15px ${DISPLAY_FONT}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	const width = ctx.measureText(effect.text).width + 12;
	ctx.fillStyle = PAPER;
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.roundRect(-width / 2, -10, width, 20, 6);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = INK;
	ctx.fillText(effect.text, 0, 1);
	ctx.restore();
}

/** Sand kicked up by a missile hitting a bunker */
function drawDust(ctx: CanvasRenderingContext2D, effect: DustEffect, reduced: boolean): void {
	const progress = Math.min(1, effect.ageMs / effect.durationMs);
	const spread = reduced ? 0.4 : progress;
	ctx.save();
	ctx.translate(effect.x, effect.y);
	for (let i = 0; i < 5; i++) {
		const offset = (i - 2) / 2;
		ctx.globalAlpha = (1 - progress) * 0.8;
		ctx.fillStyle = SAND;
		ctx.strokeStyle = 'rgba(17,17,17,0.45)';
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		ctx.arc(
			offset * (5 + spread * 12),
			-spread * 6 - Math.abs(offset) * 3,
			2.4 + progress * 3,
			0,
			TAU
		);
		ctx.fill();
		ctx.stroke();
	}
	// Grains falling back down
	ctx.fillStyle = SANDBAG;
	for (let i = 0; i < 4; i++) {
		ctx.beginPath();
		ctx.arc((i - 1.5) * 5, 3 - progress * progress * 18, 1, 0, TAU);
		ctx.fill();
	}
	ctx.restore();
}

function drawEffect(ctx: CanvasRenderingContext2D, effect: Effect, reduced: boolean): void {
	if (effect.kind === 'explosion') drawExplosion(ctx, effect, reduced);
	else if (effect.kind === 'popup') drawPopup(ctx, effect);
	else drawDust(ctx, effect, reduced);
}

// --- Miss marks ------------------------------------------------------------------------------

interface MissMark {
	x: number;
	at: number;
}

interface StateMemory {
	missiles: Missile[];
	effects: readonly Effect[];
	misses: MissMark[];
	phase: ShootdownState['phase'];
	invulnerableMs: number;
	hitAt: number;
}

const MISS_MARK_MS = 520;
const HIT_FLASH_MS = 420;
const memories = new WeakMap<ShootdownState, StateMemory>();

/**
 * Notices missiles that left the sky without producing an explosion or dust effect, and the
 * moment a life was lost (the invulnerability window opening). This is bookkeeping for purely
 * visual feedback; the simulation itself is never touched.
 */
function rememberScene(
	state: ShootdownState,
	extras: SceneExtras
): { misses: MissMark[]; hitAt: number } {
	const memory = memories.get(state);
	if (!memory) {
		memories.set(state, {
			missiles: [...state.missiles],
			effects: extras.effects,
			misses: [],
			phase: state.phase,
			invulnerableMs: state.invulnerableMs,
			hitAt: -Infinity
		});
		return { misses: [], hitAt: -Infinity };
	}
	if (extras.preview) return { misses: [], hitAt: -Infinity };
	const removed = memory.missiles.filter((missile) => !state.missiles.includes(missile));
	const hitSomething = extras.effects.some(
		(effect) => !memory.effects.includes(effect) && effect.kind !== 'popup'
	);
	// Both frames have to be in play: the intermission clears leftover missiles without a hit
	if (
		memory.phase === 'playing' &&
		state.phase === 'playing' &&
		removed.length > 0 &&
		!hitSomething
	) {
		for (const missile of removed) memory.misses.push({ x: missile.x, at: extras.timeMs });
	}
	if (memory.invulnerableMs <= 0 && state.invulnerableMs > 0) memory.hitAt = extras.timeMs;
	memory.missiles = [...state.missiles];
	memory.effects = extras.effects;
	memory.phase = state.phase;
	memory.invulnerableMs = state.invulnerableMs;
	memory.misses = memory.misses.filter((mark) => extras.timeMs - mark.at < MISS_MARK_MS);
	return { misses: memory.misses, hitAt: memory.hitAt };
}

/** A small red reticle and a puff at the top edge where a missile flew past everything */
function drawMissMark(
	ctx: CanvasRenderingContext2D,
	mark: MissMark,
	timeMs: number,
	reduced: boolean
): void {
	const age = timeMs - mark.at;
	if (age < 0 || age > MISS_MARK_MS) return;
	const progress = age / MISS_MARK_MS;
	const spread = reduced ? 0 : progress;
	ctx.save();
	ctx.globalAlpha = (1 - progress) * 0.8;
	ctx.fillStyle = SMOKE;
	for (let i = 0; i < 4; i++) {
		ctx.beginPath();
		ctx.arc(
			mark.x + (i - 1.5) * 4 * (1 + spread),
			12 - i * 2 - spread * 12,
			2 + spread * 4,
			0,
			TAU
		);
		ctx.fill();
	}
	ctx.strokeStyle = TIE_RED;
	ctx.lineWidth = 1.5;
	const radius = 5 + spread * 6;
	ctx.beginPath();
	ctx.moveTo(mark.x - radius, 12 - radius);
	ctx.lineTo(mark.x - radius * 0.4, 12 - radius * 0.4);
	ctx.moveTo(mark.x + radius, 12 - radius);
	ctx.lineTo(mark.x + radius * 0.4, 12 - radius * 0.4);
	ctx.stroke();
	ctx.restore();
}

// --- Scene -----------------------------------------------------------------------------------

/** Draws the whole playfield in world units */
export function drawScene(
	context: CanvasRenderingContext2D,
	state: ShootdownState,
	extras: SceneExtras
): void {
	const reduced = extras.reducedMotion ?? false;
	const blinkOn = Math.floor(extras.timeMs / 120) % 2 === 0;
	const { misses, hitAt } = rememberScene(state, extras);

	context.save();
	drawAirspace(context, extras.timeMs, reduced);
	for (const cloud of extras.clouds) {
		drawCloudShape(context, cloud, sprites.supplied.cloud ?? null, extras.timeMs, reduced);
	}

	// The battlefield shakes; the HUD below does not
	context.save();
	context.translate(extras.shakeX ?? 0, extras.shakeY ?? 0);
	drawGroundBand(context);

	if (state.blimp) drawBlimp(context, state.blimp, extras.timeMs);
	drawBunkers(context, state);

	const { formation } = state;
	for (const drone of formation.drones) {
		if (!drone.alive) continue;
		const rect = droneRect(formation, drone);
		const warning = drone.warningMs > 0;
		drawShahed(
			context,
			rect.left + DRONE_WIDTH / 2,
			rect.top + DRONE_HEIGHT / 2,
			DRONE_WIDTH,
			DRONE_HEIGHT,
			{
				fill: warning && blinkOn ? TIE_RED : DRONE_GREY,
				timeMs: extras.timeMs,
				warning,
				blinkOn
			}
		);
		if (warning) drawWarningMarker(context, drone.targetX, blinkOn, extras.timeMs);
	}

	for (const diver of state.divers) drawDiver(context, diver, extras.timeMs, reduced);
	for (const wreck of state.wrecks) drawWreck(context, wreck, extras.timeMs);
	if (state.boss) drawBoss(context, state.boss, extras.timeMs, blinkOn);
	for (const missile of state.missiles) drawMissile(context, missile, extras.timeMs);

	const blinking = state.invulnerableMs > 0 && state.phase !== 'over';
	drawLauncher(context, state.launcherX, !blinking || blinkOn);

	for (const effect of extras.effects) drawEffect(context, effect, reduced);
	drawReloadRing(context, state.launcherX, state.reloadMs);
	for (const mark of misses) drawMissMark(context, mark, extras.timeMs, reduced);

	// White flash from a big explosion
	let flash = 0;
	for (const effect of extras.effects) {
		if (effect.kind !== 'explosion' || effect.size < 70) continue;
		const progress = effect.ageMs / effect.durationMs;
		if (progress < 0.35) flash = Math.max(flash, (1 - progress / 0.35) * 0.32);
	}
	if (flash > 0 && !reduced) {
		context.fillStyle = `rgba(255,255,255,${flash})`;
		context.fillRect(-20, -20, WORLD_WIDTH + 40, WORLD_HEIGHT + 40);
	}
	context.restore();

	// A red edge pulse right after a life is lost (not on the game-over frame, which would freeze)
	const hitAge = extras.timeMs - hitAt;
	if (!reduced && state.phase !== 'over' && hitAge >= 0 && hitAge < HIT_FLASH_MS) {
		const strength = 1 - hitAge / HIT_FLASH_MS;
		context.fillStyle = `rgba(229,72,77,${0.16 * strength})`;
		context.fillRect(-20, -20, WORLD_WIDTH + 40, WORLD_HEIGHT + 40);
		context.strokeStyle = `rgba(229,72,77,${0.5 * strength})`;
		context.lineWidth = 10;
		context.strokeRect(-5, -5, WORLD_WIDTH + 10, WORLD_HEIGHT + 10);
	}

	drawEdgeTicks(context);
	drawRadar(context, state, extras.timeMs, blinkOn, reduced);
	context.restore();
}

/** Draws the scene letterboxed into a square, for the shared score card */
export function drawScenePreview(
	context: CanvasRenderingContext2D,
	state: ShootdownState,
	extras: SceneExtras,
	x: number,
	y: number,
	size: number
): void {
	const scale = size / WORLD_HEIGHT;
	context.save();
	context.beginPath();
	context.rect(x, y, size, size);
	context.clip();
	context.fillStyle = SAND;
	context.fillRect(x, y, size, size);
	context.translate(x + (size - WORLD_WIDTH * scale) / 2, y);
	context.scale(scale, scale);
	drawScene(context, state, { ...extras, shakeX: 0, shakeY: 0, preview: true });
	context.restore();
}
