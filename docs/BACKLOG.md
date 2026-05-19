# Backlog

Living list of what to build next. Operator reads top of file each cycle.
Newest decisions at top of each section.

**Owner tags:**
- `[AUTO]` — the autonomous operator can ship this without human input (safe paths: `src/components/`, `src/data/`, `src/utils/`, `src/engine/` content tables, `docs/`, `supabase/migrations/`).
- `[HUMAN]` — needs design judgment, multiplayer testing, or a business call.
- `[PAIR]` — human picks the direction, agent implements against it.

For deep design context, read the relevant bible:
- `docs/design/CAREER_DEEP_DESIGN.md` (24 features, 15.3k words)
- `docs/design/TYCOON_DEEP_DESIGN.md` (20 features, 16.5k words)
- `docs/design/ONLINE_DEEP_DESIGN.md` (25 features, 19.5k words)
- `docs/design/META_DEEP_DESIGN.md` (20 features, 16.5k words)

---

## In flight

### Career Feature 1 — 90-Second First Trade (in review)
**Branch:** `feat/career-90s-first-trade` — NOT merged, awaiting human visual verification.
**What it does:** Brand-new users skip profile-setup + menu, drop straight into a default London Career with the FirstTradeWalkthrough overlay. Post-first-trade, a name-capture modal asks for the real name. Build clean.
**Test plan:** Sign out → sign in fresh → should land in game with overlay (not menu). Place a trade. After it closes, modal should appear asking for name.

---

## Next up — Career Mode features 2-24

All features specified in detail in `docs/design/CAREER_DEEP_DESIGN.md` §Section 3. Each entry below is a one-paragraph dispatch; the bible has 850+ words per feature.

### Career-2. Cinematic Day One Briefing  `[PAIR]`
**Why:** Currently Day 1 opens like Day 200. Bible §Feature 2: 30-sec cinematic showing date, era, MD, city, day's headline.
**Files:** new `src/components/DayOneBriefing.jsx`; mount in `DailyLoop.jsx` brief phase when `daysPlayed === 0`.
**Acceptance:** First brief of a new run shows the cinematic before the regular brief.
**Effort:** M.

### Career-3. The Live MD  `[PAIR]`
**Why:** MD has rich personality data (`src/data/characters.js`) used only at end-of-day. Surface them per-trade.
**Files:** new `src/components/LiveMDReaction.jsx`; integrate into `TradeCloseFlash.jsx` or `DailyLoop.jsx` after CLOSE_POSITION.
**Acceptance:** Closing a trade pops a 1-line MD reaction tuned to PnL + commodity + persona.
**Effort:** M.

### Career-4. Career Memoir (PDF export)  `[PAIR]`
**Why:** Retirement is silent save deletion. Make it an exportable PDF the player wants to share.
**Files:** new `src/components/CareerMemoirExport.jsx`; trigger from `RetirementScreen.jsx`.
**Acceptance:** Retiring player downloads a styled PDF with ranks, big trades, MD relationships, era, city moves.
**Effort:** L.

### Career-5. Mentor's Notebook (expanded)  `[PAIR]`
**Files:** `src/components/MentorsNotebook.jsx`, `src/data/mentorQuotes.js` (new content table).
**Acceptance:** Notebook contains 30+ entries referencing the player's actual trade history.
**Effort:** M.

### Career-6. Career Timeline Scrubber  `[PAIR]`
**Files:** `src/components/CareerTimeline.jsx` expansion with draggable scrubber + hover preview.
**Acceptance:** Hovering shows that day's snapshot; click opens a read-only Day Replay.
**Effort:** L.

### Career-7. Personalised Morning Brief  `[AUTO]`
**Files:** `src/engine/brief.js` rewrite to consume `state.positions`, `state.closedTrades`.
**Acceptance:** Brief mentions player's open positions, last 3 closed trades, or rank-appropriate concerns.
**Effort:** M.

### Career-8. "Where Were You When" Moments  `[AUTO]`
**Files:** new `src/data/whereWereYouMoments.js`; trigger via `src/engine/events.js`.
**Acceptance:** 5+ scripted moments fire across a typical career, each generating a special end-of-day card.
**Effort:** L.

### Career-9. The Friday Cocktail  `[PAIR]`
**Files:** new `src/components/FridayCocktail.jsx`; trigger from `DailyLoop.jsx` Friday EOD; reuse `ShareableMoment.jsx`.
**Acceptance:** Friday EOD shows the Wrapped-style card; exportable as image.
**Effort:** L.

### Career-10. Crisis Playbook  `[PAIR]`
**Files:** expand existing `src/components/CrisisPlaybook.jsx`; trigger when drawdown > 15%.
**Acceptance:** Drawdown of 15%+ triggers playbook overlay with 3-4 structured options.
**Effort:** M.

### Career-11. Visual Trading Floor  `[PAIR]`
**Files:** new `src/components/TradingFloor.jsx`; mount in `DailyLoop.jsx` trading phase sidebar.
**Acceptance:** Floor shows 4-6 named colleague avatars with personality-driven status messages.
**Effort:** L.

### Career-12. City Flair — each city feels different  `[AUTO]`
**Files:** `src/data/cities.js` extend with `ambient` field; `src/engine/ambient.js` already exists — wire it.
**Acceptance:** Each of the 10 cities has 5+ city-specific ambient events that fire only when player is there.
**Effort:** L (mostly content).

### Career-13. The Long-Term Arc — Who Are You Becoming?  `[HUMAN]`
**Files:** new `src/engine/longArc.js`; surface in `StatsPage.jsx`.
**Acceptance:** By rank 3, player can see which arc they're trending toward (CEO/professor/burnout/early retirement) with explanation.
**Effort:** L.

### Career-14. The Annual Gala  `[PAIR]`
**Files:** new `src/components/AnnualGala.jsx`; trigger from year rollover.
**Acceptance:** Each in-game year-end fires a 30-sec cinematic with at least 3 named awards.
**Effort:** L.

### Career-15. The Research Arm  `[PAIR]`
**Files:** new `src/components/ResearchArm.jsx`; new `src/engine/researchNotes.js`; reuse `ResearchNote.jsx`.
**Acceptance:** Player can commission a research note; appears next day with directional call + hit-rate disclaimer.
**Effort:** L.

### Career-16. The Personal Newsfeed  `[PAIR]`
**Files:** `src/components/CommodTimes.jsx` extend; new `src/engine/personalNewsfeed.js`.
**Acceptance:** CommodTimes prioritises articles related to player's open positions + recently-traded commodities.
**Effort:** M.

### Career-17. Era-Specific Lore  `[AUTO]`
**Files:** `src/data/eras.js` extend with `voice` field; `src/engine/brief.js` + `src/data/characters.js` consume.
**Acceptance:** Peak Oil MD talks about Saudi diplomacy; Green Transition MD talks about copper grids.
**Effort:** L (content).

### Career-18. Legacy Trader Web  `[HUMAN]`
**Files:** `src/engine/legacyTraders.js` extend; integrate into `src/data/npcStories.js`.
**Acceptance:** Retired trader from a prior save appears with actual stats in a new run as a named market participant.
**Effort:** L.

### Career-19. Player-Named Markets  `[PAIR]`
**Files:** new `src/engine/namedTrades.js`; surface in `CareerTimeline.jsx` + `CommodTimes.jsx`.
**Acceptance:** Trades with P&L > $25k prompt a "name it" dialog; the name appears in subsequent CommodTimes references.
**Effort:** M.

### Career-20. "What If" Replay  `[PAIR]`
**Files:** expand `src/components/WhatIfReplay.jsx`; offer from `TradeCloseFlash.jsx` after losses > $5k.
**Acceptance:** After a loss > $5k, player can re-play that day's chart with "if you'd held / cut earlier" outcomes shown.
**Effort:** L.

### Career-21. The Bloomberg Moment  `[AUTO]`
**Files:** `src/engine/commodTimes.js` extend; trigger annually if `state.personalBests.biggestWin > threshold`.
**Acceptance:** Each in-game year, if player had a notable trade, CommodTimes runs a "Profile" piece about them.
**Effort:** M.

### Career-22. The Protégé — Mentor a junior  `[PAIR]`
**Files:** new `src/components/ProtégéHub.jsx`; reuse existing `COACH_JUNIOR` action.
**Acceptance:** At rank 4+, player has a named junior with stats that drift based on coaching choices.
**Effort:** L.

### Career-23. Mental Health Texture  `[PAIR]`
**Files:** `src/components/SabbaticalScreen.jsx` expand; `src/state/store.jsx` mood mechanics.
**Acceptance:** Sustained low energy/mood triggers a recoverable "burnout" event with structured options.
**Effort:** M.

### Career-24. Bankruptcy as Story  `[PAIR]`
**Files:** `src/components/BankruptcyScreen.jsx` rewrite; new `src/engine/bankruptcyArc.js`.
**Acceptance:** Bankruptcy opens a 30-day comeback arc with structured options.
**Effort:** L.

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

### Meta-6. Fix Society Page `contrarian_win` dead template  `[AUTO]`
**Why:** Architect found this — references field `t.contrarian` never populated.
**Files:** `src/engine/societyPage.js`.
**Acceptance:** Template fires when player wins a contrarian trade; field populated correctly.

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

## Done

Move shipped items here with merge SHA + date.

- ~~OSM-style Leagues refactor — Wave 1 (3 PRs, 2026-05-14)~~ — superseded by Online Competitive Mode merger
- Online Competitive Mode merger (Phases 1-5) — shipped 2026-05-19
- Career Mode visual refresh + 10-slot expansion — shipped 2026-05-19
- Four deep design bibles (Career, Tycoon, Online, Meta) — shipped 2026-05-19
- Architect launch plan — `arch/launch-plan-20260519` (branch, not merged)
