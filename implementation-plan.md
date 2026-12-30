# Deep investigation and implementation plan: where results stopped

Date: 2026-12-30. Scope: the main thread, its historical subagent threads, the second-round
implementation subagents, and the current repository state at `85e2d927` plus this pass's changes.

## 1. Method

- Read the accumulated retrospective ([painpoints.md](painpoints.md)), the retained main-thread
  evidence ledger, the synthesis review and the remaining fix plan.
- Audited the 45 historical subagent threads, the 9 research/audit/implementation subagents from
  this retrospective pass, and the 7 implementation subagents launched for this round.
- Inspected the repository diff, ran the full Vitest suite, targeted suites per area, `bun fmt
--check`, `bun lint`, the docs consistency check, the layout audit, the dev-server doctor, and the
  Rust bot suite against a real throwaway Postgres container.
- No private hostnames, user names, credentials or private URLs are recorded here.

## 2. Where we and the subagents stopped finding results

### 2.1 Research and orchestration stops

| Stopping point                        | What happened                                                                                                                                                                                       | Root cause                                                                                                                                                                               | Recovery / fix                                                                                     |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Synthesis subagent                    | Two attempts ended with `Too many requests. Please try again later.`                                                                                                                                | Provider rate limiting                                                                                                                                                                   | Retried later; produced `synthesis-review.md` (310 lines)                                          |
| Fix-plan subagent                     | One attempt ended with `ECONNRESET: The socket connection was closed unexpectedly`                                                                                                                  | Network/provider reset                                                                                                                                                                   | Retried later; produced `fix-plan.md` (278 lines)                                                  |
| Main-thread ledger                    | Cancelled by a T3 server restart; resumed afterwards and completed                                                                                                                                  | Harness/process restart                                                                                                                                                                  | Resumed session wrote `main-thread.md` (52 KB)                                                     |
| Research notes                        | After a restart `/tmp/opencode/painpoints-research/` kept only `main-thread.md`; the other five notes disappeared                                                                                   | Temp-directory cleanup / restart                                                                                                                                                         | Summaries already captured in conversation; report still written; persistent-notes rule still open |
| Historical browser sweeps (4 threads) | All four ended with zero reports; two retry generations                                                                                                                                             | Port mismatch (3023 vs 3021), cold hydration 3.8–8.3 s, 15 s evaluate / 30 s navigate timeouts, boot splash, paired launches likely adding contention (inferred), no preview-tab cleanup | Not re-run by subagents; root fixes below                                                          |
| Historical desktop passes (17 runs)   | Only 8 final reports; wave 1 (six simultaneous agents) produced none; some became static-only; two first-wave runs missing from the first count                                                     | Shared dev server killed by another agent's `bun run check`, not allowed to restart, time pressure                                                                                       | Static fallbacks + lead re-check; now `dev:doctor` + `dev:ready` + `layout-audit`                  |
| Historical Claude audits              | 3 threads / 4 five-hour limit stops (game UI ×2, shell UI ×1, performance ×1); several skipped full checks; Pop's svelte-check not rerun; Raid partial coverage                                     | Provider limits + "one check run" instructions                                                                                                                                           | Parent re-ran full checks; reports marked partial                                                  |
| Browser subagents                     | Preview tabs vanished ~9× in one session; some pages only static-reviewed; one hit `Subagent depth limit reached (1)` four times; a mixed valid+missing test path silently ignored the missing path | Shared browser/server infra; harness depth limit; Vitest filter semantics                                                                                                                | `layout-audit` deterministic CDP; `test:target` fails on zero matches                              |
| Visual/perf subagents                 | Idle-loop, gradient, Raid and gift agents were not allowed to run browser/visual checks; `svelte-check`/build skipped                                                                               | Shared-host memory rules and task constraints                                                                                                                                            | Lead ran targeted tests + layout audit; visual states still need a browser pass                    |

### 2.2 Stops in this implementation round

1. **Bot DB tests were skipped by the subagent** because `TEST_DATABASE_URL` and a local `psql` were
   missing. Implemented `scripts/test-bot-db.ts` (`bun run test:bot`), which starts a throwaway
   `postgres:17-alpine` container with podman/docker, runs `cargo test --locked` with
   `TEST_DATABASE_URL`, and removes the container. First real run: **81 passed, 1 failed**.
   - Failure: `giftedLooks` returned unaddressed ("anyone") gifts to every user, so parallel tests
     and real accounts saw other people's link-only gifts. Fixed `pending_look_gifts` to list only
     gifts addressed to the current user (`to_user = $1`); link-only gifts remain claimable by code.
     Re-run: **82 passed, 0 failed** including all DB-backed tests.
2. **`svelte-check` still stops under host memory pressure.** All diagnostics and
   `--diagnostic-sources svelte` alone were killed by `SIGTERM` after ~31–45 s when available memory
   was 1.4–3.4 GiB (earlyoom prefers svelte-check/Bun/node processes). Running the real Node binary
   with `NODE_OPTIONS=--max-old-space-size=2048` also ended in `SIGTERM` from its TypeScript child.
   The host-side memory guard in `verify.ts` fails fast below 2000 MiB (check) / 750 MiB (tests)
   instead of producing a misleading exit code. Local evidence: all changed `.svelte` files compile
   with `svelte/compiler`, Vitest is green, and the CI `checks` job runs `svelte-check` in clean CI
   memory.
3. **Repeated navigation in the dev-server layout audit stopped finding pages.** With a shared Vite
   dev server, the second viewport of `/play/popthebubble` failed loading a dynamically imported
   module (`nodes/1.js` or `squadDev.ts`) after the first viewport passed; a fresh single check
   passed. This was a Vite reload/optimize race, not a page bug. Fixed `scripts/layout-audit.ts` to
   fail fast on captured runtime exceptions and retry a failed navigation once; re-tested
   popthebubble at 390×844 + 1280×800 in Farsi (both pass).
4. **Background dev server can be killed mid-audit** (observed exit 143 under host memory/reaper
   pressure). Workaround: start `bun run dev`, wait with `dev:ready`, run the audit, and kill the
   process group in one shell command with a trap; `dev:doctor` reports an unhealthy/stale server.
5. **Persian agent stopped at whitespace-only mandate.** It fixed 39 messages and added quality
   checks, but left mixed-English fragments and broader ZWNJ gaps. We fixed
   `result_tip_shooter`, `result_tip_tactics` and `alignment_prompt_gift`, and added a regression
   assertion; remaining ZWNJ compounds/translations are listed below.
6. **Client gift agent left product/copy decisions open.** No new message keys were added (existing
   copy is reused) and claimed gifts persist per-device (`career:gift-codes`). With the bot's
   `owned` now returning only purchased SKU strings, a gift claimed on one device is not
   automatically unlocked on another. Cross-device ownership needs a product/backend decision.
7. **Idle-loop, gradient, Raid and gift changes were not browser-verified by their agents.** They
   ran targeted unit tests only (idle 184 tests, gradients 181, Raid 131, gift 72). We ran
   `layout-audit` in Farsi on home/grove/firewall/raid/steelarena/popthebubble (geometry/overflow),
   but rAF frame counts, canvas pixels and two-client Raid behavior still need a visual/manual pass.
8. **Large audio assets remain blocked** because no `ffmpeg`/audio converter exists on the host
   (`magick` exists for PNGs); only PNG optimization is feasible.
9. **`svelte-check` does not type-check `scripts/*.ts`** because `tsconfig.json` includes only `src`
   and `vite.config.ts`; new scripts are only covered by Bun lint/format and their own tests.

### 2.3 Root causes

- **Shared, constrained environment:** one small host with ~2–3 GiB free RAM and earlyoom; one
  shared fixed-port dev server; temporary directories cleaned on restart; no local Postgres CLI or
  audio converter.
- **Provider/orchestration fragility:** rate limits, connection resets and server restarts cancel
  in-flight agents; shared checkouts allow cross-agent file collisions and duplicate runs.
- **Tooling blind spots:** port registry mismatch (3023 vs 3021), Vite reload/hydration races,
  stale Paraglide plugin, no deterministic idle/rAF audit, no DB test harness, no docs consistency
  check, scripts outside type-checking.
- **Task instructions:** broad scopes, "one svelte-check run" limits, forbidding servers/browser
  checks, no incremental checkpoints/notes persistence.

## 3. Implementation plan and status

### Completed in this pass

| ID   | Fix                                                                                                                                                                                                                                                                                                                 | Files / verification                                                                                  |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| P0-1 | **Raid co-op gaps:** mirror wave-cleared/vote-result events, keeper-leave outbox drain, mirror jammer helmet, sandstorms catching mates, skill knockback on mirrors, hit-lag extrapolation; results-join regression                                                                                                 | `src/lib/game/raid/**`, `src/lib/stores/raidGame.svelte.ts`, tests; 131 Raid tests passed             |
| P0-2 | **Bot contract:** `me.owned` returns purchased cosmetic SKU strings; `gift_look`/`claim_gift` implemented with validation, collision-retry codes, atomic claims, links, start-param parsing; **pending gifts only for addressed user**                                                                              | `bot/src/main.rs`, `bot/src/tests.rs`; `bun run test:bot` **82 passed** against Postgres 17 container |
| P0-3 | **Client gift claim flow:** `claimGift` parses/returns typed results, maps part/value to `GIFT_LOOKS`, persists gift code, surfaces notices, pending gift list + Claim buttons in `AvatarEditor`, mock endpoints                                                                                                    | 8 files; 72 tests passed                                                                              |
| P0-4 | **Idle canvas loops:** resting loops/visibility/IntersectionObserver/static draw for SliderBoard, ShuffleBoard, Maginot, BeachheadIsland, WarRoomMap, FleetHuntFx, RaidWeaponDemo, BeachheadPortrait, FalklandsSea, RedSquareFinale                                                                                 | 10 files; 184 tests passed; Svelte compiler all ok                                                    |
| P0-5 | **Per-frame gradient cache:** context-bound `cachedGradient` helper + bounded cache; applied to Suez, Recon, Run Comrade, Whack, Venezuela, Grain constant gradients                                                                                                                                                | `src/lib/game/gradients.ts`; 181 tests passed                                                         |
| P0-6 | **Persian quality + docs:** 39 fa messages fixed (ZWNJ/spacing), 3 leftover mixed-English strings fixed, deterministic ZWNJ/coverage tests, `docs/page-links.md` updated to 66 modes with missing modes/counts                                                                                                      | `messages/fa.json`, `src/lib/messages.test.ts`, `docs/page-links.md`; 28→ messages tests pass         |
| P0-7 | **Changelog preservation:** raw splice replaces/inserts only target day, keeps untouched blocks byte-identical; 13 temp-git CLI integration tests                                                                                                                                                                   | `src/lib/changelog.ts`, `src/lib/changelog.test.ts`, `src/lib/changelog-cli.test.ts`; 32 tests pass   |
| P0-8 | **Deterministic tooling:** `check-docs` now fails on missing page-link routes; added `dev-doctor`, `test-bot-db`, `verify` docs step/validations/memory guard, `layout-audit` locale/retry/CDP timeouts, `test-target` outside-repo guard; README/AGENTS/testing/changelog docs synced                              | 14 scripts/doc files; `verify --only=fmt,lint,docs` passed                                            |
| P0-9 | **Verification:** full Vitest suite **401 files / 5,486 tests passed**; `bun fmt --check` clean; `bun lint --no-script` **0 problems in 1107 files**; `check-docs` passed (66 modes/routes); all changed `.svelte` compile with `svelte/compiler`; `dev-doctor` healthy; Farsi layout audit passed on tested routes | detailed below                                                                                        |

### Remaining plan

| ID   | Priority | Fix                                                                                                                                                                                           | Acceptance criteria                                                         |
| ---- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| P1-1 | P0       | **Clean svelte-check result:** run `bun run verify --only=check` in a free-memory window or rely on pushed CI `checks`; keep `verify` failing fast below memory threshold                     | `svelte-check found 0 errors and 0 warnings` logged (CI or local)           |
| P1-2 | P0       | **Cross-device gift ownership:** decide whether bot `me.owned` includes claimed gift looks (mapped SKU/ownedGifts) or client syncs claimed codes; add bot+client contract tests               | Claiming on device A unlocks on device B; no claimed gift listed as pending |
| P1-3 | P1       | **Browser visual/rAF pass:** verify idle loops actually stop frame work (pause/over/off-screen), Raid two-client behavior, gift UI states, gradient pixel parity, Farsi RTL on full route set | `layout-audit` + manual/scripted rAF/screenshot evidence recorded           |
| P1-4 | P1       | **Gift UI copy:** add dedicated message keys for pending-gift heading/sender/unsupported-look in all six locales instead of reusing generic shop strings                                      | Six locales key parity + messages tests pass                                |
| P1-5 | P1       | **Broader Persian cleanup:** remaining ZWNJ compounds (`قوی‌تر`, `تراشه‌هایمان`, `پرونده‌ای`, `پاک‌سازی`, …) and mixed translations                                                           | Curated fixes + tests; no regressions                                       |
| P1-6 | P1       | **Scripts type-check:** add `tsconfig.scripts.json` or include scripts with Bun/Node types in a check; catch script type errors in `verify`                                                   | `bun x tsc --noEmit -p tsconfig.scripts.json` in verify/CI                  |
| P1-7 | P1       | **Generated page-links / docs consistency in CI:** add a generator script or keep `check:docs` in CI checks (already in verify default)                                                       | Docs drift fails CI                                                         |
| P1-8 | P2       | **Assets:** lossless PNG optimization with available `magick`; audio re-encode deferred until converter exists                                                                                | Asset sizes reduced; visual/audio checks pass                               |
| P1-9 | P2       | **Agent infrastructure:** persistent notes directory outside `/tmp`, worktree/lease protocol for parallel agents, retry/backoff for rate-limited subagents                                    | No note loss on restart; no shared-server/port collisions                   |

## 4. Verification results

- `bun fmt --check`: **all 1,713 files formatted** (after adding plan doc: expected 1,714+).
- `bun lint --no-script`: **0 problems in 1,107 files**.
- `bun scripts/check-docs.ts`: **passed (66 modes, 66 routes)**; no stale page-links warning.
- `timeout 180 bun --smol scripts/test-bot-db.ts`: **82 passed, 0 failed** including DB-backed gift
  and owned-looks tests against `postgres:17-alpine`.
- Targeted suites (maxWorkers=1): Raid **131 passed**, idle-loop/game-store suites **184 passed**,
  gradients **181 passed**, gift client **72 passed**, messages **28+ passed**, changelog **32
  passed**, and a combined targeted run **167 passed**.
- Full Vitest: **401 test files / 5,486 tests passed** (`--maxWorkers=2`, ~69 s).
- `bun scripts/verify.ts --only=fmt,lint,docs --no-lock`: PASS.
- Browser/dev checks: `dev-doctor` healthy; `layout-audit --locale=fa --strict` on home/grove/
  firewall/raid/steelarena/popthebubble passed except a dev-server reload race that was fixed with
  fail-fast + retry and re-verified on popthebubble (390×844 + 1280×800 both pass).
- **Blocked:** local `svelte-check` is killed by SIGTERM under shared-host memory pressure
  (`--diagnostic-sources svelte`, standalone Bun, and real Node with a 2048 MiB heap cap all
  failed); the pushed CI `checks` job is the verification path. Audio asset re-encoding has no
  host converter.

## 5. How to avoid stopping again (for future subagents)

1. Read this plan and the relevant source first; edit only owned files; never commit or push unless
   the lead asks.
2. Use `bun run test:target <paths>` (fails loudly on zero matches) or targeted Vitest with
   `--maxWorkers=1`; use `bun run test:bot` when Rust DB tests are needed.
3. Use `bun run dev` + `bun run dev:ready` + `bun run dev:doctor`; use `bun run audit:layout
--locale=fa --strict` for geometry/RTL; run `bun run layout` in a short combined shell command
   with a cleanup trap on shared hosts.
4. If a check is killed by SIGTERM, treat it as unverified and report the exact failure; do not
   claim a pass from empty output. Retry once if it was a transient dev-server reload.
5. Save research/implementation notes to a stable workspace path after each batch so a host
   restart cannot lose them; include exact file paths, commands, results and remaining gaps.
6. When a provider limit or network reset stops a subagent, retry the same session with the current
   repo state; partial notes should make resumption cheap.
7. Do not stop at a skipped test, missing browser tool or missing message key: report it explicitly
   and hand the lead the exact command or decision needed, as done for DB tests above.
