# Visual Direction — "Refined" (Direction A)

Locked 2026-07-26 after a side-by-side mockup review (refined-current-stack
vs. WebGL pivot). The operator chose A: **push the existing dark-navy +
gold system to a premium finish inside the current React/Tailwind/Canvas
stack.** No renderer change, no 3D pipeline.

This file is the source of truth for every polish task. Builders implement
against it; critics reject against it. When this file and a component
disagree, the component is wrong.

## The one-line brief

> A private-bank terminal, not a video game: obsidian ground, restrained
> gold, serif money, mono data — and every surface lit like it matters.

## Non-negotiables

1. **Tokens only.** Every color comes from `src/styles/tokens.js` /
   `tailwind.config.js`. A raw hex value in a component diff that isn't
   already in the token files is an automatic reject (exception: canvas
   gradient stops derived from token values, stated in a comment).
2. **Type rhythm.** Money and hero numerals: serif (`Playfair Display`),
   `tabular-nums`. Data, labels, timestamps: mono (`JetBrains Mono`),
   uppercase micro-labels with `letter-spacing`. Body: Inter. Never mix
   roles — a price is never Inter, a paragraph is never mono.
3. **Motion via presets.** Use the `motion` presets in `tokens.js`
   (`fadeUp`, `springIn`, `hoverLift`…) or extend that file — no inline
   one-off transition curves scattered through components. Respect
   `prefers-reduced-motion`.
4. **The honesty rule still governs.** Polish must never add a visual
   promise the engine doesn't keep (no fake live tickers, no decorative
   meters). If a surface's data is static, style it as static.
5. **No emoji as UI.** Icons come from `src/components/shared/NavIcon.jsx`
   or purpose-built SVG. (Known debt: archetype cards in `RunSetup.jsx`.)
6. **UI files only.** Polish tasks touch components/styles. Any change to
   `src/engine/` or `src/state/store.jsx` is out of scope for a polish
   task — punt and note it instead.

## The moves that read "premium" (use these)

- **Ambient field-glow**: a slow-drifting radial gold gradient
  (`rgba(200,168,75,.05–.08)`) behind hero numerals and ceremonial
  surfaces — Canvas or CSS, subtle enough to miss until it's gone.
- **Charts with weight**: gradient fill under the line
  (`gold.edge → transparent`), faint 3-line grid, 2px warm-gold line,
  emphasized endpoint dot (`gold.bright`). No naked hairline polylines.
- **Hero numerals**: serif, large (`type.numLg`/`numXl`), `tabular-nums`,
  one per surface. Everything else defers to it.
- **Hairline discipline**: `surface.border` (#1C2333) for card edges,
  `borderHi` only for real dividers. Gold borders (`gold.edge`) are
  reserved for the one element per screen that deserves emphasis.
- **Ceremonial dark**: promotions, season ends, scorecards go darker
  (`surface.warm`), slower, serif-italic — the "gold foil on black card"
  register from the PromotionCeremony.
- **Generous negative space**: `space.cardPad` (p-6) and real gaps; if a
  card feels dense, remove content before shrinking type.

## Banned tells (critic rejects on sight)

- New raw hex colors, purple/blue gradients, neon accents
- Emoji as icons or section markers
- `rounded-lg`-everywhere uniformity — radius follows the `radius` tokens
- Drop-shadow soup; shadows are `shadow.card` or nothing
- Dense unstyled `<table>`/list dumps on player-facing surfaces
- Motion that draws attention to itself on routine interactions
- Any copy or meter implying an unwired mechanic

## Reference implementations already in-repo

- `src/modes/competitions/CompetitionScorecard.jsx` — ceremonial register
- `src/components/PromotionCeremony.jsx` — timed cinematic sequencing
- `src/styles/tokens.js` — the palette, type ramp, motion presets
- The A-panel mockup (session artifact, 2026-07-26): ambient glow +
  gradient chart + serif hero numeral composition.
