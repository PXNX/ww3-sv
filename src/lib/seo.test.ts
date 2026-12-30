import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LEGAL_PAGES } from '#lib/legal/pages.js';
import { MODES } from '#lib/modes/registry.js';
import { metaTags, pageMeta } from './seo';

describe('page metadata', () => {
	it('covers the start screen, the settings, the shop, the changelog and every playable game', () => {
		expect(pageMeta('/')?.title).toBe('World War 3');
		expect(pageMeta('/settings')?.title).toBe('Settings | World War 3');
		expect(pageMeta('/shop')?.title).toBe('Supply depot | World War 3');
		expect(pageMeta('/changelog')?.title).toBe('Version history | World War 3');
		for (const mode of MODES) {
			if (mode.status === 'playable') expect(pageMeta(mode.href), mode.id).toBeDefined();
		}
	});

	it('gives every legal page a title and a short description', () => {
		for (const page of LEGAL_PAGES) {
			const meta = pageMeta(page.path);
			expect(meta, page.id).toBeDefined();
			expect(meta!.title, page.id).toBe(`${page.title()} | World War 3`);
			expect(meta!.description.length, page.id).toBeLessThanOrEqual(200);
		}
	});

	it('ignores a trailing slash and returns nothing for an unknown path', () => {
		expect(pageMeta('/play/chess/')).toEqual(pageMeta('/play/chess'));
		expect(pageMeta('/nope')).toBeUndefined();
	});

	it('gives every game its own preview image that exists', () => {
		for (const mode of MODES) {
			if (mode.status !== 'playable') continue;
			const image = pageMeta(mode.href)!.image!;
			expect(image, mode.id).toBe(`/og/${mode.id}.webp`);
			expect(existsSync(`static${image}`), mode.id).toBe(true);
		}
		expect(existsSync('static/og-image.webp')).toBe(true);
	});

	it('keeps every description short enough for a preview', () => {
		for (const mode of MODES) {
			if (mode.status === 'playable') {
				expect(pageMeta(mode.href)!.description.length, mode.id).toBeLessThanOrEqual(200);
			}
		}
	});
});

describe('meta tags', () => {
	const meta = { title: 'A "quoted" <title>', description: 'Fish & chips' };

	it('escapes attribute values', () => {
		const html = metaTags(meta, '/settings');
		expect(html).toContain('content="A &quot;quoted&quot; &lt;title&gt;"');
		expect(html).toContain('content="Fish &amp; chips"');
	});

	it('adds absolute URLs only when the site URL is known', () => {
		expect(metaTags(meta, '/settings')).not.toContain('og:image');
		const html = metaTags(meta, '/settings', 'https://example.test');
		expect(html).toContain('<link rel="canonical" href="https://example.test/settings" />');
		const chess = metaTags(
			{ ...meta, image: '/og/chess.webp' },
			'/play/chess',
			'https://example.test'
		);
		expect(chess).toContain('content="https://example.test/og/chess.webp"');
		expect(chess).toContain('property="og:image:type" content="image/webp"');
		expect(html).toContain('property="og:image" content="https://example.test/og-image.webp"');
	});
});
