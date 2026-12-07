// Adds today's (UTC) feat/fix commits to the changelog under the day's section and commits it.
// No versions, tags or GitHub releases: the history is a list of days.
//
//   bun scripts/changelog.ts ["One-line summary for the day"] [--dry-run]
//
// Run it on a clean, pushed `main`. Entries carry their Conventional Commit scope, so the written
// sections use `#### <scope>` subheadings under each `### <type>` heading.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { addCommits, parseChangelog, utcDay } from '../src/lib/changelog.js';

function run(command: string, args: string[], dryRun: boolean) {
	console.log(`$ ${command} ${args.join(' ')}`);
	if (!dryRun) execFileSync(command, args, { stdio: 'inherit' });
}

if (import.meta.main) {
	const args = process.argv.slice(2);
	const dryRun = args.includes('--dry-run');
	const summary = args.find((arg) => !arg.startsWith('--'))?.trim() ?? '';
	const date = utcDay();
	if (
		execFileSync('git', ['status', '--porcelain', '--', 'CHANGELOG.md'], {
			encoding: 'utf8'
		}).trim()
	) {
		throw new Error('CHANGELOG.md has uncommitted changes');
	}
	const since = `${date}T00:00:00Z`;
	const subjects = execFileSync('git', ['log', `--since=${since}`, '--format=%s'], {
		encoding: 'utf8'
	})
		.split('\n')
		.filter(Boolean)
		.reverse();
	const changelog = readFileSync('CHANGELOG.md', 'utf8');
	const existing = parseChangelog(changelog).find((day) => day.date === date);
	let next = addCommits(changelog, date, subjects);
	if (summary && existing?.summary !== summary) {
		next = next.replace(`## ${date}\n`, `## ${date}\n\n${summary}\n`);
	}
	console.log(next.slice(0, next.indexOf('## ', 3) > 0 ? next.indexOf('## ', 3) : undefined));
	if (!dryRun) {
		writeFileSync('CHANGELOG.md', next);
		run('git', ['add', 'CHANGELOG.md'], dryRun);
		run('git', ['commit', '-m', `docs(changelog): ${date}`], dryRun);
		run('git', ['push', 'origin', 'HEAD'], dryRun);
	}
}
