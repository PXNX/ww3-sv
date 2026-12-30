/*
 * Runs the Rust bot tests against a throwaway Postgres container so DB-backed tests are not
 * skipped. Uses podman or docker (whichever is available) and cleans the container up afterwards.
 *
 *   bun scripts/test-bot-db.ts [--image=postgres:17-alpine] [-- <extra cargo test args>]
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const option = (name: string, fallback: string) => {
	const prefix = `--${name}=`;
	return args.find((arg) => arg.startsWith(prefix))?.slice(prefix.length) ?? fallback;
};
const image = option('image', 'postgres:17-alpine');
const separator = args.indexOf('--');
const cargoArgs = separator === -1 ? [] : args.slice(separator + 1);

function findRuntime(): string | null {
	for (const candidate of [process.env.CONTAINER_RUNTIME, 'podman', 'docker']) {
		if (!candidate) continue;
		const check = spawnSync(candidate, ['--version'], { stdio: 'ignore' });
		if (check.status === 0) return candidate;
	}
	return null;
}

function freePort(): Promise<number> {
	return new Promise((done, reject) => {
		const server = createServer();
		server.once('error', reject);
		server.listen(0, '127.0.0.1', () => {
			const address = server.address();
			const port = typeof address === 'object' && address ? address.port : 0;
			server.close(() => done(port));
		});
	});
}

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

async function main(): Promise<number> {
	if (args.includes('--help') || args.includes('-h')) {
		console.log(
			'Usage: bun scripts/test-bot-db.ts [--image=postgres:17-alpine] [-- cargo-args...]'
		);
		return 0;
	}
	const runtime = findRuntime();
	if (!runtime) {
		console.error('No podman or docker found; cannot start a throwaway Postgres for bot tests.');
		return 1;
	}
	const port = await freePort();
	const name = `ww3-bot-test-${process.pid}-${Date.now()}`;
	const run = spawnSync(
		runtime,
		[
			'run',
			'--rm',
			'-d',
			'--name',
			name,
			'-e',
			'POSTGRES_PASSWORD=postgres',
			'-e',
			'POSTGRES_DB=ww3_test',
			'-p',
			`127.0.0.1:${port}:5432`,
			image
		],
		{ encoding: 'utf8' }
	);
	if (run.status !== 0) {
		console.error(`Could not start ${image}: ${run.stderr || run.stdout}`);
		return 1;
	}
	try {
		let ready = false;
		for (let attempt = 0; attempt < 30; attempt++) {
			const probe = spawnSync(
				runtime,
				['exec', name, 'pg_isready', '-U', 'postgres', '-d', 'ww3_test'],
				{
					stdio: 'ignore'
				}
			);
			if (probe.status === 0) {
				ready = true;
				break;
			}
			await sleep(1000);
		}
		if (!ready) {
			console.error('Postgres container did not become ready in 30s');
			return 1;
		}
		const botDir = join(root, 'bot');
		if (!existsSync(join(botDir, 'Cargo.toml'))) {
			console.error(`bot directory not found at ${botDir}`);
			return 1;
		}
		const test = spawnSync('cargo', ['test', '--locked', ...cargoArgs], {
			cwd: botDir,
			stdio: 'inherit',
			env: {
				...process.env,
				TEST_DATABASE_URL: `postgres://postgres:postgres@127.0.0.1:${port}/ww3_test`
			},
			timeout: 300_000
		});
		return test.status ?? 1;
	} finally {
		spawnSync(runtime, ['rm', '-f', name], { stdio: 'ignore' });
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
