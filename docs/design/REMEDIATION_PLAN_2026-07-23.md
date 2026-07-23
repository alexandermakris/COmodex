# Remediation Plan — answering the Expert Report

**Date:** 2026-07-23 · **Answers:** `docs/reviews/EXPERT_REPORT_2026-07-23.md` (audited at `d5461ac`)
**Author:** orchestrator synthesis. Each solution below is a builder-ready design: problem →
proposed mechanism → where it lands → acceptance → effort. Sequenced into four build waves at the
end, with the human-blocked items called out separately.

**Governing principle (from the report):** *if the player can see it, it must be mechanically
true.* Every P0 design below either makes a promise real or removes the promise. Nothing ships a
new promise without its mechanic.

---

## S1 · Make the promotion meter honest — by making it REAL, not by deleting it

**Status: SHIPPED 2026-07-23** — `fix/promotion-truth` branch, commit `54bbd65`. Objectives accelerant + retuned tenure floors + ObjectivesPage honest branching. Not yet merged into `feat/fable-completion`.

**Problem (A1-C2/C1):** two visible meters gate nothing; the real gate is a hidden tenure clock
(504 days to Trader ≈ 18 engaged hours) plus a random slot roll.

**Design — objectives become an accelerant, tenure floors drop:**
1. **Retune tenure floors** (`cohortPromotion.js:19-28`) so the curve front-loads:

   | Rank | today | proposed | engaged time to reach |
   |---|---|---|---|
   | Graduate | 60 | **15** | first session |
   | Analyst | 252 | **60** | ~1.5 h |
   | Junior | 378 | **130** | ~3 h |
   | Trader | 504 | **220** | ~5–6 h (was 18 h) |
   | Senior | 756 | **400** | ~10 h |
   | VP | 1008 | **650** | ~16 h |
   | Partner | 1260 | **950** | ~25–30 h (aspirational, reachable) |

2. **Wire `rankObjectives` as a real accelerator:** when all objectives for the current rank are
   complete AND tenure ≥ 50% of the floor, the next 60-day review is a **guaranteed** promotion
   (skip the slot roll). The existing "promotion review available" banner becomes true as written.
   Implementation: one check inside `checkCohortPromotion` reading
   `state.rankObjectives.promotionUnlocked`; delete nothing.
3. **Delete the third (stat-threshold) surface** fed by `ranks.js:11-82` promotion fields — or
   relabel to "desk expectations" with no meter. The two remaining surfaces (objectives, cohort
   review) are then both mechanically real.

**Acceptance:** a new player who completes intern objectives is promoted at the first review
(~day 15–20, session one). No visible meter exists that doesn't gate anything.
**Effort:** small — constants + ~15 reducer lines + copy. *(Wave 5)*

---

## S2 · Wire geopolitical crises into the tape

**Status: SHIPPED 2026-07-23** — commit `9231c66`.

**Problem (A2-C1, verified):** all 8 crises define `priceImpact` that is never applied.

**Design:** in `STEP_MARKET`, at the point the crisis is rolled (`store.jsx:2251`), mirror the
weather/surprise application blocks (`store.jsx:2329-33`):
- `prices[crisis.commodity] ×= (1 + crisis.priceImpact)`;
  `prices[crisis.secondaryComm] ×= (1 + 0.4 × crisis.priceImpact)` (guard `!= null` like arcs do).
- Push a supporting `varDelta` by crisis type (OPEC→`opec`, war/strait→`geo`, weather-adjacent→
  as authored) so the shock persists through the variable system instead of being a one-day blip.
- Log to `eventLog` + journal so the CommodTimes headline engine can pick it up.
- `GEOPOLITICAL_POSITION` then opens at the *post-shock* price — the player is trading the
  aftermath/continuation, which is the honest framing; update the card copy to say so
  ("The move has started. Position for what comes next.").

**Acceptance:** firing "Hormuz closure" moves CRUDE +8% that day and elevates `geo` for days
after; the crisis card price matches the tape. **Effort:** ~20 lines + copy. *(Wave 5)*

---

## S3 · Reprice the options desk

**Status: SHIPPED 2026-07-23** — commit `9231c66`. Independently verified: EV negative across the full commodity range, including at the 10% cap.

**Problem (A2-C2):** flat 3% premium vs volatilities varying 5× → gas straddles are a money pump,
gold options a trap.

**Design:** make premium volatility-proportional, calibrated to be *slightly* house-favored:
```
sigma5   = c.vol × 0.65 × √EXPIRY_DAYS          // engine's actual 5-day σ
premium  = notional × max(0.012, 1.15 × E[payoff-rate])
         ≈ notional × max(0.012, 1.15 × 5 × 0.4 × sigma5)   // closed-form approx is fine
```
Practically: `PREMIUM_PCT(c) ≈ clamp(2.3 × c.vol × 0.65 × √5, 0.012, 0.10)` — CRUDE lands ≈2.9%
(near today's 3%), GOLD ≈1.2%, TTF_GAS ≈6.5%. Keep strikes and `LEVERAGE_FACTOR` as-is (they're
fine once premium scales). Show the premium % on the ticket so the pricing is legible.

**Acceptance:** straddle EV ≤ 0 on every commodity (add a tiny script/test iterating the
commodity table); options remain attractive as *directional conviction* tools.
**Effort:** one formula in `OptionsModal.jsx` + a guard test. *(Wave 5)*

---

## S4 · Fix the front door (invite, copy, booth)

**Status: SHIPPED 2026-07-23** — commit `8a0df33`. Guest demo bypass verified end-to-end in-browser. One implementation bug caught and fixed live: `demoMode` was recomputed from a mutable URL on every render, so `AuthedApp`'s own query-cleanup effect flipped it back to false a moment after mount, unmounting the demo mid-flight — fixed with a lazy one-time `useState` capture.

**Problem (A5-C1/C2/H1/H2):** magic-link auth strips `?join=`; no guest path for the booth; the
auth screen mis-sells; Leagues page titled "Online competitive".

**Design:**
1. **Invite survives auth:** in `main.jsx`/`App.jsx` before any auth gating:
   `if (params.join) localStorage.setItem('commodex_pending_invite', code)`. The post-auth invite
   effect reads URL **or** that key, then clears it. Auto-run the lookup when a code is prefilled
   (`JoinLeague.jsx:30-43`) so the invitee's only tap is "Join".
2. **Booth/guest demo:** AuthScreen gains a quiet "Watch how it plays — try the guided demo"
   link → renders the demoMode career + DemoTour behind a local guest flag, **no Supabase
   session**. Guest can *only* run the demo; every other surface CTA routes to sign-up ("Keep
   your career — create an account"). `?booth=1` additionally bypasses `isBrandNewUser()` and
   auto-resets on exit, fixing the shared-iPad leak (A5-M1).
3. **Copy re-truth:** AuthScreen footer → "One career. Real leagues. Your first trade in 90
   seconds." (drop "Single-player"); soften "does not run for guests" (now false anyway);
   `LeaguesLanding` H1 + `JoinLeague` back-link → "Leagues".
4. **Demo reaches its climax:** when the DemoTour completes (day 1), show "Fast-forward to your
   first review →" which montages days 2–6 (auto-`STEP_MARKET`, ~700ms/day, skippable) into the
   forced day-7 ceremony. Booth visitors see the gold-foil beat inside 5 minutes (A5-H4).

**Acceptance:** new-user magic-link invite lands in the right league with one tap; a walk-up
reaches the promotion ceremony with zero sign-up; no copy contradicts the product.
**Effort:** small-medium, all client. *(Wave 5)*

---

## S5 · Prize integrity — the architecture call

**Status: DEFERRED — awaiting your product-call confirmation** (see Human-blocked items). Not started.

**Problem (A3-C1/C2):** competitions are fully local (bots + localStorage + forgeable "Certified"
card); league equity is client-asserted. The sponsorship artefact has no authority anywhere.

**Key insight:** a *self-paced* competition on a *deterministic seed* can never be cheat-proof —
a player who finishes once knows the whole path and can replay perfectly. No amount of signing
fixes hindsight. Therefore:

**Design — two-tier competitions:**
- **Practice tier (the 9 local scenarios, today's build):** stays exactly as is — self-paced,
  bots, instant. The scorecard label changes from "Certified result / Authorised" to
  **"Practice result · self-paced"** (relabel now, Wave 5 — removes the misrepresentation).
- **Prize tier (sponsored drops):** run on **league infrastructure**, which already has the right
  shape — server rows, RLS, roster locks, date-locked ticks (`ticksBetween(start_at, now)`), one
  seed revealed to everyone on the same wall clock. A sponsored competition = a league row with
  `format: scenario-id`, `privacy: open`, fixed `start_at`/`duration_days ≈ 7`, fresh $50k. The
  existing `LeagueGameView` scenario overlay (`isCompetitionMode`) already renders it. Because
  price days unlock in real time for all entrants simultaneously, hindsight replay is impossible
  by construction — determinism becomes a *fairness* feature instead of a cheat vector.
- **Server-computed standings (migration 007 + one Edge Function):**
  - `competition_results(league_id, user_id, equity_final numeric, computed_at, rank int)` +
    `prize_claims(id, result_id, claim_token uuid, issued_at, verified_at)` — RLS read-own,
    **no client write grants at all**.
  - `finalize_competition(league_id)` Edge Function, runnable after `end_at`: for each member it
    **recomputes equity server-side** — regenerate the price path from the league seed using the
    same pure engine code (`engine/prices.js` has no React imports; bundle it into the function),
    then mark each member's saved positions/closed trades against *server* prices. Client-saved
    equity is never trusted for standings; a save whose trades reference prices that don't match
    the server path is flagged and excluded.
  - Winners' scorecards render from `competition_results` + `claim_token`, and the card gains a
    verify line: `comodex.app/verify/<token>` (a public read-only page querying `prize_claims`).
    *This* tier may say "Certified".
- **League equity hardening (same function, same math):** `finalize_competition` generalizes to
  `finalize_league` — final standings for ordinary leagues are server-recomputed the same way.
  Live in-season leaderboards keep client equity (cosmetic, bounded by the 50× trigger) with a
  small "provisional" label; finals are authoritative.

**Acceptance:** a sponsored contest's final ranking is derived entirely from server-generated
prices + member trade records; a devtools equity write changes nothing final; a scorecard QR/URL
verifies against the database. **Effort:** medium — migration 007, one Edge Function reusing pure
engine modules, LeagueLobby copy for the open-roster case. Depends on human items H1-H3 below.
*(Wave 6)*

---

## S6 · Stop the league data loss

**Status: SHIPPED 2026-07-23** — commit `9e59554`, migration `007_league_save_integrity.sql` (authored, not yet applied to any database).

**Problem (A3-H1):** debounced last-write-wins saves; no unload flush.

**Design:** migration 007 adds `revision int not null default 0` to `league_members`.
`saveMyLeagueState` sends `{state, equity, revision: r+1}` guarded by `.eq('revision', r)`; on 0
rows updated → re-fetch, rebase (server state wins, replay pending local day if newer), retry
once. Add `pagehide`/`visibilitychange` flush that fires the pending debounce synchronously via
`navigator.sendBeacon`-style best effort (supabase-js call in `keepalive` fetch). Also cap saved
`history`/`prices` (last 120 days) to kill the >1MB blob (A3 scale finding).

**Acceptance:** two tabs trading concurrently converge without silent trade loss; closing the tab
mid-day persists the day. **Effort:** small migration + ~40 client lines. *(Wave 6)*

---

## S7 · Harden the social (004) tables before their UIs ship

**Status: SHIPPED 2026-07-23** — same commit/migration as S6.

**Problem (A3-H2):** client-authored `author_name`, `target_id`, `partner_b`; missing `WITH CHECK`.

**Design (inside migration 007):** chat inserts go through an RPC that derives `author_name` from
the caller's `league_members` row (client column write revoked); `trade_update_target` gains
`WITH CHECK` restricted to `status` transitions by the named counterparty; `shared_portfolios`
insert policy requires both parties to be league members and `partner_b <> partner_a`; add the
missing `updated_at` triggers. **Effort:** SQL only, ~1 hour. *(Wave 6, same migration)*

---

## S8 · Give multiplayer the good market + honest correlations

**Status: PARTIAL — 2 of 3 pieces shipped 2026-07-23.**
- Seeded event rolls (part of point 1): done, `baccaf9`. The deeper "move the event
  roll into STEP_MARKET so Leagues/Competitions see it too" half of point 1 is
  explicitly NOT done — tracing the code showed Career applies scheduled/shock
  events via a separate APPLY_EVENT dispatch *before* STEP_MARKET runs each day,
  so a naive move would double-apply events for Career. Needs a dedicated design
  pass restructuring DailyLoop's event-card sequencing (the same after-the-fact
  pattern S2 used for geopolitical crises), not a quick fix. Flagged, not rushed.
- Factor-model shocks + correlation matrix (point 2): done, `05fe16e`. Independently
  re-verified by re-deriving the formula in a standalone simulation before merging.
- Maintenance margin + real rank caps (point 3): done, `dac3421`.

**Problem (A2-H2/M2):** scheduled/shock/extreme events are Career-only; no cross-commodity
co-movement; Career event rolls unseeded.

**Design:**
1. **Move the event roll into `STEP_MARKET`** behind a seeded RNG
   (`mulberry32(seed ^ dayIndex × 2654435761)`): scheduled events by calendar, shock/extreme by
   seeded weight roll. `DailyLoop`'s event *phase* stays as the Career presentation layer (it
   reads what the reducer rolled instead of rolling itself); Leagues/Competitions get the same
   world-events through the shared path automatically — and identically for every member of a
   seed (fairness). Kill the `Math.random` call sites (`store.jsx:4652,4680`, `DailyLoop.jsx:560`).
2. **Factor-model shocks** (`prices.js:105`): three complex factors + one market factor,
   `shock_i = (β_cx·z_complex + β_m·z_mkt + √(1−β²)·ε_i) × vol × 0.65` with a small
   `COMPLEX = {energy:…, metals:…, ags:…}` beta map; twin pairs (CRUDE/BRENT, WHEAT/WHEAT_KS,
   GOLD/SILVER) get β ≈ 0.92. Then **regenerate `CorrelationMatrix`'s taught values from the
   betas** so the education matches the engine.
3. **Maintenance margin:** EOD check `equity < 0.15 × grossNotional` → force-close from the
   largest losing position until clear, journal "MARGIN CALL", MD reaction hook. Also enforce
   `rank.maxSizePct/maxLeverage/maxPositions` inside `OPEN_POSITION` and size off `bookSize`
   (A1-H4/H5) — one clamp block, and the rank fantasy becomes real.

**Acceptance:** same seed → identical event sequence across clients; WTI/Brent realized ρ ≥ 0.9;
a 3×-levered wrong-way book gets margin-called instead of going −180%. **Effort:** medium.
*(Wave 7)*

---

## S9 · Engineering foundation — tests first, then carve the reducer

**Status: PARTIAL — 4 of 6 steps shipped 2026-07-23, step 3 (the reducer
extraction) nearly complete — 17 phases extracted across 11 waves,
STEP_MARKET down from ~1,474 to ~410 lines. Driven since phase 8 by
docs/design/STEP_MARKET_PHASE_MAP.md (an exhaustively verified block
map: 32 blocks, two accumulator chains, four in-place mutators, all
graded and sequenced). ONE extraction remains: the chain-A
consolidated pass (planBonusStats chain — achievement check, edge
decay, demotion arc, weekly challenges + weekly forecast scoring,
rule streak, Market Remembers), deliberately parked until the
parallel hot-take session clears the conflict zone it borders. The
array-cap tail is intentionally retained inline (see the map). Earlier
per-phase notes below — 7 phases
done, STEP_MARKET down from ~1,474 to ~1,007 lines. Revised estimate:
~10-12 phases total, not the original ~5-6 — see the phase-4 note below.**
- Step 1 (golden master + the 5 targeted tests): done, `509f372`. Required solving
  a real blocker first — store.jsx is JSX, Node can't import it natively — via
  Vite's ssrLoadModule rather than the extraction the plan originally implied,
  keeping zero production-code risk. `reducer`/`migrateCareer` exported (pure
  functions, no behavior change) so tests can exercise them directly.
- Step 2 (persist debounce + flush, context split): done, `2fdc42c`. The context
  split is explicitly groundwork (DispatchContext + useDispatch added) — it does
  NOT yet reduce re-renders for existing consumers, since ~230 components
  destructure both state and dispatch from useStore() today. Real re-render
  wins require incremental migration or a selector hook, both still open.
- Step 2b (bundle): done, `1abca62`. Entry chunk 1.07MB -> 816KB via vendor
  chunking (framer-motion, recharts). The react/react-dom split didn't take
  effect as configured — flagged, then FIXED in `ba88d81`: the object-form
  manualChunks never claimed react/jsx-runtime, so React was absorbed into
  vendor-motion and vendor-react shipped as a 73-byte stub. Function-form
  matching with framer/recharts checked first fixed it — vendor-react is now
  a real 142KB chunk, vendor-charts dropped 541->426KB (d3-* correctly
  attributed), verified by booting the guided demo on the production bundle
  via "vite preview" (manualChunks doesn't affect dev builds, so the dev
  server proves nothing here).
- Step 3 (extract STEP_MARKET phases into engine/dayStep/*.js) — STARTED,
  phase 1 of ~5-6 done, `4c60f20`: the market-advance phase (RNG seed,
  `stepMarket` call, price validation, roguelite modifier hooks, cascade
  application, `geoElevatedDays` flag, price/variables history) extracted
  into a pure `engine/dayStep/priceStep.js`. Golden master matched
  byte-for-byte after the fix below — no behavior change.
  Also exported `safeNum` from `engine/prng.js` (alongside the existing
  `clamp`) so the phase file doesn't import from `state/store.jsx` (would
  be a state→engine→state circular dependency); `store.jsx`'s own local
  `safeNum`/`clamp` were left untouched for their other ~60 call sites.
  **Caught by the golden master on the first attempt:** a second, unrelated
  reference to `_modIds` (a colleague-idea gate later in the case body) was
  outside the extracted block and broke silently — swallowed by
  STEP_MARKET's own try/catch, which froze the day's step and produced a
  wildly different 200-day trajectory. Bisected by logging day-by-day
  prices against the pre-extraction code until the exact divergence day
  surfaced the `ReferenceError`. Fixed by recomputing `_modIds` again in
  the outer reducer body (cheap, pure, one line) rather than threading it
  through the phase function's return contract for an unrelated concern.
  This is exactly the failure mode the golden master exists to catch —
  worth remembering for the remaining phases: **grep the *entire* case body
  for every name declared in an extracted block before assuming its scope
  is self-contained**, not just the immediately-surrounding lines.
  Remaining phases (events, arcs, wellbeing, cohort, briefs) are left for
  future increments, per the plan's own staged approach — do NOT attempt
  the rest in one sitting; this single ~60-line phase already surfaced a
  real bug despite looking self-contained.
  Phase 2 done, `b868ca7` + `fd16785`: the position-management phase
  (F7 stop-loss/take-profit auto-close, F6 option expiry settlement, F8
  maintenance-margin liquidation) extracted into
  `engine/dayStep/positionStep.js`. Required a prerequisite move first —
  `currentPnL`/`totalEquity` relocated from `state/store.jsx` to a new
  `engine/pnl.js` (both were already pure; store.jsx re-exports both
  names so its ~20 external importers are unaffected) — since the phase
  needs `currentPnL` and importing it from `store.jsx` would be a
  state→engine→state circular dependency.
  **Two more real bugs caught before merge, both from the phase-1
  lesson paying off:** (1) `export { X } from '...'` doesn't create a
  local binding, so store.jsx's own ~10 internal `currentPnL` call
  sites broke immediately — caught by the test suite (9 failures),
  fixed by importing then separately re-exporting. (2) the whole-case
  grep this time used a regex that also matches compound assignment
  (`+=`), not just bare `=`, which caught `postAutoCash += pnl` in an
  unrelated legacy-trade settlement block ~640 lines further down
  before it could repeat the `_modIds` failure mode — `postAutoCash`
  is the running day's cash total across multiple features, not owned
  solely by this phase, so it stayed a mutable `let` seeded from the
  phase's return value instead of a `const` destructure. Also found
  (and left as a one-line note, not removed): `autoClosedPositions`,
  built inside the original block on every SL/TP close, is never read
  anywhere — genuinely dead code, confirmed via the same grep.
  21/21 tests green, golden master byte-for-byte, browser-verified.
  Phase 3 done, `f8bee47`: the world/news phase (fleet rotation, rival AI
  incl. the scripted Marcus Webb rival, cohort leaderboard, desk-bottom
  MD-relationship tracking, ambient city flavour, CommodTimes news log)
  extracted into `engine/dayStep/worldStep.js`. First phase to pass all
  21 tests on the first attempt — both prior lessons (whole-case grep
  including compound assignment, checking every downstream reference
  before assuming self-containment) were applied up front instead of
  found by a failure. `flags` is passed in and mutated in place rather
  than cloned, since the outer binding must keep pointing at the same
  object later code still touches. 7 now-fully-unused imports removed
  from store.jsx as a result.
  Phase 4 done, `93ba206`: headhunter-offer roll (F5), crisis-mode
  drawdown detection (F1), and the low-equity firing-warning mechanic
  extracted into `engine/dayStep/riskStep.js`. 21/21 green on the first
  attempt again. Preserved one subtle original quirk verbatim rather than
  "fixing" it: `newPendingFiring.day` uses the pre-step `state.dayIndex`,
  not the freshly stepped `dayIndex` like everything else in this phase.
  **Revised estimate:** after 4 phases, STEP_MARKET is down from ~1,474
  to ~1,141 lines — the original "~5-6 phases" total was optimistic; the
  remaining body (headhunter/crisis done, but phased events, research-arm
  resolution, junior trader, client requests, annual review, energy/
  burnout, regulatory arc, daily P&L/equity history, monthly check-in,
  and more still to go) is a long tail of many smaller, less naturally-
  chunky feature blocks. Expect roughly double the original estimate
  before STEP_MARKET is fully decomposed — still doing one phase per
  increment, golden-master green after each; not compressing the
  remaining passes to hit a smaller number.
  Phase 5 done, `c3ecfbe`: three mutually independent daily rolls —
  multi-day phased events (F2), Research Arm note resolution, Junior
  Trader's own trading (F7) — grouped into
  `engine/dayStep/careerFeaturesStep.js`. 21/21 green first try.
  Phase 6 done, `6c88a1d`: client-request roll (F6), the once-a-year
  performance review trigger (F9), energy/burnout/sabbatical tracking
  (F3), and the regulatory-arc trigger (F5) into
  `engine/dayStep/dailyRhythmStep.js`. Highest downstream fan-out yet
  (`energy`/`daysPlayed` each read 17× later) — verified none of the 11
  returned names are ever reassigned downstream (only read), which is
  what actually matters for a safe `const` destructure. 21/21 green
  first try.
  Phase 7 done, `28f17ca`: daily P&L tracking, the equity curve, and
  the monthly check-in into `engine/dayStep/dayCloseStep.js` — first
  phase drafted by a worker subagent with the operator verifying. The
  trading-plan-bonus block was deliberately left in place (a parallel
  session is fixing the hotTakeKnowledgeBonus ordering bug in that
  region; extracting it now would guarantee a conflict).
  Also this wave, a verified negative on the S9-step-2 follow-up: an
  audit of all ~140 useStore() call sites found ZERO dispatch-only
  components — every dispatcher also reads state in render, so the
  useDispatch() migration is a dead end as a mechanical pass. Re-render
  wins require a selector hook (design work, still open).
- Step 6: done, `35dee36` + `1352e3b`. Deleted 31 genuinely-dead reducer cases
  (confirmed via multi-line dispatch-site regex + a search for indirect
  `dispatch(x.action)` patterns, which caught 3 false positives — `CRISIS_ADD`/
  `CRISIS_HEDGE`/`CRISIS_REDUCE_BOOK` — that a naive grep would have flagged as
  dead). Wired `equityHistory` in STEP_MARKET (was declared/backfilled but
  never pushed to — `CompetitionGameView`'s scorecard sparkline had been
  rendering empty since it was wired in). Fixed `traderTier.js`'s
  `readCareerSlots()` reading a `commodex_career_slot_N` key no save path
  writes (`careerPoints()` always returned 0). Namespaced `competition_meta`
  → `commodex_competition_meta`. Verified via `node --test` (21/21) plus a
  one-off script confirming `CompetitionGameView`'s exact equityCurve
  expression now returns real values.
  **New finding, not fixed (flagged as a follow-up task):**
  `traderTier.js` and `cohortAlumni.js` both separately read a
  `commodex_competition_meta_v1` key with fields `wins`/`top10` that
  `competitionMeta.js` never wrote even pre-rename (it writes `won`/
  `top10pct` under a different key) — Trader Tier's competition-points
  bucket and the cohort "won all three modes" badge are silently always
  zero/false. Needs a shape reconciliation across 3 files, not a one-liner.

**Problem (A4):** 4,683-line store, 1,400-line STEP_MARKET, 1 test, persist-on-every-dispatch,
single context, 1.07MB entry chunk.

**Design (strict order — tests before refactor):**
1. **Golden-master harness first:** `test/goldenMaster.test.js` — run `newCareer({seedId})` +
   200 seeded days of scripted actions, snapshot the final state JSON. This pins current behavior
   before anything moves.
2. **The five targeted tests** from the report (migration round-trip, STEP_MARKET invariants,
   open/close P&L, totalEquity across instruments, cap enforcement).
3. **Extract STEP_MARKET phases** into `engine/dayStep/*.js` pure functions (prices → events →
   arcs → wellbeing → cohort → briefs), one per PR, golden-master green after each.
4. **Persist:** trailing 300ms debounce + flush on day-boundary actions and `pagehide` (make the
   existing comment true); **context:** split `StateContext`/`DispatchContext` now (one-hour
   change, kills the worst re-render class), selector hook later if profiling demands.
5. **Bundle:** `manualChunks: {vendor-react, vendor-motion, vendor-charts}` + lazy-load recharts
   surfaces; engine stays eager (it *is* the game).
6. **Deletions:** the ~34 dead reducer cases, dead `equityHistory` (or wire it: push
   `{day, equity}` on day close — the scorecard sparkline wants it; prefer wiring, it's 3 lines),
   fix `careerPoints` key (`commodex_career_slot_` → `commodex_save_`), namespace
   `competition_meta`. **Done** — see step 6 status above.

**Acceptance:** CI runs a suite that would actually fail on a P&L regression; entry chunk
< 600KB; no dispatch serializes state more than ~3×/second. **Effort:** the long pole; staged.
*(Wave 8, runs alongside everything)*

---

## Build waves (worker-parallel, orchestrator-merged)

| Wave | Workers | Contents | Effort | Status |
|---|---|---|---|---|
| **5 — Truth pass** | W12 sim-truth (S2+S3+`'OIL'`+autopsy-threshold) · W13 progression (S1) · W14 front door (S4 + scorecard relabel) | All P0. No schema, no server. | ~1 worker-day each | **DONE** — `9231c66`, `54bbd65`, `8a0df33` |
| **6 — Money** | W15 migration 007 (S6+S7 — the two bug-fix pieces; **S5's schema/finalize function deferred**, see below) · W16 finalize Edge Function (S5) · W17 realtime slimming (A3 scale) | Prize integrity. | ~1 week | **Partial** — S6+S7 done (`9e59554`, migration 007). S5 (finalize function, migration 008, realtime slimming) not started — blocked on your product-call confirmation. |
| **7 — Depth** | W18 shared events + seeding (S8.1) · W19 factor model + matrix (S8.2) · W20 margin + rank caps (S8.3) | Market credibility. | ~1 week | **Partial** — seeding (`baccaf9`), factor model (`05fe16e`), margin+caps (`dac3421`) done. Full "Leagues sees the event layer" deferred, see S8. |
| **8 — Foundation** | W21 golden master + 5 tests · W22 persist/context/chunks · W23 STEP_MARKET extraction (serialized) | Continuous. | ~2 weeks elapsed | **Partial** — W21 (`509f372`), W22 (`2fdc42c`, `1abca62`), and the dead-code/dead-field deletion step (`35dee36`, `1352e3b`) done. W23 (the reducer extraction) started — phase 1 of ~5-6 (`4c60f20`); remaining phases continue in future increments — see S9. |

Wave 5 is complete. Note the migration split from the original plan: S6+S7 (pure bug fixes, no product
dependency) shipped as migration **007**; S5's tables (`competition_results`, `prize_claims`) and its
finalize Edge Function will be migration **008** once the two-tier competition model is confirmed.

## Human-blocked items (operator to-do)

1. **Supabase Pro upgrade** + apply migrations 006 (already authored) then 007 — Wave 6 gate.
2. **Deploy the finalize Edge Function** (needs Supabase CLI auth) — Wave 6 gate.
3. **Domain + pinned auth redirect allowlist** (closes A3-M1) — before any real users.
4. **Product call:** confirm the two-tier competition model in S5 (practice = self-paced local;
   prizes = date-locked open leagues). Everything in Wave 6 builds on this call.

## What this plan deliberately does NOT do

- No store rewrite before tests exist (S9 order is load-bearing).
- No anti-cheat for the *practice* tier — labeled honestly instead (hindsight-proofing a
  self-paced deterministic game is impossible; we relocate the stakes, not the fun).
- No new visible features anywhere until Wave 5 lands — the report's core lesson is that the
  product's problem is unkept promises, not missing ones.
