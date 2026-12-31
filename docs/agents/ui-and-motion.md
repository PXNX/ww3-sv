# UI and motion

The look is a hand-made sticker collage: heavy black outlines, hard offset shadows, warm paper
colours, rotated cards and bouncy motion. It is built from a handful of shared classes, so a new
screen should reuse them instead of inventing its own style.

## Design tokens

`src/lib/styles/tokens.css` declares the palette (`--color-ink`, `--color-paper`, `--color-sand`,
`--color-khaki`, `--color-explosion-yellow`, `--color-tie-red`, `--color-flag-blue`,
`--color-mustard`, …), fonts and radii. Tailwind utilities pick them up as `bg-paper`, `text-ink`,
`border-ink` and so on. Do not hard-code a colour that already has a token.

`src/lib/styles/playful.css` holds the component layer:

- `sticker` - the tilted paper card with a hard shadow (set `--tilt` to choose the angle).
- `btn-chunky` - the pressable button with a 4px offset shadow.
- `pop-in`, `board-shake`, `board-settle` and other small animations.

## App shell

Every page outside a running game sits inside the shared shell from `src/routes/+layout.svelte`:
`AppRail` (desktop navigation, 64rem and up), `AppTopbar` (mobile/tablet header with a native
popover menu), `AppFooter` (brand, navigation and legal links) and `PageHeader` (page masthead
with an optional actions snippet). `src/lib/styles/shell.css` provides the layout and component
classes (`page-shell`, `page-shell-wide`, `panel`, `panel-pad`, `panel-muted`, `panel-flat`,
`section-heading`, `stat-chip`, `eyebrow`, `app-nav-link`, ...).

Play pages opt out of the shell and use `GameShell` full-screen instead: its default/compact modes
share the Field HQ header bar, immersive games float their HUD over the whole viewport, and
overlays (`PauseOverlay`, `GameOverModal`, `InteractiveTutorial`, `RotateHint`) share the same
paper-card look. Legal pages use `LegalPage` for the shared side navigation and article frame.
Prefer these shared pieces over page-local layout CSS, and keep `panel` variants layered below
Tailwind utilities (avoid unlayered `background` rules that override `bg-*`).

## Writing a component

- Prefer Tailwind utilities and daisyUI components over new custom CSS. Keep a `<style>` block for what utilities cannot express (hand-drawn SVG art, keyframes, complex pseudo-elements), and put a keyframe shared by several components in `playful.css` once instead of copying it.
- Svelte 5 runes: `$props()`, `$state`, `$derived`, `$effect`. Prefer derived values over effects.
- Keep accessibility in: real `<button>`s, `aria-label`s on icon-only controls, `role="status"`
  for live announcements, and visible focus states.
- Respect `prefers-reduced-motion`, but do not silence direct feedback. Ambient or looping
  animation (idle bobbing, breathing, hovering, pulsing, flicker, embers) is turned off; a short
  one-shot animation that answers something the player just did (a petting, a tap, a placed piece,
  a poke) still plays, shortened and smaller. A `@media (prefers-reduced-motion: reduce)` block
  should therefore name only the ambient selectors, and a JS effect should check whether it was
  user-triggered before it returns early (see `#burst` in the Purr Pentagram store).
- Canvas fields scale with `devicePixelRatio` (cap it at 2) and redraw from one requestAnimationFrame
  loop; do not create a loop per element.

## Right-to-left

The document flips to RTL for Persian and Arabic. Two rules:

1. Use logical utilities (`ms-`, `me-`, `start-`, `end-`) instead of left/right where the layout
   should mirror.
2. Playing fields, boards and anything where a swipe direction must match what the player sees
   carry `data-playfield`, which forces left-to-right inside an RTL page. Never drop that
   attribute from a game board.

## Motion, sound and haptics

- `#lib/game/juice` - `juice.burst()`, `juice.float()`, `juice.shake()`; the `JuiceLayer` mounted in
  the root layout renders them.
- `soundManager().play(<sound>)` - the sound names live in `src/lib/sound/sounds.ts`.
- `haptic().play(<0..1>)` - a no-op where the device has no vibration.

Good feedback is short: a pop, a shake, a colour change and one line of text beat a long
animation. Keep the board steady while feedback plays (overlay it absolutely instead of inserting
elements above the board).

## Checking visually

Start the dev server (`bun run dev`, port 3021) and open the page in a preview browser. In
development the play pages expose their store as `window.__ww3_<mode>`, so a state can be set up
with one evaluate call instead of a long click sequence. Close any preview tab you opened.
