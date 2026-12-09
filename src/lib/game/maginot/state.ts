/*
 * Maginot Breakout: the line as a brick breaker. The ball is the counterattack, the paddle is the
 * line, and the surrender timer runs the whole time: every brick buys a few more seconds, every
 * lost ball costs a chunk of it, and at zero the government falls. Clearing the wall starts a
 * thicker one and a faster ball. Pure and seeded so a level always plays the same.
 */
import type { Random } from '../random';

export const FIELD_WIDTH = 100;
export const FIELD_HEIGHT = 120;
export const PADDLE_Y = 110;
export const PADDLE_WIDTH = 24;
export const PADDLE_HEIGHT = 4;
export const BALL_RADIUS = 1.6;
/** Ball speed in field units per second, and how much each wall adds */
export const BALL_SPEED = 42;
export const SPEED_PER_LEVEL = 5;
/** Steepest angle a paddle hit can send the ball off at, from vertical */
const MAX_BOUNCE = (60 * Math.PI) / 180;

/** Time the government holds out at the start, and what bricks and lost balls do to it */
export const SURRENDER_MS = 60_000;
export const BRICK_BONUS_MS = 1500;
export const LOST_BALL_MS = 8000;

export interface Brick {
	id: number;
	x: number;
	y: number;
	w: number;
	h: number;
	/** Hits left before it crumbles */
	hp: number;
}

export interface MaginotState {
	/** Centre of the paddle */
	paddle: number;
	ball: { x: number; y: number; vx: number; vy: number };
	bricks: Brick[];
	level: number;
	score: number;
	surrenderMs: number;
	/** The ball sits on the paddle until it is launched */
	launched: boolean;
	status: 'playing' | 'over';
	nextId: number;
}

export type MaginotEvent =
	| { type: 'paddle' }
	| { type: 'brick'; x: number; y: number; points: number }
	| { type: 'lost' }
	| { type: 'level'; level: number }
	| { type: 'over' };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The bricks of one wall: rows of them across the top, the top row tougher */
function buildWall(level: number, nextId: number): Brick[] {
	const columns = Math.min(9, 5 + level);
	const rows = Math.min(6, 3 + Math.floor(level / 2));
	const margin = 6;
	const gap = 1.5;
	const width = (FIELD_WIDTH - margin * 2 - gap * (columns - 1)) / columns;
	const height = 5;
	const bricks: Brick[] = [];
	for (let row = 0; row < rows; row++) {
		for (let column = 0; column < columns; column++) {
			bricks.push({
				id: nextId++,
				x: margin + column * (width + gap),
				y: 12 + row * (height + gap),
				w: width,
				h: height,
				hp: row === 0 ? 2 : 1
			});
		}
	}
	return bricks;
}

/**
 * Gets the government a second wind after the surrender timer hit zero: half the clock back, the
 * ball waiting on the line, and the wall as it stood.
 */
export function reviveMaginot(state: MaginotState): MaginotState {
	if (state.status !== 'over') return state;
	return {
		...state,
		status: 'playing',
		surrenderMs: SURRENDER_MS / 2,
		launched: false,
		ball: { x: state.paddle, y: PADDLE_Y - BALL_RADIUS - 1, vx: 1, vy: 0 }
	};
}

export function createMaginot(random: Random): MaginotState {
	const state: MaginotState = {
		paddle: FIELD_WIDTH / 2,
		ball: { x: FIELD_WIDTH / 2, y: PADDLE_Y - BALL_RADIUS - 1, vx: 0, vy: 0 },
		bricks: [],
		level: 1,
		score: 0,
		surrenderMs: SURRENDER_MS,
		launched: false,
		status: 'playing',
		nextId: 1
	};
	state.bricks = buildWall(1, state.nextId);
	state.nextId += state.bricks.length;
	// The random source only tilts the first serve, so two seeds start a little differently
	state.ball.vx = random() < 0.5 ? 1 : -1;
	return state;
}

/** Speed of the ball on this level */
export function ballSpeed(state: MaginotState): number {
	return BALL_SPEED + (state.level - 1) * SPEED_PER_LEVEL;
}

/** Moves the line, clamped to the field */
export function movePaddle(state: MaginotState, x: number): MaginotState {
	if (state.status !== 'playing') return state;
	return { ...state, paddle: clamp(x, PADDLE_WIDTH / 2, FIELD_WIDTH - PADDLE_WIDTH / 2) };
}

/** Sends the ball off from the paddle */
export function launch(state: MaginotState): MaginotState {
	if (state.status !== 'playing' || state.launched) return state;
	const speed = ballSpeed(state);
	const side = state.ball.vx < 0 ? -1 : 1;
	// A fixed serve angle, scaled to exactly the level speed
	const angle = 0.5;
	return {
		...state,
		launched: true,
		ball: { ...state.ball, vx: side * speed * Math.sin(angle), vy: -speed * Math.cos(angle) }
	};
}

/** One ball step against a brick, if it touches one; returns the point of contact */
function hitBrick(ball: MaginotState['ball'], brick: Brick): { x: number; y: number } | null {
	const nearestX = clamp(ball.x, brick.x, brick.x + brick.w);
	const nearestY = clamp(ball.y, brick.y, brick.y + brick.h);
	if (Math.hypot(ball.x - nearestX, ball.y - nearestY) > BALL_RADIUS) return null;
	// Bounce off the side the ball came from: the smaller overlap of the two axes
	const overlapX =
		Math.min(Math.abs(ball.x - brick.x), Math.abs(brick.x + brick.w - ball.x)) + BALL_RADIUS;
	const overlapY =
		Math.min(Math.abs(ball.y - brick.y), Math.abs(brick.y + brick.h - ball.y)) + BALL_RADIUS;
	// Point the ball away from the brick rather than flipping it, so a ball still touching the
	// brick on the next sub-step cannot flip back into it; a top or bottom hit also moves it clear
	if (overlapX < overlapY) {
		ball.vx = ball.x < brick.x + brick.w / 2 ? -Math.abs(ball.vx) : Math.abs(ball.vx);
	} else if (ball.y < brick.y + brick.h / 2) {
		ball.vy = -Math.abs(ball.vy);
		ball.y = Math.min(ball.y, brick.y - BALL_RADIUS);
	} else {
		ball.vy = Math.abs(ball.vy);
		ball.y = Math.max(ball.y, brick.y + brick.h + BALL_RADIUS);
	}
	return { x: nearestX, y: nearestY };
}

export function stepMaginot(state: MaginotState, dtMs: number): MaginotEvent[] {
	const events: MaginotEvent[] = [];
	if (state.status !== 'playing' || dtMs <= 0) return events;
	const dt = Math.min(dtMs, 50) / 1000;
	state.surrenderMs = Math.max(0, state.surrenderMs - dtMs);
	if (!state.launched) {
		state.ball.x = state.paddle;
		state.ball.y = PADDLE_Y - BALL_RADIUS - 1;
	} else {
		const speed = Math.hypot(state.ball.vx, state.ball.vy) || ballSpeed(state);
		// Small sub-steps, so a fast ball can never tunnel through a brick
		const steps = Math.max(1, Math.ceil((speed * dt) / (BALL_RADIUS * 1.5)));
		const h = dt / steps;
		for (let i = 0; i < steps; i++) {
			const ball = state.ball;
			ball.x += ball.vx * h;
			ball.y += ball.vy * h;
			if (ball.x < BALL_RADIUS) {
				ball.x = BALL_RADIUS;
				ball.vx = Math.abs(ball.vx);
			} else if (ball.x > FIELD_WIDTH - BALL_RADIUS) {
				ball.x = FIELD_WIDTH - BALL_RADIUS;
				ball.vx = -Math.abs(ball.vx);
			}
			if (ball.y < BALL_RADIUS) {
				ball.y = BALL_RADIUS;
				ball.vy = Math.abs(ball.vy);
			}
			// The line: the ball goes back up, angled by where it hit
			if (
				ball.vy > 0 &&
				ball.y + BALL_RADIUS >= PADDLE_Y &&
				// Only from above: a ball already past the line is lost, not scooped back up
				ball.y - BALL_RADIUS <= PADDLE_Y + PADDLE_HEIGHT &&
				Math.abs(ball.x - state.paddle) <= PADDLE_WIDTH / 2 + BALL_RADIUS
			) {
				ball.y = PADDLE_Y - BALL_RADIUS;
				const offset = clamp((ball.x - state.paddle) / (PADDLE_WIDTH / 2), -1, 1);
				const angle = offset * MAX_BOUNCE;
				const current = Math.hypot(ball.vx, ball.vy) || speed;
				ball.vx = Math.sin(angle) * current;
				ball.vy = -Math.cos(angle) * current;
				events.push({ type: 'paddle' });
			}
			// Bricks
			for (const brick of state.bricks) {
				const contact = hitBrick(ball, brick);
				if (!contact) continue;
				brick.hp -= 1;
				state.score += 10;
				state.surrenderMs = Math.min(SURRENDER_MS, state.surrenderMs + BRICK_BONUS_MS);
				events.push({ type: 'brick', x: contact.x, y: contact.y, points: 10 });
				if (brick.hp <= 0) state.bricks = state.bricks.filter((other) => other !== brick);
				break;
			}
			// Off the bottom: the line lost the ball
			if (ball.y > FIELD_HEIGHT + BALL_RADIUS) {
				state.launched = false;
				state.surrenderMs = Math.max(0, state.surrenderMs - LOST_BALL_MS);
				ball.vx = 0;
				ball.vy = 0;
				events.push({ type: 'lost' });
				break;
			}
		}
	}

	if (state.bricks.length === 0) {
		state.level += 1;
		state.bricks = buildWall(state.level, state.nextId);
		state.nextId += state.bricks.length;
		state.launched = false;
		state.ball = { x: state.paddle, y: PADDLE_Y - BALL_RADIUS - 1, vx: 1, vy: 0 };
		events.push({ type: 'level', level: state.level });
	}
	if (state.surrenderMs <= 0) {
		state.surrenderMs = 0;
		state.status = 'over';
		events.push({ type: 'over' });
	}
	return events;
}
