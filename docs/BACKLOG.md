# Backlog

Living, prioritised task list for COmodex. Operator reads top of
file each cycle. Newest decisions at top of each section. Move
items to "Done" with a date when merged.

**Owner legend:**
- **[AUTO]** — autonomous operator agent can ship without human
  input. Safe paths: `src/components/`, `src/data/`, `src/utils/`,
  `src/engine/` content tables, `docs/`, `supabase/migrations/`.
- **[HUMAN]** — needs visual design judgment, multiplayer testing
  with real friends, or a business call.
- **[PAIR]** — needs human direction but autonomous execution
  (e.g. "human writes copy, agent wires component").

**Source of truth:** `docs/LAUNCH_PLAN.md`. Section 5 of that doc
is the milestone structure that organises this backlog.

---

## In flight

*(Empty — Online Phase 5 merged 2026-05-19. Pick up first
Milestone A task from below.)*

---

## Next up — Milestone A (Private Alpha, weeks 1-6)

The "close the embarrassment gap" milestone. No new features.
Just ship-quality on what's there. Friends-and-family ready.

### 1. Port `engine/leagueDigest.js` into LeagueGameView

**Why now:** Online merge Phase 6. The deprecated `LeaguesMode`
had Friday digests; the new flow doesn't.
**Scope:** import the existing digest engine into
`src/modes/online/LeagueGameView.jsx`. Surface as a card on the
in-league dashboard, refreshed Sundays.
**Files:** `src/modes/online/LeagueGameView.jsx`,
`src/engine/leagueDigest.js`.
**Acceptance:** an active 14-day league shows a Sunday-rendered
digest card with biggest mover, biggest blow-up, MVPs of the
week.
**Effort:** S. **Owner:** [AUTO]

### 2. Port `engine/leagueShocks.js` into LeagueGameView

**Why now:** Phase 6 carryover. Mid-season shocks were the
"Mario Kart catch-up" mechanic in the old code.
**Scope:** wire the existing shock engine to fire at league
midpoint. Host gets to vote on one of three shocks; majority
wins; shock fires next day for all members.
**Files:** `src/modes/online/LeagueGameView.jsx`,
`src/engine/leagueShocks.js`, new `MidSeasonShockCard.jsx`.
**Acceptance:** a 14-day league has a "mid-season shock" card
that resolves on day 7 with a real price impact.
**Effort:** M. **Owner:** [AUTO]

### 3. Port `engine/leagueAwards.js` into LeagueGameView

**Why now:** weekly MVP awards. Already engineered, not yet
surfaced.
**Scope:** weekly award computation + card render in the league
dashboard.
**Files:** `src/modes/online/LeagueGameView.jsx`,
`src/engine/leagueAwards.js`.
**Acceptance:** each Friday a league surfaces "Best Trade", "Best
Contrarian Call", "Most Resilient Comeback" cards.
**Effort:** S. **Owner:** [AUTO]

### 4. Port `engine/leagueThemes.js` into CreateLeague

**Why now:** themes were a beloved feature of the deprecated
leagues mode. CreateLeague needs them as an optional twist.
**Scope:** theme picker in the CreateLeague configurator. Six
themes (Energy Crisis, Soft Commodities, Macro Storm, China
Slowdown, Green Transition, Wildcatter). Each theme weights
event categories.
**Files:** `src/modes/online/CreateLeague.jsx`,
`src/engine/leagueThemes.js`.
**Acceptance:** picking "Energy Crisis" theme makes energy events
fire 2x; picking "Soft Commodities" weights weather events
heavily.
**Effort:** M. **Owner:** [AUTO]

### 5. Migrate Competition scenarios into sponsored_templates

**Why now:** Phase 6 final step. The 9 old scenarios need to
become Featured Competition seeds.
**Scope:** new migration `supabase/migrations/003_sponsored_seed.sql`
that inserts the 9 scenarios from
`src/modes/competitions/scenarios/` as `sponsored_templates`
rows. Each gets the "Exeter CTS" sponsor blob.
**Files:** `supabase/migrations/003_sponsored_seed.sql`,
read from `src/modes/competitions/scenarios/*`.
**Acceptance:** Featured Competitions page lists all 9 scenarios
sourced from the DB, not from local data.
**Effort:** S. **Owner:** [PAIR] (human verifies prod DB before
running migration)

### 6. Delete deprecated `src/modes/competitions/` files

**Why now:** Phase 6 cleanup. Folder is structurally orphaned
once scenarios migrate.
**Scope:** delete `CompetitionsMode.jsx`, `CompetitionList.jsx`,
`competitionState.js`. **Keep** `CompetitionDesk.jsx`,
`CompetitionGameView.jsx`, `CompetitionEnd.jsx`, `scenarios/`,
`competitionMeta.js` — these are still imported by the Online
flow.
**Files:** `src/modes/competitions/CompetitionsMode.jsx` (delete),
`src/modes/competitions/CompetitionList.jsx` (delete),
`src/modes/competitions/competitionState.js` (audit imports
first, may need to refactor `LeagueGameView.jsx` reference).
Update `src/App.jsx` to remove the `CompetitionsMode` lazy
import.
**Acceptance:** build clean. No imports from the deleted files.
**Effort:** S. **Owner:** [AUTO]

### 7. Delete deprecated `src/modes/leagues/` folder

**Why now:** the entire folder is orphaned after the Online merge
+ Phase 6.
**Scope:** delete `src/modes/leagues/`. Remove the
`LeaguesMode` lazy import in `src/App.jsx`.
**Files:** `src/modes/leagues/` (entire folder),
`src/App.jsx` (one import).
**Acceptance:** build clean. No imports from
`modes/leagues/`. App routes still work.
**Effort:** S. **Owner:** [AUTO]

### 8. Rename SponsoredCompetitions → FeaturedCompetitions

**Why now:** the "Sponsored" name is wrong while we have no
real sponsors. "Featured" is honest.
**Scope:** rename file + component + all references. Strip the
three mock brands (Bloomberg, IG, ICE) from `mockData.js`. Seed
with one real "Exeter CTS Weekly" competition.
**Files:** `src/modes/online/SponsoredCompetitions.jsx` →
`FeaturedCompetitions.jsx`, `src/modes/online/mockData.js`,
`src/modes/online/OnlineCompetitiveMode.jsx`.
**Acceptance:** no "Sponsored" string in user-facing copy. One
real "Exeter CTS Weekly" badge visible. No fake brands.
**Effort:** S. **Owner:** [AUTO]

### 9. Visual token sweep — AuthScreen.jsx

**Why now:** auth is the first surface a new user sees. Currently
on old visual style.
**Scope:** apply `src/styles/tokens.js` palette, type, motion to
the entire auth flow.
**Files:** `src/components/auth/AuthScreen.jsx`.
**Acceptance:** auth screen uses Playfair headlines, gold accents,
generous padding. Spot-checked by human on mobile + desktop.
**Effort:** M. **Owner:** [PAIR] (agent applies tokens, human
reviews visual result)

### 10. Visual token sweep — MainMenu.jsx

**Why now:** main menu is the second surface. Already partly on
tokens but uses ALL-CAPS where the new style prefers sentence case.
**Scope:** sweep through, replace remaining `text-text-secondary`
/ `bg-bg-secondary` with token equivalents. Add stagger on door
mount.
**Files:** `src/components/MainMenu.jsx`.
**Acceptance:** door cards stagger in on mount. Every text uses a
token color, not a Tailwind class.
**Effort:** S. **Owner:** [AUTO]

### 11. Visual token sweep — CareerHub.jsx

**Why now:** Career landing surface. Already refreshed
2026-05-15 but uses some legacy classes alongside tokens.
**Scope:** audit + replace remaining legacy classes with tokens.
**Files:** `src/components/CareerHub.jsx`.
**Acceptance:** zero references to `bg-bg-secondary` /
`text-text-secondary` in CareerHub.
**Effort:** S. **Owner:** [AUTO]

### 12. Build FirstTradeTutorial.jsx — the 90-second guided trade

**Why now:** the single highest-leverage UX change. Replaces
PlayerProfileSetup as the first-screen.
**Scope:** new component. Deterministic seed. Trader archetype,
London, Peak Oil era, no modifiers. Three guided overlays:
"Read the brief", "Look at the chart", "Place the trade", "Wait
an hour", "Close for profit". Ends with a "Take a seat" CTA into
the full Career.
**Files:** `src/components/FirstTradeTutorial.jsx` (new),
`src/App.jsx` (route first-run path).
**Acceptance:** cold sign-up reaches first profitable trade in
<2 minutes. Manual test with 3 non-traders.
**Effort:** L. **Owner:** [PAIR] (human writes copy + designs
overlay flow, agent builds component)

### 13. Defer PlayerProfileSetup to day 3

**Why now:** the gate that breaks the first-90-seconds vision.
**Scope:** check if `state.day >= 3` before routing to
`PlayerProfileSetup`. If a player completes day 3 without a
profile, prompt then. Otherwise skip the screen on first run.
**Files:** `src/App.jsx`,
`src/components/PlayerProfileSetup.jsx`.
**Acceptance:** new player's first 90 seconds has no profile
gate. Profile prompt appears at start of day 3.
**Effort:** S. **Owner:** [AUTO]

### 14. Cut RunSetup from the first-run path

**Why now:** archetype + modifiers + city decisions are wrong
before the player has any market context.
**Scope:** first Career run uses defaults (Trader archetype,
London, Peak Oil era, no modifiers). RunSetup becomes an
advanced option accessible from CareerHub's "Customise run"
link (which already exists for slot creation).
**Files:** `src/App.jsx`, `src/components/RunSetup.jsx`,
`src/components/CareerHub.jsx`.
**Acceptance:** clicking "Start a new career" on first run
boots directly into the first day. "Customise run" link is
present but secondary.
**Effort:** S. **Owner:** [AUTO]

### 15. Top-bar IA collapse — 30 routes to 6 surfaces

**Why now:** the 30-route overflow is the most visible IA
failure in the product.
**Scope:** rewrite `TopBar.jsx`. Six top-level surfaces per
`docs/design/STRUCTURE.md`: Day / Markets / Desk / Career / World
/ Paper. Move drill-downs to sub-pages.
**Files:** `src/components/TopBar.jsx`, new
`src/components/MarketsPage.jsx` content reorganization, new
`src/components/DeskPage.jsx`, etc. — drill-down components stay
where they are, just re-routed under the new pages.
**Acceptance:** TopBar shows 6 items, never 30. Every previously-
reachable page is still reachable in <2 clicks.
**Effort:** L. **Owner:** [PAIR] (human reviews IA structure,
agent implements)

### 16. Wire Sentry for prod error reporting

**Why now:** zero error visibility today. A prod regression is
invisible until a user complains.
**Scope:** add `@sentry/react`. Wire to React error boundaries +
unhandled promise rejections. Source maps uploaded on build.
Project setup on Sentry (human creates account).
**Files:** `src/App.jsx`, `vite.config.js`,
`src/utils/sentry.js` (new), `.env.local` (human adds DSN).
**Acceptance:** a deliberately-thrown error in dev appears in
the Sentry dashboard.
**Effort:** S. **Owner:** [PAIR] (human creates Sentry account,
agent wires)

### 17. Wire PostHog for behavioral analytics

**Why now:** no visibility on what users do. Can't optimize
without measurement.
**Scope:** add `posthog-js`. Capture: sign-up, first trade,
mode switch, league create, league join, share card render,
session end. Auto-capture pageviews.
**Files:** `src/App.jsx`, `src/utils/posthog.js` (new),
`.env.local` (human adds API key).
**Acceptance:** events appear in PostHog dashboard within
minutes of action.
**Effort:** S. **Owner:** [PAIR]

### 18. Daily Mission visible on MainMenu with streak counter

**Why now:** the single most important retention mechanic.
Engine exists, surface doesn't.
**Scope:** above the three doors on MainMenu, render today's
mission + a streak counter pill. Reuses
`src/engine/missions.js` + extends to a cross-mode lifetime
streak.
**Files:** `src/components/MainMenu.jsx`,
`src/engine/missions.js` (extend with lifetime streak counter).
**Acceptance:** main menu shows "Today's mission" + "42-day
streak" badge even before player picks mode.
**Effort:** M. **Owner:** [PAIR] (human writes copy patterns
for mission card, agent builds)

### 19. Catalyst Calendar promoted to header widget

**Why now:** "OPEC Wed, CPI Thu, USDA Fri" always visible is the
anticipation infrastructure for the daily loop.
**Scope:** move `CatalystCalendar.jsx` from drill-down to a
top-bar widget. Always visible on Day / Markets surfaces. Tap
to expand.
**Files:** `src/components/CatalystCalendar.jsx`,
`src/components/TopBar.jsx` (after IA collapse).
**Acceptance:** every screen in the Day surface shows the next 5
catalysts.
**Effort:** S. **Owner:** [AUTO]

### 20. Empty-state CTAs on Positions, Trades, Journal, Leaderboard

**Why now:** new players see blank lists. Currently bouncing.
**Scope:** each empty state gets a single CTA with a copy line.
"No trades yet — your first one waits in the morning brief →".
"No journal entries — write one after today's close →".
**Files:** `src/components/Positions.jsx`,
`src/components/TradeArchive.jsx`,
`src/components/Journal.jsx`,
`src/components/Leaderboard.jsx`.
**Acceptance:** every empty list has a single, inviting CTA.
**Effort:** S. **Owner:** [AUTO]

### 21. Stagger animation on every list page

**Why now:** premium-feel polish. Framer-motion tokens already
exist.
**Scope:** apply `mo.stagger(i)` to card-list pages.
**Files:** `src/modes/online/LeaguesLanding.jsx` (already done),
`src/modes/online/FeaturedCompetitions.jsx`,
`src/components/CareerHub.jsx` (apply to slot list).
**Acceptance:** card lists fade up with 40ms inter-card stagger.
**Effort:** S. **Owner:** [AUTO]

### 22. The "Reading" loading overlay — replace LoadingScreen flash

**Why now:** the blank flash on lazy-load is unprofessional.
**Scope:** replace `LoadingScreen.jsx` text flash with a
1.2-second serif-quote-from-Vision-doc fade-in / fade-out.
**Files:** `src/components/LoadingScreen.jsx`.
**Acceptance:** any lazy-loaded route boot shows a literary
loading moment, not a text flash.
**Effort:** S. **Owner:** [AUTO]

### 23. The 3-league cap is wrong for v1 — bump to 8

**Why now:** spec says 3; reality of low-commitment leagues
(5-min sessions, 14-day duration) suggests more.
**Scope:** change `ACTIVE_LEAGUE_CAP` in
`src/modes/online/mockData.js` from 3 to 8. Update copy on
LeaguesLanding to reflect.
**Files:** `src/modes/online/mockData.js`,
`src/modes/online/LeaguesLanding.jsx`,
`docs/ONLINE_COMPETITIVE_SPEC.md` (update spec).
**Acceptance:** can join 8 leagues simultaneously without UI
breaking.
**Effort:** XS. **Owner:** [AUTO]

### 24. Make Randomize the primary CreateLeague action

**Why now:** spec calls extensive configurator the default;
reality of casual play needs one-tap creation.
**Scope:** swap the visual hierarchy in `CreateLeague.jsx`.
"Randomize" is the hero button. "Customise" is the secondary
link.
**Files:** `src/modes/online/CreateLeague.jsx`.
**Acceptance:** the create league screen leads with a single
"Roll a league" CTA. Customise is a smaller secondary action.
**Effort:** S. **Owner:** [PAIR] (human reviews visual
hierarchy)

### 25. Sound on every trade close in CompetitionDesk + LeagueGameView

**Why now:** `useSound` is used in 2 of 200 components. The
single cheapest "feel" upgrade.
**Scope:** wire `playProfit` / `playLoss` on every
`CLOSE_POSITION` action surface.
**Files:** `src/modes/competitions/CompetitionDesk.jsx`,
`src/modes/online/LeagueGameView.jsx`.
**Acceptance:** closing a trade in Online plays a profit or
loss tone.
**Effort:** S. **Owner:** [AUTO]

### 26. Sound on every CTA tap across MainMenu

**Why now:** premium-feel polish. Three doors should sound when
tapped.
**Scope:** wire `useSound.playAlert` (or new `playClick`) on
the three door buttons in `MainMenu.jsx`.
**Files:** `src/components/MainMenu.jsx`,
`src/utils/useSound.js` (add `playClick` if needed).
**Acceptance:** tapping a door card plays a subtle click sound.
**Effort:** XS. **Owner:** [AUTO]

### 27. Local dev seed script for Supabase

**Why now:** developing the Online mode requires real DB state
to test against. Currently empty Supabase = useless local dev.
**Scope:** `scripts/seed-dev.sh` that inserts 3 leagues +
5 members each into a dev Supabase instance.
**Files:** `scripts/seed-dev.sh` (new),
`supabase/seed/dev-leagues.sql` (new).
**Acceptance:** running `npm run seed:dev` populates a dev
Supabase with 3 leagues, 15 members.
**Effort:** S. **Owner:** [AUTO]

### 28. Mobile audit on the 5 most-visited surfaces

**Why now:** mobile is where the audience lives. Currently 17%
of components have responsive breakpoints.
**Scope:** audit `MainMenu.jsx`, `CareerHub.jsx`,
`LeaguesLanding.jsx`, `OfficeView.jsx`,
`CompetitionDesk.jsx` for mobile breakage. Fix in place.
**Files:** above plus `src/components/auth/AuthScreen.jsx`.
**Acceptance:** each surface renders cleanly at 375px width
(iPhone SE).
**Effort:** M. **Owner:** [HUMAN] (visual judgment required)

### 29. Update CLAUDE.md to reflect the Online merge

**Why now:** CLAUDE.md still mentions the four-mode model with
Leagues + Competitions as separate.
**Scope:** rewrite the "four game modes" table. Reflect:
Career (solo long-form), Tycoon (solo short-form), Online
Competitive (merged). Note Online is the merge of
Leagues + Competitions per `docs/ONLINE_COMPETITIVE_SPEC.md`.
**Files:** `CLAUDE.md`.
**Acceptance:** the "four game modes" section is current.
Mode locations table is current.
**Effort:** XS. **Owner:** [AUTO]

### 30. Update docs/PRODUCT.md to reflect the Online merge

**Why now:** PRODUCT.md still describes Leagues + Competitions
as separate modes.
**Scope:** rewrite sections 3 + 4. Online Competitive Mode
absorbs both. Update the 2x2 table.
**Files:** `docs/PRODUCT.md`.
**Acceptance:** PRODUCT.md and CLAUDE.md agree about modes.
**Effort:** XS. **Owner:** [AUTO]

### 31. Friday acceptance test with 5 friends-and-family testers

**Why now:** Milestone A acceptance bar.
**Scope:** operator gets 5 first-time users on the product,
records time-to-first-trade, asks for screen-share of their
first session.
**Files:** N/A — operator activity.
**Acceptance:** 5 testers complete sign-up to first profitable
trade. >=3 of them say they'd come back tomorrow.
**Effort:** M (human time). **Owner:** [HUMAN]

---

## Next up — Milestone B (Public Beta, weeks 7-12)

The "make the rituals real" milestone. Daily mission becomes a
hook. Result cards generate everywhere. Online has friend lists.
Career has felt progression. Mobile is good.

### 32. PWA push notification infrastructure

**Why now:** end-of-day teaser, streak protect, friend nudge —
all blocked on push.
**Scope:** extend `public/sw.js` with a push event handler.
Server-side: a Supabase Edge Function that subscribes users +
queues notifications. Three flavors: daily teaser, streak-save,
friend nudge. User-set DND window.
**Files:** `public/sw.js`, `src/utils/push.js` (new),
`supabase/functions/notify/index.ts` (new).
**Acceptance:** a user who opts into push receives an 8am
"Tomorrow's catalyst" notification the next morning.
**Effort:** L. **Owner:** [PAIR] (human handles Supabase
edge function deploy + notification copy)

### 33. Shareable result card renderer

**Why now:** per `docs/RESULT_CARD.md`. Skeleton exists,
needs renderer.
**Scope:** finish `src/components/ShareableMoment.jsx`. PNG
export via `html-to-image` or canvas API. One template,
mode-specific content per the spec.
**Files:** `src/components/ShareableMoment.jsx`,
`src/utils/cardExport.js` (new).
**Acceptance:** session-end triggers a 1080x1080 PNG export
matching `docs/RESULT_CARD.md` layout.
**Effort:** L. **Owner:** [PAIR] (visual design judgment
required)

### 34. Auto-render result card at every session end

**Why now:** the share artifact is the single highest-leverage
acquisition mechanic.
**Scope:** trigger `ShareableMoment` at:
- Career day-close (per session)
- Online league session end (the player closes the tab)
- Tycoon return-to-firm
**Files:** `src/components/DayCloseSummary.jsx`,
`src/modes/online/LeagueGameView.jsx`,
`src/modes/tycoon/ReturnScreen.jsx`.
**Acceptance:** every session end shows a result card with a
"Save / Share" CTA.
**Effort:** M. **Owner:** [AUTO]

### 35. End-of-day teaser card

**Why now:** anticipation infrastructure for tomorrow's session.
**Scope:** at day-close, generate a teaser based on the next
day's scheduled events. "Tomorrow: OPEC. Crude could move 6%."
**Files:** `src/components/DayCloseSummary.jsx`,
`src/engine/economicSurprises.js` (extend for teaser
generation).
**Acceptance:** every day-close ends with a teaser card naming
tomorrow's biggest event + commodity.
**Effort:** S. **Owner:** [AUTO]

### 36. Build DailyDesk.jsx — the new Career trading surface

**Why now:** DailyLoop is 1,833 lines and the fragile spine of
the deepest mode. Parallel v2.
**Scope:** five sub-surfaces per `STRUCTURE.md` IA: Day /
Markets / Desk / Career / World. Each is ~200-300 lines.
Hero chart. Trade pill. Behind a per-save flag — new saves
boot into v2, existing stay on v1 until manual migration.
**Files:** `src/components/DailyDesk.jsx` (new) + sub-files:
`src/components/desk/DayView.jsx`,
`src/components/desk/MarketsView.jsx`, etc.
**Acceptance:** new Career saves boot into DailyDesk. Old saves
boot into DailyLoop. Both functional.
**Effort:** XL. **Owner:** [PAIR] (human designs the 5-surface
layout, agent implements view-by-view)

### 37. Career Forks — mid-career decision points

**Why now:** the single biggest replayability lever.
**Scope:** every ~50 days, a Slay-the-Spire-style fork: stay /
defect / go solo / quit / transfer. Each fork branches the run
state.
**Files:** `src/engine/careerForks.js` (new),
`src/components/CareerForkScreen.jsx` (file exists, finish),
hook into `src/state/store.jsx` day-advance.
**Acceptance:** day 50 of a Career run presents a fork screen
with 4 distinct options. Each option produces a distinct
gameplay change.
**Effort:** L. **Owner:** [PAIR]

### 38. City-specific gameplay rules

**Why now:** 10 cities are postcards today. DATA_PLAN calls for
city rules.
**Scope:** Singapore: overnight events fire 2x. Geneva:
compliance audits bite. Houston: weather heavier. Lagos:
sanctions risk on every trade. Encode as rule hooks consumed
by `src/state/store.jsx`.
**Files:** `src/data/cities.js` (extend with rule hooks),
`src/state/store.jsx` (consume hooks).
**Acceptance:** picking Singapore in RunSetup produces visibly
different event rates than picking London.
**Effort:** L. **Owner:** [AUTO]

### 39. Strategy Slots in Tycoon

**Why now:** the missing "what kind of firm" axis. Currently
every Tycoon runs identically.
**Scope:** pick 2-3 from Macro / Spreads / Volatility / Index
Arb / Distressed. Each slot weights trader hires + event
incidents.
**Files:** `src/engine/firmEngine.js` (extend),
`src/modes/tycoon/StrategySlots.jsx` (new),
`src/modes/tycoon/FoundingCinematic.jsx` (add slot picker).
**Acceptance:** two firms with different strategy slots show
distinct trader pool + incident type ratios.
**Effort:** L. **Owner:** [PAIR]

### 40. Boardroom Cinematic — quarterly Tycoon scene

**Why now:** Tycoon has no in-session scene. The middle of every
session is spreadsheet inspection.
**Scope:** every 3 in-game months, a 30-second board scene fires.
One pointed question, three multiple-choice answers.
**Files:** `src/modes/tycoon/Boardroom.jsx` (new),
`src/engine/firmEngine.js` (trigger at quarter boundary).
**Acceptance:** quarter 1 of a Tycoon firm shows a board scene
with a real consequence (LP relationship +/-, strategy slot
unlock, hire bonus).
**Effort:** M. **Owner:** [PAIR]

### 41. Friend list — scoped to your leagues

**Why now:** the missing social infrastructure for nudges +
re-invites.
**Scope:** reads from `league_members` across all your
leagues, de-dupes, surfaces as a "Friends" list.
**Files:** `src/state/friends.js` (new),
`src/components/FriendsList.jsx` (new), surface in
MainMenu or OnlineCompetitiveMode landing.
**Acceptance:** a player in 2 leagues with 10 members each sees
~18 friends in their list.
**Effort:** M. **Owner:** [AUTO]

### 42. Online leaderboard nudge — "Marcus passed you 23 min ago"

**Why now:** social pressure + immediacy. Realtime infra exists.
**Scope:** track position changes via realtime
`league_members` subscription. When user's position drops, log
a nudge with the timestamp. Surface as a card on
LeagueGameView.
**Files:** `src/modes/online/LeagueLeaderboard.jsx`,
`src/modes/online/leagueGameApi.js`.
**Acceptance:** when a friend passes you, a card appears within
10 seconds saying so.
**Effort:** M. **Owner:** [AUTO]

### 43. Promotion Cinematic — full-screen 8-second moment

**Why now:** first promotion currently arrives as overlay. Needs
to be a *moment*.
**Scope:** new `PromotionCinematic.jsx`. Replaces the current
overlay. Full-screen, Playfair Display, named MD letter cameo,
`useSound.playCareerDefining` audio, golden particle
animation.
**Files:** `src/components/PromotionCinematic.jsx` (new),
`src/components/DailyLoop.jsx` (and DailyDesk.jsx) — replace
overlay reference.
**Acceptance:** first promotion plays an 8-second cinematic with
sound, named MD, full-screen treatment.
**Effort:** M. **Owner:** [PAIR] (visual judgment for animation)

### 44. Animated count-up util — useAnimatedNumber

**Why now:** every equity / P&L number is static. Premium fintech
animates them.
**Scope:** new util that animates from old value to new value
over 600ms with ease-out. Used wherever `fmtUSD` renders a
stat.
**Files:** `src/utils/useAnimatedNumber.js` (new), apply to
`LeaguesLanding.jsx`, `CompetitionDesk.jsx`, `MainMenu.jsx`,
`DailyDesk.jsx`, `OfficeView.jsx`.
**Acceptance:** equity changes roll up rather than snap.
**Effort:** M. **Owner:** [AUTO]

### 45. Skeleton loading states

**Why now:** the blank `LoadingScreen` flash on every lazy route
is unprofessional.
**Scope:** new folder `src/components/skeletons/`. One skeleton
per major route shape (list, dashboard, chart-hero). Replace
`LoadingScreen` text in `Suspense` fallbacks.
**Files:** `src/components/skeletons/ListSkeleton.jsx`,
`src/components/skeletons/DashboardSkeleton.jsx`,
`src/components/skeletons/ChartSkeleton.jsx`, `src/App.jsx`
(replace Suspense fallbacks).
**Acceptance:** lazy-loaded routes show a shimmering skeleton
matching the target shape.
**Effort:** M. **Owner:** [AUTO]

### 46. Mobile responsive sweep — top 20 surfaces

**Why now:** 153 of 184 components have no responsive
breakpoints.
**Scope:** identify top 20 most-visited surfaces from PostHog
data. Audit each at 375px width. Fix breakage.
**Files:** TBD per PostHog data.
**Acceptance:** top 20 surfaces pass a manual smoke test on
iPhone SE + Galaxy A22 viewports.
**Effort:** XL. **Owner:** [HUMAN] (visual judgment per surface)

### 47. Chart tick animation in CompetitionDesk + DailyDesk

**Why now:** the chart is the visual centerpiece and it's
static.
**Scope:** wire `recharts` `isAnimationActive={true}` + 200ms
ease on new data. Subtle `useSound.playTick` on a real-time
tick in Online.
**Files:** `src/modes/competitions/CompetitionDesk.jsx`,
`src/components/DailyDesk.jsx`.
**Acceptance:** new price ticks animate in over 200ms. Sound
plays on Online ticks.
**Effort:** S. **Owner:** [AUTO]

### 48. Trade of the Day — auto-replay at session end

**Why now:** Trade Replay exists, not auto-triggered. The end-
of-session highlight is missing.
**Scope:** at day close (Career) or session close (Online),
pick the largest absolute P&L move of the session. Animate it
in TradeReplay style.
**Files:** `src/components/TradeReplay.jsx` (already exists),
`src/components/DayCloseSummary.jsx`,
`src/modes/online/LeagueGameView.jsx`.
**Acceptance:** every session end shows a 4-second chart
animation of the day's best trade.
**Effort:** M. **Owner:** [AUTO]

### 49. Skip-to-game escape hatch in FirstTradeTutorial

**Why now:** returning player on a new device shouldn't replay
the tutorial.
**Scope:** if user has any past sessions logged (via local
storage flag or Supabase profile), show a "Skip to game" link.
**Files:** `src/components/FirstTradeTutorial.jsx`.
**Acceptance:** returning user sees a Skip link; new user
doesn't.
**Effort:** XS. **Owner:** [AUTO]

### 50. Layout animation on leaderboard re-rank

**Why now:** when positions shuffle, members should slide into
their new spots. Premium feel.
**Scope:** wrap `LeagueLeaderboard` rows in framer-motion's
`layout` prop. Set spring transition.
**Files:** `src/modes/online/LeagueLeaderboard.jsx`.
**Acceptance:** when a position changes, rows slide rather
than snap.
**Effort:** S. **Owner:** [AUTO]

### 51. Page transitions on route changes

**Why now:** crisp transitions are part of the premium feel
benchmark.
**Scope:** wrap main route switch in `AnimatePresence`.
Fade-up 250ms per page swap.
**Files:** `src/App.jsx`.
**Acceptance:** navigating between modes shows a 250ms
fade-up transition.
**Effort:** S. **Owner:** [AUTO]

### 52. Celebration overlay on profitable closes

**Why now:** trade wins should feel like wins.
**Scope:** extend `TradeCloseFlash.jsx`. Golden particle burst
on closes > +2%. `playProfit` sound, 1.2-second card fly-up.
**Files:** `src/components/TradeCloseFlash.jsx`.
**Acceptance:** a +5% close shows a celebration overlay with
particles + sound + card.
**Effort:** M. **Owner:** [PAIR]

### 53. CommodTimes as the default Day surface

**Why now:** the literary tone is undersurfaced. Promote
CommodTimes from drill-down to the front of every day.
**Scope:** restructure Day surface so the morning brief shows
today's CommodTimes headline first, trade UI second.
**Files:** `src/components/DailyDesk.jsx` (DayView).
**Acceptance:** opening the Day surface shows the headline
above the trade UI.
**Effort:** M. **Owner:** [PAIR]

### 54. MVP awards weekly on Online leagues

**Why now:** retention loop. Engine exists.
**Scope:** weekly award computation + card render in the
league dashboard. 4 categories: Best Trade, Best Contrarian
Call, Most Resilient, Most Active.
**Files:** `src/engine/leagueAwards.js`,
`src/modes/online/LeagueGameView.jsx`.
**Acceptance:** each Friday a league shows 4 award cards with
named winners.
**Effort:** M. **Owner:** [AUTO]

### 55. The Annual Founder's Letter in Tycoon

**Why now:** Tycoon's year-end ritual. Year-on-year diary.
**Scope:** one-paragraph multi-choice letter the player
"writes" each year to imagined investors. Saved permanently.
Exportable as image.
**Files:** `src/modes/tycoon/YearEndFirmLetter.jsx` (file
exists, finish).
**Acceptance:** year-end of a Tycoon firm prompts a letter
choice, saved to firm history, exportable as PNG.
**Effort:** M. **Owner:** [PAIR]

### 56. NPC character expansion — 20 new NPCs

**Why now:** DATA_PLAN target is 40 NPCs. Currently ~10.
**Scope:** add NPCs for Chicago + New York per DATA_PLAN
section 3. Each: name, vibe blurb, city home, archetype.
**Files:** `src/data/characters.js`.
**Acceptance:** 8 new NPCs in Chicago, 8 in New York, 4
floating recurring. Existing Career runs surface them in
events.
**Effort:** M. **Owner:** [AUTO]

### 57. Event template expansion — 25 new events

**Why now:** DATA_PLAN target is 80. Currently ~30.
**Scope:** weather (10) + corporate (15) events per DATA_PLAN
section 7.
**Files:** `src/engine/events.js` (or new
`src/engine/eventTemplates/weather.js`,
`src/engine/eventTemplates/corporate.js`).
**Acceptance:** 25 new event templates fire in playtest.
Engine picks weighted by city + commodity context.
**Effort:** L. **Owner:** [AUTO]

### 58. News template expansion — 30 new templates

**Why now:** CommodTimes needs 100 templates to feel like a
real paper. Currently ~30.
**Scope:** energy (10) + metals (10) + grains/softs (5) +
macro (5) new templates per DATA_PLAN section 5.
**Files:** new `src/engine/newsTemplates/energy.js`,
`src/engine/newsTemplates/metals.js`,
`src/engine/newsTemplates/grains.js`,
`src/engine/newsTemplates/macro.js`. Wire into
`src/engine/commodTimes.js`.
**Acceptance:** 30 new news templates render correctly in
CommodTimes with slot-filled data.
**Effort:** L. **Owner:** [PAIR] (human reviews tone)

### 59. Achievement expansion — 20 new achievements

**Why now:** DATA_PLAN target is 50 new. Lighter pass.
**Scope:** trade quality (8) + risk discipline (6) +
career milestones (6) per DATA_PLAN section 6.
**Files:** `src/engine/achievements.js`.
**Acceptance:** 20 new achievements unlock correctly in
playtest. Each generates a shareable card.
**Effort:** M. **Owner:** [AUTO]

### 60. Smoke tests in CI — 5 core flows

**Why now:** regressions need to break builds.
**Scope:** Playwright on: sign-up, first trade, league
create, league join, mode switch.
**Files:** `tests/smoke/*.spec.ts` (new),
`.github/workflows/test.yml` (new),
`playwright.config.ts` (new).
**Acceptance:** any regression in the 5 flows breaks the CI
build.
**Effort:** L. **Owner:** [PAIR]

### 61. Unit tests on engine pure functions

**Why now:** `engine/` is pure logic, the easiest to test, and
the most consequential to break.
**Scope:** unit tests on `prices.js` (step, generate),
`brief.js` (extract signal), `achievements.js` (evaluate),
`missions.js` (selection), `traderTier.js` (compute).
**Files:** `tests/engine/*.test.js` (new),
`vitest.config.js` (new).
**Acceptance:** 50+ unit tests passing in CI.
**Effort:** L. **Owner:** [AUTO]

### 62. The Trader Memoir export — Career retirement artifact

**Why now:** the deepest mode has the thinnest payoff. The
memoir is the finale.
**Scope:** generate a 12-page exportable PDF at retirement.
Opening trade, biggest win, biggest blow-up, MD letters, era
backdrop, named rivals, exit reflection.
**Files:** `src/engine/memoir.js` (new),
`src/components/RetirementScreen.jsx` (extend with export
button).
**Acceptance:** retiring a Career generates a downloadable
12-page PDF.
**Effort:** XL. **Owner:** [PAIR]

### 63. CI/CD — deploy preview on PR, main on merge

**Why now:** manual git pushes don't scale beyond the
operator.
**Scope:** GitHub Actions. Vercel or Netlify host. Preview
URL on PR. Auto-deploy main on merge.
**Files:** `.github/workflows/deploy.yml` (new),
`vercel.json` or `netlify.toml` (new).
**Acceptance:** opening a PR generates a preview URL.
Merging to main triggers a prod deploy.
**Effort:** M. **Owner:** [HUMAN] (account setup + secrets)

### 64. Database backup discipline — point-in-time recovery on

**Why now:** prod data exists now (real leagues + members).
**Scope:** enable Supabase PITR on the prod project. Document
the recovery procedure.
**Files:** `docs/OPS.md` (new — recovery + ops runbook).
**Acceptance:** PITR enabled in Supabase dashboard. Recovery
runbook written.
**Effort:** XS. **Owner:** [HUMAN]

### 65. The Sunday Power Rankings — auto-render in Online

**Why now:** Feature #2 from FEATURES.md. Engine exists.
**Scope:** every Sunday at 7pm UK, render a 200-word
Power Rankings post per active league. FT-commentator voice.
Image-exportable.
**Files:** `src/engine/powerRankings.js` (already exists),
`src/modes/online/LeagueGameView.jsx`,
`src/modes/online/PowerRankingsCard.jsx` (new).
**Acceptance:** every active league shows a Sunday Power
Rankings card with top 3, biggest mover, biggest blow-up,
role MVPs.
**Effort:** M. **Owner:** [PAIR]

### 66. The Catalyst Calendar — pinned items

**Why now:** Feature #1 from FEATURES.md. Today the calendar is
read-only.
**Scope:** allow the player to pin one catalyst to "I'm
watching this". Gets a notification card in tomorrow's
morning brief the day it fires.
**Files:** `src/components/CatalystCalendar.jsx`,
`src/state/store.jsx` (add `pinnedCatalystId` state).
**Acceptance:** pinning OPEC on Tuesday surfaces a "OPEC fires
today" card in Wednesday's brief.
**Effort:** S. **Owner:** [AUTO]

### 67. The Society Page — weekly auto-profile

**Why now:** Feature #6 from FEATURES.md. Engine exists.
**Scope:** one profile per week per active player when they
hit a milestone. Six templates (comeback, hot streak, blowup,
contrarian win, rookie standout, retiring legend).
**Files:** `src/engine/societyPage.js` (already exists),
`src/components/CommodTimes.jsx`.
**Acceptance:** a Career player who hit a milestone last week
sees a 200-word profile in this week's CommodTimes.
**Effort:** M. **Owner:** [PAIR] (human reviews template tone)

### 68. Mid-Season Shock Events — host vote UI

**Why now:** Feature #7 from FEATURES.md. Engine exists,
voting UI doesn't.
**Scope:** at league midpoint, the host gets a vote UI with 3
shock options. League members vote. Majority shock fires
next day for all members.
**Files:** `src/modes/online/MidSeasonShockVote.jsx` (new),
`src/engine/leagueShocks.js`.
**Acceptance:** 14-day league's day-7 surfaces a vote screen
for the host; vote tallied; shock fires day 8.
**Effort:** M. **Owner:** [AUTO]

### 69. Historical Replay Competitions wired

**Why now:** Feature #8 from FEATURES.md. The
`HistoricalScenarioScreen` exists; wire it as a Featured
Competition format.
**Scope:** 3 historical scenarios (Oct 2008, Mar 2020, Mar
2022) become Featured Competition seeds. 5-day window. Real
price data. Period headlines.
**Files:** `supabase/migrations/004_historical_seeds.sql`
(new), pulls from `src/data/historicalScenarios.js`.
**Acceptance:** Featured Competitions surfaces 3 historical
scenarios as joinable competitions.
**Effort:** M. **Owner:** [PAIR]

### 70. Legacy Traders surface — guaranteed appearance by Day 5

**Why now:** the single best narrative mechanic, currently
hidden.
**Scope:** promote `src/engine/legacyTraders.js` from rare
roll to guaranteed appearance by Day 5 of every Career run.
3 ways: news mention, bar encounter, headhunter offer.
**Files:** `src/engine/legacyTraders.js`,
`src/state/store.jsx` (force-roll by Day 5).
**Acceptance:** every Career run has at least one legacy
trader appearance by Day 5.
**Effort:** M. **Owner:** [AUTO]

### 71. The Trader Tier prominence on profile

**Why now:** Feature #10 from FEATURES.md. Decouples Online
mode from the Career rank ladder.
**Scope:** Trader Tier badge on every player profile, every
shared card. Drop the in-Online rank ladder from
LeagueLeaderboard (members ranked only by equity).
**Files:** `src/components/shared/TraderTierBadge.jsx`
(already exists), `src/modes/online/LeagueLeaderboard.jsx`,
`src/components/ShareableMoment.jsx`.
**Acceptance:** every player profile + shared card shows
Trader Tier. League leaderboards show only equity rank.
**Effort:** M. **Owner:** [AUTO]

### 72. Public Beta gate — Exeter CTS invite-only

**Why now:** controlled rollout to ~200 society members.
**Scope:** add an invite-code field at sign-up. Codes
distributed via the society Discord. Limit total active
users to 200.
**Files:** `src/components/auth/AuthScreen.jsx`,
`supabase/migrations/005_invite_codes.sql`.
**Acceptance:** sign-up requires an invite code. Operator
distributes 200 codes via society Discord.
**Effort:** M. **Owner:** [PAIR]

### 73. PostHog dashboard for the operator

**Why now:** need to know what users do to optimize.
**Scope:** dashboard with: DAU, session length, time-to-first-
trade, mode-switch frequency, league join rate, share card
generation rate, day-2 retention.
**Files:** PostHog config (no code).
**Acceptance:** operator can load a single PostHog dashboard
URL and see all 7 metrics.
**Effort:** S. **Owner:** [HUMAN]

### 74. Public Beta acceptance test

**Why now:** Milestone B acceptance bar.
**Scope:** ~50 Exeter society members through the product for
2 weeks. Track day-2 retention, average session length,
which mode is the "Wordle."
**Files:** N/A — operator activity.
**Acceptance:** 50% day-2 retention, 6+ min average session,
one mode is the daily ritual for >30% of players.
**Effort:** XL (human time). **Owner:** [HUMAN]

---

## Next up — Milestone C (v1.0 Launch, months 4-6)

The "worth telling people about" milestone. App Store presence.
Marketing site. Content depth. End-game arcs.

### 75. Capacitor wrapper — iOS + Android scaffolds

**Why now:** App Store presence requires native wrapper.
Defended in LAUNCH_PLAN.md section 8.
**Scope:** Capacitor setup. iOS Xcode project. Android Gradle
project. `capacitor.config.ts`. Build pipeline.
**Files:** `ios/` (new), `android/` (new),
`capacitor.config.ts` (new), `package.json` (add Capacitor
deps).
**Acceptance:** `npx cap run ios` opens the app in Xcode
simulator. `npx cap run android` opens in Android emulator.
**Effort:** L. **Owner:** [HUMAN]

### 76. Native push notifications via Capacitor

**Why now:** reliable iOS push (PWA push on iOS is patchy).
**Scope:** `@capacitor/push-notifications`. APNs token
registration on first launch. Hook into the existing
notification queue from Milestone B.
**Files:** `src/utils/push.js` (extend),
`ios/App/App/AppDelegate.swift`.
**Acceptance:** native iOS app receives push notifications
from the existing Supabase notification queue.
**Effort:** M. **Owner:** [PAIR]

### 77. Native haptics via Capacitor

**Why now:** native polish dimension.
**Scope:** `@capacitor/haptics`. Wire to every CTA tap,
promotion, trade close.
**Files:** `src/utils/useHaptics.js` (new), wire into
`MainMenu.jsx`, `CompetitionDesk.jsx`, `DailyDesk.jsx`,
`PromotionCinematic.jsx`.
**Acceptance:** tapping a primary button on iOS produces a
light haptic. Closing a +5% trade produces a heavy haptic.
**Effort:** M. **Owner:** [AUTO]

### 78. Marketing site at comodex.app

**Why now:** new visitors land on a marketing site, not the
app.
**Scope:** static Vite site using the design tokens. Pages:
home, modes, society, FAQ. App lives at `comodex.app/play`.
**Files:** `marketing/` (new folder).
**Acceptance:** comodex.app shows a marketing page. /play
loads the app.
**Effort:** XL. **Owner:** [PAIR]

### 79. App Store listing assets

**Why now:** App Store submission requires assets.
**Scope:** 6 screenshots, app preview video, icon variants,
description copy, keywords, category. Per LAUNCH_PLAN section
8.
**Files:** `app-store/` (new) with all asset variants.
**Acceptance:** App Store Connect listing ready for
submission.
**Effort:** L. **Owner:** [HUMAN]

### 80. App Store + Play Store submissions

**Why now:** the goal of Milestone C.
**Scope:** submit to App Store Connect + Google Play Console.
Respond to review feedback.
**Files:** N/A.
**Acceptance:** apps live on both stores.
**Effort:** L. **Owner:** [HUMAN]

### 81. DailyLoop v1 → v2 full migration

**Why now:** DailyDesk v2 has been proven on new saves through
Milestone B. Time to retire v1.
**Scope:** all existing saves migrate to DailyDesk v2.
`src/components/DailyLoop.jsx` deleted. The 1,833-line file
goes away.
**Files:** `src/components/DailyLoop.jsx` (deleted),
`src/state/store.jsx` (migration script).
**Acceptance:** build clean without DailyLoop.jsx. All
existing saves load correctly in v2.
**Effort:** L. **Owner:** [PAIR]

### 82. Geographic expansion in Tycoon

**Why now:** the 10 cities never appear in Tycoon. Single
biggest unused lever.
**Scope:** open offices in cities. Each unlocks a commodity
complex + a local rival + a regional press cycle.
**Files:** `src/modes/tycoon/OfficeMap.jsx` (file exists,
deepen), `src/engine/firmEngine.js`.
**Acceptance:** opening a Geneva office unlocks 5 new
commodities + a new rival firm + Geneva-themed events.
**Effort:** XL. **Owner:** [PAIR]

### 83. Year-End Awards Night in Tycoon

**Why now:** annual cinematic. Risk-Adjusted, Up-and-Comer,
Maverick, Lifetime.
**Scope:** annual scene at year-end. Win or watch a rival win.
4 categories, named rivals.
**Files:** `src/modes/tycoon/AwardsNight.jsx` (new),
`src/engine/firmEngine.js` (trigger at year end).
**Acceptance:** year 1 of a Tycoon firm plays an Awards Night
cinematic with named rivals + 4 categories.
**Effort:** L. **Owner:** [PAIR]

### 84. Multi-year time-skip at major promotions

**Why now:** Career compresses into decades, the way the genre
wants it to.
**Scope:** at a major promotion (Senior, VP, Partner), offer
"skip three years" with a generated newspaper recap.
**Files:** `src/components/TimeSkipScreen.jsx` (new),
`src/state/store.jsx` (skip handler).
**Acceptance:** Senior promotion offers a time-skip option;
choosing it advances 3 years with a recap.
**Effort:** M. **Owner:** [PAIR]

### 85. Named recurring rival across the run

**Why now:** the abstract RivalLeaderboard is not a character.
**Scope:** pick one NPC as the player's career rival.
References them in news, appearance at meetings, profile in
CommodTimes when they beat you.
**Files:** `src/components/LegacyRival.jsx` (file exists,
deepen), `src/state/store.jsx`.
**Acceptance:** every Career run has a named rival who appears
3+ times in the run's news + events.
**Effort:** M. **Owner:** [AUTO]

### 86. The Mentor Tree — choose a junior at retirement

**Why now:** retirement matters. Your next run references them.
**Scope:** at retirement, pick a junior from your cohort to
inherit your style. Your next Career references them.
**Files:** `src/engine/legacyTraders.js`,
`src/components/RetirementScreen.jsx`.
**Acceptance:** retiring with a Mentor pick produces that
named character in the next Career's news.
**Effort:** M. **Owner:** [AUTO]

### 87. 30 commodities all have character

**Why now:** the data is in `engine/commodities.js`, the
personality is missing.
**Scope:** 100-word personality + 3 driver tags per commodity.
Surfaced in `CommodityDossier.jsx` + brief generation.
**Files:** `src/engine/commodities.js`,
`src/components/CommodityDossier.jsx`.
**Acceptance:** each commodity has a personality paragraph
viewable from the markets page.
**Effort:** L. **Owner:** [AUTO]

### 88. 40 NPCs full roster per DATA_PLAN

**Why now:** the social texture of cities depends on it.
Currently ~20 NPCs.
**Scope:** add the remaining 20 NPCs per DATA_PLAN section 3.
Each has city, role, vibe, archetype.
**Files:** `src/data/characters.js`.
**Acceptance:** 40 NPCs in characters.js. Engine surfaces
city-appropriate NPC in every relevant event.
**Effort:** L. **Owner:** [AUTO]

### 89. 80 event templates full per DATA_PLAN

**Why now:** events drive every catalyst. Currently ~55.
**Scope:** add geopolitical (20), market structure (10),
society (5) per DATA_PLAN section 7.
**Files:** `src/engine/eventTemplates/geopolitical.js`,
`src/engine/eventTemplates/marketStructure.js`,
`src/engine/eventTemplates/society.js`.
**Acceptance:** 80 templates in playtest. Engine picks
contextually.
**Effort:** L. **Owner:** [AUTO]

### 90. 100 news templates per DATA_PLAN

**Why now:** CommodTimes feels like a real paper at 100+.
**Scope:** add the remaining 40 templates per DATA_PLAN
section 5.
**Files:** `src/engine/newsTemplates/*.js`.
**Acceptance:** 100 templates rendering correctly.
**Effort:** XL. **Owner:** [PAIR] (human reviews tone)

### 91. 18 historical scenarios per DATA_PLAN

**Why now:** Featured Competitions seeds for variety.
**Scope:** add 15 more historical scenarios per DATA_PLAN
section 4. Each: real price data, period headlines, 5-8 day
window.
**Files:** `src/data/historicalScenarios.js`.
**Acceptance:** 18 historical scenarios joinable as Featured
Competitions.
**Effort:** XL. **Owner:** [PAIR] (research-intensive)

### 92. 50 new achievements per DATA_PLAN

**Why now:** lifetime depth + share card variety.
**Scope:** remaining 30 achievements per DATA_PLAN section 6.
**Files:** `src/engine/achievements.js`.
**Acceptance:** 50+ achievements total. Each generates a
shareable card.
**Effort:** L. **Owner:** [AUTO]

### 93. Three Daily Mission templates per day

**Why now:** choose-your-daily increases engagement.
**Scope:** generate 3 missions per day; player picks one to
attempt.
**Files:** `src/engine/missions.js`,
`src/components/DailyMission.jsx`.
**Acceptance:** main menu shows 3 mission options; picking
one logs it.
**Effort:** M. **Owner:** [AUTO]

### 94. In-app friend invite via magic link

**Why now:** the recruitment loop.
**Scope:** "Send your friend a magic link to join COmodex +
auto-add them to your league." Supabase auth invite + a
custom claim that adds to a league on first sign-in.
**Files:** `src/utils/inviteFriend.js` (new),
`supabase/functions/invite/index.ts` (new).
**Acceptance:** sending a friend an invite link auto-joins
them to the originating league on sign-up.
**Effort:** L. **Owner:** [PAIR]

### 95. Performance budget — main bundle < 300kB

**Why now:** Top 5 finance apps ship initial JS < 200kB.
We're at 896kB.
**Scope:** decompose `state/store.jsx` (3,796 lines) into
action-typed slices. Tree-shake. Audit deps (`recharts` is
366kB alone — consider a thin replacement for hot path).
**Files:** `src/state/store/*.js` (new slices),
`src/state/store.jsx` (reorganized).
**Acceptance:** main bundle < 300kB gzipped.
**Effort:** XL. **Owner:** [PAIR]

### 96. Accessibility audit + fixes — WCAG AA

**Why now:** App Store rejection risk + ethical baseline.
**Scope:** keyboard nav on every modal. ARIA labels on every
chart. Contrast audit. Screen reader test on top 5 surfaces.
**Files:** every component touched by the audit.
**Acceptance:** automated axe audit shows zero critical
issues. Manual screen reader test passes on MainMenu, Career
Hub, Online landing, LeagueGameView, CompetitionDesk.
**Effort:** L. **Owner:** [PAIR]

### 97. Localization scaffolding

**Why now:** v1.1 will need it. Extract strings now to avoid
a refactor later.
**Scope:** install `i18next-react`. Extract every user-facing
string to `src/locales/en.json`. Components consume via
`t()`.
**Files:** `src/locales/en.json` (new),
`src/i18n.js` (new), every component (mechanical replacement).
**Acceptance:** zero hardcoded user-facing strings outside
locale files. App renders identically with `i18n.init()`.
**Effort:** XL. **Owner:** [AUTO]

### 98. Low-end phone performance audit

**Why now:** Top 5 finance apps run on iPhone SE (2020) +
Samsung A22.
**Scope:** profile on real devices. Frame-rate audit on
charts + leaderboard realtime. Fix any <60fps offenders.
**Files:** TBD per profiling.
**Acceptance:** 60fps on iPhone SE 2020 + Samsung A22 on
top 5 surfaces.
**Effort:** L. **Owner:** [PAIR]

### 99. The Annual Society Cup — Exeter year-end ceremony

**Why now:** the year-end ritual that anchors the product.
**Scope:** in-app countdown to the year-end. Permanent
profile badge for the winner. Society Page write-up. The big
prize.
**Files:** `src/engine/societyCup.js` (new),
`src/components/SocietyCup.jsx` (new).
**Acceptance:** year-end shows a countdown widget. Winner
gets a permanent badge.
**Effort:** L. **Owner:** [PAIR]

### 100. Inter-society Cup mode

**Why now:** the moat extends to other UK trading societies.
**Scope:** a Featured Competition variant open to multiple
universities. LSE, Oxford, Imperial, Warwick.
**Files:** `supabase/migrations/006_inter_society.sql`,
`src/modes/online/InterSocietyCup.jsx` (new).
**Acceptance:** a multi-society Featured Competition runs
with members from 4+ universities visible by university tag.
**Effort:** XL. **Owner:** [HUMAN]

### 101. Launch announcement on r/finance + HN

**Why now:** the go-public moment.
**Scope:** write a Reddit r/finance post + Hacker News Show
HN post. Time for a Tuesday morning UK launch.
**Files:** `docs/LAUNCH_POST.md`.
**Acceptance:** posts go live. Operator monitors comments
for 48 hours.
**Effort:** M. **Owner:** [HUMAN]

### 102. The Final Hour — last 24 hours of every league season

**Why now:** Suggestion #18 from CRITIC_PASS Leagues.
**Scope:** in the final 24 hours, each member gets one
5x-leverage final trade. The most-watched moment.
**Files:** `src/modes/online/LeagueGameView.jsx`,
`src/engine/leagueShocks.js`.
**Acceptance:** final 24 hours shows a "Final Hour" surface
with a 5x leverage CTA.
**Effort:** M. **Owner:** [AUTO]

### 103. The Trophy Room per league

**Why now:** Suggestion #12 from CRITIC_PASS. Past champions
visible.
**Scope:** every league has a permanent room of past
champions. Engraved stat. Visible to all members.
**Files:** `src/modes/online/TrophyRoom.jsx` (new),
`supabase/migrations/007_trophy_room.sql`.
**Acceptance:** a season-2 league shows a Trophy Room with
season-1 winner.
**Effort:** M. **Owner:** [AUTO]

### 104. The Founder's Burnout meter in Tycoon

**Why now:** Suggestion #16 from CRITIC_PASS Tycoon.
**Scope:** real exhaustion stat. Sabbatical years available.
**Files:** `src/engine/firmEngine.js`,
`src/modes/tycoon/BurnoutMeter.jsx` (new).
**Acceptance:** Tycoon shows a burnout meter; sabbatical
year option appears when meter > 80%.
**Effort:** M. **Owner:** [AUTO]

### 105. Career Epithets per CRITIC_PASS

**Why now:** every 10 achievements unlocks a moniker.
**Scope:** "The Copper King", "The Weather Trader", "The
Ice Hand". Worn on profile + used in CommodTimes copy.
**Files:** `src/engine/achievements.js`,
`src/engine/commodTimes.js`.
**Acceptance:** every 10 achievements unlocks a named
epithet visible on profile.
**Effort:** M. **Owner:** [AUTO]

### 106. The "Trade I Should Have Done" Sunday card

**Why now:** Suggestion #17 from CRITIC_PASS Career.
**Scope:** every Sunday a short card surfaces one trade you
didn't take that would have paid. Sunday Times tone.
**Files:** `src/components/SundayCard.jsx` (new),
`src/engine/missions.js` (extend with what-if generator).
**Acceptance:** Sunday day-close shows a "Trade you missed"
card.
**Effort:** M. **Owner:** [PAIR]

### 107. Trade obituaries in CommodTimes

**Why now:** Suggestion #18 from CRITIC_PASS Career. Dark
humour is content.
**Scope:** when a position blows up, CommodTimes writes a
two-line obituary.
**Files:** `src/engine/commodTimes.js`,
`src/engine/newsTemplates/obituaries.js` (new).
**Acceptance:** a -10% trade close triggers an obituary
article.
**Effort:** S. **Owner:** [AUTO]

### 108. The 90-second Friday paper, just for you

**Why now:** Suggestion #19 from CRITIC_PASS Career.
**Scope:** a one-page Friday CommodTimes profile, your
week in voice, exportable as image.
**Files:** `src/components/PersonalPaper.jsx` (new),
`src/engine/commodTimes.js`.
**Acceptance:** Friday day-close in Career shows a personal
paper export.
**Effort:** M. **Owner:** [PAIR]

### 109. The Monday Lockbox in Online leagues

**Why now:** Suggestion #1 from CRITIC_PASS Leagues. Public
commitment changes the friend group's incentives.
**Scope:** every Monday, members commit one public Trade of
the Week. Locked. Friday reveal includes a Best Lockbox Call
award.
**Files:** `src/modes/online/LockboxCard.jsx` (new),
`src/engine/leagueAwards.js`.
**Acceptance:** Monday surfaces a Lockbox card; Friday
reveal includes the award.
**Effort:** M. **Owner:** [AUTO]

### 110. The Side Bet in Online leagues

**Why now:** Suggestion #9 from CRITIC_PASS Leagues. Two
members wager a cosmetic.
**Scope:** two members can wager a cosmetic on a directional
call. Side bets log permanently in league history.
**Files:** `src/modes/online/SideBet.jsx` (new),
`supabase/migrations/008_side_bets.sql`.
**Acceptance:** two members in a league can initiate + resolve
a side bet.
**Effort:** L. **Owner:** [PAIR]

### 111. The Open Champion — annual highest cumulative

**Why now:** Suggestion #19 from CRITIC_PASS Competitions.
**Scope:** highest cumulative Featured Competition performer
gets named Open Champion of COmodex. Permanent profile badge
+ society page write-up.
**Files:** `src/engine/openChampion.js` (new),
`src/components/shared/TraderTierBadge.jsx`.
**Acceptance:** at year-end, the highest cumulative scorer
gets the Open Champion badge.
**Effort:** M. **Owner:** [AUTO]

### 112. Personal Streaks per Competition format

**Why now:** Suggestion #13 from CRITIC_PASS Competitions.
**Scope:** entered 4 weeks running = "Steady Hand". Top
quartile 3x = "Hot Streak". No penalty for breaks.
**Files:** `src/modes/competitions/competitionMeta.js`
(extend), `src/components/shared/TraderTierBadge.jsx`.
**Acceptance:** entering 4 weekly Featured Competitions
unlocks "Steady Hand" badge.
**Effort:** M. **Owner:** [AUTO]

### 113. The Comp Encyclopaedia per player

**Why now:** Suggestion #17 from CRITIC_PASS Competitions.
The personal diary.
**Scope:** permanent gallery of every Featured Comp the
player entered: format, scenario, finish, one-line take.
**Files:** `src/components/CompEncyclopedia.jsx` (new),
`src/modes/competitions/competitionMeta.js`.
**Acceptance:** profile page shows a Comp Encyclopaedia
section with all past entries.
**Effort:** M. **Owner:** [AUTO]

### 114. The Curator Slot — society senior picks weekly format

**Why now:** Suggestion #20 from CRITIC_PASS Competitions.
The society runs the mode.
**Scope:** each Sunday, a different society senior picks
the next week's Featured Competition format + scenario.
Curator's name attached.
**Files:** `src/modes/online/FeaturedCompetitions.jsx`,
`supabase/migrations/009_curator_picks.sql`.
**Acceptance:** Featured Competitions shows the curator's
name per weekly contest.
**Effort:** M. **Owner:** [HUMAN] (society coordination)

### 115. Trader Personality Conflicts in Tycoon

**Why now:** Suggestion #8 from CRITIC_PASS Tycoon. Hires
have temperaments.
**Scope:** hire a star, alienate the rest. Fire the alpha,
their second-best quits in solidarity.
**Files:** `src/engine/firmEngine.js`,
`src/data/traderPool.js`.
**Acceptance:** firing a senior trader prompts a "their
second quits" event.
**Effort:** M. **Owner:** [AUTO]

### 116. Rival firms with running histories

**Why now:** Suggestion #6 from CRITIC_PASS Tycoon.
**Scope:** RivalLeaderboard rivals develop. They expand,
hire, blow up, win awards.
**Files:** `src/engine/rivals.js`,
`src/components/RivalLeaderboard.jsx`,
`src/data/rivalFirms.js`.
**Acceptance:** rivals show news events about their
expansions / blow-ups in CommodTimes.
**Effort:** L. **Owner:** [AUTO]

### 117. The Industry Scandal Year in Tycoon

**Why now:** Suggestion #7 from CRITIC_PASS Tycoon.
**Scope:** once a year a rival firm blows up publicly.
Ignore, poach their team, buy their book, short their
flagship trade.
**Files:** `src/engine/firmEngine.js`,
`src/modes/tycoon/IndustryScandal.jsx` (new).
**Acceptance:** year 2+ of a Tycoon firm fires an Industry
Scandal card with 4 action options.
**Effort:** M. **Owner:** [AUTO]

### 118. Founder Traits with teeth in Tycoon

**Why now:** Suggestion #3 from CRITIC_PASS Tycoon.
Constraints make runs distinct.
**Scope:** pick one trait at founding that disables a
system. "I don't hire Etonians" — Henry Pemberton blacklisted.
"I don't trade China" — Shanghai shut.
**Files:** `src/modes/tycoon/FoundingCinematic.jsx`,
`src/engine/firmEngine.js`.
**Acceptance:** picking a constraint trait visibly disables
the constrained system across the firm's life.
**Effort:** M. **Owner:** [AUTO]

### 119. Office layout that progresses in Career

**Why now:** Suggestion #12 from CRITIC_PASS Career. Felt
spatial reward.
**Scope:** seat moves as player ranks. Corner-of-floor intern,
near-window senior, corner-office partner.
**Files:** `src/components/DeskCharacters.jsx`,
`src/data/officeCatalog.js` (extend).
**Acceptance:** rank-up changes the visible seat position.
**Effort:** M. **Owner:** [PAIR]

### 120. MD Trust meter that gates real things

**Why now:** Suggestion #14 from CRITIC_PASS Career. MD
interactions are flavor today.
**Scope:** trust meter per MD. High trust unlocks bigger book
size, off-piste mandates. Low trust triggers limit cuts.
**Files:** `src/engine/mdLimits.js`,
`src/state/store.jsx` (track MD trust per save).
**Acceptance:** high MD trust unlocks a +20% position size
cap. Low trust triggers a watchlist event.
**Effort:** M. **Owner:** [AUTO]

### 121. Whisper rumours that lie

**Why now:** Suggestion #11 from CRITIC_PASS Career. Rumour
Mill is decorative today.
**Scope:** NPC tells you "Saudi cuts Tuesday." 70% true, 30%
wrong. Source credibility tracked.
**Files:** `src/engine/rumours.js` (or extend
`src/data/rumours.js`),
`src/components/RumourMill.jsx`.
**Acceptance:** acting on a false rumour produces a real loss.
Source credibility decays after being wrong.
**Effort:** M. **Owner:** [AUTO]

### 122. The Black Book that does something

**Why now:** Suggestion #9 from CRITIC_PASS Career.
**Scope:** NPCs you've burned won't pass you tips. Loyalties
unlock cheaper brokerage. Secrets unlock trade pre-warning.
**Files:** `src/components/BlackBookModal.jsx`,
`src/engine/consequences.js`.
**Acceptance:** burning an NPC in a situation card removes
their tips for the remainder of the run.
**Effort:** L. **Owner:** [AUTO]

### 123. Mid-run Era shifts in Career

**Why now:** Suggestion #10 from CRITIC_PASS Career. Eras pick
at start today.
**Scope:** one era can shift mid-run. "Stagflation begins in
year three." "The green decade ends."
**Files:** `src/data/eras.js`,
`src/state/store.jsx` (era-shift handler).
**Acceptance:** ~5% of Career runs experience a mid-run era
shift with new event weighting.
**Effort:** M. **Owner:** [AUTO]

### 124. The Cold Call

**Why now:** Suggestion #5 from CRITIC_PASS Career. The "do I
trust this" mechanic.
**Scope:** random mornings, an anonymous caller gives you a
market tip. Source unknown. Real or trap.
**Files:** `src/components/ColdCall.jsx` (new),
`src/data/coldCalls.js` (new).
**Acceptance:** ~3% of mornings fire a cold call with a
trust/distrust binary.
**Effort:** M. **Owner:** [AUTO]

### 125. The Pairs Draft format for Featured Competitions

**Why now:** Suggestion #3 from CRITIC_PASS Competitions.
Scarcity as skill.
**Scope:** pre-comp draft. 4 commodities revealed. Player
picks 2 to trade for the week.
**Files:** `src/modes/online/PairsDraft.jsx` (new),
new format in
`src/modes/competitions/scenarios/index.js`.
**Acceptance:** a Pairs Draft Featured Competition draws
players + completes a week.
**Effort:** M. **Owner:** [AUTO]

### 126. The Volatility Cup format

**Why now:** Suggestion #4 from CRITIC_PASS Competitions.
Score is Sharpe ratio.
**Scope:** competition scored by Sharpe, not equity.
**Files:** new format in
`src/modes/competitions/scenarios/index.js`.
**Acceptance:** a Volatility Cup runs, sorted by Sharpe at
end.
**Effort:** S. **Owner:** [AUTO]

### 127. The Drawdown Cup format

**Why now:** Suggestion #5 from CRITIC_PASS Competitions.
Defensive trading.
**Scope:** sorted ascending by peak-to-trough drawdown,
minimum return to qualify.
**Files:** new format in
`src/modes/competitions/scenarios/index.js`.
**Acceptance:** a Drawdown Cup runs, sorted by drawdown +
qualifier filter.
**Effort:** S. **Owner:** [AUTO]

### 128. The Bracket Tournament format

**Why now:** Suggestion #7 from CRITIC_PASS Competitions.
March Madness.
**Scope:** 16 players seeded into head-to-head P&L races
across 4 days. Single elimination.
**Files:** new format + bracket UI in
`src/modes/online/BracketTournament.jsx`.
**Acceptance:** a Bracket Tournament fires with 16 seeded
players, single-elimination through to a final.
**Effort:** L. **Owner:** [AUTO]

### 129. The Mirror Match format

**Why now:** Suggestion #11 from CRITIC_PASS Competitions.
**Scope:** everyone trades the same scenario; at end,
paired with the player who picked the opposite direction.
**Files:** new format in
`src/modes/competitions/scenarios/index.js`.
**Acceptance:** a Mirror Match completes with paired
scoring.
**Effort:** M. **Owner:** [AUTO]

### 130. The Mulligan in Competitions

**Why now:** Suggestion #15 from CRITIC_PASS Competitions.
Tactical late-comp decision.
**Scope:** once per comp, rewind the last 24 hours. Positions
held, prices reset.
**Files:** `src/modes/competitions/competitionState.js`,
new `src/components/MulliganButton.jsx`.
**Acceptance:** a Mulligan can be invoked once per comp; state
correctly rewinds.
**Effort:** L. **Owner:** [PAIR]

### 131. Co-op Format in Competitions

**Why now:** Suggestion #18 from CRITIC_PASS Competitions.
Forced trust.
**Scope:** two players link up at draft, share one $50k pot,
split P&L.
**Files:** new format in
`src/modes/competitions/scenarios/index.js`,
`supabase/migrations/010_coop_competitions.sql`.
**Acceptance:** a co-op competition runs with 2-player
teams, shared P&L.
**Effort:** L. **Owner:** [PAIR]

### 132. PostHog A/B test on first-trade tutorial

**Why now:** the highest-leverage UX is also the most worth
optimising.
**Scope:** 3 versions of FirstTradeTutorial. PostHog
experiment. Best one wins.
**Files:** `src/components/FirstTradeTutorial.jsx`,
PostHog config.
**Acceptance:** 3-week experiment runs; winning variant
ships.
**Effort:** M. **Owner:** [PAIR]

### 133. Launch acceptance test — fintech-curious uni student

**Why now:** Milestone C acceptance bar.
**Scope:** 10 random fintech-curious uni students who've
never heard of COmodex land on it. Track: first-trade time,
day-2 retention, share rate, screenshot rate.
**Files:** N/A.
**Acceptance:** 90s to first trade. 50%+ day-2 return.
30%+ produce a shareable screenshot within first week.
**Effort:** XL. **Owner:** [HUMAN]

### 134. Update CYCLE.md with post-Milestone-A workflow

**Why now:** the operator workflow scales differently with
200+ users vs. 5 friends.
**Scope:** document the new cycle: alpha → beta → launch.
Roles per phase.
**Files:** `docs/CYCLE.md`.
**Acceptance:** CYCLE.md reflects the three-milestone
workflow.
**Effort:** S. **Owner:** [HUMAN]

### 135. Quarterly product retrospective

**Why now:** after the v1.0 launch, the team needs a planning
ritual.
**Scope:** doc template + first retrospective.
**Files:** `docs/templates/RETRO.md` (new),
`docs/retros/2026-Q3.md` (new).
**Acceptance:** first quarterly retro happens within 30 days
of v1.0 ship.
**Effort:** S. **Owner:** [HUMAN]

---

## Done

- **2026-05-19 — Online Competitive Mode Phase 5** — in-league
  trading desk + live leaderboard + 5-min real-time market window.
  Merged via `feat/online-phase5` rollup.
- **2026-05-19 — Career Mode refresh + 10-slot cap** — CareerHub
  drops the Compete section, widens to 10 save slots, refreshed
  UI. Merged via `feat/online-phase5` rollup.
- **2026-05-14 — Leagues refactor, Wave 1 (3 PRs)** —
  `leagueCareerKey(leagueId)` helper, LeaguesMode boots to
  LeagueHub, rank badges on My Leagues list.
- **2026-05-14 — `refactor/tycoon-into-modes`** — Tycoon moved
  to `src/modes/tycoon/`. Merged `95fe8a6`.
- **2026-05-14 — `chore/dead-code-audit`** — `docs/DEAD_CODE.md`
  produced. LifestylePanel.jsx deleted. Merged `443c4d4`.
- **2026-05-14 — `leagues-refactor`** — `Competition.jsx` +
  `LeagueHub.jsx` moved into `src/modes/leagues/`. Merged
  `95a6484`.

---

*Updated: 2026-05-19. Maintained by the operator. Source of truth
for planning: `docs/LAUNCH_PLAN.md`.*
