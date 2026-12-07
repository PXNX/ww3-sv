/*
 * Remembers the newest day the player has opened the version history for, per device. Uses the
 * app's defensive store, so a browser with storage disabled simply gets the sheet shown again.
 */
import { localStore } from '#lib/services/storage.js';
import { isDay } from './changelog.js';

const LAST_SEEN_KEY = 'changelog:lastSeen';

export function lastSeenDay(): string | null {
	return localStore().read<string | null>(
		LAST_SEEN_KEY,
		null,
		(value): value is string | null => value === null || isDay(value)
	);
}

export function markDaySeen(date: string): void {
	localStore().write(LAST_SEEN_KEY, date);
}
