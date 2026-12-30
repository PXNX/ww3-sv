import { describe, expect, it } from 'vitest';
import { cachedGradient, GRADIENT_CACHE_LIMIT } from './gradients';

function fakeContext() {
	let linear = 0;
	let radial = 0;
	const gradient = (kind: string, id: number): CanvasGradient =>
		({
			kind,
			id,
			addColorStop() {}
		}) as unknown as CanvasGradient;
	const ctx = {
		createLinearGradient() {
			return gradient('linear', ++linear);
		},
		createRadialGradient() {
			return gradient('radial', ++radial);
		}
	} as unknown as CanvasRenderingContext2D;
	return {
		ctx,
		counts: () => ({ linear, radial })
	};
}

function linear(ctx: CanvasRenderingContext2D): CanvasGradient {
	const g = ctx.createLinearGradient(0, 0, 0, 10);
	g.addColorStop(0, '#000');
	g.addColorStop(1, '#fff');
	return g;
}

describe('cachedGradient', () => {
	it('builds a gradient once per context and key', () => {
		const { ctx, counts } = fakeContext();
		const first = cachedGradient(ctx, 'sky', linear);
		const second = cachedGradient(ctx, 'sky', linear);
		expect(second).toBe(first);
		expect(counts()).toEqual({ linear: 1, radial: 0 });
	});

	it('keeps different keys separate', () => {
		const { ctx, counts } = fakeContext();
		const a = cachedGradient(ctx, 'day', linear);
		const b = cachedGradient(ctx, 'night', linear);
		expect(a).not.toBe(b);
		expect(counts().linear).toBe(2);
	});

	it('caches radial gradients too', () => {
		const { ctx, counts } = fakeContext();
		const build = (c: CanvasRenderingContext2D) => {
			const g = c.createRadialGradient(0, 0, 1, 0, 0, 5);
			g.addColorStop(0, '#fff');
			return g;
		};
		const first = cachedGradient(ctx, 'glow', build);
		expect(cachedGradient(ctx, 'glow', build)).toBe(first);
		expect(counts()).toEqual({ linear: 0, radial: 1 });
	});

	it('does not share gradients between contexts', () => {
		const a = fakeContext();
		const b = fakeContext();
		const fromA = cachedGradient(a.ctx, 'sky', linear);
		const fromB = cachedGradient(b.ctx, 'sky', linear);
		expect(fromA).not.toBe(fromB);
		expect(a.counts().linear).toBe(1);
		expect(b.counts().linear).toBe(1);
		const againA = cachedGradient(a.ctx, 'sky', linear);
		expect(againA).toBe(fromA);
		expect(a.counts().linear).toBe(1);
	});

	it('evicts the oldest entry when the per-context cache is full', () => {
		const { ctx, counts } = fakeContext();
		const a = cachedGradient(ctx, 'a', linear, 2);
		const b = cachedGradient(ctx, 'b', linear, 2);
		expect(cachedGradient(ctx, 'a', linear, 2)).toBe(a);
		expect(counts().linear).toBe(2);

		const c = cachedGradient(ctx, 'c', linear, 2);
		expect(c).not.toBe(a);
		expect(counts().linear).toBe(3);

		const aAgain = cachedGradient(ctx, 'a', linear, 2);
		expect(aAgain).not.toBe(a);
		expect(counts().linear).toBe(4);
		expect(cachedGradient(ctx, 'c', linear, 2)).toBe(c);
		expect(counts().linear).toBe(4);
		expect(b).toBeDefined();
	});

	it('skips caching when the limit is zero', () => {
		const { ctx, counts } = fakeContext();
		const first = cachedGradient(ctx, 'sky', linear, 0);
		const second = cachedGradient(ctx, 'sky', linear, 0);
		expect(first).not.toBe(second);
		expect(counts().linear).toBe(2);
	});

	it('uses a bounded default limit', () => {
		const { ctx, counts } = fakeContext();
		const first = cachedGradient(ctx, 'k0', linear);
		for (let i = 1; i < GRADIENT_CACHE_LIMIT; i++) cachedGradient(ctx, `k${i}`, linear);
		expect(counts().linear).toBe(GRADIENT_CACHE_LIMIT);
		cachedGradient(ctx, `k${GRADIENT_CACHE_LIMIT}`, linear);
		expect(counts().linear).toBe(GRADIENT_CACHE_LIMIT + 1);
		const rebuilt = cachedGradient(ctx, 'k0', linear);
		expect(rebuilt).not.toBe(first);
		expect(counts().linear).toBe(GRADIENT_CACHE_LIMIT + 2);
	});
});
