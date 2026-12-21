import { describe, expect, it } from 'vitest';
import {
	COUNTER_DAMAGE,
	COUNTER_MS,
	createFight,
	FIGHTER_HALF,
	GUARD_BREAK_MS,
	MAX_GUARD,
	MAX_HEALTH,
	MAX_SUPER,
	NO_INPUT,
	PARRY_WINDOW_MS,
	RING_WIDTH,
	RISE_HEALTH,
	ROUND_MS,
	ROUNDS_TO_WIN,
	ringDistance,
	stepFight,
	TICK_MS,
	type FightEvent,
	type FightInput,
	type FightState
} from './fight';
import { MOVES, SUPER_COST, type MoveId } from './moves';

/** Puts the fighters a given center distance apart, ring middle */
function place(state: FightState, distance: number): void {
	state.fighters[0].x = RING_WIDTH / 2 - distance / 2;
	state.fighters[1].x = RING_WIDTH / 2 + distance / 2;
	state.fighters[0].facing = 1;
	state.fighters[1].facing = -1;
}

function press(...moves: MoveId[]): FightInput {
	return { ...NO_INPUT, moves };
}

/** Steps until something matches, or gives up after a generous number of ticks */
function stepUntil(
	state: FightState,
	inputs: [FightInput, FightInput],
	match: (event: FightEvent) => boolean,
	limit = 200
): FightEvent[] {
	const seen: FightEvent[] = [];
	for (let i = 0; i < limit; i++) {
		const events = stepFight(state, inputs);
		seen.push(...events);
		if (events.some(match)) return seen;
	}
	return seen;
}

describe('a boxfight bout', () => {
	it('starts both fighters healthy and apart', () => {
		const state = createFight();
		expect(state.phase).toBe('fight');
		expect(state.fighters[0].health).toBe(MAX_HEALTH);
		expect(state.fighters[1].health).toBe(MAX_HEALTH);
		expect(ringDistance(state)).toBeGreaterThan(100);
		expect(state.fighters[0].facing).toBe(1);
		expect(state.fighters[1].facing).toBe(-1);
	});

	it('lands a jab for its damage and builds super on both sides', () => {
		const state = createFight();
		place(state, 40);
		const events = stepUntil(state, [press('jab'), NO_INPUT], (event) => event.type === 'hit');
		const hit = events.find((event) => event.type === 'hit');
		expect(hit).toMatchObject({ by: 0, on: 1, move: 'jab', damage: MOVES.jab.damage });
		expect(state.fighters[1].health).toBe(MAX_HEALTH - MOVES.jab.damage);
		expect(state.fighters[0].super).toBe(MOVES.jab.superGain);
		expect(state.fighters[1].super).toBeGreaterThan(0);
	});

	it('misses when the opponent is out of reach', () => {
		const state = createFight();
		place(state, MOVES.jab.range + 60);
		const events = stepUntil(state, [press('jab'), NO_INPUT], (event) => event.type === 'whiff');
		expect(events.some((event) => event.type === 'whiff')).toBe(true);
		expect(events.some((event) => event.type === 'hit')).toBe(false);
		expect(state.fighters[1].health).toBe(MAX_HEALTH);
	});

	it('blocks most damage and drains guard', () => {
		const state = createFight();
		place(state, 40);
		const block: FightInput = { ...NO_INPUT, block: true };
		const events = stepUntil(state, [press('hook'), block], (event) => event.type === 'block');
		expect(events.some((event) => event.type === 'block')).toBe(true);
		expect(state.fighters[1].health).toBeGreaterThan(MAX_HEALTH - MOVES.hook.damage);
		expect(state.fighters[1].guard).toBeLessThan(MAX_GUARD);
	});

	it('breaks a guard after enough blocked hits and stuns the blocker', () => {
		const state = createFight();
		place(state, 40);
		state.fighters[1].guard = MOVES.hook.guardDamage;
		const block: FightInput = { ...NO_INPUT, block: true };
		const events = stepUntil(state, [press('hook'), block], (event) => event.type === 'guardBreak');
		expect(events.some((event) => event.type === 'guardBreak')).toBe(true);
		expect(state.fighters[1].stunMs).toBeGreaterThan(GUARD_BREAK_MS / 2);
	});

	it('dodges through a hit during the invulnerable window', () => {
		const state = createFight();
		place(state, 50);
		// Start the jab, then dodge just before it would connect
		stepFight(state, [press('jab'), NO_INPUT]);
		const events = stepUntil(
			state,
			[NO_INPUT, { ...NO_INPUT, dodge: true }],
			(event) => event.type === 'hit',
			20
		);
		expect(events.some((event) => event.type === 'hit')).toBe(false);
		expect(state.fighters[1].health).toBe(MAX_HEALTH);
	});

	it('refuses the super without a full meter and takes it with one', () => {
		const state = createFight();
		place(state, 60);
		stepFight(state, [press('super'), NO_INPUT]);
		expect(state.fighters[0].action).toBeNull();

		state.fighters[0].super = SUPER_COST;
		const events = stepUntil(state, [press('super'), NO_INPUT], (event) => event.type === 'hit');
		expect(events.some((event) => event.type === 'super')).toBe(true);
		expect(events.some((event) => event.type === 'hit')).toBe(true);
		expect(state.fighters[0].super).toBe(0);
		expect(state.fighters[1].health).toBe(MAX_HEALTH - MOVES.super.damage);
	});

	it('goes through a block with the super', () => {
		const state = createFight();
		place(state, 60);
		state.fighters[0].super = MAX_SUPER;
		const block: FightInput = { ...NO_INPUT, block: true };
		const events = stepUntil(
			state,
			[press('super'), block],
			(event) => event.type === 'hit' || event.type === 'block'
		);
		expect(events.some((event) => event.type === 'hit')).toBe(true);
		expect(events.some((event) => event.type === 'block')).toBe(false);
	});

	it('ends the round on a knockout and the match after enough rounds', () => {
		const state = createFight();
		state.fighters[1].rises = 0;
		place(state, 40);
		state.fighters[1].health = 1;
		stepUntil(state, [press('jab'), NO_INPUT], (event) => event.type === 'roundEnd');
		expect(state.phase).toBe('roundEnd');
		expect(state.roundWinner).toBe(0);
		expect(state.fighters[0].roundsWon).toBe(1);

		// Wait out the pause and win the next round too
		for (let i = 0; i < 400; i++) stepFight(state, [NO_INPUT, NO_INPUT]);
		expect(state.phase).toBe('fight');
		place(state, 40);
		state.fighters[1].health = 1;
		const events = stepUntil(state, [press('jab'), NO_INPUT], (event) => event.type === 'matchEnd');
		expect(events.some((event) => event.type === 'matchEnd')).toBe(true);
		expect(state.matchWinner).toBe(0);
		expect(state.fighters[0].roundsWon).toBe(ROUNDS_TO_WIN);
	});

	it('gives the round to the healthier fighter when the clock runs out', () => {
		const state = createFight();
		state.roundMs = 16;
		state.fighters[0].health = 80;
		state.fighters[1].health = 40;
		const events = stepFight(state, [NO_INPUT, NO_INPUT]);
		expect(events.some((event) => event.type === 'roundEnd')).toBe(true);
		expect(state.roundWinner).toBe(0);
	});

	it('keeps both fighters inside the ring', () => {
		const state = createFight();
		state.fighters[0].x = 0;
		const walkLeft: FightInput = { ...NO_INPUT, left: true };
		for (let i = 0; i < 300; i++) stepFight(state, [walkLeft, NO_INPUT]);
		expect(state.fighters[0].x).toBeGreaterThanOrEqual(FIGHTER_HALF);
		expect(state.fighters[0].x).toBeLessThanOrEqual(RING_WIDTH - FIGHTER_HALF);
	});

	it('is deterministic', () => {
		const run = () => {
			const state = createFight();
			place(state, 50);
			const log: string[] = [];
			for (let i = 0; i < 400; i++) {
				const input = i % 7 === 0 ? press('jab') : i % 11 === 0 ? press('hook') : NO_INPUT;
				log.push(
					...stepFight(state, [input, { ...NO_INPUT, block: i % 3 === 0 }]).map((e) => e.type)
				);
			}
			return { log, health: state.fighters.map((fighter) => fighter.health) };
		};
		expect(run()).toEqual(run());
	});

	it('does not start a move without stamina', () => {
		const state = createFight();
		state.fighters[0].stamina = MOVES.hook.stamina - 1;
		stepFight(state, [press('hook'), NO_INPUT]);
		expect(state.fighters[0].action).toBeNull();
	});

	it('keeps the super meter between rounds', () => {
		const state = createFight();
		state.fighters[1].rises = 0;
		state.fighters[1].health = 1;
		state.fighters[0].super = 55;
		place(state, 40);
		stepUntil(state, [press('jab'), NO_INPUT], (event) => event.type === 'roundEnd');
		while (state.phase === 'roundEnd') stepFight(state, [NO_INPUT, NO_INPUT]);
		expect(state.phase).toBe('fight');
		expect(state.fighters[0].super).toBeGreaterThanOrEqual(55);
		expect(state.fighters[0].health).toBe(MAX_HEALTH);
		expect(state.round).toBe(2);
		expect(state.roundMs).toBe(ROUND_MS);
	});

	it('parries a hit when the guard goes up just before it, and stuns the attacker', () => {
		const state = createFight();
		place(state, 40);
		const seen: FightEvent[] = [];
		for (let i = 0; i < 40; i++) {
			// The guard goes up late in the hook's windup
			const block = i * TICK_MS > MOVES.hook.windup - PARRY_WINDOW_MS / 2;
			seen.push(...stepFight(state, [i === 0 ? press('hook') : NO_INPUT, { ...NO_INPUT, block }]));
			if (seen.some((event) => event.type === 'parry')) break;
		}
		expect(seen.some((event) => event.type === 'parry')).toBe(true);
		expect(state.fighters[1].health).toBe(MAX_HEALTH);
		expect(state.fighters[0].stunMs).toBeGreaterThan(0);
		expect(state.fighters[1].counterMs).toBeGreaterThan(0);
	});

	it('hits harder on a counter', () => {
		const state = createFight();
		place(state, 40);
		state.fighters[0].counterMs = COUNTER_MS;
		const events = stepUntil(state, [press('jab'), NO_INPUT], (event) => event.type === 'hit');
		expect(events.find((event) => event.type === 'hit')).toMatchObject({
			counter: true,
			damage: MOVES.jab.damage * COUNTER_DAMAGE
		});
	});

	it('chains a landed jab into a hook before the jab has recovered', () => {
		const state = createFight();
		place(state, 40);
		stepUntil(state, [press('jab'), NO_INPUT], (event) => event.type === 'hit');
		const events = stepUntil(state, [press('hook'), NO_INPUT], (event) => event.type === 'hit');
		expect(events.find((event) => event.type === 'hit')).toMatchObject({ move: 'hook', combo: 2 });
	});

	it('counts a floored fighter out unless they fight their way up', () => {
		const floor = () => {
			const state = createFight();
			place(state, 40);
			state.fighters[1].health = 1;
			stepUntil(state, [press('jab'), NO_INPUT], (event) => event.type === 'knockdown');
			expect(state.phase).toBe('count');
			return state;
		};
		const out = floor();
		stepUntil(out, [NO_INPUT, NO_INPUT], (event) => event.type === 'ko', 1000);
		expect(out.roundWinner).toBe(0);

		const up = floor();
		for (let i = 0; i < 300 && up.phase === 'count'; i++) {
			stepFight(up, [NO_INPUT, i % 8 === 0 ? press('jab') : NO_INPUT]);
		}
		expect(up.phase).toBe('fight');
		expect(up.fighters[1].health).toBe(RISE_HEALTH);
		expect(up.fighters[1].rises).toBe(0);
	});
});
