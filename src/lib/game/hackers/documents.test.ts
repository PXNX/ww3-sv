import { describe, expect, it } from 'vitest';
import { DOCUMENTS, DOCUMENT_IDS } from './documents';

describe('the classified documents', () => {
	it('has unique ids', () => {
		expect(new Set(DOCUMENT_IDS).size).toBe(DOCUMENT_IDS.length);
	});

	it('gives every document a full header and a body', () => {
		for (const id of DOCUMENT_IDS) {
			const doc = DOCUMENTS[id];
			expect(doc.title.length).toBeGreaterThan(3);
			expect(doc.stamp.length).toBeGreaterThan(3);
			expect(doc.code.length).toBeGreaterThan(3);
			expect(doc.body.length).toBeGreaterThanOrEqual(4);
			expect(doc.body.every((line) => line.length > 0)).toBe(true);
		}
	});

	it('stays a joke: no body line carries a placeholder', () => {
		for (const id of DOCUMENT_IDS) {
			for (const line of DOCUMENTS[id].body) expect(line).not.toMatch(/\{\w+\}/);
		}
	});
});
