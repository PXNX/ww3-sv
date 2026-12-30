/*
 * Deploy smoke check: verifies a deployed site answers the key routes and sends the security
 * headers declared in vercel.json. Pass the deployment URL explicitly; no URL is baked in.
 *
 *   bun scripts/check-deploy.ts --url=https://example.com [--paths=/,/play/steelarena] [--json]
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const HELP =
	'Usage: bun scripts/check-deploy.ts --url=<https://host> [--paths=/,/play/steelarena] [--json]\n' +
	'Checks route status/content-type and the security headers declared in vercel.json.';

async function main(args: string[]): Promise<number> {
	if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
		console.log(HELP);
		return args.length === 0 ? 1 : 0;
	}
	const option = (name: string, fallback: string) => {
		const prefix = `--${name}=`;
		return args.find((arg) => arg.startsWith(prefix))?.slice(prefix.length) ?? fallback;
	};
	const unknown = args.find(
		(arg) => !arg.startsWith('--url=') && !arg.startsWith('--paths=') && arg !== '--json'
	);
	if (unknown) {
		console.error(`Unknown argument: ${unknown}\n${HELP}`);
		return 1;
	}
	const rawUrl = option('url', '');
	if (!/^https?:\/\//u.test(rawUrl)) {
		console.error('--url must be an http(s) URL');
		return 1;
	}
	const base = rawUrl.replace(/\/$/u, '');
	const paths = option('paths', '/')
		.split(',')
		.map((path) => path.trim())
		.filter(Boolean)
		.map((path) => (path.startsWith('/') ? path : `/${path}`));
	if (paths.length === 0) {
		console.error('--paths needs at least one path');
		return 1;
	}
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
		const typeOk = type.includes('text/html');
		if (!statusOk) {
			failed++;
			failures.push(`${path}: HTTP ${response.status}`);
		}
		if (!typeOk) {
			failed++;
			failures.push(`${path}: unexpected content-type "${type}"`);
		}
		for (const [key, value] of required) {
			const actual = response.headers.get(key);
			if (!actual) {
				failed++;
				failures.push(`${path}: missing header ${key}`);
			} else if (key === 'Content-Security-Policy') {
				if (!actual.includes('frame-ancestors') || !actual.includes('web.telegram.org')) {
					failed++;
					failures.push(`${path}: CSP missing frame-ancestors/telegram: ${actual}`);
				}
			} else if (key === 'Permissions-Policy') {
				if (!actual.includes('camera=()') || !actual.includes('microphone=()')) {
					failed++;
					failures.push(
						`${path}: Permissions-Policy missing camera/microphone restrictions: ${actual}`
					);
				}
			} else if (actual.trim() !== value.trim()) {
				failed++;
				failures.push(`${path}: ${key} is "${actual}", expected "${value}"`);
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
	return failed > 0 ? 1 : 0;
}

if (import.meta.main) {
	try {
		process.exitCode = await main(process.argv.slice(2));
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		process.exitCode = 1;
	}
}
