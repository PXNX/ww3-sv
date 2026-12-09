/*
 * A deploy replaces the hashed chunks of the app. A page still running the old HTML then asks for
 * a chunk the new build no longer has, and the game it was opening simply cannot start. Vite
 * reports that as a `vite:preloadError` event, so the app reloads once into the new build instead
 * of leaving a dead button. The cooldown keeps a deployment that is broken on its own from
 * looping the reload.
 */

export const STALE_RELOAD_KEY = 'update:lastStaleReload';
export const STALE_RELOAD_COOLDOWN_MS = 60_000;

/** One reload per cooldown */
export function shouldReloadForStaleChunk(
	lastReloadMs: number,
	nowMs: number,
	cooldownMs = STALE_RELOAD_COOLDOWN_MS
): boolean {
	return nowMs - lastReloadMs >= cooldownMs;
}

export interface StaleChunkOptions {
	/** Where the last reload is remembered; sessionStorage in the app */
	storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
	now?: () => number;
	reload?: () => void;
}

/** Handles a failed chunk load; returns true when it decided to reload */
export function recoverStaleChunk(options: StaleChunkOptions = {}): boolean {
	let storage: StaleChunkOptions['storage'];
	try {
		storage =
			options.storage !== undefined
				? options.storage
				: typeof sessionStorage === 'undefined'
					? null
					: sessionStorage;
	} catch {
		// Touching sessionStorage throws where site data is blocked
		storage = null;
	}
	const now = options.now ?? Date.now;
	const at = now();
	try {
		const stored = Number(storage?.getItem(STALE_RELOAD_KEY) ?? Number.NaN);
		// No usable record (never reloaded, or a corrupt one) means no cooldown
		const last = Number.isFinite(stored) ? stored : Number.NEGATIVE_INFINITY;
		if (!shouldReloadForStaleChunk(last, at)) return false;
		storage?.setItem(STALE_RELOAD_KEY, String(at));
	} catch {
		// Without a place to remember the reload there is no cooldown, and a reload could loop
		return false;
	}
	(options.reload ?? (() => location.reload()))();
	return true;
}
