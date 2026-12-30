/*
 * Runs the project's verification steps one after another under a single host-wide lock:
 * formatting, lint, type check, i18n/svelte-kit sync and the test suite. A step that exits 0
 * without its expected success summary (for example an empty svelte-check run) still fails.
 *
 *   bun scripts/verify.ts
 *   bun scripts/verify.ts --only=check,fmt     # selected steps plus their prerequisites
 *   bun scripts/verify.ts --list
 *   bun scripts/verify.ts --lock-wait=120      # seconds to wait for a running job
 *   bun scripts/verify.ts --no-lock            # skip the shared-host lock
 *   bun scripts/verify.ts --min-free-mb=2000   # override the memory guard for heavy steps
 *
 * Every step has a timeout, its full output goes to <tmp>/ww3-sv-verify/<step>.log, and a timeout
 * kills the whole process group so a hung type checker cannot keep running in the background.
 */
import { spawn } from 'node:child_process';
import { closeSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

type StepId = 'sync' | 'i18n' | 'fmt' | 'lint' | 'docs' | 'scripts' | 'check' | 'test';

interface Step {
	id: StepId;
	title: string;
	command: string[];
	timeoutMs: number;
	/** Minimum available memory in MiB before starting this step (Linux /proc/meminfo). */
	minFreeMb?: number;
	requires?: StepId[];
	/** Extra validation beyond a zero exit code; returns an error message or null. */
	validate?: (output: string, code: number | null) => string | null;
}

interface Result {
	id: StepId;
	title: string;
	ok: boolean;
	code: number | null;
	timedOut: boolean;
	durationMs: number;
	message: string;
	logPath: string;
}

interface StepRun {
	code: number | null;
	signal: NodeJS.Signals | null;
	spawnError: string | null;
	timedOut: boolean;
	output: string;
	durationMs: number;
}

const root = join(import.meta.dirname, '..');
const logDir = join(tmpdir(), 'ww3-sv-verify');
const lockPath = join(tmpdir(), 'ww3-sv-heavy.lock');
const lockToken = `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const USAGE = `Usage: bun scripts/verify.ts [--only=step,...] [--list] [--min-free-mb=N] [--lock-wait=S] [--no-lock]

Steps: sync, i18n, fmt, lint, docs, scripts, check, test (dependencies are added automatically).`;

const stripAnsi = (text: string) =>
	text.replaceAll(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'gu'), '');

function svelteCheckResult(output: string, code: number | null): string | null {
	if (code !== 0) return `exit code ${code}`;
	const match = output.match(/svelte-check found (\d+) errors? and (\d+) warnings?/u);
	if (!match) return 'svelte-check printed no readable result (treated as failure)';
	const errors = Number(match[1]);
	const warnings = Number(match[2]);
	if (errors > 0 || warnings > 0)
		return `svelte-check found ${errors} errors and ${warnings} warnings`;
	return null;
}

function lintResult(output: string, code: number | null): string | null {
	if (code !== 0) return `exit code ${code}`;
	const plain = stripAnsi(output);
	const warnings = (plain.match(/<warning\b/gu) ?? []).length;
	const errors = (plain.match(/<error\b/gu) ?? []).length;
	if (warnings > 0 || errors > 0) return `lint reported ${warnings} warnings and ${errors} errors`;
	return null;
}

function docsResult(output: string, code: number | null): string | null {
	if (code !== 0) return `exit code ${code}`;
	if (!/Docs consistency check passed/u.test(output)) return 'docs check printed no success line';
	return null;
}

function testResult(output: string, code: number | null): string | null {
	if (code !== 0) return `exit code ${code}`;
	const plain = stripAnsi(output);
	const summary = /^\s*Tests\s+(.+)$/mu.exec(plain)?.[1] ?? '';
	if (!/\b\d+ passed\b/u.test(summary))
		return 'vitest printed no passing test summary (no tests run?)';
	if (/\b\d+ failed\b/u.test(summary)) return 'vitest reported failures';
	return null;
}

const STEPS: readonly Step[] = [
	{
		id: 'sync',
		title: 'svelte-kit sync',
		command: ['bun', '--smol', 'x', 'svelte-kit', 'sync'],
		timeoutMs: 120_000
	},
	{
		id: 'i18n',
		title: 'compile messages',
		command: ['bun', '--smol', 'run', 'i18n:compile'],
		timeoutMs: 120_000
	},
	{
		id: 'fmt',
		title: 'format check',
		command: ['bun', 'fmt', '--check'],
		timeoutMs: 120_000
	},
	{
		id: 'lint',
		title: 'lint',
		command: ['bun', 'lint', '--no-script'],
		timeoutMs: 120_000,
		validate: lintResult
	},
	{
		id: 'docs',
		title: 'docs consistency',
		command: ['bun', '--smol', 'scripts/check-docs.ts'],
		timeoutMs: 30_000,
		validate: docsResult
	},
	{
		id: 'scripts',
		title: 'script type check',
		command: ['bun', '--smol', 'x', 'tsc', '--noEmit', '-p', 'tsconfig.scripts.json'],
		timeoutMs: 120_000,
		minFreeMb: 500
	},
	{
		id: 'check',
		title: 'svelte-check',
		command: [
			'bun',
			'--smol',
			'x',
			'svelte-check',
			'--incremental',
			'--tsconfig',
			'./tsconfig.json'
		],
		timeoutMs: 420_000,
		minFreeMb: 2000,
		requires: ['sync', 'i18n'],
		validate: svelteCheckResult
	},
	{
		id: 'test',
		title: 'vitest',
		command: ['bun', '--smol', 'x', 'vitest', 'run'],
		timeoutMs: 480_000,
		minFreeMb: 750,
		requires: ['i18n'],
		validate: testResult
	}
];

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

function parseArgs(argv: string[]) {
	let only: StepId[] | null = null;
	let lockWaitSec = 600;
	let useLock = true;
	let list = false;
	let help = false;
	let minFreeMb: number | null = null;
	for (const arg of argv) {
		if (arg === '--help' || arg === '-h') help = true;
		else if (arg === '--list') list = true;
		else if (arg === '--no-lock') useLock = false;
		else if (arg.startsWith('--lock-wait=')) lockWaitSec = Number(arg.slice('--lock-wait='.length));
		else if (arg.startsWith('--min-free-mb='))
			minFreeMb = Number(arg.slice('--min-free-mb='.length));
		else if (arg.startsWith('--only=')) {
			const ids = arg
				.slice('--only='.length)
				.split(',')
				.map((id) => id.trim())
				.filter(Boolean);
			if (ids.length === 0) throw new Error('--only requires at least one step id');
			const unknown = ids.filter((id) => !STEPS.some((step) => step.id === id));
			if (unknown.length) throw new Error(`Unknown step(s): ${unknown.join(', ')}`);
			only = ids as StepId[];
		} else if (arg.startsWith('-')) throw new Error(`Unknown option: ${arg}`);
		else throw new Error(`Unexpected argument: ${arg}`);
	}
	if (!Number.isFinite(lockWaitSec) || lockWaitSec < 0)
		throw new Error('--lock-wait must be a non-negative number of seconds');
	if (minFreeMb !== null && (!Number.isFinite(minFreeMb) || minFreeMb < 0))
		throw new Error('--min-free-mb must be a non-negative number');
	return { only, lockWaitSec, useLock, list, help, minFreeMb };
}

function availableMemoryMiB(): number | null {
	try {
		const match = /^MemAvailable:\s+(\d+)\s+kB$/mu.exec(readFileSync('/proc/meminfo', 'utf8'));
		return match ? Math.round(Number(match[1]) / 1024) : null;
	} catch {
		return null;
	}
}

/** Resolves the selected steps in canonical order, pulling in prerequisites. */
function selectSteps(only: StepId[] | null): Step[] {
	if (!only) return [...STEPS];
	const wanted = new Set<StepId>(only);
	for (const id of only) {
		const step = STEPS.find((entry) => entry.id === id)!;
		for (const need of step.requires ?? []) wanted.add(need);
	}
	return STEPS.filter((step) => wanted.has(step.id));
}

function lockOwner(): { pid: number; token: string; label: string; startedAt: number } | null {
	try {
		return JSON.parse(readFileSync(lockPath, 'utf8')) as {
			pid: number;
			token: string;
			label: string;
			startedAt: number;
		};
	} catch {
		return null;
	}
}

function pidAlive(pid: number): boolean {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
}

async function acquireLock(waitSec: number): Promise<() => void> {
	const deadline = Date.now() + waitSec * 1000;
	let announced = false;
	for (;;) {
		try {
			const fd = openSync(lockPath, 'wx');
			writeFileSync(
				fd,
				JSON.stringify({
					pid: process.pid,
					token: lockToken,
					label: 'bun run verify',
					startedAt: Date.now()
				})
			);
			closeSync(fd);
			return () => {
				if (lockOwner()?.token === lockToken) rmSync(lockPath, { force: true });
			};
		} catch (error) {
			const code = (error as NodeJS.ErrnoException).code;
			if (code !== 'EEXIST') throw error;
			const owner = lockOwner();
			const stale =
				!owner ||
				!Number.isFinite(owner.pid) ||
				!pidAlive(owner.pid) ||
				Date.now() - owner.startedAt > 6 * 60 * 60 * 1000;
			if (stale) {
				rmSync(lockPath, { force: true });
				continue;
			}
			if (Date.now() >= deadline)
				throw new Error(
					`Another heavy job holds the lock (pid ${owner.pid}, ${owner.label}); ` +
						'wait for it or pass --no-lock',
					{ cause: error }
				);
			if (!announced) {
				console.log(
					`Waiting for another heavy job to finish (pid ${owner.pid}, ${owner.label})...`
				);
				announced = true;
			}
			await sleep(2000);
		}
	}
}

function killTree(child: ReturnType<typeof spawn>, signal: NodeJS.Signals): void {
	if (!child.pid) return;
	try {
		if (process.platform === 'win32') child.kill(signal);
		else process.kill(-child.pid, signal);
	} catch {
		// The process already exited
	}
}

interface StepRun {
	code: number | null;
	signal: NodeJS.Signals | null;
	timedOut: boolean;
	output: string;
	durationMs: number;
}

function runStep(step: Step): Promise<StepRun> {
	const started = Date.now();
	const chunks: Buffer[] = [];
	return new Promise((done) => {
		const child = spawn(step.command[0]!, step.command.slice(1), {
			cwd: root,
			detached: process.platform !== 'win32',
			stdio: ['ignore', 'pipe', 'pipe']
		});
		let timedOut = false;
		let settled = false;
		let spawnError: string | null = null;
		let killTimer: NodeJS.Timeout | undefined;
		const timer = setTimeout(() => {
			timedOut = true;
			killTree(child, 'SIGTERM');
			killTimer = setTimeout(() => killTree(child, 'SIGKILL'), 3000);
		}, step.timeoutMs);
		const cleanup = () => {
			clearTimeout(timer);
			if (killTimer) clearTimeout(killTimer);
		};
		const collect = (part: Buffer) => chunks.push(part);
		child.stdout?.on('data', collect);
		child.stderr?.on('data', collect);
		child.on('error', (error) => {
			if (settled) return;
			settled = true;
			spawnError = error.message;
			cleanup();
			collect(Buffer.from(`${error.message}\n`));
			done({
				code: null,
				signal: null,
				spawnError,
				timedOut,
				output: Buffer.concat(chunks).toString('utf8'),
				durationMs: Date.now() - started
			});
		});
		child.on('close', (code, signal) => {
			if (settled) return;
			settled = true;
			cleanup();
			done({
				code,
				signal,
				spawnError,
				timedOut,
				output: Buffer.concat(chunks).toString('utf8'),
				durationMs: Date.now() - started
			});
		});
	});
}

async function main(): Promise<number> {
	const args = parseArgs(process.argv.slice(2));
	const steps = selectSteps(args.only);
	if (args.help) {
		console.log(USAGE);
		return 0;
	}
	if (args.list) {
		for (const step of steps) {
			const minFree = step.minFreeMb ? `, needs ${step.minFreeMb} MiB free` : '';
			console.log(`${step.id.padEnd(6)} ${step.title} (${step.timeoutMs / 1000}s${minFree})`);
		}
		return 0;
	}
	mkdirSync(logDir, { recursive: true });
	let release = () => {};
	if (args.useLock) release = await acquireLock(args.lockWaitSec);
	else console.log('Lock disabled (--no-lock).');
	const results: Result[] = [];
	try {
		for (const step of steps) {
			const logPath = join(logDir, `${step.id}.log`);
			const minFreeMb = step.minFreeMb === undefined ? 0 : (args.minFreeMb ?? step.minFreeMb);
			const freeMb = availableMemoryMiB();
			if (freeMb !== null && minFreeMb > 0 && freeMb < minFreeMb) {
				const message = `only ${freeMb} MiB available (needs ${minFreeMb} MiB); free memory or pass --min-free-mb=0`;
				writeFileSync(logPath, `${message}\n`);
				results.push({
					id: step.id,
					title: step.title,
					ok: false,
					code: null,
					timedOut: false,
					durationMs: 0,
					message,
					logPath
				});
				console.log(`-> ${step.title}...`);
				console.log(`   FAILED: ${message} (0.0s)`);
				break;
			}
			console.log(`-> ${step.title}...${freeMb === null ? '' : ` (${freeMb} MiB available)`}`);
			const { code, signal, spawnError, timedOut, output, durationMs } = await runStep(step);
			writeFileSync(logPath, output);
			let error: string | null = timedOut
				? `timed out after ${step.timeoutMs / 1000}s (process group killed)`
				: spawnError
					? `could not start: ${spawnError}`
					: code === 0
						? null
						: signal
							? `killed by ${signal} (often out of memory or an external kill)`
							: `exit code ${code}`;
			if (!error && step.validate) error = step.validate(output, code);
			const ok = error === null;
			results.push({
				id: step.id,
				title: step.title,
				ok,
				code,
				timedOut,
				durationMs,
				message: ok ? 'ok' : error!,
				logPath
			});
			console.log(`   ${ok ? 'ok' : `FAILED: ${error}`} (${(durationMs / 1000).toFixed(1)}s)`);
			if (!ok) {
				const lines = output.trimEnd().split('\n');
				console.log(`   log: ${logPath}`);
				console.log(
					lines
						.slice(-30)
						.map((line) => `   | ${line}`)
						.join('\n')
				);
				break;
			}
		}
	} finally {
		release();
	}
	const failed = results.find((result) => !result.ok);
	console.log('\nSummary:');
	for (const result of results) {
		console.log(
			`  ${result.ok ? 'PASS' : 'FAIL'}  ${result.id.padEnd(6)} ${(result.durationMs / 1000).toFixed(1)}s  ${result.ok ? '' : result.message}`.trimEnd()
		);
	}
	if (failed) return 1;
	const remaining = STEPS.filter((step) => !results.some((result) => result.id === step.id));
	if (remaining.length) console.log(`  Skipped: ${remaining.map((step) => step.id).join(', ')}`);
	return 0;
}

if (import.meta.main) {
	try {
		process.exitCode = await main();
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		process.exitCode = 1;
	}
}

export { selectSteps, svelteCheckResult, lintResult, testResult, STEPS };
