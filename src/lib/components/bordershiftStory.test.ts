import { describe, expect, it } from 'vitest';
import { closingFor, transmissionFor, verdictStory } from './bordershiftStory.js';

describe('bordershift story', () => {
	it('writes a different transmission for each of the first six shifts', () => {
		const texts = Array.from({ length: 6 }, (_, index) => transmissionFor(index + 1).text());
		expect(new Set(texts).size).toBe(6);
	});

	it('keeps the radio talking in a rotating pool past the written shifts', () => {
		const pool = Array.from({ length: 4 }, (_, index) => transmissionFor(7 + index).text());
		expect(new Set(pool).size).toBe(4);
		// The pool repeats: shift 11 says what shift 7 said
		expect(transmissionFor(11).text()).toBe(transmissionFor(7).text());
		// ...and never falls back to nothing
		for (const wave of [1, 7, 12, 40, 99]) {
			expect(transmissionFor(wave).speaker().trim().length).toBeGreaterThan(0);
			expect(transmissionFor(wave).text().trim().length).toBeGreaterThan(0);
		}
	});

	it('leaves a different line for every kind of call', () => {
		const lines = new Set<string>();
		for (const truth of ['family', 'psyops', 'tunnel'] as const) {
			for (const kind of ['correct', 'wrong'] as const) {
				const line = verdictStory(truth, kind);
				expect(line.trim().length).toBeGreaterThan(0);
				lines.add(line);
			}
		}
		expect(lines.size).toBe(6);
	});

	it('gives each ending its own press conference', () => {
		expect(closingFor('reputation')).not.toBe(closingFor('destabilised'));
		expect(closingFor(null)).toBe(closingFor('destabilised'));
	});
});
