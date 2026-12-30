/*
 * Canvas gradients belong to the context that created them, so they are cached per context in a
 * WeakMap (a canvas may be discarded without keeping its gradients alive). Entries are bounded
 * per context; callers must put every value that shapes the gradient into the key.
 */

export const GRADIENT_CACHE_LIMIT = 64;

const caches = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>>();

export function cachedGradient(
	ctx: CanvasRenderingContext2D,
	key: string,
	create: (ctx: CanvasRenderingContext2D) => CanvasGradient,
	limit = GRADIENT_CACHE_LIMIT
): CanvasGradient {
	if (limit <= 0) return create(ctx);

	let cache = caches.get(ctx);
	if (!cache) {
		cache = new Map();
		caches.set(ctx, cache);
	}

	const existing = cache.get(key);
	if (existing) return existing;

	const gradient = create(ctx);
	while (cache.size >= limit) {
		const oldest = cache.keys().next().value;
		if (oldest === undefined) break;
		cache.delete(oldest);
	}
	cache.set(key, gradient);
	return gradient;
}
