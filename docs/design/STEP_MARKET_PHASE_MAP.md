# STEP_MARKET extraction phase map (S9 step 3)

**Date:** 2026-07-23 · **Source file at time of mapping:** `src/state/store.jsx`,
case body lines 1256–2217 at `b359497` (7 phases already extracted, ending at the
`stepDayCloseAccountingPhase` call, line 1300). Produced by an analysis worker,
verified in use by the operator. **Line numbers drift with every extraction —
re-locate blocks by their comment banners, not by line.**

Two hard-won rules govern every extraction (violations broke the golden master
in phases 1 and 2): (1) every name a candidate block declares must be checked
against the ENTIRE remaining case body for reads AND reassignments, including
compound assignment; a name reassigned downstream cannot be a plain `const`
destructure. (2) values mutated in place across blocks (`flags`, `prices`,
`variables`, `newEventLog`) must keep object identity — pass-and-mutate, never
clone.

## Conflict zone — do not extract (parallel session owns these)

- `let hotTakeKnowledgeBonus = 0` (top of case)
- "Trading plan bonus" block
- "Block 4: Hot take scoring" block

Known bug in that zone (flagged, owned by the parallel session): the
`hotTakeKnowledgeBonus > 0` check runs before the only assignment, so the bonus
is dead on arrival.

## Case-wide accumulator chains

**Chain A — `planBonusStats`** (`let`, reassigned-by-spread, never mutated in
place). Touch order is load-bearing: conflict-zone seed → Achievement Check
(read) → Edge Decay (r/w) → Demotion Arc (read) → Weekly Challenges (r/w) →
Rule Streak (r/w) → …gap… → Market Remembers (r/w) → return. Cannot use the
pass-and-mutate contract; each touching phase needs an explicit in→out
contract, and their relative order must be preserved. Recommendation: one
consolidated chain-A phase rather than six separate ones.

**Chain B — `postAutoCash`** (`let`, `+=` exactly once, inside Legacy Trade
Offer). Pre-mutation readers: Achievement Check, MD Limit Check, Founded Firm.
Post-mutation readers: Challenge Drawdown, Client Portfolio, Annual Report,
Personal Metrics, and the final `cash:` in the return. Legacy Trade Offer's
phase must take `postAutoCash` in and return the updated value; no reader may
be reordered across it.

## Phase table

Risk grades: GREEN = self-contained, plain const destructure. YELLOW = needs a
`let` seed, positional pinning, or a threaded input. RED = chain member or
in-place mutator.

| # | Phase | Banner / feature | Declares (↓ = also read downstream) | Risk | Notes |
|---|---|---|---|---|---|
| 1 | Achievement check | "---- Achievement check ----" | partialNewState, newAchievements↓ | YELLOW | Chain A head-read; chain B pre-mutation read |
| 2 | Edge decay | "Blocks 5-7: Edge decay" | lastTrade, dryDays, edgeDecayStats | RED | Chain A; right after 1 |
| 3 | Demotion arc | "Blocks 5-7: Demotion arc" | curRankDef, rankMins, belowFloor, demotionWarningDays↓ | YELLOW | Reads post-Edge-Decay chain A |
| 4 | Weekly challenges | "weekly challenges" | curWeekIndex↓(→10), prevWeekIndex↓(→10), newWeeklyChallenges↓, newCompletedChallenges↓ | RED | Chain A + sole producer of week indices for 10 |
| 5 | Rule streak | "rule streak" | todayViolations, newRuleStreak↓, ruleStreakStats | RED | Chain A; right after 4 |
| 6 | Price alerts | "price alert" | newPriceAlerts↓ | GREEN | |
| 7 | Research note scoring | "research note" | rNoteWeekIndex, rNotePrevWeek, newResearchNotes↓ | GREEN | Own private week-index pair, no coupling |
| 8 | Quarterly review | "quarterly review" | newQuarterlyReview↓, lastQR | GREEN | |
| 9 | Insider offer | "insider" | newInsiderOffer↓ | GREEN | |
| 10 | Weekly forecast scoring | "weekly forecast" | newWeeklyForecasts↓ | RED | Reads 4's curWeekIndex/prevWeekIndex (TDZ-hazard comment in code); extract with 4 or hoist the indices |
| 11 | MD limit check | "MD limit" | partialStateForLimits, breach, newMdLimitBreach↓, newMdSuspension↓, newMdBreachCount↓, newMdLastBreachDay↓ | YELLOW | Chain B pre-mutation |
| 12 | Founded firm age | "founded firm" | newFoundedFirm↓ | YELLOW | Chain B pre-mutation |
| 13 | Commodity arc progression | "Block 10" | arcRng, newActiveArc↓, newCompletedArcs↓ | RED | MUTATES prices/variables + pushes newEventLog |
| 14 | NPC story trigger | "Block 10" | newActiveNPCStory↓ | GREEN | Phase also reads `completedNPCStories` (RO, not returned) — that field is owned by the `ADVANCE_NPC_STORY` reducer case, not this phase; an earlier extraction returned a `newCompletedNPCStories` passthrough that was dead (never mutated, never wired into the case's return) and has since been removed |
| 15 | Regime transition | "Block 10" | regimeScore, newRegimeLabel, newPendingRegimeTransition↓, lastRegimeLabel↓, lastRegimeScore↓ + block-scoped | GREEN | Reads variables RO — position relative to mutators is load-bearing |
| 16 | Legacy trade offer | "Block 10" | newLegacyTradeOffer↓, newLegacyTradeResult↓, careerYears | RED | Chain B pivot (postAutoCash += pnl) — in/out contract |
| 17 | Challenge drawdown | "Block 13" | newChallengeFailed↓ | YELLOW | Chain B post-mutation |
| 18 | City arc trigger | "Block 13" | newActiveCityArc↓, newCompletedCityArcs↓(→19) | YELLOW | Output threaded into 19 |
| 19 | Rank objectives | "Block 13" | newRankObjectives↓ | YELLOW | Reads 18's newCompletedCityArcs; reads state.mdBreachCount (NOT 11's same-tick output) |
| 20 | Junior analyst tasks | "Block 13" | newJuniorAnalysts↓ | GREEN | |
| 21 | Client portfolio update | "Block 13" | portfolioEquity, newClientPortfolios↓, newPendingClientPortfolio↓, cpRankOk | YELLOW | Chain B post-mutation |
| 22 | Geopolitical crisis | "Block 12" | geoRng, newGeopoliticalCrisis↓, newCompletedGeopoliticalCrises↓ | RED | MUTATES prices/variables + newEventLog |
| 23 | Desk culture events | "Block 12" | newDeskCultureEvent↓ | GREEN | |
| 24 | Annual report | "Block 12" | newAnnualReport↓ | YELLOW | Chain B post-mutation; uses yearNow/yearPrev |
| 25 | Weather events | "weather" | newLastWeatherEvent↓ | RED | MUTATES variables/prices + newEventLog |
| 26 | Economic surprises | "economic surprise" | newLastEconomicSurprise↓ | RED | MUTATES variables/prices + newEventLog |
| 27 | Year-end bonus | "year-end bonus" | newYearEndBonus↓ | GREEN | Uses yearNow/yearPrev |
| 28 | Colleague trade idea | "colleague" | newColleagueIdea↓ | GREEN | Reads _modIds (recompute from state inside the phase instead of threading) |
| 29 | Syndicate trade | "syndicate" | newSyndicateTrade↓ | GREEN | |
| 30 | Market Remembers | "crowded-trade memory" | commodityMemory↓ (locally-owned mutable copy), memoryEntries | RED | Chain A tail — last chain-A toucher before return |
| 31 | Personal metrics | "Personal metrics soft evolution" | ~20 locals, 4 read in return (careerSatisfaction, workFocus, socialCapital, wellbeing) | YELLOW | Chain B post-mutation. LANDMINE: `energy` (post-regen) vs `state.energy` (pre-regen) are BOTH used, for different sub-calculations |
| 32 | Cap unbounded arrays | "cap" | cappedJournal, cappedEventLog, cappedConsequences, cappedClosedTrades | GREEN | Positionally pinned LAST — reads newEventLog after all four mutators |

## Extraction order

1. **GREEN contiguous groups first** — each group extracts as ONE phase
   function at its exact original position (order among interleaved
   YELLOW/RED neighbors is load-bearing because of the prices/variables
   mutators; a GREEN block must not move across a mutator):
   - Group A: 6+7+8+9 (contiguous run)
   - Group B: 14+15 (contiguous)
   - Group C: 23 (single)
   - Group D: 27+28+29 (contiguous)
   - Singles in place: 20
2. **Coupled pairs:** 18+19 together; 4+10 together (but 4 is chain A — do
   with the chain-A pass).
3. **Chain-B satellites** in original positions: 1, 11, 12 (pre) / 17, 21,
   24, 31 (post).
4. **Chain A consolidated:** 2, 3, 4(+10), 5, 30 — strict order, one pass.
5. **RED mutators one at a time:** 13, 22, 25, 26 (proven pass-and-mutate
   contract).
6. **Chain-B pivot:** 16 (postAutoCash in/out).
7. **Last:** 32 — RESOLVED 2026-07-23: intentionally retained inline. The
   cap block is four .slice() calls that are the return-object prep,
   positionally pinned after every newEventLog mutator; a phase function
   there adds indirection for zero insulation.

## Cross-block couplings (watch list)

1. Week indices: 4 → 10 (TDZ-hazard comment exists in code).
2. `newCompletedCityArcs`: 18 → 19; 19's creation branch reads
   `state.completedCityArcs` directly instead — two sources for the same
   concept depending on branch.
3. Equity recomputed independently 3× (17, 21, 24) — same formula, three
   locals. Do not consolidate during extraction (behavior-neutral rule);
   flag for a later cleanup.
4. Personal metrics: `energy` vs `state.energy` — deliberate, do not collapse.
5. `_modIds` threaded ~700 lines to phase 28 — recompute inside the phase.
