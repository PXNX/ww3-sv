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

const HELP = `Usage: bun scripts/changelog.ts ["One-line summary"] [--push] [--dry-run] [--help]

Folds today's (UTC) feat/fix commits into CHANGELOG.md and commits \`docs(changelog): YYYY-MM-DD\`.
  --push     also push the commit (local commit only by default)
  --dry-run  print today's section without writing, committing or pushing
  --help     show this help and exit`;

function readSummary(args: string[]): {
	summary: string;
	push: boolean;
	dryRun: boolean;
	help: boolean;
} {
	let summary = '';
	let push = false;
	let dryRun = false;
	let help = false;
	for (const arg of args) {
		if (arg === '--help' || arg === '-h') help = true;
		else if (arg === '--push') push = true;
		else if (arg === '--no-push') push = false;
		else if (arg === '--dry-run') dryRun = true;
		else if (arg.startsWith('-')) throw new Error(`Unknown option: ${arg} (try --help)`);
		else if (!summary) summary = arg.trim();
		else throw new Error(`Unexpected argument: ${arg} (try --help)`);
	}
	return { summary, push, dryRun, help };
}

function main(): void {
	// A closed pipe (e.g. piping the script through `head`) must not abort the side effects.
	process.stdout.on('error', (error: Error) => {
		if ((error as NodeJS.ErrnoException).code === 'EPIPE') process.exit(0);
		throw error;
	});
	const { summary: rawSummary, push, dryRun, help } = readSummary(process.argv.slice(2));
	if (help) {
		console.log(HELP);
		return;
	}
	const summary = rawSummary;
	const date = utcDay();
	const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
		encoding: 'utf8'
	}).trim();
	if (branch !== 'main') {
		throw new Error(`Refusing to run on branch "${branch}"; switch to main first`);
	}
	const git = (gitArgs: string[]) => {
		try {
			return execFileSync('git', gitArgs, {
				encoding: 'utf8',
				stdio: ['ignore', 'pipe', 'pipe']
			});
		} catch (error) {
			const failure = error as { stderr?: string; message?: string };
			throw new Error((failure.stderr || failure.message || String(error)).trim(), {
				cause: error
			});
		}
	};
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
	let next: string;
	try {
		next = addCommits(changelog, date, subjects);
	} catch (error) {
		// A summary-only edit is allowed when today's section already exists
		if (!(summary && existing)) throw error;
		next = changelog;
	}
	if (summary) next = setDaySummary(next, date, summary);

	if (!dryRun && next === changelog) {
		console.log(`CHANGELOG.md is already up to date for ${date}`);
	} else if (dryRun) {
		const day = parseChangelog(next).find((entry) => entry.date === date);
		const start = day ? next.indexOf(`## ${day.date}`) : -1;
		if (start === -1) {
			console.log(next);
		} else {
			const after = next.slice(start + 1);
			const nextDay = after.search(/^## /mu);
			const section = nextDay === -1 ? next.slice(start) : next.slice(start, start + 1 + nextDay);
			console.log(section.trimEnd());
		}
	} else {
		writeFileSync('CHANGELOG.md', next);
		git(['add', 'CHANGELOG.md']);
		// --only commits just CHANGELOG.md and leaves any unrelated staged files alone
		git(['commit', '--only', '-m', `docs(changelog): ${date}`, '--', 'CHANGELOG.md']);
		if (push) git(['push', 'origin', 'HEAD']);
		// Print only after all side effects succeeded, so a closed pipe cannot cut the script
		// short after writing or committing but before the push.
		console.log(
			push
				? `Committed and pushed docs(changelog): ${date}`
				: `Committed docs(changelog): ${date} (run \`git push\` or pass --push)`
		);
		if (!existing) console.log(`Created the ${date} section.`);
	}
}

if (import.meta.main) {
	try {
		main();
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		process.exitCode = 1;
	}
}

export { readSummary };
