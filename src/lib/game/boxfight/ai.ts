/*
 * Boxfight's opponent AI: a decision every few hundred milliseconds, held between decisions.
 * The dice are passed in, so a seeded random gives a reproducible fight in tests, and the fight
 * simulation itself stays free of randomness.
 */
import { MOVES, SUPER_COST, type MoveId } from './moves';
import { ringDistance, TICK_MS, type FightInput, type FightState, type Side } from './fight';

export type Difficulty = 'easy' | 'normal' | 'hard';

export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'normal', 'hard'];

export interface AiProfile {
	/** Milliseconds between decisions, before the jitter */
	reactionMs: number;
	/** Chance to guard against an incoming attack */
	blockChance: number;
	/** Chance to step away from an incoming attack instead */
	dodgeChance: number;
	/** Chance to throw something when in range and free */
	attackChance: number;
	/** Chance to spend a full meter on the super */
	superChance: number;
	/** Below this stamina the AI backs off and guards */
	tiredAt: number;
}

export const AI_PROFILES: Record<Difficulty, AiProfile> = {
	easy: {
		reactionMs: 420,
		blockChance: 0.25,
		dodgeChance: 0.08,
		attackChance: 0.45,
		superChance: 0.35,
		tiredAt: 22
	},
	normal: {
		reactionMs: 260,
		blockChance: 0.5,
		dodgeChance: 0.16,
		attackChance: 0.65,
		superChance: 0.6,
		tiredAt: 34
	},
	hard: {
		reactionMs: 150,
		blockChance: 0.72,
		dodgeChance: 0.26,
		attackChance: 0.82,
		superChance: 0.85,
		tiredAt: 45
	}
};

export interface AiState {
	/** Milliseconds until the next decision */
	decisionMs: number;
	/** What the AI holds between decisions; moves only last the decision tick */
	held: FightInput;
}

export function createAi(): AiState {
	return {
		decisionMs: 0,
		held: { left: false, right: false, block: false, dodge: false, moves: [] }
	};
}

function decide(
	state: FightState,
	side: Side,
	difficulty: Difficulty,
	random: () => number
): FightInput {
	const profile = AI_PROFILES[difficulty];
	const me = state.fighters[side];
	const them = state.fighters[side === 0 ? 1 : 0];
	const distance = ringDistance(state);
	const input: FightInput = { left: false, right: false, block: false, dodge: false, moves: [] };
	const towards: -1 | 1 = them.x >= me.x ? 1 : -1;

	// A full meter is worth spending when the super can reach
	if (me.super >= SUPER_COST && distance <= MOVES.super.range && random() < profile.superChance) {
		input.moves = ['super'];
		return input;
	}

	// Something incoming: guard, step away, or eat it
	if (them.action) {
		const reach = MOVES[them.action.move].range + 8;
		if (distance <= reach) {
			const roll = random();
			if (roll < profile.dodgeChance) {
				input.dodge = true;
				input[towards === 1 ? 'left' : 'right'] = true;
				return input;
			}
			if (roll < profile.dodgeChance + profile.blockChance) {
				input.block = true;
				return input;
			}
		}
	}

	// Tired: keep the guard up and make room
	if (me.stamina < profile.tiredAt) {
		input.block = random() < 0.7;
		if (distance < 90) input[towards === 1 ? 'left' : 'right'] = true;
		return input;
	}

	if (distance <= MOVES.hook.range) {
		if (random() < profile.attackChance) {
			// A guard calls for a hook (guard damage) or a grapple up close
			const move: MoveId =
				them.blocking && distance <= MOVES.grapple.range
					? random() < 0.5
						? 'grapple'
						: 'hook'
					: random() < 0.65
						? 'jab'
						: 'hook';
			input.moves = [move];
			return input;
		}
		input.block = random() < 0.3;
		return input;
	}

	// Out of range: close the distance, or hold back a little to bait
	if (distance > 120 || random() < 0.8) input[towards === 1 ? 'right' : 'left'] = true;
	else input.block = true;
	return input;
}

/**
 * The AI's controls for this tick. Decisions come every reaction time (with jitter); a move is
 * pressed once, while directions and the guard are held until the next decision.
 */
export function aiInput(
	state: FightState,
	side: Side,
	ai: AiState,
	difficulty: Difficulty,
	random: () => number
): FightInput {
	const profile = AI_PROFILES[difficulty];
	ai.decisionMs -= TICK_MS;
	if (ai.decisionMs <= 0) {
		ai.decisionMs = profile.reactionMs * (0.7 + random() * 0.6);
		ai.held = decide(state, side, difficulty, random);
	}
	const input: FightInput = { ...ai.held };
	ai.held = { ...ai.held, moves: [] };
	return input;
}
