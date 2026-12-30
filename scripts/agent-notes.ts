/*
 * Durable per-project notes for agents, stored under the user's state directory instead of /tmp
 * so a restart or temporary-directory cleanup cannot lose investigation notes.
 *
 *   bun scripts/agent-notes.ts path
 *   bun scripts/agent-notes.ts list
 *   echo "text" | bun scripts/agent-notes.ts write session-notes
 *   echo "more" | bun scripts/agent-notes.ts append session-notes
 *   bun scripts/agent-notes.ts read session-notes
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const HELP = `Usage: bun scripts/agent-notes.ts <path|list|read|write|append> [slug]

  path                 Print the persistent notes directory
  list                 List saved notes with byte sizes
  read <slug>          Print a saved note
  write <slug>         Replace a note with stdin
  append <slug>        Append stdin to a note`;

const stateRoot = process.env.XDG_STATE_HOME?.trim() || join(homedir(), '.local', 'state');
const notesDir = join(stateRoot, 'ww3-sv', 'agent-notes');
const slugPattern = /^[a-z0-9][a-z0-9._-]*$/iu;

function notePath(slug: string): string {
	if (!slugPattern.test(slug))
		throw new Error('Slug must be letters, digits, dot, dash or underscore');
	return join(notesDir, `${slug}.md`);
}

function readStdin(): string {
	return readFileSync(0, 'utf8');
}

const [command = 'help', slug] = process.argv.slice(2);

if (command === 'help' || command === '--help' || command === '-h') {
	console.log(HELP);
} else if (command === 'path') {
	console.log(notesDir);
} else if (command === 'list') {
	mkdirSync(notesDir, { recursive: true });
	const entries = readdirSync(notesDir)
		.filter((name) => name.endsWith('.md'))
		.sort()
		.map((name) => ({ name: name.slice(0, -3), bytes: statSync(join(notesDir, name)).size }));
	if (entries.length === 0) console.log('No agent notes yet.');
	else for (const entry of entries) console.log(`${entry.name}.md (${entry.bytes} bytes)`);
} else if (command === 'read' && slug) {
	const path = notePath(slug);
	if (!existsSync(path)) throw new Error(`No note named "${slug}"`);
	process.stdout.write(readFileSync(path, 'utf8'));
} else if ((command === 'write' || command === 'append') && slug) {
	const path = notePath(slug);
	mkdirSync(notesDir, { recursive: true });
	const input = readStdin();
	if (command === 'write') {
		writeFileSync(path, input);
	} else {
		const existing = existsSync(path) ? readFileSync(path, 'utf8') : '';
		writeFileSync(path, existing + input);
	}
	console.log(path);
} else {
	console.error(HELP);
	process.exitCode = 1;
}
