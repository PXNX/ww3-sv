# Testing

Vitest covers pure logic only: rules, stores, helpers and static checks. Tests are colocated with
the code as `*.test.ts` (`vitest.config.ts` includes `src/**/*.test.ts`), run in a node environment
with a 30 s per-test timeout for the heavy suites. `~icons/*` imports are stubbed.

## Commands

```sh
bun --smol run test                      # everything (also compiles messages first)
bun --smol x vitest run src/lib/game/merge   # one folder
bun --smol x vitest run src/lib/stores/raidGame.test.ts
bun run test:watch                       # watch mode
```

Use `--smol` and a `timeout` on this host: several always-on services share its memory, and a
full suite can get large. Check `free -h` before a full run, and never run two full suites at
once.

## CI

`.github/workflows/test.yml` runs on every push to `main`, on every pull request and on demand.
It installs with `bun install --frozen-lockfile` (the bun package cache is restored from
`actions/cache`, keyed on `bun.lock`), compiles the messages and runs the suite in three
`--shard` jobs so the wall clock stays short. A red suite blocks nothing automatically, but
pushing is only done when it is green.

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

`bun --smol run check` runs `svelte-kit sync`, compiles messages and runs `svelte-check` over the
whole project. `bun run lint` checks formatting (`bun fmt --check`) and ESLint.
