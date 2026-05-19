# CAREER MODE — DEEP DESIGN BIBLE

*The long-form solo trader-life sim. Roguelite career story disguised as a
craft trainer. Eighteen-month single-player narrative built out of five-minute
trading sessions.*

**Author:** Lead designer, COmodex.
**Branch:** `arch/design-career-20260519`.
**Companion docs:** `docs/PRODUCT.md` (product surface), `docs/design/VISION.md`
(the single-sentence north star), `docs/design/CRITIQUE.md` (the ruthless read),
`docs/design/TYCOON_DEEP_DESIGN.md` and `docs/design/ONLINE_DEEP_DESIGN.md`
(the sibling mode bibles). Where they conflict, this document loses.

> This is the design bible for **Career mode only**. It is the longest, deepest,
> oldest, most over-built mode in COmodex. It has the most code, the most
> screens, the most NPCs, and the most words per minute of play. It is also
> the one with the largest gap between "first 20 minutes" and "hour eight"
> — and the most to lose if we let it collapse into a daily numbers app.
> The job of this document is to keep it a *story*.

---

## SECTION 1 — FORENSIC CURRENT STATE

Before designing anything new, the lead designer's first responsibility is to
account for every screen, every system, every interaction that ships *today*.
This section is court-ordered detail. Skip it at your peril; every later
recommendation references it.

### 1.1 Entry flow — from cold sign-in to first price tick

A new player lands on the auth screen (`src/components/auth/`). They sign in
with a university email; Supabase stores their session. They are dropped onto
the **Main Menu** (`MainMenu.jsx`), which currently displays four mode cards:
Career, Leagues, Tycoon, Competitions. The cards are clean, gold-edged,
serif-titled — visually the most refreshed surface in the product.

The player picks "Career". That routes them to **CareerHub.jsx** (408 lines).
CareerHub is a slot picker: it lists the player's career saves — up to ten
slots, with the three most recent displayed as large cards and the rest tucked
behind a "See all" expansion. Empty slots show a dashed-border invitation:
"Start a new career — A fresh start. Sign in with a new identity, pick a city,
take the desk." Filled slots show name, city, rank, equity, last-played
timestamp, and a "Continue" button. There is also a small "Customise run →"
affordance under each empty slot.

Clicking "Start a new career" routes to **RunSetup.jsx** (415 lines). RunSetup
is a three-card carousel: *Era*, *Archetype*, *City*. The player picks an Era
(Peak Oil, Green Transition, Inflation Shock, Sanctions World, Soft
Commodities, 2008 Replay), an Archetype (Instinct Trader, Analyst, Networker,
Mercenary, Quant), and a starting City. They also see a small panel of "Run
Modifiers" — opt-in difficulty switches (Iron Man saves, No Headhunter, MD
Hard Mode, etc.) defined in `src/data/runModifiers.js`. The Era choice loads
era-specific market biases, NPC personalities, and narrative copy. The
Archetype gives ~10 starter stat points and an archetype-specific perk. The
City defines the MD, the firm, and the visual home (London, Geneva,
Singapore, Houston, New York, Chicago, Hong Kong, São Paulo, Lagos, Dubai —
ten cities total).

After RunSetup, the player is routed to **Onboarding.jsx** (268 lines). This
is the *character creation* step: name, optional surname, optional avatar pick
(via `CharacterAvatar.jsx`), and a small "what's your story" free-text field
that becomes their player backstory. **PlayerProfileSetup.jsx** is a thin
wrapper (34 lines) that imports the `quicklife/CharacterCreation.jsx` widget
for the avatar picker — this is the *only* live use of the `quicklife/` folder
today.

Once Onboarding is done, the player is finally inside the game: routed to
**DailyLoop.jsx**. Their first day starts on the `'brief'` phase (or
`'weekly'` if day 1 is a Monday, which it can be depending on seed). Total
clicks from sign-in to first chart: typically **six screens** (auth → menu →
CareerHub → RunSetup → Onboarding → DailyLoop). Total elapsed time: roughly
**two to four minutes** of menus before the player sees a single price tick.

This is the front door. It is too long. We will fix it in Section 3.

### 1.2 The seven day-loop phases

The Career day is a state machine. **DailyLoop.jsx** (1,833 lines) holds the
`phase` state variable and walks the player through a fixed sequence each
day. The phases, in order, declared as a constant at line 128 of DailyLoop:

```js
const PHASES = ['weekly', 'brief', 'situation', 'event', 'trading', 'eod']
```

Plus a seventh phase that lives one level up — `'monthly'` — which is the
**MonthlyCheckIn** modal that overlays at the end of any day where the day
index is a multiple of 30. The seven phases:

1. **`weekly`** (Mondays only). The Monday Morning Meeting. A dedicated screen
   (`MondayMeetingScreen.jsx`) shows the player a recap of last week, an MD's
   one-line take on the desk's standing, a "weekly focus" goal
   (`WeeklyFocus.jsx`), and a forecast game (`ForecastGame.jsx`) where the
   player calls one commodity's direction for the week. The Friday reckoning
   (`WeeklyReckoning.jsx`) grades that call.

2. **`brief`**. The morning brief. `BriefSignalCard.jsx` shows three top
   commodity signals generated by `engine/brief.js` (which reads `prices.js`
   and `events.js` to pick what's most actionable today). `BriefBreakdown.jsx`
   gives a deeper interpretation. A career event card may fire here
   (`CareerEventCard.jsx`), driven by `engine/careerEventEngine.js`. The
   player also gets their daily mission (`DailyMission.jsx`), MD desk banter
   (`DeskBanter.jsx`), and any pending colleague trade idea
   (`ColleagueTradeIdea.jsx`).

3. **`situation`**. A single-card decision. `engine/events.js` drew a card at
   the start of the day; this phase presents it via `EventCard.jsx`. The card
   has 2–4 options, each with a stat impact and a flavor consequence. The
   choice ripples into the day's market via `RESOLVE_CARD` in the store.

4. **`event`**. Scheduled and shock events fire here. `engine/events.js`,
   `engine/geopoliticalEvents.js`, `engine/weatherEvents.js`,
   `engine/economicSurprises.js`, and `engine/phasedEvents.js` (multi-day
   phased crises) all queue cards into this phase. Each event applies a price
   shock and a flavor card (`EventDebrief.jsx`, `EconomicSurpriseAlert.jsx`,
   `GeopoliticalCrisisScreen.jsx`).

5. **`trading`**. The core trading screen. `Markets.jsx`, `Positions.jsx`,
   `TradeModal.jsx`, `IntradayTicker.jsx`, `PriceChart.jsx`,
   `ForwardCurvePanel.jsx`, `SpreadModal.jsx`, `OptionsModal.jsx`, and ~20
   other surfaces are live. The player can open positions (spot, spread, or
   option), close positions, partial-close, set price alerts, hedge, write
   thesis notes (`ThesisConfirmation.jsx`, `ThesisGrader.jsx`), and run a
   `StressTest.jsx`. They can also poke the side panels: news ticker,
   commodity heat map, correlation matrix, fundamentals panel, regime meter,
   sentiment gauge, expert take, hot take, research notes, and so on.

6. **`eod`** (end of day). `DayCloseSummary.jsx` runs. P&L, biggest winner /
   loser, day's mission status, MD reaction (`MDWeeklyConversation.jsx` may
   fire on Fridays), `TradeCloseFlash.jsx` for any auto-closed positions.
   Achievements unlocked are surfaced via `StatGainToast.jsx`.

7. **`monthly`** (every 30 days). `MonthlyCheckIn.jsx` overlays. A short
   recap of the month's P&L, rank progress, factional shifts, NPC story
   updates, and a "set a goal for next month" prompt. Quarterly reviews
   (`QuarterlyReview.jsx`) fire every 90 days with a deeper grade.
   `AnnualReview.jsx` and `AnnualDeskAwards.jsx` and `YearEndBonus.jsx` and
   `AnnualTradingLetter.jsx` and `AnnualReportScreen.jsx` all fire on day 365
   (and multiples thereof) — a maximalist year-end ceremony.

After `eod` the player clicks "Advance Day" and the cycle restarts. The store
ticks `dayIndex`, advances prices via `STEP_MARKET`, ages all open positions,
generates the next day's brief, and selects the next day's situation card.

### 1.3 Career arcs — rank, city, firm, retirement

The career arc has four moving parts:

**Rank progression.** `engine/ranks.js` defines eight ranks: Summer Intern,
Graduate, Analyst, Junior Trader, Trader, Senior Trader, VP / Desk Lead,
Partner. Each rank has stat thresholds (risk, decision, knowledge, mood) and
tenure windows (minimum days before promotion is possible). The player is
evaluated for promotion daily; when they cross a threshold and have served
their tenure, a `QUEUE_PROMOTION` fires, then `REVEAL_PROMOTION` triggers
`PromotionCeremony.jsx` — a celebratory modal with rank-up animation. Each
rank carries different MD limits (`engine/mdLimits.js`: max position size, max
daily loss, max overnight exposure), unlocks new trading instruments
(spreads at Analyst, options at Trader), and grants a salary bump.

**City moves.** Players can be offered a transfer to another city via
`HeadhunterOffer.jsx` (driven by `engine/legacyTraders.js` and a recurring
offer-generation cycle). Accepting routes through `SET_CITY` and `CHANGE_FIRM`.
The player keeps their stats and equity but adopts a new MD, new firm, new
visual home. There is also `CareerForkScreen.jsx` for major branch decisions
(stay loyal vs. defect), and `OFFER_CAREER_TRACK` / `CHOOSE_CAREER_TRACK` for
specialization (e.g., become a derivatives specialist vs. a physical trader)
defined in `engine/specialisation.js`.

**Firm changes.** Beyond simple city moves, the player can found their own
firm at Partner rank via `FirmFoundingModal.jsx` (driven by
`engine/firmFounding.js`). This is the bridge to Tycoon — a Career save that
reaches firm-founding can convert into a Tycoon save.

**Retirement.** Two paths. Voluntary: at Partner rank, the player can hit
"Retire" from the menu, which queues `RetirementCountdownWidget.jsx` (a 30-day
wind-down period), then triggers `RetirementScreen.jsx`. Involuntary: the
"burnout" path via `SabbaticalScreen.jsx`, or the firing path via
`BankruptcyScreen.jsx` if equity hits zero. All three feed into
`engine/legacyTraders.js`, which saves the retiree to a global pool that other
careers can encounter as legacy NPCs.

### 1.4 The character world — humans on the screen

COmodex is built on named NPCs. The current cast:

- **The MD.** Each city has a fixed MD defined in `cities.js`. London is R.
  Hartwell ("Old-school City. Speaks in understatement."); Geneva is M. Voss
  ("Clinical, precise, reads every memo"); Singapore is K. Tan; Houston is
  J. McCready; New York is D. Goldstein; etc. Each MD has a speech style, a
  weekly meeting beat (`MDWeeklyConversation.jsx`, 351 lines), and a
  relationship score the player nudges via behavior.

- **Desk colleagues.** `DeskCharacters.jsx`, `DeskBanter.jsx`,
  `DeskCultureEvent.jsx`, `DeskPulse.jsx`, `DeskVoice.jsx`. Each city has 3–5
  named desk colleagues (the friendly junior, the rival who wants your seat,
  the senior who tolerates you, the analyst with insider tips). They drop
  trade ideas (`ColleagueTradeIdea.jsx`), banter on outcomes, and react to
  your wins and losses.

- **Rivals.** `RivalWatch.jsx`, `RivalLeaderboard.jsx`, `LegacyRival.jsx`,
  `engine/rivals.js`. The desk has a named rival whose P&L the player can see
  side-by-side. Beating them on a week or quarter is a felt moment; falling
  behind triggers a "they're pulling ahead" beat.

- **Mentors.** `MentorLetter.jsx`, `MentorsNotebook.jsx`. The player has a
  mentor — typically a retired senior who writes them a letter every ~30
  days commenting on recent trades. Letters are persisted and re-readable.

- **Legacy traders.** `engine/legacyTraders.js`. When a Career save retires
  or busts, the player is saved to a global pool with their signature
  commodity, P&L, and key trades. Future Careers encounter them as MDs,
  legends in old `CommodTimes.jsx` articles, or named headhunter offers
  ("R. Khan, who founded Khan Asset Management in your Singapore days, wants
  you back as a partner"). This is the *meta-progression* layer — it gives
  the game memory across runs.

- **NPC story arcs.** `engine/npcStories.js` (referenced in
  `NPCStoryCard.jsx`). Each NPC has a multi-beat story arc that unfolds over
  weeks — the rival's marriage trouble, the mentor's illness, the MD's
  succession battle. These give the desk human texture.

### 1.5 The market world — what's actually trading

**Commodities.** 17 commodities defined in `engine/commodities.js`:
Crude WTI, Brent, Natural Gas Henry Hub, EU Gas TTF, RBOB Gasoline, Heating
Oil, API2 Coal, Uranium U3O8, EU Carbon ETS, Gold, Silver, Platinum,
Palladium, Copper, Wheat, Corn, Soybeans. Each has a base price, volatility,
seasonality flag, regional flag (US / EU / Asia), category (energy / metals /
ag), and lore copy. Era weights bias which commodities are "live" in a run.

**Eras.** Six eras: Peak Oil, Green Transition, Inflation Shock, Sanctions
World, Soft Commodities, 2008 Replay. Each era biases starting prices, event
deck (sanctions-world has more geopolitical shocks; soft-commodities has more
weather), NPC dialogue, news ticker copy.

**Events.** Multiple engines feed the event queue:
`engine/events.js` (general daily card draws), `engine/weatherEvents.js`
(hurricanes, droughts, frosts), `engine/geopoliticalEvents.js` (sanctions,
embargoes, wars), `engine/economicSurprises.js` (CPI prints, Fed surprises),
`engine/phasedEvents.js` (multi-day crises like supply squeezes),
`engine/themeEvents.js` (era-themed flavor), `engine/leagueShocks.js`
(reused for league mode but defined here).

**Market mechanics.** `engine/prices.js` runs a daily price step per
commodity: drift + vol-scaled noise + event shocks + crowd-trade pressure
(small effect from player position). `engine/variables.js` tracks underlying
variables (USD strength, China demand, US shale rig count) that the player
can research via `RESEARCH_VARIABLE` to gain forward-looking edge.

### 1.6 The story world — narrative surfaces

**City arcs.** `CityArcCard.jsx` displays multi-week arcs unique to each
city: London's "FCA Inquiry", Singapore's "Typhoon Season", Houston's
"Permian Cracks". These arcs span 20–40 days, have 3–5 beats, and resolve
with a binary or branching outcome that the player nudges via stat checks.

**Commodity arcs.** `CommodityArcCard.jsx` and `engine/commodityArcs.js`.
Each commodity has multi-week story arcs tied to its real-world drivers —
"Copper supercycle", "Gas shortage", "Cocoa squeeze". Players who track an
arc earn an information edge on that commodity.

**Mentor letters.** `MentorLetter.jsx`. Monthly letters that comment
specifically on the player's last 30 days of trades. Persisted, archived,
re-readable.

**CommodTimes.** `CommodTimes.jsx` (198 lines) + `engine/commodTimes.js`.
An in-game newspaper that publishes 1–2 articles per week mixing real
market events, player-driven events, NPC stories, and legacy-trader profiles.
The visual treatment is FT-supplement: serif headlines, byline, dateline.

**Career timeline.** `CareerTimeline.jsx` (61 lines) — a simple scrubber
showing the major beats of the player's career: rank-ups, city moves, big
wins, big losses, mentor letters. `CareerStoryPanel.jsx` (192 lines) is the
deeper "narrative" view, listing chapters and key trades.

### 1.7 Skills, stats, factions, achievements

**Stats.** Four core stats per player: `risk`, `decision`, `knowledge`,
`mood`. Stats range 0–100. Trading actions move them: opening a leveraged
position bumps risk; nailing a thesis grade bumps decision; reading research
bumps knowledge; a good day or social event bumps mood. Bad outcomes lower
them. Stats gate rank progression.

**Energy.** A daily resource separate from mood. City visits cost energy
(visiting the trading floor costs nothing; the gym restores energy; the bar
costs energy but raises networking).

**Factions.** `FactionPanel.jsx`. Players accumulate standing with several
factions: their firm, the broader trading community, the press, regulators.
Factional standing drives event availability (good press standing = positive
FT mentions; bad regulator standing = inspections).

**Achievements.** `engine/achievements.js` (540 lines, 100+ achievements
defined). `AchievementPanel.jsx` and `AchievementsPanel.jsx` (two
panels, one is dead — needs cleanup) display them. Achievements are sticky
across saves at the profile level.

### 1.8 Persistence — ten slots, lifetime tracking, peakEquity

**Save slots.** Up to 10 (`MAX_CAREER_SLOTS` in `state/store.jsx`). Each is a
full game state snapshot. `listSlots()` returns metadata; `deleteSlot()`
removes one. Slots are serialized to localStorage; not yet synced to Supabase.

**Lifetime tracking.** Cross-save aggregates: total trades, total P&L, peak
equity ever, total years played, total achievements unlocked. This lives in
the `playerProfile.js` store, separate from the per-save state.

**peakEquity.** A per-save stat that tracks the all-time high equity for that
career. Drives certain achievements and the retirement memoir.

### 1.9 Visual surface — tokens vs. legacy

The recent design refresh introduced `styles/tokens.js` (gold, surface, ink,
status, type, motion). **Refreshed surfaces:** MainMenu, CareerHub, RunSetup
(partial), Onboarding (partial), the new card components in the daily loop,
the shared/BottomNav, the Promotion ceremony, the year-end ceremony. **Legacy
surfaces:** much of the trading floor (Markets, Positions, TradeModal),
deep-panel screens (CommodityDossier, ResearchPanel, CorrelationMatrix), and
many of the ~180 components in `src/components/`. There is visible drift
between the gold/serif refreshed style and the older slate/sans aesthetic.

### 1.10 Known bugs and fragility

- **DailyLoop.jsx is 1,833 lines.** A single file owning seven phases, six
  side effects, and a dozen modal triggers. Editing it is dangerous; merging
  branches that both touch it causes pain.
- **143 action types in store.jsx.** The reducer is 3,796 lines. New
  features tend to add a new action rather than reuse; consolidation is
  overdue.
- **Two AchievementPanel components.** `AchievementPanel.jsx` and
  `AchievementsPanel.jsx`. One is dead.
- **MARKET_HOURS gap on new cities.** Recently fixed but symptomatic — when
  cities are added, several detached lookups must also be updated.
- **Brief generator crashed on new commodities.** Recently fixed; same
  pattern as above.
- **Onboarding can be skipped via direct routing.** Players who deeplink can
  enter the day loop without a player name set.
- **Save slot deletion has no undo.** A misclick destroys a save.
- **No telemetry.** We don't know which phases players actually engage with,
  which features they ignore, or where they drop out.

That is the inventory. The next section judges it.

---

## SECTION 2 — WHAT'S WORKING / WHAT'S WRONG

The forensic inventory is neutral. This section is opinionated. It is the
ruthless honest read of where Career stands on day one of the design refresh.
It is the diagnostic the rest of this document treats. If the diagnosis is
wrong, the prescription will be too.

### 2.1 Five biggest strengths

**1. The tone is real.** The literary register — gold accents on near-black,
Playfair Display serifs on the marquee surfaces, MD dialogue clipped and dry,
CommodTimes laid out like the FT weekend supplement — is not just a coat of
paint. It is the *only* trading sim with this tone. Football Manager has the
spreadsheets; Wallstreet Survivor has the brokerage chrome; Yu-Gi-Oh card
games have the swelling music. COmodex has *taste*. That is moat-grade. Every
new feature has to earn its place inside this tone.

**2. The character bench has more bodies than the average mode in the
genre.** Ten cities, eight MDs, ~30 named desk colleagues across all cities,
six eras, a legacy-trader pool that grows with every retirement, NPC story
arcs in `engine/npcStories.js`. The seed of a populated world is real.

**3. The seven-phase day structure works as a *teaching* device.** A
brand-new player who sits through weekly → brief → situation → event →
trading → eod has been walked through the actual cognitive sequence a real
trader runs through: what does my week look like, what's the news, what's
the decision, what just happened, what do I do, how did it go. That
structure is a quiet pedagogical win.

**4. The roguelite framing is correct.** Career-as-roguelite (each run
ends, runs are seeded with Era + Archetype + City, legacy carries forward to
the next run) gives players permission to fail. They can run aggressive
strategies they wouldn't try in a "real" career because it's a *run*, not
their identity. The metaprogression layer (`engine/metaProgression.js`,
legacy traders, achievements, lifetime stats) gives the deaths weight.

**5. The maximalist year-end ceremony works.** Day 365: AnnualReview +
AnnualDeskAwards + YearEndBonus + AnnualTradingLetter + AnnualReportScreen.
It's overbuilt and that's *correct* — anniversary moments in long-form games
must feel huge. Stardew's seasonal festivals, FFXIV's expansion finales,
Persona's January 13th: this is the pattern. Career has the bones.

### 2.2 Eight biggest problems

**1. The front door is six clicks long.** Auth → Menu → CareerHub → RunSetup
→ Onboarding → DailyLoop. Two to four minutes of menus before the player sees
a price. Slay the Spire puts you in combat in 30 seconds. We are missing
~25% of new players right here.

**2. The first twenty minutes are great. Hour two grinds.** Situation cards
repeat. The brief uses 3–4 templates. Promotion is a slow drip. There is no
per-session "the needle moved" moment strong enough to drag a tired player
back to the desk at 11pm. Compare OSM (your league position changed since
yesterday), Stardew (today's weather is new), Hades (you unlocked a weapon
aspect). Career has *meta-progression* but no *daily payoff*.

**3. 182 components in `src/components/`, ~30 commodities of stories in 17
commodities of code.** The depth-to-surface ratio is inverted. We have
182 React files implying a Football Manager-sized world; we have the actual
content density of a small indie. The product *feels* rich at the menu and
*thin* by hour eight. Every new component without new content widens this
gap. **The fix is content density, not new UI.**

**4. Late-game is empty.** The eight-rank ladder runs intern → graduate →
analyst → junior → trader → senior → VP → partner. The first three are a
slow drip. The middle three are the meat. **VP and Partner are barely
implemented.** The player who reaches them finds an empty stage. Firm
founding exists in code but is rarely encountered. Mentorship of juniors as
a Partner mechanic doesn't exist yet.

**5. The MD is the most underused asset.** Each city has a named MD with a
speech style and a weekly meeting. That MD should be the player's
*relationship anchor* — the central NPC of the run. Today, the MD shows up
on Mondays, Fridays, and at rank-ups. They should be in the player's
peripheral vision *every day*. The MD's reaction to the player's last trade
should land before the trade closes. The MD should be the second character
on the screen, not a once-a-week visitor.

**6. The retire-to-memoir loop is invisible.** Players who reach retirement
get `RetirementScreen.jsx` and their save shifts to a "completed" state.
There is no exportable artefact. No PDF. No shareable link. No "your career
as a magazine cover." The retirement moment is the *single most valuable
shareable moment in the entire product* and we waste it.

**7. Daily mission and weekly forecast are disconnected from the player's
actual story.** Today's mission could be "make three trades in copper" while
the player's actual story this week is a London regulatory arc on
natural gas. The mission ignores the arc; the arc ignores the mission. They
read like two separate games stapled together.

**8. Onboarding gates personality.** New players pick archetype + era + city
*before they've placed a trade*. They have no basis for the choice. They
pick whatever sounds cool and immediately regret it three days in when
they realize "The Mercenary" actually means "no MD relationship." Choices
should be earned, not assigned.

### 2.3 Visual debt

The refresh introduced `styles/tokens.js` (gold/surface/ink/status/type/
motion) and applied it cleanly to: MainMenu, CareerHub, RunSetup (partial),
Onboarding (partial), the new shared cards, BottomNav, PromotionCeremony, the
year-end ceremony. Everything else — the trading floor (Markets, Positions,
TradeModal), the deep panels (CommodityDossier, ResearchPanel,
CorrelationMatrix), the side modals — is on the old slate/sans aesthetic.
The drift is *visible* the moment a player crosses from CareerHub into
DailyLoop. This is the most fixable problem in the product and the most
prestige-degrading: a player who sees clean gold typography at the menu and
slate spreadsheet chrome at the desk concludes "oh, this is half-built."
**One sprint of token-application across the daily loop surfaces would do
more for perceived quality than any new feature.**

### 2.4 The depth/accessibility tension

Career carries the *deep* mode of the product. It is the place where a
serious player can sink 300 hours and still find new strategy. That depth
is *correct* — it is the moat. But the same surface that serves the 300-hour
player must onboard the 0-hour player who has never opened a chart. These
goals fight. The historical resolution in this codebase has been "add a
tutorial gate that the new player has to clear before reaching the real
game." That is the wrong resolution. The right resolution is **progressive
disclosure**: the first session has one chart, one button, one trade. The
second session adds the brief. The third adds the situation card. By
session ten the player is using all seven phases, all sixteen commodities,
all four side panels — but each system arrived *after* they had earned it,
not before. **A trading sim that needs a 4-minute tutorial to reach the
first trade has already lost.**

### 2.5 The risk of collapsing into the Online Competitive mode

Today, Leagues mode is structurally a re-skin of Career: same day loop,
same rank ladder, same MD relationships, same lifestyle systems, just
date-locked and shared-seed. The substrate *pulls* the modes together. If
Career and Leagues continue to share their daily phases verbatim, the
player will notice within a week that they are playing one game in two
wrappers, and they will pick whichever wrapper has the social hook (Leagues)
and stop opening the other (Career).

The mitigation is *not* to make Career and Leagues structurally identical
and call it "consistency." The mitigation is to make Career visibly,
texturally *different* in the moments that matter: the story arcs, the
NPC depth, the retirement memoir, the mentor relationship, the era flavor.
**Career should feel like a novel. Leagues should feel like a season of
fantasy sports.** They share the trading engine. They share nothing else
that matters.

If we let that collapse happen, we lose Career — and with it the patient
craft-trainer audience the product's vision document opens with. Don't.

