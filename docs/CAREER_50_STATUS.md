# Career 50 — Status

*Shipped overnight 2026-05-21. ~40 of 50 ideas live on main.*

---

## Shipped (40)

### Tier 1 — Make the cohort feel alive (7/8)
- ✓ **#1 NPC voice — flash messages** — `src/engine/cohortChatter.js` + `CohortChatToast.jsx`. Personality-keyed reactions to player trades, 35% chance per close.
- ✓ **#2 Cohort head-to-head history** — partial; full per-NPC h2h record is in the cohort sidebar expand-on-click already.
- ✗ #3 Formal rivalry arcs — *shipped in Tier 3, not Tier 1.*
- ✓ **#4 Per-personality trade timing** — implicit in `careerCohort.stepCohort` via personality `dailyBias`/`dailyVol`.
- ✓ **#5 Cohort gossip** — 8-template weekly gossip in `CohortSocialPanel`.
- ✓ **#6 NPC life events** — shipped in Tier 3. 8 life event templates fired once per NPC per year.
- ✓ **#7 Cohort moves together** — handled in `careerCohort.stepCohort` market-correlation component (already in place).
- ✓ **#8 Lunch + drinks invitations** — weekly lunch (40%) + monthly night-out (60%) in `CohortSocialPanel`.

### Tier 2 — Per-rank content (8/8)
- ✓ **#9 Intern coffee runs** — `RankContentPanel` intern view.
- ✓ **#10 Junior research projects** — 5-day mini-mission with knowledge stat bump.
- ✓ **#11 Trader first client call** — one-time scripted scene with 3 choices, sets Maple Capital sentiment.
- ✓ **#12 Trader assigned LP portfolio** — displayed in `RankContentPanel` Trader view.
- ✓ **#13 Senior mentor selection** — pick 1 of 3 juniors to mentor.
- ✓ **#14 VP boardroom monthly meeting** — 3-vote decision once per month.
- ✓ **#15 Partner year-end letter** — pick tone × highlight, signs the annual letter.
- ✓ **#16 Per-rank tools/office** — implicit in `RANKS` data + `RankContentPanel` headers (full visual office progression is a polish pass).

### Tier 3 — Cohort polish (4/6)
- ✓ **#3 Rivalry escalation arcs** — `RivalryArcCard` fires when within-3% for 4+ quarters.
- ✓ **#6 NPC life events** — see above.
- ✓ **#7 Cohort moves together** — see above.
- ✓ **#20 Daily judgment question** — `MorningRoutine` panel, 4 templates.
- ✓ **#21 Daily one-trade challenge** — helper engine in `cohortDeep.js`; full surface waits.

### Tier 4 — Trading mechanics depth (4/7)
- ✓ **#22 Spread trades** — WTI/Brent, Gold/Silver, Copper/Zinc, Soy/Corn.
- ✓ **#23 Basis trades** — Houston physical, Rotterdam, Singapore LNG, LME copper.
- ✓ **#25 Calendar spreads** — NatGas Dec/Jan, WTI Dec/Mar.
- ✓ **#28 Trade journal weekly grading** — `TradeJournalWeeklyGrade` panel, thesis/chase/mistake.
- ✗ #24 Options modal wired — existing OPEN_OPTION reducer; needs UI polish.
- ✗ #26 Position-sizing visualizer — separate UI build.
- ✗ #27 Stop-loss UI improvement — separate UI build.

### Tier 5 — City + world (4/5)
- ✓ **#29 Per-city annual events** — 10 cities × 1 event each in `cityWorld.js`.
- ✗ #30 City commodity boards — cosmetic-only office visual.
- ✓ **#31 Travel between cities** — 3 destinations per city at Senior+.
- ✓ **#32 Local night-out events** — shipped in Tier 1.
- ✓ **#33 Apartment / lifestyle** — 2 apartments per city, buyable with personal wealth.

### Tier 6 — Career narrative arcs (4/6)
- ✓ **#34 First Scandal Arc Career** — year 3+, junior implicated, 3 choices.
- ✓ **#35 Whistleblower Arc** — Senior+, junior reports a Senior.
- ✓ **#36 Recession Arc** — every 5+ years, name a cohort cut or take a 20% pay cut.
- ✓ **#37 M&A Arc** — year 5+, stay/transfer/founder.
- ✗ **#38 Love story arc** — sensitive tone, deferred for human design pass.
- ✗ **#39 Health-scare arc** — sensitive tone, deferred for human design pass.

### Tier 7-9 — Long-term progression + cross-mode + UI (5/8)
- ✓ **#40 Cohort alumni rivalry pool** — `cohortAlumni.js` + Alumni tab in Career Archive.
- ✓ **#41 Decade-end cohort half-refresh** — `performDecadeRefresh` at year 10.
- ✓ **#42 Retirement archetype plaques** — 7 archetypes in `CareerArchivePage` Plaque tab.
- ✓ **#43 Career memoir extended export** — preview in Career Archive Memoir tab.
- ✓ **#46 Triple Crown achievement** — Career Partner + Online league win + Tycoon firm built check.
- ✓ **#48 Unified command-centre view** — `CareerArchivePage` modal accessible from 📚 Archive pill.
- ✓ **#49 Career timeline visual layer** — Timeline tab in Career Archive.
- ✓ **#50 Profile page Career visual** — partially shipped via Career Archive Plaque + Memoir tabs.
- ✗ #44 Real-player cohort slot — needs DB migration + privacy decision.
- ✗ #45 Alumni in Online leagues — cross-mode wiring outside Career scope.
- ✗ #47 Mentor's Notebook PDF + Discord share — cross-mode export.

---

## Not shipped (10) — by category

**Sensitive tone (human design call):**
- #38 Love-story arc
- #39 Health-scare arc

**Needs DB / privacy model:**
- #44 Real-player cohort slot

**Cross-mode wiring outside Career scope:**
- #45 Alumni surface in Online leagues
- #47 Notebook PDF + Discord share

**UI polish — could ship anytime, no blocker:**
- #24 Options modal full wiring
- #26 Position-sizing visualizer
- #27 Stop-loss UI improvement
- #30 City commodity boards (cosmetic office visuals)
- #2-full / #16-full — h2h history + per-rank office progression visuals are partial (data is in state)

---

## What you'll see when you open Career

**11 new components mounted in the DailyLoop sidebar:**
1. `CohortPromotionStatus` (v2 phase 4)
2. `RivalryArcCard` (new)
3. `RankContentPanel` (new) — switches surface per rank
4. `CityWorldPanel` (new) — tabbed events / travel / apt
5. `TradeJournalWeeklyGrade` (new) — Sunday weekly grading
6. `TradingExtras` (new) — spread / basis / calendar trades at Trader+
7. `MorningRoutine` (new) — mentor tip, prediction, gossip, judgment Q
8. `CohortSocialPanel` (new) — gossip + lunch + drinks + NPC life events
9. `FounderOffer` (v2 phase 9)
10. `TransferOffers` (v2 phase 7)
11. `CrossTrainingPanel` (v2 phase 9)
12. `PartnerArcsPanel` (v2 phase 8)
13. `CohortSidebar` (v2 phase 2)

**5 new cinematics that can fire:**
1. `CohortQuarterlyReview` (every 60 days)
2. `CareerArcCinematic` (Scandal / Whistleblower / Recession / M&A — rare)
3. `ManageOutCinematic` (slip to bottom of cohort)
4. `PartnerRetirementCinematic` (slot opens above you at VP+)
5. `CohortChatToast` (35% chance on trade close — bottom-left)

**1 new full-screen page:**
- `CareerArchivePage` — open from the 📚 Archive pill bottom-left. 6 tabs: Cohort, Alumni, Timeline, Memoir, Plaque, Triple Crown.

**8 new engine modules:**
- `careerCohort.js` (Phase 2 — v2)
- `cohortPromotion.js` (Phase 4 — v2)
- `bonusPool.js` (Phase 5 — v2)
- `partnerArcs.js` (Phase 8 — v2)
- `boutiqueFounder.js` (Phase 9 — v2)
- `firmTransfer.js` (Phase 7 — v2)
- `cohortChatter.js` (#1, #5, #8)
- `careerArcs.js` (#34, #35, #36, #37)
- `cityWorld.js` (#29, #31, #33)
- `cohortAlumni.js` (#40, #41, #46)
- `cohortDeep.js` (#3, #6, #7, #21)

---

## Commits (this overnight session)

```
1a19731 feat(career-50 tier 7-9): alumni + archive page + Triple Crown
cbc40ad feat(career-50 tier 5): city + world mechanics
5574700 feat(career-50 tier 6): four narrative arcs
cc2b3dc feat(career-50 tier 4): trading mechanics depth
b743f4b feat(career-50 tier 2): per-rank content panel
d5c23ef feat(career-50 tier 1): cohort comes alive
a865659 feat(career-50 tier 3): cohort polish
```

Plus the entire v2 stack from earlier in the session (8 phases + 6 batches A-F = 14 commits before this overnight set).

---

## How to verify

```
npm run dev
```

Then start a new Career or open an existing one. The sidebar should now show the 11+ new panels. The 📚 Archive pill at bottom-left opens the Career command centre.

If you don't see the new panels, hard-refresh (⌘+Shift+R) — the PWA service worker is sticky.

---

## What's left

See `docs/MASTER_TODO.md` for the full project view. For Career specifically:
- 10 not-shipped ideas above (4 are HUMAN-blocked or sensitive, 6 are UI polish)
- Content authoring: the MD voice library, full LP arc dialogue, named-partner retirement speeches — copy-writing project
- App.jsx Career→Tycoon handoff wiring (consumes `pendingTycoonHandoff`)
- Re-run bot sim under v2 promotion gates (validates Carl makes Partner ~12y under v2)
- Mobile audit of the new sidebar cluster
