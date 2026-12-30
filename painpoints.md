# Pain points and subagent struggles

Deep-research retrospective of the World War 3 agent work, 2026-12-20 → 2026-12-30. This
supersedes the first draft committed as `e186cd26`; several claims in that draft were corrected by
the evidence audit (see "Corrections to the first draft" below).

Companion docs: [implementation-plan.md](implementation-plan.md) (deep investigation of where
results stopped and the remaining fix plan), [AGENTS.md](AGENTS.md),
[docs/agents/testing.md](docs/agents/testing.md),
[docs/agents/changelog.md](docs/agents/changelog.md), [docs/agents/i18n.md](docs/agents/i18n.md),
[docs/agents/ui-and-motion.md](docs/agents/ui-and-motion.md).

## Scope, sources and method

**What is covered**

- The main T3 Code thread (`Steel Arena landscape HUD space`): runs 1–37 and its continuation into
  runs 38–40+ (this retrospective and the tooling fixes made while writing it). Runs 1–37 hold
  **1,914 activity items** at positions 0–1913, timestamped **2026-12-20 16:42:53 UTC** through
  **2026-12-30 00:51:59 UTC**.
- **45 subagent threads** spawned from three sibling parent threads (`Squad multiplayer fixes`,
  `Steel Arena and Pop the Bubble`, `Expand Game Modes and Screens`): **9 Claude-backed** and **36
  OpenCode-backed** threads. (The first draft counted 43; the deeper audit found two missed
  first-wave desktop threads.)
- Git history, current source tree, scripts, CI workflows and docs at the time of writing.
- External best-practice research on multi-agent orchestration, UI verification, dev-server
  hygiene, deterministic tests, changelog tooling and memory-constrained hosts (see Appendix B).

**Evidence standard**

- `verified` = read directly in thread activity, subagent transcripts, commits, or current files.
- `reported` = stated by a subagent or in a thread report; may be stale or incomplete.
- `inferred` / `unverified` = explicitly marked; not promoted to fact.
- Positions (`p1815`) are T3 activity positions; quotes are verbatim with local host names/URLs
  elided and service names redacted in brackets. Public-repo hygiene applies: no private
  hostnames, usernames, SSH details or secrets. Numbers marked `[follow-up]` come from commands
  run during later follow-up sessions (the retrospective pass) rather than the retained main-thread
  ledger; they are recorded with their commands/logs where relevant.

**Limitations**

- Activity timestamps in runs 24 and 37 are flush/end-of-run timestamps rather than per-call wall
  clock; some preview-failure counts are minimums because dynamic-tool payloads were truncated.
- Not every subagent thread was read line-by-line; a few subagent reports are known only from
  their final summaries and caveats.
- Visual/canvas judgment remains a human or image-capable-model responsibility; the automated
  scripts added here prove geometry, loadability and runtime health, not aesthetic quality.

### Corrections to the first draft

1. **Dates/counts:** the thread starts 2026-12-20 16:42 UTC, not 2026-12-21, and runs 1–37 have
   1,914 items, not ~1,856. Position/run numbers and final handoff figures differed: the p1507
   handoff says **95 selected / 813 omitted**, not 94/814; three compactions succeeded and three
   failed.
2. **Missing interruptions:** the draft missed the run 24 provider interrupt (p1096, "Stopped by
   the provider" during the 65-game sweep) and the run 27 server restart (p1282, cancelled mid
   Steel Arena overhaul).
3. **"No resize tool / text-only" was not true for the whole thread.** Claude-backed runs could
   view images (p398, p410, p1366) and used `preview_resize` (p29, p92, p1455, p1299). Only the
   later OpenCode/Code Mode runs lacked resize (p1541) and relied on DOM/store measurements.
4. **Capability changes, port mismatch and preview failures:** the repo config port is 3021, but
   the dev-server helper launched 3023 in some runs (p1127, p1289–1290) and a leftover Vite lock
   appeared (p206/p209). Preview automation failed at least 27 times (15 s navigate/evaluate
   timeouts, CDP "target navigated or closed", invalid selector, `ERR_FAILED`).
5. **Steel Arena fixture:** the "random crate" explanation was the first guess and was wrong; the
   real cause was gun cooldown/timing (~560 ms vs a 500 ms window), fixed by setting
   `state.player.cooldownMs = 0` (p1293–1298). It was one incident, not two, and the window was
   not extended.
6. **Pop the Bubble fixture:** the test neutralised the new spawn shield in the fixture
   (`b.state.boosts.shield = 0`, p1355/p1358); it did not wait the shield out, and no shield-rule
   test was added. The added tests were for power-ups and firewalls.
7. **Boxfight guest claims:** the main thread only evidenced the logged-out charcoal-boxer
   rendering (`9daeb700`, p1233–1254). Guest input-sequence reset / missing sound/effects claims
   were not evidenced as bugs; guest slow-mo was explicitly checked and "looks fine" (p1172).
8. **"groming" was clarified** by the user in run 2 (p109–p110: Silicon Grove, shared world) and
   re-inferred in run 27 only because the clarification was lost (p1119–1120).
9. **Changelog details:** `86c9dd1f` (not `723677f1`) stripped the 811 blank lines after
   `56ff07cc`; `9e689aff` extended the summary and added a region bullet, it was not a
   duplicate-summary removal; the "piped through head" incident was
   `bun scripts/changelog.ts --help 2>&1 | head -10` running the real script because `--help` was
   unhandled, leaving 5 commits ahead.
10. **Lint baseline:** 25 warnings initially, 22 after cleaning three Steel Arena warnings in
    `9cb29457`; the remaining 22 were fixed in `8a1dfbe4` and the baseline is now zero.
11. **svelte-check OOM:** no transcript evidence that svelte-check itself was OOM-killed; it was
    killed by 300 s/115 s timeouts while the provider session was OOM-killed at p1459/p1505. A
    later local verification run of `verify` was terminated by SIGTERM under host memory pressure;
    `verify.ts` now reports the signal explicitly.
12. **Subagent counts:** 45 total (9 Claude + 36 OpenCode), 17 desktop-pass runs; 21 OpenCode
    threads produced final reports, 15 did not. The first draft's 43/13 numbers were incomplete.
13. **SpannerCG noise:** the unrelated files observed for the Grove render query were
    whack/curling/falklands/flamingo/juice symbols (p1592), not `grain/drawScene.ts`.
14. **Grove line counts and `data-playfield` gap:** Grove page/store grew after the streak/region
    work (2,073/1,019 lines at audit time); six routes lacked `data-playfield` (not eight) and all
    six were fixed in `1c07a638`.
15. **Clarification:** "This thread never delegated" was true through p1913; run 40 launched six
    subagent research items for this retrospective (p1957–1962).

---

## Summary of pain points

| ID  | Pain point                                                                              |    Severity | Main consequence                                                                   | Current status                                                                  |
| --- | --------------------------------------------------------------------------------------- | ----------: | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| P1  | Provider rate limits / 5-hour caps / OOM kills / restarts interrupt mid-edit work       |        High | Repeated resume and re-verification cycles; lost context; uncommitted work at risk | Partial — `verify.ts` + resume checks; provider limits remain                   |
| P2  | Shared dev server, port confusion, HMR reloads and stale Paraglide plugin               |        High | Blank pages, wiped dev state, subagents unable to verify visually                  | Partial — `dev-ready.ts`, i18n stamp, docs; stale plugin/port registry open     |
| P3  | Browser/visual verification tooling fragility and capability differences                |        High | 27+ automation failures, iframe/state workarounds, unverified canvas/looks         | Partial — CDP `layout-audit.ts` + preflight; preview tooling gaps remain        |
| P4  | Driving games through synthetic input is unreliable                                     | Medium-High | Play-tests fell back to direct store calls; weaker input-path coverage             | Partial — Grove interact priority fixed/tested; debug hooks still thin          |
| P5  | Co-op shared-world correctness traps                                                    |        High | Solo harvest cancelled with bogus banner; host pause froze mates; naming/copy gaps | Partial — identity + pause/copy + focus fixed; Raid co-op gaps open             |
| P6  | Heavy checks, shared-host memory pressure, lint/type baseline noise                     |        High | svelte-check timeouts/SIGTERM, OOM-killed sessions, `bun lint` warnings            | Partial — lock/timeouts/incremental/lint-zero/CI checks; host RAM still tight   |
| P7  | Brittle test fixtures and incomplete deterministic test hooks                           |      Medium | Random/timing-dependent failures, wrong diagnoses, miss-module tests               | Partial — fixtures/cases fixed; more hooks/tests needed                         |
| P8  | Changelog script/formatter fight and side-effect hazards                                |      Medium | ~33 formatter-only commits, ~800-line diffs, stacked summaries, lost push          | Mostly fixed — formatter/summary/push/help fixed; script integration tests open |
| P9  | i18n message compilation churn and stale Paraglide plugin                               |      Medium | 11,700 generated files rewritten per check/test/run; dev reloads                   | Partial — compile stamp added; stale-plugin lifecycle open                      |
| P10 | Deployment/backend drift and stale running image                                        |        High | Squad joins failed against a 2-day-old image; local repro needed host allowances   | Partial — documented/pull fix; no automated image/health gate in repo           |
| P11 | Subagent orchestration in one shared checkout/dev server                                |        High | Duplicate/incomplete threads, collisions, verification debt, no browser checks     | Partial — docs/scripts added; worktree/dev-server lease protocol open           |
| P12 | Documentation drift and baseline contradictions                                         |  Low-Medium | Wrong mode counts, lint description, stale open items                              | Mostly fixed — README/AGENTS/testing; `docs/page-links.md` count open           |
| P13 | Agent harness sandbox quirks and tool noise                                             |  Low-Medium | Failed scripts, misleading errors, noisy SpannerCG results, lost clarifications    | Partial — documented; harness-side fixes open                                   |
| P14 | The retrospective research run itself hit provider limits, restarts and memory pressure |  Low-Medium | Subagent notes/syntheses lost or rate-limited; final svelte-check blocked          | Documented below; verification pending in free memory                           |

---

## Part 1 — Main-thread pain points

### P1. Provider, host and interruption fragility — High — Partial

**What happened**

The main thread was interrupted eight times; every resume started with a "survival probe"
(`git status`, check what applied, rerun interrupted checks):

| #   | Position / run    | UTC time               | Event                                                                                                | Interrupted work / aftermath                                                             |
| --- | ----------------- | ---------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1   | p1096 / r24       | 2026-12-21 02:04:40    | `Interrupted — Stopped by the provider` after a 400 s test run                                       | 65-game sweep; 3 HUD fixes uncommitted; reran suite in r25                               |
| 2   | p1282 / r27       | 2026-12-21 22:27:51    | Server restarted; provider work cancelled                                                            | Mid Steel Arena overhaul; scratchpad/dev server/browser state gone; edits survived once  |
| 3   | p1389 / r28       | 2026-12-21 22:40:16    | `Claude API rate limit reached. Try again later.`                                                    | Pop the Bubble visual pass; crown/pause fixes identified but uncommitted                 |
| 4   | p1459 / r30       | 2026-12-22 19:26:29    | `Killed: out of memory.`                                                                             | Purr Pentagram mid-visual pass; background check + preview call died                     |
| 5   | p1462/p1464 / r31 | 2026-12-22 21:02:33    | Compaction failed: `You've hit your 5-hour limit · resets 12am (UTC)`                                | `/compact` could not complete; context handoff waited for `Continue where you left off.` |
| 6   | p1505 / r33       | 2026-12-23 00:04:07    | `Killed: out of memory.` (after a 115 s svelte-check produced no output)                             | Purr work uncommitted: 18 files, 1,281 insertions / 243 deletions; handoff 95/813        |
| 7   | p1724–p1727 / r32 | 2026-12-23 08:12:03–07 | 5-hour limit + rate limit                                                                            | User's "Continue" turn could not run; resumed 2 h 8 m later                              |
| 8   | p1808 / r37       | 2026-12-30 00:51:49    | `Too many requests. Please try again later.`; provider recovered errors recurred p1917, p1947, p1967 | Retrospective writing interrupted; later runs retried                                    |

- **Compactions/handoffs:** 6 compaction items (3 succeeded at p1197/p1335/p1392; 3 failed at
  p1462/p1504/p1724), 4 handoffs: 87/628 selected/omitted (p1109), 95/813 (p1507), 79/56 (p1722),
  3/0 (p1729). Context handoff still lost specifics that had to be re-read (e.g. "groming"
  clarification; several draft inaccuracies).
- **Host contention:** p1445 reasoning: "The machine's load average is around 300, and [an
  unrelated service] is using close to 990% CPU." A check was terminated by SIGTERM p1444; a
  300 s `svelte-check` budget and later a 115 s run produced no output p1446/p1495/p1499. Clean
  solo runs took 44, 59, 68 and 124 s in the retained ledger (p1498/p1514/p1714/p1787); follow-up
  runs took ~31–45 s before being killed by SIGTERM under low memory `[follow-up]`. Session OOM
  kills occurred while background checks ran.
- **Memory readings varied:** `free -h` in the thread showed ~13 GiB total; later runs in this
  work operated with ~9 GiB total and 1.4–3.7 GiB available, so SIGTERM/OOM risk is live.
- Every resume cost a `git status`/diff + rerun cycle; an interrupted type check was explicitly
  not counted as passed.

**What this pass changed**

- `scripts/verify.ts` (`27f6b0c3`, `c7be461e`, `c94639ea`): host-wide lock file with stale-PID
  detection (a lock file under the system temporary directory), per-step timeouts with full process-group termination
  (SIGTERM then SIGKILL), logs under `<tmp>/ww3-sv-verify/<step>.log`, explicit signal reporting
  (`killed by SIGTERM`), empty-summary/no-result validation for svelte-check/vitest/lint, and
  `svelte-check --incremental`.
- `bun run verify --only=fmt,lint,check` verified once clean (37.6 s) `[follow-up]`; `--only=fmt,lint`
  verified after the lint clean-up `[follow-up]`. A later full run was killed by host SIGTERM;
  the script reported the signal instead of a bare null exit code. **Latest UI edits still await a
  clean standalone svelte-check run in free memory.**

**Ideas to fix in detail**

1. Add a **resume probe script** (or first step in `verify.ts`) that prints git status, untracked
   work, stale locks/processes and whether the dev server is listening before edits continue.
2. Make provider failures cheaper: commit per feature before long visual/check passes; never
   leave a background type check without a lock; persist partial subagent results to disk as they
   are produced so an interruption does not lose 100+ items of context.
3. Add a **memory preflight** to `verify.ts` that prints available MiB before each heavy step and
   warns/waits when below a threshold.
4. Split large passes (65-game sweep, multi-game overhauls) into checkpointed chunks that can be
   resumed from files rather than from conversation memory.

**Acceptance criteria**

- After any interruption, the repo state and interrupted checks are recoverable in under a minute
  from the resume probe + locked verify logs.
- `verify` never reports success for a killed/timed-out/empty check; SIGTERM is distinguishable
  from a type error.
- No heavy check runs concurrently on the checkout (second caller waits or exits clearly).

---

### P2. Shared dev server, ports, HMR and stale Paraglide plugin — High — Partial

**What happened**

- **Port confusion:** `vite.config.ts` fixes port 3021 with `strictPort` and the host rules say to
  use it, but the dev-server helper launched the project on port 3023 in some runs (p1127,
  p1289–1290), while later manual starts used 3021 (p1537, p1769). A leftover Vite process held a
  command lock with its PID reported (p206/p209). Starting `vite dev` without `--host` bound
  IPv6 loopback only (`[::1]`) and made `http://localhost:3021` unreachable from the fetch/curl
  resolution in this session; `bun run dev` (which passes `--host`) bound wildcard and worked.
- **Blank pages on regeneration:** after message compilation or a check run, Vite re-served
  thousands of recompiled message modules; p1364: "Blank only because the dev server is re-serving
  thousands of recompiled message modules. Retrying now that it has warmed up."
- **Wiped in-memory dev state:** p1240: "The app reloaded because the type check regenerated the
  i18n files, which emptied the dev squad." HMR also caused `ReferenceError: squadLinkOf is not
defined` (p302).
- **Slow cold starts:** first route loads timed out at 15 s preview navigation (p1056/p1080 etc.);
  first `dev-ready` check in this pass took ~9–17 s on a cold server; `__ww3_grove` was initially
  undefined and appeared after polling.
- **Stale Paraglide dev-server plugin blocked subagents:** a long-running server held an old
  Paraglide version in memory; editing messages threw `ENOENT … track-message-call.js` and showed
  a Vite error overlay (no game) even though the route returned 200. A second report: "runs 2.x
  code against the 3.5.1 package on disk, missing one runtime file". Subagents were forbidden to
  restart the server, so they could not verify visually.
- **Shared host contention:** one agent running `bun run check` took down port 3021 mid-pass for a
  desktop-pass subagent; another pass found the server already dead and could not restart it.

**What this pass changed**

- `scripts/dev-ready.ts` (`27f6b0c3`): polls a URL until it returns real HTML (content-type,
  minimum body, no Vite error text) and reports the last failure; tested cold (~16.6 s) and warm
  (0.0 s). Supports `--base`, `--path`, `--wait`.
- `scripts/i18n-compile.ts` + package script (`3308dcbe`): hashes `messages/*.json`,
  `project.inlang/settings.json` and the pinned Paraglide version; skips regeneration when output
  exists and inputs match; `--force` rebuilds. Verified compile → skip → force cycle.
- `.gitignore` ignores `/.svelte-check`; docs/AGENTS say start `bun run dev` and wait with
  `bun run dev:ready`.
- CI `checks` job (`27f6b0c3`) and Vercel `bun fmt --check` (`27f6b0c3`) reduce check/deploy drift.

**Ideas to fix in detail**

1. **One canonical port registry:** make host dev-server metadata read the same source as
   `vite.config.ts` (3021), and make `dev:ready` report the bound address family/owner PID.
2. **Stale-plugin detection:** after starting Vite, request a message module and fail with a
   restart hint if the plugin throws; document `--force`/cache clear/restart after dependency
   changes.
3. **HMR-safe test state:** use iframe-free viewport testing when possible; when state must
   survive, rehydrate from storage instead of relying on in-memory dev squads.
4. **Per-agent isolation:** allow delegated agents a private port or a shared-server lease/lock
   instead of all sharing 3021; block heavy checks while a browser pass is active.

**Acceptance criteria**

- `bun run dev` + `bun run dev:ready` works from a cold clone on first try; no silent bind to a
  wrong address family/port.
- Editing messages during dev never shows a stale-plugin error overlay; a clear restart hint
  appears if the server is older than installed dependencies.
- Concurrent agents cannot kill each other's server; check/test writes do not trigger unnecessary
  full-page reloads when message inputs are unchanged.

---

### P3. Browser and visual verification tooling — High — Partial

**What happened**

- **Capability changed by run:** Claude-backed runs could view images (p398 "I can see the
  screenshot", p410 "I can actually view images in this session", p1366 JPEG read) and used
  `preview_resize` (p29, p92, p1455, p1299). Later OpenCode/Code Mode runs (r34–r36) had no
  resize tool (`preview_open/navigate/snapshot/evaluate/status/close` only, p1541) and were
  DOM/store-only.
- **Preview automation failures:** at least 27 failures in a partial scan — 18 timeouts
  (9 navigate, 9 evaluate at 15 s), 9 CDP/selector errors (`Inspected target navigated or closed`
  p575/p586; invalid selector p627; `ERR_FAILED` p788; throttled/reloading tab p1357). Many needed
  retries and shorter scripts.
- **Snapshot payload costs:** p1142: "the current snapshot keeps returning junk and each one costs
  around 5k tokens"; workaround was a contact-sheet JPEG via a custom local receiver (p1178,
  p1356, p1362), which was wiped by a host restart.
- **Viewport emulation fallback:** r34 used hidden same-origin iframes at 390×844, 844×390 and
  320×568 with 1.5 s waits (p1542). Pitfalls: iframes share `localStorage` (streak chip needed
  persisted save, then cleanup p1696–1700), and one iframe still lacked `__ww3_grove` after 1.8 s
  (hydration, not just persistence). First-store polling took ~4–8 s wall time (p1771–1773).
- **Headless limits:** overlay scrollbars are not drawn in headless screenshots, so custom
  scrollbar styling was verified only via computed styles in both themes (p1002, p1007; commit
  `35f8e81e`). Canvas visuals can only be judged from state/geometry by a text-only model.
- **No image converters on the host:** attempts to convert assets failed (`convert: command not
found`, PEP 668 for pillow, no ffmpeg/PIL; p422/p424/p1040/p1041).

**What this pass changed**

- `scripts/layout-audit.ts` (`27f6b0c3`, formatted later): self-contained headless Chromium over
  CDP, emulates standard viewports (defaults: 320×568, 375×667, 667×375, 768×1024, 1024×768,
  1280×800), marks tutorials as seen before navigation, preflights the dev server, measures
  horizontal overflow, `main` presence, Vite overlay, tap targets <32 px, horizontally off-screen
  controls and uncaught runtime exceptions. Exits 1 on load failure/overflow; `--strict` also
  fails warnings; `--json` writes full results.
- Tested on home/grove and on seven audited routes — the six `data-playfield` routes (`alignment`,
  `beachhead`, `feedtuner`, `grove`, `hackers`, `modelhearing`) plus `raid` — at phone/landscape/
  desktop subsets: all passed with zero warnings `[follow-up]`. A run where another process killed
  the dev server correctly failed with a clear preflight message once the server was absent.
- `docs/agents/testing.md`, `AGENTS.md` document the workflow; `dev-ready.ts` gives deterministic
  readiness instead of sleeps.

**Ideas to fix in detail**

1. Extend `layout-audit` to support opening a pause/tutorial/result state (via a small route
   hook or query param) so overlays are covered, not only start screens.
2. Add pinning/compare mode (store baseline JSON of overflow/small-target counts per route) for
   diffs over time; optionally let CI run a subset against a static build.
3. Keep a compact DOM-audit helper in-page (injectable) so text-only models do not write ad-hoc
   measurement code every session; expose store hooks consistently.
4. For canvas look-and-feel, use an image-capable reviewer/human spot-check or a screenshots
   folder outside the repo; do not claim visual quality from geometry audits.

**Acceptance criteria**

- One command yields pass/fail geometry per route/viewport, with no manual iframe code.
- Pause/tutorial/end states can be audited deterministically.
- For any UI change, the audit result + one look-check note (or explicit limitation) is recorded
  before commit.

---

### P4. Synthetic gameplay input and deterministic play-tests — Medium-High — Partial

**What happened**

- **Purr Pentagram:** dispatching `pointerdown`/`pointerup` on each `g[aria-label^="Cat:"]`
  did nothing because handlers sit on the board `<svg role="group">` using pointer capture and
  `toField(event)` (p1554–1556). Keyboard `Enter` on the focused `<g>` did not progress either;
  `keySelect` needs an anchor press then a target press, and `canLink` requires
  `cat.mood >= UNSETTLED_MOOD` (p1557–1562). 40 Space presses only reached moods 0.05–0.1
  (p1563). The play-test abandoned synthetic input: "Playing a full night by hand through
  synthetic events is slow and the rules are already covered by the 166 tests." (p1564).
- **Grove:** harvest was driven by teleporting `world.player`, stepping `game.step(16)` in a loop
  until the needle entered the zone (25/56/62 tries), then clicking the real `aria-label="Cut"`
  button (p1627–p1628, p1685, p1775–p1777). Region completion was staged by fabricating
  `save.collection` with seven of eight cards, then harvesting the last one and asserting the
  dialog and coin delta (p1778).
- **Grove Interact priority bug found in the process:** with a card (`pentagon-cpu`) and the Lens
  workshop both in reach, the only button was `Interact Lens workshop` and the card could not be
  harvested without walking away (p1684, p1732).
- **Code Mode sandbox:** `setTimeout` is unavailable in the execute sandbox (`ReferenceError:
Unknown identifier 'setTimeout'`, p1545); a syntax error pointed at the wrong line (p1691,
  p245); a failed script does not undo tool calls that already ran (p1545 note).
- **Raid co-op subagent gaps:** see P5 for the list (mirrored-player effects, events, act loss,
  last-position hit judgment, lobby-only join at report time).

**What this pass changed**

- Grove `pickInteractTarget()` pure helper + 3 tests (`src/lib/game/grove/interact.ts`,
  `interact.test.ts`): a card in reach wins over site/npc/portal/hidden while backpack has room;
  full backpack falls through to the usual order; hint/canInteract/useNearby all share it.
  Commit `6e699884`.
- `layout-audit.ts` drives real page loads rather than manual iframe scripts (P3).
- Dev stores already exposed as `window.__ww3_<mode>`; documented in AGENTS/docs.

**Ideas to fix in detail**

1. Add a documented dev-only **test-hook** module per game (guarded by `import.meta.env.DEV`) for
   Purr/Grove: e.g. pet a cat to a mood, set spawn positions, finish a night, warp player; keep
   real buttons/state transitions where possible.
2. Extract board pointer hit-testing/keyboard step logic into pure functions with unit tests so
   input rules do not require synthetic DOM events.
3. Cover pause/tutorial/dialog states in `layout-audit` as in P3.
4. Add an end-to-end script for a small deterministic scenario (start → one cut → keep) that runs
   in CI or locally on demand.

**Acceptance criteria**

- A scripted play-test can complete a Purr night and a Grove harvest/complete using documented
  dev hooks plus at least one real button click, deterministically seeded.
- Interact/overlay/hit-test edge cases have pure unit tests.
- No test relies on synthetic pointer events hitting an SVG child whose handler is on a parent.

---

### P5. Co-op shared-world correctness traps — High — Partial

**What happened**

- **Placeholder keeper id (`'me'`) broke solo and shared Grove harvests.** `GroveGame.coopOpen()`
  hosted a match before the relay link resolved `you`; `host()` stored `keeper = 'me'`. When the
  real id (`dev-…`) arrived, `you` changed but `keeper` stayed `'me'`, so `keeping` became false
  forever: world stopped growing cards, snapshots stopped, and harvest claims failed after 6 s
  with a bogus "a mate was first" banner even solo (p1604–p1624). Fix `fd78d1d6` remembers the
  last identity in `CoopSession.tick()` and re-points the keeper if it was recorded under the old
  placeholder; regression test added (initially `expect(keeping).toEqual([])` was wrong because
  `onKeeper(true)` fires at host; changed to all-true, p1620–p1622).
- **Host pause froze the shared Steel Arena world:** p1157 "Steel Arena's loop freezes for every
  squad mate whenever the keeper pauses, opens the squad sheet, or falls"; fixed in `aa33461c`
  (verified p1326: boss moved 79 units while host paused). Pause copy fixed `b833665b`; Pop the
  Bubble crown-over-mate-name and false "Nothing moves until you resume" fixed `4b5fc703` (adds
  `coop_paused_hint` in six locales).
- **Boxfight/Punchline:** logged-out guest rendered charcoal silhouette; fixed `9daeb700`
  (p1233–p1254). Guest input-reset/missing sound/slow-mo claims in the earlier draft were not
  evidenced; slow-mo was explicitly checked and "looks fine" (p1172).
- **Invite/share links and presence:** every shared link landed in Raid Zone regardless of source
  game (p298; fixed `fc6314a5`); a stale online entry from an old tab sent an invite to the wrong
  member (p716); the invite toast was documented in root layout but never mounted, leaving
  presence stale (p190; fixed `e9c17685`); `in_raid` was never reported (`0390df6a`).
- **Raid co-op subagent gaps:** at report time hits were judged at last reported position
  (0.1–0.2 s lag), mirroring lacked jammer helmet/sandstorms/knockback, up to ~80 ms queued acts
  could be lost on keeper leave, mirrors lacked wave-cleared/vote popups, and join was lobby-only.
  In this pass the results screen gained a join button and the pause/leave screen gained
  `coop_paused_hint` + focus restore/trap/Escape (`78fb867a`, `aa47d965`); effects/events/outbox/
  hit-lag gaps remain open.

**What this pass changed**

- `RaidLeaveScreen.svelte` (`78fb867a`): focus restore/trap + Escape resumes, `role="dialog"`,
  notice "Your squad plays on: the world keeps moving." when `worldLive`; comment no longer claims
  the raid always stands still.
- `RaidLobby.svelte` (`78fb867a`): inline weapon-name link has `min-h-8` + truncating span.
- `InteractiveTutorial.svelte` (`636dc72b`): `role="dialog"`, remembers/restores focus on close.
  It is currently non-modal (no `aria-modal`/Tab trap); the rationale for keeping it non-modal
  (keyboard users may need to reach a spotlighted control) is inferred, not documented in code.
- Grove interact priority fix (`6e699884`, P4) also affects shared-world harvest flow.

**Ideas to fix in detail**

1. Finish Raid co-op gaps: include jammer/sandstorm/knockback in `WireMe`/`resolveAct`, broadcast
   wave-clear/vote-result events, add results-screen join, reduce act-loss window or persist
   outbox, accept predicted hit positions with lag compensation.
2. Audit every `CoopLink.you()` fallback/placeholder use; add a shared co-op smoke test across
   Steel Arena/Pop/Grove/Raid with a fake late-resolving relay link (extend `session.test.ts`).
3. Add a shared "shared world runs on" banner/hint component instead of per-mode manual wiring.
4. Add a small coop test for `worldLive` pause behavior and focus trap where components are
   testable or browser-audited.

**Acceptance criteria**

- Late identity resolution never revokes keepership; regression test covers every game's session
  open path.
- Pausing/down/leave screens in every co-op game state the shared-world truth and trap/focus
  correctly.
- Raid mirroring feature gaps are either implemented with tests or clearly listed as product
  limitations.

---

### P6. Heavy checks, memory pressure and lint/type baseline — High — Partial

**What happened**

- **Suite size and cost:** end of main work had **397 test files / 5,435 tests**; full run ~32.3 s,
  "6,852 modules evaluated 165,552 times · 146.6 s total"; svelte-check observed 44, 59, 68 and
  124 s clean in the retained ledger (p1498/p1514/p1714/p1787), killed by 300 s timeout (p1444)
  and once produced no output at 115 s (p1495/p1499). Compiling the project for svelte-check
  touched 13,871–13,889 files (p1231/p1288).
- **OOM/SIGTERM:** main thread session OOM kills at p1459/p1505; in follow-up runs `verify` had
  svelte-check killed by SIGTERM when host free memory was ~3 GiB, then again ~31–45 s in with
  ~1.8–3.4 GiB available `[follow-up]`. Host RAM was ~9 GiB in the later session (the thread
  reported ~13 GiB), swap nearly full; unrelated services (a large background database service,
  editor/runtime processes) share it.
- **Lint baseline:** 25 warnings at start; 3 caused by this thread in Steel Arena
  (`MAX_STAT`, `BASE_BARREL_LENGTH`, unused render helpers) cleaned in `9cb29457` (55 deletions);
  22 pre-existing warnings across 15 files cleaned in `8a1dfbe4`. Now 0 warnings/0 errors.
- **Docs mismatch:** README/AGENTS/docs claimed `bun lint` checks formatting + ESLint; it is Bun's
  built-in linter (`bun lint --no-script`) and does not check formatting; no ESLint config exists.
- **CI gap:** `.github/workflows/test.yml` only ran 3 Vitest shards — no svelte-check, fmt check,
  lint or build. Vercel `buildCommand` ran `bun fmt` (fixing mode) instead of `--check`.

**What this pass changed**

- `bun run verify` (`scripts/verify.ts`, `27f6b0c3`, `c7be461e`, `c94639ea`): lock, per-step
  timeouts/process-group kills, log files, empty-result validation, SIGTERM reporting,
  `svelte-check --incremental` + `.svelte-check` ignored.
- Lint cleanup to zero (`8a1dfbe4`).
- CI `checks` job runs `bun scripts/verify.ts --only=fmt,lint,check --no-lock`; Vercel build uses
  `bun fmt --check && bun lint && bun run build` (`27f6b0c3`).
- Docs/AGENTS corrected to describe `bun lint` vs `bun fmt --check` and point to `bun run verify`.

**Ideas to fix in detail**

1. Add memory preflight/guard to `verify.ts` (read `/proc/meminfo` `MemAvailable`; warn/refuse
   below e.g. 800 MiB for check/test) and record peak RSS around steps.
2. Reclaim/limit shared host load before heavy runs (stop idle browsers/servers); keep
   `svelte-check --incremental`; consider `perf/shared-test-modules` only with a worker cap (4
   workers may worsen memory on this host).
3. Move full svelte-check/fmt/lint gating to CI reliably; locally run targeted tests first.
4. Add a one-command `verify:check` alias for check-only to avoid accidental full-suite runs.

**Acceptance criteria**

- `verify` always produces a clear pass/fail with logs; killed steps show signal and available
  memory context.
- Lint baseline remains zero and CI enforces types/format/lint/tests.
- A standalone svelte-check completes with 0 errors/0 warnings in normal memory conditions and is
  demonstrably faster with incremental cache.

---

### P7. Brittle test fixtures and coverage gaps — Medium — Partial

**What happened**

- **Steel Arena boss test:** first guess blamed a random crate; pinning positions/clearing shapes
  still failed (`mammoth` undefined). Real cause: gun fires during 50 ms setup, next shell at
  ~560 ms while test ran 500 ms; fix set `state.player.cooldownMs = 0` (p1293–p1298). Failed
  diagnosis cost two debug cycles.
- **Pop the Bubble co-op test:** new 2.5 s spawn shield blocked mate-eaten assertion; fixture sets
  `b.state.boosts.shield = 0` and test passed (p1350–p1358). Added tests covered power-up granting
  and firewall bursting; no explicit shield rule test.
- **Bot tests:** wrong expectations twice (3-player squad fits all three; squad of one dissolves,
  p171–p172); socket relay tests had to loop past presence events to find the frame under test
  (p180–p181).
- **Co-op regression test** was initially wrong (`expect(keeping).toEqual([])` vs actual
  `onKeeper(true)`), fixed to `every(Boolean)` (p1620–p1622).
- **Mixed test-target trap:** a Grove hardware agent ran a valid test directory together with a
  nonexistent store path (`src/lib/game/grove src/lib/stores/groveGame.test.ts`); only the 8 valid
  files ran (91 tests passed), while the missing extra path matched nothing and was silently
  ignored. A bare nonexistent path is a separate case; do not rely on either behavior. Targeted
  test commands must print/assert the expected file and test counts (`scripts/test-target.ts` now
  does).
- **Typing:** a fixture needed `AvatarLook` typing (`c06b90be`); message coverage catches missing
  keys late and forces all six locales (Purr changed ~30 insertions/2 deletions per locale; Grove
  added 4, then 2, then 1 key `coop_paused_hint`).
- **Message coverage tests exist** (`src/lib/messages.test.ts` checks key parity, placeholders,
  empty strings, some Persian script; not all ZWNJ).

**What this pass changed**

- Added `src/lib/game/grove/interact.test.ts` (3 priority/fallthrough tests),
  `src/lib/modes/playfields.test.ts` (recursive static scan ensures every play route or imported
  component has `data-playfield`), and expanded `src/lib/changelog.test.ts` (summary replace,
  strict parser, formatter blank lines; 18 tests pass).
- Lint-clean changes touched tests (unused imports removed, `let t`→`const`, unused helper
  removed) with 46 test files/606 tests passing on the targeted run.

**Ideas to fix in detail**

1. Add a **targeted-test wrapper** (`bun run test:file <path>`) that fails if no file matches and
   prints the count actually run.
2. For timing/shield/random behaviour, always derive from constants or pin state explicitly
   (`cooldownMs=0`, shield 0) and test the rule separately.
3. Add `svelte-check`/fmt/lint gating in CI (done in `27f6b0c3`) and keep a “tests added for every
   fixed bug” rule.
4. Expand message tests for ZWNJ/locale quality where feasible; keep message keys in one commit.

**Acceptance criteria**

- No test depends on random placement or exact timeout margins without explicit state setup.
- Targeted test commands never silently run zero tests.
- Every bug fixed in this pass has a unit or static regression test where testable; UI states
  have a browser-audit note.

---

### P8. Changelog script and git workflow friction — Medium — Mostly fixed

**What happened**

- `scripts/changelog.ts` rewrote and serialized the whole `CHANGELOG.md` without the blank lines
  `bun fmt` expects, auto-committed and auto-pushed, and did not recognize `--help`.
- Evidence: run 1 added 10 lines but deleted 776 (`fe18c869`) due to reformatting; a formatter
  follow-up (`5be45b22`) re-added them. Run 34 ran
  `head -25 CHANGELOG.md && bun scripts/changelog.ts --help 2>&1 | head -10`: `--help` was not a
  recognized option (and was skipped by the positional-summary parser), so the real script ran,
  created `a4824aed` (8 insertions / 809 deletions) and SIGPIPE stopped it before push, leaving 5
  commits ahead (p1573–p1580). Another formatter commit (`56ff07cc`, +811) was undone by script
  run `86c9dd1f`; between 2026-12-20 and 12-30 there were **33 `style(changelog)` commits** and 38
  `docs(changelog)` commits.
- Duplicate summaries: run 1 stacked auto first-entry title + user summary; run 34 script
  `723677f1` stacked two summary lines (fixed `3de88c34`); `9e689aff` later hand-extended the
  summary/bullet after a dirty-changelog guard.
- Script also ran bare `git commit` (could include unrelated staged files) and `git push origin
HEAD`; dirty guard refused when `CHANGELOG.md` was modified by hand/formatting.

**What this pass changed**

- `src/lib/changelog.ts` (`9a83de42`, `0578c2ec`): `entriesMarkdown` emits formatter-style blank
  lines; `parseChangelog` rejects stray prose after a summary or text outside entries; new
  `setDaySummary()` replaces/adds one summary instead of stacking.
- `scripts/changelog.ts`: summary passed to `setDaySummary`; idempotent no-op when file unchanged
  (`3308dcbe`); commits only `CHANGELOG.md` with `git commit --only -- CHANGELOG.md`; output
  moved after side effects; EPIPE handler; push opt-in (`--push`); `--dry-run` prints only today's
  section; `--help` and strict argument validation added in `9c279cc7` (help prints and performs no
  git actions; unknown options error instead of being ignored).
- `CHANGELOG.md` formatted once (`56e8e665`); actual run created `aeafefe2` for 2026-12-30 and was
  verified `bun fmt --check` + second run "already up to date".
- Docs updated in `docs/agents/changelog.md` and AGENTS.

**Ideas to fix in detail**

1. Add script-level integration tests in a temp git repo (help/dry-run make no changes; summary
   replacement; unrelated staged file not committed; no push by default; idempotent rerun).
   `--help` itself was added in `9c279cc7`.
2. Add a script-level integration test in a temp git repo (dry-run makes no changes; summary
   replacement; unrelated staged file not committed; no push by default; idempotent rerun).
3. Consider preserving untouched days byte-for-byte instead of re-rendering all sections (manual
   wrapped lines in older days currently get canonicalised by the script).
4. Keep push decisions with the agent's batch push; script default local commit is already done.

**Acceptance criteria**

- Running the script twice on the same day/summary leaves `CHANGELOG.md` byte-identical.
- `bun fmt --check CHANGELOG.md` passes immediately after script runs; no blank-line churn.
- Summary argument replaces rather than duplicates; stacked prose is rejected by parsing/tests.
- `--help` performs no writes/commits/pushes; unrelated staged files never get committed.

---

### P9. i18n message compilation churn — Medium — Partial

**What happened**

- `messages/en.json` has ~5,835 keys; `i18n:compile` generates ~11,682 files under
  `src/lib/paraglide` (`.js` + `.d.ts` per key). `check`, `test`, `test:watch` and the Vite plugin
  regenerate them; every compile can trigger reload/churn and slow checks.
- The Paraglide project loads two Inlang modules from CDN URLs in `project.inlang/settings.json`
  (cache ignored); offline/fresh compile depends on network/cache.
- A long-running dev server held stale Paraglide code after a dependency upgrade (subagent
  reports: `ENOENT … track-message-call.js`; "runs 2.x code against the 3.5.1 package on disk,
  missing one runtime file"), breaking UI verification for subagents.
- Persian/Arabic/RTL gaps: sweep reports noted fa strings missing ZWNJ and RTL styles not mirrored
  in firewall/grove; message tests only enforce key parity/placeholders/some Persian script, not
  full ZWNJ coverage (`unverified`/open).

**What this pass changed**

- `scripts/i18n-compile.ts` (`3308dcbe`) + package `i18n:compile` hook: SHA-256 over sorted
  `messages/*.json`, settings and pinned Paraglide version; skips when output exists and stamp
  matches; `--force` rebuilds. Verified compile, skip, force cycle.
- `docs/agents/i18n.md` documents the stamp and force flag; dev server still handles edits live.
- Six-route `data-playfield` fix (`1c07a638`) + recursive static test addresses the RTL board
  coverage gap for those routes.

**Ideas to fix in detail**

1. Detect stale Paraglide at dev-server startup (compare installed package version with running
   plugin; fail/recommend restart) or make `bun run dev` precompile and restart cleanly when
   `project.inlang` or the package version changes.
2. Add a global locale quality check script (key parity already tested; add placeholder parity,
   ZWNJ heuristic for Persian, RTL smoke list) runnable in `verify`.
3. Make `check:watch` also watch message files/recompile once on change.
4. Document/automate cache warming for offline builds.

**Acceptance criteria**

- Unchanged messages do not rewrite 11k files during checks/tests (verified by stamp).
- A dev server started after a dependency upgrade never serves a stale Paraglide plugin error
  overlay; restart guidance is automatic/clear.
- Locale quality checks fail visibly on missing keys/placeholders/ZWNJ where enforced.

---

### P10. Deployment, backend drift and stale running image — High — Partial

**What happened**

- **Squad backend missing:** the Rust bot had friends/presence but no squad REST endpoints
  (`squad_state`, `squad_invite`, `squad_link`, `squad_join`, …) or `/ws/squad` socket (p108);
  the client UI already existed, so it looked like a client bug. Implemented in run 2 (`ff8bd458`,
  1,268 insertions). Note: missing friends/gifts/cloud-save beyond squads came from the separate
  subagent endpoint audit.
- **Production ran a 2-day-old image:** a plain service restart reused the local image and never
  pulled the fresh CI build, so squad endpoints were absent despite "active" service (p271–p272).
  Fix required pulling the new image manually; the deployment checkout had rewritten history and
  needed a force-sync (p227–p228).
- **Local repro friction:** client `apiUrl()` accepted only `https://`, bot origin allow-list
  excluded localhost; temporary local changes were needed and reverted (p253–p255, p273). Postgres
  setup hit rootless Podman permission errors (p155), EDB download `AccessDenied` (p159), and
  `psql` missing `libpq.so.5` fixed via `LD_LIBRARY_PATH` (p264–p265). Bot tests eventually
  69–70 passed against real Postgres; web 5,267 passed at that time; two-tab relay verified live.
- **Auth bugs found in browser:** bot CORS allow-list missed `x-session-token` header, failing
  preflight (p523); session token leaked into cloud snapshots (a credential that should not sync
  between devices, p559); temporary debug code crashed with TDZ `account` error (p507). Fixed and
  redeployed p601; session handshake `15cdd0a5`; device sessions `ff3645c0`.
- **Still open:** `gift_look` / `claim_gift` route to `ep_gift_look` returning `NOT_IMPLEMENTED`
  in `bot/src/main.rs` (p1884; verified current); automated image-pull/health gating for the bot
  remains an open process item (web route/header smoke check added in `d39a388e`).
- **Audit subagents:** Align bot rival API made 5 commits with 63/63 Rust tests (throwaway Postgres
  16), and Security made 9 fixes with 47/47 bot tests + 26 bot-rs tests, including strengthening a
  concurrency test so it fails without the lock; both used Podman scratch storage workarounds and
  left `gift_look`/`claim_gift` unimplemented.

**What this pass changed**

- No bot code changed in this pass; the retrospective records the stale-image and missing-endpoint
  evidence.
- Added `scripts/check-deploy.ts` + `bun run test:deploy` (`d39a388e`): checks an explicitly
  supplied deployment URL's routes and the security headers declared in `vercel.json` (verified
  against a synthetic server).
- `RaidLeaveScreen`/`RaidLobby` UI fixes (`78fb867a`) touch the co-op UX but not the bot.
- Changelog records user-visible fixes only.

**Ideas to fix in detail**

1. Add a deploy verification script/runbook: pull by immutable image digest built for the pushed
   commit, compare running commit/image ID, hit a `/version` or health endpoint, and fail visibly
   if the image is older than the commit. Include a "restart is not deploy" guard.
2. Implement `gift_look`/`claim_gift` from Python reference (`lookgifts.py`) with Rust
   endpoint/DB tests (throwaway Postgres) and client parser tests.
3. Provide a `scripts/dev-stack` for local bot + Postgres + web with configurable dev API URL/CORS
   so repro no longer needs temporary code edits.
4. Automate post-deploy header/CORS checks (curl in a script or CI smoke job).

**Acceptance criteria**

- Deploying a commit updates the running image automatically or fails loudly; health output
  reports the commit/image identity.
- Squads, friends and gift endpoints match the client contract; contract tests fail on
  `NOT_IMPLEMENTED` where a client path expects it.
- Local bot stack starts from one documented command without editing source constants.

---

### P11. Subagent orchestration in a shared checkout and dev server — High — Partial

**What happened**

- Sibling parent threads ran groups of subagents in the **same working tree** and against the
  **same dev server**: 45 subagent threads total (9 Claude, 36 OpenCode), spawned from `Squad
multiplayer fixes`, `Steel Arena and Pop the Bubble`, and `Expand Game Modes and Screens`.
- **Duplicate/incomplete threads:** 17 desktop-pass runs for 8 titles (A–H; A appears 3 times,
  others twice incl. first-wave D/F that produced no reports); 15 OpenCode threads ended without
  a final report. Wave 1 (six simultaneous desktop-pass agents at 09:02) produced no reports or
  edits; wave 2 recovered reports but lost screens when another agent's `bun run check` killed the
  dev server. Some incomplete threads improvised stale prerender servers under `/tmp` and port 4399.
- **Cross-agent shared-tree collisions:** UI/UX game-pass agent edited `KillswitchCanvas.svelte`
  owned by the perf agent ("tell them"); perf agent found `GameShell.svelte` modified in the tree
  not by them; desktop pass A inherited an uncommitted alignment `cursor: pointer` tweak and A's
  wave 2 made `BeachheadResources.svelte` edits not accounted for in wave 3's report; Hackers
  duplicate silently inherited the older run's in-progress implementation and the older run left
  a patched `node_modules/@inlang/paraglide-js/dist/compiler/runtime/track-message-call.js`
  behind; Grove hardware agent noted another agent's Hackers changes already in the tree. Some
  agents committed locally; others were told not to commit; parents had to integrate and run full
  checks.
- **Shared dev-server/ports:** browser sweeps all ran on port 3023 (not 3021): server was up, but
  cold hydration took 3.8–8.3 s, evaluate timed out at 15 s, navigate at 30 s; `#boot-splash` and
  paired concurrent launches likely added contention (inferred) and all four sweeps ended partial
  with zero reports after two generations of retries.
  Desktop passes were usually forbidden to restart a missing/busy server; G/H retried as fully
  static-only; one agent reported preview tab "stuck booting (dev server is shared and busy)";
  another saw preview tabs vanish about nine times in one session.
- **Parent-level decision not to parallelize main work:** p1125 reasoning: "I weighed delegating
  the five games to parallel subagents, but the shared message JSON files could get tangled, and
  memory is tight, so I'll keep it sequential myself." That was called out for reuse of message
  files, but it left single-agent context exhaustion and repeated compactions.
- **Subagent verification debt:** most subagents were told not to run tests/svelte-check/build or
  not to start a dev server; many left changes uncommitted for the lead. Some did run tests but
  could not verify Chrome/visual paths; some checks were partial or gave unreadable output.

**What this pass changed**

- `docs/agents/testing.md` + `AGENTS.md` now describe deterministic full-check and dev/browser
  workflows (`bun run verify`, `bun run dev:ready`, `bun run audit:layout`), shared-host locking
  and zero-warning lint baseline, reducing conflicting ad-hoc verification.
- `scripts/verify.ts` gives a single locked heavy-check entry point; `layout-audit.ts` gives a
  shared deterministic geometry check so subagents need not invent iframe scripts.
- No worktree isolation automation was added; process guidance remains a follow-up.

**Ideas to fix in detail**

1. **Isolation by default:** give each delegated agent a worktree (or separate checkout) and
   explicit file ownership; never let two agents edit the same component/JSON concurrently.
2. **Delegation brief template:** state owned files, allowed commands, whether a dev server/port
   is available, verification owner, commit requirements and a required "not verified" list;
   require notes saved to disk incrementally.
3. **Single shared dev-server owner/lease:** per-agent ports or a server manager; browser sweeps
   must preflight `dev:ready` and wait for hydration/route readiness; retries must be bounded.
4. **Consolidate duplicates:** before launching a duplicate title, check for an existing thread's
   notes/branch; use `includeSubagents`/notes directory; assert no partial results are lost.
5. **Keep message files atomic:** avoid parallel edits to `messages/*.json`; centralise new keys
   in one integration step or a lock.

**Acceptance criteria**

- No two concurrent agents share writable files or a single dev server without a lease.
- Every subagent returns a report with exact files/checks/verification gaps; duplicate active
  assignments are detected before launch.
- Lead can integrate subagent work without re-running every check blindly: each change comes with
  a passing targeted test + a scoped verification record.

---

### P12. Documentation drift and baseline contradictions — Low-Medium — Mostly fixed

**What happened**

- README claimed "57 playable game modes"; actual registry/route count is 66 (fixed `27f6b0c3`
  to 66). `docs/page-links.md` still says 63 modes and its maps may be stale (open).
- README, AGENTS and docs/agents/testing claimed `bun lint` checks formatting (`bun fmt --check`)
  and ESLint; there is no ESLint dependency/config and `bun lint --no-script` does not check
  formatting (fixed in docs + AGENTS + testing.md in `27f6b0c3`/`b570493c`).
- `docs/agents/changelog.md` documented formatter-style Markdown while the script emitted compact
  Markdown; fixed with generator + doc commits.
- The first `painpoints.md` draft contained inaccuracies later corrected by the evidence audit
  (see "Corrections to the first draft"); this version supersedes it.
- Stale open items in the draft had to be re-verified: `PauseOverlay` focus trap/return/Escape and
  `GameOverModal` 32 px toggle and tutorial button sizes/Enter-Space guard were already fixed
  (`2968bac2`, `2627ec9e`, `8ce18c37`) before this pass; six missing `data-playfield` routes
  (not eight) were fixed here.

**What this pass changed**

- README mode count, lint/format docs, testing/AGENTS workflow and i18n docs updated.
- `docs/page-links.md` not regenerated (still says 63); add to backlog.

**Ideas to fix in detail**

1. Add deterministic doc checks: mode count in README matches registry; any `data-playfield` test
   already covers boards; regenerate link map when routes change.
2. Keep one source of truth for scripts/commands in docs/agents; remove duplicate stale claims.

**Acceptance criteria**

- Docs counts/commands match scripts; CI or a small test catches obvious drift.
- Every open follow-up in this document has a current file:line/status or is labelled unverified.

---

### P13. Agent harness sandbox quirks and tool noise — Low-Medium — Partial

**What happened**

- **Code Mode sandbox:** no `setTimeout` in `execute` (p1545) — failed after a prior tool call
  already mutated state; syntax errors can point at the wrong line (`at <program>:1:44` while the
  bad token was on a later line, p1691); plain-ellipsis scripts fail unhelpfully (p245).
- **SpannerCG noisy results:** query naming `src/lib/game/grove/render.ts` returned symbols from
  whack/curling/falklands/flamingo/juice (`Spawn`, `Popup`, `Shake`) instead of the requested
  file (p1592); broad Grove query was partly useful; fallback to `read`/`grep` needed.
- **T3 activity API for this retrospective:** 1,914 main-thread items paged via
  `afterPosition`/`beforePosition`; per-call result size is bounded by text volume (high
  `maxCharsPerItem` returns tiny pages), and `hasMore`/positions can be confusing; the server
  restarted during research, cancelling background subagent work; `Too many requests` errors hit
  synthesis attempts.
- **Svelte 5 quirk:** derived state did not track a store field in one place; explicit `$effect`
  pattern was needed (p937, p366–373).
- **Clarification loss:** "groming" was clarified by the user in run 2 (p109–p110) but lost later
  and re-inferred in run 27 (p1119–1120).
- **Host lacks media tooling:** no `convert`/`ffmpeg`/PIL; image conversion attempts failed
  (p422/p424/p1040/p1041), blocking asset re-encoding and in-thread screenshot helper reuse after
  restart.

**What this pass changed**

- Workarounds documented in this report; deterministic scripts avoid relying on iframe/timer
  hacks where possible. No harness changes possible from repo.

**Ideas to fix in detail**

1. Harness: allow timers in execute or return a precise error naming the page-side Promise
   workaround; report the actual offending line for syntax errors; call out that earlier calls in
   a failed script already ran.
2. SpannerCG: require explicit-file queries to return that file or an explicit miss; filter
   unrelated matches; expose confidence/staleness.
3. Persist user clarifications in thread/handoff summaries so a resumed run never re-guesses a
   named mode/game.
4. Keep subagent results and notes on disk resilient to server restarts and temp cleanups (for
   example a stable workspace notes directory outside the public repo).

**Acceptance criteria**

- Failed Code Mode scripts explain side effects and exact syntax location.
- A clarification survives compaction/handoff and is quoted on resume.
- SpannerCG queries naming a path either resolve it or report not found (no unrelated files).

---

### P14. Retrospective research run failures and final-verification pressure — Low-Medium — Documented

**What happened**

- **Six research subagents were launched** for this report: main-thread evidence ledger, Claude
  subagent audit, OpenCode subagent audit, repo tooling static audit, format/methodology
  inspiration, and external best-practice research. Five completed with notes; the main-thread
  ledger was cancelled by a T3 server restart and resumed successfully; the follow-up fix-plan
  audit failed with `ECONNRESET: The socket connection was closed unexpectedly`; two synthesis
  attempts failed with `Too many requests. Please try again later.` The final document was
  synthesised directly from the completed reports, the main-thread ledger and the audits already
  read. Later retries of both failed sessions succeeded, producing a synthesis review and updated
  fix plan whose corrections are applied in this revision.
- **Temp notes disappeared:** after a restart the research temp directory retained only
  `main-thread.md` (52 KB); the five earlier subagent note files were gone. Their summaries had
  already been captured in the conversation, so the report could still be written, but a cleaner
  workspace-notes persistence rule is needed (P13).
- **Final standalone `svelte-check` could not run:** with the host at ~9 GiB total and only
  1.4–3.4 GiB available, `svelte-check --incremental` was killed by SIGTERM after ~31–45 s
  (`The TypeScript compiler process was killed by signal SIGTERM`), matching the earlyoom policy
  that prefers `svelte-check`/Bun processes `[follow-up]`. A workaround invoking the real Node
  binary (not the `node` symlink to Bun) with `NODE_OPTIONS=--max-old-space-size=1536` crashed
  with a V8 OOM stack trace under tight memory; this differs from the host rule that `bun x` uses
  Bun in node-compat mode where that flag does nothing, and it was not a viable route. `verify.ts`
  now reports `killed by SIGTERM (often out of memory or an external kill)` instead of a null exit
  code, and the Svelte changes were syntax-compiled directly with `svelte/compiler` (11 files,
  all ok) `[follow-up]`; full type checking was left to the new CI `checks` job/run when memory
  frees.
- **Dev server lifecycle in this session:** starting `vite dev --port 3021 --strictPort` without
  `--host` bound IPv6 loopback only (`[::1]`) and made `http://localhost:3021` unreachable from
  `curl`/Bun fetch; `bun run dev` (which passes `--host`) bound `*:3021` and worked. A background
  dev server started in one shell call was later killed (exit 143) mid-audit; the reliable pattern
  was to start `bun --smol run dev`, wait with `dev-ready`, run `layout-audit`, then kill the
  process group in the same shell call with a trap.
- **Changelog script validation in the wild:** the real run created the 2026-12-30 section, passed
  `bun fmt --check CHANGELOG.md`, and a second run printed `CHANGELOG.md is already up to date for
2026-12-30` — confirming the formatter-safe/idempotent/push-opt-in fix.

**Ideas to fix in detail**

1. Keep research notes in a stable non-temp workspace directory or commit a private-ignored notes
   folder; write partial results after each batch so a restart cannot wipe them.
2. Retry provider-limited subagents with exponential backoff and smaller tasks; fall back to
   direct synthesis when research reports are already complete (as done here).
3. Add low-memory protection to CI/local scripts and prefer running svelte-check in free-memory
   windows; avoid claiming type-check success from a killed run.
4. Make `bun run dev` the only documented start path and update any helper that reports a
   different port (3023 vs 3021).

**Acceptance criteria**

- Notes survive a T3 restart; a resumed agent can read every completed subagent report.
- A rate-limited/failed subagent does not silently block the deliverable; partial notes and error
  are recorded.
- `svelte-check` results are either a complete 0-errors/0-warnings summary or an explicit
  killed/timeout status in CI/local logs.

---

## Part 2 — What the subagents struggled with

### 2.1 Corrected inventory

| Group                                                                                                                                | Threads | Model    | Outcome                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------: | -------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Co-op implementers: Raid Zone co-op, Pop the Bubble co-op, Silicon Grove co-op                                                       |       3 | Claude   | Reported complete for scope; no browser/two-device checks by instruction; all uncommitted                                           |
| UI/UX sweeps: game pages, shell pages                                                                                                |       2 | Claude   | Large sweeps, fixed many issues; both hit 5-hour limits; left full verification to lead                                             |
| Backend/perf/security: Audit non-rival endpoint shapes, Align bot rival API, Performance and resource pass, Security audit and fixes |       4 | Claude   | Findings/fixes; perf hit 5-hour limit; several explicitly skipped full checks                                                       |
| Browser sweeps: M-W, A-M, 38-74, 1-37                                                                                                |       4 | OpenCode | All 4 partial (no reports); port 3023; cold hydration 3.8–8.3 s, 15 s/30 s timeouts; concurrency likely added contention (inferred) |
| Game audits and research: audit batches 1-4, loop perf, home perf, Canvas game template, Squad relay API, Mode wiring checklist      |       9 | OpenCode | Reports produced; no browser needed; audit batches 1–3 were 18 modes each, batch 4 was 12 modes                                     |
| Desktop passes A-H                                                                                                                   | 17 runs | OpenCode | 8 completed reports; 9 runs ended mid-task/no report; all A–H duplicated (A×3, B–H×2 incl. first-wave D/F)                          |
| Grove/Hackers: cave underground ×2, world gates, hardware & server farm, Hackers breach ×2                                           |       6 | OpenCode | 4 reports, 2 incomplete; blocked from browser checks by missing/stale server                                                        |

- **OpenCode total:** 36 threads; 21 produced final reports, **15 did not**.
- **Claude total:** 9 threads; 3 co-op, 2 UI/UX, 4 audits; **3 threads / 4 5-hour limit stops** —
  game UI twice, shell UI once, performance once; shell/performance partial output was recovered.
- **Duplicate assignments:** all eight desktop titles A–H were run more than once (A three runs;
  B–H two each), including first-wave D/F that the draft missed; Hackers and Grove cave were also
  duplicated.

### 2.2 Claude subagents (9)

- **Co-op implementers** were narrow-scope, told not to commit/push and not to start a browser
  server. They delivered code + targeted tests and were honest about gaps:
  - Raid Zone (11 files, 124 tests): "I only ran the tests in the browser-free suite; nobody has
    played it on two real devices yet." It ran `svelte-check` twice "because the first run printed
    nothing I could read". Known gaps: hits judged at last reported position (0.1–0.2 s lag);
    mirroring lacked jammer helmet/sandstorms/knockback; up to ~80 ms queued acts lost when keeper
    leaves; no wave-cleared/vote-result popups for mirrors; pause copy missing (now fixed at the
    shared notice level for Raid); join only in lobby.
  - Pop the Bubble (68 tests): one svelte-check run "found a single error in the whole project,
    which was mine and is now fixed"; "I did not open the page in a browser, so the new HUD chip
    and the join buttons have had no visual check yet." The crown-over-name and false pause copy
    were exactly HUD/UX issues caught later (`4b5fc703`); Pop's single check took >120 s and was
    not rerun due to the one-run limit.
  - Silicon Grove (12 files, 126 tests, 19 new): "I didn't do a browser check, no dev server per
    your instructions, so the new HUD pieces haven't been looked at on screen." Snapshot 2.9 KB
    full / 55 B light; added `grove_coop_taken` in six locales; svelte-check grep was empty and
    the agent was unsure the check finished.
- **UI/UX pass on game pages** (247 items): checked start screens of all 64 play routes present
  at the time (the catalog later has 66) at 320×568 and 667×375 (128 loads), not 1280×800 or
  game-over/pause/restart/tutorial/RTL; hit the 5-hour limit mid-run; made 4 local commits and ran
  no unit tests/svelte-check/build. Reports: "T3 preview tabs kept vanishing for all agents at
  once, about nine times in my session"; beachhead chunk failure `nodes/1.js` after hot reload;
  96 preview calls with 7 errors (4 tab-not-found); edited perf-owned `KillswitchCanvas.svelte`
  and asked that perf be told.
- **UI/UX pass on shell pages** (329 items): hit 5-hour limit (partial output recovered); audit
  found the report claims 14 issues/commits while the transcript has 13 commits; shared browser
  locale was changed to German by another agent; slow hydration under load; left fa ZWNJ gaps,
  telemetry invalid HTML and full-check/changelog to the lead.
- **Performance and resource pass:** hit 5-hour limit; 8 commits; noted `GameShell.svelte`
  modified in tree not by them; could not re-encode assets (no ffmpeg/image converter); left
  several idle canvas loops and per-frame gradients with reasons; ran on port 3023 while 3021 was
  down; one preview evaluate failed because store was undefined after navigate.
- **Align bot rival API:** fixed wire-shape bugs (ids parsed as numbers though client sends
  strings) in 5 commits, 63/63 Rust tests with throwaway Postgres 16; left `gift_look`/`claim_gift`
  as `NOT_IMPLEMENTED`; also fixed Podman default storage limits via scratchpad root/runroot.
- **Security audit:** 9 fixes including bot token in logged HTTP errors, headers/CSP; 47/47 bot
  tests and 26 bot-rs tests; strengthened a concurrency test so it fails without the lock; Podman
  defaults workaround again; skipped JS suite/svelte-check/build.
- **Audit non-rival endpoint shapes:** found Rust-bot friends/gifts broken against the client
  contract and squads/cloud save not implemented (squads and cloud save were also absent from
  Python); squads were subsequently added in `ff8bd458`; read-only report.

### 2.3 OpenCode subagents (36)

- **Browser sweeps (4):** all launched on port 3023 while config says 3021; cold hydration reached
  3.8–8.3 s, routes hit 15 s evaluate / 30 s navigate timeouts and `#boot-splash`; paired
  concurrent launches in the same minute likely added contention (inferred). All four were
  partial/zero reports: generation 2 measured only one route per thread (`agifoundry`, `maple`),
  generation 1 covered roughly 13 route attempts total, and no `t3_preview_close` appears in the
  four transcripts (tabs left uncleaned). Two generations of retry (38-74/1-37, then A-M/M-W)
  produced zero final reports. This was the clearest example of shared infrastructure defeating
  delegated verification.
- **Desktop passes (17 runs):** wave 1 at 09:02 (six simultaneous agents) produced zero reports/
  edits; wave 2 at 09:09 recovered reports for A–F; G/H's old runs (12:27/12:28) were partial and
  their completed static-only reports came from later 12:38/12:50 retries. B lost its last 4
  screens when another process's `bun run check` killed the server mid-pass; D/E/F recovered after
  server drops; incomplete first runs improvised stale prerender servers in `/tmp` and port 4399.
  Reports that completed gave concrete measured fixes (gpugrid overflow, maginot canvas, merge
  keys under celebration, grain Space stolen from Pause, chess dialogs). Repeated shared-component
  findings (InteractiveTutorial non-modal, PauseOverlay gaps, GameOverModal toggle) were reported
  as open by subagents but were already fixed in the current tree (`2968bac2`, `2627ec9e`,
  `8ce18c37`); the reports were stale. Raid weapon link was fixed later (`78fb867a`). A wave 3
  inherited A wave 2's uncommitted alignment edit, while A wave 2 also made unaccounted
  `BeachheadResources.svelte` edits not reported in wave 3's report.
- **Game audits and research (9):** batches 1–4 (18, 18, 18 and 12 modes respectively; 66 modes
  total) produced finding lists with caveats: raid is ~12.5k lines at audit time (batch 2 said
  lower confidence, only page/store/profile/quests audited; current raid tree is ~15k lines);
  batch 2 also hit `Subagent depth limit reached (1)` four times. Home page measured 66 cards, 21
  leader portraits and 105 leader-flag images (not 74 cards as the task assumed); loop perf and
  home perf lists; Canvas game template documented Fury has no AI opponent and missing
  `+page.ts`/`+layout.ts`; Squad relay API and Mode wiring checklist were documentation tasks.
  These had no visual blocker (no server needed). Scope counts drifted 63 vs 66 vs 74 across
  tasks; `fury` has no AI opponent; raid 12.5k-line partial coverage lowers confidence.
- **Grove and Hackers (6):** 4 reports, 2 incomplete. Grove cave underground complete with curl
  000/no server caveat; Grove world gates complete with connection-refused caveat; Grove hardware
  and server farm complete: long-running dev server held stale Paraglide in memory; editing
  messages threw `ENOENT … track-message-call.js` Vite error overlay, no canvas/game; not allowed
  to restart; route answered 200. Hackers completed report also had curl 000/no server caveat;
  Hackers duplicate found stale Paraglide 2.x vs 3.5.1 missing runtime file and attempted a
  non-destructive `node_modules` patch of
  `@inlang/paraglide-js/dist/compiler/runtime/track-message-call.js`, which was left behind; the
  newer Hackers run silently inherited the older run's in-progress implementation (its report
  listed files and message keys actually added by the older abandoned run, i.e. the combined
  shared-tree diff, not just its own edits). The Grove hardware agent ran a mixed test target
  (`src/lib/game/grove src/lib/stores/groveGame.test.ts`): only the 8 valid files ran (91 tests
  passed), while the nonexistent extra path matched nothing and was silently ignored.

### 2.4 Cross-cutting struggles

- **Verification ownership:** subagents were commonly told not to run tests/svelte-check/build or
  not to start a dev server; parents had to redo verification. Honest subagents flagged "not
  checked" lists; that turned out to be the most useful output for the lead.
- **Shared node_modules/devices:** Podman default storage errors forced scratchpad root/runroot
  workarounds; a shared browser locale changed to German by another agent affected a UI pass.
- **Provider limits:** Claude subagents hit 5-hour limits; OpenCode/synthesis subagents hit
  `Too many requests`/ECONNRESET; a T3 server restart cancelled background work and lost notes
  under `/tmp`. Partial outputs were recovered in some threads, not all.
- **Scope ambiguity/counts:** 57 vs 63 vs 66 vs 74 modes; "65 games" vs 66 route folders; Fury no
  AI opponent; "groming" clarification lost between runs and re-guessed.
- **No worktree isolation:** edits overlapped in shared files; some subagents committed locally,
  others didn't; lead had to reconcile status and rerun full checks.

### 2.5 What worked

- Narrow-scope tasks with explicit files and test-only focus (co-op implementers) produced clean,
  honest code and tests.
- Audits that needed no browser (game audits, endpoint shapes, mode wiring, relay API) delivered
  useful findings; honest caveats (“lower confidence because 12.5k lines”) let the lead judge.
- UI/UX and desktop passes that had a working server produced concrete, measured fixes and
  re-checked at the failing viewport.
- Parents recovered by running the full suite, svelte-check, lint/fmt, visual checks and committed
  integration; 9 Claude + 21 OpenCode reports contributed real fixes despite the friction.

---

## Part 3 — Negative results and evidence ledger

Things that were tried and did not work as hoped (documented so future runs skip them):

- **Purr synthetic pointer events** on `g` elements → no chain/mistakes/events; handlers are on the
  board `<svg role="group">` using pointer capture (p1554–p1556).
- **Purr keyboard Enter** on focused `g` → no progress (`anchor:null`, `chain:0`); needs
  anchor-then-target selection and cat mood ≥ `UNSETTLED_MOOD`; 40 Space presses reached only
  0.05–0.1 mood (p1557–p1563).
- **Grove iframe saved-state check** initially reported no streak chip: iframe shared persisted
  save but hadn't hydrated (`hasStore:false` after 1.8 s); needed persist + poll + cleanup
  (p1696–p1700).
- **Code Mode `setTimeout`** → `ReferenceError: Unknown identifier 'setTimeout'` at program level;
  waits must be page-side promises or separate calls (p1545).
- **`bun scripts/changelog.ts --help 2>&1 | head -10`** (the actual run also started with
  `head -25 CHANGELOG.md &&`): `--help` was not a recognized option (and was skipped by the
  positional-summary parser), so the script ran for real, created `a4824aed`, and SIGPIPE stopped
  it before the push, leaving 5 commits ahead (p1573–p1580). Fixed in `9c279cc7` with explicit
  `--help` and strict option validation.
- **`bun scripts/changelog.ts` without formatter fix** → repeated 800-line blank-line diffs and
  stacked summary lines (fixed in this pass).
- **Dev server started with explicit `--port 3021 --strictPort` without `--host`** in this session
  bound IPv6 loopback only (`[::1]`) and `http://localhost:3021` was unreachable from Bun fetch/
  curl; starting with `bun run dev` (`--host`) worked. Documented start command.
- **SpannerCG Grove render query** returned unrelated `Spawn`/`Popup`/`Shake` symbols from other
  games (p1592); fell back to reading files.
- **Non-destructive node_modules patch** for stale Paraglide plugin was attempted by a Hackers
  subagent; root cause is server lifecycle, not package files.
- **Standalone `svelte-check` with V8 heap cap 1536 MB** via the real Node binary crashed with a V8
  OOM stack under ~1.7 GiB available `[follow-up]`; not a viable workaround in tight memory.
- **Full `verify` under memory pressure** was killed by SIGTERM mid-check; script now reports
  signal; rerun when memory is free.
- **`preview_evaluate`/snapshot** returning huge page/network payloads wasted context (p1142);
  compact text snapshots/contact-sheet workaround needed.

---

## Part 4 — Implemented fixes in this pass

All listed commits are on `main` and are pushed to `origin/main` as one batch (the working tree is
clean at publication). Commit hashes below are the code/tooling commits; this `painpoints.md`
update is a separate docs commit.

| Commit     | Area                  | Change                                                                                                                                                                                                                                                            |
| ---------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `56e8e665` | changelog style       | Formatted `CHANGELOG.md` once with the formatter (+814 blank lines)                                                                                                                                                                                               |
| `9a83de42` | changelog tooling     | Generator emits formatter-style blank lines; `setDaySummary` replaces summary; push opt-in (`--push`); docs/tests                                                                                                                                                 |
| `0578c2ec` | changelog tooling     | Path-only `git commit --only -- CHANGELOG.md`; EPIPE-only output safety; strict parser rejects stray/stacked summary text; tests                                                                                                                                  |
| `27f6b0c3` | deterministic scripts | New `scripts/verify.ts` (lock, timeouts, process-group kill, log validation), `scripts/dev-ready.ts`, `scripts/layout-audit.ts` (CDP viewports), README count 66, docs, CI `checks` job, Vercel `bun fmt --check`                                                 |
| `8a1dfbe4` | lint baseline         | Clear all 22 remaining lint warnings (0 problems in 1,099 files `[follow-up]`)                                                                                                                                                                                    |
| `6e699884` | Grove UX              | Pure `pickInteractTarget`: card in reach wins over nearby shop/other targets; HUD hint/click share it; 3 tests                                                                                                                                                    |
| `3308dcbe` | i18n/tooling          | `scripts/i18n-compile.ts` stamp skips unchanged message compilation; changelog script idempotent no-op                                                                                                                                                            |
| `1c07a638` | RTL/a11y              | Add `data-playfield` to `alignment`, `beachhead`, `feedtuner`, `grove`, `hackers`, `modelhearing`; static recursive playfield test (66 routes)                                                                                                                    |
| `78fb867a` | Raid/co-op UX         | Leave screen uses `coop_paused_hint` when shared, focus trap/restore + Escape; Raid loadout weapon link min 32 px                                                                                                                                                 |
| `636dc72b` | UI a11y               | Interactive tutorial uses `role="dialog"` and restores focus on close                                                                                                                                                                                             |
| `c7be461e` | verify tooling        | Report `killed by SIG…` with explicit memory/kill hint instead of `exit code null`                                                                                                                                                                                |
| `57ce131c` | WarRoom perf          | Render map canvas at device resolution (DPR capped at 2) with ResizeObserver                                                                                                                                                                                      |
| `9f3ea7d9` | Tycoon perf           | Stop fixed loop while paused; resume from visibility/status                                                                                                                                                                                                       |
| `c94639ea` | verify perf           | Use `svelte-check --incremental`; ignore `/.svelte-check`                                                                                                                                                                                                         |
| `b570493c` | docs                  | AGENTS documents `bun run verify`, `dev:ready`, `layout:audit`, lint/format split, changelog push opt-in                                                                                                                                                          |
| `aeafefe2` | changelog             | Folded 2026-12-30 user-visible fixes (`docs(changelog)`)                                                                                                                                                                                                          |
| `9c279cc7` | changelog tooling     | `--help`/`-h` early exit with no side effects; unknown options and extra args rejected (`readSummary` tested via CLI)                                                                                                                                             |
| `d39a388e` | deterministic scripts | `verify.ts` memory guard (`--min-free-mb`, check 2000 MiB / test 750 MiB), `scripts/test-target.ts` (zero-match failure), `scripts/check-deploy.ts` (route + vercel.json header smoke check), docs                                                                |
| `aa47d965` | Raid co-op UX         | Join a squad mate's running raid from the results screen via `CoopJoinButton`                                                                                                                                                                                     |
| `101b473d` | changelog             | Folded the results-screen join entry into the 2026-12-30 section                                                                                                                                                                                                  |
| `2a2933df` | RTL polish            | Grove HUD badges use logical end; GroveHardwareCard/Firewall scene pinned LTR; harvest meter `dir="ltr"`                                                                                                                                                          |
| `4e5d2591` | deterministic scripts | `scripts/check-docs.ts` (README/scripts/vercel/config consistency), `verify` docs step + stricter args/memory override/test-summary parsing/spawn errors, `dev-ready`/`layout-audit`/`i18n-compile`/`check-deploy`/`changelog` validation + timeouts/branch guard |
| `b3c653f0` | docs                  | README (Playwright optional, scripts table, quality gates, Vercel command) and AGENTS/changelog/testing docs synced                                                                                                                                               |
| `9f5b0f60` | docs                  | Applied synthesis-review corrections and expanded evidence/roster in `painpoints.md`                                                                                                                                                                              |
| `bb40e186` | changelog             | Folded the RTL polish entry into the 2026-12-30 section                                                                                                                                                                                                           |

Also done after commit list: this `painpoints.md` deep revision and synthesis-review corrections
(docs commit; not in changelog).

**Verification performed**

- Changelog: unit 18 tests pass; real script run created `aeafefe2`; `bun fmt --check CHANGELOG.md`
  clean; second run printed "already up to date".
- i18n compile stamp: compile → skip → `--force` cycle verified.
- Dev-ready + layout-audit: cold/warm readiness verified; layout audit verified home/grove and
  seven audited routes (six data-playfield routes plus raid) at 390×844/667×375/1280×800 with zero
  warnings `[follow-up]` (raid required a same-command server to avoid a process reaper killing
  the dev server).
- Targeted tests: 46 files/606 tests passed after lint clean-up; 14 files/146 tests passed for
  Grove/changelog/playfields after later edits `[follow-up]`; `test:target` verified both a
  matching path (18 tests) and a nonexistent path (exit 1); synthetic deploy server verified
  `check-deploy` success and JSON output; `verify --min-free-mb=999999` verified fail-fast guard;
  `scripts/changelog.ts --help` verified no-side-effect output `[follow-up]`.
- Full suite last passed 397 files/5,435 tests before this pass's final UI tweaks (retained
  ledger).
- Lint: 0 problems in 1,101 files; fmt check clean `[follow-up]`.
- **Not yet verified:** a clean final `svelte-check` after the latest UI/script edits was blocked by
  host memory pressure (SIGTERM); run `bun run verify` when free memory is available. Canvas look
  checks for Raid/WarRoom/tycoon changes still need a visual pass.

---

## Part 5 — Prioritised improvement plan and open follow-ups

### P0 — highest payoff

1. **Run a clean `bun run verify`** (all steps, free memory) and confirm 0 errors/0 warnings; the
   memory guard is now in `verify.ts` (`d39a388e`).
2. **Deploy verification gate:** pull immutable image digest + health/version check; never treat
   restart as deploy; web deploy header/route smoke check now exists (`bun run test:deploy`).
3. **Subagent isolation:** worktrees/file ownership + required notes/verification fields; one dev
   server lease per checkout.
4. **Dev-server stale-plugin/port ownership:** align 3021 across helpers, detect stale Paraglide,
   restart safely.
5. **Raid co-op gaps:** mirror jammer/sandstorm/knockback, event delivery, outbox loss; browser
   test two clients (results-screen join fixed in `aa47d965`).
6. **Gift endpoints:** implement `gift_look`/`claim_gift` or explicitly remove client path; add
   tests.

### P1 — high value

- Add deterministic gameplay hooks/fixtures for Purr/Grove and a small scenario script.
- Extend `layout-audit` to open pause/tutorial/result states; add JSON baseline diffs.
- Changelog script: temp-git integration tests, preserve untouched days byte-for-byte.
- Extend `test-target.ts` / add global locale quality checks (ZWNJ/RTL smoke); test wrapper exists.
- Address remaining perf items (reported, verify current): idle canvas loops (Shuffle, Slider,
  Falklands, BorderShift, Beachhead, Grove, Maginot, RedSquare), per-frame gradients, large wav/PNG
  assets. Tycoon's paused loop (`9f3ea7d9`) and WarRoom canvas resolution (`57ce131c`) are fixed.
- Regenerate `docs/page-links.md` (says 63 modes vs 66); audit RTL mirroring in firewall/grove.

### P2 — quality of life

- Shared co-op status/pause hint component; consolidate a11y fixes across overlays.
- Clean up message/locale wording issues from UI/UX sweep; check remaining small tap targets with
  layout-audit across all 66 routes.
- Keep docs/scripts/README in sync via small deterministic checks.

### Open follow-ups (verify against current code)

| Item                                            | Status          | Evidence / note                                                                                                                         |
| ----------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Final svelte-check after latest edits           | Open            | Run `bun run verify` with free memory; memory guard added (`d39a388e`)                                                                  |
| `scripts/changelog.ts --help`                   | Fixed here      | `9c279cc7`; prints help with no side effects; branch guard + summary-only in `4e5d2591`                                                 |
| Raid co-op mirroring/event/outbox gaps          | Open            | Mirror effects/events/outbox/last-position hits; results join fixed `aa47d965`                                                          |
| `gift_look`/`claim_gift`                        | Open            | `bot/src/main.rs` routes both to `ep_gift_look` returning `NOT_IMPLEMENTED`                                                             |
| Deploy image pull/health verification           | Open process    | Stale 2-day image incident; headers/routes smoke script `test:deploy` added `d39a388e`                                                  |
| Idle canvas loops / gradients / asset sizes     | Open (reported) | Shuffle, Slider, Falklands, BorderShift, Beachhead, Grove, Maginot, RedSquare; verify current                                           |
| `docs/page-links.md` count                      | Open            | Says 63 modes; actual 66                                                                                                                |
| fa ZWNJ gaps                                    | Unverified/open | `messages/fa.json`; message tests only cover some keys                                                                                  |
| RTL firewall/grove overlay mirroring            | Partial         | Grove badges use logical end; fixed Grove card/Firewall scene compositions pinned `dir="ltr"` (`2a2933df`); wider RTL visual audit open |
| Raid results-screen join                        | Fixed here      | `aa47d965`                                                                                                                              |
| InteractiveTutorial full modal/focus trap       | Partial         | `role="dialog"`/focus return added `636dc72b`; Tab trap/aria-modal open; non-modal rationale inferred                                   |
| PauseOverlay/GameOverModal/tutorial tap targets | Fixed earlier   | `2968bac2`, `2627ec9e`, `8ce18c37` verified in tooling audit                                                                            |
| Missing `data-playfield`                        | Fixed here      | `1c07a638` + `playfields.test.ts`                                                                                                       |
| README mode count & lint docs                   | Fixed here      | `27f6b0c3`, `b570493c`                                                                                                                  |
| Changelog blank-line/summary/push/EPIPE/help    | Fixed here      | `9a83de42`, `0578c2ec`, `3308dcbe`, `56e8e665`, `9c279cc7`                                                                              |

---

## Appendix A — Evidence index

- **Interruptions/errors:** p1096 (r24 provider interrupt), p1282 (r27 server restart), p1389
  rate limit, p1459 OOM, p1462/p1464 5-hour compaction fail, p1505 OOM, p1724/p1727 5-hour + rate
  limit, p1808/p1917/p1947/p1967 Too many requests / provider recovered.
- **Handoffs/compactions:** p1109, p1197, p1335, p1392, p1462, p1504, p1507, p1722, p1724, p1729.
- **Browser/preview:** p29, p92, p245, p302, p332–348, p371–433, p501–513, p575–627, p718–790,
  p937, p1002–1007, p1056–1142, p1178, p1227–1240, p1299, p1356–1364, p1455, p1541–1563,
  p1591–1592, p1623, p1684–1700, p1732, p1771–1773.
- **Tests/checks:** p171–181, p1293–1298, p1350–1358, p1444–1446, p1495–1518, p1620–1622, p1703,
  p1714, p1786–1787.
- **Changelog/git:** p41–49, p1573–1580, p1706–1712, p1789–1795, p1896–1900; commits `fe18c869`,
  `5be45b22`, `a4824aed`, `56ff07cc`, `86c9dd1f`, `723677f1`, `3de88c34`, `9e689aff`, plus this
  pass's `56e8e665`, `9a83de42`, `0578c2ec`, `3308dcbe`, `aeafefe2`.
- **Co-op/auth/deploy:** p108–149, p155–181, p190, p206–228, p253–273, p507–601, p716, p1015–1026,
  p1157, p1326, p1382, p1419, p1604–1624, p1705; commits `ff8bd458`, `e9c17685`, `0390df6a`,
  `fc6314a5`, `15cdd0a5`, `aa33461c`, `b833665b`, `4b5fc703`, `9daeb700`, `fd78d1d6`, `a4ab65f3`,
  `052f74e7`, `9cb29457`.
- **Subagent threads:** 45 total (9 Claude, 36 OpenCode) from three parent threads; corrected
  counts: 17 desktop-pass runs, 21 OpenCode reports, 15 without; 3 Claude threads hit 5-hour limits.
- **Current pass commits:** `e186cd26` (first draft) plus 16 follow-up commits `56e8e665` …
  `aeafefe2` listed in Part 4.

## Appendix B — External research inputs

Best-practice research drew on authoritative documentation for multi-agent orchestration/context
engineering, Playwright/Vitest/Chrome DevTools testing guidance, Vite server/cache docs, Bun memory
(`--smol`) and child-process handling, WCAG 2.2 target size, Git worktrees, and Conventional
Commits/changelog tooling (e.g. Anthropic engineering posts on multi-agent systems, OpenAI Codex /
Claude Code subagent/worktree docs, Playwright auto-waiting/visual/web-server docs, Vitest
isolation/timers/worker docs, Node.js child-process docs, WCAG 2.2 target size). The concrete
recommendations applied here are the deterministic scripts, locking/timeouts, idempotent
formatter-safe changelog, explicit readiness checks, and evidence/verification rules in this
document. Caveat: our shared-host, mixed-provider, text-only-later model and no-worktree setup
differ from the idealised multi-agent setups those sources assume; worktree isolation and
provider-level retry remain outside this repo's control.

## Appendix C — Subagent thread roster (45 threads)

Item counts are T3 activity-item counts from the workspace thread list; "no report" means the
transcript ends with a mid-work status or has no assistant message; "complete" means a final
report/caveat was produced. Title duplicates are separate runs of the same assignment.

| Title                                | Model    | Items | Outcome / main struggle                                                                                                              |
| ------------------------------------ | -------- | ----: | ------------------------------------------------------------------------------------------------------------------------------------ |
| Raid Zone co-op                      | Claude   |   220 | Complete for scope; no browser/two-device check; svelte-check ran twice; Raid gaps left                                              |
| Pop the Bubble co-op                 | Claude   |    80 | Complete for scope; no browser check; one >120 s check fixed one error, not rerun                                                    |
| Silicon Grove co-op                  | Claude   |    82 | Complete for scope; no browser check; HUD pieces unseen                                                                              |
| UI/UX pass on game pages             | Claude   |   247 | 64 routes × 2 viewports; hit 5h limit; preview tabs vanished ~9×; 96 preview calls/7 errors; 4 commits untested                      |
| UI/UX pass on shell pages            | Claude   |   329 | Hit 5h limit/partial output; 13 commits; locale changed by another agent; full checks left to lead                                   |
| Audit non-rival endpoint shapes      | Claude   |    52 | Read-only report; Rust-bot friends/gifts broken vs client contract; squads/cloud save absent from all bots (Py included)             |
| Align bot rival API with contract    | Claude   |   127 | 5 commits, 63/63 Postgres tests; Podman storage workaround; gift endpoints left stubbed                                              |
| Performance and resource pass        | Claude   |   124 | Hit 5h limit; 8 commits; no build/full suite; no media converters; port 3023 used                                                    |
| Security audit and fixes             | Claude   |    70 | 9 fixes; 47/47 bot + 26 bot-rs tests; strengthened concurrency test; Podman workaround; skipped JS checks                            |
| Browser sweep games M-W              | OpenCode |    11 | Incomplete; port 3023; cold hydration/timeouts; zero reports                                                                         |
| Browser sweep games A-M              | OpenCode |     7 | Incomplete; same                                                                                                                     |
| Browser-check games 38-74            | OpenCode |    16 | Incomplete; slow hydration; boot splash; same                                                                                        |
| Browser-check games 1-37             | OpenCode |    14 | Incomplete; no report                                                                                                                |
| Audit games batch 1                  | OpenCode |    86 | Report (18 modes)                                                                                                                    |
| Audit games batch 2                  | OpenCode |   141 | Report; subagent depth-limit errors ×4; raid partial-coverage caveat                                                                 |
| Audit games batch 3                  | OpenCode |    78 | Report (18 modes)                                                                                                                    |
| Audit games batch 4                  | OpenCode |    53 | Report (12 modes)                                                                                                                    |
| Audit game loop performance          | OpenCode |    23 | Report                                                                                                                               |
| Audit home page performance          | OpenCode |    41 | Report; measured 66 cards not 74                                                                                                     |
| Canvas game template                 | OpenCode |    54 | Report; Fury has no AI opponent, no +page.ts/+layout.ts                                                                              |
| Squad relay API                      | OpenCode |    36 | Documentation report                                                                                                                 |
| Mode wiring checklist                | OpenCode |    60 | Documentation report; count 63 modes at the time                                                                                     |
| Grove cave underground               | OpenCode |    97 | Report; curl 000/no server caveat                                                                                                    |
| Grove cave underground               | OpenCode |    23 | No report                                                                                                                            |
| Grove world gates                    | OpenCode |    86 | Report; connection-refused/no server caveat                                                                                          |
| Grove hardware and server farm       | OpenCode |   154 | Report; stale Paraglide overlay; no browser check                                                                                    |
| Hackers breach variety and declutter | OpenCode |    56 | Report; curl 000/no server caveat                                                                                                    |
| Hackers breach variety and declutter | OpenCode |    91 | Incomplete; stale Paraglide plugin; patched node_modules track-message-call.js left behind; newer run inherited older implementation |
| Desktop pass A (wave 3)              | OpenCode |   116 | Complete report; inherited A wave 2's alignment edit; wave 2's BeachheadResources edits unaccounted                                  |
| Desktop pass A (wave 2)              | OpenCode |    60 | Incomplete mid-work; made alignment + BeachheadResources edits                                                                       |
| Desktop pass A (wave 1)              | OpenCode |    36 | No report; no edits; six simultaneous agents wave                                                                                    |
| Desktop pass B (later run)           | OpenCode |    93 | Report; dev server died mid-pass (bun run check), last 4 static-only                                                                 |
| Desktop pass B (earlier run)         | OpenCode |    40 | No report                                                                                                                            |
| Desktop pass C (later run)           | OpenCode |   157 | Complete report                                                                                                                      |
| Desktop pass C (earlier run)         | OpenCode |    36 | No report                                                                                                                            |
| Desktop pass D (later run)           | OpenCode |   105 | Complete report; server dropped once mid-pass                                                                                        |
| Desktop pass D (first wave)          | OpenCode |    41 | No report; dev server heavily loaded (8 parallel agents compiling), boot splash                                                      |
| Desktop pass E (later run)           | OpenCode |   130 | Complete report; server gone mid-pass                                                                                                |
| Desktop pass E (earlier run)         | OpenCode |    27 | Incomplete; preview tab stuck booting                                                                                                |
| Desktop pass F (later run)           | OpenCode |   175 | Complete report                                                                                                                      |
| Desktop pass F (first wave)          | OpenCode |    33 | No report; reads only                                                                                                                |
| Desktop pass G (later retry)         | OpenCode |    81 | Report; static-only (no dev server, not allowed to start)                                                                            |
| Desktop pass G (earlier run)         | OpenCode |    59 | No report; partial, improvised stale prerender server/port 4399                                                                      |
| Desktop pass H (later retry)         | OpenCode |    94 | Report; static-only                                                                                                                  |
| Desktop pass H (earlier run)         | OpenCode |    53 | No report; partial                                                                                                                   |
