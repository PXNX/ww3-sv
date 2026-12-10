/*
 * The radar-style HUD over the Shahed Shootdown sky: a small plan-position scope in the corner
 * with a sweeping beam and afterglow blips for every hostile, edge rangefinder ticks, and a reload
 * ring at the launcher's muzzle. It only reads the public simulation state to place the blips and
 * never changes it; the sweep and the pulses stop under reduced motion.
 */
import {
	BLIMP_HEIGHT,
	BLIMP_TOP,
	BLIMP_WIDTH,
	BOSS_HEIGHT,
	BOSS_WIDTH,
	LAUNCHER_TOP,
	MISSILE_RELOAD_MS,
	WORLD_WIDTH,
	droneRect,
	type ShootdownState
} from './shootdownStep';
import { EXPLOSION_YELLOW, INK, PAPER, TIE_RED } from './palette';

const TAU = Math.PI * 2;
const SCOPE = { x: WORLD_WIDTH - 34, y: 30, r: 23 };
/** World units that fit between the scope center and its rim */
const SCOPE_RANGE = 430;
const SWEEP_MS = 2400;

type BlipKind = 'drone' | 'alert' | 'boss' | 'friend';

interface Blip {
	x: number;
	y: number;
	kind: BlipKind;
}

/** Every contact in the sky, in world units, newest threat last */
function contacts(state: ShootdownState): Blip[] {
	const blips: Blip[] = [];
	const { formation } = state;
	for (const drone of formation.drones) {
		if (!drone.alive) continue;
		const rect = droneRect(formation, drone);
		blips.push({
			x: (rect.left + rect.right) / 2,
			y: (rect.top + rect.bottom) / 2,
			kind: drone.warningMs > 0 ? 'alert' : 'drone'
		});
	}
	for (const diver of state.divers) blips.push({ x: diver.x, y: diver.y, kind: 'alert' });
	if (state.boss) {
		blips.push({
			x: state.boss.x + BOSS_WIDTH / 2,
			y: state.boss.y + BOSS_HEIGHT / 2,
			kind: 'boss'
		});
	}
	if (state.blimp) {
		blips.push({
			x: state.blimp.x + BLIMP_WIDTH / 2,
			y: BLIMP_TOP + BLIMP_HEIGHT / 2,
			kind: 'friend'
		});
	}
	return blips;
}

function drawScopeGlass(ctx: CanvasRenderingContext2D, timeMs: number, reduced: boolean) {
	const { r } = SCOPE;
	ctx.fillStyle = 'rgba(17,17,17,0.3)';
	ctx.beginPath();
	ctx.arc(0, 0, r, 0, TAU);
	ctx.fill();

	// Grid rings and crosshair
	ctx.strokeStyle = 'rgba(255,255,255,0.28)';
	ctx.lineWidth = 1;
	for (const scale of [0.33, 0.66]) {
		ctx.beginPath();
		ctx.arc(0, 0, r * scale, 0, TAU);
		ctx.stroke();
	}
	ctx.strokeStyle = 'rgba(255,255,255,0.18)';
	ctx.beginPath();
	ctx.moveTo(-r, 0);
	ctx.lineTo(r, 0);
	ctx.moveTo(0, -r);
	ctx.lineTo(0, r);
	ctx.stroke();

	// Graduation ticks around the rim
	ctx.strokeStyle = 'rgba(255,255,255,0.5)';
	for (let i = 0; i < 12; i++) {
		const angle = (i / 12) * TAU;
		const inner = i % 3 === 0 ? r - 5 : r - 3;
		ctx.beginPath();
		ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
		ctx.lineTo(Math.cos(angle) * (r - 1), Math.sin(angle) * (r - 1));
		ctx.stroke();
	}

	// Sweep with a fading wedge of afterglow
	if (!reduced) {
		const sweep = -Math.PI / 2 + ((timeMs / SWEEP_MS) % 1) * TAU;
		const step = 0.055;
		for (let i = 0; i < 14; i++) {
			ctx.fillStyle = `rgba(245,200,58,${0.16 * (1 - i / 14)})`;
			ctx.beginPath();
			ctx.moveTo(0, 0);
			ctx.arc(0, 0, r - 1, sweep - (i + 1) * step, sweep - i * step);
			ctx.closePath();
			ctx.fill();
		}
		ctx.strokeStyle = 'rgba(245,200,58,0.9)';
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		ctx.moveTo(0, 0);
		ctx.lineTo(Math.cos(sweep) * (r - 2), Math.sin(sweep) * (r - 2));
		ctx.stroke();
	}

	// Bezel
	ctx.strokeStyle = 'rgba(17,17,17,0.6)';
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.arc(0, 0, r + 1.5, 0, TAU);
	ctx.stroke();
	ctx.strokeStyle = 'rgba(255,255,255,0.8)';
	ctx.lineWidth = 1.5;
	ctx.beginPath();
	ctx.arc(0, 0, r, 0, TAU);
	ctx.stroke();
}

function drawBlips(
	ctx: CanvasRenderingContext2D,
	state: ShootdownState,
	timeMs: number,
	blinkOn: boolean,
	reduced: boolean
) {
	const originX = state.launcherX;
	const originY = LAUNCHER_TOP;
	const scale = (SCOPE.r - 5) / SCOPE_RANGE;
	const sweep = -Math.PI / 2 + ((timeMs / SWEEP_MS) % 1) * TAU;
	const maxRadius = SCOPE.r - 5;

	for (const blip of contacts(state)) {
		let dx = (blip.x - originX) * scale;
		let dy = (blip.y - originY) * scale;
		const distance = Math.hypot(dx, dy);
		if (distance > maxRadius) {
			dx = (dx / distance) * maxRadius;
			dy = (dy / distance) * maxRadius;
		}
		const angle = Math.atan2(dy, dx);
		const behind = (((sweep - angle) % TAU) + TAU) % TAU;
		const glow = reduced ? 1 : Math.max(0, 1 - behind / 2.4);
		ctx.globalAlpha = 0.28 + glow * 0.72;

		if (blip.kind === 'friend') {
			ctx.save();
			ctx.translate(dx, dy);
			ctx.rotate(Math.PI / 4);
			ctx.strokeStyle = PAPER;
			ctx.lineWidth = 1.3;
			ctx.strokeRect(-2, -2, 4, 4);
			ctx.restore();
		} else {
			const radius = blip.kind === 'boss' ? 2.6 : blip.kind === 'alert' ? 2 : 1.6;
			ctx.fillStyle = blip.kind === 'drone' ? EXPLOSION_YELLOW : TIE_RED;
			ctx.beginPath();
			ctx.arc(dx, dy, radius, 0, TAU);
			ctx.fill();
			if (blip.kind !== 'drone' && blinkOn) {
				ctx.strokeStyle = blip.kind === 'boss' ? EXPLOSION_YELLOW : TIE_RED;
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.arc(dx, dy, radius + 2.4, 0, TAU);
				ctx.stroke();
			}
		}
	}
	ctx.globalAlpha = 1;

	// The launcher itself sits at the scope center, pointing up
	ctx.fillStyle = PAPER;
	ctx.beginPath();
	ctx.moveTo(0, -3.5);
	ctx.lineTo(2.6, 2.4);
	ctx.lineTo(-2.6, 2.4);
	ctx.closePath();
	ctx.fill();
}

/** The corner scope, drawn after the battlefield so it stays readable over the blimp */
export function drawRadar(
	ctx: CanvasRenderingContext2D,
	state: ShootdownState,
	timeMs: number,
	blinkOn: boolean,
	reduced: boolean
): void {
	ctx.save();
	ctx.translate(SCOPE.x, SCOPE.y);
	drawScopeGlass(ctx, timeMs, reduced);
	drawBlips(ctx, state, timeMs, blinkOn, reduced);
	ctx.restore();
}

/** Small rangefinder ticks down the left edge of the sky */
export function drawEdgeTicks(ctx: CanvasRenderingContext2D): void {
	ctx.save();
	ctx.strokeStyle = 'rgba(17,17,17,0.22)';
	ctx.lineWidth = 1.5;
	for (let y = 96; y <= 516; y += 52) {
		const major = (y - 96) % 104 === 0;
		ctx.beginPath();
		ctx.moveTo(5, y);
		ctx.lineTo(5 + (major ? 9 : 5), y);
		ctx.stroke();
	}
	ctx.strokeStyle = INK;
	ctx.globalAlpha = 0.25;
	ctx.beginPath();
	ctx.moveTo(5, 90);
	ctx.lineTo(5, 522);
	ctx.stroke();
	ctx.restore();
}

/** A segmented loading ring at the muzzle while the launcher reloads */
export function drawReloadRing(
	ctx: CanvasRenderingContext2D,
	launcherX: number,
	reloadMs: number
): void {
	if (reloadMs <= 0) return;
	const progress = Math.max(0, Math.min(1, 1 - reloadMs / MISSILE_RELOAD_MS));
	const cx = launcherX;
	const cy = LAUNCHER_TOP - 14;
	ctx.save();
	ctx.lineCap = 'round';
	ctx.strokeStyle = 'rgba(17,17,17,0.5)';
	ctx.lineWidth = 3.5;
	ctx.beginPath();
	ctx.arc(cx, cy, 9, 0, TAU);
	ctx.stroke();
	ctx.strokeStyle = EXPLOSION_YELLOW;
	ctx.lineWidth = 2.5;
	ctx.beginPath();
	ctx.arc(cx, cy, 9, -Math.PI / 2, -Math.PI / 2 + TAU * progress);
	ctx.stroke();
	ctx.restore();
}
