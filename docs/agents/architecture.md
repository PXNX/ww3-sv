# Architecture

World War 3 is a SvelteKit 3 application (Svelte 5 runes, TypeScript) that ships as a Progressive
Web App and as a Telegram Mini App. Almost everything runs in the browser; the optional bot API is
the only server-side piece of the game itself.

## Rendering model

- Pages are rendered in the browser only (`ssr = false`, prerendered shells), because the locale,
  the theme and the saved progress are only known on the device.
- The root layout (`src/routes/+layout.svelte`) mounts the global overlays: the juice layer, the
  "what's new" sheet, the cloud import dialog and the crossover toast.
- Static assets and the service worker (`src/service-worker.ts`) make the app installable and
  keep it working offline.

## Directory map

```
src/routes/                  one route per screen; /play/<mode>/ is one game
src/lib/modes/registry.ts    the single list of game modes (id, icon, tile colour, leaders, route)
src/lib/modes/styles.ts      groups each mode into a play style for the start screen
src/lib/game/<mode>/         pure rules of a mode: no DOM, deterministic with a seeded Random
src/lib/stores/              Svelte stores that wrap the rules: reactive fields, sounds, saves
src/lib/components/          shared components (GameShell, GameOverModal, boards, mascots, …)
src/lib/services/            storage, highscores, telemetry, share, Telegram, rivals
src/lib/theme/               mascot poses, cameos, leaders, sprites, character names
src/lib/styles/              design tokens (tokens.css) and the playful component layer
src/lib/paraglide/           GENERATED message functions (git-ignored; run bun run i18n:compile)
messages/<locale>.json       the translatable strings, six locales
static/                      cards, OG images, icons, mascot and cameo art, fonts, sounds
bot/                         Rust Telegram bot and Mini App API (its own README)
services/botutil-rs/         shared Rust helpers for the bots
e2e/                         Playwright smoke test
scripts/                     generators (OG images, cards, brand, levels) and the changelog
docs/                        API contracts, planning notes and this folder
```

## The three layers of a game

1. **Rules** in `src/lib/game/<mode>/`: plain functions over plain data, no Svelte, no DOM.
   Randomness is always passed in as a `Random` from `#lib/game/random`, never `Math.random`,
   so tests can replay a seed.
2. **Store** in `src/lib/stores/<mode>Game.svelte.ts`: a class with `$state` fields that calls the
   rules, plays sounds and haptics, submits highscores and persists progress. It is the only layer
   the page talks to.
3. **Page** in `src/routes/play/<mode>/+page.svelte`: layout, HUD, canvas or grid rendering,
   input handling and the tutorial. Mode-specific components live next to the shared ones in
   `src/lib/components/`.

In development the play pages expose their store on `window.__ww3_<mode>`, which is handy for
driving a state from a browser console or a preview tool instead of clicking through it.

## Cross-cutting services

- `#lib/services/storage` - a defensive wrapper over `localStorage`: reads validate what they get
  back, so corrupted or older saves are ignored instead of crashing a page.
- `#lib/services/highscore` - per-mode bests, each under its own key.
- `#lib/services/telemetry` - a bounded, local-only event log; nothing leaves the device.
- `#lib/services/telegram` - the Mini App bridge: the user, the wallet, cloud save and group
  leaderboards. It degrades to a mock outside Telegram.
- `#lib/game/juice` + `JuiceLayer` - shared particles, floating numbers and screen shake.
- `#lib/game/physics` - a fixed-step wrapper around planck for modes with rigid bodies.

## Adding a page

Routes are thin. Put logic in a store or a service, then render it from the page. Remember the
`data-playfield` attribute on anything that must stay left-to-right in Persian and Arabic (see
[`ui-and-motion.md`](ui-and-motion.md)).
