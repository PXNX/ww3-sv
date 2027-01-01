# World War 3

A satirical cartoon arcade and puzzle collection about oil, shipping, chips and geopolitics:
**66 playable game modes** in one SvelteKit Progressive Web App, also shipped as a Telegram Mini
App. Scores and settings stay in the browser's local storage; inside Telegram an optional cloud
save mirrors progress to the bot's database. Local diagnostics never leave the device.

## Tech stack

- **SvelteKit 3** with **Svelte 5** runes, TypeScript, deployed with `@sveltejs/adapter-vercel`
- **Tailwind CSS 4** and **daisyUI** with a custom `ww3` theme
- **unplugin-icons** with the Lucide, Fluent, Fluent Emoji and Circle Flags sets (bundled locally)
- **inlang Paraglide JS** for English, German, Ukrainian, Russian, Persian and Arabic
  (Persian and Arabic are right-to-left)
- **Vitest** for unit tests; optional **Playwright** smoke test under `e2e/` (not installed by
  default; `@playwright/test` must be added separately to run it)
- **planck** for the shared rigid-body physics wrapper
- **Bun 1.5.0** as package manager and runtime
- Self-hosted **Baloo 2** display font (SIL Open Font License) under `static/fonts/`
- A **Rust** Telegram bot and Mini App API in `bot/` (tokio, axum, sqlx/PostgreSQL)

## Setup

```sh
bun install --frozen-lockfile
bun run dev
```

The development server runs on <http://localhost:3021> (fixed in `vite.config.ts` with
`strictPort`, so a port clash fails loudly instead of drifting to another project's port).

## Scripts

| Script                  | Purpose                                                                |
| ----------------------- | ---------------------------------------------------------------------- |
| `bun run dev`           | Development server on port 3021                                        |
| `bun run dev:ready`     | Waits for the dev server to answer with real HTML                      |
| `bun run dev:doctor`    | Checks the dev server and its generated Paraglide modules are healthy  |
| `bun run verify`        | Locked full check: sync, i18n, fmt, lint, docs, scripts, check, tests  |
| `bun run check`         | Compiles messages when changed, then type-checks Svelte and TypeScript |
| `bun run check:scripts` | Type-checks the scripts in `scripts/` against Node types               |
| `bun run check:docs`    | Checks README/script/config/doc consistency                            |
| `bun run audit:layout`  | Headless-Chromium geometry audit across standard viewports             |
| `bun run lint`          | Bun's built-in linter (`bun lint --no-script`; not a format check)     |
| `bun run format`        | Formats all files with `bun fmt` (`bun fmt --check` to verify)         |
| `bun run test`          | Vitest unit tests (single run)                                         |
| `bun run test:target`   | Runs specific test files/folders; fails when a path matches nothing    |
| `bun run test:watch`    | Vitest in watch mode                                                   |
| `bun run test:deploy`   | Checks a deployed URL's routes and `vercel.json` security headers      |
| `bun run test:bot`      | Runs Rust bot tests against a throwaway Postgres container             |
| `bun run agent:notes`   | Saves durable agent notes under the user's state directory             |
| `bun run build`         | Production build using the Vercel adapter                              |
| `bun run build:static`  | Static build (`ADAPTER=static`)                                        |
| `bun run preview`       | Serves the production build locally                                    |
| `bun run i18n:compile`  | Compiles `messages/` to `src/lib/paraglide/` only when inputs changed  |

On a memory-constrained or shared machine prefer `bun run verify` (host lock, memory guard and
timeouts built in) or `bun --smol run test` / `bun --smol run check` under a `timeout`.

## Quality gates

CI (`.github/workflows/test.yml`) runs a `checks` job (message compile, `bun fmt --check`, lint,
`svelte-typecheck`) and three sharded Vitest jobs on every push and pull request. Locally, before
pushing:

```sh
bun run verify
bun run build
```

Or run the steps individually: `bun fmt --check`, `bun lint`, `bun --smol run check`,
`bun --smol run test`. `vercel.json` builds with
`bunx bun@1.5.0 fmt --check && bunx bun@1.5.0 lint && bunx bun@1.5.0 run build`, so a deploy
fails on formatting, lint or build errors. Use `bun fmt` to fix formatting and `bun lint --fix`
for the linter's own fixes.

## Project layout

```
messages/{en,de,fa,ar,uk,ru}.json  translatable strings (key parity is enforced by a unit test)
project.inlang/settings.json       inlang project configuration
src/lib/modes/registry.ts         single list of game modes; the start screen renders from it
src/lib/game/                     per-mode rules plus the shared juice and physics helpers
src/lib/stores/                   reactive stores wrapping the rules, one per game
src/lib/services/                 storage, highscores, telemetry, share, Telegram, rivals
src/lib/theme/                    mascot, cameos, leaders and sprite configuration
src/lib/styles/tokens.css          design tokens and font faces
src/lib/styles/playful.css        sticker, button, banner and juice animations
src/lib/components/               shared components (mode select, game shell, overlays)
src/routes/+page.svelte            start screen
src/routes/play/<mode>/           one route per game mode
bot/                              Rust Telegram bot and Mini App API (see bot/README.md)
services/botutil-rs/              shared Rust helpers for the bots
brand/                            canonical logo sources and Telegram artwork
docs/                             API contracts, planning notes and docs/agents/ for contributors
scripts/                          generators for cards, OG images, brand, levels, changelog
static/cards/                     gameplay backgrounds for the mode cards (one per mode)
static/og/                        link-preview images (one per mode)
static/icons/                     PWA and touch icons rendered from brand/
static/assets/mascot/             mascot artwork, one SVG per pose
static/assets/cameos/             cameo portraits, one SVG per cameo id
static/fonts/                     self-hosted font files and license
e2e/                              Playwright smoke test
```

## Changelog

The history is kept as one section per UTC day in [`CHANGELOG.md`](CHANGELOG.md) - no version
numbers. `bun scripts/changelog.ts "summary"` folds the day's `feat`/`fix` commits into today's
section. The in-app "what's new" sheet and the public `/changelog` page read the same file.

## Docs

- [`docs/agents/`](docs/agents/README.md) - architecture, game modes, UI, i18n, testing and the
  changelog, written for contributors and AI agents (start with [`AGENTS.md`](AGENTS.md))
- [`docs/planning/`](docs/planning/) - open work and the idea catalogue
- API contracts for the Mini App: [`docs/cloud-save-api.md`](docs/cloud-save-api.md),
  [`docs/rivals-api.md`](docs/rivals-api.md), [`docs/squad-api.md`](docs/squad-api.md)

## Deployment

Pushing to `main` deploys the web app to Vercel automatically (`vercel.json` holds the settings).
The Rust bot in `bot/` is not deployed by Vercel; it runs as a long-lived service with its own
PostgreSQL database (see `bot/README.md`).

## Internationalization and right-to-left

The locale comes from local storage if the player picked one, otherwise from the browser language,
falling back to English. Pages render in the browser only (`ssr = false`, prerendered shells),
because the locale is only known on the device. Persian and Arabic switch the document to
right-to-left; playing fields carry `data-playfield` so they always stay left-to-right.

## Mascot artwork

Every pose and cameo ships as an original SVG caricature. Placeholders remain as fallbacks for a
missing file. To replace a pose, add the file to `static/assets/mascot/` and point `POSE_FILES` in
`src/lib/theme/character.ts` at it; cameo portraits work the same way in
`src/lib/theme/cameos.ts`.

## Juice and physics

`src/lib/game/juice.ts` holds the pure particle physics (gravity, drag, floor bounce), drifting
score numbers and screen-shake decay; `juice.svelte.ts` is its reactive front end and
`JuiceLayer.svelte` is mounted once in the root layout. Any mode can call `juice.burst()`,
`juice.float()` or `juice.shake()` without its own effects code. `src/lib/game/physics.ts` wraps
planck with a fixed time step, sleeping bodies and a debug draw. Both respect
`prefers-reduced-motion`.

## Generated artwork

The pictures under `static/cards/`, `static/og/` and `static/icons/` are generated, not hand-edited:

```sh
bun run dev                                  # in one terminal
bun scripts/generate-card-screenshots.ts http://localhost:3021
bun scripts/generate-og-images.ts
```

`brand/app-icon.svg` and `brand/app-icon-maskable.svg` are the single source for the PWA icons; see
`brand/README.md` for the rest of the Telegram artwork. Card captures hide the shared game shell so
only gameplay shows in the background of a mode card.

## Local diagnostics

`/telemetry` shows a bounded log of app opens, page and mode visits, results and dashboard actions.
`src/lib/services/telemetry.ts` keeps it under its own localStorage key, so it never joins the cloud
save and nothing is sent over the network. Events are sanitized to small primitives: no free text,
contact details or Telegram launch parameters. Export and clear are available on the dashboard.
