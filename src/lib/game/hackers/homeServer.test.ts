import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newSave, type HarvestRecord } from '#lib/game/grove/state.js';
import { GROVE_SAVE_KEY } from '#lib/game/grove/storage.js';
import { localStore } from '#lib/services/storage.js';
import { HOME_SERVER_MS_PER_POWER, homeServerBonusMs } from './homeServer.js';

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
	beforeEach(() => {
		vi.stubGlobal('localStorage', memoryStorage());
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('adds nothing without a grove save', () => {
		expect(homeServerBonusMs()).toBe(0);
	});

	it('pays a second per point of installed hardware power', () => {
		const save = newSave();
		// A common card is one point of power
		save.homeServer[0] = hardware('gtx-480');
		save.homeServer[2] = hardware('gtx-480');
		localStore().write(GROVE_SAVE_KEY, save);
		expect(homeServerBonusMs()).toBe(2 * HOME_SERVER_MS_PER_POWER);
	});
});
