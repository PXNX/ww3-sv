import { describe, expect, it } from 'vitest';
import { createHighscores } from '#lib/services/highscore.js';
import { createStore, type KeyValueStorage } from '#lib/services/storage.js';
import { missingMessages } from '#lib/testing/messages.js';
import { MeatGrinderGame, SCORE_KEY, STARTING_SOLDIER_COUNT } from './meatgrinderGame.svelte.js';

function memoryStorage(): KeyValueStorage {
	const data = new Map<string, string>();
	return {
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => void data.set(key, value),
		removeItem: (key) => void data.delete(key)
	};
}

function newGame(seed = 42) {
	const scores = createHighscores(createStore(memoryStorage()));
	const game = new MeatGrinderGame({
		scores: () => scores,
		seed: () => seed
	});
	return { game, scores };
}

describe('MeatGrinderGame', () => {
	it('starts with twelve soldiers and the first wave', () => {
		const { game } = newGame();
		game.start();
		expect(game.status).toBe('playing');
		expect(game.score).toBe(STARTING_SOLDIER_COUNT);
		expect(game.soldiers).toBe(STARTING_SOLDIER_COUNT);
		expect(game.round).toBe(1);
		expect(game.gates).toHaveLength(3);
		expect(game.enemies).toBeGreaterThan(0);
		expect(game.lastEvent).toBeNull();
	});

	it('choosing a gate changes the squad and advances the round', () => {
		const { game } = newGame();
		game.start();
		game.chooseGate(0);
		expect(game.lastEvent).not.toBeNull();
		expect(game.gates).toHaveLength(3);
		if (game.status !== 'over') {
			expect(game.round).toBe(2);
			expect(game.soldiers).toBe(game.lastEvent!.survivors);
		}
	});

	it('submits a score and flags a new best when the run ends', () => {
		const { game, scores } = newGame();
		game.start();
		game.state = { ...game.state, score: 250 };
		game.forfeit();
		expect(game.status).not.toBe('playing');
		expect(scores.get(SCORE_KEY)).toBe(250);
		expect(game.isNewBest).toBe(true);
		expect(game.best).toBe(250);
	});

	it('loads the stored best', () => {
		const { game, scores } = newGame();
		scores.submit(SCORE_KEY, 300);
		game.loadBest();
		expect(game.best).toBe(300);
	});

	it('ignores a gate choice after the run ends', () => {
		const { game } = newGame();
		game.start();
		game.forfeit();
		const round = game.round;
		game.chooseGate(0);
		expect(game.round).toBe(round);
	});

	it('has every message in all locales', () => {
		expect(missingMessages(['meatgrinder_', 'mode_meatgrinder_'])).toEqual([]);
	});
});
