import { describe, expect, it } from 'vitest';
import { createRandom } from '../random';
import {
	BALL_RADIUS,
	BRICK_BONUS_MS,
	FIELD_HEIGHT,
	FIELD_WIDTH,
	LOST_BALL_MS,
	PADDLE_WIDTH,
	PADDLE_Y,
	SPEED_PER_LEVEL,
	SURRENDER_MS,
	ballSpeed,
	createMaginot,
	launch,
	movePaddle,
	reviveMaginot,
	stepMaginot,
	type Brick,
	type MaginotState
} from './state';

const STEP = 1000 / 60;

/** A game with a single brick in front of the ball, so a test controls the collision */
function withBrick(overrides: Partial<Brick> = {}): { state: MaginotState; brick: Brick } {
	const state = createMaginot(createRandom(1));
	const brick: Brick = { id: 99, x: 40, y: 60, w: 20, h: 5, hp: 1, ...overrides };
	state.bricks = [brick];
	state.launched = true;
	state.ball = { x: 50, y: 67, vx: 0, vy: -60 };
	return { state, brick };
}

/** Steps in fixed frames and collects the events */
function run(state: MaginotState, ms: number) {
	const events = [];
	for (let t = 0; t < ms; t += STEP) events.push(...stepMaginot(state, STEP));
	return events;
}

describe('createMaginot', () => {
	it('starts with the line centred, a wall up and the ball on the paddle', () => {
		const state = createMaginot(createRandom(1));
		expect(state.paddle).toBe(FIELD_WIDTH / 2);
		expect(state.bricks.length).toBeGreaterThan(0);
		expect(state.level).toBe(1);
		expect(state.launched).toBe(false);
		expect(state.surrenderMs).toBe(SURRENDER_MS);
		expect(state.status).toBe('playing');
	});

	it('is deterministic for a seed', () => {
		expect(createMaginot(createRandom(3)).bricks).toEqual(createMaginot(createRandom(3)).bricks);
	});
});

describe('the line and the ball', () => {
	it('moves the line within the field only', () => {
		const state = createMaginot(createRandom(1));
		expect(movePaddle(state, -20).paddle).toBe(PADDLE_WIDTH / 2);
		expect(movePaddle(state, FIELD_WIDTH + 20).paddle).toBe(FIELD_WIDTH - PADDLE_WIDTH / 2);
		expect(movePaddle(state, 40).paddle).toBe(40);
	});

	it('sits on the line until launched, then flies at the level speed', () => {
		const state = createMaginot(createRandom(1));
		stepMaginot(state, STEP);
		expect(state.ball.x).toBe(state.paddle);
		expect(state.launched).toBe(false);
		const flying = launch(state);
		expect(flying.launched).toBe(true);
		expect(Math.hypot(flying.ball.vx, flying.ball.vy)).toBeCloseTo(ballSpeed(state));
		expect(flying.ball.vy).toBeLessThan(0);
		expect(launch(flying)).toBe(flying);
	});

	it('bounces off the walls instead of leaving', () => {
		const state = createMaginot(createRandom(1));
		state.launched = true;
		state.ball = { x: 2, y: 60, vx: -50, vy: 0 };
		stepMaginot(state, 50);
		expect(state.ball.x).toBeGreaterThanOrEqual(BALL_RADIUS);
		expect(state.ball.vx).toBeGreaterThan(0);
		state.ball = { x: FIELD_WIDTH - 2, y: 60, vx: 50, vy: 0 };
		stepMaginot(state, 50);
		expect(state.ball.vx).toBeLessThan(0);
	});

	it('sends the ball back up from the line, steeper at the edges', () => {
		const state = createMaginot(createRandom(1));
		state.launched = true;
		state.paddle = 50;
		state.ball = { x: 50, y: PADDLE_Y - 2, vx: 0, vy: 60 };
		stepMaginot(state, 50);
		expect(state.ball.vy).toBeLessThan(0);
		const centreVx = Math.abs(state.ball.vx);
		state.ball = { x: 50 + PADDLE_WIDTH / 2 - 1, y: PADDLE_Y - 2, vx: 0, vy: 60 };
		stepMaginot(state, 50);
		expect(Math.abs(state.ball.vx)).toBeGreaterThan(centreVx);
	});
});

describe('bricks', () => {
	it('wears a brick down, pays for it and buys time', () => {
		const { state, brick } = withBrick({ hp: 2 });
		const before = state.surrenderMs;
		const events = stepMaginot(state, 50);
		expect(brick.hp).toBe(1);
		expect(state.score).toBe(10);
		expect(state.surrenderMs).toBeGreaterThan(before - 50);
		expect(events.some((event) => event.type === 'brick')).toBe(true);
		expect(state.bricks).toContain(brick);
	});

	it('wears a tough brick only once per touch and sends the ball away from it', () => {
		const { state, brick } = withBrick({ hp: 2 });
		// A slow ball barely moves out between sub-steps
		state.ball.vy = -5;
		state.ball.y = brick.y + brick.h + BALL_RADIUS - 0.01;
		stepMaginot(state, 50);
		stepMaginot(state, 50);
		expect(brick.hp).toBe(1);
		expect(state.ball.vy).toBeGreaterThan(0);
		expect(state.ball.y - BALL_RADIUS).toBeGreaterThanOrEqual(brick.y + brick.h);
	});

	it('crumbles a brick on its last hit', () => {
		const { state, brick } = withBrick();
		stepMaginot(state, 50);
		expect(state.bricks).not.toContain(brick);
	});

	it('never tunnels a fast ball through a brick', () => {
		const { state, brick } = withBrick();
		state.ball.vy = -400;
		stepMaginot(state, 50);
		expect(brick.hp).toBeLessThan(1);
	});

	it('starts a thicker wall when the wall is cleared', () => {
		const state = createMaginot(createRandom(1));
		const wall = state.bricks.length;
		state.bricks = [];
		const events = stepMaginot(state, STEP);
		expect(events.some((event) => event.type === 'level')).toBe(true);
		expect(state.level).toBe(2);
		expect(state.bricks.length).toBeGreaterThan(wall);
		expect(state.launched).toBe(false);
		expect(ballSpeed(state)).toBeGreaterThan(ballSpeed({ ...state, level: 1 }));
	});
});

describe('the surrender timer', () => {
	it('runs down with every step', () => {
		const state = createMaginot(createRandom(1));
		run(state, 1000);
		expect(state.surrenderMs).toBeLessThan(SURRENDER_MS);
		expect(state.surrenderMs).toBeGreaterThanOrEqual(SURRENDER_MS - 1100);
	});

	it('does not scoop up a ball that is already past the line', () => {
		const state = createMaginot(createRandom(1));
		state.launched = true;
		state.ball = { x: 50, y: PADDLE_Y + 8, vx: 0, vy: 30 };
		state.paddle = 50;
		stepMaginot(state, STEP);
		expect(state.ball.vy).toBeGreaterThan(0);
		expect(state.ball.y).toBeGreaterThan(PADDLE_Y + 8);
	});

	it('costs time for a lost ball', () => {
		const state = createMaginot(createRandom(1));
		state.launched = true;
		state.ball = { x: 10, y: FIELD_HEIGHT - 1, vx: 0, vy: 80 };
		const before = state.surrenderMs;
		const events = stepMaginot(state, 50);
		expect(events.some((event) => event.type === 'lost')).toBe(true);
		expect(state.launched).toBe(false);
		expect(state.surrenderMs).toBeCloseTo(before - 50 - LOST_BALL_MS, 0);
	});

	it('ends the run at zero, and then ignores steps', () => {
		const state = createMaginot(createRandom(1));
		state.surrenderMs = 10;
		const events = stepMaginot(state, STEP);
		expect(events.some((event) => event.type === 'over')).toBe(true);
		expect(state.status).toBe('over');
		expect(state.surrenderMs).toBe(0);
		expect(stepMaginot(state, STEP)).toEqual([]);
	});
});

describe('a whole siege', () => {
	it('keeps the ball inside the field under a fidgeting player', () => {
		const state = createMaginot(createRandom(2));
		state.paddle = 30;
		let current = launch(state);
		for (let frame = 0; frame < 1500 && current.status === 'playing'; frame++) {
			if (frame % 5 === 0) current = movePaddle(current, 50 + Math.sin(frame / 20) * 45);
			stepMaginot(current, STEP);
			expect(current.ball.x).toBeGreaterThanOrEqual(BALL_RADIUS - 1e-9);
			expect(current.ball.x).toBeLessThanOrEqual(FIELD_WIDTH - BALL_RADIUS + 1e-9);
			if (!current.launched) current = launch(current);
		}
	});
});

describe('reviving', () => {
	it('gives the government half the clock back and serves again', () => {
		const state = createMaginot(createRandom(1));
		state.surrenderMs = 0;
		state.status = 'over';
		state.launched = true;
		const revived = reviveMaginot(state);
		expect(revived.status).toBe('playing');
		expect(revived.surrenderMs).toBe(SURRENDER_MS / 2);
		expect(revived.launched).toBe(false);
		expect(revived.ball.y).toBeLessThan(PADDLE_Y);
	});

	it('does nothing to a run that is still going', () => {
		const state = createMaginot(createRandom(1));
		expect(reviveMaginot(state)).toBe(state);
	});
});
