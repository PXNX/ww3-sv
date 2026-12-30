// Folds today's (UTC) feat/fix commits into the changelog under the day's section and commits it.
// No versions, tags or GitHub releases: the history is a list of days. The generated markdown
// matches the project formatter, so running the script and `bun fmt` never fight each other.
//
//   bun scripts/changelog.ts ["One-line summary for the day"] [--push] [--dry-run]
//
// The script commits locally by default; pass --push to also push the commit. Run it on a clean
// `main`; the entries carry their Conventional Commit scope, so sections group under #### <scope>.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { addCommits, parseChangelog, setDaySummary, utcDay } from '../src/lib/changelog.js';

if (import.meta.main) {
	const args = process.argv.slice(2);
	const dryRun = args.includes('--dry-run');
	const push = args.includes('--push');
	const summary = args.find((arg) => !arg.startsWith('--'))?.trim() ?? '';
	const date = utcDay();
	const git = (commandArgs: string[]) =>
		execFileSync('git', commandArgs, { encoding: 'utf8', stdio: dryRun ? 'pipe' : 'inherit' });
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
	if (summary) next = setDaySummary(next, date, summary);

	if (dryRun) {
		console.log(next.slice(0, next.indexOf('## ', 3) > 0 ? next.indexOf('## ', 3) : undefined));
	} else {
		writeFileSync('CHANGELOG.md', next);
		git(['add', 'CHANGELOG.md']);
		git(['commit', '-m', `docs(changelog): ${date}`]);
		if (push) git(['push', 'origin', 'HEAD']);
		// Print only after all side effects succeeded, so piping through `head` cannot cut the
		// script short after writing or committing but before the push.
		console.log(
			push
				? `Committed and pushed docs(changelog): ${date}`
				: `Committed docs(changelog): ${date} (run \`git push\` or pass --push)`
		);
		if (!existing) console.log(`Created the ${date} section.`);
	}
}
