import { describe, expect, it } from 'vitest';
import { ISLANDS } from '#lib/game/beachhead/config.js';
import { chapterFor, STORY_ISLANDS } from './beachheadStory.js';

describe('beachhead story', () => {
	it('gives every island a chapter, numbered by its place on the chart', () => {
		expect(ISLANDS.length).toBeGreaterThan(STORY_ISLANDS);
		for (let index = 0; index < ISLANDS.length; index++) {
			expect(chapterFor(index).number).toBe(index + 1);
		}
	});

	it('tells a different chapter on each island of the written arc', () => {
		const titles = Array.from({ length: STORY_ISLANDS }, (_, index) => chapterFor(index).title());
		expect(new Set(titles).size).toBe(STORY_ISLANDS);
	});

	it('has a title, a source, a text and an aftermath everywhere', () => {
		for (let index = 0; index < ISLANDS.length; index++) {
			const chapter = chapterFor(index);
			for (const part of [chapter.title, chapter.source, chapter.text, chapter.after]) {
				expect(part().trim().length).toBeGreaterThan(0);
			}
		}
	});

	it('reuses a biome chapter past the written arc', () => {
		const beyond = ISLANDS.slice(STORY_ISLANDS);
		expect(beyond.length).toBeGreaterThan(0);
		for (let index = STORY_ISLANDS; index < ISLANDS.length; index++) {
			const theme = ISLANDS[index].theme;
			// The same biome tells the same story, a different one tells a different story
			const first = ISLANDS.findIndex(
				(island, other) => other >= STORY_ISLANDS && island.theme === theme
			);
			expect(chapterFor(index).text()).toBe(chapterFor(first).text());
			const other = ISLANDS.findIndex(
				(island, at) => at >= STORY_ISLANDS && island.theme !== theme
			);
			if (other >= 0) expect(chapterFor(index).text()).not.toBe(chapterFor(other).text());
		}
	});

	it('closes the arc on the throne island', () => {
		const last = chapterFor(STORY_ISLANDS - 1);
		expect(last.after()).not.toBe(chapterFor(STORY_ISLANDS - 2).after());
	});
});
