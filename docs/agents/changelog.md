# Changelog and commits

The changelog is a history of **days**, not of versions. `CHANGELOG.md` has one `## YYYY-MM-DD`
section per UTC day, newest first, and no SemVer release headings, tags or GitHub releases. The
`/changelog` page is generated from that file (`src/lib/releases.ts`). The app never opens it
automatically after an update; players reach it from Settings or the About page.

## Writing entries

Manual entries can be added to a day's section in the usual format:

```md
## 2026-12-07

One-line summary of the day.

### New

#### merge

- A revival clears a chosen 3×3 section of the board

### Fixed

#### home

- Keep the start page from going blank
```

- `### New`, `### Improved`, `### Fixed`, `### Migration`, `### Known issues` are the headings.
- `#### <scope>` groups entries by the part of the game (`blocks`, `merge`, `firewall`, …).
- Keep it user-facing: no docs, chore, CI, refactor or backend-specific entries.
- Every day starts with a one-line summary: the page shows it as the day's title instead of the date.
  When it is missing, the first entry is used as the title.

## Folding commits in

`bun scripts/changelog.ts "One-line summary"` reads today's (UTC) commits, keeps `feat`/`fix`
subjects (and `!` breaking ones), merges them into today's section, replaces the day's summary
line when one is passed, writes `CHANGELOG.md` and commits it as `docs(changelog): YYYY-MM-DD`.
The generated markdown matches `bun fmt`. It commits locally only; add `--push` to also push the
commit, or `--dry-run` to only print the result. `--help` prints usage without touching git;
unknown options are rejected; re-running with nothing new prints "already up to date" and makes
no commit. It refuses to run on a branch other than `main` and when `CHANGELOG.md` is dirty.

## Commit messages

Conventional Commits with a mode or area scope:

```
feat(merge): let a revival clear a chosen section
fix(blocks): keep the drag ghost under the finger
docs(agents): describe the testing setup
test(tycoon): derive expectations from the config
```

`feat` becomes a New entry, `fix` a Fixed entry, `!` a Migration entry. `chore`, `docs`,
`refactor`, `test`, `ci`, `style` and `build` stay out of the changelog.

## Parsing rules (they are enforced)

`parseChangelog` throws on an unknown heading, an entry outside a section, a scope outside a
section or a duplicate day. The date must be a real ISO day (`2026-02-30` is rejected).
`src/lib/changelog.test.ts` parses the real file, so a broken section fails the suite.
