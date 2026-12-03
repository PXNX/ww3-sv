import { describe, expect, it } from 'vitest';
import { createStore } from '#lib/services/storage.js';
import { advance, answer, beginMission, createStory, MISSIONS } from '#lib/game/story/campaign.js';
import { STORY_KEY, StoryGame } from './storyGame.svelte.js';

function memoryStore() {
	const map = new Map<string, string>();
	return createStore({
		getItem: (key) => map.get(key) ?? null,
		setItem: (key, value) => void map.set(key, value),
		removeItem: (key) => void map.delete(key)
	});
}

describe('StoryGame store', () => {
	it('loads a fresh campaign for a new day and persists progress', () => {
		const store = memoryStore();
		const game = new StoryGame({ store: () => store, now: () => new Date(2026, 11, 3) });
		let state = game.load();
		expect(state.mission).toBe(0);

		state = advance(answer(beginMission(state), MISSIONS[0]!.correct));
		game.save(state);
		expect(store.read(STORY_KEY, null)).toEqual({
			day: '2026-12-03',
			completed: ['swarm'],
			misses: 0
		});
	});

	it('resets yesterday’s completed campaign', () => {
		const store = memoryStore();
		store.write(STORY_KEY, {
			day: '2026-12-02',
			completed: MISSIONS.map((m) => m.id),
			misses: 2
		});
		const game = new StoryGame({ store: () => store, now: () => new Date(2026, 11, 3) });
		const state = game.load();
		expect(state.mission).toBe(0);
		expect(state.completed).toEqual([]);
	});
});