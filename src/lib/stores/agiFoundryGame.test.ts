import { describe, expect, it } from 'vitest';
import { createFoundry } from '#lib/game/agifoundry/foundry.js';
import { createRandom } from '#lib/game/random.js';
import { createHighscores } from '#lib/services/highscore.js';
import { createStore, type KeyValueStorage } from '#lib/services/storage.js';
import { AgiFoundryGame, RUN_SAVE_KEY } from './agiFoundryGame.svelte';

function memoryStorage(): KeyValueStorage {
	const data = new Map<string, string>();
	return {
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => void data.set(key, value),
		removeItem: (key) => void data.delete(key)
	};
}

function newGame(storage = memoryStorage()) {
	const store = createStore(storage);
	const game = new AgiFoundryGame({
		scores: () => createHighscores(store),
		seed: () => 7,
		storage: store
	});
	return { game, storage };
}

/** A shift that has already been played for a while, without starting the animation loop */
function playedGame(storage = memoryStorage()) {
	const { game } = newGame(storage);
	game.state = { ...createFoundry(createRandom(3)), score: 42, gpu: 5, wave: 2 };
	game.status = 'playing';
	return { game, storage };
}

describe('AgiFoundryGame saves a shift', () => {
	it('restores a left shift, paused, with its score and field', () => {
		const { game, storage } = playedGame();
		const state = game.state!;
		game.save();

		const { game: back } = newGame(storage);
		expect(back.restore()).toBe(true);
		expect(back.status).toBe('paused');
		expect(back.score).toBe(42);
		expect(back.gpu).toBe(5);
		expect(back.wave).toBe(2);
		expect(back.state?.buildings.length).toBe(state.buildings.length);
		expect(back.state?.player.x).toBe(state.player.x);
	});

	it('writes nothing once the shift is over', () => {
		const { game, storage } = playedGame();
		game.status = 'over';
		game.save();
		expect(createStore(storage).read(RUN_SAVE_KEY, null)).toBeNull();
	});

	it('drops the save when a new shift starts or the old one is cleared', () => {
		const { game, storage } = playedGame();
		game.save();
		game.clearSave();
		expect(newGame(storage).game.restore()).toBe(false);
	});

	it('ignores a save that is not a running field', () => {
		const { storage } = playedGame();
		createStore(storage).write(RUN_SAVE_KEY, { v: 1, at: 0, state: { status: 'playing' } });
		expect(newGame(storage).game.restore()).toBe(false);
	});

	it('a restored field can be played on', () => {
		const { game, storage } = playedGame();
		game.save();
		const { game: back } = newGame(storage);
		back.restore();
		back.press(1, 0);
		expect(back.state!.input.x).toBe(1);
		back.release();
		expect(back.state!.input.x).toBe(0);
	});
});
