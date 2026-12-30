import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '../../..');
const playDir = join(root, 'src/routes/play');

function importsOf(file: string): string[] {
	const text = readFileSync(file, 'utf8');
	const files: string[] = [];
	for (const match of text.matchAll(/from\s+['"]((?:#lib\/|\.{1,2}\/)[^'"]+\.svelte)['"]/gu)) {
		const spec = match[1]!;
		let path: string;
		if (spec.startsWith('#lib/')) path = join(root, 'src/lib', spec.slice(5));
		else path = resolve(file, '..', spec);
		if (existsSync(path) && statSync(path).isFile()) files.push(path);
	}
	return files;
}

function hasPlayfield(file: string, seen = new Set<string>()): boolean {
	if (seen.has(file)) return false;
	seen.add(file);
	const text = readFileSync(file, 'utf8');
	if (/\bdata-playfield\b/u.test(text)) return true;
	return importsOf(file).some((child) => hasPlayfield(child, seen));
}

describe('play fields', () => {
	it('every play route marks its game board with data-playfield', () => {
		const routes = readdirSync(playDir, { withFileTypes: true })
			.filter((entry) => entry.isDirectory())
			.map((entry) => entry.name)
			.sort();
		const missing = routes.filter((id) => !hasPlayfield(join(playDir, id, '+page.svelte')));
		expect(missing).toEqual([]);
	});
});
