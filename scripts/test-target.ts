/*
 * Runs specific Vitest test files/directories and fails loudly if an argument matches no test
 * file. This closes the "wrong path matched nothing" gap of raw `vitest run <path>` commands.
 *
 *   bun scripts/test-target.ts <file-or-directory> [...]
 *   bun scripts/test-target.ts src/lib/game/grove src/lib/changelog.test.ts
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

function main(args: string[]): number {
	if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
		console.log(
			'Usage: bun scripts/test-target.ts <file-or-directory> [...]\n' +
				'Runs matching *.test.ts files and exits 1 when an argument matches no tests.'
		);
		return args.length === 0 ? 1 : 0;
	}
	const ignores = new Set(['node_modules', '.svelte-kit', 'build', '.vercel', 'dist']);
	const findTests = (dir: string): string[] => {
		const out: string[] = [];
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			if (ignores.has(entry.name)) continue;
			const path = join(dir, entry.name);
			if (entry.isDirectory()) out.push(...findTests(path));
			else if (entry.isFile() && entry.name.endsWith('.test.ts')) out.push(path);
		}
		return out;
	};
	const matched = new Set<string>();
	const missing: string[] = [];
	const outside: string[] = [];
	for (const arg of args) {
		if (arg.startsWith('-')) throw new Error(`Unknown option: ${arg}`);
		const target = resolve(root, arg);
		const inside = relative(root, target);
		if (!inside || inside.startsWith('..') || isAbsolute(inside)) {
			outside.push(arg);
			continue;
		}
		if (!existsSync(target)) {
			missing.push(arg);
			continue;
		}
		const found = statSync(target).isDirectory() ? findTests(target) : [target];
		const tests = found.filter((file) => file.endsWith('.test.ts'));
		if (tests.length === 0) missing.push(arg);
		else for (const file of tests) matched.add(file);
	}
	if (outside.length > 0) {
		console.error(`Path(s) outside the repository are not allowed: ${outside.join(', ')}`);
		return 1;
	}
	if (missing.length > 0) {
		console.error(`No matching *.test.ts files for: ${missing.join(', ')}`);
		return 1;
	}
	const files = [...matched].map((file) => relative(root, file)).sort();
	console.log(`Running ${files.length} test file(s): ${files.join(', ')}`);
	execFileSync('bun', ['--smol', 'run', 'i18n:compile'], { cwd: root, stdio: 'inherit' });
	execFileSync('bun', ['--smol', 'x', 'vitest', 'run', ...files], {
		cwd: root,
		stdio: 'inherit'
	});
	return 0;
}

if (import.meta.main) {
	try {
		process.exitCode = main(process.argv.slice(2));
	} catch (error) {
		const status = (error as { status?: unknown }).status;
		process.exitCode = typeof status === 'number' && status > 0 ? status : 1;
		if (typeof status !== 'number') {
			console.error(error instanceof Error ? error.message : String(error));
		}
	}
}
