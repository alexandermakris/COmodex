# Polish Backlog — Direction A

Maintained by the polish operator. One row per candidate surface.
Statuses: `this-wave` (briefed for the current builder wave), `pending`
(known gaps, not yet briefed), `shipped` (merged polish branch).

Wave of 2026-07-31 — picks: `main-menu-doors`, `stats-hero-tiers`,
`competitions-landing-cards`.
Wave of 2026-07-26 — shipped: `auth-front-door`, `markets-chart-weight`,
`run-setup-icons` (merged to main, 249a3d1).

| Surface | Files | Status | Notes |
|---|---|---|---|
| AuthScreen | `src/components/auth/AuthScreen.jsx` | shipped | Wave 1 (r2, critic 8.5/10). |
| MarketsPage + PriceChart | `src/components/MarketsPage.jsx`, `src/components/PriceChart.jsx` | shipped | Wave 1 (critic 8/10). |
| RunSetup | `src/components/RunSetup.jsx` | shipped | Wave 1 (critic 8/10) + follow-up nit fix 5bc5df7. |
| MainMenu | `src/components/MainMenu.jsx` | this-wave | Ambient glow behind wordmark, mono tagline, kill JS hover mutations, motion presets + reduced-motion. |
| StatsPage hero | `src/components/StatsPage.jsx` | this-wave | Hero `tabular-nums`; re-tokenize Kpi/Tile/crisis panel; replace `✓/↑/→/!` glyph labels; drop `text-yellow-400`. Scope: StatsPage.jsx only, not child panels. |
| CompetitionsLanding | `src/modes/competitions/CompetitionsLanding.jsx` | this-wave | 🏆 emoji → SVG, raw `#fff` → tokens, `formatChip` over legacy FORMAT_TAG_COLOR, recipe CTAs, CSS hovers. |
| DailyLoop morning brief | `src/components/DailyLoop.jsx` | pending | Punted again: brief JSX interleaved with interruption logic in a 2,115-line file. Extract the brief card component first, then polish in its own wave. |
| ObjectivesPage | `src/components/ObjectivesPage.jsx` | pending | S1 honesty surface. ✓/✗ text glyphs, legacy Kpi/chip styling, dense checklist rows. |
