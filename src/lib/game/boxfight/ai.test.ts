import { describe, expect, it } from 'vitest';
import { createRandom } from '../random.js';
import { AI_PROFILES, aiInput, createAi, DIFFICULTIES } from './ai.js';
import {
	createFight,
	MAX_SUPER,
	NO_INPUT,
	RING_WIDTH,
	stepFight,
	type FightInput
} from './fight.js';
import { MOVES, MOVE_IDS } from './moves.js';

function place(distance: number) {
	const state = createFight();
	state.fighters[0].x = RING_WIDTH / 2 - distance / 2;
	state.fighters[1].x = RING_WIDTH / 2 + distance / 2;
	return state;
}

/** Runs the AI for a while and collects what it pressed */
function collect(difficulty: (typeof DIFFICULTIES)[number], ticks: number, seed = 1) {
	const state = place(60);
	const ai = createAi();
	const random = createRandom(seed);
	const pressed: string[] = [];
	for (let i = 0; i < ticks; i++) {
		const input = aiInput(state, 1, ai, difficulty, random);
		pressed.push(...input.moves);
		stepFight(state, [NO_INPUT, input]);
	}
	return pressed;
}

describe('the boxfight AI', () => {
	it('has a profile for every difficulty, each sharper than the last', () => {
		for (const difficulty of DIFFICULTIES) expect(AI_PROFILES[difficulty]).toBeDefined();
		expect(AI_PROFILES.hard.reactionMs).toBeLessThan(AI_PROFILES.easy.reactionMs);
		expect(AI_PROFILES.hard.attackChance).toBeGreaterThan(AI_PROFILES.easy.attackChance);
	});

	it('walks towards an opponent that is far away', () => {
		const state = place(400);
		const ai = createAi();
		const input = aiInput(state, 0, ai, 'normal', createRandom(1));
		expect(input.right).toBe(true);
		expect(input.left).toBe(false);
	});

	it('presses only known moves, and each press only once', () => {
		const state = place(50);
		const ai = createAi();
		const random = createRandom(7);
		let previous: FightInput = NO_INPUT;
		for (let i = 0; i < 200; i++) {
			const input = aiInput(state, 0, ai, 'hard', random);
			for (const move of input.moves) expect(MOVE_IDS).toContain(move);
			// A held move would repeat every tick; decisions press and release
			if (previous.moves.length > 0) expect(input.moves).toEqual([]);
			previous = input;
			stepFight(state, [input, NO_INPUT]);
		}
	});

	it('throws attacks when in range', () => {
		expect(collect('normal', 600).length).toBeGreaterThan(0);
	});

	it('spends a full meter on the super when it can reach', () => {
		const state = place(50);
		state.fighters[1].super = MAX_SUPER;
		const ai = createAi();
		const random = createRandom(3);
		let sawSuper = false;
		for (let i = 0; i < 100 && !sawSuper; i++) {
			const input = aiInput(state, 1, ai, 'hard', random);
			if (input.moves.includes('super')) sawSuper = true;
			stepFight(state, [NO_INPUT, input]);
		}
		expect(sawSuper).toBe(true);
	});

	it('guards against an incoming hook at least sometimes on hard', () => {
		let guards = 0;
		for (let seed = 1; seed <= 20; seed++) {
			const state = place(50);
			state.fighters[0].action = { move: 'hook', elapsed: MOVES.hook.windup - 30, hit: false };
			const ai = createAi();
			const input = aiInput(state, 1, ai, 'hard', createRandom(seed));
			if (input.block || input.dodge) guards += 1;
		}
		expect(guards).toBeGreaterThan(5);
	});

	it('is deterministic for a seed', () => {
		expect(collect('normal', 300, 42)).toEqual(collect('normal', 300, 42));
	});
});
