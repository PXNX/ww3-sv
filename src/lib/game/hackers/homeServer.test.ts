import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newSave, type HarvestRecord } from '#lib/game/grove/state.js';
import { GROVE_SAVE_KEY } from '#lib/game/grove/storage.js';

function memoryStorage() {
	const map = new Map<string, string>();
	return {
		getItem: (key: string) => map.get(key) ?? null,
		setItem: (key: string, value: string) => void map.set(key, value),
		removeItem: (key: string) => void map.delete(key)
	};
}

const hardware = (card: string): HarvestRecord => ({
	card,
	mutation: null,
	grade: 'rough',
	coins: 1,
	vramGb: 8
});

describe('the home server bonus', () => {
	let storage: typeof import('#lib/services/storage.js');
	let homeServer: typeof import('./homeServer.js');

	beforeEach(async () => {
		vi.stubGlobal('localStorage', memoryStorage());
		// The app-wide store keeps the storage it was first created with, so every test loads its own
		vi.resetModules();
		storage = await import('#lib/services/storage.js');
		homeServer = await import('./homeServer.js');
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('adds nothing without a grove save', () => {
		expect(homeServer.homeServerBonusMs()).toBe(0);
	});

	it('pays a second per point of installed hardware power', () => {
		const save = newSave();
		// A common card is one point of power
		save.homeServer[0] = hardware('gtx-480');
		save.homeServer[2] = hardware('gtx-480');
		storage.localStore().write(GROVE_SAVE_KEY, save);
		expect(homeServer.homeServerBonusMs()).toBe(2 * homeServer.HOME_SERVER_MS_PER_POWER);
	});
});
