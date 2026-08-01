# Home-screen art

Drop four images here and the home page becomes a pixel match for the
COMMODEX reference. Until they exist, each slot shows a gold-gradient
fallback, so the page looks intentional either way.

| File | Slot | Suggested subject |
|------|------|-------------------|
| `hero.jpg` | Hero, right of "Welcome back" | A gold bar catching light on a wet dark surface, a refinery bokeh behind. 16:10, landscape. |
| `career.jpg` | Career Mode card | A lone figure in a coat looking over a night skyline. Portrait-ish, dark, cool blues. |
| `leagues.jpg` | Leagues card | Earth at night from orbit, city lights as a connected network. Dark blue. |
| `competitions.jpg` | Competitions card | A gold trophy under a warm spotlight on black. |

Guidance:
- Keep them **dark** with **gold/warm** or **cool-blue** light so they sit in
  the palette (`#0A0E1A` ground, `#C8A84B` gold).
- Export as `.jpg`, compress hard (target < 250 KB each, WebP is even better —
  if you use `.webp`, change the `src` extensions in `MainMenu.jsx`).
- Hero renders at 16:10; the three card slots are cropped with `object-fit:
  cover`, so exact dimensions do not matter — aim for ~1200px wide.

If generating with an AI image tool (e.g. Higgsfield), confirm the plan grants
commercial-use rights before shipping — this is a paid product.
