# COmodex — Master Analysis

*The single source of truth for the state of the game as of 2026-06-18.*
*Synthesized from 12 subsystem audits and 3 strategic critiques, written by the operator.*

---

## Executive Summary

COmodex today is a strikingly ambitious commodity-trading simulator built for the Exeter Commodity Trading Society. It has the typographic identity of a Bloomberg terminal crossed with a broadsheet newspaper, a four-mode product spec on paper, a Supabase backbone with row-level-security and atomic RPCs, a thirty-commodity market driven by a coherent twenty-variable web, and a content library north of twelve thousand engine lines and a hundred and twenty data entries. The aspiration is enormous, and several of the smaller pieces are genuinely excellent — the offline-progression beat in Tycoon, the CommodTimes newspaper voice, the brief→extractSignal pedagogical pipeline, the bankruptcy and retirement ceremonies.

Underneath the aspiration, the product has a structural credibility problem. The brochure promises four modes; the code ships three with the fourth absorbed into a sibling and unreachable from any menu. The Run Setup screen promises eleven roguelite modifiers and five archetype abilities; the trade reducer references none of them, so picking Iron Stomach does not in fact disable stop-losses. The career mode advertises an eight-rank ladder with promotion objectives written on every tooltip; the live system gates Trader rank behind a five-hundred-and-four-day cohort grind and silently ignores the stat thresholds it shows to the player. The Leagues mode is the social heart of the product and it violates two locked product decisions — there is no host-controlled "Start season" button, and the duration picker offers `1/3/7/14/30/90` days instead of the spec's `4/8/12-week / academic-year` cadence — which means the Exeter CTS league, the single use case the brochure pitches, literally cannot be run as designed. The single load-bearing artifact of the entire sponsorship pitch — a personalised, sponsor-signed scorecard a top finisher attaches to a job application — does not exist in any form.

The three strongest assets are concrete. First, the brand identity, when it lands — `AuthScreen`, `MainMenu`, `CareerHub`, the Tycoon AUM hero, the CommodTimes broadsheet voice — is genuinely distinctive and beats every competitor on luxury polish. Second, the simulation core — `prices.js`, `variables.js`, `commodities.js`, `prng.js` — is short, deterministic, and well-coupled. Third, the Supabase backbone is production-grade: RLS, SECURITY DEFINER RPCs, atomic creates, realtime publications. The skeleton is built.

The three most urgent problems are also concrete. First, the product oscillates between four explicit positions (FM, OSM, Investopedia, Wordle) without earning any of them, while ignoring the one wedge no comparator can copy: the Exeter CTS society identity. Second, the design system has forked into two parallel palettes that never quite agree, with `tokens.js` admitting it is scoped to a "Competitions refresh" and the older Career screens still on Tailwind utility salad and raw hex literals. Third, `BACKLOG.md` declares twenty-five of twenty-five Online features shipped while every audit independently found half of those features are localStorage-only and silently single-player; the most damaging document in the repo is the one that says nothing is left to build.

The single most leveraged thing to do next is the only one that touches all three problems at once: **declare a feature freeze, rewrite `BACKLOG.md` and `CLAUDE.md` against the brochure, and spend the four months to September fixing the lies rather than adding to them.** Every other recommendation in this document descends from that decision.

---

## How the Game Stands Today

**Career** is the deepest mode by component count — two hundred and twenty-five components and sixty-plus engine modules — and the most over-saturated by experience. The minute-to-minute loop is sound and the brief→signal pipeline in `engine/brief.js` is the strongest pedagogical artifact in the entire codebase. The progression spine in `engine/ranks.js` is clean. But the depth-to-surface ratio is upside-down: thirty-plus sub-routes hide behind a "Tools ▾" dropdown that scans poorly even with the Simple/Deep toggle as escape hatch, [DailyLoop.jsx](src/components/DailyLoop.jsx) renders fifty-plus conditional panels at peak density, the daily-mission retention loop is broken because missions don't auto-detect completion ([engine/missions.js:5-9](src/engine/missions.js#L5)), the roguelite layer ([data/runModifiers.js](src/data/runModifiers.js), [data/archetypes.js](src/data/archetypes.js)) declares hooks the engine never reads, and the cohort-based promotion gate ([engine/cohortPromotion.js:19-27](src/engine/cohortPromotion.js#L19)) silently overrules the stat-threshold gate the tooltips quote. After the day-ten unlock wave, Career goes nearly five hundred in-game days before a single new feature reveals itself.

**Tycoon** is the most over-built and under-cohered mode. The offline-progression UX in `catchUpOnLoad` → `ReturnScreen` ([engine/firmEngine.js:1031](src/engine/firmEngine.js#L1031)) is the strongest single piece of game design in the product — narrative-led, not just a `+£X while away` toast. The hero AUM counter with rate-driven pulse is the most cinematic surface anywhere. But hiring is pure-RNG candidate refresh with no negotiation, no scarcity, no rejection; capital allocation has exactly one optimization axis (specialization match); rivals are leaderboard furniture that never react to the player; the firm caps out hard at the Dubai unlock with no NG+ tier; and the sidebar mounts sixteen-plus read-only narrative panels (Boardroom, ScandalArc, SuccessionArc, WhistleblowerArc, M&A, Annual Report, ten more) that act as a codex tab rather than a control surface. Most damning, Tycoon shares zero state with Career — they are two parallel firm-founding systems with different focus taxonomies on different localStorage keys, connected only by a one-way read of `tycoonPoints` for a cosmetic trader tier. The brochure's four-mode framing implies these modes complement each other; the code says they are four isolated apps under one menu.

**Leagues** has been merged into `src/modes/online/OnlineCompetitiveMode.jsx` and the folder `src/modes/leagues/` that [CLAUDE.md](CLAUDE.md) describes does not exist — a stale-doc lie that every fresh agent inherits. The backend is genuinely production-grade ([supabase/migrations/001_online_leagues.sql](supabase/migrations/001_online_leagues.sql)): three tables, RLS, atomic create/join RPCs, realtime subscriptions, per-league career isolation via `league_members.state` jsonb. The mode boots and lobbies populate. But the mode silently violates two locked product decisions: there is no host-controlled "Start season" button (start_at is hardcoded to `now + 60s` at [leagueApi.js:200](src/modes/online/leagueApi.js#L200)) and the duration picker offers daily windows ([CreateLeague.jsx:36-43](src/modes/online/CreateLeague.jsx#L36)) instead of the spec's `4w/8w/12w/academic-year`. The Exeter CTS season as the brochure pitches it is unbuildable on the current code. Beyond that, six "shipped" Online features (chat, draft, mid-season trade, shared portfolio, Cup brackets, society scores) keep state in localStorage despite the v2 schema being live — two phones see two universes, which kills the multiplayer claim in the most-watched thirty seconds of the launch night demo.

**Competitions** does not exist as a top-level mode. The folder `src/modes/competitions/` exists and contains genuinely good content — nine hand-authored scenarios across seven formats, a polished `CompetitionDesk.jsx`, a fresh-$50k career factory, a deterministic seeded leaderboard, eight cross-contest badges — but [App.jsx:398-401](src/App.jsx#L398) documents that the `competitions` route was deleted, and the nine scenarios are orphaned from any UI path. [MainMenu.jsx:16](src/components/MainMenu.jsx#L16) still imports `loadLifetimeMeta` from the Competitions folder for the profile chip, so the metadata is read but the mode itself is unreachable. The brochure's promised fourth mode is structurally absent from the menu while its best content sits playable-in-isolation in the engine. `HistoricalScenarioScreen.jsx`, which could be the picker for those nine scenarios, currently `alert()`s "launching soon" on every Start.

---

## Subsystem Deep-Dives

### Architecture and Complexity

`src/state/store.jsx` is **four thousand four hundred and eighty lines** with one hundred ninety-four reducer case branches and seventy-three imports. This is the single biggest tax on every Career change and a guaranteed merge-conflict magnet ([store.jsx:1-23](src/state/store.jsx)). `src/components/DailyLoop.jsx` is two thousand five lines that imports over a hundred components and renders thirty-plus conditional panels in four tiers (CRITICAL, CONTEXTUAL, DISCOVERY, SENIOR+). `src/modes/tycoon/OfficeView.jsx` is fourteen hundred seventy-five lines. These are the three monster files; everything else is tractable.

The layering rule from [CLAUDE.md](CLAUDE.md) — `engine/` is pure logic with no React imports — is broken in exactly one place: [firmEngine.js:36](src/engine/firmEngine.js#L36) imports `YEAR_END_TIERS` from `../modes/tycoon/YearEndFirmLetter.jsx`. firmEngine also pulls four other helpers from `modes/tycoon/`, which means it is structurally a Tycoon engine living in the shared `engine/` folder by historical accident.

The `modes/online/` folder has ten cross-imports from `modes/competitions/` ([CreateLeague.jsx:16](src/modes/online/CreateLeague.jsx#L16), [LeagueGameView.jsx:19](src/modes/online/LeagueGameView.jsx#L19), and eight more). The docs present Leagues and Competitions as peer modes; the code treats Competitions as a primitive of Leagues. This implicit ordering will trap the next refactor.

`src/engine/leagues.js` is five hundred lines of dead code with zero importers — leftover from the pre-Supabase leagues v1. `src/engine/competitionSeed.js` is forty-six lines also unreferenced. `src/pages/` and `src/assets/` are empty committed directories. `src/components/` is a flat dump of two hundred twenty-two files. `src/components/shared/` exists but holds only three files; `BottomNav`, `TopBar`, `LoadingScreen`, `PWAUpdateBanner` all live flat. The shared/ convention is aspirational.

**What to do.** Decompose `store.jsx` along the natural seams already implicit in the imports (careerCohort, partnerArcs, firmTransfer, situationCards) into per-system reducers combined into one provider. This is mechanical, low-risk, and pays back on every Career change. Split `DailyLoop.jsx` into a thin composer plus the already-named sub-widgets it mounts (MorningRoutine, TransferOffers, TradingFloor, RivalWatch, DayOneCinematic). Sync `CLAUDE.md` with reality — rename `modes/online/` to `modes/leagues/` or update the doc. Fix the `firmEngine.js` layer violation by moving it into `modes/tycoon/`. Delete `engine/leagues.js`, `engine/competitionSeed.js`, `src/pages/`, `src/assets/`.

### State Management and Persistence

`StoreProvider` ([store.jsx:4424](src/state/store.jsx#L4424)) persists the entire state on every reducer dispatch — including `CLEAR_TRADE_FLASH`, `CLEAR_COHORT_CHATTER`, `CLEAR_GOSSIP`, mood updates — with no debounce, no throttle, no shallow-compare gate. Every action triggers `JSON.stringify` over a hundred-field blob that includes the growing price history of 365 days × 5 commodities and arrays (`closedTrades`, `journal`, `equityHistory`) that grow unbounded. This is the main performance hazard.

Save versioning is theatre. `CURRENT_SAVE_VERSION = 2` ([store.jsx:4059](src/state/store.jsx#L4059)) exists but `migrateCareer` never branches on `c.version`; it unconditionally default-stamps every known field and writes `c.version = 2` regardless of what was actually applied. The version field lies.

Trader-tier scoring is silently broken. `engine/traderTier.js:52` reads `commodex_career_slot_${i}` — a key nothing writes; the writer uses `commodex_save_${slot}` — so `careerPoints()` returns 0 always. Line 112 reads `commodex_competition_meta_v1` and expects `{wins, top10}` while the writer at `competitionMeta.js:5` uses key `competition_meta` (no prefix) and shape `{won, top10pct}`. Two bugs in one function; one of the cross-mode integration surfaces (Trader Tier badges) is permanently zero.

Save-key naming is chaotic: `commodex_save_`, `commodex_career_slot_`, `commodex_comp_save_`, `commodex_comp_meta_`, `competition_meta`, `commodex_leagues`, `commodex_league_career__` (double underscore, unused), `commodex_league_score_`, `commodex_league_legacy_v1`, `commodex_active_league_id`, `commodex_firm_v1`, `commodex_journal_entries`, `cmod_journal_entries` (different prefix in one file), `commodex_player_profile`. No registry. One hundred thirty-five raw `localStorage.getItem/setItem` calls across thirty-plus files.

The `LEAGUE_CAREER_PREFIX` and `leagueCareerKey()` infrastructure at [engine/leagues.js:14-25](src/engine/leagues.js#L14) is exported but has zero callers. Leagues actually persist through Supabase. The half-finished local fallback documents a transition that was never finished.

**What to do.** Centralize localStorage keys in a single registry module — would have caught every key/shape drift in code review. Debounce `persist()` to ~500ms with a gate that skips pure-UI actions. Implement a real version ladder for save migration. Fix the trader-tier key/shape mismatches. Bound the growth of `closedTrades`, `journal`, `equityHistory`. Stop auto-persisting league/competition careers to localStorage — gate it on a `state.persistMode` field set by the mode.

### Engine Layer

The engine layer is verifiably React-pure outside the firmEngine exception — `grep` confirms zero React imports across `src/engine/`. The core simulation (`prices.js`, `variables.js`, `commodities.js`, `prng.js`) is one hundred thirteen lines that drive a thirty-commodity, twenty-variable GBM-with-mean-reversion market with seeded determinism and pre-scripted history spikes. This is the strongest part of the engine layer.

But four legacy shock engines — `commodityArcs.js`, `economicSurprises.js`, `geopoliticalEvents.js`, `weatherEvents.js` — reference variable names (`equity_risk`, `demand_shock`, `supply_shock`) and commodity IDs (`OIL`, `SILVER`) that no longer exist in the current variable web or commodity list. They are at best dead, at worst silently no-oping in production. Two parallel event systems coexist: `events.js` is the modern variable-aware system; the four legacy files are the second system that never got fully migrated.

`expertTake.js` reads `state.marketVariables` — a key no other engine uses — with variable names (`opecCompliance`, `eiaInventoryChange`, `globalPMI`, `blackSeaDisruption`) that don't match the canonical schema. The whole ninety-nine-line file is stale or wired to a defunct variable shape.

`engine/unlocks.js` advertises a `skills` feature at trader rank but no `engine/skills.js` exists. Three independent mulberry32 PRNG reimplementations (`prng.js` canonical, `firmEngine.js:64` inline, Tycoon imports its own). `achievements.js` has duplicate IDs: `first_promotion` defined twice (lines 138 and 379), `survived_drawdown` and `survivor` cover the same logic at lines 113 and 298.

Leagues sprawl across eleven engine files (`leagues.js`, `leagueShocks.js`, `leagueDigest.js`, `leagueAwards.js`, `leagueBadges.js`, `leagueLegacy.js`, `leagueRivalries.js`, `leagueExtras.js`, `leagueCommentary.js`, `leagueThemes.js`, `powerRankings.js`) with nine separate localStorage key prefixes. Cohort sprawls across six (`cohort.js`, `careerCohort.js`, `cohortAlumni.js`, `cohortChatter.js`, `cohortDeep.js`, `cohortPromotion.js`) with two parallel cohort concepts (intern programme vs rank-peer).

**What to do.** Delete or migrate the four stale shock engines. Consolidate the league engines into `modes/leagues/` and introduce a single LeagueStore. Audit and delete `expertTake.js`. De-duplicate `achievements.js`. Move `firmEngine.js` into `modes/tycoon/`. Unify the cohort engines into one module with explicit names. Add `engine/skills.js` or delete the unlock.

### Player Progression and Pacing

This is the audit with the most damaging finding. Two competing promotion systems run in parallel: `ranks.js` defines stat thresholds and tenure windows (`{min: 3, max: 25}` for intern, `{min: 60}` for trader); `cohortPromotion.js` defines `minTenureDays` of `60/252/378/504/756/1008/1260` for the seven transitions plus top-N-of-cohort, consecutive-quarters, and a slot-roll probability. The cohort system is what the daily tick actually runs ([store.jsx:470-491](src/state/store.jsx#L470)).

**The Trader gate is five hundred and four in-game days minimum, plus top-2-of-6 cohort position for four consecutive quarters, plus a 1.5/yr slot opening at ~30% per quarterly check.** Expected time to Trader for a strong player: six hundred to nine hundred in-game days. For a struggling player it never happens. The `ranks.js` promotion objectives ("Return ≥30. Risk ≥65. Decision ≥62. Knowledge ≥180") are visible in tooltips and unenforced. Players will optimize stats and never promote because the cohort isn't watching their stats.

After the day-ten unlock wave (which surfaces `intel`, `focus`, `psychology`, `reports`), nothing new unlocks for ~500 days until Trader. The Trader payoff is the **smallest of any tier**: exactly one new feature (`skills`). Senior unlocks five features by comparison. The longest grind in the game leads to the smallest reward.

The Quick Climb achievement (`Reach Trader in <100 days`) is impossible under the 504-day cohort floor. Achievement IDs `first_promotion` and `partner`/`made_partner` are duplicated. `metaProgression.js` references rank tiers (`director`, `md`) that don't exist in `ranks.js`. Retirement legacy bonus is `+$500 per 10 legacy points` — invisible against a $50k stake. The Tycoon prestige loop is gated behind `daysPlayed >= 400` and `VP+` rank, which most players never reach.

**What to do.** Resolve the dual-promotion-system conflict — pick one. Either cut cohort `minTenureDays` by ~3x to surface relative rank as a real gate, or demote the cohort gate to a soft modifier on stats. Add a Trader-tier reward bundle worth the grind by moving `timeline`/`benchmark`/`career-card` down from Senior. Add a visible Path-to-next-rank UI showing cohort position, consecutive quarters, tenure, and slot status. Make Quick Climb reachable or rewrite it. De-duplicate achievement IDs. Strengthen the cross-run meta-progression payoff.

### Career Mode (Long-Form Solo)

The five-phase daily loop (weekly → brief → situation → event → trading → eod) is a real, legible structure — each phase has a job, the `PhaseInstructionBanner` ([DailyLoop.jsx:1354-1387](src/components/DailyLoop.jsx#L1354)) tells the player what to do, which is rare in sims this complex. The procedural brief generator in `engine/brief.js` is genuinely good design, and `extractSignal` is the single strongest pedagogical artifact in the codebase — it converts a procedural narrative brief into a scored directional call per commodity with transparent reasoning. `PsychologyPanel` computes seven real behavioural biases (loss aversion, revenge trading, anchoring) with evidence and antidote framing — Stardew-quality self-knowledge.

But the roguelite layer is a façade. [data/runModifiers.js:8-57](src/data/runModifiers.js#L8) defines `gameplayHook` strings (`no_stop_loss`, `half_book_size`, `double_volatility`, `compliance_zero_tolerance`) and grep across the entire repo finds **zero references** to these hooks outside this file. The modifiers only affect the end-of-run score multiplier. Picking "Iron Stomach" on the RunSetup screen does not disable stop-losses in the trading engine. Similarly, every archetype declares a `specialAbility` ([data/archetypes.js:23-25](src/data/archetypes.js#L23)) — Sixth Sense, Deep Dive, Inside Track, Cold Blooded — and grep confirms these names only appear in `archetypes.js` and `RunSetup.jsx`. No engine implementation exists.

Daily missions don't auto-detect completion ([engine/missions.js:5-9](src/engine/missions.js#L5) explicitly: "players mark them done themselves for now; auto-detect comes in a later pass"). This breaks the Wordle-style retention hook the system was built for. `HistoricalScenarioScreen.jsx:43-47` alert()s "Historical scenarios are launching soon."

Sub-route bloat is severe: ten Weekly* components solving overlapping problems; four competence dashboards (Skills, Mastery, Focus, Objectives) all asking "what should I be good at?" from different angles. The right sidebar in `DailyLoop` renders thirty-plus panels conditionally. EOD onSkip jumps forward three days at a time, which suggests even the designer doesn't trust each day to be load-bearing.

**What to do.** Wire two modifiers (Iron Stomach, Tight Book) and two archetype abilities (Sixth Sense, Deep Dive) as real engine effects. Cut sub-route count from thirty to ten — merge the five weekly surfaces, the four competence dashboards. Auto-detect daily mission completion (the reducer already sees every trade open/close — add a selector that runs on `STEP_MARKET` and `CLOSE_TRADE`). Build one compounding skill system the player actively invests in across the run — specialization tree, signature plays, or unlockable trade types. Inject one escalating threat that compounds with tenure (a rival catching up, a regime turning hostile by year 3). Promote `PsychologyPanel` and `extractSignal` to the daily loop — they are the genuine pedagogical wins and they're buried.

### Tycoon Mode (Idle Firm Simulation)

The strongest single piece of game design in the product is the offline-progression UX. `catchUpOnLoad` → `applyElapsed` ([firmEngine.js:1031-1037](src/engine/firmEngine.js#L1031)) not only ticks revenue and salary but rolls rival moves, may roll an incident, builds a three-line story (best desk / biggest drag / one street move), and surfaces it via `ReturnScreen` with prestige and net delta as a quiet footer. That's a real cut above AdVenture Capitalist's plain "+$X while away." Offline cap is honest at 8 hours with a `MIN_ELAPSED_FOR_RECAP_SEC` floor so trivial gaps don't trigger a story.

The live-play surface is alive without being noisy: AUM particles every 1.4s, glowing chart point, NetRateGauge, per-trader sparklines, CommodityTicker, EventLog rolling feed, day/night office sweep, session indicator dots. The hero AUM counter with rate-driven pulse is the most cinematic surface in the codebase. Founding and milestone cinematics (£1m/£10m/£100m/£1bn) are Game-Dev-Tycoon-quality framing.

But hiring is shallow: pure RNG candidates with no negotiation, no scarcity, no signing bonus, no rejection ([firmEngine.js:78-125](src/engine/firmEngine.js#L78)). Capital allocation has exactly one optimization axis (specialization match). The 'desk-management sim' framing is window dressing for an idle clicker.

The firm grows into a hard ceiling. Six office cities, twenty-seven max trader slots at full build-out. After £1bn / Dubai unlock, there is no further mechanical expansion — no new commodities, no new office types, no prestige reset / NG+, no asset class diversification. The end-game is staring at a +£10k/sec counter.

The narrative folder is a graveyard of half-built systems. Sixteen-plus narrative panels in the OfficeView sidebar (Boardroom, ScandalArc, SuccessionArc, WhistleblowerArc, M&A, AnnualReport, FirmOriginStory, FirmPressSection, CulturePanel, QuarterlyConference, RecruitPipeline, GlobalOffices, ten more) — most are read-only display, file sizes 3-9KB each, mounted in a static sidebar. They turn the sidebar into a museum rather than a control surface. Five `FIRM_STRATEGIES` exist but three are marked `depth: 'stub'`; the codebase admits its own placeholders. Rivals tick AUM at a fixed `growthPerSec` × random variance with no causal link to player actions — leaderboard furniture.

AUM accounting is broken: `hireTrader` deducts the hire fee from both `state.cash` and `state.aum` ([firmEngine.js:547-548](src/engine/firmEngine.js#L547)). AUM is mathematically a synonym for cash. The whole LP-mandate-vs-liquidity tension collapses to "big number plus little number." No leverage, no management fee, no carry, no high-water mark.

The hire roster `perSec` preview formula ([HireRoster.jsx:103](src/modes/tycoon/HireRoster.jsx#L103)) uses `skill^1.6 × 0.55` while the engine actually uses `skill^2.0 × 7.0`. A legend candidate shows ~£23/s in the card and earns ~£847/s once hired. A 30x preview error.

Tycoon and Career share zero state. Two separate firm-founding systems on two separate localStorage keys, with cross-mode integration limited to a single read-only `tycoonPoints` read for the cosmetic trader tier. Per the brochure framing — Career as long-form private mode, Tycoon as short-form private mode — having them share nothing is the single biggest missed pillar.

**What to do.** Bridge Career and Tycoon with a single shared firm object: Career promotion-to-Partner opens Tycoon pre-seeded with the player's character, equity, and strategy. Fix the AUM-vs-cash accounting — make AUM mean assets, cash mean liquid. Make the hire roster FM-lite: persistent talent pool with current employer, history, reservation wage, fit score per office; rivals occasionally poach yours. Add a portfolio/risk-budget layer with a per-desk VaR cap. Replace half-built sidebar panels with one cohesive Firm dashboard — keep four that drive real decisions (LP Letter, Boardroom-as-quarterly-report, M&A as actual rival acquisition, Recruit Pipeline as new scouting surface) and cut the rest. Build the next-stage expansion ceiling — NG+ at £5bn AUM unlocks IPO or fund-of-funds. Make rivals reactive — wire `rollRivalMove` outcomes into actual mechanical effects.

### Leagues Mode

The backend is the strength. Three Supabase tables ([supabase/migrations/001_online_leagues.sql:41-94](supabase/migrations/001_online_leagues.sql)) with foreign keys and indexes. RLS policies that are actually applied. SECURITY DEFINER atomic RPCs (`create_league_with_member`, `lookup_league_by_invite_code`, `join_league_by_invite_code`). Realtime subscriptions on `league_members`. Per-league career isolation via `league_members.state` jsonb. `LeagueAdapter` interface for backend swap. Three twists schema (chat, draft, mid-season trades, shared portfolios, Cup brackets, society scores) shipped as migrations 004. This is real production-ready multiplayer plumbing.

But three structural deviations from the locked OSM-style spec break the central use case. First, no host-controlled "Start season" / roster lock. `leagueApi.js:200` hardcodes `start_at = now + 60s`, and `join_league_by_invite_code` explicitly accepts late joiners (migration 001:329-330 comment: "Allow joining mid-league for v1"). PRODUCT.md locked decision #4 (roster locks at season start) is violated. Second, host cannot pick a start date — there is no scheduling field in `CreateLeague.jsx`. Third, season-length choices don't match: `CreateLeague.jsx:36-43` offers `1/3/7/14/30/90` days; PRODUCT.md:99-100 specifies `4/8/12-week / academic-year`. There is no academic-year (Sep→Mar) preset.

The Leaderboard initialCash bug at `LeagueLeaderboard.jsx:16` hardcodes `initial = 50000`. If a host sets starting cash to $10k or $1M (CreateLeague supports both), every P&L column is computed against the wrong baseline.

Six "shipped" Online features keep state in localStorage despite v2 schema being live: `LeagueChat`, `LeagueDraft`, `LeagueMidSeasonTrade`, `SharedPortfolioInvite`, `ExeterCupView`, `LeagueCaptainPick`. Migration 004's own footer flags this as a pending engineering pass. **`BACKLOG.md` claims twenty-five of twenty-five Online features are shipped while in reality six are silently single-player.** This is the single most damaging false claim in the repo.

The end-of-season detection runs per-client; there's no server-authoritative `finished` flag, and `final_rank` exists in the schema but nothing writes it. The "rolling new season with same roster" feature is unimplemented.

**What to do.** Add a host-controlled "Start season" button with scheduled `start_at` (default `now+24h`); flip leagues to `status='lobby'` by default; reject joins after `start_at` via a check in the RPC. Swap the duration picker to `4w/8w/12w/academic-year`. Fix the leaderboard initialCash bug. Swap the six localStorage-backed v2 features to the v2 tables. Server-side finalize: an Edge Function or Postgres trigger keyed on `end_at` that flips `finished=true` and writes `final_rank`. Add an admin RPC the CTS Committee can use to mark sponsored-contest winners and trigger payout flow.

### Competitions Mode

Competitions is the audit with the sharpest finding. The folder `src/modes/competitions/` exists and is not empty: `CompetitionDesk.jsx` (932 lines), `competitionMeta.js`, `competitionState.js`, nine scenario files. The mode's primitives are built and consumed by Leagues today — `LeagueGameView.jsx:19,428` imports `CompetitionDesk` and `buildCompetitionCareer`. The mode exists in code but not as a user-reachable surface. [App.jsx:398-401](src/App.jsx#L398) documents that the legacy `competitions` route was deleted. [MainMenu.jsx:16](src/components/MainMenu.jsx#L16) imports `loadLifetimeMeta` from `competitions/competitionMeta.js` — Competitions metadata is read by MainMenu but the mode itself is unreachable.

The nine hand-authored scenarios in `scenarios/index.js` are some of the best content in the product: standard, all-in, lms, time-travel, inverse-week, pairs-week, speedrun formats with seeded markets, focus commodities, fixed start dates, simulated entrant counts. Three time-travel scenarios (Lehman Week, Nickel Squeeze, Aramco Strike) already cross-import from `data/historicalScenarios.js`. They are orphaned from the runtime path — `SCENARIOS` is only re-exported for `scenarioById()` and `FORMAT_LABEL`; `LeagueGameView.jsx` only uses `FORMAT_LABEL`. The nine scenarios are NOT discoverable or playable.

The brochure pitches Competitions as a separate top-level mode with one-tap join for sponsored contests; the code merged it into Online; PRODUCT.md still describes it as separate. The three documents disagree.

`HistoricalScenarioScreen.jsx` is a partial primitive that could be the picker — it has card UI, difficulty badges, commodity tags, learning objectives, expandable "what happened?" outcome — but its Start button currently alert()s "Historical scenarios are launching soon."

**What to do.** Resolve PRODUCT.md vs the Online merger. Either re-split Competitions out as a fourth top-level door (with its own landing surface listing the 9 hand-authored scenarios plus sponsor cards), or update PRODUCT.md to ratify the three-door menu with Competitions as a tab inside Online. Then write the decision into CLAUDE.md so every future agent inherits the correct map. Repurpose `HistoricalScenarioScreen` as the picker for the existing scenarios. Wire a real one-tap join flow for sponsored cards — materialize a `leagues` row from the `sponsored_templates` row, auto-join with `buildCompetitionCareer()`, drop into `LeagueGameView`.

### UI/UX

The brand identity, when it lands, is genuinely strong: gold `#C8A84B` plus Playfair Display serif plus JetBrains Mono on deep navy. `AuthScreen.jsx` is the design system's reference implementation — tokenized colors, intentional type ramp (serif hero, mono uppercase labels, body, microcopy), generous whitespace, motion presets from `tokens.js`, error/success states tracked with the same vocabulary. Nothing else in the codebase is this disciplined. `MainMenu` has the strongest IA in the product: brand → identity chip → three doors → meta links → footer. `CareerHub`'s slot-card grid proves the design system can scale to a real game surface.

**Two design systems coexist and contradict.** `tailwind.config.js` defines `bg.primary = #0A0E1A`, `gold = #C8A84B`, `text.primary = #F7FAFC`. `src/styles/tokens.js` redefines essentially the same palette but adds `surface.raised`, `gold.warm`, `gold.edge`, `text.muted`, `text.faint`, `text.ghost`. Old code uses Tailwind utilities (`text-text-secondary`, `bg-bg-secondary`, `text-micro`); newer code uses inline `style={{ color: ink.faint }}`. Same hex shows up three ways. `tokens.js:3-5` admits explicitly that it's scoped to a "Competitions refresh" and "Other modes are untouched in this pass" — the brand is officially aspirational, not platform-wide.

Career mode loses the brand the moment you cross the threshold. `TopBar.jsx`, `StatsPage.jsx`, `Journal.jsx`, `MarketsPage.jsx`, `DailyLoop.jsx` all fall back to Tailwind utility salad with raw `#C8A84B`. No Playfair anywhere in `StatsPage`. The luxury fintech voice is gone; what's left is a Bloomberg terminal pastiche.

`StatsPage` has no visual hierarchy. Twenty-one-plus `card p-4` panels stacked in a 2-col grid (Role&Career, RivalWatch, Key Scores, Thesis Accuracy, Wellbeing, Personal Bests, ten more). Every panel has equal weight. The player can't tell what to look at first.

The "Tools ▾" dropdown ([TopBar.jsx:155-188](src/components/TopBar.jsx#L155)) is a failed nav pattern. Five group headers plus twenty-five entries crammed into a `min-w-[320px]` floating panel with group labels at `text-[10px] opacity 0.7`. No search, no recents, no usage-based promotion. The Simple/Deep toggle is a band-aid the team already shipped because someone noticed the problem.

Mobile responsiveness is uneven. `MarketsPage` hardcodes `lg:grid-cols-[280px_1fr_320px]` with a chip swarm of 14 buttons on phones. Touch targets are sub-44px in many places: TopBar tabs at `text-data` (12px) and ~28px tall, the Journal delete-× at `text-[10px]` with `opacity-0 group-hover:opacity-100` (unreachable on touch).

No `prefers-reduced-motion` guards visible — OfficeView runs infinite `comodex-hum-pulse` heartbeat animations on the AUM counter, cap-table glow, session-pulse dot, plus floating cash particles every 1.4s. None of this is gated. Contrast: `ink.ghost = #5A6878` on `surface.deep = #0A0E1A` is ~3.3:1 — fails WCAG AA for body text.

Tycoon `OfficeView` uses a different visual rhythm from every other mode — narrower `max-w-2xl`, floating sidebar overlapping the main column on medium screens, inline raw-hex colors not present in either design system. Effectively a third design system on top of the existing two. Emoji in headers (`📜 LPs`, `🗺 Network`, `🏆 Leaderboard`) — Career was de-emojified in commit `4dc72dc`; Tycoon hasn't been swept yet.

**What to do.** Collapse the two design systems into one canonical source — pick `styles/tokens.js`, generate the Tailwind config from it. Reduce `StatsPage` to a tier'd dashboard with a clear hero. Replace the Tools dropdown with a Cmd+K command palette plus favorites/recents. Sweep Career (~30 components) onto `tokens.js` styling — use AuthScreen and MainMenu as visual references. Add a `prefers-reduced-motion` global guard. Establish 44px minimum touch targets. Make MarketsPage mobile-aware with a tab/segment switcher. Sweep Tycoon for emoji and reconcile inline hexes. Define a `<PageHeader>` component and use it on every game surface.

### Brand Identity and Narrative Voice

`CommodTimes` is the strongest voice in the codebase. Headlines like "Riyadh signals patience on cuts as compliance softens" ([engine/commodTimes.js:340](src/engine/commodTimes.js#L340)) and quotes like "You cannot hedge Hormuz risk cheaply. That is the point." are pitch-perfect FT/Bloomberg pastiche — clipped, no em-dash drama, teaching commodity vocab in passing. Bylined desks ("J. Harrow Markets Editor", "R. Ortega Shipping Correspondent") give the newspaper masthead-as-worldbuilding credibility for zero gameplay cost. `deskBanter` has genuine restraint: "Rachel checked your P&L and said nothing. That's usually a compliment." — best line in the codebase.

`AuthScreen` nails the brand wordmark. The footer line "The terminal does not run for guests." is unusually confident copy.

But voice register is split. `Journal.jsx` is corporate-LMS ("Traders with documented reasoning improve faster — it creates accountability"). `DailyLoop` intros are SaaS onboarding ("This is where your edge is built"). `PromotionCeremony` MD quote is TED-talk ("You've learned to read the market. Now learn to read the room"). Pick one.

Characters are scaffolding, not characters. Richard Hartwell has a CV (28 years, JPM, Vitol, Trafigura — `MDWeeklyConversation.jsx:162-170`) but his lines are tone-bucket templated. Marcus Webb's banter is mad-libbed: "I'm up £${gapAbs} on you this week." There is no recurring arc, no relationship change over time. The MD is a stat, not a character.

The biggest miss: **"The Exeter Commodity Trading Society" appears nowhere in audited UI copy** — not in AuthScreen, not in MainMenu, not in the brief. The product reads as a generic neutral US/UK trading sim. The one defensible competitive wedge — institutional society identity — is invisible.

AI-template tells in the auto-narrative. "Day 17. Opened 2 positions. Closed 1 trade (1 profitable). 1 market event on the desk." — a CSV in prose drag. The retirement letter is generic and template-baked, never naming a specific trade, city decision, or rival despite that data being in state. The highest-stakes narrative moment, the lowest specificity.

**What to do.** Pick one register — dry broadsheet + trading-floor laconic. Treat `CommodTimes` and `deskBanter` as the canonical voice bible and rewrite Journal auto-narrative, DailyLoop phase intros, PromotionCeremony MD quotes, and the retirement letter to match. Finish the token migration so the brand actually ships everywhere. Make Hartwell, Webb, and the MD actual characters with persistent state. Rewrite the retirement letter to cite the player's actual career — `state.personalBests.biggestWin`, the city posting arc, the worst drawdown. Surface the Exeter CTS identity: "Exeter CTS · Commodity Trading Terminal" in AuthScreen and MainMenu. Drop or rewrite the auto daily narrative.

### Content and Data Inventory

Strengths: 30 commodities, 24 firms across 10 cities, 138 situationCards, 104 careerEvents, 80 city ambient lines, 49 news event templates, 79 real-firm offices, 50 named characters, 67 lifestyle assets. The library is sprawling.

Weaknesses: only 3 rivals (Rachel/Takeshi/Priya) for a multi-decade career. Only 9 hardcoded intern names for the cohort, never randomised. Only 9 historical scenarios in a sim ostensibly built around trading history. Only 13 MD conversation templates for 24 firms × 8 ranks. Only 3 multi-chapter NPC story arcs for 50 named characters. CommodTimes has 20 headline families × 3 variants = 60 article variants — each headline gets seen ~15x across a multi-year career.

The five newer cities (Chicago, NY, Shanghai, São Paulo, Lagos) have **no city arc, no historical scenario, no offices entry, no situation-card bucket** — a player who relocates feels the world thin out instantly.

**What to do.** Expand rival roster from 3 to 12-15 named traders. Build out the 5 newer cities to content parity with the original 5. Double MD conversation library and key by culture token. Triple historical scenarios to ~25, with scenarios specific to non-energy commodities. Expand CommodTimes headline families from 20 to 40-50. Generate the cohort from name+style pools instead of hardcoded list.

### Auth, Backend, Multiplayer

Auth context covers magic-link + password + sign-up + sign-out. Schema design is thoughtful: RLS enabled on every table, atomic create-league + join RPCs, SECURITY DEFINER lookup, realtime publication. Anon key only is exposed client-side.

But player identity is not Supabase-backed: `playerProfile.js` stores name/avatar/attributes only in localStorage. Two devices = two identities for the same user. `display_name` in `league_members` is a snapshot at join time, not derived from a profile row.

No password reset / forgot-password flow. `resetPasswordForEmail` is never called. Users locked out of password accounts have no recovery path. Magic-link `emailRedirectTo` uses `window.location.origin` — works for localhost, may misbehave on production deep links. No `/auth/callback` route.

Six Online features keep state in localStorage despite v2 schema being live (chat, draft, mid-season trade, shared portfolio, Cup brackets, society scores). Sponsor scorecards / prize payouts have no backend hooks — `sponsored_templates` is a static catalog with no `final_rankings`, `payouts`, or `prize_claims` table. Competitions mode is 100% local.

`saveMyLeagueState` writes the full engine state as a jsonb blob with no size guard — a long-running league with a verbose journal could push past 1MB.

No server-side equity verification: client computes equity and writes it directly to `league_members.equity`. A motivated player can edit the jsonb and set their own equity (RLS checks `user_id = auth.uid()`, not value plausibility).

No email/notification scaffolding. No analytics beyond a localStorage `analytics.js`. No CI check that migrations are applied.

**What to do.** Create a Supabase `profiles` table keyed on `auth.users.id` and mirror playerProfile to it. Swap the six localStorage-backed Online features to v2 tables. Build a password-reset flow and a dedicated `/auth/callback` route. Stand up a notifications backbone (table + Edge Function dispatcher + in-app inbox). Design a `final_rankings` + `prize_claims` + `sponsor_payouts` schema before launch. Lock the Competitions schema (`competitions`, `competition_entries`) before adding more local logic. Add a size guard on `league_members.state` writes. Either add server-authoritative pricing for anti-cheat, or accept the "friendly league" framing deliberately.

---

## Strategic Lenses

### Launch Readiness for September 2026

COmodex does not have a feature problem for September — it has a credibility problem. `BACKLOG.md` says 87 of 89 bible features are shipped, but the audits collectively prove the opposite of "shippable": Career's roguelite knobs are non-functional flavour text, Leagues silently violates two locked product decisions, six "shipped" Online sub-features are localStorage-only, Competitions doesn't exist as a top-level door, trader-tier scoring reads the wrong key, AUM is mathematically cash, there is no password reset, no production domain, no Supabase prod tier decision, no Terms of Service, no profiles table.

The freshers' booth demo is 90 seconds. Launch night is one evening. The speaker series wants a sponsor logo on a screen. Sponsor outreach needs one credible artifact a winning student can attach to a job application. None of those moments require Trader rank, the M&A panel, or 30 commodities. They require five things:

1. One polished 5-minute on-rails Career demo that doesn't break.
2. One working Leagues season the CTS committee can actually run September-March with a host-defined start.
3. One Featured Competitions tab with the 9 already-built scenarios reachable in one tap.
4. A sponsor scorecard PDF that doesn't currently exist.
5. Boring launch infrastructure that turns "a Vite app on Vercel" into a platform members trust with £20.

The four months until September are not for finishing the backlog. They are for ruthlessly cutting scope, fixing the lies, and standing up the boring infrastructure no one has touched. Anything that doesn't directly serve the booth, the launch night, the first speaker series, or a sponsor call gets deferred.

### Competitive Positioning

COmodex is positioned as "OSM for commodity trading + Football Manager depth + Investopedia learning + Robinhood UX" — but it has not earned any of those comparisons, and the one position it could plausibly own — *the* product for university trading societies, with academic-year cadence and sponsor-signed scorecards — is invisible inside the app.

Against OSM: Leagues lacks host-controlled "Start season" and academic-year cadence — auto-starts 60s after creation, accepts late joiners, lists daily windows. The OSM ritual is the lobby → roster lock → kickoff arc; that arc does not exist in code.

Against Football Manager: Career *looks* like FM but the depth is theatre. Eleven run modifiers and five archetype abilities are unwired. FM gets infinite mileage from player-staff dynamics; Tycoon's 24 named traders have zero relationships.

Against Investopedia/Wall Street Survivor: `extractSignal` is genuinely the best pedagogical artifact in the category — but it's buried under 30 sub-routes and the historical-scenarios screen alerts "launching soon."

Against Wordle: the daily-mission retention loop is broken at the foundation; missions don't auto-detect completion.

Against Stardew/Slay the Spire: the roguelite layer is cosmetic. Modifiers only affect end-of-run score multipliers, not gameplay.

The product is a generic commodity sim wearing five comparator costumes simultaneously, none of them fitted. The defensible wedge — the Exeter CTS society identity — is the one position that appears nowhere in the auth screen, main menu, or league copy.

### Brochure-vs-Reality Gap

The brochure promises four shippable modes, the Exeter Cup, and sponsor drops. The product ships exactly one mode at brochure quality (Tycoon's offline-catchup ambient loop) and everything else is a Potemkin village. Career has 30+ routes and looks like Football Manager but the roguelite layer is non-wired. Leagues was secretly merged into "Online Competitive Mode" with no host-controlled Start season — violating two locked product decisions. Competitions does not exist as a top-level mode. The sponsor scorecard — the single load-bearing artifact of the sponsorship pitch — has zero implementation.

`BACKLOG.md` is the single most damaging document in the repo: it declares 25/25 Online features shipped and sets a false ceiling on engineering ambition. Until the operator-facing scorecard agrees with what the player actually sees, every future agent works on bible features while the brochure rots.

For a sponsor demo, the damage point is one click: "can I see a Competition with my brand on it and a scorecard for the winner?" There is no top-level Competitions mode, there is no one-tap join, and there is no scorecard. The sponsorship pitch dies in five seconds.

For a prospective member, the damage point is the Career "Tools" dropdown showing 25 items in 10px text and a 504-day grind to Trader with no path-to-promotion visibility — that converts to "this is unfinished" within five minutes.

---

## Prioritized Roadmap

A consolidated ordered list. The work that earns September. The work that defers.

### This week — decisions and the most painful five-line fixes

1. **Declare a feature freeze.** No new bible features, no new modes, no new arcs between now and September. Only launch-readiness work lands on main.
2. **Rewrite `BACKLOG.md` and `CLAUDE.md` against brochure reality.** Replace the bible scorecards with a "Brochure Promises vs Shipped" table. Mark Career as "shipped surface, roguelite non-wired", Leagues as "shipped without roster lock", Competitions as "absent from menu", Sponsor Scorecard as "not built". Update CLAUDE.md to say `modes/leagues/` is `modes/online/`, fix the stale folder claim.
3. **Resolve the four-modes vs three-doors product/code contradiction.** Either re-split Competitions as a 4th top-level door, or update PRODUCT.md and the brochure to a three-mode model. Pick. Write the decision into PRODUCT.md and announce it in CLAUDE.md.
4. **Fix the Leagues OSM violations.** Add a host-controlled "Start season" button + scheduled `start_at` (default `now+24h`). Reject post-start joins in the RPC via a `now() <= start_at` guard. Swap the duration picker to `4w/8w/12w/academic-year` presets. Fix the leaderboard `initialCash` hardcoded `50000` bug. Without these, the Exeter CTS season cannot run.
5. **Standup launch infrastructure.** Buy `comodex.uk` or `.org`. Deploy to Vercel/Netlify with the production domain. Move Supabase to the paid tier with daily backups. Write Terms of Service + Privacy Policy. Create the `profiles` table tied to `auth.users.id`. Implement password reset and a real `/auth/callback`. Add "Forgot password" to AuthScreen.

### This month — fix the lies, ship the demo path, stand up the artifact

6. **Build the sponsor scorecard artifact end-to-end.** A top-3 finisher in a sponsored Competition gets a downloadable PDF (or shareable URL) with P&L curve, biggest trade, sponsor logo, and a sponsor signature line. This is the single most leveraged missing piece for sponsorship demos.
7. **Reachability sweep — delete every dead-end button.** `HistoricalScenarioScreen`'s `alert('launching soon')`. The 7 unwired RUN_MODIFIERS (delete the ones we don't wire). The 5 unwired archetype `specialAbility` cards. The 12+ read-only Tycoon sidebar panels. A demo that surfaces a "launching soon" alert is worse than not having the feature.
8. **Build the 5-minute on-rails Career demo.** Day 1 cinematic → first trade walkthrough → one situation card → one promotion at day 7. Either rebalance cohort to allow a demo-speed first promotion, or branch a demo-only stat-based mode. Without a promotion in the 5-minute demo, the visitor sees a stat bar tick up and thinks "idle game."
9. **Re-expose the 9 hand-authored Competition scenarios as a Featured tab.** Wire `buildCompetitionCareer` + `LeagueGameView` to one-tap join from a sponsored card. Repurpose `HistoricalScenarioScreen` as the picker. This is the highest-quality content the product has and it's currently unreachable.
10. **Wire the v2 Online tables to Supabase.** Chat, draft, mid-season trade, shared portfolio, Cup brackets, society scores. If two members on two phones can't see the same chat during the launch night demo, the multiplayer credibility is gone. Schema is live; it's plumbing.
11. **Wire 2 modifiers + 2 archetype abilities + auto-detect missions.** Iron Stomach genuinely disables stop-losses. Tight Book × 0.5 book size. Sixth Sense once-per-run peek. Deep Dive halves research cost. Add a mission-evaluator selector that runs on `STEP_MARKET` and `CLOSE_TRADE`. Four micro-fixes that take a builder a week each and individually convert UI claims into simulation claims.
12. **Sweep Career mode onto `tokens.js` styling.** TopBar, DailyLoop, MarketsPage, StatsPage, Journal, PromotionCeremony, RetirementScreen. Use AuthScreen + MainMenu as references. Add `prefers-reduced-motion` global guard. Audit touch targets to 44px minimum. Continue the in-flight de-emoji work into Tycoon.
13. **Cut Career sub-routes from ~30 to ~10.** Merge the 10 weekly* surfaces into one Weekly tab. Merge Skills/Mastery/Focus/Objectives into one Competence tab. Delete HistoricalScenarioScreen-as-stub. Default new player into Simple nav; Deep is opt-in.

### This quarter — operational backbone and structural fixes

14. **Add a Trader-tier reward bundle worth the grind.** Move `timeline`/`benchmark`/`career-card` down from Senior to Trader. Add a visible "Path to next rank" UI showing cohort position, consecutive quarters, tenure, slot status.
15. **Resolve the dual-promotion-system conflict.** Cut cohort `minTenureDays` by ~3x for first-time players, OR demote the cohort gate to a soft modifier on stats. Either way, stop the tooltips lying.
16. **Set up the operational backbone.** Resend or Postmark for transactional email. PostHog for analytics. Uptime monitoring on the production domain. A status page. An admin dashboard the CTS committee can use to run Featured Competitions without SQL.
17. **Centralize localStorage keys** in a single registry module. Debounce `persist()` to ~500ms. Fix the trader-tier key/shape mismatches. Bound the growth of `closedTrades`, `journal`, `equityHistory`. Stop auto-persisting league/competition careers to localStorage.
18. **Delete dead engine code.** `engine/leagues.js`, `engine/competitionSeed.js`, `engine/expertTake.js` (or rewrite against the canonical variable schema). De-duplicate `achievements.js` IDs. Audit and either fix or delete the four stale shock engines.

### Later — defer until after September

19. **Bridge Career and Tycoon with a single shared firm object.** Career's Partner-rank firmFounding writes the founder/strategy/seed LPs into the Tycoon save. Largest latent product win in the codebase. Defer to October-December.
20. **Decompose `store.jsx`** into per-system reducers.
21. **Fix the AUM-vs-cash accounting** in Tycoon. Add 2/20 fee structure, high-water mark, liquidity gates.
22. **Expand the rival roster from 3 to 12-15.** Build out the 5 newer cities to content parity. Triple historical scenarios. Expand CommodTimes headline families.
23. **Make Hartwell, Webb, the MD actual characters** with persistent state — track relationship arcs that change vocabulary, not just border colour.
24. **Push notifications, App Store wrap, server-authoritative pricing/anti-cheat.**

---

## Risks and Open Questions

**The biggest risk** is that the team reads BACKLOG.md, believes 87/89 features are shipped, and ships incremental polish for four months while the brochure structural gaps rot. Mitigation: rewrite BACKLOG.md against brochure reality as item #2 above, this week.

**The second-biggest risk** is that the four-modes-vs-three-doors contradiction never gets resolved and every contributor draws from a different map. Mitigation: item #3 above, this week. Thirty-minute decision.

**The third risk** is that the Exeter CTS committee tries to run the September academic-year league on the current code and discovers two weeks in that there is no host-controlled "Start season" and the duration picker doesn't even offer the right preset. Mitigation: item #4 above, this week.

**The fourth risk** is technical debt compounding faster than feature work pays back. `store.jsx` at 4,480 lines and 194 reducer cases is already past the point where a single human can hold it in their head; every new Career feature touches it. Mitigation: item #20, deferred until after September but flagged loudly in the backlog.

**Open product questions still unresolved:**

- Does the Exeter CTS league auto-enroll all `@exeter.ac.uk` emails, or does every member need an invite link? (PRODUCT.md open question.)
- What's the league max-size? Hard cap, soft warning, or unlimited? (PRODUCT.md open question; UI offers no field; DB has no cap column.)
- Sponsored contests on the leagues table or a parallel `competitions` table? (Audit recommendation: lock before more code lands.)
- Is the Career→Tycoon bridge worth doing as one product, or do they stay siblings? (Audit recommendation: bridge, but the call is yours.)
- For Featured Competitions: does a player enter with their league portfolio (snapshot) or with a fresh $50k sandbox? (PRODUCT.md locked: fresh sandbox. Confirm.)
- Tycoon multiplayer ever? (PRODUCT.md says no. Confirm.)
- Inter-society Cup mode — Competition variant or new mode? (PRODUCT.md says likely Competition variant. Confirm before building.)

**Open technical questions:**

- Are the four stale shock engines (`commodityArcs`, `economicSurprises`, `geopoliticalEvents`, `weatherEvents`) actually dead, or do they fire through a path the audit missed? Confirm by grep and either delete or fix.
- Does `state.foundedFirm` (Career) get migrated when Career→Tycoon bridge lands? Schema-drift risk.
- For the v2 Online tables — what's the migration path when `league_members.state` jsonb shape changes? Currently no Postgres-side migration exists.

---

## Closing

COmodex has more product than it has shipped. The ambition on paper — four modes, OSM-style social seasons, sponsor-backed contests, a luxury fintech identity, a real simulation engine, a multiplayer backbone with row-level security — is genuinely impressive for a single-developer society product. The auth screen, the main menu, the Tycoon AUM hero, the CommodTimes newspaper, the brief→extractSignal pipeline, the offline-progression ReturnScreen, and the bankruptcy/retirement ceremonies are individual pieces of design at a higher level than most commercial competitors. The skeleton is solid and the highlights are real.

The gap that closes everything is brutally specific: the brochure makes promises the code does not yet keep, and the operator-facing documents still claim the promises are kept. The product looks complete from BACKLOG.md and the file count, but is structurally incomplete from any player's first ten minutes. The September launch will fail not because the team can't ship features — clearly it can — but because the four months are being spent on a backlog that thinks the work is done.

The single thing that closes the gap fastest is also the cheapest: stop adding to the surface, rewrite the operator-facing scorecard against the brochure, fix the lies the player actually sees, ship the one missing artifact (the sponsor scorecard PDF), and finish the boring infrastructure that turns a Vite app into a platform members will trust with £20. Do that and September is a calm launch of a smaller, more honest product. Don't do it and September is the first sponsor demo discovering that the Competitions mode has no menu entry and the prize scorecard is a JPEG of a Word document.

The Exeter CTS audience does not need depth-of-FM or retention-of-Wordle. They need a platform that knows it's their society's product, runs an academic-year league with a real Start Season moment, surfaces nine themed weekly contests one tap away, and hands the winner a PDF with their name on it that they're not embarrassed to put on LinkedIn. Everything in this document, when prioritized correctly, is in service of those four sentences.

The product is a single hard decision away from being credible. The skeleton is there. The work is to fit the skin to the bones.

---

*Document length: ~7,500 words. Generated 2026-06-18 from the recovered 12-audit + 3-strategic-critique digest at `docs/design/_audit_digest.md`. When product reality changes, update PRODUCT.md and BACKLOG.md first; this analysis is a snapshot.*
