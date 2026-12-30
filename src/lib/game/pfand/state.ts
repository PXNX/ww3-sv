/*
 * Pfand Pickup: the bottle-return machine at the supermarket. Bottles and the odd crate drop
 * from the chute, bounce off the glass walls and have to land in the cart. Every bottle is worth
 * its deposit; a bottle that hits the floor costs a life. The machine runs faster the more you
 * return. Pure and seeded: the caller passes the random source.
 */
import type { Random } from '../random';

export const FIELD_WIDTH = 100;
export const FIELD_HEIGHT = 120;
/** Half-width of the cart, in field units */
export const CART_HALF = 11;
/** How fast the cart chases the pointer or the keys, in units per second */
export const CART_SPEED = 90;
/** Radius of a bottle, in field units */
export const BOTTLE_RADIUS = 3;
export const START_LIVES = 3;

export type BottleKind = 'plastic' | 'glass' | 'crate';

/** What each kind is worth, its size and how often it comes down the chute */
export const BOTTLE_SPECS: Record<
	BottleKind,
	{ value: number; radius: number; weight: number; speed: number }
> = {
	plastic: { value: 25, radius: 3, weight: 6, speed: 1 },
	glass: { value: 8, radius: 2.6, weight: 3, speed: 1.15 },
	crate: { value: 150, radius: 5, weight: 1, speed: 0.85 }
};

export interface Bottle {
	id: number;
	kind: BottleKind;
	x: number;
	y: number;
	vx: number;
	vy: number;
	/** Half-width, from the kind */
	radius: number;
}

export interface PfandState {
	/** Centre of the cart */
	cart: number;
	/** Where the cart is heading, from the pointer or the keys; null leaves it where it is */
	aim: number | null;
	bottles: Bottle[];
	lives: number;
	/** Deposit returned, in cents */
	score: number;
	caught: number;
	/** Milliseconds until the next bottle */
	nextSpawnMs: number;
	status: 'playing' | 'over';
	nextId: number;
}

export type PfandEvent =
	| { type: 'catch'; kind: BottleKind; value: number; x: number; y: number }
	| { type: 'miss'; kind: BottleKind; x: number; lives: number }
	| { type: 'over' };

/** How long between bottles at the start, and the shortest it gets */
export const SPAWN_MS_START = 900;
export const SPAWN_MS_MIN = 380;
/** Fall speed at the start, in units per second */
export const FALL_SPEED_START = 30;
/** How much faster things get per returned bottle */
export const PACE_PER_CATCH = 0.05;
/**
 * The fastest the bottles get. Past it a bottle at the far wall would land before the cart could
 * cross the machine, so an uncapped pace would turn a long run into a sure loss.
 */
export const PACE_MAX = 3;

/** Speed multiplier for the bottles, from the number already returned */
export function paceOf(state: PfandState): number {
	return Math.min(PACE_MAX, 1 + state.caught * PACE_PER_CATCH);
}

/**
 * Gets a run going again after the last bottle was dropped: the cart refills with lives, and the
 * bottles still falling stay where they are so the pace of the run is unchanged.
 */
export function revivePfand(state: PfandState): PfandState {
	if (state.status !== 'over') return state;
	return { ...state, status: 'playing', lives: START_LIVES - 1 };
}

export function createPfand(_random: Random): PfandState {
	return {
		cart: FIELD_WIDTH / 2,
		aim: null,
		bottles: [],
		lives: START_LIVES,
		score: 0,
		caught: 0,
		nextSpawnMs: 600,
		status: 'playing',
		nextId: 1
	};
}

function pickKind(random: Random): BottleKind {
	const kinds = Object.entries(BOTTLE_SPECS) as [BottleKind, { weight: number }][];
	const total = kinds.reduce((sum, [, spec]) => sum + spec.weight, 0);
	let roll = random() * total;
	for (const [kind, spec] of kinds) {
		roll -= spec.weight;
		if (roll <= 0) return kind;
	}
	return 'plastic';
}

function spawn(state: PfandState, random: Random): Bottle {
	const kind = pickKind(random);
	const spec = BOTTLE_SPECS[kind];
	const radius = spec.radius;
	return {
		id: state.nextId++,
		kind,
		x: radius + random() * (FIELD_WIDTH - radius * 2),
		y: -radius,
		vx: (random() - 0.5) * 14,
		vy: (FALL_SPEED_START + random() * 12) * spec.speed * paceOf(state),
		radius
	};
}

/** Moves the cart toward its aim, clamped to the field */
function stepCart(state: PfandState, dt: number) {
	if (state.aim === null) return;
	const target = Math.min(FIELD_WIDTH - CART_HALF, Math.max(CART_HALF, state.aim));
	const delta = target - state.cart;
	const travel = CART_SPEED * dt;
	state.cart += Math.abs(delta) <= travel ? delta : Math.sign(delta) * travel;
	state.cart = Math.min(FIELD_WIDTH - CART_HALF, Math.max(CART_HALF, state.cart));
}

/** The cart's line, where a bottle is caught */
export function cartTop(): number {
	return FIELD_HEIGHT - 12;
}

/** One fixed step: move the cart, drop and bounce the bottles, catch and miss them */
export function stepPfand(state: PfandState, dtMs: number, random: Random): PfandEvent[] {
	const events: PfandEvent[] = [];
	if (state.status !== 'playing' || dtMs <= 0) return events;
	const dt = Math.min(dtMs, 50) / 1000;
	stepCart(state, dt);

	state.nextSpawnMs -= dtMs;
	if (state.nextSpawnMs <= 0) {
		state.bottles.push(spawn(state, random));
		state.nextSpawnMs = Math.max(SPAWN_MS_MIN, SPAWN_MS_START - state.caught * 18);
	}

	const line = cartTop();
	const survivors: Bottle[] = [];
	for (const bottle of state.bottles) {
		bottle.x += bottle.vx * dt;
		bottle.y += bottle.vy * dt;
		// The glass walls of the machine
		if (bottle.x < bottle.radius && bottle.vx < 0) {
			bottle.x = bottle.radius;
			bottle.vx = -bottle.vx;
		} else if (bottle.x > FIELD_WIDTH - bottle.radius && bottle.vx > 0) {
			bottle.x = FIELD_WIDTH - bottle.radius;
			bottle.vx = -bottle.vx;
		}
		// Landed in the cart when it crosses the cart's line over its mouth
		if (bottle.y >= line && Math.abs(bottle.x - state.cart) <= CART_HALF) {
			const value = BOTTLE_SPECS[bottle.kind].value;
			state.score += value;
			state.caught += 1;
			events.push({ type: 'catch', kind: bottle.kind, value, x: bottle.x, y: line });
			continue;
		}
		if (bottle.y > FIELD_HEIGHT + bottle.radius) {
			state.lives -= 1;
			events.push({ type: 'miss', kind: bottle.kind, x: bottle.x, lives: state.lives });
			if (state.lives <= 0) {
				state.lives = 0;
				state.status = 'over';
				events.push({ type: 'over' });
			}
			continue;
		}
		survivors.push(bottle);
	}
	state.bottles = survivors;
	return events;
}

/** Points the cart at a field position (a pointer x or a key target) */
export function aimCart(state: PfandState, x: number): PfandState {
	if (state.status !== 'playing') return state;
	return { ...state, aim: Math.min(FIELD_WIDTH, Math.max(0, x)) };
}

/** Nudges the aim by a step, for the arrow keys */
export function nudgeCart(state: PfandState, direction: -1 | 1, step = 12): PfandState {
	return aimCart(state, (state.aim ?? state.cart) + direction * step);
}
