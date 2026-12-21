import { describe, expect, it } from 'vitest';
import { createFight, NO_INPUT, RING_WIDTH, stepFight } from './fight.js';
import { boxfightCodeOf, boxfightStartParam, parseBoxfightMessage } from './online.js';

describe('boxfight links', () => {
	it('round-trips a squad code', () => {
		expect(boxfightStartParam('AB12CD')).toBe('boxfight_AB12CD');
		expect(boxfightCodeOf('boxfight_AB12CD')).toBe('AB12CD');
	});

	it('ignores other start parameters and malformed codes', () => {
		expect(boxfightCodeOf('squad_AB12CD')).toBeNull();
		expect(boxfightCodeOf('boxfight_')).toBeNull();
		expect(boxfightCodeOf('boxfight_has space')).toBeNull();
		expect(boxfightCodeOf(null)).toBeNull();
	});
});

describe('relay messages', () => {
	it('reads a start', () => {
		expect(
			parseBoxfightMessage({ kind: 'boxfight', t: 'start', bout: 4, hostName: 'Nova' })
		).toEqual({
			kind: 'boxfight',
			t: 'start',
			bout: 4,
			hostName: 'Nova'
		});
	});

	it('reads a guest input and drops a malformed one', () => {
		const input = { ...NO_INPUT, moves: ['jab'] };
		expect(parseBoxfightMessage({ kind: 'boxfight', t: 'input', bout: 4, seq: 3, input })).toEqual({
			kind: 'boxfight',
			t: 'input',
			bout: 4,
			seq: 3,
			input
		});
		expect(
			parseBoxfightMessage({
				kind: 'boxfight',
				t: 'input',
				bout: 4,
				seq: 3,
				input: { ...input, moves: ['flying'] }
			})
		).toBeNull();
		expect(
			parseBoxfightMessage({
				kind: 'boxfight',
				t: 'input',
				bout: 4,
				seq: 3,
				input: { ...input, block: 'yes' }
			})
		).toBeNull();
	});

	it('reads a snapshot of a real fight, and rejects a tampered one', () => {
		const state = createFight();
		state.fighters[0].x = RING_WIDTH / 2 - 60;
		state.fighters[0].action = { move: 'hook', elapsed: 100, hit: false };
		stepFight(state, [NO_INPUT, NO_INPUT]);
		const wire = JSON.parse(JSON.stringify(state));
		expect(
			parseBoxfightMessage({ kind: 'boxfight', t: 'snapshot', bout: 4, state: wire })
		).not.toBeNull();
		expect(
			parseBoxfightMessage({
				kind: 'boxfight',
				t: 'snapshot',
				bout: 4,
				state: { ...wire, phase: 'teleporting' }
			})
		).toBeNull();
		expect(
			parseBoxfightMessage({
				kind: 'boxfight',
				t: 'snapshot',
				bout: 4,
				state: { ...wire, fighters: [{ ...wire.fighters[0], health: 'lots' }, wire.fighters[1]] }
			})
		).toBeNull();
	});

	it('ignores other games and garbage', () => {
		expect(parseBoxfightMessage({ kind: 'raid', t: 'start' })).toBeNull();
		expect(parseBoxfightMessage('hello')).toBeNull();
		expect(parseBoxfightMessage(null)).toBeNull();
	});

	it('reads an end', () => {
		expect(parseBoxfightMessage({ kind: 'boxfight', t: 'end', bout: 4 })).toEqual({
			kind: 'boxfight',
			t: 'end',
			bout: 4
		});
	});

	it('keeps the well-formed effects of a snapshot and drops the rest', () => {
		const state = JSON.parse(JSON.stringify(createFight()));
		const good = { type: 'hit', by: 0, on: 1, move: 'jab', damage: 5, combo: 1, counter: false };
		const fx = [good, { type: 'hit', by: 7 }, { type: 'nuke' }, 'x'];
		const message = parseBoxfightMessage({ kind: 'boxfight', t: 'snapshot', bout: 4, state, fx });
		expect(message).toMatchObject({ t: 'snapshot', fx: [good] });
	});

	it('needs a bout on everything but the ring presence', () => {
		expect(parseBoxfightMessage({ kind: 'boxfight', t: 'here', busy: true })).toMatchObject({
			busy: true
		});
		expect(parseBoxfightMessage({ kind: 'boxfight', t: 'end' })).toBeNull();
	});
});
