# Backlog

Living list of what's actually left to ship.
Newest decisions at top of each section.

**Owner tags:**
- `[AUTO]` — the autonomous operator can ship this without human input (safe paths: `src/components/`, `src/data/`, `src/utils/`, `src/engine/` content tables, `docs/`, `supabase/migrations/`).
- `[HUMAN]` — needs design judgment, multiplayer testing, or a business call.
- `[PAIR]` — human picks the direction, agent implements against it.

For deep design context, read the relevant bible:
- `docs/design/CAREER_DEEP_DESIGN.md` (24 features — **ALL SHIPPED** ✓)
- `docs/design/TYCOON_DEEP_DESIGN.md` (20 features — **ALL SHIPPED** ✓)
- `docs/design/ONLINE_DEEP_DESIGN.md` (25 features — **ALL SHIPPED** ✓)
- `docs/design/META_DEEP_DESIGN.md` (20 features — **18/20 shipped** — F8 + F19 blocked on HUMAN config)

---

## In flight

*(Empty — every bible feature that's shippable by code is shipped.)*

---

## Next up — Blocked-on-HUMAN

These are the only feature-level items left. Both require user setup that no autonomous agent can do.

### Meta F8 / Meta-4. PWA push notifications  `[HUMAN]`
**What's needed:** generate VAPID keys, add to env, configure a push service (Web-Push from Node, or a managed sender). Once those exist, wire `serviceWorker.subscribe()` + a `tokens` table.
**Owner:** the human running the app.

### Meta F19 / Meta-5. Capacitor wrap → App Store path  `[HUMAN]`
**What's needed:** Apple Developer Program ($99/yr), App Store Connect listing, iOS signing cert. Then `npx cap init` + `npx cap add ios` + a TestFlight build.
**Owner:** the human running the app.

---

## Operational / business

These aren't code. They're the things that make the shipped surfaces real.

- **Real Featured Competitions** — `sponsored_templates` is seeded with 3 Exeter CTS Committee cards. The committee needs to actually run them (announce on socials, collect winners, send prizes).
- **First 50 players** — Society Sunday is the natural soft-launch contest.
- **Mail backend** — Resend / Postmark / SES setup so Morning Brief (F9) + Re-engagement (F10) email templates can send for real. Templates already written in `src/components/EmailPreviews.jsx`.
- **Analytics sink** — currently logs to `localStorage` via `src/utils/analytics.js`. Swap `flush()` for PostHog/Mixpanel/Plausible when ready.
- **Real Cup brackets** — `cup_brackets` table exists; the committee needs to actually run the 2026 draw + populate Round of 256 to make `ExeterCupView` show real data.
- **Society aggregation** — `society_scores` table exists; a scheduled job needs to compute aggregate points per society per term.

---

## Online v2 — engineering followups

The v1 UI for these features uses localStorage. The DB substrate
(migration 004) is shipped — the swap is mostly mechanical.

### v2-1. Wire LeagueChat to `league_messages` + realtime
**Files:** `src/modes/online/LeagueChat.jsx`, `src/modes/online/leagueApi.js`
**Acceptance:** Messages from member A appear instantly in member B's view of the same league.

### v2-2. Wire LeagueDraft to `league_drafts`
**Acceptance:** Pre-season picks visible to all members.

### v2-3. Wire LeagueMidSeasonTrade to `league_trade_proposals`
**Acceptance:** Proposal arrives in counterparty's view; accept/reject mutates equity.

### v2-4. Wire SharedPortfolioInvite to `shared_portfolios`
**Acceptance:** Both partners see one equity + can both trade against it.

### v2-5. Wire ExeterCupView to `cup_brackets`
**Acceptance:** Real bracket data replaces the seeded 16-entrant mock.

### v2-6. Wire TopSocietiesView to `society_scores`
**Acceptance:** Real aggregate points replace the seeded 8-society mock.

### v2-7. Transfer-window fee waiver
**Files:** `src/engine/firmEngine.js` (or wherever league trade fees compute) — check `league.config.twists.transfer_window` + current window, zero the fee + insert a row into `league_fee_waivers`.
**Acceptance:** Trades in the window pay zero fee; the log row appears.

---

## Done

### Career Mode (24/24 features)

All Career bible features shipped on main. Branches pruned post-merge.

- F1 90-Second First Trade · F2 Day One Cinematic · F3 Live MD reactions · F4 Career Memoir export · F5 Mentor's Notebook expanded · F6 Career Timeline Scrubber · F7 Personalised morning brief · F8 Where Were You moments · F9 Friday Cocktail · F10 Crisis Playbook · F11 Visual Trading Floor · F12 City Flair · F13 Long-term Arc · F14 Annual Gala · F15 Research Arm · F16 Personal Newsfeed · F17 Era-specific lore · F18 Legacy Trader Web · F19 Player-named markets · F20 What-If Replay polish · F21 Bloomberg Moment · F22 The Protégé · F23 Mental Health Texture · F24 Bankruptcy as story

### Tycoon Mode (20/20 features)

- T1 Real Boardroom · T2 Cross-device Talent Pool · T3 Named Rival Tracker · T4 Firm Origin Story · T5 CommodTimes Firm Press · T6 Trading Floor Viz · T7 First Scandal Arc · T8 M&A System · T9 Strategy Templates · T10 Recruit Pipeline · T11 Trader-led Research Notes · T12 Culture System · T13 Quarterly Conferences · T14 The 10-K · T15 Succession Crisis · T16 LP Redemption Defense · T17 Strategy Drift · T18 Global Offices · T19 Whistleblower Arc · T20 Mobile-first Tycoon

### Online Competitive Mode (25/25 features)

- Phases 1–5: menu restructure, Supabase persistence, league creator, invite flow, in-league trading desk, real-time leaderboard, market clock
- Phase 6 close-out (P6-1…P6-8): themes / shocks / awards / digest / end / featured-seed / featured-rename / cleanup
- Beyond-P6 (Batches 1-5): F4 chat · F5 friend-of-friend · F7 Power Rankings · F8 Hall of Fame · F10 Captain Pick · F12 roles · F13 Draft · F14 Mid-season Trade · F15 Rivalry detection · F17 Profile Badges · F19 Handicap · F20 Blind league · F22 Daily Featured Contest · F23 Top Society leaderboard · F24 Deep-link invites · F6 Exeter Cup · F9 Transfer Window · F11 Mini-Cup · F16 Live Mode · F18 Shared Portfolio
- Online v2 SQL substrate: migration 004 (league_messages, league_drafts, league_trade_proposals, shared_portfolios, cup_brackets, society_scores, league_fee_waivers + RLS + realtime)

### Meta features (18/20)

- F1 90-sec first trade · F2 7-day onboarding arc · F3 Trader DNA · F4 University-first onboarding · F5 Trader Profile page · F6 Daily Ritual · F7 Streak counter · F9 Morning brief preview · F10 Re-engagement preview · F11 COmodex Wrapped · F12 Weekly recap card · F13 Career Memoir PDF · F14 Society dashboard · F15 Hall of Fame · F16 Visual sweep (tokens) · F17 Sound design pass · F18 Micro-interactions (haptics) · F20 Analytics + error reporting
- **NOT shipped:** F8 push (needs VAPID), F19 Capacitor (needs Apple dev acct)

### Other

- **Hotfix** — TopBar `← Menu` button + GuidedTutorial "Got it" actually dismisses
- **Hotfix** — MARKET_HOURS + HEADLINES + cinematic season crashes
- **Meta-6** — Society Page `contrarian_win` dead-template fix
- **4 design bibles** (~68k words, 89 features)
- **Online Competitive Mode design refresh** (tokens.js + 3-door MainMenu)
- **Architect launch plan** — `arch/launch-plan-20260519`
- ~~OSM-style Leagues refactor — Wave 1~~ — superseded by Online merger
