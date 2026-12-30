/*
 * Dev-server doctor: confirms the dev server answers pages and serves the generated Paraglide
 * modules without the stale-plugin/ENOENT error that breaks browser checks after dependency or
 * message changes.
 *
 *   bun scripts/dev-doctor.ts [--base=http://localhost:3021] [--json]
 */
const HELP = 'Usage: bun scripts/dev-doctor.ts [--base=http://localhost:3021] [--json]';
const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
	console.log(HELP);
	process.exitCode = 0;
} else {
	const option = (name: string, fallback: string) => {
		const prefix = `--${name}=`;
		return args.find((arg) => arg.startsWith(prefix))?.slice(prefix.length) ?? fallback;
	};
	const unknown = args.find((arg) => !arg.startsWith('--base=') && arg !== '--json');
	if (unknown) {
		console.error(`Unknown argument: ${unknown}\n${HELP}`);
		process.exitCode = 1;
	} else {
		const rawBase = option('base', 'http://localhost:3021').replace(/\/$/u, '');
		let base: string | null = null;
		try {
			const parsed = new URL(rawBase);
			if (parsed.protocol === 'http:' || parsed.protocol === 'https:') base = rawBase;
		} catch {
			// invalid URL below
		}
		if (!base) {
			console.error(`--base must be an http(s) URL, got "${rawBase}"`);
			process.exitCode = 1;
		} else {
			void run(base, args.includes('--json'));
		}
	}
}

const ERROR_MARKERS = [
	'Internal server error',
	'Failed to resolve import',
	'ENOENT',
	'track-message-call',
	'vite-error-overlay'
];

async function run(base: string, json: boolean): Promise<void> {
	const checks: { url: string; ok: boolean; status?: number; detail?: string }[] = [];
	const fetchWithTimeout = async (url: string) => {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), 10_000);
		try {
			return await fetch(url, { signal: controller.signal, headers: { accept: '*/*' } });
		} finally {
			clearTimeout(timer);
		}
	};
	const check = async (url: string, expect: 'html' | 'js') => {
		try {
			const response = await fetchWithTimeout(url);
			const type = response.headers.get('content-type') ?? '';
			const body = await response.text();
			const okStatus = response.status === 200;
			const okType =
				expect === 'html' ? type.includes('text/html') : /javascript|ecmascript/u.test(type);
			const marker = ERROR_MARKERS.find((marker) => body.includes(marker));
			const blankHtml = expect === 'html' && body.trim().length < 200;
			const ok = okStatus && okType && !marker && !blankHtml;
			checks.push({
				url,
				ok,
				status: response.status,
				detail: ok
					? undefined
					: marker
						? `error text "${marker}"`
						: !okStatus
							? `HTTP ${response.status}`
							: !okType
								? `unexpected content-type "${type}"`
								: 'blank response'
			});
		} catch (error) {
			checks.push({ url, ok: false, detail: (error as Error).message });
		}
	};

	await check(`${base}/`, 'html');
	await check(`${base}/src/lib/paraglide/messages.js`, 'js');
	await check(`${base}/src/lib/paraglide/runtime.js`, 'js');
	await check(`${base}/play/steelarena`, 'html');

	const failed = checks.filter((entry) => !entry.ok);
	if (json) {
		console.log(JSON.stringify({ base, ok: failed.length === 0, checks }, null, 2));
	} else {
		for (const entry of checks) {
			console.log(
				`${entry.ok ? 'ok  ' : 'FAIL'} ${entry.url}${entry.detail ? ` — ${entry.detail}` : ''}`
			);
		}
		if (failed.length > 0) {
			console.log(
				'\nDev server is unhealthy; restart it with `bun run dev` (stale Paraglide plugin after dependency/message changes needs a restart).'
			);
		} else {
			console.log('\nDev server looks healthy.');
		}
	}
	process.exitCode = failed.length > 0 ? 1 : 0;
}
