/*
 * What the hardware in the grove's home server is worth to a hacker: every point of
 * home-server power buys another second before the bank's admin comes back from lunch.
 * The save is read from this device, so an unreadable or missing save simply adds nothing.
 */
import { homeServerPower } from '#lib/game/grove/homeServer.js';
import { parseSave } from '#lib/game/grove/state.js';
import { GROVE_SAVE_KEY } from '#lib/game/grove/storage.js';
import { localStore } from '#lib/services/storage.js';

/** Extra desktop time per point of home-server power */
export const HOME_SERVER_MS_PER_POWER = 1000;

/** Milliseconds the home server adds to a deskop's clock, 0 when nothing is installed */
export function homeServerBonusMs(): number {
	const save = parseSave(localStore().read<unknown>(GROVE_SAVE_KEY, null));
	return save ? homeServerPower(save) * HOME_SERVER_MS_PER_POWER : 0;
}
