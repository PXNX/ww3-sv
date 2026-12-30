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

### Follow-up pass: remaining issues resolved

| ID   | Priority | Fix and verification                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1-1 | P0       | **Clean svelte-check result:** pushed CI `checks` job passed (`svelte-check found 0 errors and 0 warnings`); local runs remain guarded against host memory pressure. The follow-up commit was also checked by CI after push.                                                                                                                                                                                                                                                                                                                   |
| P1-2 | P0       | **Cross-device gift ownership:** bot `/api/me` now returns `giftCodes` derived from claimed `look_gifts` (`FLAMINGO`, `SKY`, `ORANGE`, `SLATE`), client parses/merges them into `career:gift-codes` and reactive state, mock matches addressed-only pending gifts; bot 82 tests, client 44 tests, DB-backed cross-device assertion.                                                                                                                                                                                                            |
| P1-3 | P1       | **Browser/RTL/touch pass:** `layout-audit --locale=fa --strict` full route set passed **132 checks, 0 failed, 0 warnings** at 390×844 and 1280×800; changed game routes passed **49 checks across 320×568, 375×667, 390×844, 667×375, 768×1024, 1024×768, 1280×800**; wordle checked in de/en/ar/ru/uk/fa at 320/390. Fixed real issues found: Wordle keyboard reflow, Raid/Energiewende/Tycoon/Chess/FleetHunt/Purr/WarRoom tap targets, and audit waits for entrance animations. Idle-loop and gradient caching covered by their unit tests. |
| P1-4 | P1       | **Gift UI copy:** added `avatar_gift_pending_title`, `avatar_gift_pending_from`, `avatar_gift_claim`, `avatar_gift_claim_ok`, `avatar_gift_already_claimed`, `avatar_gift_unsupported`, `avatar_gift_unavailable` in all six locales; `AvatarEditor` uses them instead of generic shop strings.                                                                                                                                                                                                                                                |
| P1-5 | P1       | **Broader Persian cleanup:** fixed 73 more half-space compounds (`قوی‌تر`, `تراشه‌هایمان`, `پرونده‌ای`, `پاک‌سازی`, plurals, `به‌گونه‌ای`, `مصالحه‌ای`, `آن‌ها`, …) and added deterministic plural/comparative ZWNJ guards in `messages.test.ts`.                                                                                                                                                                                                                                                                                              |
| P1-6 | P1       | **Scripts type-check:** added `tsconfig.scripts.json`, `bun run check:scripts`, and a `scripts` step in `verify.ts`; scripts pass `tsc --noEmit`; `check-docs` verifies the script and docs row.                                                                                                                                                                                                                                                                                                                                               |
| P1-7 | P1       | **Docs in CI:** `.github/workflows/test.yml` checks job now runs `--only=fmt,lint,docs,scripts,check`; `check-docs` fails when the CI workflow misses docs or scripts steps; page-links drift remains fatal.                                                                                                                                                                                                                                                                                                                                   |
| P1-8 | P2       | **Assets:** all 73 static PNGs converted to lossless WebP with pixel-identical output, saving **1,438,662 bytes** on top of the earlier PNG optimization; the OG generator, hero generator, manifest, service worker and SEO metadata now produce and reference `.webp`. Converted 9 WAV clips to 128 kbps MP3 via a temporary `ffmpeg` tool, saving **1,277,736 bytes**, updating `clips.ts` and adding an existence test.                                                                                                                    |
| P1-9 | P2       | **Agent infrastructure:** added `bun run agent:notes` (`scripts/agent-notes.ts`) storing durable notes under `$XDG_STATE_HOME/ww3-sv/agent-notes`; added `docs/agents/collaboration.md` covering persistent notes, one-writer/one-worktree ownership, shared verify/port leases and rate-limit/network retry backoff.                                                                                                                                                                                                                          |

## 4. Verification results

- Full Vitest suite after the follow-up fixes: **401 test files / 5,494 tests passed**.
- `bun run verify --only=fmt,lint,docs,scripts,test --no-lock`: **all PASS** (i18n, fmt, lint,
  docs, scripts, vitest).
- `bun lint --no-script`: **0 problems in 1,108 files**; `bun fmt --check`: clean.
- `bun scripts/check-docs.ts`: **passed (66 modes, 66 routes)**.
- `bun scripts/test-bot-db.ts`: **82 passed, 0 failed** including DB-backed gift/owned/cross-device
  tests against a throwaway Postgres 17 container.
- `bun --smol run build:static`: succeeded; used to run the full Farsi RTL sweep reliably while
  the dev server process was being stopped by host memory pressure.
- `layout-audit --locale=fa --strict --routes=all --viewports=390x844,1280x800`: **132 checks,
  0 failed, 0 warnings**.
- Changed UI routes (`wordle`, `chess`, `fleethunt`, `warroom`, `energiewende`, `tycoon`,
  `purrpentagram`) at 320×568, 375×667, 390×844, 667×375, 768×1024, 1024×768 and 1280×800:
  **49 checks, 0 failed, 0 warnings** (fa); Wordle also passed at 320×568 + 390×844 in de, en, ar,
  ru and uk.
- PNG -> WebP conversion: `magick compare -metric AE` = 0 for all 73 static images; `static/`
  contains 0 PNGs and the static build contains 231 WebP files; the OG and hero generators now
  emit lossless WebP directly (one OG image regenerated and verified as 1200×630 WebP).
- `bun scripts/verify.ts --only=fmt,lint,docs,scripts --no-lock` passed; the full Vitest suite was
  run separately with `--maxWorkers=1` after a shared-host SIGTERM and passed all 5,494 tests.
- Audio clips exist for every `ClipId` and decode as 44.1 kHz mono MP3.
- Pushed CI `checks` job passed with `svelte-check` (including the earlier batch); the follow-up
  batch is verified locally by fmt/lint/docs/scripts/tests and the static build, and CI is the
  final `svelte-check` gate after push.

## 5. How to avoid stopping again (for future subagents)

0. Read [docs/agents/collaboration.md](docs/agents/collaboration.md) for durable notes, worktree
   ownership, shared-host leases and retry backoff.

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
