/*
 * Boxfight: one bout in a ring, side view. Two fighters walk, block, dodge and throw jabs, hooks,
 * grapples and a super when their meter is full. Good timing is rewarded: a guard raised just before
 * the hit parries it, a dodged punch opens a counter, landed jabs chain into heavier moves, and a
 * floored fighter can fight their way up before the referee counts to ten. A round ends on a knockout or on the clock
 * (more health wins it); the first to two rounds wins the match.
 *
 * The simulation is pure and deterministic: the same state and inputs always give the same
 * results, no randomness anywhere. The AI's own dice live in ai.ts, outside the state, so a
 * friend match can run the same simulation from snapshots without a shared seed.
 */
import { MOVES, MOVE_IDS, SUPER_COST, type MoveId } from './moves';

/** One simulation tick */
export const TICK_MS = 16;
/** The ring runs from 0 to this on the x axis */
export const RING_WIDTH = 900;
/** How far from the ring's edge a fighter can stand */
export const FIGHTER_HALF = 22;
/** Units per millisecond walking forward or back */
export const WALK_SPEED = 0.22;
/** Fighters are kept at least this far apart (center to center) */
export const MIN_SEPARATION = 34;
export const MAX_HEALTH = 100;
export const MAX_STAMINA = 100;
export const MAX_GUARD = 100;
export const MAX_SUPER = 100;
/** One round lasts this long */
export const ROUND_MS = 60_000;
/** Rounds won that take the match */
export const ROUNDS_TO_WIN = 2;
/** After this many rounds a tied match is a draw */
export const MAX_ROUNDS = 5;
/** Stamina gained per millisecond: quickly while free, slowly while blocking */
export const STAMINA_REGEN = 0.02;
export const BLOCK_STAMINA_REGEN = 0.006;
/** Guard gained per millisecond while not blocking */
export const GUARD_REGEN = 0.012;
/** A dodge lasts this long, is invulnerable for the first part, and costs stamina */
export const DODGE_MS = 220;
export const DODGE_INVULN_MS = 140;
export const DODGE_COST = 10;
/** Speed of a dodge step, in units per millisecond */
export const DODGE_SPEED = 0.3;
/** Stun after a broken guard */
export const GUARD_BREAK_MS = 700;
/** How long a knocked-down fighter stays down (a grapple or a super) */
export const KNOCKDOWN_MS = 600;
/** Pause between rounds */
export const ROUND_END_MS = 2600;
/** Super meter gained by the fighter who is hit, and by one who blocks */
export const SUPER_ON_TAKEN = 6;
export const SUPER_ON_BLOCK = 4;
/** A blocked hit still deals this share of its damage */
export const BLOCK_DAMAGE = 0.15;

// -- Timing rewards -----------------------------------------------------------------------------

/** Raising the guard this shortly before a hit parries it: no damage, and the attacker reels */
export const PARRY_WINDOW_MS = 190;
/** After raising the guard, the next parry needs this long: mashing the guard earns nothing */
export const PARRY_COOLDOWN_MS = 620;
export const PARRY_STUN_MS = 460;
export const PARRY_SUPER = 14;
/** A parry or a slipped punch opens this window for a counter punch */
export const COUNTER_MS = 900;
export const COUNTER_DAMAGE = 1.5;
/** Hitting a fighter while their own swing is still winding up */
export const INTERRUPT_DAMAGE = 1.25;
export const SLIP_SUPER = 8;
/** A press during a move waits this long for the next chance to start */
export const BUFFER_MS = 220;
/** Every further hit of a combo deals this share less, down to the floor */
export const COMBO_FALLOFF = 0.08;
export const COMBO_FLOOR = 0.6;
/** The world holds its breath for a landed hit: longer for heavier ones */
export const HIT_STOP_MS: Record<MoveId, number> = { jab: 32, hook: 64, grapple: 96, super: 160 };

// -- The count ----------------------------------------------------------------------------------

/** The referee counts a floored fighter out in this time... */
export const COUNT_MS = 5000;
/** ...unless they fight their way up: each press fills this much of the way to 100 */
export const RISE_PER_PRESS = 9;
/** What drains away again per millisecond while they rest */
export const RISE_DECAY = 0.012;
/** Health a fighter gets up with */
export const RISE_HEALTH = 28;
/** How often one fighter can beat the count in a match */
export const RISES_PER_MATCH = 1;

export type Side = 0 | 1;

export interface FighterState {
	/** Center position on the ring, 0 to RING_WIDTH */
	x: number;
	/** 1 facing right, -1 facing left: always towards the opponent when free */
	facing: 1 | -1;
	health: number;
	stamina: number;
	guard: number;
	super: number;
	/** The move running, with its elapsed time and whether it already connected */
	action: { move: MoveId; elapsed: number; hit: boolean; landed?: boolean } | null;
	blocking: boolean;
	dodgeMs: number;
	dodgeDir: -1 | 1;
	invulnMs: number;
	stunMs: number;
	downMs: number;
	combo: number;
	comboTimer: number;
	/** Render-only: milliseconds left of the white hit flash */
	flashMs: number;
	roundsWon: number;
	/** While above zero, a hit into the guard is parried */
	parryMs: number;
	/** Until the guard can parry again */
	parryCooldownMs: number;
	/** While above zero, the next hit is a counter */
	counterMs: number;
	/** A move pressed while busy, started as soon as it can be */
	queued: MoveId | null;
	queuedMs: number;
	/** How often this fighter can still beat the count */
	rises: number;
}

/** `count`: one fighter is on the mat and the referee counts */
export type FightPhase = 'fight' | 'count' | 'roundEnd' | 'matchEnd';

export interface FightState {
	fighters: [FighterState, FighterState];
	round: number;
	/** Milliseconds left in the round */
	roundMs: number;
	phase: FightPhase;
	/** Milliseconds left of the between-rounds pause, or of the count */
	phaseMs: number;
	/** Who the referee is counting out, and how far they are back up (0 to 100) */
	downSide: Side | null;
	rise: number;
	/** Hit-stop left: nothing moves until it is over */
	freezeMs: number;
	roundWinner: Side | null;
	matchWinner: Side | null;
	elapsedMs: number;
}

export interface FightInput {
	left: boolean;
	right: boolean;
	block: boolean;
	dodge: boolean;
	/** Moves pressed this tick; the first one that can start wins */
	moves: readonly MoveId[];
	/** A guard that only blocks and never parries: how the computer guards most of the time */
	soft?: boolean;
}

export const NO_INPUT: FightInput = {
	left: false,
	right: false,
	block: false,
	dodge: false,
	moves: []
};

export type FightEvent =
	/** `by` landed `move` on `on` for `damage` */
	| {
			type: 'hit';
			by: Side;
			on: Side;
			move: MoveId;
			damage: number;
			combo: number;
			/** After a parry or a slip, or into the opponent's own windup */
			counter: boolean;
	  }
	/** `by`'s move was blocked by `on` */
	| { type: 'block'; by: Side; on: Side; move: MoveId }
	| { type: 'guardBreak'; by: Side; on: Side }
	/** `on` raised the guard just in time against `by` */
	| { type: 'parry'; by: Side; on: Side }
	/** `on` slipped `by`'s punch */
	| { type: 'slip'; by: Side; on: Side }
	/** `on` is on the mat and the count starts */
	| { type: 'knockdown'; on: Side }
	| { type: 'count'; number: number }
	/** `side` beat the count */
	| { type: 'rise'; side: Side }
	/** A move reached its active window with nobody in range */
	| { type: 'whiff'; by: Side; move: MoveId }
	/** `by` spent a full meter on the super */
	| { type: 'super'; by: Side }
	| { type: 'ko'; on: Side }
	| { type: 'roundEnd'; winner: Side | null }
	| { type: 'matchEnd'; winner: Side | null };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function createFighter(x: number, facing: 1 | -1): FighterState {
	return {
		x,
		facing,
		health: MAX_HEALTH,
		stamina: MAX_STAMINA,
		guard: MAX_GUARD,
		super: 0,
		action: null,
		blocking: false,
		dodgeMs: 0,
		dodgeDir: -1,
		invulnMs: 0,
		stunMs: 0,
		downMs: 0,
		combo: 0,
		comboTimer: 0,
		flashMs: 0,
		roundsWon: 0,
		parryMs: 0,
		parryCooldownMs: 0,
		counterMs: 0,
		queued: null,
		queuedMs: 0,
		rises: RISES_PER_MATCH
	};
}

/** A fresh match: both fighters at their corners of the ring, rounds not started yet */
export function createFight(): FightState {
	return {
		fighters: [createFighter(RING_WIDTH / 2 - 110, 1), createFighter(RING_WIDTH / 2 + 110, -1)],
		round: 1,
		roundMs: ROUND_MS,
		phase: 'fight',
		phaseMs: 0,
		downSide: null,
		rise: 0,
		freezeMs: 0,
		roundWinner: null,
		matchWinner: null,
		elapsedMs: 0
	};
}

/** Center-to-center distance between the two fighters */
export function ringDistance(state: FightState): number {
	return Math.abs(state.fighters[0].x - state.fighters[1].x);
}

/** True while the fighter can still do something: no move, not stunned, down or dodging */
export function isFree(fighter: FighterState): boolean {
	return (
		fighter.action === null && fighter.stunMs <= 0 && fighter.downMs <= 0 && fighter.dodgeMs <= 0
	);
}

/** How long a move lasts in total */
export function moveDuration(move: MoveId): number {
	const spec = MOVES[move];
	return spec.windup + spec.active + spec.recovery;
}

/** True while the move is in its window that can connect */
function inActiveWindow(move: MoveId, elapsed: number): boolean {
	const spec = MOVES[move];
	return elapsed >= spec.windup && elapsed < spec.windup + spec.active;
}

function other(side: Side): Side {
	return side === 0 ? 1 : 0;
}

/** Which moves a landed hit flows into: the way combos are built */
const CHAINS: Record<MoveId, readonly MoveId[]> = {
	jab: ['jab', 'hook', 'grapple', 'super'],
	hook: ['grapple', 'super'],
	grapple: [],
	super: []
};

/** True once a landed hit's follow-through can be cut short for the next move */
export function canChain(fighter: FighterState, move: MoveId): boolean {
	const action = fighter.action;
	if (!action?.landed || fighter.stunMs > 0 || fighter.downMs > 0) return false;
	const spec = MOVES[action.move];
	return action.elapsed >= spec.windup + spec.active && CHAINS[action.move].includes(move);
}

/** Starts a move if it can be started: free or chaining, enough stamina, meter for a super */
function tryStart(state: FightState, side: Side, move: MoveId, events: FightEvent[]): boolean {
	const fighter = state.fighters[side];
	const spec = MOVES[move];
	if (!isFree(fighter) && !canChain(fighter, move)) return false;
	if (fighter.stamina < spec.stamina) return false;
	if (move === 'super') {
		if (fighter.super < SUPER_COST) return false;
		fighter.super -= SUPER_COST;
		events.push({ type: 'super', by: side });
	}
	fighter.stamina -= spec.stamina;
	fighter.action = { move, elapsed: 0, hit: false, landed: false };
	fighter.blocking = false;
	fighter.queued = null;
	fighter.queuedMs = 0;
	return true;
}

/** Remembers the last move pressed for a moment, so a press during a swing is not lost */
function bufferMoves(fighter: FighterState, input: FightInput): void {
	for (const move of input.moves) {
		if (!MOVE_IDS.includes(move)) continue;
		fighter.queued = move;
		fighter.queuedMs = BUFFER_MS;
	}
}

function applyInput(state: FightState, side: Side, input: FightInput, events: FightEvent[]): void {
	const fighter = state.fighters[side];
	bufferMoves(fighter, input);

	if (fighter.stunMs > 0 || fighter.downMs > 0) {
		fighter.blocking = false;
		return;
	}

	if (fighter.dodgeMs > 0) {
		fighter.blocking = false;
		return;
	}

	if (fighter.action === null) {
		if (input.dodge && fighter.stamina >= DODGE_COST) {
			fighter.stamina -= DODGE_COST;
			fighter.dodgeMs = DODGE_MS;
			fighter.invulnMs = DODGE_INVULN_MS;
			// A held direction steps that way; without one it is a backstep away from the opponent
			const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
			fighter.dodgeDir = dir !== 0 ? (dir as -1 | 1) : (-fighter.facing as -1 | 1);
			fighter.blocking = false;
			return;
		}
	}
	if (fighter.queued && tryStart(state, side, fighter.queued, events)) return;

	// Blocking is a stance: held while free, dropped while a move runs
	const guarding = input.block && fighter.action === null;
	if (guarding && !input.soft && !fighter.blocking && fighter.parryCooldownMs <= 0) {
		fighter.parryMs = PARRY_WINDOW_MS;
		fighter.parryCooldownMs = PARRY_COOLDOWN_MS;
	}
	fighter.blocking = guarding;

	// Walking: slower behind a guard, never past the ropes
	if (fighter.action === null) {
		const speed = fighter.blocking ? WALK_SPEED * 0.5 : WALK_SPEED;
		const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
		fighter.x = clamp(fighter.x + dir * speed * TICK_MS, FIGHTER_HALF, RING_WIDTH - FIGHTER_HALF);
	}
}

/** Advances a running move: lunge, the active hit, recovery */
function advanceAction(state: FightState, side: Side, events: FightEvent[]): void {
	const fighter = state.fighters[side];
	const action = fighter.action;
	if (!action) return;
	const spec = MOVES[action.move];
	const opponent = state.fighters[other(side)];
	action.elapsed += TICK_MS;

	// The lunge is spread over windup and active
	const lungeSpan = spec.windup + spec.active;
	if (action.elapsed <= lungeSpan) {
		fighter.x += ((spec.lunge * TICK_MS) / lungeSpan) * fighter.facing;
	}

	if (!action.hit && inActiveWindow(action.move, action.elapsed)) {
		const distance = Math.abs(fighter.x - opponent.x);
		if (distance <= spec.range && opponent.invulnMs > 0 && opponent.dodgeMs > 0) {
			// Slipped: the punch is spent, and the slipper gets to answer
			action.hit = true;
			opponent.counterMs = COUNTER_MS;
			opponent.super = Math.min(MAX_SUPER, opponent.super + SLIP_SUPER);
			events.push({ type: 'slip', by: side, on: other(side) });
		} else if (distance <= spec.range && opponent.invulnMs === 0) {
			action.hit = true;
			resolveHit(state, side, action.move, events);
		} else if (distance > spec.range && !action.hit) {
			// Noted once when the active window ends without a hit
			const activeEnd = spec.windup + spec.active;
			if (action.elapsed + TICK_MS >= activeEnd)
				events.push({ type: 'whiff', by: side, move: action.move });
		}
	}

	if (action.elapsed >= moveDuration(action.move)) fighter.action = null;
}

function resolveHit(state: FightState, by: Side, move: MoveId, events: FightEvent[]): void {
	const attacker = state.fighters[by];
	const on = other(by);
	const defender = state.fighters[on];
	const spec = MOVES[move];
	const blocked = defender.blocking && !spec.unblockable;

	if (blocked && defender.parryMs > 0) {
		attacker.action = null;
		attacker.stunMs = PARRY_STUN_MS;
		attacker.combo = 0;
		attacker.queued = null;
		defender.counterMs = COUNTER_MS;
		defender.parryMs = 0;
		defender.super = Math.min(MAX_SUPER, defender.super + PARRY_SUPER);
		state.freezeMs = HIT_STOP_MS.grapple;
		events.push({ type: 'parry', by, on });
		return;
	}

	if (blocked) {
		defender.health = Math.max(0, defender.health - spec.damage * BLOCK_DAMAGE);
		defender.guard = Math.max(0, defender.guard - spec.guardDamage);
		defender.super = Math.min(MAX_SUPER, defender.super + SUPER_ON_BLOCK);
		defender.x = clamp(
			defender.x + attacker.facing * spec.knockback * 0.4,
			FIGHTER_HALF,
			RING_WIDTH - FIGHTER_HALF
		);
		events.push({ type: 'block', by, on, move });
		if (defender.guard <= 0) {
			defender.stunMs = GUARD_BREAK_MS;
			defender.guard = MAX_GUARD / 2;
			defender.blocking = false;
			events.push({ type: 'guardBreak', by, on });
		}
		return;
	}

	// Timing pays: a counter after a parry or slip, or a punch into the other's windup
	const swing = defender.action;
	const interrupted = swing !== null && swing.elapsed < MOVES[swing.move].windup;
	const counter = attacker.counterMs > 0 || interrupted;
	const bonus = attacker.counterMs > 0 ? COUNTER_DAMAGE : interrupted ? INTERRUPT_DAMAGE : 1;
	const falloff = Math.max(COMBO_FLOOR, 1 - COMBO_FALLOFF * attacker.combo);
	const damage = Math.round(spec.damage * bonus * falloff * 10) / 10;
	attacker.counterMs = 0;
	if (attacker.action) attacker.action.landed = true;
	state.freezeMs = HIT_STOP_MS[move] * (counter ? 1.5 : 1);

	defender.health = Math.max(0, defender.health - damage);
	defender.queued = null;
	defender.stunMs = Math.max(defender.stunMs, spec.hitstun);
	defender.downMs = Math.max(
		defender.downMs,
		move === 'grapple' || move === 'super' ? KNOCKDOWN_MS : 0
	);
	defender.flashMs = 120;
	defender.action = null;
	defender.blocking = false;
	defender.combo = 0;
	defender.x = clamp(
		defender.x + attacker.facing * spec.knockback,
		FIGHTER_HALF,
		RING_WIDTH - FIGHTER_HALF
	);
	attacker.super = Math.min(MAX_SUPER, attacker.super + spec.superGain);
	attacker.combo += 1;
	attacker.comboTimer = 1200;
	defender.super = Math.min(MAX_SUPER, defender.super + SUPER_ON_TAKEN);
	events.push({ type: 'hit', by, on, move, damage, combo: attacker.combo, counter });
}

/** Keeps the fighters from overlapping */
function separate(state: FightState): void {
	const [a, b] = state.fighters;
	const distance = Math.abs(a.x - b.x);
	if (distance >= MIN_SEPARATION) return;
	const push = (MIN_SEPARATION - distance) / 2;
	if (a.x <= b.x) {
		a.x = clamp(a.x - push, FIGHTER_HALF, RING_WIDTH - FIGHTER_HALF);
		b.x = clamp(b.x + push, FIGHTER_HALF, RING_WIDTH - FIGHTER_HALF);
	} else {
		a.x = clamp(a.x + push, FIGHTER_HALF, RING_WIDTH - FIGHTER_HALF);
		b.x = clamp(b.x - push, FIGHTER_HALF, RING_WIDTH - FIGHTER_HALF);
	}
}

/** Faces each fighter at the other when free to turn */
function faceOpponents(state: FightState): void {
	const [a, b] = state.fighters;
	if (isFree(a)) a.facing = a.x <= b.x ? 1 : -1;
	if (isFree(b)) b.facing = b.x >= a.x ? -1 : 1;
}

/** Timers and regeneration for one fighter */
function advanceFighter(fighter: FighterState): void {
	fighter.stunMs = Math.max(0, fighter.stunMs - TICK_MS);
	fighter.downMs = Math.max(0, fighter.downMs - TICK_MS);
	fighter.invulnMs = Math.max(0, fighter.invulnMs - TICK_MS);
	fighter.flashMs = Math.max(0, fighter.flashMs - TICK_MS);
	fighter.dodgeMs = Math.max(0, fighter.dodgeMs - TICK_MS);
	fighter.parryMs = Math.max(0, fighter.parryMs - TICK_MS);
	fighter.parryCooldownMs = Math.max(0, fighter.parryCooldownMs - TICK_MS);
	fighter.counterMs = Math.max(0, fighter.counterMs - TICK_MS);
	fighter.queuedMs = Math.max(0, fighter.queuedMs - TICK_MS);
	if (fighter.queuedMs === 0) fighter.queued = null;
	if (fighter.comboTimer > 0) {
		fighter.comboTimer = Math.max(0, fighter.comboTimer - TICK_MS);
		if (fighter.comboTimer === 0) fighter.combo = 0;
	}
	if (fighter.dodgeMs > 0) {
		fighter.x = clamp(
			fighter.x + fighter.dodgeDir * DODGE_SPEED * TICK_MS,
			FIGHTER_HALF,
			RING_WIDTH - FIGHTER_HALF
		);
	}
	fighter.stamina = Math.min(
		MAX_STAMINA,
		fighter.stamina + (fighter.blocking ? BLOCK_STAMINA_REGEN : STAMINA_REGEN) * TICK_MS
	);
	if (!fighter.blocking) fighter.guard = Math.min(MAX_GUARD, fighter.guard + GUARD_REGEN * TICK_MS);
}

function endRound(state: FightState, winner: Side | null, events: FightEvent[]): void {
	if (state.phase !== 'fight') return;
	state.phase = 'roundEnd';
	state.phaseMs = ROUND_END_MS;
	state.roundWinner = winner;
	if (winner !== null) state.fighters[winner].roundsWon += 1;
	events.push({ type: 'roundEnd', winner });
}

function startNextRound(state: FightState, events: FightEvent[]): void {
	const champion = state.fighters.findIndex((fighter) => fighter.roundsWon >= ROUNDS_TO_WIN);
	const [a, b] = state.fighters;
	const decided = champion !== -1 || state.round >= MAX_ROUNDS;
	if (decided) {
		state.phase = 'matchEnd';
		state.matchWinner =
			champion !== -1
				? (champion as Side)
				: a.roundsWon === b.roundsWon
					? null
					: a.roundsWon > b.roundsWon
						? 0
						: 1;
		events.push({ type: 'matchEnd', winner: state.matchWinner });
		return;
	}
	state.round += 1;
	state.roundMs = ROUND_MS;
	state.phase = 'fight';
	state.roundWinner = null;
	state.fighters = [
		{
			...createFighter(RING_WIDTH / 2 - 110, 1),
			super: a.super,
			roundsWon: a.roundsWon,
			rises: a.rises
		},
		{
			...createFighter(RING_WIDTH / 2 + 110, -1),
			super: b.super,
			roundsWon: b.roundsWon,
			rises: b.rises
		}
	];
}

/** A fighter with a comeback left goes down for the count instead of straight out */
function startCount(state: FightState, on: Side, events: FightEvent[]): void {
	state.phase = 'count';
	state.phaseMs = COUNT_MS;
	state.downSide = on;
	state.rise = 0;
	for (const fighter of state.fighters) {
		fighter.action = null;
		fighter.blocking = false;
		fighter.queued = null;
		fighter.dodgeMs = 0;
	}
	events.push({ type: 'knockdown', on });
}

/** One tick of the count: every press helps the floored fighter up, resting lets them sink back */
function stepCount(
	state: FightState,
	inputs: [FightInput, FightInput],
	events: FightEvent[]
): void {
	const side = state.downSide;
	if (side === null) {
		state.phase = 'fight';
		return;
	}
	const fighter = state.fighters[side];
	const input = inputs[side];
	const presses = input.moves.length + (input.dodge ? 1 : 0);
	state.rise = clamp(state.rise + presses * RISE_PER_PRESS - RISE_DECAY * TICK_MS, 0, 100);
	const step = COUNT_MS / 10;
	const before = Math.floor((COUNT_MS - state.phaseMs) / step);
	state.phaseMs = Math.max(0, state.phaseMs - TICK_MS);
	const after = Math.floor((COUNT_MS - state.phaseMs) / step);
	if (after > before) events.push({ type: 'count', number: after });

	if (state.rise >= 100) {
		fighter.rises -= 1;
		fighter.health = RISE_HEALTH;
		fighter.stunMs = 0;
		fighter.downMs = 0;
		fighter.stamina = MAX_STAMINA;
		fighter.invulnMs = 700;
		// Both start again from a fair distance
		const opponent = state.fighters[other(side)];
		const away = fighter.x <= opponent.x ? 1 : -1;
		opponent.x = clamp(fighter.x + away * 180, FIGHTER_HALF, RING_WIDTH - FIGHTER_HALF);
		opponent.stunMs = 0;
		state.phase = 'fight';
		state.downSide = null;
		events.push({ type: 'rise', side });
	} else if (state.phaseMs <= 0) {
		state.downSide = null;
		state.phase = 'fight';
		events.push({ type: 'ko', on: side });
		endRound(state, other(side), events);
	}
}

/**
 * Advances the bout one tick. `inputs` are the controls of each side this tick (held keys plus
 * the moves pressed); returns what happened for sound and effects. Mutates `state`.
 */
export function stepFight(state: FightState, inputs: [FightInput, FightInput]): FightEvent[] {
	const events: FightEvent[] = [];

	if (state.phase === 'roundEnd') {
		state.phaseMs -= TICK_MS;
		if (state.phaseMs <= 0) startNextRound(state, events);
		return events;
	}
	if (state.phase === 'count') {
		stepCount(state, inputs, events);
		return events;
	}
	if (state.phase !== 'fight') return events;

	if (state.freezeMs > 0) {
		// Presses during the hit-stop still count: this is when combos are played
		state.freezeMs = Math.max(0, state.freezeMs - TICK_MS);
		for (const side of [0, 1] as const) {
			bufferMoves(state.fighters[side], inputs[side]);
			state.fighters[side].flashMs = Math.max(0, state.fighters[side].flashMs - TICK_MS);
		}
		return events;
	}

	state.elapsedMs += TICK_MS;
	state.roundMs = Math.max(0, state.roundMs - TICK_MS);

	for (const side of [0, 1] as const) advanceFighter(state.fighters[side]);
	for (const side of [0, 1] as const) applyInput(state, side, inputs[side], events);
	// Both active windows resolve before a knockout is checked, so a trade is a trade
	for (const side of [0, 1] as const) advanceAction(state, side, events);
	faceOpponents(state);
	separate(state);

	const [a, b] = state.fighters;
	if (a.health <= 0 || b.health <= 0) {
		if (a.health <= 0 && b.health <= 0) {
			events.push({ type: 'ko', on: 0 }, { type: 'ko', on: 1 });
			endRound(state, null, events);
		} else {
			const loser: Side = a.health <= 0 ? 0 : 1;
			if (state.fighters[loser].rises > 0) {
				startCount(state, loser, events);
				return events;
			}
			events.push({ type: 'ko', on: loser });
			endRound(state, other(loser), events);
		}
	} else if (state.roundMs <= 0) {
		endRound(state, a.health === b.health ? null : a.health > b.health ? 0 : 1, events);
	}

	return events;
}
