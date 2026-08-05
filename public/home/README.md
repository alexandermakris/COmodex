# Home-screen art

All four images are **1:1 crops of the approved reference**
(`design/references/00_Home.png`, 1448×1086) so the home page is a pixel
match by construction. If a file is missing, its slot falls back to the
panel ground, so the page still looks intentional.

| File | Slot | Reference crop (x, y, w×h) |
|------|------|-----------------------------|
| `hero.jpg` | Hero, right of "Welcome back" | 616, 120, 830×410 |
| `career.jpg` | Career Mode card interior | 50, 537, 441×442 |
| `leagues.jpg` | Leagues card interior | 515, 537, 416×442 |
| `competitions.jpg` | Competitions card interior | 955, 537, 441×442 |

Guidance:
- The card crops include the reference's baked-in scrim and copy, so
  `MainMenu.jsx` renders them with `scrim={false}` and registers the live
  text on top of the baked text (alignment is measured, ≤1px).
- They render at natural size (hero) or a 1:1 card interior fit — don't
  swap in art with other dimensions without re-measuring `MainMenu.jsx`.
- To regenerate after a reference update: re-crop the regions above from
  `00_Home.png` and export as `.jpg` (quality ≈95).
