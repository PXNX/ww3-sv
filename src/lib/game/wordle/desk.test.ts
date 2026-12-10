import { describe, expect, it } from 'vitest';
import { officerMood, tileTilt } from './desk';

describe('officerMood', () => {
	it('is neutral before the first guess', () => {
		expect(officerMood({ won: false, lost: false, lastMarks: null })).toBe('neutral');
	});

	it('is pleased when the latest guess had a hit', () => {
		expect(
			officerMood({
				won: false,
				lost: false,
				lastMarks: ['absent', 'present', 'absent', 'absent', 'absent']
			})
		).toBe('pleased');
	});

	it('is worried when the latest guess missed everything', () => {
		expect(
			officerMood({
				won: false,
				lost: false,
				lastMarks: ['absent', 'absent', 'absent', 'absent', 'absent']
			})
		).toBe('worried');
	});

	it('is delighted on a win and defeated on a loss', () => {
		expect(
			officerMood({
				won: true,
				lost: false,
				lastMarks: ['correct', 'correct', 'correct', 'correct', 'correct']
			})
		).toBe('delighted');
		expect(
			officerMood({
				won: false,
				lost: true,
				lastMarks: ['absent', 'absent', 'absent', 'absent', 'absent']
			})
		).toBe('defeated');
	});
});

describe('tileTilt', () => {
	it('is deterministic and stays small', () => {
		expect(tileTilt(2, 3)).toBe(tileTilt(2, 3));
		expect(Math.abs(tileTilt(0, 0))).toBeLessThan(1.1);
	});
});
