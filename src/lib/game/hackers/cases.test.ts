import { describe, expect, it } from 'vitest';
import { BANK_OWNERS } from './lore';
import { actFor, caseFor, epilogueFor } from './cases';

describe('the casebook', () => {
	it('files each bank under its owner and unknown addresses under the leader', () => {
		for (const [ip, owner] of Object.entries(BANK_OWNERS)) {
			expect(caseFor(ip, 1)).toEqual({ owner, act: 1 });
		}
		expect(caseFor('10.99.99.99', 4).owner).toBe('leader');
	});

	it('cycles through the three acts as contracts go on', () => {
		expect([1, 2, 3, 4, 5, 6, 7].map(actFor)).toEqual([1, 2, 3, 1, 2, 3, 1]);
		expect(actFor(0)).toBe(1);
		expect(actFor(Number.NaN)).toBe(1);
	});

	it('remembers the detective work before the size of the haul', () => {
		expect(epilogueFor(20, 9000, 0, 0)).toBe('haul');
		expect(epilogueFor(2, 400, 4, 0)).toBe('archivist');
		expect(epilogueFor(2, 400, 0, 2)).toBe('archivist');
		expect(epilogueFor(2, 400, 0, 0)).toBe('clean');
		expect(epilogueFor(12, 0, 0, 0)).toBe('haul');
	});
});
