import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHighscores } from '#lib/services/highscore.js';
import { createStore, type KeyValueStorage } from '#lib/services/storage.js';
import { missingMessages } from '#lib/testing/messages.js';
import { MeatGrinderGame, SCORE_KEY } from './meatgrinderGame.svelte.js';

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
	if (!globalThis.requestAnimationFrame)
		globalThis.requestAnimationFrame = (() => 1) as unknown as typeof requestAnimationFrame;
	if (!globalThis.cancelAnimationFrame)
		globalThis.cancelAnimationFrame = (() => {}) as unknown as typeof cancelAnimationFrame;
	const raf = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(() => 1);
	const caf = vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {});
	const game = new MeatGrinderGame({ scores: () => scores, seed: () => seed });
	return { game, scores, raf, caf };
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe('MeatGrinderGame', () => {
	it('starts ready and can load best', () => {
		const { game, scores } = newGame();
		scores.submit(SCORE_KEY, 120);
		game.loadBest();
		expect(game.best).toBe(120);
		expect(game.status).toBe('ready');
	});

	it('start enters playing with initial state', () => {
		const { game } = newGame();
		game.start();
		expect(game.status).toBe('playing');
		expect(game.baseHp).toBeGreaterThan(0);
		expect(game.wave).toBe(1);
		expect(game.gates).toHaveLength(3);
		game.destroy();
	});

	it('sendLane spends ready soldiers', () => {
		const { game } = newGame();
		game.start();
		const before = game.ready;
		expect(before).toBeGreaterThan(0);
		game.sendLane(0);
		expect(game.ready).toBe(0);
		game.destroy();
	});

	it('pause and resume toggle status', () => {
		const { game } = newGame();
		game.start();
		game.pause();
		expect(game.status).toBe('paused');
		game.resume();
		expect(game.status).toBe('playing');
		game.destroy();
	});

	it('forfeit ends the run', () => {
		const { game } = newGame();
		game.start();
		game.forfeit();
		expect(game.status).toBe('over');
	});

	it('has every message in all locales', () => {
		expect(missingMessages(['meatgrinder_', 'mode_meatgrinder_'])).toEqual([]);
	});
});
