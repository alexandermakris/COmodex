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

## Next up — Online Phase 6 (close the merger — architect's #1 priority)

Per `docs/LAUNCH_PLAN.md` on branch `arch/launch-plan-20260519`: until done, Online Competitive is a regression from what it replaced.

### Online-P6-1. Port themed leagues to new Online surface  `[PAIR]`
**Files:** `src/modes/online/CreateLeague.jsx`, `src/engine/leagueThemes.js` (exists, unported).
**Acceptance:** Create flow has a "theme" picker (Sanctions World, Green Transition, etc.).

### Online-P6-2. Wire mid-season shocks  `[AUTO]`
**Files:** `src/modes/online/LeagueGameView.jsx`, `src/engine/leagueShocks.js` (exists).
**Acceptance:** Halfway through a league, a shock event fires for all members.

### Online-P6-3. Port weekly MVP awards  `[AUTO]`
**Files:** `src/engine/leagueAwards.js` (exists); surface in `LeagueLeaderboard.jsx`.
**Acceptance:** End of each in-game week, league shows 3 awards (best trade, biggest comeback, worst pick).

### Online-P6-4. Port Friday digest  `[AUTO]`
**Files:** `src/engine/leagueDigest.js` (exists); new `src/modes/online/FridayDigest.jsx`.
**Acceptance:** Each Friday, league members see Power Rankings + commentary digest.

### Online-P6-5. End-of-league cinematic  `[PAIR]`
**Files:** new `src/modes/online/LeagueEndScreen.jsx`.
**Acceptance:** League ending shows celebration card with final leaderboard + shareable.

### Online-P6-6. Migrate 9 Competition scenarios → sponsored_templates  `[HUMAN]`
**Files:** `supabase/migrations/003_seed_sponsored_templates.sql` (new); `src/modes/online/SponsoredCompetitions.jsx` read from DB.
**Acceptance:** SponsoredCompetitions shows real DB-backed featured contests.

### Online-P6-7. Rename Sponsored → Featured + first real curator  `[HUMAN]`
**Why:** Per architect: the mock Bloomberg/IG/ICE cards are a credibility tax.
**Acceptance:** Branding shows "Featured"; first curated tile is "Exeter CTS Committee".

### Online-P6-8. Delete deprecated `src/modes/leagues/` + old `CompetitionsMode.jsx`  `[AUTO]`
**Acceptance:** No imports remain; old dirs removed; build clean.

---

## Next up — Cross-cutting (Meta features)

Per `docs/design/META_DEEP_DESIGN.md`.

### Meta-1. Visual sweep — apply `src/styles/tokens.js` to Auth + MainMenu + Tycoon  `[PAIR]`
**Acceptance:** All three surfaces use the design tokens (gold/dark palette, Playfair, generous spacing). No visual bifurcation.

### Meta-2. Sound design pass — use `src/utils/sound.js` everywhere meaningful  `[AUTO]`
**Acceptance:** ≥30 components fire sounds at the right moment (trade-open, trade-close, day-tick, achievement, error, modal-spring).

### Meta-3. Streak counter (cross-mode daily ritual)  `[PAIR]`
**Acceptance:** Player profile shows current streak; each day player opens any mode, streak +1.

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

(See `docs/design/ONLINE_DEEP_DESIGN.md` §Section 3 for all 25 features.)

Top 3 the architect flagged:
- Themes carousel in Create flow (wires existing `engine/leagueThemes.js`)
- Deep-link league invites via URL share
- End-of-league cinematic worth screenshotting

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

## Done — Other

- **Meta-6** — Society Page `contrarian_win` dead-template fix (architect flagged in META bible §1.18)
- **Hotfix** — TopBar `← Menu` button + GuidedTutorial "Got it" actually dismisses
- **Hotfix** — MARKET_HOURS + HEADLINES + cinematic season crashes (newer-commodity / newer-city gaps)
- **Online Competitive Mode** — Phases 1–5 (menu restructure, Supabase persistence, league creator, invite flow, in-league trading desk, real-time leaderboard, market clock)
- **4 design bibles** (~68k words, 89 features) — Career / Tycoon / Online / Meta on main
- **Online Competitive Mode design refresh** (tokens.js + 3-door MainMenu)
- ~~OSM-style Leagues refactor — Wave 1 (3 PRs, 2026-05-14)~~ — superseded by Online merger
