/*
 * How bubbles feel, apart from the rules: every size change springs and jiggles, a moving bubble
 * stretches along its way, and the camera eases to a new zoom. Drawing only, tracked per bubble
 * id over the frames.
 */
import { MAX_RADIUS } from './config';
import { mateCells, playerCells, type Bubble, type BubbleState } from './step';

export interface Motion {
	x: number;
	y: number;
	/** The drawn radius, springing toward the real one */
	radius: number;
	swell: number;
	/** Smoothed velocity, units per second */
	vx: number;
	vy: number;
	seen: number;
}

const STIFFNESS = 210;
const DAMPING = 15;
/** A jump farther than this in one frame is a respawn, not speed */
const JUMP = 200;
/** Full stretch at this speed */
const STRETCH_SPEED = 560;
const MAX_STRETCH = 0.17;
const ZOOM_EASE_MS = 260;

export class BubbleMotion {
	readonly #bubbles = new Map<number, Motion>();
	#frame = 0;
	/** The eased zoom; 0 until the first frame */
	zoom = 0;

	reset(): void {
		this.#bubbles.clear();
		this.zoom = 0;
	}

	get(id: number): Motion | undefined {
		return this.#bubbles.get(id);
	}

	/** Follows the state for one drawn frame */
	track(state: BubbleState, zoom: number, dtMs: number): void {
		this.#frame += 1;
		const dt = Math.min(50, Math.max(0, dtMs)) / 1000;
		this.zoom =
			this.zoom === 0
				? zoom
				: this.zoom + (zoom - this.zoom) * (1 - Math.exp(-dtMs / ZOOM_EASE_MS));
		if (state.status === 'playing') for (const cell of playerCells(state)) this.#follow(cell, dt);
		for (const { cell } of mateCells(state)) this.#follow(cell, dt);
		for (const ai of state.ais) this.#follow(ai, dt);
		for (const [id, motion] of this.#bubbles) {
			if (motion.seen !== this.#frame) this.#bubbles.delete(id);
		}
	}

	#follow(bubble: Bubble, dt: number): void {
		const x = bubble.x + (bubble.ox ?? 0);
		const y = bubble.y + (bubble.oy ?? 0);
		const motion = this.#bubbles.get(bubble.id);
		if (!motion) {
			this.#bubbles.set(bubble.id, {
				x,
				y,
				// Fresh bubbles inflate
				radius: bubble.radius * 0.4,
				swell: 0,
				vx: 0,
				vy: 0,
				seen: this.#frame
			});
			return;
		}
		motion.seen = this.#frame;
		if (dt <= 0) return;
		if (Math.hypot(x - motion.x, y - motion.y) < JUMP) {
			const ease = 1 - Math.exp(-dt / 0.09);
			motion.vx += ((x - motion.x) / dt - motion.vx) * ease;
			motion.vy += ((y - motion.y) / dt - motion.vy) * ease;
		} else {
			motion.vx = 0;
			motion.vy = 0;
		}
		motion.x = x;
		motion.y = y;
		// Two half steps keep the spring calm at low frame rates
		for (let i = 0; i < 2; i++) {
			motion.swell +=
				((bubble.radius - motion.radius) * STIFFNESS - motion.swell * DAMPING) * (dt / 2);
			motion.radius += motion.swell * (dt / 2);
		}
		motion.radius = Math.min(MAX_RADIUS * 1.1, Math.max(bubble.radius * 0.3, motion.radius));
	}
}

/** Squash and stretch along the way the bubble moves; volume stays about the same */
export function stretchAlong(ctx: CanvasRenderingContext2D, motion: Motion | undefined): void {
	if (!motion) return;
	const speed = Math.hypot(motion.vx, motion.vy);
	const amount = Math.min(1, speed / STRETCH_SPEED) * MAX_STRETCH;
	if (amount < 0.004) return;
	const angle = Math.atan2(motion.vy, motion.vx);
	ctx.rotate(angle);
	ctx.scale(1 + amount, 1 - amount * 0.8);
	ctx.rotate(-angle);
}
