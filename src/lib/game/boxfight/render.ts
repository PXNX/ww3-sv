/*
 * Boxfight's canvas: an inked ring seen from the ropes, two cartoon boxers and their effects.
 * Purely visual - it reads the fight state and never changes it. Ring units (0 to RING_WIDTH)
 * map onto the canvas with the two fighters always in view.
 */
import { type FightState, type FighterState, RING_WIDTH } from './fight';

const INK = '#111111';
const PAPER = '#ffffff';
const SAND = '#e8e1bc';
const RED = '#e5484d';
const BLUE = '#6a7c9b';
const YELLOW = '#f5c83a';
const SKIN = '#d9a066';

export interface RenderOptions {
	width: number;
	height: number;
	/** Milliseconds since the page opened, for idle bob and crowd shimmer */
	time: number;
	reducedMotion: boolean;
	/** Names shown under each fighter's feet */
	names: [string, string];
}

/** Maps a ring position onto the canvas x axis, inside the inner margins */
export function ringToScreen(x: number, width: number): number {
	const margin = width * 0.06;
	return margin + (x / RING_WIDTH) * (width - margin * 2);
}

/** Where the ring floor sits on the canvas */
export function floorY(height: number): number {
	return height * 0.78;
}

interface Pose {
	lean: number;
	armFront: number;
	armBack: number;
	guard: number;
	crouch: number;
}

/** The body language of a move at its current moment */
function poseOf(fighter: FighterState): Pose {
	const idle: Pose = { lean: 0, armFront: 0.35, armBack: 0.3, guard: 0.7, crouch: 0 };
	const action = fighter.action;
	if (!action) {
		if (fighter.blocking) return { ...idle, armFront: 0.9, armBack: 0.85, guard: 1 };
		if (fighter.stunMs > 0) return { ...idle, lean: -0.25, guard: 0.2 };
		if (fighter.downMs > 0) return { ...idle, crouch: 1, guard: 0 };
		return idle;
	}
	const { move, elapsed } = action;
	const progress = elapsed / 100;
	switch (move) {
		case 'jab':
			return { lean: 0.15, armFront: Math.min(1, progress), armBack: 0.25, guard: 0.4, crouch: 0 };
		case 'hook':
			return {
				lean: 0.25,
				armFront: Math.min(1, progress * 0.9),
				armBack: 0.2,
				guard: 0.3,
				crouch: 0.2
			};
		case 'grapple':
			return { lean: 0.35, armFront: 1, armBack: 1, guard: 0, crouch: 0.35 };
		case 'super':
			return { lean: 0.1, armFront: 1, armBack: 1, guard: 0, crouch: 0.1 };
	}
	return idle;
}

function drawCrowd(
	ctx: CanvasRenderingContext2D,
	width: number,
	height: number,
	time: number
): void {
	const rows = 4;
	for (let row = 0; row < rows; row++) {
		const y = height * 0.1 + row * height * 0.045;
		const radius = height * 0.014;
		const count = Math.ceil(width / (radius * 3.2));
		for (let i = 0; i < count; i++) {
			const x = i * radius * 3.2 + (row % 2) * radius * 1.6;
			const bob = Math.sin(time / 600 + i * 0.7 + row) * radius * 0.15;
			ctx.beginPath();
			ctx.arc(x, y + bob, radius, 0, Math.PI * 2);
			ctx.fillStyle = row % 2 === 0 ? '#cfc7a6' : '#bdb495';
			ctx.fill();
			ctx.lineWidth = 1.5;
			ctx.strokeStyle = INK;
			ctx.stroke();
		}
	}
}

function drawRing(
	ctx: CanvasRenderingContext2D,
	width: number,
	height: number,
	time: number
): void {
	const floor = floorY(height);
	const left = width * 0.04;
	const right = width * 0.96;
	const postTop = floor - height * 0.42;

	// Crowd behind the ropes
	drawCrowd(ctx, width, height, time);

	// The apron and the mat
	ctx.beginPath();
	ctx.ellipse(width / 2, floor + height * 0.06, width * 0.52, height * 0.1, 0, 0, Math.PI * 2);
	ctx.fillStyle = SAND;
	ctx.fill();
	ctx.lineWidth = 3;
	ctx.strokeStyle = INK;
	ctx.stroke();

	ctx.beginPath();
	ctx.rect(left, floor - height * 0.03, right - left, height * 0.03);
	ctx.fillStyle = '#d4cbab';
	ctx.fill();

	// Ropes: back pair faint, front pair bold
	for (const [offset, alpha, bold] of [
		[0.12, 0.35, 1.5],
		[0.2, 0.35, 1.5],
		[0.27, 1, 3],
		[0.34, 1, 3]
	] as const) {
		ctx.globalAlpha = alpha;
		ctx.beginPath();
		ctx.moveTo(left, postTop + height * offset);
		ctx.lineTo(right, postTop + height * offset);
		ctx.lineWidth = bold;
		ctx.strokeStyle = INK;
		ctx.stroke();
		ctx.globalAlpha = 1;
	}

	// Corner posts
	for (const x of [left, right]) {
		ctx.beginPath();
		ctx.roundRect(x - 5, postTop, 10, floor - postTop + 4, 4);
		ctx.fillStyle = BLUE;
		ctx.fill();
		ctx.lineWidth = 3;
		ctx.strokeStyle = INK;
		ctx.stroke();
	}
}

function drawFighter(
	ctx: CanvasRenderingContext2D,
	fighter: FighterState,
	index: 0 | 1,
	options: RenderOptions
): void {
	const { width, height } = options;
	const floor = floorY(height);
	const scale = height / 560;
	const x = ringToScreen(fighter.x, width);
	const down = fighter.downMs > 0;
	const pose = poseOf(fighter);
	const facing = fighter.facing;
	const trunk = index === 0 ? RED : BLUE;
	const bob = options.reducedMotion ? 0 : Math.sin(options.time / 300 + index * 2) * 2 * scale;

	ctx.save();
	ctx.translate(x, floor + bob);
	if (down) {
		ctx.rotate(facing * -1.35);
		ctx.translate(0, -10 * scale);
	}
	ctx.scale(facing, 1);

	const bodyH = (down ? 20 : 62 - pose.crouch * 18) * scale;
	const lean = pose.lean * 14 * scale;

	// Shadow
	ctx.beginPath();
	ctx.ellipse(0, 2, 26 * scale, 6 * scale, 0, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(17,17,17,0.18)';
	ctx.fill();

	// Legs
	ctx.lineWidth = 5 * scale;
	ctx.strokeStyle = INK;
	ctx.beginPath();
	ctx.moveTo(-6 * scale, -bodyH * 0.55);
	ctx.lineTo(-10 * scale, -2);
	ctx.moveTo(6 * scale, -bodyH * 0.55);
	ctx.lineTo(12 * scale, -2);
	ctx.stroke();

	// Trunks
	ctx.beginPath();
	ctx.roundRect(-14 * scale, -bodyH * 0.72, 28 * scale, 14 * scale, 4 * scale);
	ctx.fillStyle = trunk;
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5 * scale;
	ctx.stroke();

	// Torso
	ctx.beginPath();
	ctx.moveTo((-11 + lean * 0.2) * scale, -bodyH * 0.6);
	ctx.quadraticCurveTo((-16 + lean) * scale, -bodyH * 0.95, lean * 0.6 * scale, -bodyH * 1.05);
	ctx.quadraticCurveTo((16 + lean) * scale, -bodyH * 0.95, (11 + lean * 0.2) * scale, -bodyH * 0.6);
	ctx.closePath();
	ctx.fillStyle = SKIN;
	ctx.fill();
	ctx.stroke();

	// Head
	const headY = -bodyH * 1.18;
	const headX = lean * 0.9;
	ctx.beginPath();
	ctx.arc(headX, headY, 11 * scale, 0, Math.PI * 2);
	ctx.fillStyle = SKIN;
	ctx.fill();
	ctx.stroke();

	// Headguard band
	ctx.beginPath();
	ctx.arc(headX, headY - 2 * scale, 11 * scale, Math.PI * 1.05, Math.PI * 1.95);
	ctx.lineWidth = 5 * scale;
	ctx.strokeStyle = trunk;
	ctx.stroke();

	// Eyes: two dots, crossed out when stunned
	ctx.fillStyle = INK;
	ctx.beginPath();
	ctx.arc(headX + 4 * scale, headY + 1 * scale, 1.6 * scale, 0, Math.PI * 2);
	ctx.fill();
	if (fighter.stunMs > 0 || down) {
		ctx.beginPath();
		ctx.moveTo(headX + 2 * scale, headY - 1 * scale);
		ctx.lineTo(headX + 6 * scale, headY + 3 * scale);
		ctx.moveTo(headX + 6 * scale, headY - 1 * scale);
		ctx.lineTo(headX + 2 * scale, headY + 3 * scale);
		ctx.lineWidth = 1.5 * scale;
		ctx.stroke();
	} else {
		ctx.beginPath();
		ctx.arc(headX + 8 * scale, headY + 1 * scale, 1.6 * scale, 0, Math.PI * 2);
		ctx.fill();
	}

	// Gloves: the front one follows the move
	const shoulderY = -bodyH * 0.95;
	const reach = pose.armFront * 30;
	ctx.beginPath();
	ctx.arc(
		(10 + reach * 0.75) * scale,
		shoulderY + (1 - pose.armFront) * 14 * scale,
		8 * scale,
		0,
		Math.PI * 2
	);
	ctx.fillStyle = trunk;
	ctx.fill();
	ctx.strokeStyle = INK;
	ctx.lineWidth = 2.5 * scale;
	ctx.stroke();

	const backReach = pose.armBack * 16;
	ctx.beginPath();
	ctx.arc((-8 + backReach) * scale, shoulderY + 4 * scale, 7 * scale, 0, Math.PI * 2);
	ctx.fillStyle = trunk;
	ctx.fill();
	ctx.stroke();

	// Guard ring in front of a blocking fighter
	if (fighter.blocking) {
		ctx.beginPath();
		ctx.arc(18 * scale, shoulderY - 6 * scale, 16 * scale, -Math.PI / 2, Math.PI / 2);
		ctx.lineWidth = 3 * scale;
		ctx.strokeStyle = INK;
		ctx.setLineDash([4 * scale, 3 * scale]);
		ctx.stroke();
		ctx.setLineDash([]);
	}

	// Hit flash
	if (fighter.flashMs > 0) {
		ctx.globalAlpha = Math.min(0.8, fighter.flashMs / 120);
		ctx.beginPath();
		ctx.arc(0, -bodyH * 0.9, 34 * scale, 0, Math.PI * 2);
		ctx.fillStyle = PAPER;
		ctx.fill();
		ctx.globalAlpha = 1;
	}

	ctx.restore();

	// Name tag
	ctx.save();
	ctx.font = `700 ${Math.max(10, 13 * scale)}px system-ui, sans-serif`;
	ctx.textAlign = 'center';
	ctx.fillStyle = INK;
	ctx.fillText(options.names[index], x, floor + 26 * scale);
	ctx.restore();
}

function drawSuperAura(
	ctx: CanvasRenderingContext2D,
	fighter: FighterState,
	options: RenderOptions
): void {
	if (!fighter.action || fighter.action.move !== 'super' || fighter.action.hit) return;
	const floor = floorY(options.height);
	const scale = options.height / 560;
	const x = ringToScreen(fighter.x, options.width);
	const spin = options.reducedMotion ? 0 : options.time / 90;
	ctx.save();
	ctx.translate(x, floor - 40 * scale);
	for (let i = 0; i < 10; i++) {
		const angle = spin + (i / 10) * Math.PI * 2;
		ctx.beginPath();
		ctx.moveTo(Math.cos(angle) * 18 * scale, Math.sin(angle) * 18 * scale);
		ctx.lineTo(Math.cos(angle) * 44 * scale, Math.sin(angle) * 44 * scale);
		ctx.lineWidth = 3 * scale;
		ctx.strokeStyle = i % 2 === 0 ? YELLOW : INK;
		ctx.stroke();
	}
	ctx.restore();
}

/** Everything on the boxfight canvas for one frame */
export function drawFight(
	ctx: CanvasRenderingContext2D,
	state: FightState,
	options: RenderOptions
): void {
	const { width, height } = options;
	ctx.save();
	ctx.clearRect(0, 0, width, height);
	ctx.fillStyle = PAPER;
	ctx.fillRect(0, 0, width, height);

	drawRing(ctx, width, height, options.time);
	drawSuperAura(ctx, state.fighters[0], options);
	drawSuperAura(ctx, state.fighters[1], options);
	// The fighter in front (higher on screen is drawn first) - keep the order stable
	const order: [0 | 1, 0 | 1] = state.fighters[0].x <= state.fighters[1].x ? [0, 1] : [1, 0];
	for (const index of order) drawFighter(ctx, state.fighters[index], index, options);

	// Round banner between rounds
	if (state.phase === 'roundEnd' && state.roundWinner !== null) {
		ctx.save();
		ctx.fillStyle = INK;
		ctx.globalAlpha = 0.85;
		ctx.fillRect(0, height * 0.32, width, height * 0.12);
		ctx.globalAlpha = 1;
		ctx.fillStyle = PAPER;
		ctx.textAlign = 'center';
		ctx.font = `700 ${Math.round(height * 0.05)}px system-ui, sans-serif`;
		ctx.fillText('KO', width / 2, height * 0.41);
		ctx.restore();
	}
	ctx.restore();
}
