# Career Mode — Master TODO

*Everything still needed for Career mode specifically. Pulls Career items out of `docs/MASTER_TODO.md` and explodes each into the actual sub-items. Designed to be a working checklist — tick items as they ship.*

**Owner tags:** `[AUTO]` agent can ship · `[HUMAN]` needs user input · `[PAIR]` user picks direction, agent implements.
**Effort:** S = <1d · M = 1-3d · L = 3-7d · XL = 1-2w · XXL = 2w+
**Status:** ☐ not started · ◐ in progress · ✓ shipped · ⨯ cut

Counts: ~190 line items across 17 sections.

---

## Section 1 — Phase 1: Firm specialisation (the unblocking move)

The single biggest UX win, ~3 days of work, zero engine changes. Unblocks every later phase.

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C1-01 | Inventory current firms in `src/data/firms.js` — list every one + current fields | `[AUTO]` | S | ☐ |
| C1-02 | Decide commodityPool size convention (proposed: 6, max 8) — write a small style note | `[PAIR]` | S | ☐ |
| C1-03 | Add `commodityPool: [...]` to each firm — 20+ firms × 6 commodities | `[AUTO]` | S | ☐ |
| C1-04 | Add `specialtyLabel` per firm ("metals", "macro spread", "physical crude") for UI | `[AUTO]` | S | ☐ |
| C1-05 | Add `culture` field to every firm (cowboy/institutional/quant/family_office) if missing | `[AUTO]` | S | ☐ |
| C1-06 | Add `prestige: 1\|2\|3` tier to every firm | `[AUTO]` | S | ☐ |
| C1-07 | Filter Markets panel by `state.firmId`'s commodityPool — single conditional render | `[AUTO]` | S | ☐ |
| C1-08 | Update commodity heatmap, ticker, hot-take to filter by pool | `[AUTO]` | S | ☐ |
| C1-09 | Filter `src/engine/brief.js` to only mention pool commodities (no longer surprises you with NICKEL when you trade metals) | `[AUTO]` | S | ☐ |
| C1-10 | Tag CommodTimes articles as "your-firm pool" vs "other" with subtle accent stripe | `[AUTO]` | S | ☐ |
| C1-11 | Update Markets-panel "no positions" CTA copy to mention specialty — "Marlowe is a metals desk; pick a metal to long or short" | `[AUTO]` | S | ☐ |
| C1-12 | Add firm-specialty badge to TopBar (next to portfolio chip) — "Marlowe · Metals" | `[AUTO]` | S | ☐ |
| C1-13 | Filter situation cards to only fire on commodities in your pool (or generic) | `[AUTO]` | M | ☐ |
| C1-14 | Filter daily mission generator to only assign pool commodities | `[AUTO]` | S | ☐ |
| C1-15 | Migration: existing saves get a default commodityPool inferred from current open positions + city | `[AUTO]` | S | ☐ |
| C1-16 | Smoke test on dev server — start Marlowe career, verify Markets shows 6 metals | `[PAIR]` | S | ☐ |
| C1-17 | Commit + merge | `[AUTO]` | S | ☐ |

**Phase 1 subtotal: ~3 days. Ship before anything else.**

---

## Section 2 — Phase 2: Cohort engine + sidebar (the emotional win)

Adding the 5 named NPC peers to your daily view, without gating promotion yet. After Phase 1, this is the highest-leverage change in Career mode.

### 2.1 NPC engine foundation

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C2-01 | Create `src/engine/cohort.js` skeleton (initialiseCohort, stepCohort, scoreCohort, rankCohort) | `[AUTO]` | S | ☐ |
| C2-02 | Design NPC personality types — Steady / Cowboy / Quant / Contrarian / Trend-rider (mirror the bot personas) | `[AUTO]` | S | ☐ |
| C2-03 | Implement per-NPC trading policy (scaled-down bot from `tools/sim/runBots.mjs`) | `[AUTO]` | M | ☐ |
| C2-04 | Generate 5 named cohort members from `src/data/characters.js` at career start, deterministic from save slot seed | `[AUTO]` | S | ☐ |
| C2-05 | NPCs trade ONLY their firm's commodity pool (depends on Phase 1) | `[AUTO]` | S | ☐ |
| C2-06 | NPCs respect rank caps (max positions, max size pct) the same way the player does | `[AUTO]` | S | ☐ |
| C2-07 | NPC equity step: tick once per game-day inside main reducer | `[AUTO]` | M | ☐ |
| C2-08 | Anti-drift: clamp NPC equity to a sensible band so the cohort doesn't pull away over hundreds of days | `[AUTO]` | M | ☐ |
| C2-09 | NPC volatility scales with rank (Junior NPCs more erratic than VP NPCs) | `[AUTO]` | S | ☐ |
| C2-10 | Save/load — cohort state survives reload | `[AUTO]` | S | ☐ |

### 2.2 State + persistence

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C2-11 | Add `state.cohort: { firmId, rankId, members: [...], quarterlyScores: [...], lastReviewQuarter }` to game state | `[AUTO]` | S | ☐ |
| C2-12 | Migration for existing saves — initialise cohort from current rank | `[AUTO]` | S | ☐ |
| C2-13 | Action types: `STEP_COHORT`, `REGENERATE_COHORT`, `COHORT_MEMBER_LEFT` | `[AUTO]` | S | ☐ |

### 2.3 Sidebar UI

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C2-14 | Build `CohortSidebar.jsx` — list 5 peers + me with live equity, position, quartersInBand | `[AUTO]` | M | ☐ |
| C2-15 | Visual: each member has avatar (from characters.js) + tier dot + this-quarter score sparkline | `[AUTO]` | M | ☐ |
| C2-16 | Tap-to-expand: shows last 5 quarter scores, head-to-head record with player, personality tag | `[AUTO]` | M | ☐ |
| C2-17 | Pinned at top: "You are #3 of 6 Junior Traders this quarter. Top 2 promote when a slot opens." | `[AUTO]` | S | ☐ |
| C2-18 | Mount CohortSidebar in DailyLoop right rail; collapse on mobile | `[AUTO]` | S | ☐ |
| C2-19 | Hover/tap a cohort member's avatar → shows their last big trade as a flying ping | `[AUTO]` | M | ☐ |
| C2-20 | Daily brief mentions cohort by name when relevant ("Sarah is +2.1% on the week and climbing.") | `[AUTO]` | S | ☐ |

**Phase 2 subtotal: ~5-7 days.**

---

## Section 3 — Phase 3: Quarterly review cinematic

The 60-day rhythm beat. The football-pyramid league table moment.

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C3-01 | Implement Sortino-style quarterly score formula (NOT the broken one from the design doc — use return / downside-deviation ratio) | `[AUTO]` | S | ☐ |
| C3-02 | Compute per-NPC quarterly score every 60 days (and on demand for the player) | `[AUTO]` | S | ☐ |
| C3-03 | Store rolling 12 quarters of scores per cohort member for trend display | `[AUTO]` | S | ☐ |
| C3-04 | Build `QuarterlyReview.jsx` cinematic component | `[AUTO]` | M | ☐ |
| C3-05 | Layout: hero number (your rank 1-6), cohort table, MD voice paragraph, "Next quarter starts" button | `[AUTO]` | M | ☐ |
| C3-06 | Animated reveal — cohort rank slides in one at a time, your row glows when it lands | `[AUTO]` | M | ☐ |
| C3-07 | MD voice templates — ~6 archetypes × 30 lines each (you climbed, you held, you slipped) | `[AUTO]` | M | ☐ |
| C3-08 | Trigger: fires on game-day % 60 === 0 (or accumulate offline ticks and fire on next open) | `[AUTO]` | S | ☐ |
| C3-09 | Sound + haptic: cinematic stinger on quarterly reveal | `[AUTO]` | S | ☐ |
| C3-10 | Annual Gala (F14) reads the quarterly score history to determine awards | `[AUTO]` | S | ☐ |

**Phase 3 subtotal: ~2-3 days.**

---

## Section 4 — Phase 4: Cohort-gated promotion (the big behavioural change)

Replacing `evaluateRank()` with the cohort + tenure + slot logic. Once-and-done refactor with careful migration.

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C4-01 | Rewrite `RANKS[].promotion` shape per design doc | `[AUTO]` | S | ☐ |
| C4-02 | Replace `slotsPerFirm` with `slotOpenRatePerYear` (the critique-driven fix) | `[AUTO]` | S | ☐ |
| C4-03 | Rewrite `evaluateRank()` to query cohort position + tenure + open slot | `[AUTO]` | M | ☐ |
| C4-04 | New helper: `checkPromotion(state)` — returns `{eligible, blockedBy, slotsOpen}` | `[AUTO]` | M | ☐ |
| C4-05 | New helper: `simulateSlotOpening(state)` — rolls per quarter for above-rank seats opening | `[AUTO]` | M | ☐ |
| C4-06 | Slot-opening sources: cascade promotions, manage-outs, retirements (named partner), transfers | `[AUTO]` | M | ☐ |
| C4-07 | Manage-out arc: 3q→MD talk, 5q→PIP, 7q→fired | `[AUTO]` | M | ☐ |
| C4-08 | `ManageOutCard.jsx` — soft sibling of BankruptcyScreen (sympathetic, not punitive) | `[AUTO]` | M | ☐ |
| C4-09 | New promotion cinematic: MD walks you in, names the cohort member you beat or the seat that opened | `[AUTO]` | M | ☐ |
| C4-10 | Promotion cinematic pulls a paragraph from Mentor's Notebook (F5) as MD's recall | `[AUTO]` | S | ☐ |
| C4-11 | Migration shim: existing saves init cohort from current rank, give themselves middle-of-pack starting position | `[AUTO]` | M | ☐ |
| C4-12 | Test all 8 ranks promote correctly under v2 logic | `[AUTO]` | M | ☐ |
| C4-13 | Test manage-out path end-to-end (intern can't be managed out; senior+ can) | `[AUTO]` | M | ☐ |
| C4-14 | Test slot-blocked path (player is top of cohort but no slot — "waiting" state) | `[AUTO]` | M | ☐ |
| C4-15 | Remove old stat-threshold UI from rank panel (replaced by cohort+slot status) | `[AUTO]` | S | ☐ |
| C4-16 | Keep stats visible in profile as diagnostic colour, not gates | `[AUTO]` | S | ☐ |
| C4-17 | Re-run bot simulator under v2 promotion rules; verify Carl makes Partner ~12y not 7y | `[AUTO]` | S | ☐ |

**Phase 4 subtotal: ~5-7 days.**

---

## Section 5 — Phase 5: Bonus pool + personal wealth (NEW, from critique)

Promised in critique but missing from original doc. The immediate annual feedback loop.

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C5-01 | Add `state.bonusHistory: [{year, baseSalary, bonusPaid, cohortRank}]` to game state | `[AUTO]` | S | ☐ |
| C5-02 | Add `state.personalWealth: number` — accumulates bonus, not tradable | `[AUTO]` | S | ☐ |
| C5-03 | Annual calculation: firm bonus pool (function of firm P&L) × rank-base × cohort multiplier | `[AUTO]` | M | ☐ |
| C5-04 | Cohort multiplier table: #1 = 1.5×, #2 = 1.2×, #3 = 1.0×, #4 = 0.7×, #5 = 0.4×, #6 = 0.0× | `[AUTO]` | S | ☐ |
| C5-05 | Rank-base bonus table (Trader £400k base, VP £2M, Partner carry%) | `[AUTO]` | S | ☐ |
| C5-06 | Extend Annual Gala (F14) cinematic to include bonus reveal — "Your bonus: £X / Sarah's: £Y" | `[AUTO]` | M | ☐ |
| C5-07 | Bonus reveal animation — slot-machine number scroll up to the final figure | `[AUTO]` | S | ☐ |
| C5-08 | Surface `personalWealth` in profile page (separate field from book equity) | `[AUTO]` | S | ☐ |
| C5-09 | Surface `personalWealth` in top bar as a small wealth icon next to portfolio | `[AUTO]` | S | ☐ |
| C5-10 | Partner-level: bonus becomes carry interest (% of firm-wide P&L); much bigger swings | `[AUTO]` | M | ☐ |
| C5-11 | Bonus-history page — line chart of YoY bonus, compared to your cohort | `[AUTO]` | M | ☐ |

**Phase 5 subtotal: ~3-4 days.**

---

## Section 6 — Phase 6: City mechanics

Cities currently cosmetic. Give them mechanical weight.

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C6-01 | Add `regulator: 'FCA'\|'SEC'\|'FINMA'\|'MAS'\|'CFTC'` to every city | `[AUTO]` | S | ☐ |
| C6-02 | Add `marketHours: { open, close, tz }` per city | `[AUTO]` | S | ☐ |
| C6-03 | Add `costOfLivingMultiplier: number` per city | `[AUTO]` | S | ☐ |
| C6-04 | Add `localEvents: [...]` per city — city-specific shock catalog | `[AUTO]` | S | ☐ |
| C6-05 | Implement time-zone gates — your desk is "open" during your city's hours, else "overnight" | `[AUTO]` | M | ☐ |
| C6-06 | News from your city's tz hits harder (larger price reaction) when it drops in your active window | `[AUTO]` | M | ☐ |
| C6-07 | News from other tzs becomes "overnight news" surfaced on next open with reduced reaction window | `[AUTO]` | M | ☐ |
| C6-08 | Local-events generator: Houston refinery fires, London LME inventory, Geneva regulator visits, etc. | `[AUTO]` | M | ☐ |
| C6-09 | Effective-salary display: show `salary × (1 / costOfLivingMultiplier)` somewhere with "buying power £X" label | `[AUTO]` | S | ☐ |
| C6-10 | Regulator personality affects compliance arc copy + thresholds | `[AUTO]` | M | ☐ |
| C6-11 | World Clock chip becomes more prominent — shows market open/closed + tz | `[AUTO]` | S | ☐ |
| C6-12 | "Living in London" sub-page — flavour content about your city's quirks (1 paragraph each) | `[AUTO]` | M | ☐ |
| C6-13 | Per-city event calendar in the trading desk sidebar | `[AUTO]` | M | ☐ |
| C6-14 | Test: a city-specific shock fires; nearby firms see bigger price impact | `[AUTO]` | M | ☐ |
| C6-15 | Sound: city-local events get a tonally different stinger (London = stately, Houston = bass-y) | `[AUTO]` | S | ☐ |

**Phase 6 subtotal: ~5-6 days.**

---

## Section 7 — Phase 7: Firm transfer mechanic

Career mobility — the late-game release valve.

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C7-01 | New action types: `OFFER_TRANSFER`, `ACCEPT_TRANSFER`, `DECLINE_TRANSFER` | `[AUTO]` | S | ☐ |
| C7-02 | `generateTransferOffer(state)` — periodically (every 6 game-months at Senior+) | `[AUTO]` | M | ☐ |
| C7-03 | Offer generator considers: current cohort position, mentor rating, prestige tier gap | `[AUTO]` | M | ☐ |
| C7-04 | Offer payload: targetFirmId, targetRankId, salary, signingBonus, bookSize, specialty | `[AUTO]` | S | ☐ |
| C7-05 | `TransferOffers.jsx` — sidebar list of pending offers with expand-to-detail | `[AUTO]` | M | ☐ |
| C7-06 | Three transfer types: lateral within city · lateral across cities · promotion-shortcut | `[AUTO]` | M | ☐ |
| C7-07 | `acceptTransfer()` — mutates firmId/cityId/rankId, resets cohort, keeps stats/wealth/MM notebook | `[AUTO]` | M | ☐ |
| C7-08 | Transfer cinematic — pack up, last day, walk into new building, new MD greeting | `[AUTO]` | M | ☐ |
| C7-09 | Mentor's Notebook gets a "transferred" entry for the day you leave | `[AUTO]` | S | ☐ |
| C7-10 | Hall of Fame entries note the firm where each milestone happened | `[AUTO]` | S | ☐ |
| C7-11 | Test: lateral transfer, promotion shortcut, decline-and-stay flows all work | `[AUTO]` | M | ☐ |

**Phase 7 subtotal: ~4-5 days.**

---

## Section 8 — Phase 8: Partner-rank slot scarcity arcs

What the player DOES while waiting 3-7 years for a Partner slot.

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C8-01 | LP relationship engine — each LP has sentiment, multi-year history with you | `[AUTO]` | L | ☐ |
| C8-02 | Multi-year LP arcs — Maple Capital, Vance Office, Brookline Endowment scripted threads | `[AUTO]` | L | ☐ |
| C8-03 | Named-partner retirement events — schedule + announce + cascade promotions | `[AUTO]` | M | ☐ |
| C8-04 | Partner-retirement cinematic — the named partner gives their farewell speech | `[AUTO]` | M | ☐ |
| C8-05 | Extend ProtegeHub (F22) to support 2-3 simultaneous mentees | `[AUTO]` | M | ☐ |
| C8-06 | Mentee outcomes affect VP→Partner candidacy (good mentor = better candidate) | `[AUTO]` | M | ☐ |
| C8-07 | Firm-strategy decisions — partners consult you on hiring + new commodities + promotion of junior | `[AUTO]` | L | ☐ |
| C8-08 | "Take Partner now at smaller firm" dilemma flow (uses Phase 7 transfer with a special path) | `[AUTO]` | M | ☐ |
| C8-09 | Partner promotion cinematic — partner retires → firm convenes → you and peer VP both candidates → decision based on cohort history | `[AUTO]` | L | ☐ |
| C8-10 | "Waiting for partner" UI — counts game-months since you became VP, shows likelihood of seat opening | `[AUTO]` | M | ☐ |
| C8-11 | At-VP plateau warning — fires at 4y stuck, gives 4 choices (wait / transfer / boutique-founder / sabbatical) | `[AUTO]` | M | ☐ |
| C8-12 | Partner trophy moment — Career Memoir (F4) auto-exports with partnership letter | `[AUTO]` | S | ☐ |
| C8-13 | Post-Partner content hooks (already in Tycoon as T7/T14/T15 — wire them to fire in Career too) | `[AUTO]` | M | ☐ |
| C8-14 | Test: full VP→Partner arc completes in a normal-paced run | `[AUTO]` | M | ☐ |

**Phase 8 subtotal: ~7-9 days.**

---

## Section 9 — Phase 9: Boutique Founder + advanced (long tail)

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C9-01 | Boutique Founder exit path design lock — what does the spinoff actually look like? | `[PAIR]` | M | ☐ |
| C9-02 | Spinoff cinematic — leave the firm, take 2-3 LPs, found your own | `[AUTO]` | M | ☐ |
| C9-03 | Spinoff mechanic — sets cohort.size = 1, starts you as founder + Partner | `[AUTO]` | M | ☐ |
| C9-04 | Recruit phase — hire 5-6 cohort members from existing pool over 2-3 years | `[AUTO]` | L | ☐ |
| C9-05 | Bridge Career → Tycoon — spinoff hands player off to Tycoon mode with named characters | `[PAIR]` | L | ☐ |
| C9-06 | Cross-training (Senior+ adds 7th commodity with 90-day learning curve) | `[AUTO]` | M | ☐ |
| C9-07 | Cross-training UI — request panel + learning-progress indicator | `[AUTO]` | M | ☐ |
| C9-08 | Cohort history layer — shared moments, head-to-head record, "you started together" | `[AUTO]` | M | ☐ |
| C9-09 | Era × Firm × Cohort interaction — metals desk in shale boom era has lower cohort returns | `[AUTO]` | L | ☐ |
| C9-10 | Living-cost + life-events sub-loop (sensitive — needs PAIR design pass first) | `[PAIR]` | L | ☐ |
| C9-11 | Expand firm matrix to 5-8 per city (Geneva 5+, London 6+, Houston 5+) | `[AUTO]` | M | ☐ |
| C9-12 | Online ↔ Career crossover — real player can fill cohort slot at same firm (design) | `[PAIR]` | L | ☐ |
| C9-13 | Online ↔ Career crossover — implementation (after design lock) | `[AUTO]` | XL | ☐ |

**Phase 9 subtotal: ~3-4 weeks. Strictly nice-to-have, not blocking ship.**

---

## Section 10 — Content authoring (text writing)

The Career mode is 80% text content. Several thousand lines need writing.

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C10-01 | MD voice library expansion — 10 MDs × 5 buckets × 5 new lines = 250 new reactions for cohort-aware moments | `[PAIR]` | L | ☐ |
| C10-02 | Quarterly review MD copy — 6 archetypes × 30 lines (climbed / held / slipped) | `[PAIR]` | M | ☐ |
| C10-03 | Promotion cinematic copy — 8 ranks × 4 variants (cohort beat / slot open / surprise / earned-it) | `[PAIR]` | M | ☐ |
| C10-04 | Manage-out cinematic copy — sympathetic, 4 variants (style mismatch / wrong era / wrong city / personal) | `[PAIR]` | M | ☐ |
| C10-05 | Transfer cinematic copy — 3 variants (lateral / cross-city / shortcut) | `[PAIR]` | M | ☐ |
| C10-06 | LP arc dialogue — 3 named LPs × 6 stages each = ~18 scenes | `[PAIR]` | L | ☐ |
| C10-07 | Named-partner retirement speeches — 2 partners × 5 personality flavours | `[PAIR]` | M | ☐ |
| C10-08 | Boutique founder spinoff dialogue — multi-scene script | `[PAIR]` | L | ☐ |
| C10-09 | Per-city flavour pages — 5-7 cities × ~200 words each | `[PAIR]` | M | ☐ |
| C10-10 | Per-firm description copy — 20+ firms × 100 words each ("Marlowe refuses new LPs...") | `[PAIR]` | M | ☐ |
| C10-11 | Cohort member intro lines — when each NPC arrives in your cohort | `[PAIR]` | M | ☐ |
| C10-12 | Cohort member departure lines — when they get cut / transfer / promote | `[PAIR]` | M | ☐ |
| C10-13 | New mentor's notebook templates (F5 expansion) — observations about cohort interactions | `[PAIR]` | M | ☐ |
| C10-14 | New "where were you when" moments tied to cohort (you beat Sarah at the LME squeeze) | `[PAIR]` | M | ☐ |
| C10-15 | New Friday Cocktail headlines including cohort delta lines | `[PAIR]` | S | ☐ |
| C10-16 | New brief opener variants for cohort context | `[PAIR]` | M | ☐ |
| C10-17 | Bonus reveal copy — "Your bonus this year: £X (you outperformed cohort median by 23%)" | `[PAIR]` | S | ☐ |
| C10-18 | Annual Gala awards copy (new awards: Trader of Year, Steady Hand, Comeback, Wooden Spoon) | `[PAIR]` | M | ☐ |
| C10-19 | Era-specific cohort flavour — what does "cohort" mean in 2008 vs 2020 vs 2030 | `[PAIR]` | M | ☐ |
| C10-20 | Regulator personality lines per regulator (FCA/SEC/FINMA/MAS) | `[PAIR]` | M | ☐ |

**Section 10 subtotal: ~3-4 weeks of writing work.** Could be agent-drafted then human-edited.

---

## Section 11 — Cinematic library (full-screen moments)

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C11-01 | QuarterlyReview cinematic (Phase 3) | `[AUTO]` | M | ☐ |
| C11-02 | Promotion cinematic v2 (Phase 4) | `[AUTO]` | M | ☐ |
| C11-03 | Manage-out cinematic (Phase 4) | `[AUTO]` | M | ☐ |
| C11-04 | Transfer cinematic (Phase 7) | `[AUTO]` | M | ☐ |
| C11-05 | Partner-retirement cinematic (Phase 8) | `[AUTO]` | M | ☐ |
| C11-06 | Boutique-founder spinoff cinematic (Phase 9) | `[AUTO]` | L | ☐ |
| C11-07 | Cohort-member-departs cinematic (when one of your peers is cut) | `[AUTO]` | M | ☐ |
| C11-08 | Cohort-rival-promoted-above-you cinematic | `[AUTO]` | M | ☐ |
| C11-09 | First-day-at-new-firm cinematic (post-transfer) | `[AUTO]` | M | ☐ |
| C11-10 | Cinematic infrastructure — shared base component so all cinematics feel like the same series | `[AUTO]` | M | ☐ |

**Section 11 subtotal: ~2 weeks if all done. Each one is 1-3 days standalone.**

---

## Section 12 — Cross-mode integration

Career doesn't live in isolation — it shares the player with Tycoon, Online, and the Meta layer.

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C12-01 | Trader DNA (Meta F3) → Career mission selection (Patient archetype gets longer-hold missions) | `[AUTO]` | M | ☐ |
| C12-02 | Trader DNA → cohort NPC dialogue tone (Cowboy NPC reacts differently to "Patient" you) | `[PAIR]` | L | ☐ |
| C12-03 | Career → Tycoon bridge (Boutique Founder path from C9-05) | `[PAIR]` | L | ☐ |
| C12-04 | Career retirement → Online Legacy (your retired Career trader joins the Online rival pool) | `[AUTO]` | M | ☐ |
| C12-05 | Cohort members appear in Online leagues as "Hey, you used to work with them" badge | `[AUTO]` | M | ☐ |
| C12-06 | Hall of Fame (Meta F15) reads Career retirements + Tycoon dissolutions | `[AUTO]` | S | ☐ |
| C12-07 | COmodex Wrapped (Meta F11) pulls Career milestones as slides | `[AUTO]` | S | ☐ |
| C12-08 | Cross-mode achievements — "Made Partner + Won an Online league + Built a Tycoon firm" | `[AUTO]` | M | ☐ |
| C12-09 | Daily Ritual catalyst pulls from your current Career firm's pool | `[AUTO]` | S | ☐ |
| C12-10 | Streak counter celebrations show Career rank progression at milestone days | `[AUTO]` | S | ☐ |

---

## Section 13 — Validation + balance testing

Once Phase 4 lands, the math has to be right. The bot simulator is the test harness.

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C13-01 | Re-run `tools/sim/runBots.mjs` with v2 cohort gates; verify Carl makes Partner ~12y | `[AUTO]` | S | ☐ |
| C13-02 | Verify Annie makes VP under cohort scoring (she shouldn't be stuck at Trader anymore) | `[AUTO]` | S | ☐ |
| C13-03 | Verify Coco gets managed out within 1.5y (mercy outcome from the critique) | `[AUTO]` | S | ☐ |
| C13-04 | Verify Casey gets managed out at Junior Trader rank (random play can't reach Senior) | `[AUTO]` | S | ☐ |
| C13-05 | Run sim across 5 different seeds; verify outcomes are robust (Carl makes Partner in 3+ of 5) | `[AUTO]` | M | ☐ |
| C13-06 | Sortino formula calibration — tweak weights until Conservative outperforms Aggressive on score | `[AUTO]` | M | ☐ |
| C13-07 | Slot-open-rate calibration — Partner opens every 2-4y on average across 100 sim runs | `[AUTO]` | M | ☐ |
| C13-08 | Bonus pool calibration — top-cohort bonus ~3× median bonus | `[AUTO]` | M | ☐ |
| C13-09 | Manage-out rate — ~10% of careers end via manage-out, 5% via bankruptcy, 85% via promotion stall | `[AUTO]` | M | ☐ |
| C13-10 | Generate `docs/sim/BOT_PLAYTHROUGH_V2_REPORT.md` — same format as v1 report but with v2 mechanics | `[AUTO]` | M | ☐ |

---

## Section 14 — Polish on existing F1-F24 features

The 24 shipped features all still ship — but some need re-wiring for the v2 cohort layer.

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C14-01 | F3 MD Reactions — extend to react to cohort context ("you beat Sarah on that one") | `[AUTO]` | M | ☐ |
| C14-02 | F5 Mentor's Notebook — write cohort-aware entries (head-to-head observations) | `[AUTO]` | M | ☐ |
| C14-03 | F7 Personalised brief — cohort delta line at top | `[AUTO]` | S | ☐ |
| C14-04 | F8 Where Were You — cohort-aware moments ("you and Sarah both shorted oil that day") | `[AUTO]` | M | ☐ |
| C14-05 | F9 Friday Cocktail — cohort movement line | `[AUTO]` | S | ☐ |
| C14-06 | F10 Crisis Playbook — fires when you slip in cohort, not just on absolute DD | `[AUTO]` | M | ☐ |
| C14-07 | F11 Visual Trading Floor — IS the cohort UI; merge with CohortSidebar in Phase 2 | `[AUTO]` | M | ☐ |
| C14-08 | F13 Long-term Arc — reads cohort position trajectory, not stat counters | `[AUTO]` | M | ☐ |
| C14-09 | F14 Annual Gala — new cohort-aware awards (Phase 5) | `[AUTO]` | M | ☐ |
| C14-10 | F16 CommodTimes — filter to firm pool, mark "other-firm" articles (Phase 1) | `[AUTO]` | S | ☐ |
| C14-11 | F18 Legacy Trader Web — managed-out cohort members go into the legacy pool | `[AUTO]` | M | ☐ |
| C14-12 | F19 Player-named markets — your big trade is named in cohort dialogue | `[AUTO]` | S | ☐ |
| C14-13 | F21 Bloomberg Moment — fires when you beat a named cohort rival's record | `[AUTO]` | M | ☐ |
| C14-14 | F22 The Protégé — at Senior+, you mentor cohort-below members (Phase 8) | `[AUTO]` | M | ☐ |
| C14-15 | F23 Burnout — extends to plateau-at-rank state (4+ years stuck) | `[AUTO]` | M | ☐ |
| C14-16 | F24 Bankruptcy — sibling Manage-Out arc (Phase 4) | `[AUTO]` | M | ☐ |

---

## Section 15 — Open feedback from session

Specific items the user flagged in this session that need follow-up.

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C15-01 | Mobile-test the Career trading desk top-to-bottom on a real iPhone | `[HUMAN]` | S | ☐ |
| C15-02 | "Make a trade" button: smarter placement per phase (currently bottom-center) | `[AUTO]` | M | ☐ |
| C15-03 | Phase progression: ensure trade builder can fire during the Desk Decision phase too | `[AUTO]` | S | ☐ |
| C15-04 | Daily Ritual: pull catalyst from real era-aware engine, not the seeded fallback | `[AUTO]` | S | ☐ |
| C15-05 | Trading desk: when there are 0 open positions on first session, the Markets-pick CTA is hidden — make it more visible | `[AUTO]` | S | ☐ |

---

## Section 16 — Design decisions still needed (HUMAN calls)

The doc + critique left these open. Need a decision before some phases ship.

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C16-01 | Do cohort members come back as Online rivals? (proposed: yes) | `[HUMAN]` | S | ☐ |
| C16-02 | Bonus pool % weights — 1.5×/1.2×/1.0×/0.7×/0.4×/0.0× as proposed, or different? | `[HUMAN]` | S | ☐ |
| C16-03 | Cross-firm head-hunting — Tier-2 Senior → Tier-1 VP, allowed? | `[HUMAN]` | S | ☐ |
| C16-04 | Burnout vs Plateau — separate arcs or merged? | `[HUMAN]` | S | ☐ |
| C16-05 | 2 vs 3 Partner seats per firm — design says 2, may feel brutal | `[HUMAN]` | S | ☐ |
| C16-06 | Cohort persistence — fresh per save or seeded from profile? | `[HUMAN]` | S | ☐ |
| C16-07 | Forced retirement vs perma-VP if no Partner slot ever opens? | `[HUMAN]` | S | ☐ |
| C16-08 | Boutique Founder — really a Tycoon bridge, or its own Career mini-mode? | `[HUMAN]` | S | ☐ |
| C16-09 | Life-events sub-loop — opt-in or always-on? Tone? | `[HUMAN]` | M | ☐ |
| C16-10 | Online ↔ Career crossover — real-player cohort slots, opt-in privacy model | `[HUMAN]` | M | ☐ |
| C16-11 | Era × Firm interactions — full design pass needed (which firms thrive in which eras) | `[HUMAN]` | L | ☐ |

---

## Section 17 — Dev experience

Things that make the Career codebase easier to keep building on.

| ID | Item | Owner | Effort | Status |
|---|---|---|---|---|
| C17-01 | Move Career-mode files from `src/components/` flat layout into `src/modes/career/` (matches Tycoon/Online conventions) | `[AUTO]` | L | ☐ |
| C17-02 | Engine module reorg — `src/engine/career/` subfolder for ranks/cohort/brief/etc. | `[AUTO]` | M | ☐ |
| C17-03 | Test infrastructure (Vitest) — unit tests for the cohort engine first | `[AUTO]` | M | ☐ |
| C17-04 | Storybook for the new cinematics (QuarterlyReview, Promotion, ManageOut) | `[AUTO]` | M | ☐ |
| C17-05 | "How to add a new firm" docs page (after Phase 1) | `[AUTO]` | M | ☐ |
| C17-06 | Debug panel — `?debug=career` URL param toggles a panel for force-promote, force-cohort-rank, force-bonus | `[AUTO]` | M | ☐ |
| C17-07 | The simulator (`tools/sim/runBots.mjs`) becomes the validation harness for every Phase 4+ change | `[AUTO]` | M | ☐ |

---

## Total estimate

| Section | Items | Effort |
|---|---:|---|
| 1. Phase 1: Firm specialisation | 17 | ~3 days |
| 2. Phase 2: Cohort engine + sidebar | 20 | ~5-7 days |
| 3. Phase 3: Quarterly review | 10 | ~2-3 days |
| 4. Phase 4: Cohort-gated promotion | 17 | ~5-7 days |
| 5. Phase 5: Bonus pool | 11 | ~3-4 days |
| 6. Phase 6: City mechanics | 15 | ~5-6 days |
| 7. Phase 7: Firm transfer | 11 | ~4-5 days |
| 8. Phase 8: Partner slot scarcity arcs | 14 | ~7-9 days |
| 9. Phase 9: Boutique founder + advanced | 13 | ~3-4 weeks |
| 10. Content authoring | 20 | ~3-4 weeks |
| 11. Cinematic library | 10 | ~2 weeks |
| 12. Cross-mode integration | 10 | ~2 weeks |
| 13. Validation + balance | 10 | ~1 week |
| 14. Polish on existing F1-F24 | 16 | ~2 weeks |
| 15. Open feedback | 5 | ~3 days |
| 16. Design decisions needed | 11 | a few hours of user input |
| 17. Dev experience | 7 | ~1-2 weeks |
| **TOTAL** | **~217** | **~14-18 weeks** |

Of which:
- **`[AUTO]`** — I can ship: ~155 items, ~10-13 weeks
- **`[HUMAN]`** — needs you: ~14 items, mostly design calls (~1 day total active work)
- **`[PAIR]`** — needs both: ~30 items, design + implementation (~3-4 weeks)

---

## Critical path to "Career v2 v1.0"

If you want the minimum-viable v2 Career experience (cohort-relative promotion working, NPCs visible, firms specialised), that's:

**Phase 1 + Phase 2 + Phase 3 + Phase 4** = ~15-20 days of focused work.

After that, the player has the new Career experience. Everything else (Phases 5-9, polish, cross-mode, content) extends and improves but doesn't gate the core change.

The two-week critical path takes you from "RPG ladder" to "football pyramid" with named cohorts and quarterly cinematics. That's the version worth playing.

---

*Living document. Update items as they ship. Cross-reference with `docs/MASTER_TODO.md` Section A.*
*Last updated 2026-05-21.*
