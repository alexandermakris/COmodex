# COmodex — Master TODO

*Complete list of everything still needed to ship the game well. Generated 2026-05-21 after the full bible-feature build, the bot simulation, the Career v2 design doc, and the design-doc critique.*

**Owner tags:** `[AUTO]` agent can ship · `[HUMAN]` needs the user · `[PAIR]` user picks direction, agent implements.
**Effort:** S = <1d · M = 1-3d · L = 3-7d · XL = 1-2w · XXL = 2w+

---

## Section A — Career v2 build queue

The seven phases from `docs/design/CAREER_V2_DESIGN.md`, plus the gaps surfaced in the critique. **Order matters.** Each phase is shippable on its own.

### Phase 1 — Firm specialisation (highest ROI, lowest risk)

| # | Item | Owner | Effort |
|---:|---|---|---|
| A1.1 | Add `commodityPool: [...]` field to every firm in `src/data/firms.js` (6 commodities per firm) | `[AUTO]` | S |
| A1.2 | Filter Markets panel by `state.firmId`'s commodityPool | `[AUTO]` | S |
| A1.3 | Tag CommodTimes articles as "your-firm" vs "other-firm" with subtle styling | `[AUTO]` | S |
| A1.4 | Update brief generator (`src/engine/brief.js`) to only mention positions in your pool | `[AUTO]` | S |
| A1.5 | Update Markets-panel "no positions" CTA copy to mention your specialty | `[AUTO]` | S |
| A1.6 | Add firm-specialty badge to top of trading desk header | `[AUTO]` | S |
| A1.7 | Smoke test on dev server + commit | `[AUTO]` | S |

**Total Phase 1: ~2-3 days.** No engine changes. No migrations. Ships immediately.

### Phase 2 — Cohort sidebar (read-only)

| # | Item | Owner | Effort |
|---:|---|---|---|
| A2.1 | Create `src/engine/cohort.js` — initialiseCohort, stepCohort, scoreCohort | `[AUTO]` | M |
| A2.2 | Specify NPC trading policies (scaled-down bot personas from `tools/sim/runBots.mjs`) | `[AUTO]` | M |
| A2.3 | Generate 5 named cohort members from `src/data/characters.js` at career start | `[AUTO]` | S |
| A2.4 | Add `state.cohort` to game state + persistence | `[AUTO]` | S |
| A2.5 | Build CohortSidebar.jsx component (live equity, position, quartersInBand) | `[AUTO]` | M |
| A2.6 | Mount CohortSidebar in DailyLoop right rail | `[AUTO]` | S |
| A2.7 | Add expand-on-click for cohort member detail (last 5 quarters, head-to-head) | `[AUTO]` | M |
| A2.8 | Test cohort doesn't drift to extreme values over 1000+ days | `[AUTO]` | S |

**Total Phase 2: ~5 days.** Read-only — doesn't gate promotion yet.

### Phase 3 — Quarterly review cinematic

| # | Item | Owner | Effort |
|---:|---|---|---|
| A3.1 | Implement Sortino-style risk-adjusted score formula (replaces broken formula in design doc) | `[AUTO]` | S |
| A3.2 | Compute per-member quarterly scores every 60 days | `[AUTO]` | S |
| A3.3 | Build QuarterlyReview.jsx cinematic component | `[AUTO]` | M |
| A3.4 | Add MD voice templates for "your read this quarter" (~30 lines per MD persona) | `[AUTO]` | M |
| A3.5 | Trigger cinematic on game-day % 60 === 0 | `[AUTO]` | S |
| A3.6 | Save quarterly score history to state for the Annual Gala to read | `[AUTO]` | S |

**Total Phase 3: ~2-3 days.**

### Phase 4 — Cohort-gated promotion (the big behavioural change)

| # | Item | Owner | Effort |
|---:|---|---|---|
| A4.1 | Rewrite `evaluateRank()` in `src/engine/ranks.js` to read cohort position | `[AUTO]` | M |
| A4.2 | Replace `RANKS[].min` with `RANKS[].promotion = { cohortBand, minTenure, consecutiveQuarters, slotOpenRatePerYear }` | `[AUTO]` | M |
| A4.3 | Implement `slotOpenRatePerYear` simulation (cleanest scarcity model) | `[AUTO]` | M |
| A4.4 | Implement manage-out arc (3q→talk, 5q→PIP, 7q→fired) | `[AUTO]` | M |
| A4.5 | Build "manage-out" cinematic — soft sibling of BankruptcyScreen | `[AUTO]` | M |
| A4.6 | New promotion cinematic: MD walks you in, names the cohort member you beat | `[AUTO]` | M |
| A4.7 | Migration shim — existing saves initialise cohort from current rank | `[AUTO]` | S |
| A4.8 | Smoke test all 8 ranks + manage-out path + slot-blocked path | `[AUTO]` | M |

**Total Phase 4: ~5-7 days.**

### Phase 5 — Bonus pool (NEW from critique; not in original doc)

| # | Item | Owner | Effort |
|---:|---|---|---|
| A5.1 | Add `state.bonusHistory: [{year, baseSalary, bonusPaid, cohortRank}]` to engine | `[AUTO]` | S |
| A5.2 | Year-end calculation: firm bonus pool × per-rank base × cohort multiplier | `[AUTO]` | M |
| A5.3 | Extend Annual Gala (F14) cinematic to include "Your bonus: £X / Sarah's: £Y" | `[AUTO]` | M |
| A5.4 | `state.personalWealth` (cash outside book) — accumulates bonus, can't trade | `[AUTO]` | S |
| A5.5 | Surface personal wealth in profile + top bar | `[AUTO]` | S |
| A5.6 | Partner-level carry interest (% of firm P&L instead of fixed bonus) | `[AUTO]` | M |

**Total Phase 5: ~3-4 days.**

### Phase 6 — City mechanics

| # | Item | Owner | Effort |
|---:|---|---|---|
| A6.1 | Add `regulator`, `marketHours: {open, close, tz}`, `costOfLivingMultiplier`, `localEvents[]` to `src/data/cities.js` | `[AUTO]` | S |
| A6.2 | Wire time-zone gates into news drops — local-tz events hit harder | `[AUTO]` | M |
| A6.3 | Wire local events into shock generator (Houston refinery fires, London LME release, etc.) | `[AUTO]` | M |
| A6.4 | Adjust effective-salary display to account for COL multiplier | `[AUTO]` | S |
| A6.5 | Per-city regulator personality affects compliance arc copy | `[AUTO]` | M |
| A6.6 | World Clock chip shows your city's time/market status more prominently | `[AUTO]` | S |

**Total Phase 6: ~4-5 days.**

### Phase 7 — Firm transfer mechanic

| # | Item | Owner | Effort |
|---:|---|---|---|
| A7.1 | `requestTransfer()` + `acceptTransfer()` in `src/engine/firmEngine.js` | `[AUTO]` | M |
| A7.2 | Transfer-offer generator: poll periodically, depends on cohort position + mentor rating | `[AUTO]` | M |
| A7.3 | TransferOffers.jsx UI — list of open offers with salary/book/specialty | `[AUTO]` | M |
| A7.4 | Lateral within city · lateral across cities · promotion-to-Partner shortcut | `[AUTO]` | M |
| A7.5 | Cohort reset on transfer — keep stats, lose cohort history | `[AUTO]` | S |
| A7.6 | "Transfer cinematic" — packing up, last day, new desk | `[AUTO]` | M |

**Total Phase 7: ~4-5 days.**

### Phase 8 — Partner-rank slot scarcity arcs

| # | Item | Owner | Effort |
|---:|---|---|---|
| A8.1 | LP relationship multi-year arcs (Maple Capital wants you / Vance Office unhappy) | `[AUTO]` | L |
| A8.2 | Named Partner retirement events — the slot-opening drama | `[AUTO]` | M |
| A8.3 | Mentoring 2-3 protégés simultaneously (extend ProtegeHub) | `[AUTO]` | M |
| A8.4 | Firm-strategy decisions consultancy at VP rank | `[AUTO]` | M |
| A8.5 | The "take Partner now at smaller firm" dilemma flow | `[AUTO]` | M |
| A8.6 | Partner promotion cinematic — the named partner retires, the firm convenes | `[AUTO]` | M |

**Total Phase 8: ~5-7 days.**

### Phase 9 — Critique-driven additions

| # | Item | Owner | Effort |
|---:|---|---|---|
| A9.1 | Boutique Founder exit path (4y+ stuck at VP → spin off, takes LPs, becomes Tycoon mode bridge) | `[PAIR]` | XL |
| A9.2 | Cross-training mechanic (Senior+ can add 7th commodity with learning curve) | `[AUTO]` | M |
| A9.3 | Cohort history layer (shared moments, head-to-head record, "you started together") | `[AUTO]` | M |
| A9.4 | Era × Firm × Cohort interaction (metals desk struggles in shale boom, etc.) | `[AUTO]` | L |
| A9.5 | Living-cost + life-events sub-loop (marriage, house, kids ripple to risk tolerance) | `[PAIR]` | L |
| A9.6 | Expand firm matrix to 5-8 firms per city (Geneva: Glencore+Trafigura+Vitol+Gunvor+Mercuria flavour) | `[AUTO]` | M |
| A9.7 | Online ↔ Career cohort crossover (real players in your Career cohort if same firm) | `[PAIR]` | XL |

**Total Phase 9: ~3-4 weeks if all done.**

---

## Section B — Online v2 DB wiring

Migration `004_online_v2.sql` adds the tables. Each feature below is a UI swap from localStorage to Supabase queries. **Run the migration first** (it's `[HUMAN]`).

### B0. Run migrations

| # | Item | Owner | Effort |
|---:|---|---|---|
| B0.1 | Run `supabase/migrations/003_seed_sponsored_templates.sql` in dashboard | `[HUMAN]` | S |
| B0.2 | Run `supabase/migrations/004_online_v2.sql` in dashboard | `[HUMAN]` | S |
| B0.3 | Verify tables exist + RLS policies in Table Editor | `[HUMAN]` | S |

### B1. Per-feature UI wiring

| # | Item | Owner | Effort |
|---:|---|---|---|
| B1.1 | Wire LeagueChat → `league_messages` + realtime channel | `[AUTO]` | M |
| B1.2 | Wire LeagueDraft → `league_drafts` (picks visible to all members) | `[AUTO]` | M |
| B1.3 | Wire LeagueMidSeasonTrade → `league_trade_proposals` (accept/reject flow) | `[AUTO]` | L |
| B1.4 | Wire SharedPortfolioInvite → `shared_portfolios` (paired equity) | `[AUTO]` | L |
| B1.5 | Wire ExeterCupView → `cup_brackets` (real bracket data) | `[AUTO]` | M |
| B1.6 | Wire TopSocietiesView → `society_scores` (real aggregate points) | `[AUTO]` | M |
| B1.7 | Transfer-window fee waiver engine pass — zero fee + log to `league_fee_waivers` | `[AUTO]` | M |
| B1.8 | Captain Pick: add `league_members.captain_pick` column, broadcast to cohort | `[AUTO]` | M |
| B1.9 | Handicap: add `league_members.starting_cash` column, apply per-member adjustment | `[AUTO]` | M |
| B1.10 | League trade-proposal P&L mutation when accepted (engine work) | `[AUTO]` | M |

**Total Section B: ~2-3 weeks of focused work.**

---

## Section C — Tycoon polish + engine wiring

The 20 Tycoon features all shipped UI/scaffolding. Several need engine-level wiring to become "real."

| # | Item | Owner | Effort |
|---:|---|---|---|
| C1 | M&A acquisitions actually merge AUM + remove rival from roster (currently cosmetic) | `[AUTO]` | M |
| C2 | Global Offices: per-desk return bonuses applied to traderRevPerSec | `[AUTO]` | S |
| C3 | Global Offices: each desk has own commodity bias affecting hires | `[AUTO]` | M |
| C4 | Strategy Templates: actually wire the mods into firmEngine.rates() | `[AUTO]` | M |
| C5 | Trader Research Notes: resolution mechanic (notes resolve next day with hit/miss) | `[AUTO]` | M |
| C6 | Culture System: actually shifts firm behaviour (LP retention, hire bias, etc.) | `[AUTO]` | M |
| C7 | Cup brackets: simulate progression of mocked 16-entrant tournament over time | `[AUTO]` | M |
| C8 | Boardroom resolution actually affects LP sentiment + AUM | `[AUTO]` | M |
| C9 | LP redemption: when "accept partial" chosen, actually reduce LP allocations | `[AUTO]` | S |
| C10 | Succession Arc resolution actually changes the firm's character thereafter | `[AUTO]` | M |
| C11 | Annual Report (10-K) sourced from real firm data (currently illustrative) | `[AUTO]` | M |
| C12 | Quarterly Conference perks actually apply (LP intro adds an LP, etc.) | `[AUTO]` | M |
| C13 | Click-to-claim: animation polish when claiming (coins flying to AUM number) | `[AUTO]` | S |
| C14 | Click-to-claim: per-trader best-time-to-claim hint | `[AUTO]` | S |
| C15 | Tycoon mobile sheet polish (currently functional but bare) | `[AUTO]` | M |

**Total Section C: ~2 weeks.**

---

## Section D — Meta + cross-mode features

| # | Item | Owner | Effort |
|---:|---|---|---|
| D1 | COmodex Wrapped: pull from real lifetime data (currently mostly templated) | `[AUTO]` | M |
| D2 | Weekly Recap Card: actual PNG export via html-to-image (not just on-screen render) | `[AUTO]` | M |
| D3 | Society Dashboard: pull real per-society aggregate (after Online v2 wiring) | `[AUTO]` | M |
| D4 | Hall of Fame: hook into Career retirement + Tycoon firm dissolution events | `[AUTO]` | M |
| D5 | Trader DNA: actually shapes mission selection (currently observed but not consumed) | `[AUTO]` | M |
| D6 | Trader DNA: feeds back into NPC dialogue tone (Cowboy bot reacts differently to "Patient" DNA) | `[PAIR]` | L |
| D7 | Cross-mode achievements (badges that span Career + Tycoon + Online) | `[AUTO]` | M |
| D8 | Universal Hall of Fame combining all 4 modes' wins | `[AUTO]` | M |
| D9 | Streak counter celebration: 7-day / 30-day / 100-day full-screen cinematics | `[AUTO]` | M |
| D10 | Daily Ritual: pull catalyst from real era-aware news engine | `[AUTO]` | S |
| D11 | Daily Ritual: per-mode "you haven't checked in for X days" reminders | `[AUTO]` | S |
| D12 | Onboarding Arc: integrate with University-first onboarding (F4) flow | `[AUTO]` | M |

**Total Section D: ~2-3 weeks.**

---

## Section E — Blocked-on-HUMAN

These can't progress without user setup. None of this is hard but I literally can't do them.

| # | Item | Owner | Effort | Blocker |
|---:|---|---|---|---|
| E1 | Generate VAPID keys for web push | `[HUMAN]` | S | needs admin terminal |
| E2 | Choose + set up push backend (Web-Push from Node, or a managed sender) | `[HUMAN]` | M | needs your decision |
| E3 | Apple Developer Program enrollment ($99/yr) | `[HUMAN]` | S | needs your credit card |
| E4 | App Store Connect listing + iOS signing cert | `[HUMAN]` | M | needs E3 done |
| E5 | Capacitor wrap setup (`npx cap init` + `add ios`) | `[PAIR]` | M | I can do command + you do the iOS bits |
| E6 | TestFlight build + submission | `[HUMAN]` | L | needs E4 done |
| E7 | Mail backend (Resend / Postmark / SES) — API key + DNS | `[HUMAN]` | M | needs your decision + DNS access |
| E8 | Wire mail sends to backend (after E7) — Morning Brief + Re-engagement templates | `[AUTO]` | M | unblocked by E7 |
| E9 | Analytics sink (PostHog / Mixpanel / Plausible) — API key | `[HUMAN]` | S | needs your decision |
| E10 | Swap `src/utils/analytics.js` flush() target to real sink | `[AUTO]` | S | unblocked by E9 |

---

## Section F — Operational / business

Code can't fix these. The product needs them to be a real product.

| # | Item | Owner | Effort |
|---:|---|---|---|
| F1 | Run the 3 Exeter CTS Featured Competitions (Society Sunday, Exeter Cup, Speedrun Friday) — committee operations | `[HUMAN]` | XL |
| F2 | Onboard first 50 players — Society Sunday is the natural launch | `[HUMAN]` | M |
| F3 | Cup bracket: actually draw the 2026 Exeter Cup, populate Round of 256 in DB | `[HUMAN]` | M |
| F4 | Society aggregation: weekly cron to compute society_scores | `[AUTO]` | M |
| F5 | Bug-reporting flow — Discord channel? GitHub issues? In-app? | `[HUMAN]` | M |
| F6 | Privacy policy | `[HUMAN]` | M |
| F7 | Terms of service | `[HUMAN]` | M |
| F8 | About page | `[AUTO]` | S |
| F9 | Help / support docs (FAQ) | `[PAIR]` | L |
| F10 | Domain + DNS setup (production URL) | `[HUMAN]` | S |
| F11 | SSL + CDN (Vercel/Netlify/Cloudflare) | `[PAIR]` | M |
| F12 | DB backup strategy (Supabase has it; verify) | `[HUMAN]` | S |
| F13 | Monitoring: uptime + error rates + perf (Sentry, Logflare, etc.) | `[PAIR]` | M |
| F14 | Customer support: an inbox or Discord channel that responds | `[HUMAN]` | M ongoing |

---

## Section G — Quality + polish

Technical and user-facing polish. Not blocking ship but needed for a real product.

### G1. Code quality

| # | Item | Owner | Effort |
|---:|---|---|---|
| G1.1 | Test infrastructure setup (Vitest + React Testing Library) | `[AUTO]` | M |
| G1.2 | Unit tests for engine modules (prices, prng, ranks, firmEngine) | `[AUTO]` | L |
| G1.3 | Smoke test for each top-level view | `[AUTO]` | L |
| G1.4 | Bundle splitting (current build warns >500kb chunks) | `[AUTO]` | M |
| G1.5 | Lazy-load route by route (already partial; complete it) | `[AUTO]` | M |
| G1.6 | TypeScript migration? — could go either way | `[PAIR]` | XXL |
| G1.7 | Accessibility audit (axe-core + manual) | `[AUTO]` | L |

### G2. UX polish

| # | Item | Owner | Effort |
|---:|---|---|---|
| G2.1 | Empty-state design pass across all modes | `[AUTO]` | L |
| G2.2 | Error-state design (network failure, save failure, etc.) | `[AUTO]` | M |
| G2.3 | Loading-state polish (skeleton screens, not spinners) | `[AUTO]` | M |
| G2.4 | Mobile responsiveness audit + fixes | `[AUTO]` | L |
| G2.5 | Keyboard navigation pass | `[AUTO]` | M |
| G2.6 | Screen-reader pass (ARIA labels) | `[AUTO]` | M |
| G2.7 | Dark mode is already default — verify there's no missed light-mode-only surface | `[AUTO]` | S |
| G2.8 | Micro-interaction polish (the haptics + sound already shipped — extend to every meaningful action) | `[AUTO]` | M |

### G3. Performance

| # | Item | Owner | Effort |
|---:|---|---|---|
| G3.1 | Lighthouse audit + fixes | `[AUTO]` | M |
| G3.2 | Web Vitals monitoring | `[AUTO]` | S |
| G3.3 | Service worker strategy: stale-while-revalidate for app shell | `[AUTO]` | M |
| G3.4 | Image optimization (currently mostly SVG — verify no large bitmaps) | `[AUTO]` | S |
| G3.5 | Realtime channel cleanup (Supabase channels should unsubscribe on unmount) | `[AUTO]` | S |

---

## Section H — Bug fixes + open feedback from this session

Specific items the user flagged or that came up in testing.

| # | Item | Owner | Status |
|---:|---|---|---|
| H1 | Daily Ritual was "too weird" → REDESIGNED with brand bar + 3 mode doors + secondary pills | ✓ shipped |
| H2 | Tycoon view "should be more clear, more features" → REORGANIZED into tabbed left-rail + sector exposure + LP inbox | ✓ shipped |
| H3 | Tycoon AUM auto-incrementing → CONVERTED to click-to-claim | ✓ shipped |
| H4 | Career trading desk: no clear "make a trade" → ADDED floating gold pill button | ✓ shipped |
| H5 | The DailyRitual still hasn't been visually verified on mobile | `[HUMAN]` | open |
| H6 | The 5-bot full-career simulation: validate the stat-growth model matches actual game | `[PAIR]` | open |
| H7 | "Make a trade" button: smarter placement per phase (currently always bottom-center) | `[AUTO]` | open |
| H8 | DailyRitual: when contest already played, the daily contest tile is anticlimactic | `[AUTO]` | open |

---

## Section I — Documentation

| # | Item | Owner | Effort |
|---:|---|---|---|
| I1 | CLAUDE.md update — reflect that all four bibles' features are now shipped | `[AUTO]` | S |
| I2 | BACKLOG.md is already up to date (rewritten 2026-05-20) | ✓ done | — |
| I3 | This MASTER_TODO.md serves as the single source of truth going forward | ✓ this doc | — |
| I4 | README.md needs a refresh (currently sparse) | `[AUTO]` | M |
| I5 | Architecture diagram / system overview | `[AUTO]` | L |
| I6 | "How to add a new commodity" guide | `[AUTO]` | M |
| I7 | "How to add a new firm" guide (after Career v2 Phase 1) | `[AUTO]` | M |
| I8 | "How to add a new league theme" guide | `[AUTO]` | S |

---

## Summary by owner

### `[AUTO]` — I can ship without your input

- Career v2 Phases 1–8 (~5 weeks total focused work)
- Online v2 wiring after migrations run (~2-3 weeks)
- Tycoon polish (~2 weeks)
- Meta cross-mode wiring (~2-3 weeks)
- Quality + polish (~2-3 weeks)
- Documentation (~1 week)

**Total agent-shippable work: ~14-17 weeks of focused builder time.**

### `[HUMAN]` — Needs you

- Run 2 SQL migrations (15 min)
- Set up VAPID + push backend (a few hours total)
- Apple Developer enrollment + iOS signing (a few days incl. waiting for Apple)
- Mail backend setup (an hour once you pick a vendor)
- Analytics sink decision + API key (an hour)
- Privacy policy + terms (a day with a template, or hire a lawyer)
- Domain + DNS (an hour)
- Run the actual Featured Competitions (ongoing community management)
- Customer support inbox (ongoing)

**Total human-blocked work: ~2-3 weeks calendar time, ~1 week active effort.**

### `[PAIR]` — Best done together

- Capacitor wrap (I run the CLI commands, you confirm bundle ID + signing)
- TypeScript migration decision
- Boutique Founder mechanic design (big enough to need your sign-off)
- Online ↔ Career cohort crossover design
- Life-events sub-loop (sensitive territory — your call on tone)
- Help / FAQ content writing
- Monitoring + uptime tooling choice

---

## Recommended ship order (if you want my opinion)

**Now (next 2 weeks):**
1. Career v2 Phase 1 — firm specialisation (3d) — fixes the user's biggest current complaint
2. Run 2 SQL migrations (you, 15 min) — unblocks Online v2 wiring
3. Online v2 wiring sprint — chat, draft, trade, shared, cup, society (~2 weeks)

**Then (weeks 3-4):**
4. Career v2 Phase 2 — cohort sidebar (5d) — biggest emotional win after firm specialisation
5. Tycoon polish: M&A engine wiring, strategy template mods, culture mods (~1 week)

**Then (weeks 5-7):**
6. Career v2 Phase 3 — quarterly review cinematic (2-3d)
7. Career v2 Phase 4 — cohort-gated promotion (5-7d) — the big behavioural change
8. Career v2 Phase 5 — bonus pool (3-4d)

**Then (weeks 8-10):**
9. Career v2 Phase 6 — city mechanics (4-5d)
10. Career v2 Phase 7 — firm transfer (4-5d)
11. Career v2 Phase 8 — Partner slot scarcity arcs (5-7d)

**Then (parallel anytime):**
12. Meta cross-mode wiring (DNA → missions, achievements, etc.)
13. Quality + polish
14. Documentation

**You-blocked items run in parallel** — push notifications, Capacitor, mail backend, analytics, real Featured Competitions. None of these block agent work.

---

*Last updated 2026-05-21. Living document — update as items ship or get re-scoped.*
