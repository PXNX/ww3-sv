/*
 * CHANGELOG.md parsed into the version history: one entry per UTC day, newest first. An entry
 * keeps the Conventional Commit scope it came from, so entries are grouped first by change type
 * and then again by scope. Pure module: no browser globals, so it can be unit tested and reused
 * by the changelog script.
 */

export const CHANGE_TYPES = ['new', 'improved', 'fixed', 'migration', 'known'] as const;
export type ChangeType = (typeof CHANGE_TYPES)[number];

const HEADINGS: Record<string, ChangeType> = {
	new: 'new',
	added: 'new',
	neu: 'new',
	improved: 'improved',
	changed: 'improved',
	verbessert: 'improved',
	fixed: 'fixed',
	behoben: 'fixed',
	migration: 'migration',
	breaking: 'migration',
	'migration / breaking': 'migration',
	'known issues': 'known',
	'bekannte probleme': 'known'
};

/** A single bullet, tagged with the Conventional Commit scope it came from (null when unscoped). */
export interface ChangeEntry {
	text: string;
	scope: string | null;
}

/** Entries grouped by change type; within each type they are grouped again by scope. */
export type ChangeEntries = Partial<Record<ChangeType, ChangeEntry[]>>;

export interface ChangeScopeGroup {
	scope: string | null;
	entries: string[];
}

/** One type heading together with its scope groups, in canonical order. */
export interface ChangeSection {
	type: ChangeType;
	groups: ChangeScopeGroup[];
}

/** Everything that changed on one UTC day. */
export interface ChangelogDay {
	/** ISO date `YYYY-MM-DD`, in UTC. */
	date: string;
	/** One-line English summary, shown as the day's highlight. */
	summary: string;
	entries: ChangeEntries;
}

/** The first entry text of a day, used as a title when no summary was written */
export function firstEntryText(entries: ChangeEntries): string {
	for (const type of CHANGE_TYPES) {
		const first = entries[type]?.[0];
		if (first) return first.text;
	}
	return '';
}

/** The day's title: its summary, or the first entry, so it is never just the date */
export function dayTitle(day: ChangelogDay): string {
	return day.summary || firstEntryText(day.entries) || day.date;
}

export class ChangelogError extends Error {}

const DAY_HEADING = /^## (\d{4}-\d{2}-\d{2})\s*$/u;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/u;

/** Whether a string is an ISO day (`YYYY-MM-DD`) that names a real date */
export function isDay(value: unknown): value is string {
	if (typeof value !== 'string' || !DAY_PATTERN.test(value)) return false;
	const parsed = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** Today's day in UTC, the unit the changelog is written in */
export function utcDay(now: Date = new Date()): string {
	return now.toISOString().slice(0, 10);
}

/** Consecutive entries that share a scope, in first-appearance order (unscoped entries first). */
export function groupByScope(entries: readonly ChangeEntry[]): ChangeScopeGroup[] {
	const groups = new Map<string, ChangeScopeGroup>();
	for (const { scope, text } of entries) {
		const key = scope ?? '';
		let group = groups.get(key);
		if (!group) {
			group = { scope, entries: [] };
			groups.set(key, group);
		}
		group.entries.push(text);
	}
	return [...groups.values()];
}

/** Type groups with their scope sub-groups, skipping empty types. Used by both sheet and page. */
export function changeSections(entries: ChangeEntries): ChangeSection[] {
	return CHANGE_TYPES.flatMap((type) => {
		const groups = entries[type] ? groupByScope(entries[type]!) : [];
		return groups.length ? [{ type, groups }] : [];
	});
}

export function parseChangelog(markdown: string): ChangelogDay[] {
	const days: ChangelogDay[] = [];
	let current: ChangelogDay | null = null;
	let section: ChangeType | null = null;
	let scope: string | null = null;
	let skipping = false;
	/** The last bullet, so wrapped lines can be joined back into one entry */
	let lastEntry: ChangeEntry | null = null;
	for (const [index, raw] of markdown.split(/\r?\n/u).entries()) {
		const line = raw.trimEnd();
		const at = `line ${index + 1}`;
		if (line.startsWith('## ')) {
			section = null;
			scope = null;
			lastEntry = null;
			if (/^## \[?unreleased\]?/iu.test(line)) {
				current = null;
				skipping = true;
				continue;
			}
			const match = DAY_HEADING.exec(line);
			if (!match || !isDay(match[1]))
				throw new ChangelogError(`${at}: expected "## YYYY-MM-DD", got "${line}"`);
			skipping = false;
			current = { date: match[1], summary: '', entries: {} };
			days.push(current);
		} else if (skipping || !current) {
			continue;
		} else if (line.startsWith('### ')) {
			const type = HEADINGS[line.slice(4).trim().toLowerCase()];
			if (!type) throw new ChangelogError(`${at}: unknown section "${line.slice(4).trim()}"`);
			section = type;
			scope = null;
			lastEntry = null;
		} else if (line.startsWith('#### ')) {
			if (!section) throw new ChangelogError(`${at}: scope outside a section`);
			const name = line.slice(5).trim();
			if (!name) throw new ChangelogError(`${at}: empty scope`);
			scope = name;
			lastEntry = null;
		} else if (/^[-*] /u.test(line)) {
			if (!section) throw new ChangelogError(`${at}: entry outside a section`);
			lastEntry = { scope, text: line.slice(2).trim() };
			(current.entries[section] ??= []).push(lastEntry);
		} else if (line.trim() && section && lastEntry) {
			// Wrapped line of the previous bullet
			lastEntry.text += ` ${line.trim()}`;
		} else if (!line.trim()) {
			lastEntry = null;
		} else if (line.trim() && !section && !current.summary) {
			current.summary = line.trim();
		} else if (!section) {
			throw new ChangelogError(`${at}: unexpected text after the day summary`);
		} else {
			throw new ChangelogError(`${at}: text outside an entry`);
		}
	}
	const dates = days.map((day) => day.date);
	if (new Set(dates).size !== dates.length) throw new ChangelogError('duplicate day heading');
	return days.sort((a, b) => b.date.localeCompare(a.date));
}

const COMMIT = /^(\w+)(?:\(([^)]*)\))?(!)?:\s*(.+)$/u;

/**
 * Changelog entries from Conventional Commit subjects: `feat(parking): …` keeps the scope so the
 * entry can be grouped by it, `feat` stays unscoped. `feat` → new, `fix` → fixed, a `!` marks a
 * breaking change (migration). docs, chore, refactor, test, ci, style and build stay internal.
 */
export function commitEntries(subjects: readonly string[]): ChangeEntries {
	const entries: ChangeEntries = {};
	for (const subject of subjects) {
		const match = COMMIT.exec(subject.trim());
		if (!match) continue;
		const [, kind, commitScope, breaking, text] = match;
		const type: ChangeType | null = breaking
			? 'migration'
			: kind === 'feat'
				? 'new'
				: kind === 'fix'
					? 'fixed'
					: null;
		if (!type) continue;
		const scope = commitScope?.trim() || null;
		const entry: ChangeEntry = {
			scope,
			text: text!.charAt(0).toLocaleUpperCase('en') + text!.slice(1).replace(/\.$/u, '')
		};
		const list = (entries[type] ??= []);
		if (!list.some((existing) => existing.scope === entry.scope && existing.text === entry.text))
			list.push(entry);
	}
	return entries;
}

/** Markdown sections (### New, #### parking …) for entries, in the canonical type order. */
export function entriesMarkdown(entries: ChangeEntries): string {
	const headings: Record<ChangeType, string> = {
		new: 'New',
		improved: 'Improved',
		fixed: 'Fixed',
		migration: 'Migration',
		known: 'Known issues'
	};
	return changeSections(entries)
		.map(({ type, groups }) => {
			const body = groups
				.map(
					({ scope, entries: texts }) =>
						`${scope ? `#### ${scope}\n\n` : ''}${texts.map((text) => `- ${text}`).join('\n')}`
				)
				.join('\n\n');
			return `### ${headings[type]}\n\n${body}`;
		})
		.join('\n\n');
}

function renderDay(day: ChangelogDay): string {
	const summary = day.summary ? `\n${day.summary}\n` : '';
	return `## ${day.date}\n${summary}\n${entriesMarkdown(day.entries)}\n`;
}

/** Replaces one day block or inserts a new date block, leaving other sections byte-identical. */
function spliceDay(markdown: string, day: ChangelogDay): string {
	const headerEnd = markdown.search(/^## /mu);
	const header =
		headerEnd === -1
			? markdown.trim()
				? `${markdown.trimEnd()}\n\n`
				: ''
			: markdown.slice(0, headerEnd);
	const block = renderDay(day);
	if (headerEnd === -1) return `${header}${block}`;
	const starts = [...markdown.matchAll(/^## /gmu)].map((match) => match.index!);
	const sections = starts.map((start, index) => {
		const end = starts[index + 1] ?? markdown.length;
		const raw = markdown.slice(start, end);
		const heading = /^## ([^\n\r]*)/u.exec(raw)?.[1]?.trim() ?? '';
		return { start, end, raw, heading };
	});
	const targetIndex = sections.findIndex((section) => section.heading === day.date);
	if (targetIndex !== -1) {
		const old = sections[targetIndex]!;
		const trailing = /\n+$/u.exec(old.raw)?.[0] ?? '\n';
		const replacement = `${block.trimEnd()}${trailing}`;
		return (
			header +
			sections.map((section, index) => (index === targetIndex ? replacement : section.raw)).join('')
		);
	}
	let insertAt = sections.length;
	for (let index = 0; index < sections.length; index++) {
		const heading = sections[index]!.heading;
		if (isDay(heading) && heading.localeCompare(day.date) < 0) {
			insertAt = index;
			break;
		}
	}
	const insertion = insertAt < sections.length ? `${block}\n` : block;
	const parts: string[] = [];
	for (let index = 0; index <= sections.length; index++) {
		if (index === insertAt) parts.push(insertion);
		if (index < sections.length) parts.push(sections[index]!.raw);
	}
	return `${header}${parts.join('')}`;
}

/** Merges two entry sets, keeping the first of any duplicate scope and text */
export function mergeEntries(...sources: readonly ChangeEntries[]): ChangeEntries {
	const merged: ChangeEntries = {};
	for (const source of sources) {
		for (const [type, items] of Object.entries(source) as Array<[ChangeType, ChangeEntry[]]>) {
			const list = (merged[type] ??= []);
			for (const item of items) {
				if (!list.some((existing) => existing.scope === item.scope && existing.text === item.text))
					list.push(item);
			}
		}
	}
	return merged;
}

/**
 * Adds commit entries to the section of one day, creating it at the top when it is the newest day.
 * Returns the new markdown; throws when there is nothing to add.
 */
export function addCommits(markdown: string, date: string, subjects: readonly string[]): string {
	if (!isDay(date)) throw new ChangelogError(`Not a day: ${date}`);
	const fromCommits = commitEntries(subjects);
	if (entriesMarkdown(fromCommits) === '') throw new ChangelogError('No feat or fix commits');

	const parsed = parseChangelog(markdown);
	const existing = parsed.find((day) => day.date === date);
	const entries = mergeEntries(existing?.entries ?? {}, fromCommits);
	const merged: ChangelogDay = {
		date,
		summary: existing?.summary || firstEntryText(entries),
		entries
	};
	return spliceDay(markdown, merged);
}

/** Replaces (or adds) the one-line summary of an existing day, never stacking a second one. */
export function setDaySummary(markdown: string, date: string, summary: string): string {
	if (!isDay(date)) throw new ChangelogError(`Not a day: ${date}`);
	const text = summary.trim();
	if (!text) throw new ChangelogError('Empty summary');
	const parsed = parseChangelog(markdown);
	const day = parsed.find((entry) => entry.date === date);
	if (!day) throw new ChangelogError(`No day ${date}`);
	return spliceDay(markdown, { ...day, summary: text });
}

/** Days newer than the last one the player has opened the history for. */
export function unseenDays(days: readonly ChangelogDay[], lastSeen: string | null): ChangelogDay[] {
	if (!lastSeen || !isDay(lastSeen)) return [...days];
	return days.filter((day) => day.date > lastSeen);
}

/** Anchor id for a day, e.g. `2026-12-06`. */
export function dayAnchor(date: string): string {
	return `day-${date}`;
}
