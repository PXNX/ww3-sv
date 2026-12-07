import { describe, expect, it } from 'vitest';
import {
	STALE_RELOAD_COOLDOWN_MS,
	STALE_RELOAD_KEY,
	recoverStaleChunk,
	shouldReloadForStaleChunk
} from './staleBuild';

/** A sessionStorage stand-in backed by a Map */
function fakeStorage(initial: Record<string, string> = {}) {
	const data = new Map(Object.entries(initial));
	return {
		data,
		getItem: (key: string) => data.get(key) ?? null,
		setItem: (key: string, value: string) => void data.set(key, value)
	};
}

describe('shouldReloadForStaleChunk', () => {
	const now = 1_000_000;

	it('reloads when there was no recent reload', () => {
		expect(shouldReloadForStaleChunk(0, now)).toBe(true);
		expect(shouldReloadForStaleChunk(now - STALE_RELOAD_COOLDOWN_MS, now)).toBe(true);
	});

	it('stays put inside the cooldown, so a broken deploy cannot loop', () => {
		expect(shouldReloadForStaleChunk(now - 1, now)).toBe(false);
		expect(shouldReloadForStaleChunk(now - STALE_RELOAD_COOLDOWN_MS + 1, now)).toBe(false);
	});

	it('does not reload on a clock that went backwards', () => {
		expect(shouldReloadForStaleChunk(now + 5000, now)).toBe(false);
	});
});

describe('recoverStaleChunk', () => {
	it('reloads once, then waits out the cooldown', () => {
		const storage = fakeStorage();
		let reloads = 0;
		const reload = () => reloads++;
		const now = 500_000;
		expect(recoverStaleChunk({ storage, now: () => now, reload })).toBe(true);
		expect(reloads).toBe(1);
		expect(storage.data.get(STALE_RELOAD_KEY)).toBe(String(now));
		expect(recoverStaleChunk({ storage, now: () => now + 1000, reload })).toBe(false);
		expect(reloads).toBe(1);
		expect(recoverStaleChunk({ storage, now: () => now + STALE_RELOAD_COOLDOWN_MS, reload })).toBe(
			true
		);
		expect(reloads).toBe(2);
	});

	it('treats a corrupt stored value as never reloaded', () => {
		const storage = fakeStorage({ [STALE_RELOAD_KEY]: 'not a number' });
		let reloads = 0;
		expect(recoverStaleChunk({ storage, now: () => 10, reload: () => reloads++ })).toBe(true);
		expect(reloads).toBe(1);
	});

	it('still reloads without a storage to remember it', () => {
		let reloads = 0;
		expect(recoverStaleChunk({ storage: null, reload: () => reloads++ })).toBe(true);
		expect(reloads).toBe(1);
	});
});
