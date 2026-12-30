/*
 * Deterministic layout audit across the project's standard viewports using headless Chromium over
 * the DevTools protocol. Starts its own browser, navigates routes from the running dev server,
 * emulates each viewport, and measures horizontal overflow, tiny tap targets, off-screen controls
 * and uncaught runtime errors instead of relying on screenshots or manual iframe tricks.
 *
 *   bun scripts/layout-audit.ts [url] [--routes=all|home,steelarena,grove] [--viewports=320x568,...]
 *                              [--strict] [--json=path] [--wait=30] [--help]
 *
 * Exits 1 on load failures or horizontal overflow; --strict also fails on tiny tap targets,
 * off-screen controls and runtime exceptions. Needs the dev server running (see dev-ready.ts).
 */
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
	console.log(`Usage: bun scripts/layout-audit.ts [url] [options]

  --routes=all|home,steelarena,grove   routes to audit (default: all playable modes)
  --viewports=320x568,375x667,...      CSS viewports (default: the project's standard six)
  --strict                             also fail on tiny tap targets, off-screen controls and errors
  --json=<path>                        write full results as JSON
  --locale=<en|de|fa|ar|uk|ru>         seed the app locale before navigation (RTL checks)
  --wait=<seconds>                     hydration wait per page (default: 30)
  --url=<url>                          dev server base URL (default: http://localhost:3021)`);
	process.exit(0);
}

function option(name: string, fallback: string): string {
	const prefix = `--${name}=`;
	const value = args.find((arg) => arg.startsWith(prefix));
	return value ? value.slice(prefix.length) : fallback;
}
const baseUrl = (
	option('url', '') ||
	args.find((arg) => !arg.startsWith('-') && /^https?:\/\//u.test(arg)) ||
	'http://localhost:3021'
).replace(/\/$/u, '');
const rawWaitSec = Number(option('wait', '30'));
if (!Number.isFinite(rawWaitSec) || rawWaitSec < 0)
	throw new Error('--wait must be a non-negative number of seconds');
const waitMs = Math.max(1, rawWaitSec) * 1000;
const strict = args.includes('--strict');
const jsonPath = option('json', '');
const locale = option('locale', '');
const LOCALES = ['en', 'de', 'fa', 'ar', 'uk', 'ru'];
if (locale && !LOCALES.includes(locale))
	throw new Error(`--locale must be one of: ${LOCALES.join(', ')}`);

const DEFAULT_VIEWPORTS = [
	[320, 568],
	[375, 667],
	[667, 375],
	[768, 1024],
	[1024, 768],
	[1280, 800]
] as const;

function parseViewports(raw: string): { width: number; height: number }[] {
	const parsed = raw.split(',').map((entry) => {
		const match = /^(\d+)x(\d+)$/u.exec(entry.trim());
		if (!match) throw new Error(`Invalid viewport "${entry}" (expected WIDTHxHEIGHT)`);
		const width = Number(match[1]);
		const height = Number(match[2]);
		if (width < 100 || height < 100 || width > 5000 || height > 5000)
			throw new Error(`Viewport "${entry}" is outside 100–5000 px`);
		return { width, height };
	});
	if (parsed.length === 0) throw new Error('--viewports needs at least one WIDTHxHEIGHT');
	return parsed;
}
const viewports = option('viewports', '')
	? parseViewports(option('viewports', ''))
	: DEFAULT_VIEWPORTS.map(([width, height]) => ({ width, height }));

const registry = readFileSync(join(root, 'src/lib/modes/registry.ts'), 'utf8');
const playable = [...registry.matchAll(/id: '(\w+)',\s*status: 'playable'/g)].map(([, id]) => id);
const routeDirs = readdirSync(join(root, 'src/routes/play'), { withFileTypes: true })
	.filter((entry) => entry.isDirectory())
	.map((entry) => entry.name);
const available = [...new Set([...playable, ...routeDirs])].sort();

const rawRoutes = option('routes', 'all');
if (!rawRoutes.trim()) throw new Error('--routes needs at least one route id');
const routeIds =
	rawRoutes === 'all'
		? playable.length
			? playable
			: available
		: rawRoutes
				.split(',')
				.map((entry) => entry.trim().replace(/^\/?play\//u, ''))
				.filter(Boolean);
if (routeIds.length === 0) throw new Error('--routes matched no route ids');
const unknownRoutes = routeIds.filter((id) => id !== 'home' && !available.includes(id));
if (unknownRoutes.length) throw new Error(`Unknown route(s): ${unknownRoutes.join(', ')}`);
const routes = routeIds.map((id) => (id === 'home' ? '/' : `/play/${id}`));

function findBrowser(): string {
	const candidates = [
		process.env.EDGE_PATH,
		process.env.CHROME_PATH,
		'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
		'C:/Program Files/Google/Chrome/Application/chrome.exe',
		'/usr/bin/google-chrome',
		'/usr/bin/google-chrome-stable',
		'/usr/bin/chromium',
		'/usr/bin/chromium-browser'
	];
	const playwright = join(homedir(), '.cache', 'ms-playwright');
	if (existsSync(playwright)) {
		for (const dir of readdirSync(playwright)
			.filter((name) => name.startsWith('chromium-'))
			.sort()
			.reverse()) {
			candidates.push(join(playwright, dir, 'chrome-linux64', 'chrome'));
			candidates.push(join(playwright, dir, 'chrome-linux', 'chrome'));
		}
	}
	const found = candidates.find((path) => path && existsSync(path));
	if (!found) {
		throw new Error(
			'No Chromium browser found: set CHROME_PATH or EDGE_PATH (or install Playwright Chromium)'
		);
	}
	return found;
}

async function freePort(): Promise<number> {
	const net = await import('node:net');
	return new Promise((resolvePort, reject) => {
		const server = net.createServer();
		server.once('error', reject);
		server.listen(0, '127.0.0.1', () => {
			const address = server.address();
			const port = typeof address === 'object' && address ? address.port : 0;
			server.close(() => resolvePort(port));
		});
	});
}

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

interface AuditValue {
	overflowX: number;
	scrollWidth: number;
	bodyText: number;
	canvas: number;
	hasMain: boolean;
	smallCount: number;
	small: { el: string; w: number; h: number }[];
	offscreenCount: number;
	offscreen: { el: string; x: number }[];
	title: string;
	overlay: boolean;
}
interface CheckResult {
	route: string;
	viewport: string;
	ok: boolean;
	warnings: string[];
	failures: string[];
	exceptions: string[];
	audit: AuditValue | null;
}

const AUDIT_EXPRESSION = `(() => {
	const vw = window.innerWidth;
	const doc = document.documentElement;
	const body = document.body;
	const label = (el) => (el.getAttribute('aria-label') || (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 30) || el.tagName.toLowerCase());
	const visible = (el) => {
		const r = el.getBoundingClientRect();
		const cs = getComputedStyle(el);
		return r.width > 0.5 && r.height > 0.5 && cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) !== 0;
	};
	const controls = [...document.querySelectorAll('button, a[href], [role="button"], [role="tab"], input, select, textarea, summary')];
	const small = [];
	const offscreen = [];
	for (const el of controls) {
		if (!visible(el)) continue;
		if (el.closest('[aria-hidden="true"], [inert]')) continue;
		const r = el.getBoundingClientRect();
		if (r.width < 32 || r.height < 32) small.push({ el: label(el), w: Math.round(r.width), h: Math.round(r.height) });
		let scrolls = false;
		for (let p = el.parentElement; p; p = p.parentElement) {
			const cs = getComputedStyle(p);
			if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && p.scrollWidth > p.clientWidth + 1) { scrolls = true; break; }
		}
		if (!scrolls && (r.right < -1 || r.left > vw + 1)) offscreen.push({ el: label(el), x: Math.round(r.left) });
	}
	return {
		overflowX: Math.max(doc.scrollWidth, body ? body.scrollWidth : 0) - vw,
		scrollWidth: Math.max(doc.scrollWidth, body ? body.scrollWidth : 0),
		bodyText: (body && body.innerText ? body.innerText.trim().length : 0),
		canvas: document.querySelectorAll('canvas').length,
		hasMain: !!document.querySelector('main'),
		smallCount: small.length,
		small: small.slice(0, 10),
		offscreenCount: offscreen.length,
		offscreen: offscreen.slice(0, 10),
		title: document.title,
		overlay: !!document.querySelector('vite-error-overlay')
	};
})()`;

async function main(): Promise<number> {
	const probe = await fetch(baseUrl, { signal: AbortSignal.timeout(5000) }).catch(() => null);
	if (!probe || !probe.ok) {
		throw new Error(
			`Dev server is not reachable at ${baseUrl}: start it (bun run dev) and check with bun run dev:ready`
		);
	}
	await probe.body?.cancel();
	const browser = findBrowser();
	const port = await freePort();
	const profile = join(tmpdir(), `ww3-layout-${process.pid}-${Date.now()}`);
	const child = spawn(
		browser,
		[
			'--headless=new',
			'--disable-gpu',
			'--hide-scrollbars',
			'--mute-audio',
			'--no-sandbox',
			`--remote-debugging-port=${port}`,
			`--user-data-dir=${profile}`,
			'about:blank'
		],
		{ stdio: 'ignore', detached: process.platform !== 'win32' }
	);

	let socket: WebSocket | undefined;
	try {
		let pageSocketUrl: string | undefined;
		for (let attempt = 0; attempt < 60 && !pageSocketUrl; attempt++) {
			try {
				const targets = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as {
					type: string;
					webSocketDebuggerUrl: string;
				}[];
				pageSocketUrl = targets.find((target) => target.type === 'page')?.webSocketDebuggerUrl;
			} catch {
				// Browser is still starting
			}
			if (!pageSocketUrl) await sleep(200);
		}
		if (!pageSocketUrl) throw new Error('Browser did not open its debugging port');
		socket = new WebSocket(pageSocketUrl);
		await new Promise<void>((done, reject) => {
			socket!.addEventListener('open', () => done(), { once: true });
			socket!.addEventListener('error', () => reject(new Error('CDP socket error')), {
				once: true
			});
		});
		let nextId = 0;
		const pending = new Map<
			number,
			{
				resolve: (value: Record<string, unknown>) => void;
				reject: (error: Error) => void;
				timer: NodeJS.Timeout;
			}
		>();
		let exceptions: string[] = [];
		socket.addEventListener('close', () => {
			for (const [id, waiter] of pending) {
				clearTimeout(waiter.timer);
				waiter.reject(new Error('CDP socket closed'));
				pending.delete(id);
			}
		});
		socket.addEventListener('message', (event) => {
			const message = JSON.parse(String(event.data)) as {
				id?: number;
				method?: string;
				params?: Record<string, unknown>;
				result?: Record<string, unknown>;
				error?: { message?: string };
			};
			if (message.id !== undefined) {
				const waiter = pending.get(message.id);
				if (!waiter) return;
				pending.delete(message.id);
				clearTimeout(waiter.timer);
				if (message.error) waiter.reject(new Error(message.error.message ?? 'CDP error'));
				else waiter.resolve(message.result ?? {});
			} else if (message.method === 'Runtime.exceptionThrown') {
				const details = message.params?.exceptionDetails as
					{ text?: string; exception?: { description?: string } } | undefined;
				const text = details?.exception?.description ?? details?.text ?? 'uncaught exception';
				exceptions.push(text.split('\n')[0]!.slice(0, 240));
			}
		});
		const send = (method: string, params: Record<string, unknown> = {}) =>
			new Promise<Record<string, unknown>>((resolveCall, rejectCall) => {
				const id = ++nextId;
				const timer = setTimeout(() => {
					pending.delete(id);
					rejectCall(new Error(`CDP ${method} timed out after 20s`));
				}, 20_000);
				pending.set(id, { resolve: resolveCall, reject: rejectCall, timer });
				socket!.send(JSON.stringify({ id, method, params }));
			});
		const evaluate = async (expression: string): Promise<unknown> => {
			const response = await send('Runtime.evaluate', {
				expression,
				returnByValue: true,
				awaitPromise: true
			});
			const details = response.exceptionDetails as
				{ text?: string; exception?: { description?: string } } | undefined;
			if (details) {
				throw new Error(
					details.exception?.description?.split('\n')[0] ?? details.text ?? 'evaluate failed'
				);
			}
			const result = response.result as { value?: unknown } | undefined;
			return result?.value;
		};
		const setViewport = (width: number, height: number) =>
			send('Emulation.setDeviceMetricsOverride', {
				width,
				height,
				deviceScaleFactor: 1,
				mobile: Math.min(width, height) < 600,
				screenWidth: width,
				screenHeight: height
			});
		const loadRoute = async (route: string) => {
			exceptions = [];
			const navigation = await send('Page.navigate', { url: `${baseUrl}${route}` });
			if (typeof navigation.errorText === 'string' && navigation.errorText) {
				return { ok: false, reason: `navigation failed: ${navigation.errorText}` };
			}
			const started = Date.now();
			let last: Record<string, unknown> | null = null;
			while (Date.now() - started < waitMs) {
				await sleep(250);
				const state = (await evaluate(
					`(() => {
						const ready = document.readyState === 'complete' && !document.querySelector('vite-error-overlay') && (!!document.querySelector('main') || (document.body ? document.body.innerText.trim().length > 0 : false));
						return { ready, title: document.title, text: document.body ? document.body.innerText.trim().length : 0 };
					})()`
				)) as { ready?: boolean; title?: string; text?: number } | undefined;
				last = state ?? null;
				if (state?.ready && (state.text ?? 0) > 0) {
					// Let finite entrance animations (banner-in scales the header for 380 ms) settle so
					// measurements reflect the stable layout instead of a transient animation frame.
					await sleep(500);
					return { ok: true, reason: '' };
				}
				if (state?.title && /^Error \d{3}/u.test(state.title)) {
					return { ok: false, reason: `error page: ${state.title}` };
				}
				if (exceptions.length > 0 && Date.now() - started > 1000) {
					return { ok: false, reason: exceptions[0]! };
				}
			}
			return {
				ok: false,
				reason: `not ready after ${waitMs / 1000}s (title="${String(last?.title ?? '')}", text=${Number(last?.text ?? 0)})`
			};
		};

		await send('Page.enable');
		await send('Runtime.enable');
		await setViewport(1280, 800);
		// Mark every tutorial as seen and optionally seed the locale before any route script reads it
		await send('Page.addScriptToEvaluateOnNewDocument', {
			source: [
				...available.map(
					(id) => `try { localStorage.setItem('ww3:tutorial:${id}', 'true'); } catch {}`
				),
				...(locale
					? [`try { localStorage.setItem('PARAGLIDE_LOCALE', '${locale}'); } catch {}`]
					: [])
			].join('\n')
		});

		const results: CheckResult[] = [];
		for (const route of routes) {
			for (const viewport of viewports) {
				const viewportLabel = `${viewport.width}x${viewport.height}`;
				await setViewport(viewport.width, viewport.height);
				let loaded = await loadRoute(route);
				// A dev server reloading after an optimize/recompile can fail one navigation; retry once.
				if (!loaded.ok) {
					await sleep(500);
					loaded = await loadRoute(route);
				}
				const failures: string[] = [];
				const warnings: string[] = [];
				let audit: AuditValue | null = null;
				if (!loaded.ok) {
					failures.push(loaded.reason + (exceptions.length ? ` (${exceptions[0]})` : ''));
				} else {
					audit = (await evaluate(AUDIT_EXPRESSION)) as AuditValue;
					if (audit.overlay) failures.push('Vite error overlay is showing');
					if (audit.overflowX > 1) failures.push(`horizontal overflow by ${audit.overflowX}px`);
					if (!audit.hasMain) failures.push('no <main> element');
					if (audit.smallCount > 0) {
						warnings.push(
							`${audit.smallCount} tap target(s) under 32px: ${audit.small
								.map((entry) => `${entry.el} ${entry.w}x${entry.h}`)
								.join(', ')}`
						);
					}
					if (audit.offscreenCount > 0) {
						warnings.push(
							`${audit.offscreenCount} control(s) horizontally off-screen: ${audit.offscreen
								.map((entry) => `${entry.el}@${entry.x}`)
								.join(', ')}`
						);
					}
				}
				if (exceptions.length > 0)
					warnings.push(`${exceptions.length} runtime exception(s): ${exceptions[0]}`);
				const strictFailures = strict ? [...warnings] : [];
				const allFailures = [...failures, ...strictFailures];
				const ok = allFailures.length === 0;
				const result: CheckResult = {
					route,
					viewport: viewportLabel,
					ok,
					warnings,
					failures: allFailures,
					exceptions: [...exceptions],
					audit
				};
				results.push(result);
				const status = ok ? (warnings.length ? 'warn' : 'ok  ') : 'FAIL';
				const details =
					allFailures.length > 0
						? ` ${allFailures.join('; ')}`
						: warnings.length
							? ` ${warnings.join('; ')}`
							: '';
				console.log(`${status} ${route} @ ${viewportLabel}${details}`);
			}
		}
		if (jsonPath) writeFileSync(jsonPath, JSON.stringify(results, null, 2));
		const failed = results.filter((result) => !result.ok);
		const warned = results.filter((result) => result.warnings.length > 0);
		console.log(
			`\n${results.length} checks, ${failed.length} failed, ${warned.length} with warnings` +
				(strict ? '' : ' (warnings are not failures; pass --strict to enforce)')
		);
		await send('Browser.close');
		socket.close();
		return failed.length ? 1 : 0;
	} finally {
		if (socket && socket.readyState === WebSocket.OPEN) socket.close();
		try {
			if (child.pid) {
				if (process.platform === 'win32') child.kill();
				else process.kill(-child.pid, 'SIGKILL');
			}
		} catch {
			// Browser already exited
		}
		try {
			const { rmSync } = await import('node:fs');
			rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
		} catch {
			// Browser helper processes can hold the profile briefly
		}
	}
}

if (import.meta.main) {
	try {
		process.exitCode = await main();
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		process.exitCode = 1;
	}
}
