/*
 * Waits until the Vite dev server answers with a real HTML page instead of a refused connection
 * or a slow cold compile. Useful before browser checks when several sessions share port 3021.
 *
 *   bun scripts/dev-ready.ts [--base=http://localhost:3021] [--path=/] [--wait=30]
 *
 * --wait is the total number of seconds to poll; exits 1 with the last failure when time runs out.
 */
const args = process.argv.slice(2);
function option(name: string, fallback: string): string {
	const prefix = `--${name}=`;
	const value = args.find((arg) => arg.startsWith(prefix));
	return value ? value.slice(prefix.length) : fallback;
}

const base = option('base', 'http://localhost:3021').replace(/\/$/u, '');
const path = option('path', '/');
const waitSec = Number(option('wait', '30'));
if (!Number.isFinite(waitSec) || waitSec < 0) {
	console.error('--wait must be a non-negative number of seconds');
	process.exit(1);
}

const url = `${base}${path.startsWith('/') ? path : `/${path}`}`;
const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const started = Date.now();
let lastError = 'no attempt made';

for (;;) {
	try {
		const response = await fetch(url, {
			signal: AbortSignal.timeout(5000),
			headers: { accept: 'text/html' }
		});
		const type = response.headers.get('content-type') ?? '';
		const body = await response.text();
		if (response.status !== 200) {
			lastError = `HTTP ${response.status}`;
		} else if (!type.includes('text/html')) {
			lastError = `unexpected content-type "${type}"`;
		} else if (body.length < 500 || !/<html|<!doctype html/iu.test(body)) {
			lastError = `HTML response looks blank (${body.length} bytes)`;
		} else if (/vite-error-overlay|Failed to resolve import|Internal server error/iu.test(body)) {
			lastError = 'response contains a Vite error';
		} else {
			console.log(`Dev server ready at ${url} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
			process.exit(0);
		}
	} catch (error) {
		const cause = (error as { cause?: { code?: string }; message?: string }).cause?.code;
		lastError = cause === 'ECONNREFUSED' ? 'connection refused' : (error as Error).message;
	}
	if (Date.now() - started >= waitSec * 1000) {
		console.error(`Dev server not ready at ${url} after ${waitSec}s: ${lastError}`);
		process.exit(1);
	}
	await sleep(500);
}
