# Testing

Vitest covers pure logic only: rules, stores, helpers and static checks. Tests are colocated with
the code as `*.test.ts` (`vitest.config.ts` includes `src/**/*.test.ts`), run in a node environment
with a 30 s per-test timeout for the heavy suites. `~icons/*` imports are stubbed.

## Commands

```sh
bun run verify                           # full check under one lock: sync, i18n, fmt, lint, docs, scripts, svelte-typecheck, tests
bun run verify --only=check,fmt          # selected steps plus their prerequisites
bun run check:docs                       # README/config/script-table consistency
bun run test:target src/lib/game/grove   # targeted tests; fails loudly if nothing matches
bun --smol run test                      # everything (also compiles messages first)
bun --smol x vitest run src/lib/game/merge   # one folder
bun --smol x vitest run src/lib/stores/raidGame.test.ts
bun run test:watch                       # watch mode
```

`bun run verify` is the preferred full check on this shared host: it takes a host-wide lock so
two heavy jobs never run at once, gives every step a timeout and kills the whole process group on
a timeout, saves each step's output under `<tmp>/ww3-sv-verify/<step>.log`, and treats an empty
`svelte-typecheck` result or a non-zero lint warning as a failure. Before `check`/`test` it guards
available memory from `/proc/meminfo` (2000 MiB for svelte-typecheck, 750 MiB for vitest); the
`--min-free-mb=<n>` override applies only to steps with a memory minimum (`0` disables it). Use
`--no-lock` only when you really want to bypass the lock, `--lock-wait=<seconds>` to change how
long it waits, and `--help` for usage.

`bun run test:target <file-or-directory>...` expands matching `*.test.ts` files, fails with a
clear error when an argument matches none, compiles messages if needed, and runs only those
files. Prefer it over an unchecked `vitest run <path>`, which can match nothing on a typo.

`bun run test:deploy --url=https://<host> [--paths=/,/play/steelarena] [--json]` checks a
deployed site's routes and the security headers declared in `vercel.json`; the URL is always
supplied explicitly.

`bun run test:bot` starts a throwaway Postgres (`postgres:17-alpine`) with podman or docker,
runs `cargo test --locked` in `bot/` with `TEST_DATABASE_URL` set, and removes the container, so
the DB-backed bot tests run locally instead of being skipped.

Use `--smol` and a `timeout` on this host: several always-on services share its memory, and a
full suite can get large. Check `free -h` before a full run, and never run two full suites at
once.

## Dev server and browser checks

The dev server lives at `http://localhost:3021` (`vite.config.ts` fixes the port with
`strictPort`). Before browser work, wait for it deterministically instead of guessing with
`sleep`:

```sh
bun run dev:ready                        # waits up to 30s for a real HTML page on port 3021
bun run dev:ready --path=/play/steelarena --wait=60
bun run dev:doctor                       # checks page + Paraglide module responses (stale plugin/ENOENT)
```

For layout checks across the project's standard viewports (320×568, 375×667, 667×375, 768×1024,
1024×768, 1280×800) use the CDP-driven audit script instead of manual measurements:

```sh
bun run audit:layout --routes=steelarena,grove             # subset, fast
bun run audit:layout --routes=all --json=/tmp/layout.json  # whole catalog
bun run audit:layout --routes=grove --strict               # also fail on tiny targets/offscreen controls
bun run audit:layout --routes=grove,firewall --locale=fa --strict  # RTL layout check
```

It starts its own headless Chromium, measures horizontal overflow, tap targets under 32 px,
off-screen controls and uncaught exceptions, and exits non-zero on load failures or overflow.
It needs the dev server running, marks tutorials as seen, and keeps its profile outside the repo.
Visual/canvas judgment still needs a human or an image-capable reviewer; the audit only proves
the geometry and runtime are sound. If the dev server keeps being stopped under host memory
pressure, build the static site with `bun run build:static` and point `bun run audit:layout
--url=http://localhost:<port>` at a plain static server over `build/` that maps `/play/<id>` to
`/play/<id>.html`; the production pages have the same layout and do not hold a Vite process open.

## CI

`.github/workflows/test.yml` runs on every push to `main`, on every pull request and on demand.
It installs with `bun install --frozen-lockfile` (the bun package cache is restored from
`actions/cache`, keyed on `bun.lock`), compiles the messages and runs the suite in three
`--shard` jobs so the wall clock stays short, plus a `checks` job that runs formatting, lint,
docs/script consistency, script type checks and svelte-typecheck. A red suite blocks nothing
automatically, but pushing is only done when it is green.

The Rust crates have their own pipeline: `.github/workflows/rust.yml` runs `cargo fmt --check`, `cargo test --locked`
and `cargo clippy --all-targets -- -D warnings` for `bot/`, `bot-rs/` and `services/botutil-rs/`
(matrix job, `Swatinem/rust-cache` for the cargo and target caches) whenever Rust code changes;
the bot job also starts a throwaway Postgres and passes it as `TEST_DATABASE_URL`, so its API
tests run against a real database. `.github/workflows/bot-image.yml` builds the bot's container
image.

## Writing tests that do not go stale

- Test files share their modules within a worker (`isolate: false`). A test that depends on the
  state of a module, such as the shared `localStore()`, calls `vi.resetModules()` and imports it
  again; see `hackers/homeServer.test.ts`. Undo every `vi.stubGlobal` in `afterEach`.
- Derive numbers from exported constants: `producerDef('tanker').baseCps`, `CARD_MS`,
  `scareKindsAt(difficulty)`, `maxConcurrent(d)`, `BOAT_CAPACITY`. A test that hard-codes a
  balance number breaks on every tuning pass.
- Anything time-dependent takes a fixed clock: `now: () => fixed`, or `newProfile(new Date(...))`.
  Otherwise the test fails when the day, season or DST rolls over.
- A seeded `Random` makes a game replayable: `createRandom(seed)`.
- Board helpers usually have a text form (`boardFromRows`, `parse(['1 1 .', …])`), which makes
  failures readable.
- When content grows (a new upgrade, achievement, building, level), the message-coverage test in
  that game's test file will list the missing keys - add the messages rather than deleting the
  check.

## Static checks

`bun run verify` runs the full sequence in one pass: `svelte-kit sync`, message compile,
`bun fmt --check`, `bun lint --no-script`, docs consistency, script type checking,
`svelte-typecheck` and `vitest`. `bun run check` runs only sync/compile/`svelte-typecheck`;
`bun run check:scripts` type-checks `scripts/` with `tsconfig.scripts.json`; `bun run lint` runs
Bun's built-in linter (it does not check formatting, so use `bun fmt --check` or `verify` for
that). The lint baseline is zero warnings: `verify` fails on any lint warning.
