import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// A downward swipe in a game must not close the Mini App on Android, so the launch turns the
// swipe-to-close gesture off (with closing confirmation as the fallback) and opens the app to
// full height.
function fakeApp(version = '9.0', overrides: Record<string, unknown> = {}) {
	const calls: string[] = [];
	const app = {
		initData: 'user=1&hash=abc',
		ready: () => calls.push('ready'),
		expand: () => calls.push('expand'),
		enableClosingConfirmation: () => calls.push('enableClosingConfirmation'),
		disableVerticalSwipes: () => calls.push('disableVerticalSwipes'),
		isVersionAtLeast: (wanted: string) => Number(wanted) <= Number(version),
		...overrides
	};
	vi.stubGlobal('window', { location: { hash: '' }, Telegram: { WebApp: app } });
	return calls;
}

describe('Mini App launch', () => {
	beforeEach(() => {
		vi.resetModules();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('opens to full height and turns off the swipe that closes the app', async () => {
		const calls = fakeApp();
		const { loadTelegram } = await import('./telegram.js');
		await loadTelegram();
		await loadTelegram();
		expect(calls).toEqual([
			'ready',
			'expand',
			'enableClosingConfirmation',
			'disableVerticalSwipes'
		]);
	});

	it('leaves the swipe settings alone on a client that does not know them', async () => {
		const calls = fakeApp('6.9');
		const { loadTelegram } = await import('./telegram.js');
		await loadTelegram();
		expect(calls).toEqual(['ready', 'expand']);
	});

	it('still starts when the client refuses a call', async () => {
		fakeApp('9.0', {
			expand: () => {
				throw new Error('unsupported');
			}
		});
		const { loadTelegram } = await import('./telegram.js');
		await expect(loadTelegram()).resolves.toMatchObject({ initData: 'user=1&hash=abc' });
	});
});

describe('the launch hash kept for the session', () => {
	const HASH = '#tgWebAppData=user%3D1&hash=abc';

	beforeEach(() => {
		vi.resetModules();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('keeps the launch and returns it once the router dropped it from the URL', async () => {
		const stored = new Map<string, string>();
		vi.stubGlobal('sessionStorage', {
			getItem: (key: string) => stored.get(key) ?? null,
			setItem: (key: string, value: string) => stored.set(key, value)
		});
		vi.stubGlobal('window', { location: { hash: HASH } });
		const { launchHash } = await import('./telegram.js');
		expect(launchHash()).toBe(HASH);
		expect(stored.size).toBe(1);
		(window.location as { hash: string }).hash = '';
		expect(launchHash()).toBe(HASH);
	});

	it('is null without a launch or a stored one', async () => {
		vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: () => {} });
		vi.stubGlobal('window', { location: { hash: '' } });
		const { launchHash } = await import('./telegram.js');
		expect(launchHash()).toBeNull();
	});

	it('still reads the launch when storage refuses, as in private mode', async () => {
		vi.stubGlobal('sessionStorage', {
			getItem: () => {
				throw new Error('denied');
			},
			setItem: () => {
				throw new Error('denied');
			}
		});
		vi.stubGlobal('window', { location: { hash: HASH } });
		const { launchHash } = await import('./telegram.js');
		expect(launchHash()).toBe(HASH);
	});
});
