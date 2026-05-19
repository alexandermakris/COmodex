# COmodex — Launch Plan to Top 5 Finance App Store

*Written: 2026-05-19. Author: founding product/engineering lead. This
document is the operating plan from today to v1.0. It supersedes the
"Where I'd ship first" coda in `docs/design/FEATURES.md` and the
"Next up" section of the old `docs/BACKLOG.md`.*

---

## 1. The pitch

**COmodex is a pocket trading desk where the daily ritual is one
five-minute trade, the long arc is a five-year career, and the
heartbeat is the league running underneath it with your friends —
modeled on the precision of Robinhood, the daily compulsion of Wordle,
the long-arc romance of Football Manager, and the literary tone of the
weekend FT.** Every feature must clear that sentence. If it doesn't
deepen the daily ritual, the career arc, the friend-league heartbeat,
or the FT-weekend tone, it is wallpaper.

---

## 2. State of the union

Four modes, four very different states of health. Honest assessment of
each, in priority of urgency.

### 2a. Career — the deep mode that has eaten itself

`src/components/CareerHub.jsx` is in good shape (refreshed
2026-05-15, 10 save slots, refreshed UI, the "Compete" section
correctly stripped). The problem is one level down:
`src/components/DailyLoop.jsx` is **1,833 lines**, imports more than
80 sibling components, and is the single largest piece of code in the
project. The store reducer (`src/state/store.jsx`) has **143 action
types** and is **3,796 lines** of pure logic. That is genuinely
impressive engineering — and a structural liability.

**What works.** The substrate is genuinely rich now. The post-design
shipping wave gave us 30 commodities, eras, themed leagues, daily
missions, an expanded achievement table, a catalyst calendar, NPC
stories, a rumour mill. The first 20 minutes of a Career are now
genuinely good — the brief flows into a situation card flows into an
event card flows into a trade, and there is enough flavor that you
believe you're inside a market.

**What's half-built.** The acts above Senior. The deepest mode in the
product has the thinnest end-game. `RetirementScreen.jsx`,
`AnnualReportScreen.jsx`, `AnnualTradingLetter.jsx` exist but the
felt arc from Senior → VP → Partner is a flat stat-threshold grind.
The `BlackBookModal` is cosmetic. The Mentor's Notebook promises a
system that doesn't compound. `LegacyTradeScreen` shows your retired
self appearing in a new run — that's the single best
narrative mechanic in the codebase, and it's barely visible.

**What's fragile.** DailyLoop.jsx is the maintenance nightmare. Every
change has the chance to cascade through forty unrelated panels.
The `WhatIfReplay`, `ForecastGame`, `HotTake`, `MentorsNotebook`,
`RegulatoryArc`, `FactionPanel`, `PsychologyPanel`, `RumourMill`
shipped as UI in front of engines that are 100-line sketches. The
player perceives this as "a lot of buttons that don't do much."

**What's wrong.** The Career mode has too many surfaces and not
enough loops. The fix is not "build more screens." The fix is
*decompose DailyLoop into 5-6 phase-specific surfaces*, kill ~15
panels that don't earn their keep, and pour the time saved into
**the Act IV / V end-game** (Slay-the-Spire-style forks, the trading
memoir export, multi-year time-skips, the legacy-trader system). The
deepest mode needs the deepest finale. Today it has the flattest.

**Recommendation.** Do not refactor DailyLoop in-place. Build a
**DailyLoop v2 (`DailyDesk.jsx`)** in parallel that ships behind a
flag on a per-save basis. Move new players onto v2 first; once it's
proven, retire v1. This is a 3-month track. Doing it in-place is a
6-month track and will block every other Career improvement.

### 2b. Tycoon — at the beginning of its real life

`src/modes/tycoon/TycoonMode.jsx` is now ~89 lines of clean boot
logic. The mode shipped Founding Cinematic, Office View, LP Letters,
Return Screen, Hire Roster, Rival Leaderboard, Scandal Events,
Year-End Letter. **The mode genuinely opened a second act with the
rivals + scandals merge.** Before that, it was a number that went up.

**What works.** The return-to-firm cinematic flow. The founding
cinematic asking "what kind of firm are you building." Named LPs
(via `LPPanel.jsx` / `LPLetter.jsx`) introduce *relationships* into
what was previously an AUM number. This is the right direction.

**What's half-built.** `OfficeView.jsx` is **1,370 lines** and
`OfficeFloor.jsx` is **1,223 lines** — that's a dashboard, not a
firm. The 10 cities never appear in Tycoon. No strategy slots. No
geographic expansion. No succession. No board meeting cinematics.
The mode has a great first ten minutes (founding) and a great
between-session moment (return) but **the middle of the session is a
spreadsheet inspection**.

**What's fragile.** The hire roster and LP system run on a single
linear AUM-clicker engine (`src/engine/firmEngine.js`). A second-pass
strategist system grafted on (Strategy Slots, Boardroom Cinematic,
Pivot Year) would need an engine refactor that nobody's planned for.

**Recommendation. Keep Tycoon.** The merge that shipped today brought
it to "credibly second-tier in the product." Six weeks of focused
work — strategy slots, geographic expansion, quarterly Boardroom
cinematic — promotes it to "genuinely loved by ~30% of players who
prefer macro to micro." Do not cut it. But do *demote it visibly*:
it is the third door on the main menu, the smallest of the three. It
should not get product-roadmap parity with Career or Online.

### 2c. Online Competitive Mode — bold merge, premature commitment

The merger of Leagues + Competitions into **Online Competitive Mode**
(`src/modes/online/`) is **the right strategic call** — VISION.md
explicitly warned about modes collapsing into each other, and having
two modes that both run on "real-time leaderboard with friends" was
the most blatant collapse. Combining them into one configurator
(every competitive frame is a *league*, sponsored ones are just
public templates) is structurally correct.

**What works.** `OnlineCompetitiveMode.jsx` (120 lines) is clean.
`LeaguesLanding.jsx` (501 lines) does the four-region layout well.
`CreateLeague.jsx` (551 lines) covers commodity set, era, modifiers,
format, duration, scoring, stakes, privacy, twist — and has a
Randomize button. Supabase persistence is real (`supabase/migrations/`
ships two migrations with RLS policies + a real-time leaderboard
channel). `LeagueGameView.jsx` reuses `CompetitionDesk.jsx` and
adds a real leaderboard alongside. This is genuine product progress.

**What's half-built.** The merge shipped *while* the prior Leagues +
Competitions code was still in `src/modes/leagues/` and
`src/modes/competitions/`. The deprecated `LeaguesMode.jsx`,
`CompetitionsMode.jsx`, all the league-themes engine work, the Friday
reveal, the mid-season shocks, the league digests — none of this has
been wired into the new Online flow yet. The new mode is *thinner*
than the modes it replaced, by design (clean slate) and by accident
(features didn't get carried over). Phase 6 of the spec ("migrate
scenarios + delete deprecated files") has not landed.

**What's fragile.** Three things.
1. **The "Phase 5 is shipped" claim hides that real-time
   multiplayer is fragile.** The market window (London 9am-6pm,
   5-min ticks) means leagues only progress during work hours. If
   real friends try to play on Saturday they will see a frozen
   leaderboard. That is on-brand for "real trading" but hostile to
   "this is a game I play with my friends after dinner."
2. **No friend list exists yet.** The whole product hinges on the
   society league being the social heart. Invite codes work, but
   the day-one experience of "find your three Exeter CTS friends
   and start a league" is friction-loaded.
3. **Critical mass.** A league with 3 active members is dead air.
   A league with 25 is a product. We have no acquisition mechanic
   that gets 25 humans into one league. Today the product assumes
   they'll show up.

**What's wrong.** The merge was *correct* but it was shipped too
fast and the carryover work was left undone. Until Phase 6 lands
(scenarios migrated, old code deleted, league-themes engine + Friday
reveal + mid-season shocks ported into the new flow), the new mode
is *less* compelling than the deprecated ones. Players who used the
old Competitions OPEC Week scenario will literally lose access to it.

**Pushback on the spec.** Two things in `ONLINE_COMPETITIVE_SPEC.md`
that I'd push back on:
- **The 3-league cap is wrong for v1.** It's a cargo-cult of
  Football Manager's save cap. FM caps because a save is a 100-hour
  commitment. A COmodex league is at most 90 days of 5-minute
  sessions. Cap at 8, not 3. Make people choose to leave at 8.
- **The "Randomize" button is the front door.** The extensive
  configurator (which the spec calls the default path) is wrong
  for v1. 90% of players, including the trading-curious Exeter
  third-year, want a league in 10 seconds with sensible defaults.
  Hide the configurator behind "Customize" — the spec has it the
  other way around.

**Recommendation.** Phase 6 is the most urgent ship of any kind in
the project. Until it lands, Online Competitive Mode is a regression.

### 2d. Sponsored Competitions — exists in mock, not in fact

`src/modes/online/SponsoredCompetitions.jsx` (251 lines) ships
visible UI for 3 mock sponsors (Bloomberg, IG, ICE) reading from
`mockData.js`. The Supabase `sponsored_templates` table exists in
schema only — no real templates, no cron, no curator tooling, no
real sponsors, no prize plumbing.

**The honest read.** Sponsored Competitions is **busywork until a
real sponsor signs**. The brochure promises it; the build delivers
the appearance of it. It looks finished to the operator and looks
empty to the user. A real Exeter CTS member who clicks into
"Sponsored Competitions" today sees three fake brands and bounces.

**What it should be.** A single weekly **Society Competition**
curated by the Exeter CTS committee, with a *real* committee member's
name attached as curator and a *real* though small prize (£50
society treasury cash + the trophy on the leaderboard for the year).
That is one real competition per week, branded by the society itself,
not by hypothetical corporate sponsors. **The society is the first
sponsor.** Build the surface for them, then expand outward when a
real corporate sponsor materializes.

**Recommendation.** Rename **Sponsored Competitions** to **Featured
Competitions**, seed it from the society committee, remove the three
mock brands, and treat real corporate sponsors as a Milestone C
concern. The technical infrastructure exists; what doesn't is the
content and the content is a human business-development problem.

### 2e. Cross-mode pattern

Three things ring true across all four modes.

1. **The design wave shipped more substrate than the modes have
   consumed.** 30 commodities, 10 cities, themed eras, 50+
   achievements, a catalyst calendar engine — the data is now seven
   times richer than the substrate was three weeks ago. The modes
   haven't caught up. Every mode trades 3 commodities. Every Career
   plays in 1 city. The data is wallpaper until the modes change.

2. **The Online merge has not been mirrored by a Career merge.** The
   right symmetric move is to *also* take the 80 panels in DailyLoop
   and consolidate them into 6 surfaces (the six top-bar slots from
   `docs/design/STRUCTURE.md`). The Online side has been brave; the
   Career side has been timid. They need to match.

3. **The premium fintech tokens (`src/styles/tokens.js`) only ship
   on the Competitions / Online refresh.** Career, Tycoon, and the
   auth screens are still on the old visual style. The product feels
   visually bifurcated. A player who lands on Online and then bounces
   into Career sees two different products.

---

## 3. The "fun" audit

Where the product feels high-tech and fun today; where it feels like
homework, a spreadsheet, or a tech demo. File-referenced so the
operator and the autonomous agent can act on it.

### Where it feels high-tech and fun (~15 wins)

1. The **Online landing page** (`src/modes/online/LeaguesLanding.jsx`)
   — card-based layout, progress bars, color-coded format chips. This
   is the Robinhood/Linear sweet spot. Best surface in the product.
2. **CompetitionDesk's hero chart**
   (`src/modes/competitions/CompetitionDesk.jsx`) — area gradient,
   commodity tab strip, 1W/1M/3M/All toggle, position markers. Tier-1
   trading-app visual quality.
3. **Founding Cinematic** (`src/modes/tycoon/FoundingCinematic.jsx`,
   701 lines) — three screens, slow reveal, real "you are starting
   something" feel. Beats most onboarding flows in fintech.
4. **Return Screen** (`src/modes/tycoon/ReturnScreen.jsx`) — "while
   you were away" cinematic, pending decisions surfaced as cards.
   The single best between-session moment in the product.
5. **MainMenu door cards** (`src/components/MainMenu.jsx`) — gradient
   hover state, accent borders, serif headlines. The right first
   impression.
6. **TradeReplay** (`src/components/TradeReplay.jsx`) — exists, with
   chart animation. The infrastructure is there.
7. **Career Hub save slots** (`src/components/CareerHub.jsx`) — the
   recent refresh nailed the empty-state-as-invitation pattern.
8. **CharacterAvatar** (`src/components/shared/CharacterAvatar.jsx`)
   — generated, consistent, used everywhere.
9. **CommodTimes news engine** (`src/engine/commodTimes.js` +
   `src/components/CommodTimes.jsx`) — when it surfaces a real
   in-game article tied to your trade, it's magic.
10. The **TraderTierBadge**
    (`src/components/shared/TraderTierBadge.jsx`) — the cross-mode
    prestige is genuinely satisfying.
11. **Live leaderboard real-time updates** in Online — when two
    players are trading in the same league and you watch the other's
    equity tick, the product *feels* alive.
12. The **MD letter** moments
    (`src/components/MentorLetter.jsx`) — serif typography,
    second-person address, named MD. Hits the FT-weekend tone the
    Vision doc asked for.
13. **Eras**
    (`src/data/eras.js`) — the macro backdrop tag at the top of the
    chart is a low-cost, high-feel detail.
14. The **PWA install** flow — `public/manifest.json` is complete,
    SW registered, theme color set. Adding to home screen on iOS
    works.
15. **Framer-motion micro-animations on hover** — the spring-y
    `whileHover: { y: -2 }` on cards is everywhere in the refreshed
    surfaces. This is the Apple-Wallet card-lift feel.

### Where it feels like homework / a spreadsheet / a tech demo (~15 losses)

1. **`TopBar.jsx`** lists **30 routes** behind a "More" dropdown
   inside DailyLoop. Six is the limit a brain holds. Thirty is an
   admission the IA is gone.
2. **DailyLoop has eight panels visible before a trade button**
   (rough count from `src/components/DailyLoop.jsx` imports). This
   is exactly the dashboard-disease the critic flagged.
3. The **PlayerProfileSetup** screen
   (`src/components/PlayerProfileSetup.jsx`) is the gate to literally
   everything. Six fields before you've seen a price.
4. **RunSetup** (archetype + modifiers + city) is **the wrong
   screen at the wrong time** (per STRUCTURE.md) — three product
   decisions made before the player has any market context.
5. **CommodityMastery / CorrelationMatrix / PortfolioHeatMap** are
   beautiful empty-state tech demos. New players see "100% Mastery
   on 0 commodities" and bounce.
6. **`OfficeFloor.jsx`** (1,223 lines) is information density without
   information hierarchy. Looks like a Bloomberg Terminal screenshot,
   not a game.
7. The **classroom mode** (`src/components/ClassroomMode.jsx`) ships
   visible in the top-bar — every player sees a "Classroom" tab and
   wonders if they're being graded. This is exactly the "school
   product" risk the Vision doc warned about.
8. **PsychologyPanel** — exists in the top-bar (`psychology` key in
   `TopBar.jsx`). New players see "Psychology" and rightfully
   wonder what corner of fintech they've wandered into.
9. **Sound is used in 2 files** out of ~200 (`DailyLoop.jsx`,
   `TradeCloseFlash.jsx`). The product has an entire `useSound`
   utility with `playProfit`, `playLoss`, `playAlert`,
   `playCareerDefining`, `playEvent`, `playTick` — six sounds, used
   on essentially nothing.
10. **No empty state has a CTA into anything fun.** A player who
    opens "Trades" with no trades sees a blank list. Compare to
    Robinhood's "Tap to make your first trade" carrots.
11. **No celebration moment** for a first promotion that *feels
    like an event*. There's a `RetirementScreen` and a
    `PromotionScreen` but the first promotion (intern → graduate)
    arrives as an overlay, not a moment.
12. **No haptics** anywhere — for a PWA that ships standalone on
    iOS, this is a missed dimension.
13. **No real loading states** — `LoadingScreen.jsx` is a flash of
    text. Linear and Robinhood ship skeleton states with shimmer.
14. The **chart never animates a fresh tick** — `recharts` updates
    instantly. The "watch the price move" feel is the single most
    important visual in the product and it's static.
15. **No swipe gestures on mobile** — the bottom nav exists but
    swipe-between-tabs isn't implemented. iOS users will expect it.

### The 3 biggest "wow moments" the product currently has

1. **The Founding Cinematic** — three-screen reveal that genuinely
   makes you feel like you're starting a firm. `FoundingCinematic.jsx`.
2. **The first MD letter at first promotion** — serif, second-person,
   named character. `MentorLetter.jsx`.
3. **Watching a friend's equity tick on the Online leaderboard in
   real time** — `LeagueLeaderboard.jsx` subscribed to Supabase
   realtime. The first time you see this, you grin.

### The 5 biggest "feels off" moments

1. **First-run flow from sign-in to first trade** — 6 screens, 90
   seconds, all menu work, no market context. The Vision doc calls
   this out and we still haven't fixed it.
2. **DailyLoop on day 80** — Day 80 looks identical to Day 8.
   `src/components/DailyLoop.jsx` is the same layout, the same
   eight cards, the same trade button. The promotion → city move →
   specialization layer never arrives in a felt way.
3. **The TopBar's overflow "..." dropdown** in DailyLoop —
   immediate visible admission that the IA broke. (`TopBar.jsx`)
4. **The Tycoon office "middle of session"** — open the office,
   look at numbers, no scene plays, close the tab.
   (`OfficeView.jsx` / `OfficeFloor.jsx`)
5. **The Online "Sponsored Competitions" page** — three fake
   brands with placeholder prizes. Reads as unfinished.
   (`SponsoredCompetitions.jsx`)

### 10 wow moments we could add (specific, file-referenced)

1. **First-trade-tutorial pre-rolled** — a deterministic 90-second
   guided trade replaces PlayerProfileSetup as the first screen.
   New file: `src/components/FirstTradeTutorial.jsx`. The single
   highest-leverage UX change in the project.
2. **Live ticker animation on every chart** — `recharts` Area
   already has `isAnimationActive`. Wire it so each new tick
   animates in over 200ms with a soft pop sound from
   `useSound.playTick`. Affects `CompetitionDesk.jsx`,
   `PriceChart.jsx`, and the future `DailyDesk.jsx`.
3. **Count-up animations on every equity / P&L number** —
   framer-motion has the primitive; wire it to every `fmtUSD`
   call site that renders a stat. New util:
   `src/utils/useAnimatedNumber.js`.
4. **"You made $X" celebration overlay on a profitable close** —
   golden particle burst, `playCareerDefining` sound on large
   wins, 1.2-second card fly-up. Extend
   `src/components/TradeCloseFlash.jsx`.
5. **Daily Mission slot pinned to the main menu** — "Today: catch a
   +3% move on copper without leverage" on every load, even before
   the Career menu. Reuse `src/components/DailyMission.jsx` +
   `src/engine/missions.js`.
6. **Shareable result card auto-rendered every session-end** —
   the spec exists in `docs/RESULT_CARD.md`; build the renderer
   in `src/components/ShareableMoment.jsx` (file exists) and wire
   it to every mode's session end.
7. **The Catalyst Calendar as a persistent top-bar widget** —
   "OPEC Wed, CPI Thu, USDA Fri" always visible. Reuse
   `src/components/CatalystCalendar.jsx`; promote it from a
   drill-down panel to the top of every screen.
8. **The MainMenu's three doors animate in with stagger and a
   sound cue** — `useSound.playAlert` on mount, framer-motion
   stagger on the cards. `src/components/MainMenu.jsx`.
9. **A "Reading" overlay on app boot** while we fetch leagues —
   a serif Playfair quote from the Vision doc fades up, then
   fades out. Replaces the `LoadingScreen.jsx` flash with a
   60-frame intro. "Welcome to COmodex" feel.
10. **The first time you open Online with no leagues yet, drop a
    1-minute "Found your first league" coaching card** — points
    the user at Randomize, hands them a league in 10 seconds.
    Extend `src/modes/online/LeaguesLanding.jsx` empty state.

---

## 4. The "Top 5" gap

Honest assessment of what stands between today's product and a Top 5
finance App Store ranking, dimension by dimension.

### Visual polish — vs. Robinhood / Apple

**Where we are:** The Competitions/Online refresh
(`src/styles/tokens.js`) is *genuinely* tier-1. Playfair Display
headlines, JetBrains Mono numerals, gold-on-dark palette, generous
padding (`p-6` / `p-7` in the modern cards vs. `p-3` in the old
ones). On those surfaces we're already inside the Robinhood/Linear
quality envelope. The chart in `CompetitionDesk.jsx` would not be
out of place in Robinhood Gold.

**Where the gap is:** The Career mode and the auth screens have not
adopted the new tokens. `AuthScreen.jsx`, every Career panel, the
TopBar — all on the older `card`, `text-text-secondary`,
`bg-bg-secondary` style. A player who passes through the auth screen
and the Career hub before getting to a refreshed surface sees three
different product visual languages. Top 5 finance apps maintain one
visual language end-to-end.

**What it would take to close:** A 2-week visual sweep across every
surface, applying the tokens. This is *not* a redesign — the tokens
exist, the components just need to consume them. An [AUTO] agent
can do the mechanical work surface-by-surface with a human
spot-checking.

### Onboarding — vs. NYT Games

**Where we are:** Zero onboarding. Six screens to first trade.
PlayerProfileSetup → MainMenu → CareerHub → empty slot → RunSetup
→ Onboarding → game.

**Where the gap is:** Wordle, NYT Games, Strava — all serve the
*first action* in screen 1. Wordle is one tap to play. NYT Games
ships a single board to learn the rules. We serve a profile setup.

**What it would take to close:** Rip out RunSetup as the first-run
default. Auto-build a `Trader` archetype in `London` in `Peak Oil`
era and drop the player into a guided 90-second first trade. Defer
profile setup to day 3. This is `STRUCTURE.md` section 2, verbatim
— it's planned and not built.

**File targets:** `src/App.jsx` (route the first-run path),
new `src/components/FirstTradeTutorial.jsx`, defer
`src/components/PlayerProfileSetup.jsx` to a day-3 unlock.

### Retention loop — vs. Wordle / Strava / Duolingo

**Where we are:** `src/engine/missions.js` exists and
`src/components/DailyMission.jsx` renders one. There is no streak
counter visible from the main menu. There are no push notifications.
Achievements fire but don't generate share cards.

**Where the gap is:** The product has the *bones* of every retention
mechanic — daily mission engine, achievement engine, weekly digest,
catalyst calendar, society page. But none of these *re-engage a
lapsed player from outside the app*. A player who closes the tab
has no reason to open it tomorrow that isn't internal motivation.

**What it would take to close:** Three discrete moves.
1. **Daily Mission on the main menu** — visible streak counter
   above the three doors. (Extend `MainMenu.jsx`.)
2. **PWA push notifications** — `public/sw.js` exists at 63 lines;
   it needs a push handler + a server-side notification queue.
3. **End-of-day teaser card** — "Tomorrow: OPEC decision day. Crude
   could move 6%." Generated from the existing
   `src/engine/economicSurprises.js` + `CatalystCalendar`. Card
   surfaces in `DailyDesk.jsx` at end of session.

### Social / multiplayer — vs. Strava segments, Football Manager leagues

**Where we are:** Real Supabase persistence for leagues. Real-time
leaderboards. Invite codes work. League members trade against each
other.

**Where the gap is:** No friend list. No mid-week social beats. No
Friday digest in the new mode (it was in the deprecated
`leagues/` code and hasn't been ported). No way to nudge a friend
who hasn't played. No shareable result card auto-generated at
season end. The product has the engine for social and almost none
of the surface.

**What it would take to close:** Phase 6 of `ONLINE_COMPETITIVE_SPEC`
ports the league themes / Friday digest / mid-season shocks. Beyond
that:
1. **Power Rankings auto-generated Sundays** — `src/engine/powerRankings.js` exists; needs a Sunday-night render + a card in the
   league dashboard.
2. **In-league "nudge" button** — push a notification to a friend
   who hasn't played in 48 hours. Requires the push notification
   plumbing above.
3. **A friend list scoped to your leagues** — `src/state/friends.js`
   doesn't exist; add it. Reading `league_members` across all your
   leagues gives you a de-facto list.

### Mobile-first feel — vs. native apps

**Where we are:** PWA installs as standalone on iOS. Manifest set.
Theme color matches. The Online surfaces and the new Career Hub
are responsive — `LeaguesLanding.jsx` uses `sm:` breakpoints.

**Where the gap is:** 31 of 184 component files have responsive
breakpoints — that's 17%. **DailyLoop's layout is
`grid-cols-1 lg:grid-cols-[260px_1fr_300px]`** — it works at
desktop and works at mobile-collapsed, but the in-between (tablet)
is broken, and the mobile experience hides the left and right
columns entirely (`hidden lg:block`), which means the player loses
half the UI on phones. The bottom nav exists but is also
desktop-affordance-first.

**What it would take to close:** A mobile-first sweep, starting
with the Career DailyLoop. Each of the ~150 unrefreshed components
needs a mobile audit. This is a long tail — probably 6 weeks of
incremental [AUTO] work plus human spot checks.

### Performance + reliability

**Where we are:** Build is healthy in CI sense — `npm run build`
runs in 3.6 seconds. Bundle is **896kB for the main chunk** plus
**540kB for DailyLoop** lazy-loaded. There's already code-splitting
via `React.lazy()` for ~30 routes. There are no tests of any kind.

**Where the gap is:** Two real concerns.
1. **The main bundle at 896kB is too large.** Top 5 finance apps
   ship initial JS under 200kB. The 896kB is mostly
   `state/store.jsx` (3,796 lines) and the React/Supabase/Framer
   deps. The store is genuinely large.
2. **Zero error reporting.** A user who hits a bug in prod
   silently fails. We don't know. No Sentry, no LogRocket, no
   PostHog session replay.
3. **Zero tests.** A regression in `store.jsx` could ship and we
   wouldn't know until a player complained.

**What it would take to close:** Add Sentry (10 lines of code).
Add PostHog for analytics (20 lines). Smoke-test the three core
flows (sign-in, first trade, league join) — that's three Playwright
tests. Decompose `store.jsx` into action-typed slices so the bundle
can tree-shake.

### Differentiation — the moat

**Where the moat lives:** The collision of three things, per the
Vision doc. **The craft** (real market simulation, named commodity
drivers, real catalyst calendar). **The society** (private leagues
with your friends, the Exeter Cup, the named MDs). **The story**
(literary tone, FT-weekend voice, named NPCs, named rivals,
in-game CommodTimes paper, retired-trader legacy mechanic).

**Where we're underplaying it:** The story is the most
underleveraged of the three. The CommodTimes newspaper
(`src/engine/commodTimes.js`) generates articles but most players
never read them. The legacy traders system
(`src/engine/legacyTraders.js`) is real but hidden. The MD letters
fire on promotions but feel like overlays, not events. The product
treats the narrative as garnish; it should be the main course.

**What it would take to close:** Promote the story surfaces.
CommodTimes should be the *default screen of the Day phase* —
read the news, then trade. Legacy traders should appear in *every*
Career run by Day 5, not as a rare event. The MD letter should
arrive as a full-screen 30-second moment, not an overlay.

### App Store presence

**Where we are:** PWA only. No App Store presence. iOS users have
to manually "Add to Home Screen" — a 12% conversion rate at best.

**Recommendation: Capacitor wrapper for App Store presence,
React Native rewrite is overkill.**

Detailed reasoning. Three options:
- **PWA only** (current). Pro: zero work. Con: no App Store
  presence, ~12% iOS install conversion, no push on iOS Safari
  reliably, no haptics API.
- **Capacitor wrapper.** Pro: 90% of the current React code ships
  unchanged. Add native push, native haptics, App Store listing.
  Cost: ~2 weeks setup + ongoing maintenance + Apple Developer
  account ($99/year). Con: Apple review can be a chore. Some PWA
  features need replacements.
- **React Native rewrite.** Pro: native performance, native gestures.
  Con: 4-6 month rewrite for a 6-month-to-launch product. Kills the
  timeline.

**Capacitor is right.** It gets us into the App Store in 2-3 weeks
of work, lets us keep the existing React codebase, and unlocks push
+ haptics. The risk is Apple's review process — finance category
gets extra scrutiny, but we're an educational simulator not a
brokerage, so the bar is "don't claim to be regulated, show real
prices, or take money." We don't do any of those.

**Timeline to App Store presence:** 2-3 weeks of setup +
1-2 weeks Apple review = **5 weeks from go-decision to App Store
listing**. Lands in Milestone C.

### Content depth — the simulation feeling "alive"

**Where we are:** 30 commodities (data exists, only ~5 are traded
in practice). 10 cities (data exists, only London is felt). ~10
NPCs are voiced; the `DATA_PLAN.md` targets 40.
`engine/eventTemplates/` and `engine/newsTemplates/` directories
don't exist yet — events are baked into `engine/events.js`. The
`HistoricalScenarioScreen` exists but isn't yet wired into Online
Competitive Mode (it should be a sponsored/featured competition).

**Where the gap is:** The whole DATA_PLAN.md plan. 30 commodities
need *characters* — a paragraph about lithium's volatility
personality, why nickel is the LME's drama queen, etc. The 10
cities need city-specific gameplay rules. NPCs need to talk.
Events need 80 templates not the current ~30. News needs 100
templates.

**What it would take to close:** This is the bulk of the agent's
[AUTO] work. The DATA_PLAN is structured exactly to feed an
agent — write JSON, write copy, plug into existing engines. 12
weeks of agent cycles at ~3 templates/cycle = 250 templates.
Realistically achievable.

### Sound + haptics + animation — the premium feel

**Where we are:** Sound exists (`src/utils/useSound.js`) with 6
sounds and is used in 2 files. Animation tokens exist
(`src/styles/tokens.js` motion section), framer-motion is in.
Haptics: nothing.

**Where the gap is:** Sound on every tick, every trade close,
every promotion, every event. Animated count-ups on every number
change. Haptic pulse on every CTA tap (PWA + Capacitor unlocks
this). Page transitions on route changes. Skeleton loading states
instead of blank flashes.

**What it would take to close:** This is the "feel" budget in
Section 7. A 4-week sprint of polish, spread across milestones
A/B/C.

---

## 5. Three milestones to launch

The roadmap. Each milestone has a name, a duration, an acceptance
bar that decides whether we move on, and a 15-30 item feature list
with file paths.

### Milestone A — Private Alpha (Week 4-6 from today)

**Goal.** ~10 friends-and-family testers (Alex's classmates, the
Exeter CTS exec) use the product for a week and don't churn before
day 3. **Acceptance bar:** an Exeter society member WhatsApps it to
a friend unprompted.

**Theme:** *Close the embarrassment gap.* What's currently visible
but unfinished — Sponsored Comp mock, Phase 6 carryover, the
visual bifurcation, the 6-screen first-run — gets fixed. No new
features. Just ship-quality on what's there.

**Features (12):**

1. **Phase 6 of Online merge: scenarios → sponsored_templates, old
   competitions/leagues folders deleted.**
   `src/modes/online/`, `supabase/migrations/003_sponsored_seed.sql`.
   *Acceptance: deprecated folders are empty; all old scenarios are
   reachable as Featured Competitions; build clean.*

2. **Featured Competitions (rename from Sponsored).** Strip mock
   sponsors. Seed with 1 society-curated weekly competition.
   `src/modes/online/SponsoredCompetitions.jsx` → renamed to
   `FeaturedCompetitions.jsx`. *Acceptance: no fake brands; one
   real "Exeter CTS Weekly" badge.*

3. **First-trade tutorial replaces PlayerProfileSetup as first
   screen.** Deterministic 90-second guided trade.
   `src/components/FirstTradeTutorial.jsx` (new), `src/App.jsx`
   routes the first-run path. *Acceptance: time from sign-in to
   first profitable close < 2 min for a first-time user.*

4. **Defer PlayerProfileSetup to day 3.** Profile is a day-3
   unlock, not a pre-game gate.
   `src/components/PlayerProfileSetup.jsx`, `src/App.jsx`.
   *Acceptance: a returning player sees the profile prompt on
   their third day of playing.*

5. **Visual token sweep across auth screens + MainMenu + Career
   Hub.** Apply `src/styles/tokens.js` everywhere.
   `src/components/auth/AuthScreen.jsx`,
   `src/components/MainMenu.jsx`, `src/components/CareerHub.jsx`.
   *Acceptance: every screen reachable in the first 3 minutes
   uses Playfair headlines + gold accents.*

6. **Friday Power Rankings ported into Online leagues.** Reuse
   `src/engine/powerRankings.js` + `engine/leagueDigest.js`, ship
   in `src/modes/online/LeagueGameView.jsx`. *Acceptance: every
   active league shows a Sunday-rendered Power Rankings card.*

7. **Mid-season shocks ported into Online leagues.** Reuse
   `src/engine/leagueShocks.js`, hook into `LeagueGameView`.
   *Acceptance: a 14-day league fires one mid-season shock card
   to all members.*

8. **MainMenu shows Daily Mission + streak counter above doors.**
   Reuse `src/engine/missions.js`, render in `MainMenu.jsx`.
   *Acceptance: the menu shows "Today's mission" with a streak
   number even before the player picks a mode.*

9. **Visible streak counter survives across modes.** Single
   lifetime streak that ticks on any meaningful action across
   Career, Tycoon, or Online. `src/engine/missions.js` extended,
   surface in `MainMenu.jsx`.

10. **Cut RunSetup from the first-run path.** First Career uses
    deterministic defaults (Trader archetype, London, Peak Oil
    era, no modifiers). RunSetup becomes an advanced option for
    the second run.
    `src/components/RunSetup.jsx`, `src/App.jsx`.

11. **Top-bar IA collapse to 6 surfaces.** Rip the 30-route
    overflow dropdown in `src/components/TopBar.jsx`. Six top-level
    surfaces per `STRUCTURE.md`. Drill-downs move into pages.

12. **Sentry + PostHog wired.** Error reporting + behavioral
    analytics live in production. `src/App.jsx`,
    `src/utils/telemetry.js` (new).

### Milestone B — Public Beta (Week 10-12)

**Goal.** Open to the full Exeter society (~200 students). **Acceptance bar:** 50% week-2 retention,
average session 6+ minutes, at least one mode is the player's
"Wordle" (they open the app to do it specifically, not by
serendipity).

**Theme:** *Make the rituals real.* Daily mission becomes a real
hook. Result cards generate at every session end. Online has
friend lists. Career has a felt promotion arc. Tycoon has strategy
slots. Mobile is genuinely good.

**Features (18):**

13. **PWA push notifications.** End-of-day teaser ("Tomorrow:
    OPEC"), streak-protect ("Your 4-day streak ends in 3 hours"),
    friend nudge ("Marcus passed you 23 min ago"). `public/sw.js`,
    `src/utils/push.js` (new), backend notification queue.

14. **Shareable result card auto-renders at every session end.**
    Per `docs/RESULT_CARD.md`. Build the renderer.
    `src/components/ShareableMoment.jsx` (file exists, finish it).
    *Acceptance: end of every Online league session and every
    Career day-close exports a PNG to camera roll on mobile.*

15. **End-of-day teaser card.** "Tomorrow: OPEC decision day.
    Crude could move 6%." Generated from
    `src/engine/economicSurprises.js` + `CatalystCalendar`.
    Surfaces in `DailyDesk.jsx`.

16. **Daily Mission as the *only* required screen if player is
    short on time.** Time-aware: if a player opens the app and the
    Daily Mission isn't done, route them to it first. Mission
    completion is a 5-minute floor session.

17. **Friend list scoped to your leagues.** `src/state/friends.js`
    (new). Reads from `league_members` across all your leagues.
    Allows "invite to next league" flow.

18. **Online leaderboard nudge.** "Marcus passed you 23 min ago"
    surfaced as a card. Powered by realtime
    `league_members` subscription + a position-delta tracker.
    `src/modes/online/LeagueLeaderboard.jsx`.

19. **DailyDesk.jsx — the new Career trading surface.** Parallel
    to DailyLoop.jsx. Five sub-surfaces from the STRUCTURE.md IA:
    Day / Markets / Desk / Career / World. New file:
    `src/components/DailyDesk.jsx`. Behind a per-save flag.
    *Acceptance: new Career saves boot into DailyDesk; existing
    saves stay on DailyLoop until next migration.*

20. **Career Forks.** Slay-the-Spire-style mid-career decision
    point. Stay / defect / go solo / quit / transfer.
    `src/engine/careerForks.js` (new) + UI in
    `src/components/CareerForkScreen.jsx` (file exists, finish).

21. **City-specific gameplay rules.** Singapore: overnight events
    fire 2x. Geneva: compliance bites. Houston: weather weighted.
    Lagos: sanctions risk. `src/data/cities.js` extended with
    rule hooks, consumed in `src/state/store.jsx`.

22. **Strategy Slots in Tycoon.** Pick 2-3 from Macro, Spreads,
    Volatility, Index Arb, Distressed. Each slot weights events
    + hires. `src/engine/firmEngine.js` extended, UI in
    `src/modes/tycoon/StrategySlots.jsx` (new).

23. **Boardroom Cinematic in Tycoon (quarterly).** 30-second
    board scene, one question, three multiple-choice answers.
    `src/modes/tycoon/Boardroom.jsx` (new), runs every 3 in-game
    months.

24. **Sound on every CTA, every chart tick, every trade close,
    every promotion.** Audit every component for missing
    `useSound` calls. Estimated 30-40 wire-up sites.
    `src/utils/useSound.js` already exists.

25. **Animated count-up on every equity / P&L number.** New util:
    `src/utils/useAnimatedNumber.js`. Used in `LeaguesLanding`,
    `CompetitionDesk`, `OfficeView`, `MainMenu`, `DailyDesk`.

26. **Skeleton loading states everywhere.** Replace the blank
    `LoadingScreen.jsx` flash with shimmering skeletons that
    match the target surface. `src/components/skeletons/*` (new
    folder).

27. **CompetitionDesk chart animates new ticks.** Wire
    `recharts` `isAnimationActive` + a 200ms ease on new data.
    `src/modes/competitions/CompetitionDesk.jsx`.

28. **Mobile responsive sweep — every screen audited.** 153
    components currently lack responsive breakpoints. Sweep top
    20 most-visited (audit via PostHog after Milestone A).
    *Acceptance: every screen passes a manual smoke test on
    iPhone 13 + Galaxy S22 viewports.*

29. **Promotion → cinematic event.** First promotion arrives as
    a full-screen 8-second moment with sound + animation +
    MD letter, not an overlay.
    `src/components/PromotionCinematic.jsx` (new), replaces the
    current overlay.

30. **Onboarding flow has a "Skip to game" escape hatch.** For
    the player who's been here before and just wants to trade.
    `src/components/FirstTradeTutorial.jsx`.

### Milestone C — v1.0 Launch / Top 5 push (Month 6 from today)

**Goal.** Public launch. Marketing site, App Store listing, polish,
content depth, retention loops, social sharing. **Acceptance bar:**
a fintech-curious uni student who's never heard of COmodex lands on
it, gets to first trade in 90 seconds, comes back the next day, has
a screenshot worth sharing within a week.

**Theme:** *Make the product worth telling people about.* App Store
presence. Marketing site. Content depth (the full DATA_PLAN). The
end-game arcs (legacy traders, trading memoir, succession). The
polish you can't fake.

**Features (28):**

31. **Capacitor wrapper.** iOS + Android. App Store listing.
    `ios/`, `android/` (new), `capacitor.config.ts`.
    *Acceptance: native app shipping on App Store + Play Store.*

32. **Native push notifications via Capacitor.** Replaces /
    extends PWA push for native installs.

33. **Native haptics.** Capacitor's `@capacitor/haptics`. Wire
    to every CTA tap, every promotion, every trade close.
    `src/utils/useHaptics.js` (new).

34. **Marketing site.** `comodex.app` lands on a static site, not
    the app. App lives at `comodex.app/play`. Static site is
    Vite + the design tokens. New folder: `marketing/`.

35. **App Store listing: screenshots, icon, video, copy.**
    `app-store/` (new) with 6 screenshots, app preview video,
    description copy.

36. **Trading Memoir export at retirement.** 12-page exportable
    PDF — opening trade, biggest win, biggest blow-up, MD
    letters, era backdrop, named rivals. Builds on
    `src/components/RetirementScreen.jsx`, new
    `src/engine/memoir.js`.

37. **Multi-year time-skip.** At major promotions, offer "skip
    three years" with a generated newspaper recap.
    `src/components/TimeSkipScreen.jsx` (new).

38. **Legacy Traders activate by default in every Career.**
    `src/engine/legacyTraders.js` exists; promote from rare
    Easter egg to a guaranteed appearance by Day 5 of any
    Career run.

39. **Named rival across the run.** A single NPC tracks you the
    entire career. Currently RivalLeaderboard is abstract; pick
    one and make them a recurring character.
    `src/components/LegacyRival.jsx` (file exists, deepen it).

40. **DailyLoop v2 fully replaces DailyLoop v1.** Migrate all
    saves. Delete `DailyLoop.jsx`. The 1,833-line file goes
    away. `src/components/DailyLoop.jsx` deleted.

41. **Geographic expansion in Tycoon.** Open offices in cities.
    Each unlocks a commodity complex.
    `src/modes/tycoon/OfficeMap.jsx` (file exists), wire to
    `firmEngine.js` strategy.

42. **Tycoon Year-End Awards Night.** Annual cinematic. Risk-
    Adjusted, Up-and-Comer, Maverick, Lifetime. Win or watch a
    rival win. `src/modes/tycoon/AwardsNight.jsx` (new).

43. **Society Page auto-profiles every active player weekly.**
    `src/engine/societyPage.js` extended. Renders in
    `src/components/CommodTimes.jsx`. *Acceptance: every player
    who hit a milestone in the prior week gets a 200-word FT-style
    profile.*

44. **30 commodities all have real character.** A 100-word
    personality + 3 driver tags per commodity. Data sweep on
    `src/engine/commodities.js`.

45. **10 cities all have city-specific NPCs.** Per `DATA_PLAN`.
    40 NPCs in `src/data/characters.js`.

46. **80 event templates.** Per `DATA_PLAN`. Live in
    `src/engine/eventTemplates/` (new folder, one file per
    category).

47. **100 news templates.** Per `DATA_PLAN`. Live in
    `src/engine/newsTemplates/`.

48. **18 historical scenarios.** Per `DATA_PLAN`. Used as
    Featured Competition seeds. `src/data/historicalScenarios.js`
    extended.

49. **50 new achievements.** Per `DATA_PLAN`.
    `src/engine/achievements.js` extended.

50. **Trader Tier (the cross-mode prestige) is the only rank
    surfaced on profiles.** Drops the in-Online rank ladder
    entirely. `src/engine/traderTier.js` already exists.

51. **In-app friend invite flow.** "Send your friend a magic
    link to join COmodex + auto-add them to your league."
    Supabase auth invite + a custom claim that adds to a league.

52. **Three Daily Mission templates per day** (was: one).
    Choose your daily. `src/engine/missions.js` extended.

53. **Onboarding A/B test.** Three first-trade tutorials,
    measured for first-day completion. Pick the best. Requires
    PostHog from Milestone A.

54. **Performance: main bundle < 300kB.** Decompose `store.jsx`
    into slices, code-split aggressively, audit deps.

55. **Accessibility pass.** Keyboard nav on every modal, ARIA
    labels on every chart, contrast audit.

56. **Smoke tests in CI.** Playwright on the 5 core flows:
    sign-up, first trade, league create, league join, mode
    switch.

57. **Localization scaffolding.** No localization shipped, but
    string extraction is done so v1.1 can. `src/locales/en.json`.

58. **The Trade of the Day at end-of-session.** Pick the
    largest absolute P&L move of the session, animate the chart,
    voice-over caption. `src/components/TradeOfDay.jsx` (new).

---

## 6. The retention loops

Twelve mechanics that bring players back. For each: how it works,
build cost, target milestone, psychological hook.

1. **The Daily Mission.** One mission per day, deterministic per
   player. 5-minute completion. Visible from the main menu. Streak
   chains.
   - *Build cost:* M (engine exists, needs main-menu surface + 80
     missions of content).
   - *Milestone:* A (surface), B (content scale).
   - *Hook:* loss-aversion via streak.

2. **Streak counter, visible everywhere.** Single lifetime streak
   tied to any meaningful action. Surfaces on main menu, profile,
   shareable cards.
   - *Build:* S.
   - *Milestone:* A.
   - *Hook:* loss-aversion + identity ("I'm on a 42-day streak").

3. **Push notifications, three flavors.** End-of-day teaser
   ("Tomorrow: OPEC"), streak-protect, friend nudge ("Marcus
   passed you").
   - *Build:* L (SW + backend queue + content).
   - *Milestone:* B.
   - *Hook:* anticipation + social pressure.

4. **End-of-day teaser card.** "Tomorrow: OPEC decision day.
   Crude could move 6%." Reuse
   `src/engine/economicSurprises.js`.
   - *Build:* S.
   - *Milestone:* A.
   - *Hook:* curiosity gap.

5. **Shareable result cards auto-rendered every session-end.**
   Per `RESULT_CARD.md`. PNG export. Auto-saves to camera roll on
   mobile.
   - *Build:* M (`ShareableMoment.jsx` skeleton exists).
   - *Milestone:* A render, B auto-save.
   - *Hook:* identity + bragging.

6. **Power Rankings auto-generated Sundays.**
   `src/engine/powerRankings.js` exists; render in every active
   league. Image-exportable.
   - *Build:* S (engine exists, needs render).
   - *Milestone:* A.
   - *Hook:* social comparison + ritual cadence.

7. **Leaderboard nudge in Online.** "Marcus passed you 23 min
   ago." Realtime-subscribed card.
   - *Build:* S (subscription exists).
   - *Milestone:* B.
   - *Hook:* social pressure + immediacy.

8. **MVP awards weekly.** `src/engine/leagueAwards.js` exists;
   needs porting from old leagues code to Online. Best trade of
   the week, biggest comeback, biggest blow-up, role MVPs.
   - *Build:* M.
   - *Milestone:* A (port), B (polish).
   - *Hook:* small wins + identity.

9. **Annual Society Cup.** The year-end winner of the Exeter CTS
   league gets a permanent profile badge + a write-up in the
   in-game society page. The big prize.
   - *Build:* M (data model + render).
   - *Milestone:* C.
   - *Hook:* long-arc prestige.

10. **Mentor letters.** Already real; needs to fire on more
    triggers and feel like a *moment*. Full-screen 30-second
    overlay with sound + Playfair serif + named MD.
    - *Build:* M.
    - *Milestone:* B (full-screen treatment).
    - *Hook:* identity reinforcement + literary tone.

11. **Society events / Exeter Cup ceremony.** A real
    in-person ceremony at the end of the year (the human
    operator runs this); the product builds toward it.
    - *Build:* XS (just an in-app countdown + a result-card export).
    - *Milestone:* C.
    - *Hook:* social anchor + IRL stakes.

12. **The Wordle of the product: the Daily Mission + Streak.**
    The single canonical daily ritual. 5-minute completion. The
    "I open this app every morning" hook.
    - *Build:* covered above.
    - *Milestone:* A surface, B content.
    - *Hook:* habit + loss-aversion. The most reliable retention
      mechanic ever invented.

13. **Catalyst Calendar always visible.** Top-bar widget showing
    next 5 days of catalysts. Anticipation infrastructure.
    `src/components/CatalystCalendar.jsx`.
    - *Build:* S (promote from drill-down to header).
    - *Milestone:* A.
    - *Hook:* anticipation.

14. **Trade Replay end-of-session.** The Trade of the Day —
    animated chart + voice-over caption. Reuse
    `src/components/TradeReplay.jsx`.
    - *Build:* M (component exists, needs auto-trigger).
    - *Milestone:* B.
    - *Hook:* identity + bragging artefact.

15. **The end-of-season league finale.** A 30-second auto-played
    "and the winner is..." moment for every closed league.
    Frame-by-frame categories. Result card per finisher.
    - *Build:* M.
    - *Milestone:* B.
    - *Hook:* climax + closure.

---

## 7. The "feel" upgrades

The polish that makes the product feel high-tech. 18 items, with
target surface and milestone.

1. **Animated count-up on every equity / P&L number.** New util.
   Used in `LeaguesLanding`, `CompetitionDesk`, `OfficeView`,
   `MainMenu`. *Milestone B.*

2. **Sound on every CTA tap.** Reuse `useSound.playTick` (or new
   `playClick`). Wire to every primary button across the app.
   *Milestone B.*

3. **Sound on every chart tick** when a price moves in real time.
   `useSound.playTick` softly. CompetitionDesk + DailyDesk.
   *Milestone B.*

4. **Sound on every trade close.** `playProfit` / `playLoss` —
   already wired in DailyLoop, needs to extend to
   CompetitionDesk + LeagueGameView. *Milestone A.*

5. **Sound on every promotion.** `playCareerDefining`. Wire to
   the new PromotionCinematic. *Milestone B.*

6. **Sound on every Daily Mission completion.** New chime.
   *Milestone B.*

7. **Haptic pulse on every CTA tap (mobile only).** Capacitor's
   `Haptics.impact({ style: ImpactStyle.Light })`. *Milestone C.*

8. **Haptic burst on big trade win.** `ImpactStyle.Heavy` on a
   close > +5%. *Milestone C.*

9. **Framer-motion layout animation on the leaderboard.** When
   positions shuffle, members slide into their new spots.
   `src/modes/online/LeagueLeaderboard.jsx`. Use `layout` prop
   on the row container. *Milestone B.*

10. **Framer-motion staggered entry on every list page.** Cards
    fade-up in 40ms intervals. Reuse `mo.stagger` from tokens.
    Apply to `LeaguesLanding`, `CompetitionList`, `CareerHub`.
    *Milestone A.*

11. **Skeleton loading states on every lazy-loaded route.**
    `src/components/skeletons/` (new). Replace `LoadingScreen`'s
    text flash. *Milestone B.*

12. **Empty state CTAs that are inviting.** "No trades yet —
    your first one waits in the morning brief →" with a link.
    `Positions.jsx`, `TradeArchive.jsx`, `Journal.jsx`,
    `Leaderboard.jsx`. *Milestone A.*

13. **Page transitions on route changes.** Framer-motion
    `AnimatePresence` wrapping the main route switch in
    `App.jsx`. Fade-up 250ms. *Milestone B.*

14. **Number animations on the main equity stat.** When equity
    changes on a tick, the new number rolls up over 600ms.
    Reuse `useAnimatedNumber`. *Milestone B.*

15. **The chart as the visual centerpiece on every trading
    screen.** Currently the `CompetitionDesk` chart is hero;
    extend to `DailyDesk` (the new Career trading screen) and to
    Tycoon's `OfficeView` (a firm-AUM chart). *Milestone B-C.*

16. **Celebration overlay on profitable closes.** Golden
    particle burst + count-up + sound. Extend
    `src/components/TradeCloseFlash.jsx`. *Milestone B.*

17. **Promotion cinematic — full-screen, 8 seconds, sound +
    Playfair serif + MD letter cameo.** New
    `src/components/PromotionCinematic.jsx`. Replaces the
    current overlay. *Milestone B.*

18. **The "Reading" overlay on app boot.** A serif quote from
    the Vision doc fades in, then fades out. Replaces the
    LoadingScreen flash. 1.2 seconds. *Milestone A.*

---

## 8. Mobile + App Store strategy

**Decision: Ship Milestones A + B as PWA. Wrap in Capacitor for
Milestone C. Do NOT rewrite in React Native.**

Defense:

**Why Capacitor over React Native.** A React Native rewrite is a
4-6 month track for a codebase that's deeply React-DOM (Tailwind
classes don't transfer cleanly, recharts isn't native, framer-motion
isn't native). We have 6 months total. The math doesn't work. Capacitor
ships the existing React app inside a WebView with a native shell, gives
us native push, native haptics, App Store / Play Store presence,
and keeps us on one codebase. The downsides (slight scroll latency,
WebView text input quirks) are acceptable for a 5-min-per-session
trading sim.

**Why Capacitor over PWA-only.** Three things PWA gives up
that native unlocks:
1. **App Store presence.** The single largest distribution channel
   in finance. Top 5 in the App Store finance category isn't
   reachable as a PWA — Apple doesn't index them.
2. **Reliable iOS push notifications.** iOS Safari's PWA push is
   patchy. Capacitor's push reaches APNs cleanly.
3. **Native haptics.** iOS Safari's `Vibration API` is blocked.
   Capacitor's `@capacitor/haptics` works.

**The path:**
- Milestone A (PWA, 4-6 weeks): ship to ~10 friends-and-family.
  PWA install on phone via Add to Home Screen. No App Store.
- Milestone B (PWA, 10-12 weeks): ship to ~200 Exeter society
  members. Still PWA. Custom domain + invite link distribution.
- Milestone C (Capacitor + App Store, Month 6): App Store +
  Play Store listing. Marketing site. Public launch.

**Mobile-first changes that have to happen before Milestone C.**

The Career DailyLoop layout (`grid-cols-1
lg:grid-cols-[260px_1fr_300px]`) loses both side columns on mobile.
The audit: pick the top 15 most-visited surfaces (post-Milestone A
PostHog data) and make them work mobile-first. The Online surfaces
already pass (built mobile-first). The Tycoon surfaces are
borderline. Career is the problem.

**App Store screenshots / icon / pitch.**

- **Icon:** keep the existing gold-on-dark monogram from
  `public/icon-512.svg`. It's good.
- **Screenshots (6, ordered):**
  1. The Online leaderboard with three friends listed by name +
     equity ticking up live.
  2. The Career Daily mission card with a 42-day streak badge.
  3. The hero chart in CompetitionDesk on a crude trade with a
     +$1,840 profit overlay.
  4. The MD letter at first promotion — full screen, serif,
     second-person.
  5. The Society Cup leaderboard with the Exeter CTS branding.
  6. The shareable result card from a great session — the asset
     the player just posted to Discord.
- **App Store pitch (the 30-character subtitle):** "Trade
  commodities with friends."
- **App Store description first sentence:** "COmodex is a
  commodity trading simulator built by Exeter Commodity Trading
  Society — a daily 5-minute trade, a season-long league with
  friends, a career arc that lasts a year."
- **Preview video (15 seconds):** Open menu → tap Daily Mission →
  see chart → place trade → close for profit → result card flies up.

**Push notification strategy.** Three notification types, three
caps:
- *Daily teaser* (max 1/day at 8am local): "OPEC decision today.
  Crude could move 6%."
- *Streak save* (max 1/day at 9pm if streak is at risk): "Your
  42-day streak ends in 3 hours."
- *Friend nudge* (max 3/week, suppressed if user opted out):
  "Marcus closed +$3,200 on his Brent short. You're now 2nd."

All three respect a user-set Do-Not-Disturb window.

---

## 9. Cross-cutting work

Ship-blocking, not mode-specific. 13 items with milestone.

1. **Mobile responsive sweep.** Top 20 surfaces audited mobile-first.
   *Milestone B.*

2. **Performance budget: main bundle < 300kB by Milestone C.**
   Currently 896kB. Decompose `state/store.jsx` into action-typed
   slices. Code-split aggressively. Audit deps (recharts is 366kB
   alone — could replace with a custom thin chart for hot path).
   *Milestone B-C.*

3. **Accessibility pass.** Keyboard nav on every modal, ARIA labels
   on charts, contrast audit per WCAG AA. *Milestone C.*

4. **Onboarding flow.** First-trade tutorial. *Milestone A.*

5. **Marketing site.** `comodex.app` lands on a static site, app
   lives at `comodex.app/play`. Vite + design tokens.
   *Milestone C.*

6. **Analytics + telemetry: PostHog.** Behavioral events on every
   meaningful action (sign-up, first trade, league create, mode
   switch, share). *Milestone A.*

7. **Error reporting: Sentry.** Console errors + unhandled
   rejections + React error boundaries. *Milestone A.*

8. **Testing harness.** Playwright smoke tests on 5 core flows.
   Unit tests on `engine/` pure functions. *Milestone B-C.*

9. **Local dev quality-of-life.** Seed Supabase with 3 mock
   leagues + 5 mock members for local dev. `scripts/seed-dev.sh`.
   *Milestone A.*

10. **CI/CD beyond manual git pushes.** GitHub Actions: build on
    PR, deploy preview on PR, deploy main on merge. Vercel or
    Netlify host. *Milestone B.*

11. **Localization scaffolding.** String extraction so v1.1 can
    localize. `src/locales/en.json`. *Milestone C.*

12. **Low-end phone performance.** Test on iPhone SE (2020) +
    Samsung A22. Frame-rate audit on hot paths (chart, leaderboard
    realtime). *Milestone C.*

13. **Database backup + migration discipline.** Supabase
    point-in-time-recovery on. Migration script standardized:
    every new table + RLS policy goes into `supabase/migrations/`,
    no live editing of prod schema. *Milestone A.*

---

## 10. The risk register

Twelve risks, ordered by likelihood × impact.

1. **Online Competitive Mode needs critical mass — what if only 5
   people play?**
   - *Likelihood:* high. We have no acquisition mechanic beyond
     "the operator's friends."
   - *Mitigation:* the society league (Exeter CTS, ~200 members)
     IS the acquisition channel. The Milestone B target is the
     full society. If we hit that, we have a 200-person league.
     If we don't, we're a single-player product.
   - *Owner:* HUMAN. Recruiting via the society is not an agent
     task.

2. **DailyLoop.jsx is 1,833 lines and fragile to change.**
   - *Likelihood:* certain. Every Career-mode improvement risks
     cascading bugs.
   - *Mitigation:* DailyDesk v2 in parallel (Milestone B), retire
     v1 (Milestone C). Build new in green, retire old when proven.
   - *Owner:* PAIR.

3. **The Online merger could feel forced.**
   - *Likelihood:* medium. Phase 6 is unshipped; the deprecated
     modes feel less coherent than the originals.
   - *Mitigation:* Milestone A includes Phase 6 carryover (themed
     leagues, Friday Power Rankings, mid-season shocks). Once
     they land, the Online mode is *deeper* than the deprecated
     pair was.
   - *Owner:* AUTO (port) + HUMAN (test).

4. **Visual style split — Online refreshed, Career untouched.**
   - *Likelihood:* certain (it's already true).
   - *Mitigation:* Milestone A visual sweep applies tokens
     everywhere. This is mechanical, agent-doable.
   - *Owner:* AUTO with human spot-check.

5. **The autonomous operator could ship broken UI overnight.**
   - *Likelihood:* medium. The agent has shipped clean code in
     prior cycles, but visual regressions don't fail the build.
   - *Mitigation:* keep agent on safe paths (`src/components/`,
     `src/data/`, `src/utils/`, `src/engine/`, `docs/`,
     `supabase/migrations/`). Visual changes are [HUMAN] or
     [PAIR], not [AUTO]. Add Playwright smoke tests in CI by
     Milestone B so behavioral regressions break the build.
   - *Owner:* HUMAN.

6. **Top 5 in App Store needs marketing capability we don't have.**
   - *Likelihood:* high.
   - *Mitigation:* the product's moat is the society + the
     literary tone. Marketing for v1.0 should be (a) Exeter CTS
     word-of-mouth, (b) the share cards going viral on Discord,
     (c) one good launch post on r/finance + Hacker News. Don't
     try to outspend Robinhood; out-charm them.
   - *Owner:* HUMAN.

7. **Exeter CTS is the only known distribution channel.**
   - *Likelihood:* certain.
   - *Mitigation:* build inter-society reach into the product —
     the Exeter Cup becomes "open the cup to UK trading
     societies next year." LSE Investment Society, Oxford
     Investment Society, Imperial, Warwick — each a 100-200
     member society. Build the inter-society league as a
     Milestone C feature.
   - *Owner:* HUMAN.

8. **Apple may reject finance-category apps without licensure
   proof.**
   - *Likelihood:* medium. Finance is a flagged category.
   - *Mitigation:* category is "Games" or "Education", not
     Finance. We don't claim to be a brokerage. We don't show
     real prices for real-money trading. We have a "this is a
     simulation, not investment advice" disclaimer in
     onboarding. Apple's bar for sim/edu finance is much lower.
   - *Owner:* PAIR (human submits, agent prepares docs).

9. **PWA push on iOS Safari is patchy. We've planned around it
   for Milestone B before Capacitor lands.**
   - *Likelihood:* high.
   - *Mitigation:* PWA push is a Milestone-B nice-to-have; the
     real push story is Milestone C with Capacitor. Don't make
     Milestone B's retention loop dependent on PWA push.
   - *Owner:* AUTO.

10. **The agent ships content (commodity copy, NPC bios, news
    templates) faster than the human can review for tone.**
    - *Likelihood:* medium.
    - *Mitigation:* every content sweep gets a tone-check brief
      ("clipped, FT-weekend, lightly literary, never corporate").
      The agent's first pass is technically correct; the human
      polishes 10-20% for tone. PR-review cycle.
    - *Owner:* PAIR.

11. **Society members lose their saves when migrations land.**
    - *Likelihood:* certain on the Career → DailyDesk v2 migration
      and possibly on the Online Phase 6 cleanup.
    - *Mitigation:* migration scripts that read the old shape and
      write the new shape. Test on the operator's own saves
      before shipping. For v0 (pre-Milestone A) the audience is
      small enough that wipe is acceptable.
    - *Owner:* PAIR.

12. **Real-money prize plumbing for sponsored competitions.**
    - *Likelihood:* low until real sponsor signs (not in scope
      until post-launch).
    - *Mitigation:* explicitly defer real money. Society treasury
      cash (£50) for the first society competition is the entire
      v1 prize budget. Real sponsor money is a v1.1 conversation.
    - *Owner:* HUMAN.

---

## 11. The next 30 days, day by day (week by week)

A 4-week focused plan that closes the biggest gaps first. The plan
assumes the autonomous operator runs ~15 cycles/day in safe paths,
the human (Alex) does 2-3 hours/week of design + review + decisions,
and one designer (Alex, again) does ~5 hours/week of visual work.

### Week 1 (May 19-26): Close the Online merger

**Goal:** Phase 6 lands. Online mode is no longer a regression.

**Daily themes:**
- Mon-Tue: Port `engine/leagueDigest.js`, `engine/leagueShocks.js`,
  `engine/leagueAwards.js`, `engine/leagueThemes.js` into the new
  `LeagueGameView` flow. [AUTO] x 4-6 cycles.
- Wed-Thu: Migrate the 9 Competition scenarios into
  `sponsored_templates` seed data. Build a `supabase/migrations/
  003_sponsored_seed.sql`. Delete the deprecated
  `src/modes/competitions/` files. [AUTO] x 2-3 cycles + human
  verifies prod DB before deletion.
- Fri: Rename `SponsoredCompetitions.jsx` →
  `FeaturedCompetitions.jsx`. Strip the 3 mock brands. Seed with
  one real "Exeter CTS Weekly" competition. [AUTO] x 1 cycle.
- Sat-Sun: Human review pass. End-of-week PR review. Visual
  spot-check of every Online surface on mobile.

**Acceptance:** Online Competitive Mode is the deepest competitive
surface in the product. The deprecated `competitions/` and
`leagues/` folders are deleted from `src/modes/`.

### Week 2 (May 26-Jun 2): Visual unification + onboarding

**Goal:** Every surface uses `src/styles/tokens.js`. First-time
user hits a trade in <2 minutes.

**Daily themes:**
- Mon-Tue: Visual token sweep across `AuthScreen.jsx`,
  `MainMenu.jsx`, `CareerHub.jsx`. [AUTO] x 3 cycles.
- Tue-Wed: Build `FirstTradeTutorial.jsx` — deterministic 90-second
  guided trade. [PAIR] (human writes copy, agent builds
  component).
- Wed: Route first-run path in `App.jsx` to the tutorial. Defer
  PlayerProfileSetup to day 3. [AUTO] x 1 cycle, human verifies.
- Thu-Fri: Cut RunSetup from first-run. Roll deterministic
  defaults (Trader/London/Peak Oil). Audit that returning
  players still get full setup. [PAIR].
- Sat-Sun: User test with 3 first-time users. Record completion
  times. Iterate copy. [HUMAN].

**Acceptance:** A cold sign-up reaches their first profitable
trade in under 2 minutes. The first three screens use the gold-on-
dark token palette.

### Week 3 (Jun 2-9): Daily ritual + IA collapse

**Goal:** Main menu has Daily Mission + streak. Top-bar collapses
from 30 routes to 6.

**Daily themes:**
- Mon-Tue: Daily Mission card on MainMenu, with streak counter.
  Reuse `src/engine/missions.js` + extend to lifetime streak.
  [PAIR] for design, [AUTO] for wiring.
- Wed: Top-bar IA collapse to 6 surfaces per `STRUCTURE.md`.
  `src/components/TopBar.jsx` rewrite. [PAIR].
- Thu: Move the buried 24 routes (mastery, correlation, heatmap,
  etc.) into drill-downs under the 6 top-level pages. [AUTO] x
  3 cycles.
- Fri: Empty-state CTAs across `Positions.jsx`, `TradeArchive.jsx`,
  `Journal.jsx`, `Leaderboard.jsx`. [AUTO] x 1 cycle.
- Sat-Sun: PostHog + Sentry wired. Behavioral analytics in prod.
  [AUTO] x 1 cycle, [HUMAN] sets up accounts + verifies.

**Acceptance:** TopBar shows 6 items, never 30. MainMenu shows
streak. PostHog dashboard shows daily active users.

### Week 4 (Jun 9-16): Polish + retention shipping

**Goal:** Shareable result cards auto-render. End-of-day teaser
fires. Catalyst Calendar promoted to header.

**Daily themes:**
- Mon-Tue: Build the result card renderer per `RESULT_CARD.md`.
  `src/components/ShareableMoment.jsx` (file exists). [PAIR] for
  design, [AUTO] for the rest.
- Wed: Auto-trigger at end of every Online session + every Career
  day-close. PNG export. [AUTO] x 1 cycle.
- Thu: End-of-day teaser card. "Tomorrow: OPEC decision day."
  Reuses `economicSurprises.js` + `CatalystCalendar.jsx`.
  [AUTO] x 1 cycle.
- Fri: Catalyst Calendar promoted from drill-down to header widget
  across every screen. [PAIR].
- Sat: Friday Power Rankings auto-render in every active league.
  [AUTO] x 1 cycle.
- Sun: Operator preps Milestone A acceptance test with 5
  friends-and-family testers. [HUMAN].

**Acceptance:** Every Online session ends with a shareable card.
Every day ends with a teaser. Every screen shows what's coming up.

**End of Week 4: Milestone A ship.**

---

## 12. The hard decisions you (the operator) now have to make

Six calls that only the human can make. Each with options and a
recommendation.

### Decision 1: Refresh DailyLoop in place, or build DailyDesk v2 in parallel?

**Options.**
- *In-place refresh.* Take DailyLoop's 1,833 lines and surgically
  consolidate. Risk: cascading bugs, 6-month timeline.
- *Parallel v2.* Build `DailyDesk.jsx` from scratch. Run both
  behind a per-save flag. Retire v1 once v2 is proven. Risk:
  two-implementation tax for ~3 months.

**Recommendation: Parallel v2.** The 6-month launch window
doesn't have room for the in-place track. DailyDesk v2 ships
Milestone B, retires DailyLoop Milestone C. Two-implementation
cost is real but contained.

### Decision 2: Keep Tycoon mode, or cut it?

**Options.**
- *Keep.* Six-week sprint of strategy slots + geographic
  expansion + boardroom + awards night. Tycoon becomes credibly
  loved by a ~30% subset of players.
- *Cut.* Delete `src/modes/tycoon/`. Focus entirely on Career +
  Online. The 2x2 mode model becomes a 1x2.

**Recommendation: Keep, but demote visibly.** Tycoon is the
third door, not equal to Career or Online. The mode shipped
rivals + scandals + LP letters today; the foundation is good.
Cutting it now would waste the work. But don't give it
roadmap parity. **One serious sprint at Milestone B (strategy
slots + boardroom + awards) and then it's done.**

### Decision 3: Sponsored Competitions — invest in real sponsor pipeline, or cut to society-only?

**Options.**
- *Invest in real sponsors.* Pitch Bloomberg / IG / ICE / trading
  houses. Sign one. Build prize plumbing. 3-6 months of business
  development.
- *Society-only.* One weekly competition curated by Exeter CTS,
  £50 society treasury prize. Real, small, present. Real sponsors
  are a v1.1 conversation.

**Recommendation: Society-only for v1.0.** Real corporate sponsors
need a product they can trust, which means we need usage we don't
have yet. Cart before horse. Ship the surface as "Featured
Competitions" with real society curation. Real sponsors come
after we have a product worth their logo.

### Decision 4: Capacitor wrap vs. PWA-only for Milestone C?

**Options.**
- *Capacitor wrap.* App Store + Play Store presence. Native push +
  haptics. 2-3 weeks setup + Apple review.
- *PWA only.* Zero additional work. No App Store presence.

**Recommendation: Capacitor wrap.** Top 5 finance App Store isn't
reachable as a PWA. Capacitor is the cheapest path to App Store
presence — keeps the React codebase, adds native push + haptics,
2-3 weeks of work. Defended in Section 8.

### Decision 5: Cut the 30-route TopBar overflow, or keep it for power users?

**Options.**
- *Cut to 6.* IA collapse per STRUCTURE.md. 24 surfaces become
  drill-downs. Some players will lose the "Classroom" / "Psychology"
  / "Skills" tabs they currently use.
- *Keep, but reorganize.* Group the 30 into 6 categories visible
  as flyout menus.

**Recommendation: Cut to 6.** The 30-route overflow is the
single biggest visible admission that the IA broke. Power users
will adapt to drill-downs (they're already digging through the
overflow). New users get a navigable product. The literary tone
of the brand cannot survive a 30-item menu.

### Decision 6: When do we stop building and start marketing?

**Options.**
- *Build until Month 6, then launch + market.*
- *Soft-launch at Milestone B (Exeter society, ~200 members),
  iterate from feedback for 6 weeks, then full launch.*
- *Hard-launch at Milestone A (10-friend alpha), build in
  public, market the journey.*

**Recommendation: Soft-launch at Milestone B.** The Exeter CTS
society IS the marketing channel for the first phase — 200 trading
students whose feedback shapes the v1.0 product. Hard-launching at
Milestone A is premature; the product isn't ready. Building until
Month 6 with no real user feedback ships a product designed for an
imaginary user. The soft-launch at Milestone B gets real signal
into the v1.0 design.

### Decision 7 (bonus): When do we cut the LegacyTraders system loose to the autonomous agent for content scale?

**Options.**
- *Now.* The agent generates 50 legacy trader bios. Quality is
  variable, the trickle is steady.
- *Wait until Milestone B.* Hold until the system is fully wired
  in DailyDesk v2, then content-fill once we know what surface
  needs.

**Recommendation: Wait until Milestone B.** Content generated
against a half-built surface gets re-edited when the surface
finalizes. Generate to spec, not to wishful spec.

---

*End of Launch Plan. Operator: read once. Re-read on Mondays. Update
section 11 weekly. Update sections 1-10 only when a strategic call
changes. The backlog below is the immediately actionable list.*

— Founding product/engineering lead, 2026-05-19.
