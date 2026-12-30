# Adding or changing a game mode

A mode is only half done when its page exists: the mode list is mirrored in several places and
each of them fails loudly somewhere.

## Checklist for a new mode

1. **Rules**: a folder in `src/lib/game/<mode>/` with pure functions and a `*.test.ts` next to
   them. Take a `Random` (from `#lib/game/random`) as a parameter; never call `Math.random`.
2. **Store**: `src/lib/stores/<mode>Game.svelte.ts`, a class with `$state` fields and methods for
   the page. Submit to `highscores()` and persist with `localStore()`.
3. **Page**: `src/routes/play/<mode>/+page.svelte` (plus `tutorial.ts` if the mode has a tutorial).
4. **Registry**: `src/lib/modes/registry.ts` - add the id to the `ModeId` union and the entry with
   `status: 'playable'`, `href`, `icon`, `tileClass`, `leaders`, `name` and `description`.
5. **Style group**: `src/lib/modes/styles.ts` - a new mode without a `STYLE_OF_MODE` entry does not
   compile.
6. **Messages**: `mode_<id>_name`, `mode_<id>_description` and every in-game string, in all six
   locales (see [`i18n.md`](i18n.md)).
7. **Avatar unlock**: `src/lib/game/avatar/unlocks.ts` gives each game a look.
8. **Preview image**: `static/og/<id>.webp` (`bun scripts/generate-og-images.ts <id>`, needs a
   Chromium and ImageMagick) - `src/lib/seo.test.ts` checks that every mode has one.
9. **Tests**: the mode's own suites, plus the global ones that walk every mode.

## Rules to keep the rules pure and testable

- Functions take state and return new state; do not mutate in place unless the module documents
  it (many hot loops clone once per tick instead).
- Store timers and DOM handles in the store, not in the rules.
- Keep a save validator (`is<Mode>State`) next to the state type and use it for stored saves, so
  an old save is dropped rather than breaking a page.
- Balance constants belong in the mode's `config.ts` (or the top of the rules module), and tests
  should derive expectations from them (`producerDef(...).baseCps`) instead of hard-coded numbers
  that go stale after every tuning pass.

## Shared pieces worth reusing

- `GameShell` - page frame with title, score, best and the pause/help/restart actions.
- `GameOverModal` - the result sheet every mode shares (score, revive, rewards, share, retry).
- `InteractiveTutorial` - step-by-step help with `target` selectors and `action` hints.
- `#lib/game/loop` - requestAnimationFrame driving with a fixed maximum step.
- `#lib/game/juice` - particles, floating numbers and screen shake.

## Game over and revival

Pass `onRevive` to `GameOverModal` only when the mode can continue a finished run. The modal spends
the revival token and calls back; the store decides what a revival does (for example Merge clears a
chosen 3x3 section afterwards). A mode that cannot continue simply omits it.
