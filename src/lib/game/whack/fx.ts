/*
 * Impact effects for Spokesperson Whack: the mallet that comes down on every whack and the
 * short-lived particles it throws up (stars, sparks, confetti, dust, torn paper, broken hearts).
 * Pure drawing and bookkeeping; the canvas owns the lists and steps them with the frame time.
 */
import { INK, PAPER, TIE_RED, YELLOW } from './art';

type Ctx = CanvasRenderingContext2D;

export interface Particle {
	x: number;
	y: number;
	vx: number;
	vy: number;
	gravity: number;
	drag: number;
	life: number;
	max: number;
	size: number;
	color: string;
	rot: number;
	vr: number;
	/**
	 * star: an impact star; spark: a fading streak; confetti: a tumbling chip; dust: a soft
	 * puff; paper: a torn sheet; heart: half a broken heart; ring: an expanding circle
	 */
	kind: 'star' | 'spark' | 'confetti' | 'dust' | 'paper' | 'heart' | 'ring';
	/** Which half of a broken heart: -1 left, 1 right */
	side?: number;
}

/** Keeps the effect layer bounded however frantic the run gets */
const MAX_PARTICLES = 160;

const CONFETTI = ['#ef4444', '#38bdf8', '#facc15', '#4ade80', '#f472b6'];

function rand(low: number, high: number): number {
	return low + Math.random() * (high - low);
}

function push(list: Particle[], particle: Particle) {
	list.push(particle);
	while (list.length > MAX_PARTICLES) list.shift();
}

/** A hit: a shockwave ring, impact stars, hot sparks and a few torn sheets */
export function spawnHitBurst(list: Particle[], x: number, y: number, calm: boolean) {
	push(list, {
		x,
		y,
		vx: 0,
		vy: 0,
		gravity: 0,
		drag: 0,
		life: 0.3,
		max: 0.3,
		size: 30,
		color: YELLOW,
		rot: 0,
		vr: 0,
		kind: 'ring'
	});
	const stars = calm ? 3 : 6;
	for (let i = 0; i < stars; i++) {
		const angle = rand(-Math.PI * 0.95, -Math.PI * 0.05);
		const speed = rand(60, 170);
		push(list, {
			x,
			y,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed,
			gravity: 340,
			drag: 1.6,
			life: rand(0.32, 0.55),
			max: 0.55,
			size: rand(5, 9),
			color: i % 3 === 0 ? PAPER : YELLOW,
			rot: rand(0, Math.PI * 2),
			vr: rand(-9, 9),
			kind: 'star'
		});
	}
	const sparks = calm ? 4 : 10;
	for (let i = 0; i < sparks; i++) {
		const angle = rand(-Math.PI, 0);
		const speed = rand(150, 330);
		push(list, {
			x,
			y,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed,
			gravity: 640,
			drag: 2.4,
			life: rand(0.16, 0.34),
			max: 0.34,
			size: rand(1.5, 3),
			color: i % 2 === 0 ? YELLOW : '#fff3c4',
			rot: 0,
			vr: 0,
			kind: 'spark'
		});
	}
	if (!calm) {
		for (let i = 0; i < 3; i++) {
			push(list, {
				x,
				y,
				vx: rand(-90, 90),
				vy: rand(-140, -40),
				gravity: 260,
				drag: 1.1,
				life: rand(0.5, 0.8),
				max: 0.8,
				size: rand(4, 7),
				color: PAPER,
				rot: rand(0, Math.PI * 2),
				vr: rand(-6, 6),
				kind: 'paper'
			});
		}
	}
}

/** A miss or a lost heart: a red ring, angry sparks and a heart breaking in two */
export function spawnMissBurst(list: Particle[], x: number, y: number, calm: boolean) {
	push(list, {
		x,
		y,
		vx: 0,
		vy: 0,
		gravity: 0,
		drag: 0,
		life: 0.38,
		max: 0.38,
		size: 30,
		color: TIE_RED,
		rot: 0,
		vr: 0,
		kind: 'ring'
	});
	const sparks = calm ? 4 : 12;
	for (let i = 0; i < sparks; i++) {
		const angle = rand(0, Math.PI * 2);
		const speed = rand(90, 260);
		push(list, {
			x,
			y,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed - 60,
			gravity: 520,
			drag: 2,
			life: rand(0.2, 0.42),
			max: 0.42,
			size: rand(2, 3.4),
			color: i % 3 === 0 ? '#ffb4a8' : TIE_RED,
			rot: 0,
			vr: 0,
			kind: 'spark'
		});
	}
	if (!calm) {
		for (const side of [-1, 1] as const) {
			push(list, {
				x,
				y,
				vx: side * rand(50, 90),
				vy: rand(-160, -100),
				gravity: 480,
				drag: 0.6,
				life: 0.7,
				max: 0.7,
				size: rand(6, 8),
				color: TIE_RED,
				rot: 0,
				vr: side * 4,
				kind: 'heart',
				side
			});
		}
	}
}

/** A tap on an empty podium: a puff of dust off the wood */
export function spawnDust(list: Particle[], x: number, y: number, calm: boolean) {
	const puffs = calm ? 2 : 6;
	for (let i = 0; i < puffs; i++) {
		const angle = rand(-Math.PI * 0.8, -Math.PI * 0.2);
		const speed = rand(20, 80);
		push(list, {
			x: x + rand(-6, 6),
			y: y + rand(-2, 4),
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed * 0.4,
			gravity: -30,
			drag: 2.6,
			life: rand(0.3, 0.6),
			max: 0.6,
			size: rand(4, 8),
			color: '#cbbfa6',
			rot: 0,
			vr: 0,
			kind: 'dust'
		});
	}
}

/** A multiplier pop: confetti in the board's colours under a yellow ring */
export function spawnComboBurst(list: Particle[], x: number, y: number, calm: boolean) {
	if (calm) return;
	push(list, {
		x,
		y,
		vx: 0,
		vy: 0,
		gravity: 0,
		drag: 0,
		life: 0.4,
		max: 0.4,
		size: 34,
		color: YELLOW,
		rot: 0,
		vr: 0,
		kind: 'ring'
	});
	for (let i = 0; i < 16; i++) {
		const angle = rand(-Math.PI, 0);
		const speed = rand(90, 260);
		push(list, {
			x,
			y,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed,
			gravity: 520,
			drag: 1.2,
			life: rand(0.45, 0.85),
			max: 0.85,
			size: rand(4, 8),
			color: CONFETTI[i % CONFETTI.length],
			rot: rand(0, Math.PI * 2),
			vr: rand(-10, 10),
			kind: 'confetti'
		});
	}
}

export function stepParticles(list: Particle[], dt: number) {
	for (let i = list.length - 1; i >= 0; i--) {
		const p = list[i];
		p.life -= dt;
		if (p.life <= 0) {
			list.splice(i, 1);
			continue;
		}
		p.vy += p.gravity * dt;
		const damp = Math.exp(-p.drag * dt);
		p.vx *= damp;
		p.vy *= damp;
		p.x += p.vx * dt;
		p.y += p.vy * dt;
		p.rot += p.vr * dt;
	}
}

function starPath(ctx: Ctx, radius: number) {
	ctx.beginPath();
	for (let i = 0; i < 10; i++) {
		const r = i % 2 === 0 ? radius : radius * 0.45;
		const angle = (Math.PI / 5) * i - Math.PI / 2;
		const x = Math.cos(angle) * r;
		const y = Math.sin(angle) * r;
		if (i === 0) ctx.moveTo(x, y);
		else ctx.lineTo(x, y);
	}
	ctx.closePath();
}

function heartPath(ctx: Ctx, size: number) {
	ctx.beginPath();
	ctx.moveTo(0, size * 0.4);
	ctx.bezierCurveTo(-size, -size * 0.35, -size * 0.55, -size, 0, -size * 0.45);
	ctx.bezierCurveTo(size * 0.55, -size, size, -size * 0.35, 0, size * 0.4);
	ctx.closePath();
}

export function drawParticles(ctx: Ctx, list: readonly Particle[]) {
	for (const p of list) {
		const t = 1 - p.life / p.max;
		const alpha = Math.min(1, p.life / (p.max * 0.45));
		ctx.save();
		ctx.translate(p.x, p.y);
		ctx.globalAlpha = alpha;
		if (p.kind === 'star') {
			ctx.rotate(p.rot);
			const scale = 0.7 + (1 - t) * 0.6;
			ctx.scale(scale, scale);
			starPath(ctx, p.size);
			ctx.fillStyle = p.color;
			ctx.fill();
			ctx.lineWidth = 1.5;
			ctx.lineJoin = 'round';
			ctx.strokeStyle = INK;
			ctx.stroke();
		} else if (p.kind === 'spark') {
			ctx.strokeStyle = p.color;
			ctx.lineWidth = p.size;
			ctx.lineCap = 'round';
			ctx.beginPath();
			ctx.moveTo(0, 0);
			ctx.lineTo(-p.vx * 0.03, -p.vy * 0.03);
			ctx.stroke();
		} else if (p.kind === 'confetti') {
			ctx.rotate(p.rot);
			ctx.fillStyle = p.color;
			ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
			ctx.fillStyle = 'rgba(17, 17, 17, 0.18)';
			ctx.fillRect(-p.size / 2, p.size / 6, p.size, p.size * 0.12);
		} else if (p.kind === 'dust') {
			ctx.globalAlpha = alpha * 0.35;
			ctx.fillStyle = p.color;
			ctx.beginPath();
			ctx.arc(0, 0, p.size * (0.7 + t * 0.9), 0, Math.PI * 2);
			ctx.fill();
		} else if (p.kind === 'paper') {
			ctx.rotate(p.rot);
			ctx.fillStyle = p.color;
			ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
			ctx.strokeStyle = 'rgba(17, 17, 17, 0.35)';
			ctx.lineWidth = 0.8;
			ctx.strokeRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
			ctx.beginPath();
			ctx.moveTo(-p.size / 4, 0);
			ctx.lineTo(p.size / 4, 0);
			ctx.stroke();
		} else if (p.kind === 'heart') {
			const side = p.side ?? 1;
			ctx.rotate(p.rot);
			ctx.beginPath();
			ctx.rect(side < 0 ? -p.size : 0, -p.size, p.size, p.size * 2);
			ctx.clip();
			heartPath(ctx, p.size);
			ctx.fillStyle = p.color;
			ctx.fill();
			ctx.lineWidth = 1.5;
			ctx.strokeStyle = INK;
			ctx.stroke();
		} else {
			ctx.globalAlpha = alpha * 0.8;
			ctx.strokeStyle = p.color;
			ctx.lineWidth = 3 * (1 - t) + 1;
			ctx.beginPath();
			ctx.ellipse(0, 0, p.size * (0.25 + t), p.size * (0.25 + t) * 0.62, 0, 0, Math.PI * 2);
			ctx.stroke();
		}
		ctx.restore();
	}
}

/** One hammer swing at a world position */
export interface Strike {
	x: number;
	y: number;
	/** performance.now() of the impact */
	at: number;
	tone: 'hit' | 'miss';
}

/** How long a swing stays on screen */
export const STRIKE_MS = 320;

/**
 * The mallet: it swings down from above right, lands exactly on the target, then recoils and
 * fades. Under reduced motion it appears in place and simply fades away.
 */
export function drawStrike(ctx: Ctx, strike: Strike, now: number, calm: boolean) {
	const age = now - strike.at;
	if (age < 0 || age > STRIKE_MS) return;
	const t = age / STRIKE_MS;
	const pivotX = strike.x + 64;
	const pivotY = strike.y - 92;
	const aim = Math.atan2(strike.y - pivotY, strike.x - pivotX) - Math.PI / 2;
	const length = Math.hypot(strike.x - pivotX, strike.y - pivotY);
	const impact = 0.34;
	let rot = aim;
	let alpha = 1;
	if (calm) {
		alpha = 1 - t;
	} else if (t < impact) {
		const k = t / impact;
		rot = aim - (1 - k * k) * 1.5;
	} else {
		const k = (t - impact) / (1 - impact);
		rot = aim + Math.sin(Math.min(1, k * 1.8) * Math.PI) * 0.12;
		alpha = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55;
	}
	if (alpha <= 0) return;

	ctx.save();
	ctx.translate(pivotX, pivotY);
	ctx.rotate(rot);
	ctx.globalAlpha = alpha;

	// Speed lines trailing the head while it comes down
	if (!calm && t < impact) {
		ctx.strokeStyle = 'rgba(17, 17, 17, 0.3)';
		ctx.lineWidth = 2;
		ctx.lineCap = 'round';
		for (let i = 1; i <= 3; i++) {
			ctx.beginPath();
			ctx.arc(0, 0, length - 10 - i * 11, Math.PI * 0.72, Math.PI * 0.9);
			ctx.stroke();
		}
	}

	// Handle with a wrapped grip
	ctx.beginPath();
	ctx.roundRect(-5, 4, 10, length - 14, 5);
	ctx.fillStyle = '#b07b4a';
	ctx.fill();
	ctx.lineWidth = 2.5;
	ctx.strokeStyle = INK;
	ctx.stroke();
	ctx.fillStyle = '#8a5a36';
	for (let i = 0; i < 3; i++) ctx.fillRect(-5, length - 42 + i * 9, 10, 4);

	// The head, right on the target
	ctx.save();
	ctx.translate(0, length);
	ctx.beginPath();
	ctx.roundRect(-28, -13, 56, 26, 7);
	ctx.fillStyle = strike.tone === 'hit' ? YELLOW : '#d8d2c4';
	ctx.fill();
	ctx.lineWidth = 2.8;
	ctx.lineJoin = 'round';
	ctx.strokeStyle = INK;
	ctx.stroke();
	ctx.fillStyle = strike.tone === 'hit' ? TIE_RED : '#8a8f98';
	ctx.fillRect(-28, -13, 9, 26);
	ctx.fillRect(19, -13, 9, 26);
	ctx.beginPath();
	ctx.roundRect(-28, -13, 56, 26, 7);
	ctx.lineWidth = 2.8;
	ctx.strokeStyle = INK;
	ctx.stroke();
	// A star on the face of the mallet, or an angry cross for a miss
	if (strike.tone === 'hit') {
		starPath(ctx, 6);
		ctx.fillStyle = PAPER;
		ctx.fill();
		ctx.lineWidth = 1.2;
		ctx.strokeStyle = INK;
		ctx.stroke();
	} else {
		ctx.strokeStyle = INK;
		ctx.lineWidth = 2.2;
		ctx.lineCap = 'round';
		ctx.beginPath();
		ctx.moveTo(-4, -4);
		ctx.lineTo(4, 4);
		ctx.moveTo(4, -4);
		ctx.lineTo(-4, 4);
		ctx.stroke();
	}
	// Gloss along the top edge
	ctx.beginPath();
	ctx.roundRect(-20, -10, 40, 3, 1.5);
	ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
	ctx.fill();
	ctx.restore();
	ctx.restore();
}
