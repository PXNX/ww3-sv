import { describe, expect, it } from 'vitest';
import { HIDDEN_THINGS, hiddenById, hiddenNear, isHiddenId } from './hidden.js';
import { noteFind, questById } from './quests.js';
import { newSave } from './state.js';
import { WORLD_HEIGHT, WORLD_WIDTH, inLake } from './world.js';

describe('the lost things', () => {
	it('puts every one on dry land inside the map', () => {
		for (const thing of HIDDEN_THINGS) {
			expect(thing.x).toBeGreaterThan(0);
			expect(thing.x).toBeLessThan(WORLD_WIDTH);
			expect(thing.y).toBeGreaterThan(0);
			expect(thing.y).toBeLessThan(WORLD_HEIGHT);
			expect(inLake(thing.x, thing.y)).toBe(false);
		}
	});

	it('keeps them apart, so only one is in reach at a time', () => {
		for (const [i, a] of HIDDEN_THINGS.entries()) {
			for (const b of HIDDEN_THINGS.slice(i + 1)) {
				expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(200);
			}
		}
	});

	it('finds the one in reach and skips the ones already found', () => {
		const thing = HIDDEN_THINGS[0];
		expect(hiddenNear(thing.x + 10, thing.y, [])).toBe(thing);
		expect(hiddenNear(thing.x + 10, thing.y, [thing.id])).toBeNull();
		expect(hiddenNear(thing.x + 400, thing.y, [])).toBeNull();
		expect(hiddenById(thing.id)).toBe(thing);
		expect(isHiddenId(thing.id)).toBe(true);
		expect(isHiddenId('nope')).toBe(false);
	});

	it('counts a picked-up thing towards the riddle that asked for it', () => {
		const save = newSave();
		const quest = questById('altman-drawing');
		expect(quest.goal.kind).toBe('find');
		save.quests['altman-drawing'] = { progress: 0, done: false };
		noteFind(save, 'drawing');
		expect(save.quests['altman-drawing']?.progress).toBe(1);
	});
});
