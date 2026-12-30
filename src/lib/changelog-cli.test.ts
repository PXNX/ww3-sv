import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { utcDay } from './changelog';

const SCRIPT = fileURLToPath(new URL('../../scripts/changelog.ts', import.meta.url));
const TIMEOUT = 15_000;
const roots: string[] = [];

const BASE_CHANGELOG = `# Changelog

## 2020-01-01

Older day.

### New

- Earlier feature
`;

afterEach(() => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

interface RunResult {
	status: number | null;
	stdout: string;
	stderr: string;
}

function git(cwd: string, args: string[], env: Record<string, string> = {}): string {
	const result = spawnSync('git', args, {
		cwd,
		encoding: 'utf8',
		timeout: TIMEOUT,
		env: {
			...process.env,
			GIT_AUTHOR_NAME: 'Test Author',
			GIT_AUTHOR_EMAIL: 'test@example.com',
			GIT_COMMITTER_NAME: 'Test Author',
			GIT_COMMITTER_EMAIL: 'test@example.com',
			...env
		}
	});
	if (result.error) throw new Error(`git ${args.join(' ')} failed: ${result.error.message}`);
	if (result.status !== 0)
		throw new Error(`git ${args.join(' ')} exited ${result.status}: ${result.stderr}`);
	return result.stdout;
}

function runScript(cwd: string, args: string[] = []): RunResult {
	const result = spawnSync('bun', [SCRIPT, ...args], {
		cwd,
		encoding: 'utf8',
		timeout: TIMEOUT
	});
	if (result.error) throw new Error(`changelog script failed: ${result.error.message}`);
	return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function initRepo(markdown: string): { root: string; repo: string } {
	const root = mkdtempSync(join(tmpdir(), 'ww3-changelog-cli-'));
	roots.push(root);
	const repo = join(root, 'repo');
	mkdirSync(repo);
	git(repo, ['init', '-b', 'main']);
	git(repo, ['config', 'user.name', 'Test Author']);
	git(repo, ['config', 'user.email', 'test@example.com']);
	git(repo, ['config', 'commit.gpgsign', 'false']);
	writeFileSync(join(repo, 'CHANGELOG.md'), markdown);
	git(repo, ['add', 'CHANGELOG.md']);
	git(repo, ['commit', '-m', 'docs: initial changelog']);
	return { root, repo };
}

function commitEmpty(repo: string, message: string): void {
	git(repo, ['commit', '--allow-empty', '-m', message]);
}

function readChangelog(repo: string): string {
	return readFileSync(join(repo, 'CHANGELOG.md'), 'utf8');
}

function head(repo: string): string {
	return git(repo, ['rev-parse', 'HEAD']).trim();
}

function headSubject(repo: string): string {
	return git(repo, ['log', '-1', '--format=%s']).trim();
}

function commitCount(repo: string): number {
	return Number(git(repo, ['rev-list', '--count', 'HEAD']).trim());
}

function status(repo: string): string {
	return git(repo, ['status', '--porcelain']);
}

describe('changelog script', () => {
	it('prints help, exits 0 and leaves the repository untouched', () => {
		const { repo } = initRepo(BASE_CHANGELOG);
		const before = readChangelog(repo);
		const beforeHead = head(repo);

		const result = runScript(repo, ['--help']);

		expect(result.status).toBe(0);
		expect(result.stdout).toContain('Usage: bun scripts/changelog.ts');
		expect(result.stdout).toContain('--push');
		expect(result.stdout).toContain('--dry-run');
		expect(readChangelog(repo)).toBe(before);
		expect(head(repo)).toBe(beforeHead);
		expect(status(repo)).toBe('');
	});

	it('rejects unknown options and extra positional arguments', () => {
		const { repo } = initRepo(BASE_CHANGELOG);
		const before = readChangelog(repo);
		const beforeHead = head(repo);

		const unknown = runScript(repo, ['--bogus']);
		expect(unknown.status).toBe(1);
		expect(unknown.stderr).toContain('Unknown option: --bogus');

		const extra = runScript(repo, ['One summary', 'Another summary']);
		expect(extra.status).toBe(1);
		expect(extra.stderr).toContain('Unexpected argument: Another summary');

		expect(readChangelog(repo)).toBe(before);
		expect(head(repo)).toBe(beforeHead);
		expect(status(repo)).toBe('');
	});

	it('refuses to run when CHANGELOG.md has uncommitted changes', () => {
		const { repo } = initRepo(BASE_CHANGELOG);
		commitEmpty(repo, 'feat(test): a feature');
		writeFileSync(join(repo, 'CHANGELOG.md'), `${BASE_CHANGELOG}\nlocal edit\n`);
		const dirty = readChangelog(repo);
		const beforeHead = head(repo);

		const result = runScript(repo, ['A summary']);

		expect(result.status).toBe(1);
		expect(result.stderr).toContain('CHANGELOG.md has uncommitted changes');
		expect(readChangelog(repo)).toBe(dirty);
		expect(head(repo)).toBe(beforeHead);
	});

	it('prints today section with --dry-run without writing or committing', () => {
		const { repo } = initRepo(BASE_CHANGELOG);
		const today = utcDay();
		commitEmpty(repo, 'feat(parking): a new hint');
		commitEmpty(repo, 'fix(flamingo): repair the bridge');
		commitEmpty(repo, 'chore(deps): bump');
		const before = readChangelog(repo);
		const beforeHead = head(repo);
		const beforeCount = commitCount(repo);

		const result = runScript(repo, ['Dry run summary', '--dry-run']);

		expect(result.status).toBe(0);
		expect(result.stdout).toContain(`## ${today}`);
		expect(result.stdout).toContain('Dry run summary');
		expect(result.stdout).toContain('#### parking');
		expect(result.stdout).toContain('- A new hint');
		expect(result.stdout).toContain('#### flamingo');
		expect(result.stdout).toContain('- Repair the bridge');
		expect(result.stdout).not.toContain('Bump');
		expect(result.stdout).not.toContain('## 2020-01-01');
		expect(readChangelog(repo)).toBe(before);
		expect(head(repo)).toBe(beforeHead);
		expect(commitCount(repo)).toBe(beforeCount);
		expect(status(repo)).toBe('');
	});

	it('folds feat and fix commits into today section and commits locally', () => {
		const { repo } = initRepo(BASE_CHANGELOG);
		const today = utcDay();
		commitEmpty(repo, 'feat(parking): add a hint');
		commitEmpty(repo, 'fix(flamingo): repair the bridge');
		commitEmpty(repo, 'docs(agents): notes are ignored');
		const beforeHead = head(repo);

		const result = runScript(repo, ['--push', '--no-push', 'Big day']);

		expect(result.status).toBe(0);
		expect(result.stdout).toContain(`Committed docs(changelog): ${today}`);
		expect(result.stdout).not.toContain('Committed and pushed');
		expect(result.stdout).toContain(`Created the ${today} section.`);
		const updated = readChangelog(repo);
		expect(updated).toContain(
			`## ${today}\n\nBig day\n\n### New\n\n#### parking\n\n- Add a hint\n\n### Fixed\n\n#### flamingo\n\n- Repair the bridge\n`
		);
		expect(updated).toContain('## 2020-01-01\n\nOlder day.\n\n### New\n\n- Earlier feature\n');
		expect(updated).not.toContain('Notes are ignored');
		expect(head(repo)).not.toBe(beforeHead);
		expect(headSubject(repo)).toBe(`docs(changelog): ${today}`);
		expect(git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'HEAD']).trim()).toBe(
			'CHANGELOG.md'
		);
		expect(status(repo)).toBe('');
	});

	it('reports already up to date and makes no extra commit on a second run', () => {
		const { repo } = initRepo(BASE_CHANGELOG);
		const today = utcDay();
		commitEmpty(repo, 'feat(parking): add a hint');
		expect(runScript(repo, ['Same summary']).status).toBe(0);
		const afterFirst = readChangelog(repo);
		const afterFirstHead = head(repo);
		const afterFirstCount = commitCount(repo);

		const second = runScript(repo, ['Same summary']);

		expect(second.status).toBe(0);
		expect(second.stdout).toContain(`CHANGELOG.md is already up to date for ${today}`);
		expect(readChangelog(repo)).toBe(afterFirst);
		expect(head(repo)).toBe(afterFirstHead);
		expect(commitCount(repo)).toBe(afterFirstCount);
		expect(status(repo)).toBe('');
	});

	it('replaces an existing summary without stacking entries', () => {
		const { repo } = initRepo(BASE_CHANGELOG);
		const today = utcDay();
		commitEmpty(repo, 'feat(parking): add a hint');
		expect(runScript(repo, ['First summary']).status).toBe(0);
		const beforeHead = head(repo);

		const second = runScript(repo, ['Second summary']);

		expect(second.status).toBe(0);
		expect(second.stdout).toContain(`Committed docs(changelog): ${today}`);
		const updated = readChangelog(repo);
		expect(updated).toContain(`## ${today}\n\nSecond summary\n\n### New`);
		expect(updated).not.toContain('First summary');
		expect(updated.match(/Second summary/g)).toHaveLength(1);
		expect(updated).toContain('#### parking\n\n- Add a hint');
		expect(head(repo)).not.toBe(beforeHead);
		expect(headSubject(repo)).toBe(`docs(changelog): ${today}`);
		expect(status(repo)).toBe('');
	});

	it('allows a summary-only edit when today has no feat or fix commits', () => {
		const today = utcDay();
		const initial = `# Changelog

## ${today}

Original summary.

### New

#### parking

- Keep this entry

## 2020-01-01

Older day.

### Fixed

- Old fix
`;
		const { repo } = initRepo(initial);
		const beforeHead = head(repo);

		const result = runScript(repo, ['Fresh summary']);

		expect(result.status).toBe(0);
		expect(result.stdout).toContain(`Committed docs(changelog): ${today}`);
		const updated = readChangelog(repo);
		expect(updated).toContain(`## ${today}\n\nFresh summary\n\n### New`);
		expect(updated).not.toContain('Original summary.');
		expect(updated).toContain('#### parking\n\n- Keep this entry');
		expect(updated).toContain('### Fixed\n\n- Old fix');
		expect(head(repo)).not.toBe(beforeHead);
		expect(headSubject(repo)).toBe(`docs(changelog): ${today}`);
	});

	it('leaves untouched day blocks byte-identical when inserting and updating today', () => {
		const oddOlder = `## 2020-01-02

Old day summary.   

### New
- A feature from an old day
  that wraps onto a second line   

#### parking
- Spaced tightly


### Fixed
- Old fix with trailing spaces   
`;
		const unreleased = `## Unreleased

- Work in progress   

`;
		const oldest = '## 2020-01-01\n\nOldest.\n\n### New\n\n- Base\n';
		const markdown = `# Changelog\n\n${unreleased}${oddOlder}\n${oldest}`;
		const { repo } = initRepo(markdown);
		const today = utcDay();
		commitEmpty(repo, 'feat(parking): top feature');

		const first = runScript(repo);
		expect(first.status).toBe(0);
		const afterFirst = readChangelog(repo);
		expect(afterFirst).toContain(unreleased);
		expect(afterFirst).toContain(oddOlder);
		expect(afterFirst).toContain(oldest);
		expect(afterFirst).toContain(`## ${today}`);

		commitEmpty(repo, 'fix(parking): follow-up fix');
		const second = runScript(repo);
		expect(second.status).toBe(0);
		const afterSecond = readChangelog(repo);
		expect(afterSecond).not.toBe(afterFirst);
		expect(afterSecond).toContain(unreleased);
		expect(afterSecond).toContain(oddOlder);
		expect(afterSecond).toContain(oldest);
		expect(afterSecond).toContain(`## ${today}`);
		expect(afterSecond).toContain('- Follow-up fix');
		expect(status(repo)).toBe('');
	});

	it('refuses to run on a branch other than main', () => {
		const { repo } = initRepo(BASE_CHANGELOG);
		commitEmpty(repo, 'feat(parking): add a hint');
		git(repo, ['checkout', '-b', 'feature']);
		const before = readChangelog(repo);
		const beforeHead = head(repo);

		const result = runScript(repo, ['Feature summary']);

		expect(result.status).toBe(1);
		expect(result.stderr).toContain('Refusing to run on branch "feature"');
		expect(readChangelog(repo)).toBe(before);
		expect(head(repo)).toBe(beforeHead);
		expect(status(repo)).toBe('');
	});

	it('leaves unrelated staged files out of its commit', () => {
		const { repo } = initRepo(BASE_CHANGELOG);
		const today = utcDay();
		commitEmpty(repo, 'feat(parking): add a hint');
		writeFileSync(join(repo, 'notes.txt'), 'do not commit this\n');
		git(repo, ['add', 'notes.txt']);

		const result = runScript(repo, ['Summary']);

		expect(result.status).toBe(0);
		expect(headSubject(repo)).toBe(`docs(changelog): ${today}`);
		expect(git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'HEAD']).trim()).toBe(
			'CHANGELOG.md'
		);
		expect(git(repo, ['ls-tree', '--name-only', 'HEAD']).trim().split('\n')).not.toContain(
			'notes.txt'
		);
		expect(git(repo, ['diff', '--cached', '--name-only']).trim()).toBe('notes.txt');
		expect(status(repo)).toContain('A  notes.txt');
	});

	it('pushes to origin with --push when a remote exists', () => {
		const { root, repo } = initRepo(BASE_CHANGELOG);
		const today = utcDay();
		const remote = join(root, 'remote.git');
		git(repo, ['init', '--bare', '-b', 'main', remote]);
		git(repo, ['remote', 'add', 'origin', remote]);
		commitEmpty(repo, 'feat(parking): add a hint');

		const result = runScript(repo, ['--no-push', 'Pushed day', '--push']);

		expect(result.status).toBe(0);
		expect(result.stdout).toContain(`Committed and pushed docs(changelog): ${today}`);
		const localHead = head(repo);
		expect(git(repo, ['--git-dir', remote, 'rev-parse', 'refs/heads/main']).trim()).toBe(localHead);
		expect(git(repo, ['--git-dir', remote, 'log', '-1', '--format=%s', 'main']).trim()).toBe(
			`docs(changelog): ${today}`
		);
		expect(git(repo, ['--git-dir', remote, 'show', 'main:CHANGELOG.md'])).toContain('Pushed day');
		expect(status(repo)).toBe('');
	});

	it('fails clearly with --push when origin is missing', () => {
		const { repo } = initRepo(BASE_CHANGELOG);
		commitEmpty(repo, 'feat(parking): add a hint');

		const result = runScript(repo, ['No remote', '--push']);

		expect(result.status).toBe(1);
		expect(result.stderr).toMatch(/origin/i);
		expect(result.stderr).toMatch(/repository|remote/i);
		expect(result.stdout).not.toContain('Committed and pushed');
	});
});
