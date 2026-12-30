import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	ChangelogError,
	addCommits,
	changeSections,
	commitEntries,
	dayAnchor,
	dayTitle,
	entriesMarkdown,
	groupByScope,
	isDay,
	parseChangelog,
	setDaySummary,
	unseenDays,
	utcDay
} from './changelog';

const SAMPLE = `# Changelog

## Unreleased

### New
- Work in progress

## 2026-11-12

Formatting follows the learned language.

### New
- Format like setting
#### parking
- One hint per level
### Fixed
- Weekday names

## 2026-11-05

Baseline.

### New
- Everything
`;

describe('days', () => {
	it('accepts real ISO days only', () => {
		expect(isDay('2026-11-12')).toBe(true);
		expect(isDay('2026-02-30')).toBe(false);
		expect(isDay('2026-11-12T10:00:00Z')).toBe(false);
		expect(isDay('12.11.2026')).toBe(false);
		expect(isDay(20261112)).toBe(false);
		expect(utcDay(new Date('2026-11-12T23:30:00Z'))).toBe('2026-11-12');
		expect(utcDay(new Date('2026-11-13T00:30:00Z'))).toBe('2026-11-13');
	});
});

describe('changelog parsing', () => {
	it('lists days newest first, skips unreleased work and keeps each scope', () => {
		const days = parseChangelog(SAMPLE);
		expect(days.map((day) => day.date)).toEqual(['2026-11-12', '2026-11-05']);
		expect(days[0]).toEqual({
			date: '2026-11-12',
			summary: 'Formatting follows the learned language.',
			entries: {
				new: [
					{ scope: null, text: 'Format like setting' },
					{ scope: 'parking', text: 'One hint per level' }
				],
				fixed: [{ scope: null, text: 'Weekday names' }]
			}
		});
	});

	it('joins wrapped bullet lines into one entry', () => {
		const days = parseChangelog(`## 2026-11-13

A day.

### New
- A long entry that wraps onto
  a second line and keeps its scope
#### tutorials
- Another entry, also
  wrapped over two lines
`);
		expect(days[0]!.entries.new).toEqual([
			{ scope: null, text: 'A long entry that wraps onto a second line and keeps its scope' },
			{ scope: 'tutorials', text: 'Another entry, also wrapped over two lines' }
		]);
	});

	it('rejects malformed headings, sections, entries and scopes', () => {
		expect(() => parseChangelog('## 2026.11 - 2026-11-12')).toThrow(ChangelogError);
		expect(() => parseChangelog('## v1.1.0 - 2026-11-12')).toThrow(ChangelogError);
		expect(() => parseChangelog('## 2026-11-12\n### Stuff\n- x')).toThrow('unknown section');
		expect(() => parseChangelog('## 2026-11-12\n- x')).toThrow('outside a section');
		expect(() => parseChangelog('## 2026-11-12\n#### parking\n- x')).toThrow(
			'scope outside a section'
		);
		expect(() => parseChangelog('## 2026-11-12\n## 2026-11-12')).toThrow('duplicate day');
		expect(() =>
			parseChangelog('## 2026-11-12\n\nFirst summary\nSecond summary\n\n### New\n- x')
		).toThrow('unexpected text');
		expect(() => parseChangelog('## 2026-11-12\n\n### New\nstray line\n- x')).toThrow(
			'outside an entry'
		);
	});

	it('finds unseen days and names anchors', () => {
		const days = parseChangelog(SAMPLE);
		expect(unseenDays(days, null)).toHaveLength(2);
		expect(unseenDays(days, '2026-11-05').map((day) => day.date)).toEqual(['2026-11-12']);
		expect(unseenDays(days, '2026-11-12')).toEqual([]);
		expect(unseenDays(days, 'not a day')).toHaveLength(2);
		expect(dayAnchor('2026-11-12')).toBe('day-2026-11-12');
	});

	it('keeps the real CHANGELOG.md valid', () => {
		const days = parseChangelog(
			readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8')
		);
		expect(days.length).toBeGreaterThan(1);
		expect(changeSections(days[0]!.entries).length).toBeGreaterThan(0);
		// One section per day, newest first
		const dates = days.map((day) => day.date);
		expect([...dates].sort().reverse()).toEqual(dates);
		// Every day has a real title, not just its date
		for (const day of days) expect(dayTitle(day), day.date).not.toBe(day.date);
	});

	it('titles a day by its summary, else its first entry, never the bare date', () => {
		expect(dayTitle({ date: '2026-11-12', summary: 'A day.', entries: {} })).toBe('A day.');
		expect(
			dayTitle({
				date: '2026-11-12',
				summary: '',
				entries: { fixed: [{ scope: 'parking', text: 'One hint per level' }] }
			})
		).toBe('One hint per level');
		expect(dayTitle({ date: '2026-11-12', summary: '', entries: {} })).toBe('2026-11-12');
	});
});

describe('adding a day from commits', () => {
	it('merges commit entries into an existing day without duplicates', () => {
		const next = addCommits(SAMPLE, '2026-11-12', [
			'feat(parking): one hint per level',
			'fix(flamingo): label the bridge',
			'chore(ci): bump'
		]);
		const [newest] = parseChangelog(next);
		expect(newest!.date).toBe('2026-11-12');
		expect(newest!.summary).toBe('Formatting follows the learned language.');
		expect(newest!.entries.new).toEqual([
			{ scope: null, text: 'Format like setting' },
			{ scope: 'parking', text: 'One hint per level' }
		]);
		expect(newest!.entries.fixed).toEqual([
			{ scope: null, text: 'Weekday names' },
			{ scope: 'flamingo', text: 'Label the bridge' }
		]);
		expect(next).not.toContain('bump');
	});

	it('creates todays section at the top', () => {
		const next = addCommits(SAMPLE, '2026-11-20', ['feat(maze): a shared daily']);
		const days = parseChangelog(next);
		expect(days[0]).toEqual({
			date: '2026-11-20',
			summary: 'A shared daily',
			entries: { new: [{ scope: 'maze', text: 'A shared daily' }] }
		});
		expect(days.map((day) => day.date)).toEqual(['2026-11-20', '2026-11-12', '2026-11-05']);
	});

	it('refuses a day with nothing to add', () => {
		expect(() => addCommits(SAMPLE, '2026-11-20', ['chore: tidy'])).toThrow('No feat or fix');
		expect(() => addCommits(SAMPLE, '20.11.2026', ['feat: x'])).toThrow('Not a day');
	});
});

describe('grouping by type and scope', () => {
	it('groups consecutive entries by scope, keeping unscoped ones first', () => {
		expect(
			groupByScope([
				{ scope: null, text: 'Manual' },
				{ scope: 'parking', text: 'First parking change' },
				{ scope: 'flamingo', text: 'Flamingo change' },
				{ scope: 'parking', text: 'Second parking change' }
			])
		).toEqual([
			{ scope: null, entries: ['Manual'] },
			{ scope: 'parking', entries: ['First parking change', 'Second parking change'] },
			{ scope: 'flamingo', entries: ['Flamingo change'] }
		]);
	});

	it('puts scope groups under their type in the canonical order', () => {
		const entries = commitEntries([
			'feat: a general improvement',
			'feat(parking): one hint per level',
			'feat(flamingo): a rare bridge',
			'feat(parking): a second hint',
			'fix(maze): a shared daily'
		]);
		expect(
			changeSections(entries).map(({ type, groups }) => [type, groups.map((g) => g.scope)])
		).toEqual([
			['new', [null, 'parking', 'flamingo']],
			['fixed', ['maze']]
		]);
	});

	it('writes scope subheadings under each type in markdown', () => {
		const entries = commitEntries([
			'feat: a general improvement',
			'feat(parking): one hint per level.',
			'feat(maze): a shared daily',
			'feat(parking): a second hint',
			'fix(flamingo): label the bridge'
		]);
		expect(entriesMarkdown(entries)).toBe(
			'### New\n\n- A general improvement\n\n#### parking\n\n- One hint per level\n- A second hint\n\n' +
				'#### maze\n\n- A shared daily\n\n### Fixed\n\n#### flamingo\n\n- Label the bridge'
		);
	});

	it('sets or replaces a day summary without stacking a second line', () => {
		const first = setDaySummary(SAMPLE, '2026-11-12', 'A new summary.');
		const days = parseChangelog(first);
		expect(days.map((day) => day.date)).toEqual(['2026-11-12', '2026-11-05']);
		expect(days[0]!.summary).toBe('A new summary.');
		expect(first.match(/A new summary\./g)).toHaveLength(1);
		expect(first).not.toContain('Formatting follows the learned language.');
		// Running it again with the same summary changes nothing, and entries stay intact
		expect(setDaySummary(first, '2026-11-12', 'A new summary.')).toBe(first);
		expect(days[0]!.entries.new).toHaveLength(2);
		expect(() => setDaySummary(SAMPLE, '2026-11-20', 'Missing day')).toThrow('No day');
		expect(() => setDaySummary(SAMPLE, '2026-11-12', '  ')).toThrow('Empty summary');
	});

	it('keeps the formatter-style blank lines when adding commits', () => {
		const next = addCommits(SAMPLE, '2026-11-20', ['feat(maze): a shared daily']);
		expect(next).toContain(
			'## 2026-11-20\n\nA shared daily\n\n### New\n\n#### maze\n\n- A shared daily\n'
		);
	});

	it('preserves untouched days byte-for-byte and inserts new days in date order', () => {
		const older =
			'## 2026-11-05\n\nOlder.\n\n### Fixed\n\n- A wrapped\n  bullet line, with odd spacing   \n\n';
		const markdown =
			`# Changelog\n\n## 2026-11-12\n\nNew day.\n\n### New\n\n- One\n\n${older}` +
			'## 2026-11-01\n\nLast.\n\n### Fixed\n\n- End\n';
		const updated = addCommits(markdown, '2026-11-12', ['fix(maze): two']);
		expect(updated).toContain(older);
		expect(updated).toContain('#### maze\n\n- Two');
		const inserted = addCommits(markdown, '2026-11-10', ['fix(maze): middle']);
		expect(inserted.indexOf('## 2026-11-12')).toBeLessThan(inserted.indexOf('## 2026-11-10'));
		expect(inserted.indexOf('## 2026-11-10')).toBeLessThan(inserted.indexOf('## 2026-11-05'));
		expect(inserted).toContain(older);
		const summarised = setDaySummary(markdown, '2026-11-12', 'Changed.');
		expect(summarised).toContain(older);
		expect(summarised).toContain('## 2026-11-12\n\nChanged.\n');
	});

	it('reads scope subheadings back per day', () => {
		const [newest, older] = parseChangelog(
			'## 2026-11-12\n\nHi.\n\n### New\n- General\n\n#### parking\n- Scoped\n\n' +
				'## 2026-11-05\n\nBase.\n\n### Fixed\n#### flamingo\n- Older\n'
		);
		expect(newest!.entries).toEqual({
			new: [
				{ scope: null, text: 'General' },
				{ scope: 'parking', text: 'Scoped' }
			]
		});
		expect(older!.entries).toEqual({ fixed: [{ scope: 'flamingo', text: 'Older' }] });
	});
});

describe('entries from commits', () => {
	it('lists features and fixes with their scope, never docs or chore', () => {
		expect(
			commitEntries([
				'feat(parking): finish the per-level hint',
				'fix(flamingo): label the bridge.',
				'docs(todo): track the plan',
				'chore(release): 1.1.0',
				'refactor(format): cache week info',
				'feat(api)!: drop the old endpoint',
				'Merge branch main'
			])
		).toEqual({
			new: [{ scope: 'parking', text: 'Finish the per-level hint' }],
			fixed: [{ scope: 'flamingo', text: 'Label the bridge' }],
			migration: [{ scope: 'api', text: 'Drop the old endpoint' }]
		});
	});

	it('deduplicates by scope and text', () => {
		expect(
			commitEntries(['feat(parking): same', 'feat(parking): same', 'feat(maze): same'])
		).toEqual({
			new: [
				{ scope: 'parking', text: 'Same' },
				{ scope: 'maze', text: 'Same' }
			]
		});
	});
});
