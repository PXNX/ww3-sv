/*
 * Deploy smoke check: verifies a deployed site answers the key routes and sends the security
 * headers declared in vercel.json. Pass the deployment URL explicitly; no URL is baked in.
 *
 *   bun scripts/check-deploy.ts --url=https://example.com [--paths=/,/play/steelarena] [--json]
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
	console.log(
		'Usage: bun scripts/check-deploy.ts --url=<https://host> [--paths=/,/play/steelarena] [--json]\n' +
			'Checks route status/content-type and the security headers declared in vercel.json.'
	);
	process.exitCode = args.length === 0 ? 1 : 0;
} else {
	const option = (name: string, fallback: string) => {
		const prefix = `--${name}=`;
		return args.find((arg) => arg.startsWith(prefix))?.slice(prefix.length) ?? fallback;
	};
	const rawUrl = option('url', '');
	if (!/^https?:\/\//u.test(rawUrl)) {
		console.error('--url must be an http(s) URL');
		process.exitCode = 1;
	} else {
		const base = rawUrl.replace(/\/$/u, '');
		const paths = option('paths', '/')
			.split(',')
			.map((path) => path.trim())
			.filter(Boolean)
			.map((path) => (path.startsWith('/') ? path : `/${path}`));
		const json = args.includes('--json');

		const config = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8')) as {
			headers?: { headers?: { key: string; value: string }[] }[];
		};
		const required = new Map<string, string>();
		for (const group of config.headers ?? []) {
			for (const header of group.headers ?? []) {
				if (!required.has(header.key)) required.set(header.key, header.value);
			}
		}

		let failed = 0;
		const failures: string[] = [];
		const fetchWithTimeout = async (url: string, init: RequestInit = {}) => {
			const controller = new AbortController();
			const timer = setTimeout(() => controller.abort(), 10_000);
			try {
				return await fetch(url, { ...init, signal: controller.signal, redirect: 'follow' });
			} finally {
				clearTimeout(timer);
			}
		};

		const run = async () => {
			for (const path of paths) {
				const url = `${base}${path}`;
				let response: Response;
				try {
					response = await fetchWithTimeout(url, { headers: { accept: 'text/html' } });
				} catch (error) {
					failed++;
					failures.push(`${path}: request failed (${(error as Error).message})`);
					continue;
				}
				const type = response.headers.get('content-type') ?? '';
				const statusOk = response.status >= 200 && response.status < 400;
				const typeOk = path === '/' ? type.includes('text/html') : true;
				if (!statusOk) {
					failed++;
					failures.push(`${path}: HTTP ${response.status}`);
				}
				if (!typeOk) {
					failed++;
					failures.push(`${path}: unexpected content-type "${type}"`);
				}
				if (path === '/') {
					for (const [key, value] of required) {
						const actual = response.headers.get(key);
						if (!actual) {
							failed++;
							failures.push(`missing header ${key}`);
						} else if (key === 'Content-Security-Policy') {
							if (!actual.includes('frame-ancestors') || !actual.includes('web.telegram.org')) {
								failed++;
								failures.push(`CSP missing frame-ancestors/telegram: ${actual}`);
							}
						} else if (key === 'Permissions-Policy') {
							if (!actual.includes('camera=()') || !actual.includes('microphone=()')) {
								failed++;
								failures.push(
									`Permissions-Policy missing camera/microphone restrictions: ${actual}`
								);
							}
						} else if (actual.trim() !== value.trim()) {
							failed++;
							failures.push(`${key} is "${actual}", expected "${value}"`);
						}
					}
				}
				if (!json) {
					const tag = statusOk && typeOk ? 'ok  ' : 'FAIL';
					console.log(`${tag} ${path} -> ${response.status} ${type || '(no content-type)'}`);
				}
			}
			if (json) console.log(JSON.stringify({ url: base, paths, failed, failures }, null, 2));
			else if (failed > 0) console.log(`\n${failed} failure(s):\n- ${failures.join('\n- ')}`);
			else console.log('\nAll deploy checks passed.');
			process.exitCode = failed > 0 ? 1 : 0;
		};
		void run();
	}
}
