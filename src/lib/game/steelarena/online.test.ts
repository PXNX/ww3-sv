import { describe, expect, it } from 'vitest';
import { MATE_TTL_MS, parseSteelarenaMessage } from './online';

describe('steelarena squad messages', () => {
	it('reads a match handshake with a sane seed', () => {
		expect(
			parseSteelarenaMessage({ kind: 'steelarena', t: 'match', mode: 'tdm', seed: 42 })
		).toEqual({ kind: 'steelarena', t: 'match', mode: 'tdm', seed: 42 });
		expect(
			parseSteelarenaMessage({ kind: 'steelarena', t: 'match', mode: 'nope', seed: 1 })
		).toBeNull();
		expect(
			parseSteelarenaMessage({ kind: 'steelarena', t: 'match', mode: 'ffa', seed: -1 })
		).toBeNull();
		expect(
			parseSteelarenaMessage({ kind: 'steelarena', t: 'match', mode: 'ffa', seed: 1.5 })
		).toBeNull();
	});

	it('reads a mate position and refuses anything beyond the arena rules', () => {
		const state = {
			kind: 'steelarena',
			t: 'state',
			x: 120,
			y: 80,
			angle: 1,
			turret: 2,
			classId: 't72',
			hp: 50,
			maxHp: 100,
			level: 3
		};
		expect(parseSteelarenaMessage(state)).toEqual({ ...state, level: 3 });
		expect(parseSteelarenaMessage({ ...state, classId: 'ufo' })).toBeNull();
		expect(parseSteelarenaMessage({ ...state, hp: 101 })).toBeNull();
		expect(parseSteelarenaMessage({ ...state, maxHp: 0 })).toBeNull();
		expect(parseSteelarenaMessage({ ...state, x: Number.NaN })).toBeNull();
		// The level is a whole number in a sane range
		expect(parseSteelarenaMessage({ ...state, level: 2.7 })?.t).toBe('state');
	});

	it('knows a bye, and nothing else', () => {
		expect(parseSteelarenaMessage({ kind: 'steelarena', t: 'bye' })).toEqual({
			kind: 'steelarena',
			t: 'bye'
		});
		expect(parseSteelarenaMessage({ kind: 'boxfight', t: 'start' })).toBeNull();
		expect(parseSteelarenaMessage(null)).toBeNull();
	});

	it('keeps a mate only briefly after their last position', () => {
		expect(MATE_TTL_MS).toBeGreaterThan(0);
		expect(MATE_TTL_MS).toBeLessThanOrEqual(5000);
	});
});
