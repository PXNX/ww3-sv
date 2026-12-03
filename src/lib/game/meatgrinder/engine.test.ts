import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import {
	applyGate,
	chooseGate,
	createRun,
	enemyCount,
	generateWave,
	isPositive,
	MAX_SOLDIERS,
	resolveBattle,
	STARTING_SOLDIERS,
	type Gate
} from './engine.js';

const random = () => createRandom(42);

describe('Meat Grinder gates', () => {
	it('grows the waves steadily', () => {
		expect(enemyCount(1)).toBe(5);
		expect(enemyCount(2)).toBe(7);
		expect(enemyCount(3)).toBe(10);
		expect(enemyCount(4)).toBe(12);
	});

	it.each<[Gate, number]>([
		[{ id: 'a', kind: 'add', amount: 8 }, 20],
		[{ id: 'a', kind: 'subtract', amount: 5 }, 7],
		[{ id: 'a', kind: 'multiply', amount: 3 }, 36],
		[{ id: 'a', kind: 'divide', amount: 2 }, 6]
	])('applies $kind gates to twelve soldiers', (gate, expected) => {
		expect(applyGate(12, gate)).toBe(expected);
	});

	it('never lets the squad drop below zero or pass the display cap', () => {
		expect(applyGate(3, { id: 'a', kind: 'subtract', amount: 10 })).toBe(0);
		expect(applyGate(90, { id: 'a', kind: 'multiply', amount: 3 })).toBe(MAX_SOLDIERS);
	});

	it('treats add and multiply as blue gates, subtract and divide as red', () => {
		expect(isPositive({ id: 'a', kind: 'add', amount: 2 })).toBe(true);
		expect(isPositive({ id: 'a', kind: 'multiply', amount: 2 })).toBe(true);
		expect(isPositive({ id: 'a', kind: 'subtract', amount: 2 })).toBe(false);
		expect(isPositive({ id: 'a', kind: 'divide', amount: 2 })).toBe(false);
	});
});

describe('Meat Grinder waves', () => {
	it('offers three distinct gates with both colours, and a way to survive', () => {
		for (let round = 1; round <= 30; round++) {
			const wave = generateWave(round, 3, random());
			expect(wave.gates, `round ${round}`).toHaveLength(3);
			expect(new Set(wave.gates.map((gate) => gate.id)).size).toBe(3);
			expect(wave.gates.some(isPositive)).toBe(true);
			expect(wave.gates.some((gate) => !isPositive(gate))).toBe(true);
			expect(wave.gates.some((gate) => applyGate(3, gate) > wave.enemies)).toBe(true);
		}
	});
});

describe('Meat Grinder battles', () => {
	it('costs one soldier per enemy and ends the run when nobody survives', () => {
		expect(resolveBattle(12, 5)).toEqual({ enemies: 5, losses: 5, survivors: 7, won: true });
		expect(resolveBattle(5, 5)).toEqual({ enemies: 5, losses: 5, survivors: 0, won: false });
		expect(resolveBattle(2, 9)).toEqual({ enemies: 9, losses: 2, survivors: 0, won: false });
	});
});

describe('a Meat Grinder run', () => {
	it('starts with twelve soldiers and scores the surviving squad', () => {
		const state = createRun(random());
		expect(state.soldiers).toBe(STARTING_SOLDIERS);
		expect(state.round).toBe(1);
		expect(state.score).toBe(STARTING_SOLDIERS);
		expect(state.lastBattle).toBeNull();
		expect(state.over).toBe(false);
	});

	it('takes the chosen gate, fights the wave and reads the next one', () => {
		const state = createRun(random());
		const gate = state.gates.find((candidate) => isPositive(candidate))!;
		const { state: next, event } = chooseGate(state, gate.id, random());
		expect(event).toMatchObject({
			gate,
			before: STARTING_SOLDIERS,
			afterGate: applyGate(STARTING_SOLDIERS, gate),
			round: 1
		});
		expect(next.gatesPassed).toBe(1);
		if (event!.won) {
			expect(next.round).toBe(2);
			expect(next.soldiers).toBe(event!.survivors);
			expect(next.score).toBe(100 + event!.survivors);
			expect(next.enemies).toBe(enemyCount(2));
		} else {
			expect(next.over).toBe(true);
		}
	});

	it('ends the run on a wipe and ignores later choices', () => {
		const state = createRun(random());
		const current = { ...state, soldiers: 1, gates: [{ id: 'a', kind: 'subtract', amount: 1 } as Gate] };
		const lost = chooseGate(current, 'a', random());
		expect(lost.state.over).toBe(true);
		expect(lost.event?.won).toBe(false);
		expect(chooseGate(lost.state, 'a', random()).event).toBeNull();
		expect(lost.state.score).toBe(0);
	});

	it('counts every lost soldier across the run', () => {
		const first = createRun(random());
		const gate = first.gates.find((candidate) => isPositive(candidate))!;
		const { state: second, event } = chooseGate(first, gate.id, random());
		expect(second.totalLost).toBe(event!.losses);
	});
});
