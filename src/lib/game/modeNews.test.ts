import { describe, expect, it } from 'vitest';
import { createRandom } from '#lib/game/random.js';
import { MODES } from '#lib/modes/registry.js';
import { modeNews } from './modeNews.js';

describe('result news', () => {
	it('has a headline for every game, win or loss, record or not', () => {
		for (const mode of MODES) {
			for (const outcome of ['won', 'lost'] as const) {
				for (const isNewBest of [false, true]) {
					const line = modeNews({ mode: mode.id, outcome, isNewBest, random: createRandom(1) });
					expect(line.length, mode.id).toBeGreaterThan(0);
					expect(line, mode.id).not.toContain('{');
				}
			}
		}
	});

	it('fills the game and its country into the generic headlines', () => {
		// Every generic template needs both placeholders filled; no mode may hit a missing leader
		for (const mode of MODES) {
			for (let seed = 0; seed < 8; seed++) {
				const line = modeNews({
					mode: mode.id,
					outcome: seed % 2 === 0 ? 'won' : 'lost',
					isNewBest: seed % 3 === 0,
					random: createRandom(seed)
				});
				expect(line, mode.id).not.toMatch(/\{\w+\}/);
			}
		}
	});
});
