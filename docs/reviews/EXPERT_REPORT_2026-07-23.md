# COmodex — Expert Report

**Date:** 2026-07-23 · **HEAD:** `d5461ac` (feat/fable-completion) · **Method:** five independent
expert analyses run in parallel against the live source (game design & economy, market-simulation
credibility, multiplayer architecture & security, codebase health, first-session UX), synthesized
by the orchestrator. Every CRITICAL claim was independently re-verified against the code before
inclusion. All citations are `file:line` at the HEAD above.

---

## Executive summary

COmodex is a **rich, atmospheric, mechanically inventive trading sim with an honesty problem**.
The craft is real: a signed fundamental-factor price model with learnable structure, event content
that a commodities professional would call accurate, a pure and disciplined engine layer, serious
mobile UX, deterministic seeded competitions, and security-aware Supabase foundations. Very little
of the codebase is *bad*.

The defining defect is consistent across all five lenses: **the presentation is ahead of the
mechanics**. The game repeatedly shows the player things that are not mechanically true — promotion
meters that gate nothing, crisis headlines that never move prices, "Certified" scorecards backed by
simulated opponents and editable localStorage, rank caps that exist only in the UI, a correlation
matrix teaching relationships the price engine doesn't produce, and an auth screen that says
"single-player" in front of a three-mode multiplayer product. Each individual gap is small; together
they define the current state: **a high-ceiling product that breaks trust exactly where a curious,
knowledgeable player pokes it.**

Almost every finding below is a wiring, tuning, or copy fix — not an architectural rewrite. That is
the good news, and it is unusually good: the gap between what this is and what it presents as can
be closed in weeks, not months.

### Scorecard

| Lens | Score | One-line verdict |
|---|---|---|
| Game design & economy (Career) | **5 / 10** | Systems are 8/10; progression tuning and integrity are 4/10 |
| Market simulation credibility | **5 / 10** | Real learnable engine; showcase systems inert (geo) or exploitable (options) |
| Multiplayer architecture & security | **4.5 / 10** | Strong RLS substrate; zero server authority where money would flow |
| Codebase health & maintainability | **5 / 10** | Clean engine layer; 4,683-line mega-reducer, ~no tests |
| First-session UX | **6 / 10** | Excellent in-game onboarding behind a leaky, contradictory front door |
| **Overall** | **≈ 5 / 10 today** | **High ceiling: most findings are wiring/tuning/copy, not rewrites** |

---

## The unifying theme: the honesty gap

Independently, all five analysts converged on the same class of defect — surfaces that promise
mechanics which don't exist:

1. **Two fake promotion meters, one hidden real gate.** Rank stat thresholds (`ranks.js:11-82`)
   gate nothing; `rankObjectives.promotionUnlocked` (`store.jsx:2196`) renders "promotion review
   available" (`RankObjectivesPanel.jsx:88-93`) but nothing consumes it. The only real gate is a
   hidden tenure clock + quarterly slot roll (`cohortPromotion.js:19-28`).
2. **Geopolitical crises are decoration.** All 8 crises define `priceImpact` (OPEC cut CRUDE +7%,
   Hormuz +8%, wheat ban +9% — `geopoliticalEvents.js:4-109`) but the value is never applied to
   prices; `GEOPOLITICAL_POSITION` (`store.jsx:3713-3736`) opens a vanilla 1×/5% position at the
   unchanged price. *(Orchestrator-verified.)*
3. **"Certified result / Authorised" on a forgeable card.** `CompetitionScorecard.jsx:168,232,420`
   certifies a rank computed against simulated bot entrants (`competitionState.js:283-300`) from
   props + editable localStorage (`competitionMeta.js`). No server knows the result exists.
4. **Rank caps and book size are cosmetic.** `OPEN_POSITION` (`store.jsx:813-841`) never reads
   `maxSizePct` / `maxLeverage` / `maxPositions` / `bookSize`. *(Orchestrator-verified: zero reads
   in the store.)* The "your book grows 10k→20M" fantasy does not change trade economics.
5. **The UI teaches correlations the engine doesn't produce.** Every commodity draws an independent
   shock (`prices.js:105`; realized cross-correlation ≈ 0.005), yet `CorrelationMatrix.jsx:7-23`
   teaches Crude–USD −0.7, Gold–USD −0.8. WTI and Brent do not co-move.
6. **The front door mis-sells the product.** AuthScreen: "Single-player. No public leaderboard."
   (`AuthScreen.jsx:481`) in front of Leagues + Competitions doors; the Leagues page is still
   titled "Online competitive" (`LeaguesLanding.jsx:387`).

**Recommendation:** adopt a standing product rule — *if the player can see it, it must be
mechanically true* — and burn this list down first. It is nearly all constants, ~10-line wirings,
and copy.

---

## 1 · Game design & economy — 5/10

**Progression math (computed from code constants).** Promotions fire only via
`checkCohortPromotion` on 60-day review boundaries (`store.jsx:476`). Expected game-days
(≈45s engaged each): Graduate ~90, Analyst ~366, Junior ~765, **Trader ~1,455 (~18 engaged
hours)**, Senior ~2,450, VP ~3,800, **Partner ~5,540 (~69 hours)**. The 504-day Junior→Trader
tenure floor flagged in the old audit is unchanged (`cohortPromotion.js:23`) and is now the *only*
path. First promotion is ~an hour away; comparable career sims deliver it in session one.

- **CRITICAL** — Tens-of-hours tenure grind as the spine of a "casual solo" mode; fast-forwarding
  actively tanks cohort standing (`careerCohort.js:110`).
- **CRITICAL** — The two fake meters + hidden real gate (theme item 1): a trust-killing broken
  promise a player hits in week one.
- **HIGH** — No fast early win (first ceremony ~90 game-days).
- **HIGH** — `bookSize` cosmetic; rank caps unenforced in the reducer (theme item 4).
- **HIGH** — Year-end bonus is the only large recurring beat and it's trade-decoupled: up to
  +$44k on a ~$50k intern book (`store.jsx:2360-2374`), once per 252 game-days — outside any
  retention window.
- **MEDIUM** — Marcus Webb rubber-bands permanently 10-15% above the player (`store.jsx:1339-48`);
  cohort risk-scoring falls back to the most forgiving band for the player (`careerCohort.js:66`);
  trade-autopsy trigger scales off cosmetic bookSize so the best learning beat over-fires early and
  vanishes late (`autopsy.js:13-21`); missions/streaks carry no tangible reward.
- **LOW** — Dead transition air on quiet days; "consecutiveQuarters" are 60-day periods; dead
  `require()` in START_DAY (`store.jsx:497-502`).

**What's strong:** the day loop itself (brief → thesis-backed trade → autopsy on real losses),
procedural brief quality, arcs, the named cohort, Squawk Box ambience, and a sane anti-snowball /
anti-death-spiral economy (firing floor at `store.jsx:2108-14`).

**Quick wins:** relabel the objectives panel (kill the broken promise, ~1h) · cut early tenure
constants (intern 60→20, graduate 252→80, analyst 378→150, ~30min) · autopsy threshold off equity
(~30min).

---

## 2 · Market simulation credibility — 5/10

**What a pro would respect:** `PRICE_COEFFS` (`commodities.js:456-566`) is a genuinely well-signed
factor model (CRUDE +opec/+geo/−eia/−usd; GOLD −realRate/−usd; COPPER +pmi/+mineDisrupt), the
brief surfaces real thresholds, variables persist with slow mean-reversion — **learnable edge of
~+0.3-0.6%/day vs ~1.2% noise; over 30 days roughly 50-65% of P&L variance is skill.** Event
*content* (magnitudes, directions, conditional weights, cascades) is above genre norm. Competitions
are deterministic by seed — fair by construction.

**What breaks trust:**

- **CRITICAL** — Geo crises never move the tape (theme item 2). Fix is ~10 lines in `STEP_MARKET`
  mirroring the weather/surprise application blocks (`store.jsx:2329-33, 2350-54`).
- **CRITICAL** — Options are a money pump. Flat 3% premium / fixed 2% OTM / 5× payout
  (`OptionsModal.jsx:12-14`) against 5-day 1σ moves ranging 1.16% (GOLD) to 5.81% (TTF_GAS):
  ~9 of 30 commodities have +EV vanilla options; a TTF straddle returns ≈ +8.6% of notional per
  5 days, near-deterministically. Fix: `premium = notional · k · vol · √days` (one line).
- **HIGH** — No margin/maintenance/liquidation model: up to 3× equity notional with no forced
  close; max loss −180% of equity on a floored move (`store.jsx:813-841`, `prices.js:107`).
- **HIGH** — The richest event layer (scheduled/shock/extreme, `events.js`) fires only inside
  Career's `DailyLoop` phase (`DailyLoop.jsx:493-96`). **Competitions and Leagues advance via bare
  `STEP_MARKET` and never see it** — the sponsorship-facing market is close to pure seeded GBM.
- **MEDIUM** — Career event rolls use `Math.random`, breaking same-seed reproducibility
  (`store.jsx:4652, 4680`; `DailyLoop.jsx:560`). *(Orchestrator-verified.)*
- **MEDIUM** — No common factor shock → WTI/Brent/metals/wheat pairs uncorrelated; the spread
  instrument is double-noise; the correlation matrix mis-educates (theme item 5).
- **MEDIUM** — Phantom `'OIL'` id silently breaks the Partner "Black Swan Short" legacy trade
  (`store.jsx:2063`). *(Orchestrator-verified.)*
- **LOW** — Brief prints the decision rule outright; thin-tailed baseline diffusion (gaussian ×
  0.65 haircut).
- **Note for short contests:** over ~7 days, edge (~2.8%) ≈ noise (~3.2%) — leaderboards will
  crown max-leverage coin-flippers. Consider vol-normalized or Sharpe-style scoring for sponsored
  formats.

**Quick wins:** wire geo `priceImpact` (~10 lines) · vol-aware premium (1 line) · shared
market-factor shock with betas (~5 lines) · `'OIL'`→`'CRUDE'` (1 char).

---

## 3 · Multiplayer architecture & security — 4.5/10

**Strong substrate:** RLS on every table, `SECURITY DEFINER` RPCs with explicit `auth.uid()`
checks, atomic join/create, migration 005's column lockdown, correct 006 lobby/host model, sane
auth flows. Above the indie baseline.

**But the money property is absent:**

- **CRITICAL** — Competitions have zero server authority: simulated entrants, localStorage
  lifetime stats, client-rendered "Certified" PNG (theme item 3). As proof for a prize: worthless.
- **CRITICAL** — League equity is client-asserted: `totalEquity(state)` computed client-side
  (`store.jsx:4170`) and written raw (`leagueGameApi.js:84-92`); the 005 bound only rejects
  >50× starting cash — on a $50k league a cheater writes **$2.5M in one devtools line**. The
  leaderboard sorts a number the client chose. Host can also lift the ceiling pre-start
  (`001:153-56` allows unrestricted creator update of `config`).
- **HIGH** — League saves are last-write-wins: debounced 600ms update, no revision/CAS column, no
  `pagehide` flush (`LeagueGameView.jsx:340-46`) — two tabs or a reconnect silently drop trades.
- **HIGH** — v2 social tables (004) trust client-authored `author_name` / `target_id` /
  `partner_b`; `trade_update_target` has `USING` but **no `WITH CHECK`** (`004:153-178`). Forgeable
  chat identity and proposal rewrites the day those UIs go server-backed.
- **MEDIUM** — `emailRedirectTo: window.location.origin` (`authContext.jsx:71,87,95`) is safe only
  if the Supabase redirect allowlist is pinned — config-dependent risk. Invite lookup is an
  un-rate-limited enumeration oracle returning full config (`006:147-169`). Email enumeration on
  sign-up.
- **Scale:** realtime pattern re-fetches the full member list on every member event with the full
  `state` jsonb riding each broadcast (`leagueGameApi.js:105-22`, `LeagueGameView.jsx:392-97`) —
  ~O(N²) at 200 members; will melt the free tier. `history`/`prices` in the saved blob are
  unbounded (>1MB risk).

**Minimum bar to award real money:** (1) client submits a signed deterministic trade log; server
replays it against the seed and computes equity/rank — nothing player-written is trusted for
standings; (2) a finalize RPC stamps `final_rank`/`finished` (already locked client-side, just
unimplemented) and issues signed claim tokens behind a server-hosted verify URL; (3) server-side
membership for Competitions; (4) the H1 revision guard; (5) paid tier + pinned redirect allowlist.
**Until (1)–(2), "sponsored prize competition" is a UI mockup.**

**Quick wins:** revision column + CAS + pagehide flush · harden 004 before wiring (derive
`author_name`, add `WITH CHECK`) · trim the invite oracle · relabel the scorecard "Certified" →
"Unofficial result" until server-signing exists.

---

## 4 · Codebase health & maintainability — 5/10

| Metric | Value |
|---|---|
| Source | 82,737 LOC / ~350 files |
| `components/` | 44,119 LOC — **230 files flat** (docs claim ~30) |
| `store.jsx` | **4,683 LOC · 177 handled action types · STEP_MARKET ≈ 1,400 LOC** (`1244-2647`) |
| Dead reducer cases | ~34 (~19%) never dispatched |
| Bundle | entry **1.07MB** (344k gz) + DailyLoop **697k** (199k gz); no `manualChunks` |
| localStorage | ~34 distinct keys; 1 broken read; 1 un-namespaced |
| Tests | **1 file / 3 assertions / 19 LOC** (options settlement) — CI green is vacuous |
| Silent `catch {}` | 96 of 186 catch blocks (52%) |

- **HIGH** — Mega-reducer: untestable, unreviewable, merge-conflict magnet; only STEP_MARKET has a
  try/catch — any other case's throw blanks the surface (7 error boundaries total).
- **HIGH** — `persist()` runs full-state `JSON.stringify` **on every dispatch**
  (`store.jsx:4680`); the comment claims a throttle that does not exist. Main-thread ~1MB
  serializations per click.
- **HIGH** — Single context `{state, dispatch}`: every dispatch re-renders every `useStore()`
  consumer including 2,109-LOC DailyLoop.
- **HIGH** — Both bundle-budget breaches trace to eager engine imports in the entry chunk; route
  lazy-loading is otherwise excellent (~40 lazy routes).
- **MEDIUM** — `migrateCareer` (296 lines, ~130 backfills) is presence-based only; version is
  stamped but never read — shape changes will pass silently. ~34 dead cases. `components/` →
  `modes/competitions/` upward imports invert layering. 96 silent catches swallow save-corruption
  signals despite an existing `trackError`.
- **LOW** — `traderTier.careerPoints()` reads a key that is never written (`commodex_career_slot_`
  vs `commodex_save_`) → always 0. `equityHistory` is declared/backfilled but never pushed
  (explains why the scorecard sparkline will flat-line; see UX/scorecard). `'competition_meta'`
  key un-namespaced.

**Healthy and verified:** engine has zero React imports; data layer pure; no circular store↔engine
deps; every live growth vector is capped (trades ≤500, journal ≤200, priceHistory ≤730); NaN
sanitization + safe default in the reducer; lean 8-dep footprint.

**First five tests to write:** `migrateCareer` round-trip · STEP_MARKET invariants (no NaN, caps
hold) · open/close P&L correctness · `totalEquity` across instrument types · array-cap
enforcement.

**Quick wins:** real debounce on persist · `manualChunks` + lazy recharts · delete the ~34 dead
cases, the broken careerPoints read, and the dead `equityHistory` field (pure subtraction).

---

## 5 · First-session UX — 6/10

**Funnels (reconstructed step counts):** cold start → first trade: 1 email round-trip + ~5 taps
(the "90-second first trade" design is real — best-in-class once inside). Invite: ~2 taps *if the
code survives* — see C1. Demo: 4-step tour ends day 1; payoff is at day 7.

- **CRITICAL** — **The invite funnel drops the code.** Magic-link auth redirects to bare
  `window.location.origin` (`authContext.jsx:71`), stripping `?join=CODE`; there is no stash. The
  #1 acquisition path fails for essentially every new user. Fix: persist the invite pre-auth.
- **CRITICAL** — Hard auth wall, no guest mode, and the guided tour is *behind* it — a booth
  walk-up can't touch the game without an email + inbox round-trip.
- **HIGH** — Front-door contradictions (theme item 6): "Single-player…" footer; Leagues page
  titled "Online competitive" (`LeaguesLanding.jsx:387`, `JoinLeague.jsx:80`); Career pitched
  pressure-free in PRODUCT.md but coded/copy'd as a fail-state roguelite (`RunSetup.jsx:347-48`).
- **HIGH** — Demo payoff unreachable: tour ends at day 1, forced promotion at day 7, ~40-50
  unguided taps between (`DemoTour.jsx:12-34`, `store.jsx:570`). Fast-forward the tour to ~day 6
  or move the forced ceremony to day 2-3.
- **MEDIUM** — Shared booth device: `isBrandNewUser()` is localStorage-based, so visitor 2 inherits
  visitor 1's career; contests appear both as a top-level door and inside the Leagues landing;
  CharacterCreation is a 12-sub-tab cosmetic marathon still headed "QUICK LIFE"; nav labels
  ("CommodTimes", "Weekly", "Intel") are hard to predict; the 7-day onboarding arc keys off real
  calendar days, so a session-dense first play never advances it.
- **LOW** — BUY/SELL buttons ~38px tall (44px rule); "The terminal does not run for guests" tone;
  prefilled invite codes still require a manual "Look up".

**Strong:** day-0/1/2 plain-English coaching cards, tappable glossary, one-interruption-per-session
guard, correct mobile pane-switchers and BottomNav with safe-area insets.

**Quick wins:** stash `?join=` across auth · re-truth the auth-screen copy · rename "Online
competitive" → "Leagues".

---

## Priority-ranked action plan

**P0 — Trust (days; mostly constants, copy, and ~10-line wirings)**
1. Wire geopolitical `priceImpact` into STEP_MARKET. *(A2-C1)*
2. Vol-aware option premium. *(A2-C2)*
3. Kill the fake promotion meters; relabel objectives as practice goals. *(A1-C2)*
4. Front-load early promotions (tenure constants) so ceremony #1 lands in session one. *(A1)*
5. Scorecard "Certified/Authorised" → "Unofficial result" until server-signed. *(A3)*
6. Persist `?join=` through auth; re-truth AuthScreen copy; rename Leagues surface. *(A5)*
7. `'OIL'`→`'CRUDE'`; autopsy threshold off equity.

**P1 — Commercial integrity (the sponsorship gate; ~2-4 weeks)**
8. Server-authoritative results: signed trade log → server replay → computed rank; finalize RPC +
   claim tokens + verify URL. *(A3 minimum bar)*
9. League save revision/CAS + pagehide flush. *(A3-H1)*
10. Harden migration 004 before wiring the social UIs. *(A3-H2)*
11. Realtime: merge payloads instead of re-listing; slim the broadcast row; cap saved
    `history`/`prices`. Move off free tier; pin the auth redirect allowlist.

**P2 — Game depth (1-2 weeks, mostly engine constants)**
12. Route scheduled/shock/extreme events through seeded STEP_MARKET so Leagues/Competitions get
    the good market. *(A2-H2)*
13. Common market-factor shock (fixes WTI/Brent, spreads, the correlation matrix's honesty).
14. Maintenance-margin liquidation at EOD; enforce rank caps in the reducer; size off bookSize.
15. Seed the Career event rolls; demo tour fast-forward to the ceremony.

**P3 — Engineering foundation (continuous)**
16. Debounce persist; split context or add selectors; `manualChunks`.
17. The five tests above, then extract STEP_MARKET phases into pure engine functions.
18. Delete the ~34 dead reducer cases + dead fields; fix `careerPoints`; namespace
    `competition_meta`; wire `equityHistory` (the scorecard sparkline currently has no data
    source) or drop it from the scorecard contract.

---

## Closing verdict

Today this is a **5/10 product with 8/10 bones**. The elements that are hardest to build — a
learnable market with honest fundamentals, an atmospheric career sim with real teaching moments, a
disciplined engine layer, deterministic multiplayer scaffolding — already exist and are good. What
stands between COmodex and a genuinely respectable 7-8 is not a rewrite but a **truth pass**: make
every visible promise mechanically real, put a server behind every number money will touch, and
retune one progression curve. The P0 list is days of work and would be felt by every player in
their first hour.
