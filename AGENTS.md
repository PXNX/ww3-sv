# Working agreements

## Git workflow

- Commit directly onto `main` and push to `origin/main`. Do not create feature branches or pull requests unless asked.
- Only commit your own changes. Other work may be in progress in the same working tree, so stage files explicitly and leave unrelated changes alone.
- Commit feature by feature with Conventional Commit subjects (`feat(blocks): …`, `fix(merge): …`); the changelog is cut from them.
- Every feature change is committed before the turn ends; never leave uncommitted feature work behind.
- Push in batches after a few commits, not after every one: each push triggers a Vercel deployment, and frequent pushes hit Vercel's rate limits and fail CI. A local branch a few commits ahead of `origin` is expected; push once the batch is ready.
- If work was interrupted, pick up exactly where it left off instead of re-summarizing it.
- Deeper material for agents lives in `docs/agents/` (architecture, game modes, UI, i18n, testing, changelog, collaboration).

## Changelog and versions

- The changelog is a list of UTC days, not SemVer releases: one `## YYYY-MM-DD` section per day, newest first. No version tags or GitHub releases.
- `bun scripts/changelog.ts "One-line summary"` folds the day's feat/fix commits into today's section, replaces the summary line and commits locally (`--push` also pushes). The in-app history (`src/lib/releases.ts`) and `/changelog` page read the same file.
- `package.json` still has a version for tooling, but it is not displayed or part of the changelog.

## Running things

- Use `bun run verify` for the full check sequence (sync, i18n, format check, lint, docs, script type check, svelte-typecheck, tests): it takes a host-wide lock, gives every step a timeout and treats empty check output or lint warnings as failures. For individual steps use `bun --smol run test` / `bun --smol run check` with `timeout`; check `free -h` before a full run. On this host memory is shared with several always-on services.
- Never run several full test/check/build jobs at once, not even across threads.
- Dev server: fixed port **3021** (`server.port` + `strictPort` in `vite.config.ts`). Start it with `bun run dev` and wait with `bun run dev:ready` instead of sleeping or passing another port; if 3021 is taken, find and stop the old server first.
- Format touched files with `bun fmt` and check with `bun fmt --check` before committing; lint with `bun lint`. `bun lint` does not check formatting, so run both (or `bun run verify`). The formatter's options live in `bunfig.toml` (`[fmt]`), and `.prettierignore` lists the paths it skips.

## Messages (i18n)

- Every user-visible string goes into `messages/*.json` for all locales (en, de, fa, ar, uk, ru); Persian needs real Persian script.
- The paraglide output in `src/lib/paraglide` is generated and gitignored. Run `bun run i18n:compile` (or any script that does) before expecting new keys to type-check.

## Tests

- CI (`.github/workflows/test.yml`) runs a checks job (`bun scripts/verify.ts --only=fmt,lint,docs,scripts,check --no-lock`) and three sharded Vitest jobs on every push and pull request; keep the suite green before pushing.
- Many failures come from stale expectations after balance changes. Update tests to derive numbers from the exported constants (`producerDef(...).baseCps`, `CARD_MS`, `scareKindsAt(...)`, `maxConcurrent(...)`, `BOAT_CAPACITY`, …) instead of magic numbers.
- Anything that depends on "now" needs a fixed clock (`now: () => …`) or a `new Date(...)` passed in; otherwise a test breaks when the day or season rolls over.
- When a game's content grows (new upgrades, achievements, buildings, levels), message-coverage tests in the game's own test file will point at missing keys.

## Adding a mode

A new game is only half done when the page exists. Check every place the mode list is mirrored:

- `src/lib/modes/registry.ts` (`MODES`)
- `src/lib/modes/styles.ts` (`STYLE_OF_MODE`)
- `src/lib/game/avatar/unlocks.ts` (a look per game)
- `messages/*.json` (`mode_<id>_name`, `mode_<id>_description`)
- `static/og/<id>.webp` (`bun scripts/generate-og-images.ts <id>`, needs a Chromium and ImageMagick) and `src/lib/seo.test.ts`

## Browser checks

- Every UI change gets a visual check before it is called done - not only a compile or a type check.
- Check at least these viewports, portrait and landscape: a small phone (320×568, 375×667), a phone in landscape (667×375), a tablet (768×1024, 1024×768) and a desktop (1280×800). At each size the page must not scroll horizontally, push elements off the screen, clip text or controls, overlap tap targets, or shrink buttons below ~32 px.
- `bun run audit:layout --routes=<ids>` runs that geometry audit deterministically with its own headless Chromium against the running dev server (see `docs/agents/testing.md`); use it as the baseline, then use the T3 preview tools against `http://localhost:3021` (`preview_open`, `preview_resize`, `preview_evaluate`, `preview_snapshot`) for anything canvas- or look-related and close the tabs you opened afterwards. On a text-only model, measure with `preview_evaluate` (scrollWidth vs innerWidth, bounding rects, tap-target sizes) instead of relying on screenshots.
- Without the preview tools, drive a headless Chromium over CDP with `Emulation.setDeviceMetricsOverride` per viewport and audit the DOM the same way; keep screenshots outside the repo.
- Fix what the check finds before committing, and re-run it at the same viewport.
- Play pages expose their store in dev (`window.__ww3_<mode>`), which is handy for driving a state with `preview_evaluate` instead of clicking through it.

## Keep out of the repo

- Secrets (`.env`, `*-db.env`, `config.local.json`) are git-ignored and must never be committed or printed.
- The `-sv` repos are public: no host names, user names, SSH commands, private URLs or IP addresses in code, comments, docs or commit messages.
