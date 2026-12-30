/*
 * Compiles Paraglide messages only when the inputs changed. The compile rewrites ~11,700
 * generated files in src/lib/paraglide; on a shared dev host that can reload the running page
 * and race with the Vite plugin, so checks and tests reuse the existing output when the message
 * files, project settings and Paraglide version are identical to the last successful compile.
 *
 *   bun scripts/i18n-compile.ts [--force]
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const outDir = join(root, 'src/lib/paraglide');
const messagesDir = join(root, 'messages');
const settingsPath = join(root, 'project.inlang/settings.json');
const stampPath = join(root, 'node_modules/.cache/ww3-i18n-stamp.json');
const force = process.argv.includes('--force');

function inputHash(): string {
	const hash = createHash('sha256');
	hash.update(
		`paraglide:${readFileSync(join(root, 'package.json'), 'utf8').match(/"@inlang\/paraglide-js":\s*"([^"]+)"/u)?.[1] ?? 'unknown'}\n`
	);
	hash.update('settings:\n');
	hash.update(readFileSync(settingsPath));
	hash.update('\nmessages:\n');
	for (const file of readdirSync(messagesDir)
		.filter((name) => name.endsWith('.json'))
		.sort()) {
		hash.update(file);
		hash.update('\0');
		hash.update(readFileSync(join(messagesDir, file)));
		hash.update('\0');
	}
	return hash.digest('hex');
}

const hash = inputHash();
const freshOutput =
	existsSync(join(outDir, 'messages/_index.js')) && existsSync(join(outDir, 'runtime.js'));
let upToDate = false;
if (!force && freshOutput) {
	try {
		const stamp = JSON.parse(readFileSync(stampPath, 'utf8')) as { hash?: string };
		upToDate = stamp.hash === hash;
	} catch {
		// No stamp yet: compile below
	}
}

if (upToDate) {
	console.log('i18n messages up to date (unchanged inputs)');
} else {
	const binary = existsSync(join(root, 'node_modules/.bin/paraglide-js'))
		? join(root, 'node_modules/.bin/paraglide-js')
		: 'paraglide-js';
	execFileSync(
		binary,
		['compile', '--project', './project.inlang', '--outdir', './src/lib/paraglide'],
		{ cwd: root, stdio: 'inherit' }
	);
	if (!existsSync(join(outDir, 'messages/_index.js'))) {
		throw new Error('paraglide-js finished but src/lib/paraglide/messages/_index.js is missing');
	}
	mkdirSync(join(root, 'node_modules/.cache'), { recursive: true });
	writeFileSync(stampPath, JSON.stringify({ hash }));
	console.log('i18n messages compiled');
}
