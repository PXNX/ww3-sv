import { describe, expect, it } from 'vitest';
import { LEVEL_IDS } from '#lib/game/venezuela/levels.js';
import { chapterFor, STORY_LEVELS } from './venezuelaStory.js';

describe('venezuela story', () => {
	it('gives every level a chapter, numbered by its place in the list', () => {
		expect(LEVEL_IDS.length).toBe(STORY_LEVELS);
		for (let index = 0; index < LEVEL_IDS.length; index++) {
			expect(chapterFor(index).number).toBe(index + 1);
		}
	});

	it('tells a different chapter on every level', () => {
		const titles = LEVEL_IDS.map((_, index) => chapterFor(index).title());
		expect(new Set(titles).size).toBe(LEVEL_IDS.length);
	});

	it('has a title, a brief and an aftermath everywhere', () => {
		for (let index = 0; index < LEVEL_IDS.length; index++) {
			const chapter = chapterFor(index);
			for (const part of [chapter.title, chapter.brief, chapter.after]) {
				expect(part().trim().length).toBeGreaterThan(0);
			}
		}
	});

	it('clamps past the last chapter', () => {
		expect(chapterFor(99).number).toBe(STORY_LEVELS);
		expect(chapterFor(99).title()).toBe(chapterFor(STORY_LEVELS - 1).title());
	});
});
