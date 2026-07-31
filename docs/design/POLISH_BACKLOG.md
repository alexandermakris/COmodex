# Polish Backlog — Direction A

Maintained by the polish operator. One row per candidate surface.
Statuses: `this-wave` (briefed for the current builder wave), `pending`
(known gaps, not yet briefed), `shipped` (merged polish branch).

Wave of 2026-07-26 — picks: `auth-front-door`, `markets-chart-weight`,
`run-setup-icons`.

| Surface | Files | Status | Notes |
|---|---|---|---|
| AuthScreen | `src/components/auth/AuthScreen.jsx` | this-wave | Front door. Ambient glow, radius/CTA/input recipes, motion presets. |
| MarketsPage + PriceChart | `src/components/MarketsPage.jsx`, `src/components/PriceChart.jsx` | this-wave | The chart is the product. Gradient fill, grid discipline, de-hex, serif hero price. Includes dead-sparkline data-path fix. |
| RunSetup | `src/components/RunSetup.jsx` | this-wave | The named emoji debt. Purpose-built SVG icons, full re-tokenization, CTA recipe. |
| MainMenu | `src/components/MainMenu.jsx` | pending | Already close. Residual: no ambient glow, tagline is Inter not mono micro-label, JS hover mutation. |
| StatsPage hero | `src/components/StatsPage.jsx` | pending | Hero tier already has glow + serif numeral. Tier 2/3 still legacy `text-data`/`card` classes; ✓/✗ glyphs in accordions. |
| DailyLoop morning brief | `src/components/DailyLoop.jsx` | pending | High value, but brief JSX is interleaved with interruption logic in a 2,100-line file. Needs its own wave; consider extracting the brief card component first. |
| CompetitionsLanding | `src/modes/competitions/CompetitionsLanding.jsx` | pending | Small: 🏆 emoji in prize pills (banned), raw `#fff` on sponsored cards. |
| ObjectivesPage | `src/components/ObjectivesPage.jsx` | pending | S1 honesty surface. ✓/✗ text glyphs, legacy Kpi/chip styling, dense checklist rows. |
