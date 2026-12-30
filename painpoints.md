# Pain points and subagent struggles

Retrospective for the multi-agent work on World War 3 in this repository, 2026-12-21 → 2026-12-23. Written 2026-12-30 from the main thread's activity, the commit history, and the 43 subagent threads spawned by the related work in this checkout.

The goal is a blunt record of where time went, what broke, what the subagents could not finish, and what would make the next run smoother.

## Scope

**Main thread work covered here**

- Steel Arena HUD moved from the bottom to a compact top row so landscape play has more room.
- Squad multiplayer: Rust bot squad endpoints and `/ws/squad` relay, app-wide squad store, invite toast, presence, shared match sessions, and deployment of the bot image.
- Login page, session persistence after a Telegram login, join links landing in the right game, squad dialog cleanup, custom scrollbars, game avatars in tanks/bubbles, squad button kept in-game and on the home page, leader-only match start.
- Squad co-op: Steel Arena, Pop the Bubble, Silicon Grove, Raid Zone.
- Visual sweep of the 65-game catalog and HUD-overlap fixes for Shootdown, Run Comrade and Dome.
- Engagement overhaul of five games: Punchline (boxing), Steel Arena, Pop the Bubble, Purr Pentagram and Silicon Grove.
- Purr Pentagram multi-night run (grooming, wards, charms) and Silicon Grove find streak + region-index rewards.
- A real co-op identity bug found while play-testing Grove (`fd78d1d6`).

**Subagent work covered here**

- 43 subagent threads exist in this checkout. Nine were Claude-backed (three co-op implementers, two UI/UX sweeps, four backend/perf/security audits) and 34 were run on the free OpenCode model.
- They came from sibling threads ("Squad multiplayer fixes", "Steel Arena and Pop the Bubble", "Expand Game Modes and Screens"), not from this thread itself. This thread never delegated.
- 13 of the 43 threads ended mid-work or without a final report. At least eight assignments have duplicate threads (Desktop pass A has three).

---

## Top pain points at a glance

1. **Host and provider interruptions repeatedly killed work mid-edit.** Two out-of-memory kills, two Claude rate-limit stops, one 5-hour limit during compaction, one more 5-hour limit, and one transient `Too many requests` error. Each resume started with "check what survived".
2. **A single shared dev server on port 3021 was the dominant infrastructure failure for subagents.** It was down, busy, hydrating slowly, holding a stale Paraglide plugin, or killed mid-pass by another agent's `bun run check`. Subagents were usually forbidden to restart it, so a large share of "verified" work was static analysis plus targeted tests only.
3. **Visual verification on a text-only model needs workarounds.** Screenshots cannot be read, headless overlay scrollbars are not drawn, canvas visuals cannot be judged from the DOM, and this session had no viewport-resize tool — so viewports had to be emulated with hidden iframes and checked by measuring rects/computed styles.
4. **Driving games through synthetic DOM events is unreliable.** Pointer handlers live on container elements, not the SVG nodes, keyboard play needs focus/anchor/mood state, and timing-based minigames need manual stepping. Most play-tests ended up calling store methods directly.
5. **Some tests are brittle fixtures, not product bugs.** Random crates, a 500 ms window racing a ~560 ms shell, a 2.5 s spawn shield, socket presence frames arriving first, and wrong bot test expectations each cost a debug cycle.
6. **Heavy checks are fragile on this host.** `svelte-check` exceeds 300 s or returns nothing under load, gets killed by memory pressure, and must run alone. The full vitest suite is 397 files / 5,435 tests and imports ~6,850 modules.
7. **The changelog script fights the formatter.** `scripts/changelog.ts` strips ~810 blank lines that `bun fmt` puts back, auto-commits and auto-pushes, stacks summary lines, and refuses to run with a dirty changelog — causing pure-churn commits and manual repairs.
8. **Parallel agents in one shared checkout and one shared dev server caused collisions.** Duplicate threads, another agent's uncommitted edits in the same files, a canvas owned by the perf agent edited by the UI/UX agent, and inconsistent rules on whether subagents could start the server or run tests.
9. **Co-op has subtle shared-world traps.** A placeholder identity (`me`) instead of the real player id silently revokes keepership, stops card growth and cancels harvests after 6 s with a bogus "a mate was first" banner. Pausing as host froze every mate until fixed.
10. **The Paraglide/TypeScript/i18n workflow produces silent traps.** New keys need `bun run i18n:compile` first; the dev server's stale Paraglide plugin throws `ENOENT ... track-message-call.js` once messages are edited after a dependency upgrade; message edits reload the page and wipe in-memory dev squads.

---

## Part 1 — Pain points in the main thread

### 1.1 Interruptions, provider limits, and memory kills

| UTC time         | Run | What happened                                                                                                     | Impact                                                                                               |
| ---------------- | --- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 2026-12-21 22:40 | 28  | `Claude API rate limit reached. Try again later.` after "Usage credits ran out before the response was finished." | Stopped during the Steel Arena / Pop the Bubble engagement pass mid-edit.                            |
| 2026-12-22 19:26 | 30  | `Killed: out of memory.`                                                                                          | Purr Pentagram work interrupted; background `svelte-check` and browser checks died with the session. |
| 2026-12-22 21:02 | 31  | `Error during compaction: You've hit your 5-hour limit · resets 12am (UTC)`                                       | `/compact` could not complete; the context handoff had to be retried later.                          |
| 2026-12-23 00:04 | 33  | `Killed: out of memory.`                                                                                          | Cut off the first Grove continuation while a type check was running in the background.               |
| 2026-12-23 08:12 | 32  | `Claude API rate limit reached. Try again later.` / "You've hit your 5-hour limit · resets 10:20am (UTC)"         | Another stop before the user sent "Continue".                                                        |
| 2026-12-30 00:34 | 37  | `Too many requests. Please try again later.`                                                                      | Transient, during this retrospective's transcript paging.                                            |

The main thread also went through **6 compactions and 4 context handoffs**. In the final handoff, 94 items were selected and **814 items were omitted**, so the resuming model had to recover missing detail from the activity log; some details were only recoverable by paging back through 1,800+ items.

What made resuming expensive:

- Every resume had to answer "what edits landed and what is still running?", then re-run the interrupted check. One "continue" began with a git status, then `svelte-check` (clean), then 166 Purr tests, then formatting/lint, then the full suite.
- A killed `svelte-check` means the work is **not verified**; one run had to be redone alone after a timeout produced no output at all.
- Provider usage limits hit the subagents too: several Claude subagent threads carry "Agent terminated early due to an API error: You've hit your 5-hour limit" or their final report only exists because the parent recovered a partial answer.

### 1.2 Host load and memory pressure

- The host has a 12 GiB RAM budget shared with always-on services. During the Purr Pentagram work the **load average reached ~300** and an unrelated background service was using close to 10 CPU cores. `svelte-check` was killed by the 300 s timeout; a later run with a 115 s budget produced no output and had to be repeated alone.
- `bun --smol` helps, but `NODE_OPTIONS=--max-old-space-size` is useless because the node-looking processes are Bun in node-compat mode.
- The applied rules that worked: check `free -h`, run **one** heavy job at a time, wrap every run in `timeout`, prefer `bun --smol`, never start a second full check while one is running, and treat `svelte-check` growing past ~1 GiB as stuck.

### 1.3 Browser and visual verification friction

The visual checks were real but slower and weaker than they should be:

- **Text-only model.** Snapshots return structured page state, not viewable images. Everything was verified by DOM geometry, computed styles, visible text, and store state exposed as `window.__ww3_<mode>`.
- **Overlay scrollbars are not painted headlessly.** Custom scrollbar styling (`35f8e81e`) could only be proven through computed styles in both themes: `scrollbar-width: thin`, transparent track, `rgba(17,17,17,0.35)` light thumb vs `rgb(90,115,158)` dark thumb, plus the WebKit pseudo-element rules.
- **No viewport-resize tool in the session.** Viewports were emulated by appending hidden iframes at 390×844, 844×390 and 320×568 and measuring inside them. This involved:
  - polling for the store to appear inside the iframe (one cold check took 5.5 s);
  - iframes sharing `localStorage` with the main tab, so verifying the persisted streak chip required persisting the save first, then resetting it;
  - cleaning up the iframes and the temporary save state afterwards;
  - measuring `scrollWidth - innerWidth`, bounding rects for off-screen overflow, and every button/link under 32 px.
- **Blank page after edits.** After `i18n:compile` or a large edit, Vite re-serves thousands of recompiled message modules and the page is blank for a while. The agent had to wait, retry, and state explicitly "blank only because the dev server is re-serving thousands of recompiled message modules".
- **Reloads wipe dev state.** Regenerating i18n files or a hot reload wiped the in-memory dev squad/identity; one friend-fight check had to re-seed the two tabs. In Punchline, the blue boxer looked charcoal only because the guest had no avatar/skin data in the current session; the investigation required reading the render code and reseeding.
- **Code-mode sandbox limits.** `setTimeout` is not available in the Code Mode `execute` sandbox (`ReferenceError: Unknown identifier 'setTimeout'`); waits must be done inside a page-side `new Promise(...)` with `setInterval`, or by polling from separate calls. A stray semicolon in an `execute` program produced a bare `SyntaxError: Unexpected token ';'` with little context.
- **One game check was done by synthetic DOM events on the wrong target.** See 1.4.

What could not be verified directly this way: whether a canvas drawing actually looks good (cats, ring art, arena effects, weather) and whether an overlay scrollbar visually matches. Those relied on code review, state assertions and geometry only. This is the biggest honesty gap in the "visual check" claims.

### 1.4 Driving games: synthetic events vs store calls

Play-testing via DOM events failed in several places:

- **Purr Pentagram cats are SVG `<g>` groups with `role="button"`.** Dispatching `pointerdown`/`pointerup` on the `<g>` did nothing because the pointer handlers are on the board `<svg>` (`role="group"`), using pointer capture and coordinate conversion. Keyboard `Enter` on the focused `<g>` fires `keySelect`, but the first press only sets an anchor and the second press connects; at the start the cat also needs to be pettable (mood above `UNSETTLED_MOOD`). Dispatching 40 Space presses only got moods to 0.05–0.1, so the chain stayed empty. The rules are covered by 166 tests, so the play-test fell back to `game.keySelect(...)` / store calls.
- **Grove harvest** needed direct store driving: `game.world.player` placed on a spawn, `game.harvestNearby()`, then a `game.step(16)` loop until the needle sat inside the zone and a click on the `aria-label="Cut"` button.
- **Grove's Interact button priority became a UX bug in its own right.** When a card and a shop are both in range, Interact opens the shop first; the card cannot be harvested without walking away or closing the panel. That friction remains unresolved.
- **Synthetic UI automation often had to be replaced with `window.__ww3_<mode>` calls** (e.g. `window.__ww3_grove.save`, `.world`, `.harvestNearby()`, `.pendingRegionReward`, `.collectFound()`). This is fast and deterministic but means the test exercises the store, not the input pipeline.

### 1.5 The co-op identity bug found during play-testing (worst hidden bug of the batch)

While trying to harvest a card solo in Grove, the harvest was denied after 6 seconds and a banner said "a mate was first" even though there was no squad.

Root cause chain:

- `GroveGame.coopOpen()` opens the coop session and calls `coop.host(...)` immediately.
- At that moment the squad relay link has not resolved the player's id yet, so `CoopSession.you` returns the fallback `'me'`.
- `host()` stores `keeper = 'me'`. When the relay later connects and returns the real id (`dev-...`), `you` changes but `keeper` stays `'me'`.
- `keeping` is `keeper === you` → false forever. The world stops growing cards, nothing sends snapshots, and a harvest claim is never granted; after `CLAIM_GIVE_UP_MS` (6 s) it is denied with the "taken" notice.
- Fix (`fd78d1d6`): in `tick()`, remember the last identity and, when `you` changes, if the keeper was recorded under the old placeholder, move the keeper to the new id. Regression test added in `session.test.ts`.
- Why it hurt: the symptom (bogus "mate was first" notice) points at coop take-over logic, while the real defect is an identity hand-off race that only appears when the match starts before the relay knows who you are. The same placeholder gap could affect any game using `CoopSession` with a late-resolving squad link.

Related co-op/state issues fixed in this thread:

- Pausing as the host in Steel Arena froze the shared world for every mate; fixed so pausing is local and the shared loop keeps running; pause copy corrected to say the world keeps running (`b833665b`, `4b5fc703`, and `coop_paused_hint`).
- Pop the Bubble's crown covered the mate's name; lift names above the crown (`4b5fc703`).
- The co-op pause card's "Nothing moves until you resume" was false in a shared world; wording fixed.
- Boxfight guest fights: guest input sequence reset vs host expectation, no guest sound/effects, slow-mo handling, and a logged-out guest rendering as a charcoal blue boxer. Fixed with skin/avatar fallbacks and protocol handling (`9daeb700`).
- Online presence went stale because the invite toast was documented as mounted once in the root layout but never was; mounted app-wide. `in_raid` was never reported.
- Invite/share links always landed in Raid Zone regardless of the game they came from; join links now carry the source game (`fc6314a5`).
- An old browser tab's stale online entry made an invite go to the wrong member; the squad link was used instead.

### 1.6 Deployment and backend friction

- **Squad join failures were a deployment bug, not a code bug.** The production container was running a two-day-old bot image. A plain service restart reuses the local image; it never pulls the freshly built one. Proving the code was correct required a full local stack: Postgres, the Rust bot, and the web app.
- The client only accepts an `https://` API URL and the bot only allows configured origins; a local repro needed a temporary localhost allowance (reverted afterwards).
- The deployment checkout was "stuck on rewritten history" and needed a force-sync before it would match the remote.
- Once fixed, validation was solid: 70 bot tests against real Postgres, a live two-client relay check, and socket handshake tests. But getting there took diagnosing deployment state via image digests and service state first.
- The bot itself was missing all squad endpoints and the `/ws/squad` relay in the Rust rewrite (Python was the reference); the client UI already existed, so the failure looked like a client bug at first.
- Test expectations were wrong twice in bot tests (a 3-player squad fits all three; a squad of one dissolves), and socket tests had to skip presence events before the frame under test.
- The squad relay has hard payload limits by design (frame size, act caps). Subagent snapshots had to fit: Raid Zone's crowded raid snapshot measured 8.7 KB under a 9.5 KB test ceiling (caps: 64 enemies, 48 enemy shots, 32 shells, 32 hostile fires, 24 loot, 6 sandstorms); Grove's full world is ~2.9 KB, a light update ~55 bytes.

### 1.7 Tests and checks

Brittle test fixtures encountered one by one:

- **Steel Arena boss test:** a random crate could sit between the tank and the boss, blocking shots. Fix: pin positions.
- **Steel Arena gun timing:** the gun fires during the 50 ms setup, so its next shell lands around 560 ms while the test only ran 500 ms. Fix: extend the window.
- **Pop the Bubble co-op test:** a new 2.5 s spawn shield meant a mate could not be eaten yet. Fix: wait out the shield and add tests for the rule itself.
- **Bot tests:** wrong expectations on squad capacity and dissolution; presence frames arriving before the tested relay frame.
- **Message coverage:** every new key must exist in all six locales (`en`, `de`, `fa`, `ar`, `uk`, `ru`), with real Persian/Arabic/Russian/Ukrainian text. Adding 32 Purr keys and 2 Grove keys meant touching six JSON files each time, then running `bun run i18n:compile` before type-checking; tests in each game catch missing keys late.
- **Locale-safe formatting and RTL** were flagged as unresolved in several sweep reports (fa ZWNJ gaps, left/right-specific canvas styling).
- **Strict typing in test fixtures:** one commit (`c06b90be`) just typed the shared look fixture as `AvatarLook` after a test type error.

Check sizes and failures:

- Web: 397 test files, 5,435 tests passing at the end; 5,431 earlier in the session; full run took ~32 s and evaluated 6,852 modules. It is not huge, but on this host it counts as a heavy job that can kill `svelte-check` or the dev server if run concurrently.
- `svelte-check` is the fragile one: no output when contended, 300 s timeout killed, occasional 0 errors after rerun. Also a subagent ran it twice because the first run "printed nothing I could read".
- Lint baseline is not clean: 25 pre-existing warnings across the repo. Three warnings in Steel Arena files came from this thread's earlier edits (`MAX_STAT`, `BASE_BARREL_LENGTH`, unused `mix`/`mixed`/`vehicleGradient` helpers) and were cleaned in `9cb29457` (55 deletions). Any "lint passes" claim had to be qualified by filtering to touched files.
- One subagent's report noted that the guessed store test path did not exist, so the test command matched nothing and silently "passed". This is a trap for targeted test commands.
- Lint/format must be run through the bun wrappers; calling prettier/eslint directly is forbidden.

### 1.8 Changelog and git workflow pain

The project changelog is a UTC-day list generated/folded by `scripts/changelog.ts`. It caused repeated churn:

- Running the script rewrote `CHANGELOG.md` and normalized away **~810 blank lines** (`a4824aed`, 817-line diff). All 52 older day sections survived, but the diff looked like wholesale deletion.
- `bun fmt` then added the blank lines back (`56ff07cc`, +811 lines), only for the script to remove them again on the next run (`723677f1`). This produced two pure-format commits around every feature commit.
- The script auto-commits (`docs(changelog): YYYY-MM-DD`) and pushes. When its output was piped through `head`, the commit was created but the push never ran, leaving 5 commits ahead of origin. (Also, the script screens its own commit subjects after the fact; it is not a safe side-effecting script to truncate.)
- Passing a summary argument when one already existed stacked a second summary line instead of replacing it. The duplicate line had to be edited by hand twice (`3de88c34`, then `9e689aff`).
- The script refuses to run if `CHANGELOG.md` is dirty. After hitting that guard, the agent reverted the file and hand-edited the day's section to keep the formatter's style.
- Commit hygiene: one-line Conventional Commits with required scope and a capitalised subject; no hard wrapping; per-feature commits; explicitly staging files because other agents sometimes had edits in the same checkout.

### 1.9 Architecture and codebase friction

- **Large files and wide blast radius.** Grove alone has a 2,037-line page, 2,365-line renderer, 1,098-line world, 993-line store; Raid Zone is ~12.5k lines. Changes to one game often touch rules, store, renderer, page and tests.
- **SpannerCG exploration was noisy for some queries.** A query for `grove/render.ts` / `drawGrove` returned unrelated model code (`grain/drawScene.ts` etc.) instead of the requested file; falling back to targeted reads/greps was faster. (The repo does have `.spannercg`, so it is worth trying, but do not trust blind output.)
- **"Groming" was ambiguous.** The user asked to improve "boxing game and groming"; no mode id or name matched "groming". The agent took it as Silicon Grove (the co-op foraging game) while making sure Purr Pentagram's cat grooming was covered too. That inference turned out to be large scope with no clarification.
- **Mode list is mirrored in several places** (registry, styles, avatar unlocks, messages, OG images, tests), documented in `docs/agents/game-modes.md`; adding or touching modes needs the checklist.
- **Shared message files** are the merge hot-spot: parallelizing the five-game engagement work across subagents was rejected specifically because `messages/*.json` would get tangled, plus memory limits meant five parallel agents were unsafe. The work was done sequentially at the cost of many context compactions.
- **Backend/frontend contract drift:** the Rust bot rewrite was missing friends/gifts/squads/cloud-save endpoints against the Python reference; a whole audit and repair thread was needed (and left `gift_look`/`claim_gift` as `NOT_IMPLEMENTED`).
- **Host tooling gaps:** no ffmpeg or image converter available for re-encoding 1.6 MB of wav files / large PNGs; no screenshot viewer for a text-only model.

### 1.10 Game-specific issues that took iteration

- **Punchline (boxing)** was the biggest visual rewrite: tiny stick figures in an empty ring. Iterative fixes after viewing ring states: black stars covering faces, crowd not visible, elbows bending across faces, hit flash lingering through the referee count, "FIGHT!" needing screen-space placement, combo label hidden behind the HUD (raised, then clamped below bars), and a guest boxer rendered charcoal.
- **Steel Arena** needed abilities, supply drops, kill streaks, fuel dumps, shared boss XP, and keeping the shared simulation running while a player pauses. A minimap/arrow overlap was noted as still open when work moved on to Pop the Bubble; check current code before treating it as open.
- **Pop the Bubble** firewall visuals (pink outline on the core), golden model arrow pointing at something already visible (removed), chips clustering poorly (clustered near landmarks), crown covering mate names, misleading pause copy.
- **Purr Pentagram:** the riddle panel filled the screen and pushed the cats below the fold → layout rework; the brush was invisible because `petting` was not reactive; burrs did not float with the possessed cat; star/icon glyphs were not filled; a stale notice remained after a win; the riddle intro pushed the current clue off-screen in landscape.
- **Silicon Grove:** region completion had no reward at all (index just showed `(found/total)`); added one-time region rewards (80% of card catalogue value, from ~120 coins in the first region to ~2,750 in the last) and a find streak (+10% coins per good/perfect cut, capped at +50%, rough cut breaks it) plus HUD chip and dialog lines. Region-completion had to be tested by fabricating the collection in the page context, then harvesting the last missing card through the real dialog.

---

## Part 2 — What the subagents struggled with

### 2.1 Snapshot of the 43 subagent threads

| Group                                                                                                                  | Threads | Model    | Outcome                                                                                                     |
| ---------------------------------------------------------------------------------------------------------------------- | ------: | -------- | ----------------------------------------------------------------------------------------------------------- |
| Co-op implementers (Raid Zone, Pop the Bubble, Silicon Grove)                                                          |       3 | Claude   | Reported complete for their scope; no browser checks by instruction                                         |
| UI/UX sweeps (game pages, shell pages)                                                                                 |       2 | Claude   | Large sweeps, fixed many issues; both hit the 5-hour limit during their runs; left verification to the lead |
| Backend, performance and security audits (non-rival endpoints, rival API alignment, performance & resources, security) |       4 | Claude   | Findings/fixes done; perf thread hit the 5-hour limit; several explicitly skipped full checks               |
| Browser sweeps (A-M, M-W, 1-37, 38-74)                                                                                 |       4 | OpenCode | All four ended mid-work; no final report                                                                    |
| Game audits and research (audit batches 1-4, loop perf, home perf, canvas template, squad relay API, mode wiring)      |       9 | OpenCode | Reports produced; no browser needed                                                                         |
| Desktop passes A-H                                                                                                     |      15 | OpenCode | 8 completed reports; 7 threads ended mid-task or with no report                                             |
| Grove and Hackers threads (cave underground ×2, world gates, hardware & server farm, Hackers breach ×2)                |       6 | OpenCode | Mixed; several blocked from browser checks by a missing/stale dev server                                    |

Of the 43 threads, **13 ended mid-work without a final report** (browser sweeps A-M/M-W/38-74/1-37; Desktop passes A, B, C, E, G, H duplicates; Hackers duplicate; Grove cave duplicate). At least eight assignments have a duplicate thread (Desktop pass A has three), likely retries after interruption or cancellation.

### 2.2 Co-op implementer subagents

All three were given narrow scope, told not to commit/push, and not to start a dev server. They all delivered code plus targeted tests, and all three were explicit about what was not verified:

- **Raid Zone co-op** (11 files, 124 tests): "I only ran the tests in the browser-free suite; nobody has played it on two real devices yet." It had to run `svelte-check` twice "because the first run printed nothing I could read". Known gaps it reported: hits on mates judged at their last reported position (0.1–0.2 s lag); mirroring players didn't get the jammer helmet, sandstorms catching them, or knockback from their skills; up to ~80 ms of queued acts can be lost when the keeper leaves; mirroring players get no wave-cleared or vote-result popups; the pause screen didn't say the shared world keeps running (needed six locales); join only in the lobby, not on the results screen.
- **Pop the Bubble co-op** (68 tests): "the one svelte-check run found a single error in the whole project, which was mine and is now fixed. Nothing is committed or pushed. I did not open the page in a browser, so the new HUD chip and the join buttons have had no visual check yet." The crown-over-name issue and the false pause copy were exactly the kind of HUD/UX bugs that a no-browser check would miss; both were fixed later (`4b5fc703`).
- **Silicon Grove co-op** (12 files, 126 tests, 19 new): "I didn't do a browser check, no dev server per your instructions, so the new HUD pieces haven't been looked at on screen. Nothing is committed." It measured snapshot size (2.9 KB full world, 55 B light update) and added one new key in six locales.

Common struggle: they could not exercise a second real client, could not view the page, and had to hand over uncommitted changes to the parent for integration and visual verification. The parent then found/missed bugs that a single look would have caught (crown overlap, pause wording). The "one svelte-check run" limit was also unrealistic — one run was unreadable.

### 2.3 UI/UX sweep subagents

**"UI/UX pass on game pages"** (247 items):

- Swept the start screen of all 64 play routes at 320×568 and 667×375 (128 page loads). Did not sweep 1280×800, nor game-over/pause/restart/tutorial/RTL.
- Hit the 5-hour API limit mid-run (transcript shows the early-termination error), then continued/resumed.
- Reported: "**T3 preview tabs kept vanishing for all agents at once, about nine times in my session.**" Also "beachhead once failed to load a code chunk (`nodes/1.js`), probably from hot reload."
- Worked around small-screen density by rendering via an offscreen iframe (~500 px backing width at dpr 2 was too blurry).
- Fixed four commits locally, unpushed; ran no unit tests, svelte-check or build "as you asked".
- Left a list for the lead and other agents: raid weapon links 20px tall, dronewall list / hackers chips extending past the screen edge, redsquare/runcomrade canvases hidden at load, 8 modes missing `data-playfield` for RTL, firewall/grove left-right styles not mirrored in RTL, warroom canvas blurry at ~500 px backing width. Edited `KillswitchCanvas.svelte`, which belonged to the perf agent — flagged as "tell them", showing file-ownership overlap.

**"UI/UX pass on shell pages"** (329 items):

- Also hit the 5-hour limit ("Agent terminated early due to an API error: You've hit your 5-hour limit", partial output recovered). Noted "Hydration is slow under load".
- Fixed 14 issues in separate local commits, unpushed; verified fixes at the failing viewport and closed tabs.
- Left the lead a checklist: run full svelte-check/lint/format/tests/build, add the changelog entry; plus unresolved items (telemetry `<p>` in `<dl>`, many fa game strings missing ZWNJ, etc.).
- Only spot-checked locales (fa, de, ru), not all six.

Common struggles: 5-hour limits, preview tabs disappearing across agents, slow hydration, huge route matrices, and a rule against running full checks that dumped all verification debt on the lead.

### 2.4 Desktop pass subagents (A–H)

Most desktop passes were assigned to review 8 screens each at 1280×800 and 1920×1080. The environment defeated most of them:

- **No dev server at all** was the norm for several:
  - Desktop pass G (20b2…): "No dev server is running on port 3021 (`curl` → `000` for all eight routes) and this pass is not allowed to start one, so the in-app preview tools had nothing to attach to. Input/space verdicts below come from reading each page and its components/store, plus targeted vitest… No rendered measurements were possible."
  - Desktop pass H (a210…): same situation — static review + targeted vitest only.
- **Dev server died mid-pass:**
  - Desktop pass B (564c…): "The :3021 dev server went down after the first four screens (another agent was running `bun run check` on this shared host) and must not be restarted, so the last four are static analysis + targeted vitest." Earlier it noted "The page needed hydration time. Re-running the measurements with a wait for the app to render".
  - Desktop pass D (fbc8…): "the dev server at :3021 dropped once mid-pass and was restarted by another session (I never started/restarted it)."
  - Desktop pass E (3a1b…): "The dev server is gone so I can't add more browser evidence right now. I'll fix the concrete keyboard issues I found and retry the server before wrapping up."
- **Preview tab stuck:** Desktop pass E (c0cd…): "The preview tab is stuck booting (dev server is shared and busy). I'll keep gathering evidence in the background while I read the next modes' code." That thread ended without a final report.
- **Incomplete duplicates:** Desktop passes A (b645, 7323), B (1e33), C (8515), E (c0cd), G (ed6f), H (84f3) all ended mid-task or with no assistant message, on top of a completed run of the same title. Desktop pass A has a third run.
- **Shared-component findings repeated by several passes** (so they are real, and still often unfixed as of the reports): `InteractiveTutorial` is not a real modal (no `role=modal`, focus escapes, capture-phase Enter/Space advances behind the spotlight, Skip 30px/Next 34px); `PauseOverlay` focuses Resume but has no focus trap/return and Escape doesn't resume; `GameOverModal`'s hide-results toggle is 27px; several modal overlays don't trap focus; GameShell non-wide games are capped at 768px even at 1920 (deliberate design call).
- **Good work happened anyway:** when the server was up, these passes produced concrete measured fixes (e.g. gpugrid rack overflow, maginot canvas overflow, merge arrow keys under celebration, grain Space stolen from Pause, chess promotion dialog semantics, falklands shortcuts firing behind tutorial). Where the server was absent, the reports were honest about being static-only.
- **Pre-existing dirty tree:** one pass left an uncommitted cursor tweak on the alignment page because it was already in the tree; another agent's `GameShell.svelte` modification sat in the tree during the perf pass. Subagents could not safely tell "mine" from "someone else's".

### 2.5 Audits, backend, performance and security subagents

- **Audit games batches 1–4:** 18 modes per batch, medium depth; valuable finding lists (e.g. vault game-over state, droneworks repair, merge timer cleanup, chess save validation). Audit batch 2 noted a coverage limit: "raid is 12.5k lines; I audited the page, store, profile validation and quests, not every rules module, so its 'further defects' confidence is lower than the other games." No browser needed; no blockers reported.
- **Audit game loop performance / home page performance:** concrete hot-path lists (per-frame gradients, vignettes, eager flag images — 105 flags loaded eagerly, portraits, etc.). Home-page report noted the measured mode card count was 66, not 74 used in the task.
- **Audit non-rival endpoint shapes:** found the Rust bot missing friends, gifts, squads and cloud save entirely; compared with the Python implementation from git history.
- **Align bot rival API with contract:** wire-shape bugs (incoming ids parsed as numbers though client sends strings) fixed in five commits, 63/63 tests with a throwaway Postgres 16 container; left `gift_look`/`claim_gift` as `NOT_IMPLEMENTED` (still stubbed in `bot/src/main.rs` today).
- **Security audit and fixes:** nine fixes, bot tests against real Postgres, skipped JS suite/svelte-check/build as instructed; left deployment verification notes.
- **Performance and resource pass:** hit the 5-hour limit and resumed; 8 local commits, unpushed; could not verify everything (curling loop change not browser-checked; build and full suite not run). It noted `GameShell.svelte` modified in the tree by someone else. It left some idle canvas loops and per-frame gradient work undone with reasons, and could not re-encode assets because the host lacks ffmpeg/image tooling.
- The recurring struggle here: broad scopes (18 games, whole endpoints surface, whole performance surface), instructions to skip full checks, and interruptions at the 5-hour limit, leaving integration and final verification to the parent.

### 2.6 Dev-server and Paraglide failures that blocked subagents

These specific reports are the clearest evidence of shared-environment pain:

- **Stale Paraglide dev server:** "The already-running dev server on 3021 holds a stale paraglide version in memory; any message edit makes it throw `ENOENT … track-message-call.js` and it shows a Vite error overlay (no canvas, no game). That is a pre-existing process/environment mismatch, and I was not allowed to restart the server. A fresh dev server should render normally; the route itself answers 200." (Grove hardware and server farm)
- **Stale plugin after dependency upgrade:** "The dev server's paraglide plugin is stale after a dependency upgrade (it runs 2.x code against the 3.5.1 package on disk, missing one runtime file). I'll try a minimal, non-destructive repair of the missing file…" (Hackers breach, duplicate run)
- **No server:** Grove world gates: "The dev server isn't running on 3021 (connection refused), and I'm not allowed to start it… The HTTP check could not be run for that reason; no Vite error overlay was observed since there is no server."
- **No server:** Grove cave underground: "`curl` to the dev server on port 3021: connection failed (000) - the dev server is not running, and per instructions I did not start or restart it."
- **Browser sweeps:** "Navigation timed out on one route (likely first-time Vite compile). Retrying with `readiness: 'none'` + polling…"; "The page just hydrated slowly on the cold dev server… I'll raise the wait cap and batch the games…". Both sweeps (A-M, M-W, 38-74, 1-37) ended without a final report.
- **Port 3021 is shared across all agents on the machine.** Any agent's `bun run check`, i18n compile, or restart takes it down for everyone; some agents were told to restart it, most were told not to. Nobody could coordinate.

### 2.7 Shared-tree and ownership collisions

- Subagents worked in the **same working tree** (`ww3-sv`) with no worktrees. Evidence of overlap:
  - Hackers breach agent "picked up the in-progress breach-cipher work already present in the shared tree".
  - Grove hardware agent: "the tree already contains another agent's hackers changes" and "the hackers files were not touched".
  - UI/UX game-pass agent edited `KillswitchCanvas.svelte` and asked that "the perf agent" be told, because that file belonged to perf.
  - UI/UX pass on shell pages did not touch `GameShell.svelte`.
  - Perf agent: "`GameShell.svelte` is still modified in the tree; it isn't mine and I didn't touch it."
  - Desktop pass A left a pre-existing uncommitted `cursor: pointer` tweak on the alignment page in place.
- Several subagents produced **local commits** (UI/UX passes, bot alignment, perf, security), while others explicitly left work **uncommitted**. Parents had to integrate, run full checks and push; multiple agents mentioned "the lead still needs to…".
- Duplicate assignments (Desktop passes, Hackers, Grove cave) suggest retried or cancelled delegations; the retries are the incomplete ones. No isolation meant both copies could read the same dirty tree.

### 2.8 Verification gaps passed up the chain

- Co-op subagents: no browser check, no second client, no visual HUD check.
- UI/UX game pages: "I checked the fixes in the browser but ran no unit tests, svelte-check or build, as you asked." No 1280×800 sweep, no game-over/pause/restart/tutorial/RTL.
- UI/UX shell pages: full checks left to lead; only spot-checked locales.
- Performance pass: build/full suite not run; one loop change not browser-checked.
- Security audit: JS suite, svelte-check and build not run.
- Bot rival alignment: no TS checks run (by design, TS untouched).
- Many desktop passes: static-only when the dev server was missing.
- The main thread ultimately ran the full 5,435-test suite, svelte-check, lint and format checks itself. That was necessary but expensive after every resume.

### 2.9 How the work recovered

Despite all of the above, the batch shipped: 9 Claude threads and the completed OpenCode threads produced useful, concrete fixes; the main thread cleaned up the gaps, played all 65 games, fixed three HUD collisions, overhauled five games, and verified the co-op path between two browser tabs. The subagent reports that were honest about what they could not verify were the most useful ones — their "not checked" lists became the lead's follow-up checklist.

---

## Part 3 — Root causes

1. **Single shared dev server + single shared checkout for many parallel agents.** Port 3021 has no per-agent isolation, no ownership, and no coordinatation. Any heavy check from one agent starves another's browser verification; dirty edits from overlapping passes create uncertainty.
2. **Environment fragility compounded by dependency drift.** The Paraglide version mismatch between the long-running dev server and the upgraded package produced Vite error overlays on message edits; `i18n:compile` reloads wipe in-memory game state; cold starts and thousands of message modules make first loads slow enough to time out navigation and preview tabs.
3. **No stable browser-verification contract.** Preview tools vanish, hydration is slow, no resize tool in this session, no screenshot viewing on a text-only model, and overlay scrollbars/canvas aren't measurable. The fallback is DOM/store assertions, which miss visual bugs like the crown covering a name or the "phase 2" hiding.
4. **Provider limits and host memory limits are treated as normal events.** Rate limits, 5-hour caps, OOM kills and `/compact` failures all recurred; resuming always costs a re-read/re-run cycle. Context compactions drop detail (814 omitted items in the last handoff).
5. **Long, broad tasks with instructions to skip checks** push verification to the lead, where it becomes a bottleneck. Good narrow scopes (co-op subagents) worked; broad sweeps with no server died or degraded to static-only.
6. **Generated artifacts and side-effecting tooling.** `scripts/changelog.ts` auto-commits and auto-pushes, fights the formatter, and alters the whole file's blank lines; `i18n:compile` writes thousands of files in `src/lib/paraglide`; the dev server keeps stale in-memory state after dependency upgrades.
7. **Brittle rules under time/randomness.** Tests depend on exact timing windows, random crate placement, spawn-shield timing and inclusive window comparisons. They test real behavior but are not robust to unrelated changes.

---

## Part 4 — Practices worth keeping or adopting

Things that demonstrably helped:

- **Fail loudly and re-verify after interruptions.** On each resume: `git status`, `git log`, check what commands are still running, then rerun the interrupted check (and only then continue). The type check that timed out was explicitly not counted as a pass.
- **Run through `bun --smol` with timeouts, one heavy job at a time.** Run `svelte-check` alone; never alongside the full suite or another agent's heavy check.
- **Use `window.__ww3_<mode>` and direct store stepping for deterministic play-tests**, and still test the real click path at least once where it is cheap (Cut button, Keep it, Buy, etc.).
- **Measure layout with actual geometry** (`getBoundingClientRect`, `scrollWidth - innerWidth`, tap target sizes) across phone/landscape/desktop viewports. Hidden iframes work for viewport emulation, but wait for hydration, clear persisted test state, and remove the iframe afterwards.
- **Write a regression test for every real bug found** — the `CoopSession` placeholder-id test, the region reward claim-once test, the streak cap/break test, the pop spawn-shield rule, and the bot / relay tests all pay for themselves.
- **Keep new `messages/*.json` keys together and compile i18n before type-checking.** Use real translations in all six locales; never rely on missing-key coverage tests as the first line of defense.
- **When delegating:** give each subagent a disjoint file scope, state clearly whether it may run the dev server/checks, give it a way to verify (or explicitly own the verification debt), and avoid duplicate assignments. Worktrees or isolated copies would remove the shared-tree race. At minimum, tell the lead which files are being edited.
- **For the changelog:** expect blank-line churn; run `scripts/changelog.ts` as the last step, on a clean changelog, without piping through `head`; do not pass a changing summary argument repeatedly; when it misbehaves, revert and hand-edit one day's section rather than fighting it.
- **Treat the local dev server as shared infrastructure:** don't start/stop/restart another agent's server; watch for stale Paraglide plugins after dependency upgrades; if the server is dead, record that visual verification is missing instead of claiming it passed.
- **Don't trust SpannerCG blindly.** Verify its results against the actual file path when the query seems to return unrelated files.

Known gaps to fix in tooling/process (for whoever owns them):

- `scripts/changelog.ts`: idempotent formatting (don't strip formatter blank lines), replace-not-stack the day summary, don't push in the same call (or at least don't fail silently on SIGPIPE), and don't rewrite the whole file for a one-entry update.
- Dev-server lifecycle: avoid stale Paraglide in memory, or make the server restart fast and automatic after dependency upgrades; give each agent its own port or a lock.
- Browser verification: add a stable viewport/device-size API and reliable screenshot/image reading for text-only models; make preview tabs robust when many agents run at once.
- Host memory limits: keep `svelte-check` from being starved; expose an easy "run heavy check alone" lock, or delegate heavy checks to a second environment as the host notes suggest.

---

## Part 5 — Open follow-ups from the reports

These were left open by the subagents or noted during the main thread; verify against current code before acting.

- Grove: Interact opens a nearby shop ahead of a nearby card, so a card overlapping a shop can't be harvested without moving away. A priority rule or a second prompt would fix it.
- Steel Arena: minimap/arrow overlap was noted as still open when work switched to Pop the Bubble; check whether it is still visible at small landscape sizes.
- Raid Zone co-op: mirrored-player gaps (jammer helmet, sandstorms, knockback), missing wave-cleared/vote-result popups, join only in lobby, up-to-80 ms act loss when the keeper leaves, last-reported-position hit judgement; pause copy language may need checking against `coop_paused_hint`.
- Shared UI components: `InteractiveTutorial` isn't a modal (no trap, shortcuts fire behind it, 30/34px buttons), `PauseOverlay` lacks a focus trap/return and Escape-to-resume, `GameOverModal`'s toggle is 27px tall; other overlays still lack dialog semantics/focus traps.
- UI/UX leftovers: Raid weapon links 20px tall; dronewall list and hackers command chips extending past the screen edge; redsquare/runcomrade canvases hidden at load; 8 modes missing `data-playfield` for RTL; left/right styles in firewall/grove not mirrored in RTL; fa game strings missing ZWNJ.
- Performance: idle canvas loops still animating (shuffle, slider, falklands, bordershift, beachhead, grove, maginot, redsquare fireworks); per-frame gradients in several renderers; large wav/PNG assets not re-encoded; warroom canvas rendered at ~500 px backing width; Tycoon loop running while paused.
- Bot: `gift_look` / `claim_gift` still `NOT_IMPLEMENTED`; deployment checks after security header changes (confirm headers arrive in production, Telegram Web embedding).
- Tooling/process: changelog script, shared dev-server/Paraglide staleness, missing viewport resize, duplicate subagent assignments, and incomplete subagent threads (13 of 43) that may hide uncommitted or unverified work.

---

## Appendix — quick evidence index

- Main-thread error events: 2026-12-21 22:40 (rate limit), 2026-12-22 19:26 (OOM), 2026-12-22 21:02 (5-hour limit during compaction), 2026-12-23 00:04 (OOM), 2026-12-23 08:12 (rate limit), 2026-12-30 00:34 (`Too many requests`).
- Key fixes: `ad99ac4c` login page, `22eb6955` squad slot wrap, `35f8e81e` scrollbars, `c30d2deb` HUD clearance, `15cdd0a5` bot session handshake, `9daeb700` Punchline, `aa33461c` Steel Arena, `f15cff84` Pop the Bubble, `923fad7b` Purr Pentagram, `fd78d1d6` coop identity, `a4ab65f3` Grove streak, `052f74e7` Grove region rewards, `9cb29457` Steel Arena dead-code cleanup.
- Subagent verification notes quoted in Part 2 come from their final reports and thread transcripts; titles are as listed in the thread list. No subagent thread was committed or pushed by the subagent (a few made local commits the lead integrated).
