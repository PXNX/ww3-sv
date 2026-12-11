/*
 * Short-lived visual particles for Run Comrade: dust, sparks, stars, petals, shock rings and chips.
 * They are purely cosmetic and never touch the simulation. The canvas component spawns them from
 * what it sees happen (a pickup, a lost heart, a boost) and steps them with the frame time; the
 * renderer only draws whatever list it is handed. Everything is kept in world units, so particles
 * line up with the scene at any canvas size.
 */
import {
	PAPER,
	SAND,
	TIE_RED,
	YELLOW,
	drawDustPuff,
	drawPetal,
	drawSparkle,
	drawStar
} from './art';

export type ParticleKind = 'dust' | 'spark' | 'star' | 'petal' | 'ring' | 'chip';

export interface Particle {
	kind: ParticleKind;
	x: number;
	y: number;
	vx: number;
	vy: number;
	/** Downward pull in world units per second squared */
	gravity: number;
	/** Share of the velocity kept per second */
	drag: number;
	ageMs: number;
	lifeMs: number;
	size: number;
	color: string;
	spin: number;
	spinSpeed: number;
}

export interface BurstOptions {
	count?: number;
	/** Initial speed in world units per second */
	speed?: number;
	size?: number;
	color?: string | readonly string[];
	lifeMs?: number;
	gravity?: number;
	/** Direction of the burst in radians; the particles fan out around it */
	angle?: number;
	/** Half-width of the fan in radians (default: a full circle) */
	spread?: number;
}

const TAU = Math.PI * 2;

function pick(color: string | readonly string[]): string {
	return typeof color === 'string' ? color : color[Math.floor(Math.random() * color.length)];
}

/** Adds a fan of particles at (x, y) */
export function spawnBurst(
	list: Particle[],
	x: number,
	y: number,
	kind: ParticleKind,
	{
		count = 10,
		speed = 120,
		size = 4,
		color = PAPER,
		lifeMs = 600,
		gravity = kind === 'dust' ? -30 : 260,
		angle = -Math.PI / 2,
		spread = Math.PI
	}: BurstOptions = {}
): void {
	for (let i = 0; i < count; i++) {
		const direction = angle + (Math.random() - 0.5) * spread * 2;
		const velocity = speed * (0.35 + Math.random() * 0.65);
		list.push({
			kind,
			x: x + (Math.random() - 0.5) * size * 2,
			y: y + (Math.random() - 0.5) * size * 2,
			vx: Math.cos(direction) * velocity,
			vy: Math.sin(direction) * velocity,
			gravity,
			drag: kind === 'dust' ? 0.35 : 0.75,
			ageMs: 0,
			lifeMs: lifeMs * (0.7 + Math.random() * 0.6),
			size: size * (0.6 + Math.random() * 0.8),
			color: pick(color),
			spin: Math.random() * TAU,
			spinSpeed: (Math.random() - 0.5) * 12
		});
	}
}

/** A single expanding shock ring */
export function spawnRing(list: Particle[], x: number, y: number, color = PAPER, size = 18): void {
	list.push({
		kind: 'ring',
		x,
		y,
		vx: 0,
		vy: 0,
		gravity: 0,
		drag: 1,
		ageMs: 0,
		lifeMs: 480,
		size,
		color,
		spin: 0,
		spinSpeed: 0
	});
}

/** A slow soft puff, for dust that should hang in the air */
export function spawnDust(list: Particle[], x: number, y: number, size = 6, count = 1): void {
	spawnBurst(list, x, y, 'dust', {
		count,
		speed: 18,
		size,
		color: SAND,
		lifeMs: 900,
		gravity: -14,
		angle: Math.PI / 2,
		spread: Math.PI / 2
	});
}

/** Ages and moves every particle; drops the ones that are done */
export function stepParticles(list: Particle[], dtMs: number): void {
	const seconds = dtMs / 1000;
	for (const particle of list) {
		particle.ageMs += dtMs;
		particle.vy += particle.gravity * seconds;
		const drag = Math.pow(particle.drag, seconds);
		particle.vx *= drag;
		particle.vy *= drag;
		particle.x += particle.vx * seconds;
		particle.y += particle.vy * seconds;
		particle.spin += particle.spinSpeed * seconds;
	}
	for (let i = list.length - 1; i >= 0; i--) {
		if (list[i].ageMs >= list[i].lifeMs) list.splice(i, 1);
	}
}

/** Draws the particles, oldest first so fresh sparks sit on top */
export function drawParticles(ctx: CanvasRenderingContext2D, list: readonly Particle[]): void {
	for (const particle of list) {
		const progress = Math.min(1, particle.ageMs / particle.lifeMs);
		const left = 1 - progress;
		ctx.save();
		ctx.globalAlpha *= Math.min(1, left * 1.4);
		switch (particle.kind) {
			case 'dust':
				drawDustPuff(ctx, particle.x, particle.y, particle.size * (1 + progress * 1.6), 0.4);
				break;
			case 'spark':
				drawSparkle(
					ctx,
					particle.x,
					particle.y,
					particle.size * (1 - progress * 0.5),
					particle.color,
					left
				);
				break;
			case 'star':
				drawStar(
					ctx,
					particle.x,
					particle.y,
					particle.size * (1 - progress * 0.4),
					particle.color,
					particle.spin
				);
				break;
			case 'petal':
				drawPetal(ctx, particle.x, particle.y, particle.size, particle.spin);
				break;
			case 'ring': {
				ctx.beginPath();
				ctx.arc(particle.x, particle.y, particle.size + progress * 52, 0, TAU);
				ctx.strokeStyle = particle.color;
				ctx.lineWidth = 5 * left + 1;
				ctx.stroke();
				break;
			}
			case 'chip':
				ctx.translate(particle.x, particle.y);
				ctx.rotate(particle.spin);
				ctx.fillStyle = particle.color;
				ctx.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2);
				break;
		}
		ctx.restore();
	}
}

/** Colors the game uses for its bursts, so feedback stays on the palette */
export const PARTICLE_COLORS = {
	dust: SAND,
	hurt: ['#ffd166', TIE_RED],
	coin: [YELLOW, PAPER],
	helmet: [YELLOW, '#ff9f1c'],
	shield: ['#8fd0ff', PAPER],
	boost: [YELLOW, '#ddb93c']
} as const;
