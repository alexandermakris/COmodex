# Backlog

Living list of what to build next. Operator reads top of file each cycle.
Newest decisions at top of each section.

**Owner tags:**
- `[AUTO]` — the autonomous operator can ship this without human input (safe paths: `src/components/`, `src/data/`, `src/utils/`, `src/engine/` content tables, `docs/`, `supabase/migrations/`).
- `[HUMAN]` — needs design judgment, multiplayer testing, or a business call.
- `[PAIR]` — human picks the direction, agent implements against it.

For deep design context, read the relevant bible:
- `docs/design/CAREER_DEEP_DESIGN.md` (24 features — **ALL SHIPPED** ✓)
- `docs/design/TYCOON_DEEP_DESIGN.md` (20 features)
- `docs/design/ONLINE_DEEP_DESIGN.md` (25 features)
- `docs/design/META_DEEP_DESIGN.md` (20 features)

---

## In flight

*(Empty.)*

---

## Next up — Cross-cutting (Meta features)

Per `docs/design/META_DEEP_DESIGN.md`.

### Meta-4. PWA push notifications  `[HUMAN]`
**Acceptance:** Web push works; can send "your league has a new shock event" notifications.

### Meta-5. Capacitor wrap → App Store path  `[HUMAN]`
**Acceptance:** App boots inside Capacitor shell on iOS; submitted for App Store review.

---

## Tycoon Mode features (architect: keep but demote)

Per `docs/design/TYCOON_DEEP_DESIGN.md` §Section 3 (20 features). Architect recommended one focused Milestone-B sprint, then done — no roadmap parity with Career or Online. Top 3:

### Tycoon-1. The Real Boardroom  `[PAIR]`
### Tycoon-2. Hire from real careers (cross-device talent pool)  `[HUMAN]`
### Tycoon-3. The First Scandal Arc  `[PAIR]`

(Full list: see TYCOON_DEEP_DESIGN.md.)

---

## Online Competitive — full feature list (beyond Phase 6)

All 25 bible features now have UI on main. v2 wiring (DB migrations
that turn local-only state into real multiplayer) is the remaining
work — see `docs/design/ONLINE_DEEP_DESIGN.md` §Section 3 for the
v2 requirements per feature.

---

## Done — Career Mode (24/24 features shipped 2026-05-19/20)

All Career bible features now on main. Branches were per-batch and have been pruned post-merge.

- **F1 — 90-Second First Trade** (brand-new users skip menu, land in game, name modal after first close)
- **F2 — Day One Cinematic** (4-5 slide prologue: era + city + MD + your seat)
- **F3 — Live MD reactions** (toast on every trade close, 10 MDs × 5 buckets, ~120 lines)
- **F4 — Career Memoir export** (HTML print-to-PDF from RetirementScreen)
- **F5 — Mentor's Notebook expanded** (25+ observations drawn from real trade history)
- **F6 — Career Timeline Scrubber** (horizontal scrubbable timeline on StatsPage)
- **F7 — Personalised morning brief** (era voice + position-aware opener)
- **F8 — Where Were You When moments** (12 scripted full-screen cards triggered by milestones)
- **F9 — Friday Cocktail** (Spotify-Wrapped-style weekly recap on Friday EOD)
- **F10 — Crisis Playbook** (early 15% drawdown trigger + Hide control)
- **F11 — Visual Trading Floor** (sidebar tile-grid of 5 named city colleagues with daily status)
- **F12 — City Flair** (5 new cities seeded with 8 ambient lines each)
- **F13 — Long-term Arc** (CEO / Star / Professor / Lifer / Burnout / Early Exit panel on StatsPage)
- **F14 — Annual Gala** (year-end cinematic with 3+ named awards)
- **F15 — Research Arm** (commission directional notes that resolve next day with running hit-rate)
- **F16 — Personal Newsfeed** (CommodTimes promotes articles relevant to your open positions)
- **F17 — Era-specific lore** (voice block on each era; per-era briefOpeners + mdPhrases)
- **F18 — Legacy Trader Web** (retired traders from prior saves appear as named brief mentions)
- **F19 — Player-named markets** (rename auto-named big trades; name persists in timeline + press)
- **F20 — What-If Replay polish** (added "if you'd cut at mid-hold" branch)
- **F21 — Bloomberg Moment** (annual CommodTimes profile when player has a notable trade)
- **F22 — The Protégé** (junior trader hub at Partner rank with coaching mechanic)
- **F23 — Mental Health Texture** (3-choice burnout warning before forced sabbatical)
- **F24 — Bankruptcy as story** (30-day comeback arc with 3 structured paths)

## Done — Online (25/25 features shipped 2026-05-20)

All Online bible features now have UI on main. v2 wiring (DB
migrations for chat, draft, trade, shared portfolios, cup brackets,
society aggregation, fee-waiver) is the remaining followup work.

- **Online Phase 6** — close the merger — shipped 2026-05-20 (P6-1…P6-8 = themes / shocks / awards / digest / end / featured-seed / featured-rename / cleanup)
- **Online Beyond-Phase-6** — all 19 remaining bible features shipped 2026-05-20
  - Batch 1: F10 Captain Pick · F17 Profile Badges · F19 Handicap · F20 Blind League · F24 Deep-link Invites
  - Batch 2: F5 Friend-of-friend visibility · F7 Power Rankings · F8 Hall of Fame · F23 Top Society leaderboard
  - Batch 3: F4 League trash-talk · F12 Commissioner/Deputy roles · F15 Rivalry auto-detection
  - Batch 4: F13 Pre-season Draft · F14 Mid-season Trade · F22 Daily Featured Contest
  - Batch 5: F6 Exeter Cup · F9 Transfer Window · F11 Mini-Cup · F16 Live Mode · F18 Shared Portfolio

## Done — Other

- **Meta sweep** — shipped 2026-05-20
  - **Meta-1** Visual sweep: Auth + Tycoon shell now route through `src/styles/tokens.js`
  - **Meta-2** Sound design pass: `src/utils/sound.js` Web Audio synth, store-middleware autowiring, 32 surfaces, mute toggle
  - **Meta-3** Daily streak counter: `src/utils/dailyStreak.js`, 🔥 chip on MainMenu, ping on every mode entry
- **Meta-6** — Society Page `contrarian_win` dead-template fix (architect flagged in META bible §1.18)
- **Hotfix** — TopBar `← Menu` button + GuidedTutorial "Got it" actually dismisses
- **Hotfix** — MARKET_HOURS + HEADLINES + cinematic season crashes (newer-commodity / newer-city gaps)
- **Online Competitive Mode** — Phases 1–5 (menu restructure, Supabase persistence, league creator, invite flow, in-league trading desk, real-time leaderboard, market clock)
  - P6-1 Themed leagues picker in Create flow + badge in LeagueGameView header
  - P6-2 Mid-season shocks fire deterministically; BreakingNews banner
  - P6-3 Weekly MVP awards rail (Leader / Biggest mover / Wooden spoon)
  - P6-4 Friday digest morph of the same panel (top-strip + commentary)
  - P6-5 End-of-league cinematic (`LeagueEndScreen.jsx`)
  - P6-6 sponsored_templates seeded (3 Exeter CTS cards via migration 003); UI reads from DB with mock fallback
  - P6-7 Sponsored → Featured rename; Exeter CTS Committee as first curator
  - P6-8 Deleted `src/modes/leagues/` + 4/5 files in `src/modes/competitions/`; pruned dangling App.jsx routes
- **4 design bibles** (~68k words, 89 features) — Career / Tycoon / Online / Meta on main
- **Online Competitive Mode design refresh** (tokens.js + 3-door MainMenu)
- **Architect launch plan** — `arch/launch-plan-20260519` (branch, not merged)
- ~~OSM-style Leagues refactor — Wave 1 (3 PRs, 2026-05-14)~~ — superseded by Online merger
