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

---

## SECTION 3 — TWENTY HUGE FEATURES

This is the build list. Each feature is a dramatic change, not an incremental
polish. Each is sized roughly equally and each carries the same metadata:
problem, mechanics, UI, real-world benchmark, file paths, why it is dramatic,
risk, effort, dependencies. Features are listed roughly in the order they
should be considered for sequencing — but Section 6 has the actual 6-month
build order.

---

### Feature 1: The Ninety-Second First Trade

*Pitch.* The new player places their first trade — and feels its outcome —
within ninety seconds of clicking the sign-in button. No archetype picker, no
city selector, no character creator first.

**The problem.** Today, a new player crosses six screens (auth → menu →
CareerHub → RunSetup → Onboarding → DailyLoop) before they see a chart. Two
to four minutes of menus before the product proves it is interesting. The
choices we ask them to make (Era? Archetype? City?) are choices they have no
basis for making. Most drop here. The Vision document's "Minute 1" passage
is the spec; we haven't built it.

**Mechanics.** First sign-in dumps the player straight into a *pre-built*
day-one scenario: London desk, R. Hartwell as MD, three commodities visible
(crude, gold, copper), one situation already drawn, one trade button. A
guided overlay walks them through: "Here's today's signal: crude is up on a
supply scare. The desk thinks it's overbought. You can buy, sell, or pass."
They pick. The market moves. They make or lose money. MD reacts in one line.
End of day one. Total clicks: three. Total time: 90 seconds. *Then* — and
only then — the game asks them to name themselves, pick an archetype, and
choose where they want to wake up tomorrow. The full RunSetup happens on day
three, after the player has earned the right to care. The first three days
are scripted: day one is the introduction (London, default MD), day two
introduces the brief and the situation card, day three offers the
"customize your career" upgrade where Era/Archetype/City become real choices
with the player now understanding what each axis means.

**UI/UX.** A new full-screen onboarding sequence (`FirstTradeWalkthrough.jsx`
already exists as a skeleton, 1 file; this is the dramatic expansion of it).
Tutorial overlay uses arrows + spotlight, never blocks the chart. The "name
yourself" moment happens after the first close, framed as the desk's HR
form: "We need a name for the paperwork." The day-three upgrade screen is
the *moment* where mode-shape becomes visible — the player picks once and
the run reshapes around them.

**Real benchmark.** *Slay the Spire's* first combat: you are dropped into
a fight on a default character, you learn the verbs by using them, character
selection unlocks afterwards. *Hades's* first run: you fight your way out of
Tartarus before the game shows you any meta UI. *Balatro's* opening hand
teaches scoring by playing, not by tutorial.

**Files.** `src/components/FirstTradeWalkthrough.jsx` (expand from
skeleton), `src/components/Onboarding.jsx` (rewrite — defer name to post-
first-trade), `src/components/RunSetup.jsx` (move to day-three offer rather
than mandatory front door), `src/App.jsx` (rerouting), `src/state/store.jsx`
(new `FIRST_TIME_FLOW` action and gate).

**Why dramatic, not incremental.** The current Onboarding *requires* a
character before play. Removing that requirement is not a polish — it is a
re-architecture of the front door. It also requires the run-setup screen to
be re-conceived as a *mid-game offer* rather than a mandatory step.

**Risk.** Medium — the rest of the codebase assumes `state.name` and
`state.cityId` are set at game-start. We need defaults that survive until
the player chooses. **Effort.** L. **Dependencies.** None. **First.**

---

### Feature 2: The Cinematic Day One Briefing

*Pitch.* Day one of every run opens with a 30-second cinematic that frames
the era, the city, the MD, and the macro setup — like the prologue of a
prestige TV show.

**The problem.** Today, day one starts with the same brief screen as day
two and day two hundred. There is no *opening*. Players don't feel they
are starting *anything*. The Era choice (Peak Oil, Sanctions World, etc.)
has rich lore in `data/eras.js` that the player never sees. The MD has a
"style" string that nobody reads. The city has "places" data that defines
mood. None of this lore lands.

**Mechanics.** New full-screen sequence at day 1 of every Career save. Four
slides, each ~7 seconds, click-to-advance: (a) the year and the era, with a
single defining headline ("July 2008. Oil at $147. Everyone you know is rich
and you've just been hired."); (b) the city, with a photographic establishing
shot and one line of place flavor ("Singapore. Marina Bay. The Asian session
opens at 9 a.m. and you are expected at the desk at 8."); (c) the firm and
the MD, with the MD's photograph (or stylized portrait) and a quoted line in
their characteristic register ("'Don't make money on day one. Just don't
lose any.' — R. Hartwell, MD."); (d) the player's seat and the desk's
expectation ("You have $50,000. The desk's annual target is $5m. You're one
of seven. Show us what we hired."). For Era-themed runs (Sanctions World, 2008
Replay), add a fifth slide: the era's foundational news event.

**UI/UX.** Slow fade-ins, gold serifs, real photography or stylized
illustration. Optional ambient audio (city sound, distant phones). A small
"skip intro" link bottom-right for repeat players. Re-watchable from a
"Cinematic" menu under the Save's About panel. The slides should feel like
the cold open of a prestige drama — title cards, not splash screens.

**Real benchmark.** *Disco Elysium's* opening sequence. *Hades's* first-run
narration. *Persona 5's* prologue. *Mad Men's* title sequence. The cinematic
that says "you are entering a *world*."

**Files.** New `src/components/DayOneCinematic.jsx`, new `src/data/
cinematicSlides.js` (per-era, per-city slide content). Hook into `DailyLoop`
to render on `dayIndex === 1`.

**Why dramatic.** Today, every run starts identically. This makes each run's
opening *belong* to that run's era and city. Re-playability rises because
two careers in different eras *feel* different from the first second.

**Risk.** Low. **Effort.** M. **Dependencies.** Photography or
illustration sourcing for ten cities × six eras.

---

### Feature 3: The Live MD

*Pitch.* The MD reacts in real time, in dialogue, to every trade — a typed
line appears in the corner of the screen as you close a position, in
character.

**The problem.** The MD shows up on Mondays (`MondayMeetingScreen`),
Fridays (`MDWeeklyConversation`), at rank-ups (`PromotionCeremony`), and
when limits breach (`MDLimitAlert`). Between those, they're absent. The
player's most important NPC is invisible 80% of the time. Compare to *Stardew*
where Robin's reactions are everywhere, or *Persona* where every NPC line is
delivered in voice. The MD is the single most underused asset in the entire
product.

**Mechanics.** A persistent MD chat strip pinned to the bottom-right of the
trading screen, ~280px wide, ~80px tall. After every close, the MD types a
one-line reaction in their voice. Examples: Hartwell after a big win — "Good
trade. Don't get used to it." Voss after a panic-close — "We'll discuss this
in my office Friday." Tan after a loss inside MD limits — "Acceptable. Next."
The reactions are templated by trade quality × MD personality × current
relationship score (defined in `engine/mdLimits.js` and the MD's `cities.js`
entry). 30+ templates per MD, randomized so the same line doesn't appear in
two consecutive days. The MD also reacts to *event cards* (a sanctions hit
to a sector you're long in), to *missed opportunities* (a copper rally you
didn't catch — "You were watching that one, weren't you?"), and to *daily
mission completion*.

**UI/UX.** Small avatar + name + typing indicator, then the line lands. The
strip can be collapsed to a single line. Clicking the strip opens a longer
conversation modal where the MD elaborates (re-using `MDWeeklyConversation`).
A bell-icon notification when the MD has unread reactions stacked.

**Real benchmark.** *Hades's* boss banter in real time as you fight. *NBA
2K's* commentary team reacting to plays. *Persona 5's* Morgana's running
commentary. The MD becomes the *narrator* of the day rather than a Friday
visitor.

**Files.** New `src/components/MDLiveStrip.jsx`. New
`src/engine/mdReactions.js` (template bank, picker by trade quality + mood
+ relationship). Hook into `CLOSE_POSITION` reducer in `store.jsx` to
trigger a reaction selection.

**Why dramatic.** Converts the MD from periodic ceremony into ambient
presence. The player's relationship to the MD becomes the spine of the run.
Without this, the MD is set dressing. With this, the MD is the run's
co-protagonist.

**Risk.** Medium — writing 30+ lines per MD × 8 MDs = 240+ lines. Quality
must be high or the magic dies. **Effort.** L. **Dependencies.** Feature 4
(career memoir uses MD lines as material).

---

### Feature 4: The Career Memoir

*Pitch.* When a Career retires, the player downloads a beautifully typeset
PDF that tells the story of their career — chapters, charts, quotes, the
big trades — written in the voice of a posthumous biographer.

**The problem.** Retirement today routes to `RetirementScreen.jsx` and the
save shifts to a "completed" state. There is no artefact. No shareable. No
keepsake. This is the single most valuable shareable moment in the product
and we waste it. The Vision document's "Year 2" passage explicitly calls
out "three retired Careers archived as exportable PDFs — her trading
memoir." A retired Career today is just a deleted save with nostalgia.

**Mechanics.** On retirement, the game compiles the player's full
`CareerStoryPanel` history, every mentor letter, every CommodTimes article
that mentioned them, every legacy-trader event, every rank-up ceremony, and
every big trade (top 10 P&L closes), into a structured PDF using `react-pdf`
or a server-side render. The PDF has 12–20 pages: cover (name, dates,
final rank, photograph), prologue (era + first day), one chapter per city
they worked in, a portfolio gallery (the 10 best trades as story beats with
P&L curves), a "characters" section (every MD they worked under, every
named rival, every mentor), and an epilogue (the retirement scene + the
mentor's final letter). Typeset in serif, gold accents, FT supplement
register. The biographer-narrator voice ("Hartwell never trusted him on
crude, but the gold trade in March of his fourth year is still talked about
in the Square Mile.") is generated from per-NPC opinion templates.

**UI/UX.** Retirement screen now ends with a "Compile Memoir" button that
shows a 5-second progress reel ("Gathering trades… Selecting chapters…
Setting type…"). Then a preview, then download. PDF link is also persistent
in the player's profile under "Hall of Fame." A shareable web-version URL
lets the player post their career to social media without forcing a PDF.

**Real benchmark.** *Crusader Kings III's* end-of-game dynasty chronicle.
*Football Manager's* end-of-career retrospective. *Spotify Wrapped*. *RuneScape*
adventure logs. The artefact is the bridge between "the player closed the
game" and "the player showed three friends and recruited them."

**Files.** New `src/engine/memoir.js` (compiler), new `src/components/
MemoirPreview.jsx`, integrate `react-pdf` or `@react-pdf/renderer`.
`RetirementScreen.jsx` adds the compile button.

**Why dramatic.** Today retirement is a quiet ending. This makes it a
*launch event* — the player's keepsake becomes the product's recruitment
collateral. One memoir on Twitter is worth more than any ad spend.

**Risk.** Medium — PDF rendering can be finicky. **Effort.** L.
**Dependencies.** Feature 3 (MD lines feed memoir quotes), Feature 6
(career timeline scrubber data feeds chapters).

---

### Feature 5: The Mentor's Notebook (Expanded)

*Pitch.* The mentor is a real, named character with a multi-year arc — they
remember your mistakes, callback to your wins, write letters that change
register as you grow, and ultimately retire and pass you their notebook.

**The problem.** Today's `MentorLetter.jsx` (104 lines) and
`MentorsNotebook.jsx` exist but are thin. Letters arrive on a regular
cadence and read like Mad Libs. The mentor doesn't *remember*. The
relationship doesn't *progress*. There's no payoff to a mentor relationship
that has lasted a year of in-game time. A player who reads three mentor
letters has seen the entire pattern.

**Mechanics.** The mentor (assigned at run start, picked from a small bank
of named retired traders defined in a new `src/data/mentors.js`) accumulates
*memory*: specific trades the player made, specific mistakes, the player's
relationship arc. Letters arrive every ~30 days. Each letter has three
sections: (a) *reaction to recent trades* — "I saw you doubled down on
copper after the China data. You did the same thing in February. Stop
doing that."; (b) *a teaching beat* — a market principle illustrated by the
player's own behavior; (c) *a personal beat* — the mentor's own life arc
(retirement, illness, a son who's also a trader, a fight with his old MD).
Over time the register shifts: warm and supportive early, demanding
mid-career, peer-to-peer by Senior, and finally a "passing the torch"
letter at Partner where the mentor literally bequeaths their physical
notebook. The notebook itself becomes a persistent in-game artefact: an
in-app book the player can read cover-to-cover, with bookmarks, that grows
page-by-page over the run. Earlier letters become annotated by the player's
later self.

**UI/UX.** Letters land in a dedicated inbox with a red-dot notification.
Each letter is presented as actual letterhead — typeset, handwritten
signature, occasional underlines and margin notes. The Mentor's Notebook
opens as a full-screen book UI with chapter dividers per career year and a
table of contents. The "passing the torch" moment at Partner triggers a
unique ceremony screen.

**Real benchmark.** *Disco Elysium's* skill voices that remember. *Outer
Wilds's* ship log that grows. *Death Stranding's* Heartman's letters. *Persona
5's* Confidants where each rank changes the relationship register. The
mentor becomes the player's *second self* across the run.

**Files.** Expand `src/components/MentorLetter.jsx`,
`src/components/MentorsNotebook.jsx`, new `src/engine/mentorMemory.js`,
new `src/data/mentors.js`.

**Why dramatic.** A mentor that *remembers* is a different creature than a
mentor that *messages*. Converts the relationship from cosmetic to spine.

**Risk.** High writing cost — at least 8 mentors × 12 letters each = ~100
hand-written letter templates. **Effort.** XL. **Dependencies.** Feature 3
(MD reactions establish the personality engine).

---

### Feature 6: The Career Timeline Scrubber

*Pitch.* A horizontal, zoomable timeline that lets the player scrub through
their career year by year, day by day, with key moments pinned — and click
into any pinned moment to replay that day.

**The problem.** `CareerTimeline.jsx` today is 61 lines — a flat list of
rank-ups. There is no way to *re-live* the career, no way to find "the day
I shorted gas during the Texas freeze," no way to feel the *shape* of the
career as a whole. Long-form games need a way for the player to see their
own narrative.

**Mechanics.** A horizontal scrubbable timeline, defaulting to "career"
zoom level (one tick = one month), zoomable to "year" (one tick = one week)
or "month" (one tick = one day). Pinned moments are auto-detected: rank-ups,
city moves, peak-equity days, max-drawdown days, big P&L closes (top 5%),
mentor letters received, MD relationship inflection points, CommodTimes
appearances, achievements unlocked. Each pin shows an icon (gold for wins,
red for losses, blue for narrative). Clicking a pin opens a "that day"
modal showing the day's brief, the trade(s) made, the close, the MD's
reaction, the news. Player can also drop their own custom pins ("the
freeze trade," "Hartwell promotion") with notes. Scrubber can be locked to
specific filters (only show P&L peaks, only show narrative beats).

**UI/UX.** Full-screen view accessible from a "Story" button in the top
nav. The timeline is a wide horizontal band with the player's equity curve
as the background line and pins as glyphs. Hovering a pin reveals a
tooltip; clicking opens the day modal. A small mini-timeline in the corner
of the daily loop's headers shows current position in the career.

**Real benchmark.** *Football Manager's* career history scrubber. *Crusader
Kings III's* dynasty chronicle scrubber. *iOS Health app's* daily-zoom-down
scrubber. *Stardew Valley's* end-of-year summary.

**Files.** Expand `src/components/CareerTimeline.jsx`, new
`src/engine/timelinePins.js`, new `src/components/DayReplayModal.jsx`,
small mini-timeline component in `src/components/shared/`.

**Why dramatic.** Today the player has *no* way to see their career as a
whole. This makes the career *legible* — the player can see the shape, find
the peaks, and feel the arc. Without this, the career is a number that
goes up and down; with this, it's a *story* the player owns.

**Risk.** Low. **Effort.** L. **Dependencies.** Feeds Feature 4 (memoir
uses pinned moments as chapter material).

---

### Feature 7: The Personalised Morning Brief

*Pitch.* The morning brief is rewritten every day to reflect *your*
positions, *your* recent trades, and *your* watchlist — not just the
market's generic top movers.

**The problem.** Today's `BriefSignalCard.jsx` reads `engine/brief.js`,
which picks the top three market signals without reference to the player's
state. A player who is short gold sees the same brief as a player who is
long gold. The brief is generic. It feels written by a wire service, not
by the player's analyst.

**Mechanics.** Rewrite `engine/brief.js` to compose the brief as a stacked
priority queue: (a) *position alerts* — overnight movement on your open
positions, especially ones that hit your price alert, ones that crossed
your stop, ones the news ticker mentions; (b) *watchlist alerts* — moves on
commodities you've recently researched, traded, or set alerts on; (c)
*macro context* — the top one or two market-wide signals; (d) *yesterday's
follow-up* — how the trade you closed yesterday is faring overnight (if
you closed early, did the move continue?). Each section gets one or two
lines in the analyst's voice. The brief now reads like a personal analyst
note rather than a market digest. Add a brief-writer NPC ("Adrian," your
desk analyst) with a fixed voice and a small photo, who is *the* author of
every morning brief.

**UI/UX.** The morning brief now opens with "Good morning, [name]" and
Adrian's byline. Each section uses the same FT-supplement typography.
Position alerts get a small inline P&L delta. Yesterday's follow-up
includes a "you closed too early / you closed at the peak" judgement line.

**Real benchmark.** *Bloomberg's* personalized intraday alerts. *Slack's*
unread-summary digest. *Strava's* monthly digest. The brief feels *for the
player*, not *at the player*.

**Files.** Rewrite `src/engine/brief.js`, expand
`src/components/BriefSignalCard.jsx`, new `src/components/AdrianByline.jsx`,
new `src/data/briefWriter.js` (Adrian's voice templates).

**Why dramatic.** Converts the brief from a generic news widget into a
personal-analyst note. Doubles the felt depth without adding any new
content surface.

**Risk.** Low. **Effort.** M. **Dependencies.** Feature 3 (analyst NPC
fits the same personality engine).

---

### Feature 8: The "Where Were You When" Moments

*Pitch.* Two or three times a career, a market event happens that is so
big it is *historic*. The game pauses, freezes the screen, and asks the
player to remember where they were and what they did. Years later, the
memoir asks again.

**The problem.** Big events today (a 2008-style crash, a sanctions shock,
a flash crash) fire as `GeopoliticalCrisisScreen.jsx` modals and then
proceed normally. The player handles them, the market resumes, the game
moves on. There is no *weight* — no recognition that this moment will be
talked about for the rest of the career.

**Mechanics.** Specific events in `engine/geopoliticalEvents.js` and
`engine/economicSurprises.js` are tagged `historic: true`. When one fires,
the screen freezes, the music drops, a full-screen modal opens with: the
event headline ("MARCH 16, 2008. BEAR STEARNS COLLAPSES."), a real-feeling
contextual paragraph, and a single text input: "What do you do?" The
player types a short note (optional). The choice the player then makes —
hedge, double down, go to cash, hold — is *recorded* in
`state.historicMoments`. Years later, the mentor's letter references it
("I remember March 2008. You went to cash. That's why you survived.").
The memoir has a dedicated "Historic Moments" chapter with the player's
real-time notes preserved. The CommodTimes runs a retrospective
("Five Years After the Crash") that quotes the player's note.

**UI/UX.** Full-screen dark modal, music drops to silence, slow text
animation on the headline. The player's typed note appears in their
notebook the next day. A small "Historic Moments" badge appears on the
career timeline at that pin.

**Real benchmark.** *Death Stranding's* mission cutscenes that freeze
ambient music. *Mass Effect's* virmire moment. *Disco Elysium's* skill
check failures that the game keeps quoting back. *Football Manager's*
narrator notes after a cup final.

**Files.** Tag events in `src/engine/geopoliticalEvents.js`,
`src/engine/economicSurprises.js`. New `src/components/HistoricMomentModal.jsx`.
New `state.historicMoments` array in `store.jsx`. Feeds back into Feature 4
(memoir) and Feature 5 (mentor letters).

**Why dramatic.** Creates the player's *war stories* — the moments they
tell their friends about. Without these, every event is the same weight.

**Risk.** Medium — requires careful selection of which events get the
tag (too many = devalued; too few = invisible). **Effort.** M.
**Dependencies.** Features 4 and 5 (callbacks).

---

### Feature 9: The Friday Cocktail

*Pitch.* Every Friday evening, the game shows a beautifully-designed
weekly digest — Spotify Wrapped for the trading week — that summarizes the
five days in a way the player wants to screenshot.

**The problem.** Today, Friday closes with `WeeklyReckoning.jsx` (grading
the Monday forecast) and a Monday recap (`MondayRecap.jsx`). Neither is a
*moment*. There's no felt end-of-week reward. The player who survives a
brutal week and gets only a "your forecast was wrong" screen doesn't feel
the relief or the catharsis of a week ending.

**Mechanics.** New `FridayCocktail.jsx` screen, triggered on the close of
the fifth trading day each week. The screen is a vertical scrolling
narrative: (a) the week's headline ("A Week of Two Halves"); (b) P&L curve
with the week's high and low marked; (c) best trade — name, P&L, a quote;
(d) worst trade — name, P&L, a charitable framing; (e) week's biggest
market mover (commodity-level); (f) week's MVP — the colleague or NPC who
most influenced the week; (g) the desk's one-line take on you; (h) MD's
one-line take on you; (i) what's coming next week (one teaser from the
catalyst calendar); (j) a shareable card the player can export. Each
section uses gold-on-dark typography, big serif numbers, and a unique
sound cue.

**UI/UX.** Full-screen, slow auto-scroll with optional manual scrub. The
shareable card at the bottom is sized for Instagram Stories (1080×1920)
and Twitter (1200×675) — two formats, one tap. The screen is dismissible
after 30 seconds but most players will sit through it.

**Real benchmark.** *Spotify Wrapped*. *Strava's* weekly recap. *Apple
Fitness's* monthly summary. The Friday Cocktail is the *anticipation
moment* the rest of the week builds toward — the Mon-Thu social hook the
Vision document complains about not existing.

**Files.** New `src/components/FridayCocktail.jsx`, new
`src/engine/weeklyDigestComposer.js`, hook into the day-close flow in
`DailyLoop.jsx`. Re-use `ShareableMoment.jsx` for the export card.

**Why dramatic.** Today, the week ends without ceremony. This makes Friday
the most-anticipated screen of the week, and the screen most likely to
land on a friend's phone.

**Risk.** Low. **Effort.** M. **Dependencies.** None.

---

### Feature 10: Crisis Playbook

*Pitch.* When the market panics — a flash crash, a circuit breaker, a
geopolitical shock — the trading floor enters "Panic Mode" with a
structured set of options that turn chaos into a *decision*, not a freeze.

**The problem.** During a crisis (a `GeopoliticalCrisisScreen` event, a
flash crash, a phased event escalation), the player is presented with the
news but the trading UI stays normal. New players freeze — they don't
know whether to hedge, to wait, to sell. Veteran players spam-click. The
crisis is the *most interesting* moment of any trading day but it's
under-supported.

**Mechanics.** When a crisis fires, the UI shifts into Crisis Mode: the
chart background goes red, the news ticker becomes a single dominant
banner, the trading panel collapses into a *Crisis Playbook* — a vertical
set of four pre-built options: (a) *Hedge* (auto-builds an inverse
position sized to half your largest open exposure); (b) *Hold* (an
explicit "do nothing, ride it out" choice with a note); (c) *Cut* (close
your most exposed position at market); (d) *Lean In* (add to your
position at the new price). Each option shows its expected risk-of-ruin
percentage and the historical hit rate ("Hedging worked in 6 of the last
10 sanctions shocks"). The player picks one or escapes back to full
trading. The playbook is persisted to the day's debrief — the player can
see "in the Q3 panic I picked Hold and it worked."

**UI/UX.** Full-screen takeover with red accent (only red surface in the
product). Big serif headers. Each option is a large card. A 30-second
timer ticks down with a soft pulse — the player can pick any time, but
the timer creates the felt urgency. After the pick, the screen fades
back to normal trading.

**Real benchmark.** *XCOM 2's* overwatch panic moments. *Hades's*
death-defiance triggers. *Slay the Spire's* event cards that pause the
combat. The Crisis Playbook turns the worst moments of the game into the
most *interesting* moments of the game.

**Files.** New `src/components/CrisisOverlay.jsx` (skeleton exists),
expand `src/components/CrisisPlaybook.jsx` (skeleton exists). Hook into
`engine/geopoliticalEvents.js`, `engine/economicSurprises.js`,
`engine/phasedEvents.js`.

**Why dramatic.** Today the crisis is a notification. With this, the
crisis is a *moment* — the most felt 30 seconds of the week.

**Risk.** Medium — risk-of-ruin math must be accurate or it teaches the
wrong lesson. **Effort.** L. **Dependencies.** Feature 8 (historic
moments often *are* crises and the two systems must compose, not
conflict).

---

### Feature 11: The Visual Trading Floor

*Pitch.* Replace the abstract panel-grid of the daily loop with a stylized
top-down or isometric view of an actual trading floor — your desk, your
colleagues' desks, the MD's office, the boardroom — that the player can
*see* and *move through*.

**The problem.** Today's daily loop is a stack of cards. The "trading
floor" is a metaphor; the player never sees it. The named colleagues in
`DeskCharacters.jsx` have no physical presence. The MD's office, mentioned
constantly, is invisible. The City "places" data in `cities.js` (desk,
canteen, mdOffice, research, bar) is loaded but only used for stat
calculations.

**Mechanics.** A new screen — accessible from a "Floor" button in the nav
— renders the player's current city as a stylized isometric or top-down
view. Each city has its own art (London is dark wood and brass, Geneva is
glass and aluminum, Singapore is open-plan glass with skyline visible,
Houston is shale-country sterile). The player's avatar stands at their
desk. Colleague avatars stand at theirs, each with a name plate. The MD's
office is visibly across the floor. The player can click any character to
trigger a conversation (re-uses dialog systems), click their own desk to
open trading, click the MD's door to walk to it (a 2-second animation, MD
greets them), click the canteen to take an energy break. Each click is a
*minor action* that costs no time but builds presence. Once a day, an
ambient event fires on the floor — a colleague stands up to celebrate a
trade, a junior breaks a phone receiver, the MD storms out. These are
silent ambient animations that just *happen*. The floor view doubles as
the city's "home" surface.

**UI/UX.** A 1280×720 isometric canvas (or full-screen on desktop). Pixel
art or stylized vector. Subtle ambient audio loop (phones, low chatter,
typing). Click interactions use the existing dialog systems. A small
mini-map shows the floor layout for orientation. The player can choose to
view from the trading panel instead — the floor is *additive*, not
replacement.

**Real benchmark.** *Stardew Valley's* town map. *Two Point Hospital's*
isometric floor. *Disco Elysium's* district views. *Hades's* House of
Hades. The trading floor becomes a *place*, not a metaphor.

**Files.** New `src/components/TradingFloor.jsx`, new `src/data/floorArt/`
(per-city sprite sets), new `src/engine/floorAmbient.js`. Hook into
`DailyLoop.jsx` as an alternate-view toggle.

**Why dramatic.** Today the world is invisible. With this, the world is
*seen*. Every other narrative system in the product becomes more powerful
when the player has a place to project it onto.

**Risk.** High — art is expensive and slow. **Effort.** XL.
**Dependencies.** None blocking, but pairs strongly with Feature 12 (city
flair) and Feature 3 (Live MD).

---

### Feature 12: City Flair — Each City Feels Different

*Pitch.* Each of the ten cities has its own visual, narrative, and
mechanical signature so distinct that a screenshot of the daily loop
betrays which city you're in.

**The problem.** Today all ten cities share the same daily loop, the same
brief layout, the same event cards, the same ambient news. The MD's name
changes; almost nothing else does. London and Singapore play identically.
The Vision document's "your league is the WhatsApp group" pitch relies on
players having *different stories* — and that demands cities that *feel*
different.

**Mechanics.** Each city gets a per-city overlay: (a) **palette shift** —
London leans amber-gold and dark wood; Singapore leans cool steel-blue
and white; Houston leans bone-pale and rust; Geneva leans aluminum and
glacier-blue; Lagos leans red earth and gold; Dubai leans desert ivory
and brass. (b) **regional event deck** — Singapore gets more typhoon
events; Houston gets more shale/oil-patch events; Geneva gets more
regulatory events; London gets more press-leak events; New York gets more
hedge-fund-rivalry events. (c) **city-specific NPCs** — each city has 3–5
exclusive characters who only appear there (the Lloyds underwriter in
London, the UN delegate in Geneva, the wildcatter in Houston). (d)
**ambient news copy** — `CommodTimes` runs city-flavored headlines based
on current city. (e) **city dread** — each city has a recurring background
anxiety: Singapore (typhoons, regional crises), Houston (shale dread, gas
crashes), London (FCA inquiries), Geneva (regulatory cycles), Lagos
(infrastructure failures, oil theft), Dubai (regional war risk).

**UI/UX.** The palette shift applies through token overrides: each city
loads a `cityTokens.js` extension that adjusts the gold/surface tokens
slightly. The header of every screen shows a small city-specific glyph
(Big Ben, Marina Bay Sands, Oil Derrick, Jet d'Eau). Background ambient
in the floor view changes per city.

**Real benchmark.** *Yakuza's* Kamurocho vs. Sotenbori vs. Onomichi —
each city *feels* different. *Final Fantasy XIV's* zone leitmotifs.
*Civilization VI's* leader-themed UI accents. *Football Manager's*
nation-specific affordances.

**Files.** Per-city extension files under `src/styles/cityTokens/`,
per-city event filtering in `engine/events.js`, expanded `cities.js` data,
new per-city NPC banks under `src/data/cityNPCs/`.

**Why dramatic.** Today every city is functionally identical. With this,
the city becomes the run's *setting*, not its skin.

**Risk.** Medium — risk of feeling stereotyped if not handled with care
(consult members from each region). **Effort.** XL. **Dependencies.**
Feature 11 (floor view) compounds the impact.

---

### Feature 13: The Long-Term Arc — Who Are You Becoming?

*Pitch.* Around year 3 of a career, the game offers the player a
character-defining choice that bifurcates their late game: become a CEO,
a professor, a fund manager, a burnout, or a Wall Street ghost.

**The problem.** Late game (VP, Partner) is empty. The eight-rank ladder
ends at Partner and then… what? Today, the only late-game choice is
"retire." There's no felt arc to the back half of the career. Players who
reach VP feel they've finished the game.

**Mechanics.** Around the start of year 3 (day ~700+) and conditional on
rank ≥ Senior, a new screen (`LongTermArcChoice.jsx`) offers five paths:

1. **The CEO Path.** Stay at the firm, climb to managing partner, run the
   business. Late-game mechanics: hiring, firm strategy, sector
   allocation. Bridges to Tycoon mode.
2. **The Founder Path.** Leave and start your own firm. Late-game
   mechanics: fund raising, founding team, first LP. Bridges to Tycoon
   mode in a different shape.
3. **The Professor Path.** Leave for academia. Late-game mechanics: write
   research papers, advise governments, become a media talking head. The
   `ExpertTake.jsx` panel becomes *you*.
4. **The Whale Path.** Become a celebrated solo trader, a Soros figure.
   Late-game mechanics: huge solo positions, market-moving trades, FT
   profiles. The `CommodTimes` writes about you weekly.
5. **The Burnout Path.** The trading life claims you. Late-game mechanics:
   declining mood, sabbatical offers, an early retirement that feels
   chosen, not forced. The mentor's letters become concerned. This is the
   *honest* path the product owes the player.

Each path unlocks 30–50 days of unique events, dialog, screens, and
endings.

**UI/UX.** The choice screen presents the five paths as cards with their
trade-offs (CEO is corporate; Founder is risky; Professor is quiet;
Whale is loud; Burnout is honest). The player can defer the choice for
up to 60 days but can't avoid it forever. After choosing, the choice is
*locked* and the late game restructures.

**Real benchmark.** *Pillars of Eternity's* late-game faction choice.
*Disco Elysium's* political ideology arc. *Persona 5's* Confidant late-
rank reveals. *Football Manager's* national-team-coach offers. The choice
that makes a 200-hour run feel like a *character arc*.

**Files.** New `src/components/LongTermArcChoice.jsx`, new
`src/engine/lateGameArcs.js`, new path-specific event decks under
`src/data/lateGameEvents/`, new `RetirementScreen.jsx` variants per path.

**Why dramatic.** Today the late game is a wall. With this, the late
game is the most-talked-about chapter of the run.

**Risk.** High — five paths is a lot of content and the temptation will
be to ship one and call it done. Don't. **Effort.** XL. **Dependencies.**
Pairs with Feature 4 (memoir gets path-specific final chapter).

---

### Feature 14: The Annual Gala

*Pitch.* Each December the entire industry gathers for a black-tie awards
gala — your firm, your rivals, the press, the legacy traders — and your
performance, friendships, and rivalries determine your night.

**The problem.** The current year-end is a stack: AnnualReview,
AnnualDeskAwards, YearEndBonus, AnnualTradingLetter, AnnualReportScreen.
Five modals fired in sequence. It's overbuilt, fragmented, and feels
administrative rather than ceremonial.

**Mechanics.** Replace the five modals with a single multi-stage screen:
**The Annual Gala**. Stages: (a) *arrival* — the player walks in (with
their partner if they have one in the social system); the screen shows
the ballroom, the press line, the photographers; (b) *the receiving line*
— named NPCs greet the player based on relationships (the mentor warm, the
rival cool, the MD measured, the press hungry); (c) *the awards* — three
to five awards are presented (Best Junior, Trade of the Year, Desk MVP,
Lifetime Achievement). The player is nominated for some, wins some,
watches others go to rivals. Each award win is a full ceremony moment;
losses are a felt sting. (d) *the speech* — if the player wins an award,
they get a short text-input "speech" field that becomes a CommodTimes
quote next morning; (e) *the after-party* — a free-roam scene where the
player can chat with three to five NPCs of their choice, each conversation
shaping next year's events (a friendly word with a rival can de-escalate
the feud; a flirt with a junior trader can start a relationship arc).

**UI/UX.** Full-screen ballroom illustration, slow ambient music, gold
typography. The receiving line uses portrait cards. Awards use a
spotlight animation. The after-party uses the same dialog system as the
desk. The whole gala is ~10 minutes of play and is the *single most
ceremonial moment of the year*.

**Real benchmark.** *Persona 5's* Phantom Thieves' end-of-school-year
parties. *Mass Effect 3's* Citadel DLC party. *Stardew Valley's* Fall
Festival. *The Sopranos'* season finale dinners. The gala is the *event*
the player anticipates from October onward.

**Files.** New `src/components/AnnualGala.jsx`, deprecate
AnnualReview.jsx, AnnualDeskAwards.jsx, YearEndBonus.jsx,
AnnualTradingLetter.jsx, AnnualReportScreen.jsx (collapse into the gala).
New `src/engine/galaComposer.js`.

**Why dramatic.** Today, the year ends with a queue of admin modals.
With this, the year ends with a *ceremony* that the player remembers.

**Risk.** Medium — the existing five screens have value that must be
preserved, not lost. **Effort.** L. **Dependencies.** Feature 13 (late-
game arcs determine which awards categories are nominated).

---

### Feature 15: The Research Arm

*Pitch.* At Trader rank, the player gains the ability to commission their
own research — hire analysts who file deep reports on commodities, build
position theses, and forecast events the desk doesn't see coming.

**The problem.** Today the player consumes research (`ResearchPanel.jsx`,
`ResearchNote.jsx`, `FundamentalsPanel.jsx`) generated by the engine.
There's no way for the player to *commission* research — to invest *their
own resource* in becoming smarter on a specific commodity. The research
layer is read-only. That's a missed depth opportunity.

**Mechanics.** At Trader rank, the `ResearchPanel.jsx` gains a "Commission"
button. Player picks a commodity and an angle: macro (where is gold
going), micro (what is happening at this specific mine), event (will the
typhoon hit this week). Each commission costs *days* (1–5 days of analyst
time) and *money* (a research budget that scales with rank). On
completion, a `ResearchNote.jsx` lands in the inbox written by a named
analyst (Adrian, your brief writer, plus 2–3 specialist analysts unlocked
at rank). The note provides a probability estimate ("65% chance gas tops
$5 this month") and a confidence interval. If the player trades on the
note and it's right, their decision stat rises and the analyst's
reputation rises with them. Over a year, the player can build a "house
view" — a thesis they've spent months building research for, with
multiple supporting notes — that the CommodTimes might publish if it
moves the market.

**UI/UX.** A new "Research" tab in the trading floor side panel. Commission
modal shows analyst availability and pricing. Notes appear in a dedicated
research inbox styled like internal memos (typewriter font, classified
header). House view appears in a dedicated long-form panel.

**Real benchmark.** *Football Manager's* scouting reports. *Crusader
Kings III's* spy missions. *Civilization VI's* eureka research moments.
Real-world trading desks where commissioned research is a competitive
edge. The mechanic turns the player from a *consumer* of information into
a *director* of inquiry.

**Files.** Expand `src/components/ResearchPanel.jsx`,
`src/components/ResearchNote.jsx`. New `src/engine/researchCommission.js`.
New `src/data/analysts.js` (named specialist analysts).

**Why dramatic.** Today, the player reads research. With this, the player
*builds* it.

**Risk.** Medium — research must be useful enough to pay for but not so
useful it trivializes trading. **Effort.** L. **Dependencies.** Feature 7
(personalized brief — Adrian is the same NPC).

---

### Feature 16: The Personal Newsfeed

*Pitch.* A daily news stream — `CommodTimes` evolved — that runs *about
you*. Headlines mention your trades, your firm, your rivals; the player
reads the news of their own world.

**The problem.** `CommodTimes.jsx` (198 lines) today publishes generic
market news. Articles rarely mention the player. The newspaper doesn't
*remember* — it's a static publication rather than the *paper of record*
of the player's career.

**Mechanics.** Rewrite `CommodTimes` to compose articles that *prioritize*
the player's world. Daily article candidates: (a) *player-trade
headlines* — "Khan Capital takes contrarian short on copper" if the player
just opened a notable copper short; (b) *rival headlines* — "Marlowe
Capital's Hartwell hedge fails as crude rallies"; (c) *firm headlines* —
firm-level news that affects the player's seat; (d) *market headlines*
— the generic ones, demoted; (e) *legacy headlines* — periodic profiles
of retired traders from the legacy pool. Headlines compose from templates
seeded by `engine/legacyTraders.js` and a new `engine/playerNews.js`. The
paper has weekly themed sections: Monday's Energy report, Tuesday's
Metals report, Wednesday's Agri report, Thursday's Macro report, Friday's
Profile. The Friday Profile cycles between players (you), rivals, and
legacy traders — every fourth Friday is *your* profile, and over a year
you appear in the paper 12+ times. The profile articles get archived to
your `CareerStoryPanel`.

**UI/UX.** Newspaper UI gets a "Front Page" view (top three headlines,
full-page layout), a "Sections" view (Energy, Metals, Agri, Macro,
Profile), and an "Archive" view sortable by month. Articles mentioning
the player get a small gold star in the margin. The Friday Profile uses
a dedicated layout with a portrait illustration.

**Real benchmark.** *Football Manager's* in-game press conferences and
journalist coverage. *Crusader Kings III's* dynasty chronicle. *Yakuza
Like a Dragon's* business mag mentions. *NBA 2K's* sports media
coverage. The newspaper becomes the player's *mirror*.

**Files.** Major rewrite of `src/components/CommodTimes.jsx`. Expand
`src/engine/commodTimes.js`. New `src/engine/playerNews.js`. New
`src/data/journalists.js` (named bylined journalists).

**Why dramatic.** Today the paper is wallpaper. With this, the paper is
the *record* of the player's existence in the world. The single most
powerful narrative-density multiplier in the design.

**Risk.** Medium — quality of the templated headlines matters or it
reads like spam. **Effort.** L. **Dependencies.** Features 3, 5, 8
(MD/mentor/historic moments fuel quotes).

---

### Feature 17: Era-Specific Lore

*Pitch.* Each of the six eras has its own visual treatment, its own news
register, its own NPC dialog flavor, its own market mood — Peak Oil MDs
talk differently from Green Transition MDs.

**The problem.** `data/eras.js` defines six eras but the only thing that
changes between them is commodity weights (which commodities trade more
actively) and a small lore blurb. NPCs talk the same; the news ticker
reads the same; the visual palette is identical. A Peak Oil run and a
Green Transition run *play* identically. The era choice is invisible by
day 3.

**Mechanics.** Each era gets a layered overlay: (a) **MD register
overlay** — Hartwell during Peak Oil talks about Texas wildcats; the
same Hartwell during Green Transition talks about hydrogen pilots. Per-
era dialog templates extend the base MD personality. (b) **News ticker
overlay** — era-specific news copy in the ticker (Peak Oil: oil-discovery
stories; Inflation Shock: rate-hike stories; Sanctions World: blocked-
shipment stories). (c) **CommodTimes overlay** — era-specific journalists
and beat assignments. (d) **Event deck overlay** — events tagged with era
weights so each era has its dominant event types. (e) **Visual mood
overlay** — Peak Oil leans gold and brown (oil money); Green Transition
leans green and white (clean energy); Inflation Shock leans red (alarm);
Sanctions World leans steel-grey (cold war); Soft Commodities leans
amber and earth (harvest); 2008 Replay leans desaturated grey (panic).
(f) **Era-specific NPC arcs** — a Green Transition run gets a hydrogen-
startup colleague arc; a Sanctions World run gets a defector colleague
arc; a 2008 Replay run gets a "the next Lehman" rumor arc.

**UI/UX.** The era's name and year appear small in the top bar (always
visible). The visual mood overlay applies through token modifications,
not full re-skins. The MD's portrait gets era-specific styling (era-
appropriate jacket, era-appropriate background detail).

**Real benchmark.** *Civilization VI's* era-specific city aesthetics.
*Mad Men's* season-by-season costuming. *Disco Elysium's* district-
specific dialog. *Crusader Kings III's* era-specific events. The era
becomes the *world the player lives in*, not just a market filter.

**Files.** Per-era overlay files under `src/data/eras/[era]/`,
extensions to `src/engine/brief.js`, `src/components/CommodTimes.jsx`,
`src/components/MDLiveStrip.jsx`. New `src/styles/eraTokens.js`.

**Why dramatic.** Today, the era is a market preset. With this, the era
is a *world*. Replay value rises sharply — players will pick a different
era specifically because they want a different world.

**Risk.** High writing cost (6 eras × dialog x city). **Effort.** XL.
**Dependencies.** Features 3, 5, 16 (MD, mentor, newspaper all hook in).

---

### Feature 18: The Legacy Trader Web

*Pitch.* Retired traders from your previous careers — and from a global
pool of other players' retirees — appear in your current career as MDs,
mentors, rivals, headhunters, and CommodTimes legends, weaving a shared
history across all runs.

**The problem.** `engine/legacyTraders.js` exists and produces some
effects (the "R. Khan, who founded Khan Asset Management" headhunter
offer). But the system is invisible to most players. There's no
dedicated surface that shows the web of retired traders, no way to
*search* the legacy pool, no felt continuity between runs.

**Mechanics.** Expand `engine/legacyTraders.js` into a richer system:
(a) every retired Career save (player's own and, optionally, a pool of
other Exeter CTS members' retirements) is added to a *legacy registry*
keyed by signature commodity, peak rank, and era; (b) new careers
encounter these legacy traders in named roles — sometimes as the *MD*
themselves (a retired player from a Peak Oil run shows up as MD in a
Green Transition run, with their signature commodity influencing their
trading philosophy); (c) as *mentors* (Feature 5's mentor bank is
seeded from the legacy pool); (d) as *rivals* (`LegacyRival.jsx`
exists); (e) as *journalists' subjects* (the Friday CommodTimes profile
sometimes profiles a legacy trader, complete with their actual peak P&L
and signature trade from the original run); (f) as *talking heads* in
the CommodTimes' "where are they now" Sunday section. A new
**Hall of Fame** screen lets the player browse the legacy pool — search
by commodity, era, firm — and read each retiree's memoir.

**UI/UX.** New `HallOfFame.jsx` screen accessible from the main menu.
Each legacy trader gets a portrait card with their stats, era, key
trades, and a "read memoir" link to their Feature-4 PDF. Inline
encounters (MD, mentor, rival) get a small "legacy" badge to flag the
connection.

**Real benchmark.** *Crusader Kings III's* historical figures who recur
across dynasties. *Football Manager's* generated regen players named
after legends. *Death Stranding's* network effect of other players'
structures. The mechanic gives the player's *previous selves* a place
in their *current* run.

**Files.** Expand `src/engine/legacyTraders.js`, new
`src/components/HallOfFame.jsx`. Integration with Feature 4 (memoirs)
and Feature 5 (mentor bank).

**Why dramatic.** Today, retirement ends the story. With this,
retirement *begins* the second-order story — your retired self
inhabits future runs, future players' runs, the world's history.

**Risk.** Medium — privacy/consent if global pool includes other
players' retirees. Solve with opt-in. **Effort.** L. **Dependencies.**
Feature 4 (memoir is the legacy trader's record).

---

### Feature 19: Player-Named Markets

*Pitch.* When the player executes a market-moving trade — a position so
large or so prescient that it shapes the market — the move gets *named
after them*, and the name persists across the world ("The Khan Squeeze",
"The Hartwell Hedge").

**The problem.** Today, big trades close with a `TradeCloseFlash` and a
P&L entry. There's no felt "I moved the market" moment. The biggest
trades of a career fade into a stats panel rather than into history.

**Mechanics.** Trades that meet specific criteria — top 1% of P&L for
the career, occurring during a `historic: true` event, with a position
size in the top decile — get auto-named in the format "The [Surname]
[Verb]". Verb is picked by trade shape: squeeze (large long that
triggered a rally), hedge (defensive cross-position), fade (contrarian
short), call (single-direction prescient bet). The name is suggested
to the player ("Name your trade: The Khan Copper Squeeze?") with an
edit option ("The March Copper Story"). Named trades enter a *Player
Lexicon* — searchable list across all career saves — and are referenced
in future articles ("Reminds us of the Khan Squeeze of 2008"), future
mentor letters ("You once moved the copper market; you can do it
again"), and future CommodTimes Friday profiles. The lexicon is shared
across the player's profile (so it persists across runs).

**UI/UX.** The naming moment is its own screen — gold typography, the
trade's P&L curve, three suggested names, a free-text edit field, and a
"name it" button. The CommodTimes the next morning runs the named-
trade as a headline ("KHAN SQUEEZES COPPER MARKET — $4.2M IN AN HOUR").
The Lexicon is a panel under the player's profile.

**Real benchmark.** *Star Wars Outlaws'* signature heists. *Hades's*
named runs that the narrator remembers. *NBA 2K's* highlight reels.
Real-world trading desks where the Hunt Brothers' silver squeeze and
Soros's pound short are talked about *by name* for decades. The mechanic
turns the player's biggest moments into folklore.

**Risk.** Low. **Effort.** M. **Dependencies.** Feature 8 (historic
moments often produce named trades), Feature 16 (newspaper carries the
name).

---

### Feature 20: The "What If" Replay

*Pitch.* After any big trade closes, the player can request a "What If"
analysis — a 60-second replay of the day that shows the trade alongside
alternate decisions the player *could* have made, with hindsight P&L.

**The problem.** `WhatIfReplay.jsx` exists as a small skeleton today.
The full replay system isn't built. After a big loss, the player often
wants to know "could I have hedged differently? Could I have closed
earlier?" Today, the answer is "no, the moment is gone." Without
replay, the player can't *learn* from their biggest decisions.

**Mechanics.** After any trade closes that meets criteria (P&L impact
in the top decile of the career, occurring on a historic-event day, or
flagged by the player via a "review later" button), a `WhatIf` becomes
available. The replay opens a side-by-side view: left side is the
day as it happened (chart, brief, news, decisions, close); right side
is an interactive sandbox where the player can re-make the day's
decisions and see how the P&L curve would have moved. Three preset
alternates are pre-computed: *the hedge*, *the hold*, *the contrarian*.
The player can also run a custom alternate. The replay closes with a
debrief: "your actual outcome: -$8,200. The hedge would have been: +$1,400.
The hold would have been: -$3,100. The contrarian: +$22,400." No
guilt-tripping — just honest counterfactuals. The data is sourced from
the day's `RESOLVE_CARD` and `STEP_MARKET` snapshots stored in state.
The system extends to the *yearly* level — at year-end, the gala
includes a "the year's three biggest what-ifs" reel.

**UI/UX.** A "What If" button on the closed-trade view in `TradeArchive`
and on the day-close summary. The replay opens full-screen with a
twin-pane layout. The chart in each pane animates simultaneously. The
debrief uses gold typography with a clear "no judgment, just learning"
header.

**Real benchmark.** *F1 Manager's* race replay system. *Chess.com's*
post-game analysis with engine alternates. *Strava's* segment leader
overlay. *NBA 2K's* highlight reel with alternate plays. The mechanic
converts the post-trade frustration into a *teaching moment*.

**Risk.** Medium — replay system requires per-day state snapshots,
which costs memory; archive after 90 days. **Effort.** L.
**Dependencies.** None — works standalone but pairs with Feature 6
(timeline replay) and Feature 14 (gala year-end reel).

---

### Feature 21: The Bloomberg Moment

*Pitch.* Once a year on average, an FT-style profile of the player is
published — full-page article, photographer's portrait, real quotes from
the player's own decisions — that the player can screenshot and frame.

**The problem.** The Friday Profile in Feature 16 is one beat; the
*annual* moment of being profiled in the world's most prestigious paper
is a different one. Today, no such moment exists. A player who has built
a decade-long career has never been *recognized* by the world the game
inhabits.

**Mechanics.** Annual condition: player must have peakEquity in the top
quartile of their cohort, OR have executed a named trade in the year, OR
have held a public position the FT covered. When the condition fires, a
full-page in-game article publishes in a special CommodTimes Weekend
Edition. The article opens with a photographer's portrait (a stylized
illustration of the player from their avatar data), a headline ("The
Quiet Force Behind Khan Capital"), a 1,500-word feature that braids
together the player's real career data (rank arc, signature commodity,
relationship history, big trades, mentor quotes, MD on-the-record
comments), and a closing pull quote from the player themselves (a line
they wrote in their thesis system or a speech they gave at a previous
gala). The article is an actual artefact — readable cover-to-cover,
exportable as PDF, shareable as URL. Cited NPCs (MD, mentor, rival) all
get real quotes generated from their personality engines.

**UI/UX.** The article publishes as a full-screen weekend-edition
overlay on a Sunday. Player sees a notification ("FT Weekend: Your
profile is published"). Tapping opens the article. Reading takes 5
minutes. Export options pre-render for Twitter (1200×675 with pull
quote) and Instagram (1080×1920 with photo + headline). Article enters
permanent Hall of Fame.

**Real benchmark.** *Football Manager's* end-of-season magazine
profiles. *NBA 2K's* MyCareer cover story unlock. *Crusader Kings III's*
chronicle pages. Real FT Weekend profiles of traders. The mechanic
converts long-form play into *recognition* — the rarest currency in
solo games.

**Files.** New `src/components/FTProfile.jsx`, new
`src/engine/profileComposer.js`, new `src/data/profileTemplates.js`.
Integration with Features 3, 5, 16, 18.

**Why dramatic.** Today, no recognition. With this, the rarest and most
treasured moment of a long career.

**Risk.** Medium — the article must read like the FT, not like a
spreadsheet. **Effort.** L. **Dependencies.** Features 3, 5, 16
(NPCs, mentor, paper provide source quotes).

---

### Feature 22: The Protégé — Mentor Your Own Junior

*Pitch.* At Senior rank, a junior trader joins your desk. You become
the mentor. Your decisions, advice, and behavior shape *their* career —
and they become a legacy trader after you retire.

**The problem.** Late-game has no felt change in *role*. The player
plays the same junior-trader experience at rank 7 as at rank 3, just
with bigger limits. The mentor relationship is one-way (you receive
from your mentor; you give to no one). There's no felt arc from
"learner" to "teacher" — which is the actual arc of every real
trading career.

**Mechanics.** At Senior rank (rank 5), a new junior joins the desk —
named, with a backstory, with stats lower than the player's. They send
the player one-line "what do you think?" questions every few days
("Should I open this long? My thesis is…"). The player responds with
one of three tones: *encourage* (boost their decision stat, lower
their risk awareness), *caution* (boost their risk awareness, lower
their decision stat), *teach* (longer-form dialog modal). Over months,
the junior's stats evolve based on the player's mentorship pattern.
At Partner rank, the protégé can be promoted to take the player's old
desk seat, or can leave for another firm (where they become the
player's competitor). At player retirement, the protégé becomes a
legacy trader in the global pool, with their *signature commodity*
weighted toward what the player taught them. The `COACH_JUNIOR` action
already exists in `store.jsx` — it's the seed.

**UI/UX.** A new "Junior" tab in the Desk Characters panel. Junior's
questions arrive as a dedicated inbox with red dots. Quick-response
options for casual interaction; full-modal dialog for deep teaching
moments. The junior's stat panel shows their growth over time. At
retirement, a "your protégé" page in the memoir.

**Real benchmark.** *Persona 5's* Confidant where you grow with the
NPC. *Football Manager's* youth coaching system. *Pokemon's* mentor-
trainer trope. The mechanic gives the late game a *new role* — and
gives every retired player a *legacy* in the literal sense.

**Files.** Expand `COACH_JUNIOR` in `src/state/store.jsx`, new
`src/components/JuniorInbox.jsx`, new `src/engine/protege.js`, new
`src/data/juniors.js` (junior name/backstory bank).

**Why dramatic.** Late game becomes a different *game*. Player gets to
*be* the mentor they had.

**Risk.** Medium — junior must matter (player must care about them) or
the mechanic is busywork. **Effort.** L. **Dependencies.** Features 5
(mentor system establishes the pattern), 18 (legacy web carries the
protégé forward).

---

### Feature 23: Mental Health Texture

*Pitch.* Burnout, sabbatical, and recovery are first-class systems —
not failure states. The game makes space for the human cost of trading,
and treats it with the seriousness real traders deserve.

**The problem.** `SabbaticalScreen.jsx` exists but is a punishment
state — your mood crashed, you go on leave, you come back diminished.
The system treats burnout as a *bug* rather than a *theme*. A
trader-life sim that ignores the actual mental cost of trading is
dishonest — and misses the most powerful emotional beats available.

**Mechanics.** Reframe the burnout system as a layered presence. (a)
*Daily mood texture* — the daily mood readout includes notes that
acknowledge the work ("rough day. The London close is going to be ugly.
Get home before midnight tonight."). (b) *Sleep tracking* — energy
becomes a multi-day rolling average rather than a daily reset, so a
week of late nights compounds. (c) *Family system* — every player has
a short backstory (parents, siblings, partner) and a small family
inbox. Three or four times a year, family events fire (parent's
birthday, sibling's wedding) and the player chooses to attend (energy/
mood boost, missed trading day) or skip (energy/mood drain, family
relationship score down). (d) *Sabbatical-as-feature* — when burnout
threshold is crossed, the sabbatical is presented as a *choice*, not a
punishment. The player picks a destination (Cornwall coast, Bali,
return-to-school, Patagonia), gets 30 in-game days off with a brief
*memoir* of what they did, returns refreshed with a small permanent
"perspective" stat bonus. (e) *Therapy unlock* — at any rank, the
player can opt into seeing a therapist NPC. Weekly 10-minute sessions
in-game (a single dialog screen with a clinical NPC) that explicitly
discuss the player's trading patterns. The therapist becomes a
recurring character with their own subtle arc.

**UI/UX.** Mood/energy moves from a number to a *paragraph* that
narrates the player's current state. Family inbox is a small letter
icon in the corner. Sabbatical opens as a serene full-screen postcard
sequence with photography from the destination. Therapy uses the same
dialog system as MD conversations, but with a quieter palette.

**Real benchmark.** *Disco Elysium's* internalized thoughts. *Spiritfarer's*
treatment of grief. *Hellblade's* mental-health support credits. Real
trading-life accounts (*Liar's Poker*, *Flash Boys*, *Black Edge*). The
mechanic makes Career *honest* about what the job is.

**Risk.** Medium — must be handled with care (consult mental-health
guidance). **Effort.** L. **Dependencies.** Pairs with Feature 13
(burnout is one of the five late-game paths).

---

### Feature 24: Bankruptcy as Story, Not Fail State

*Pitch.* When the player blows up their account — equity to zero, MD
fires them, the firm collapses — the game does not show "Game Over."
It shows the first day of the rest of the player's life.

**The problem.** `BankruptcyScreen.jsx` today is essentially a fail
screen. The player who busts is told their save is over. This is
*wrong*: real traders bust, recover, and often come back better. A
roguelite trader-life sim with no recovery path is leaving the most
interesting arc on the table.

**Mechanics.** When equity hits zero (or sustained losses past the
recovery threshold), instead of "Game Over" the game shows a
multi-stage **Bankruptcy Arc**: (a) *the firing* — full-screen, MD's
office, the MD delivers a personalized line based on relationship
history (Hartwell if liked: "I'm sorry, Khan. The board's decision."
Hartwell if disliked: "Get your things."); (b) *the dark week* — seven
days of in-game time pass with no trading. Each day the player makes
one small life choice (call my mother / drink alone / go for a run /
update CV). Mood and perspective evolve. (c) *the rebuild offer* — at
the end of the week, a small offer arrives: a friend's tiny prop-shop
needs a trader, $5,000 capital, no MD, free hand. The player can accept
or retire to start a new save. (d) *the second-act career* — if
accepted, the player starts again at lower rank in a *new firm*, with
a "Comeback" status and unique events ("the press wants to interview
you about your fall"). The comeback path has its own ending — if the
player recovers to peakEquity > original peakEquity within 2 in-game
years, they get a special *Phoenix* memoir chapter.

**UI/UX.** No "Game Over" text anywhere. Instead, the firing screen
uses muted gold (not red — the world doesn't disappear). The dark
week uses minimalist screens (one image, one choice, one line of
text). The rebuild offer arrives as a small letter, not a celebratory
modal. The comeback career uses the same UI as a fresh Career but with
a permanent "Second Act" badge.

**Real benchmark.** *Hades's* death-as-progress. *Disco Elysium's*
"you wake up with no memory" framing of failure. *Crusader Kings III's*
secondary heirs. The mechanic converts the worst moment of a Career
into the most-talked-about chapter.

**Risk.** Medium — must not trivialize the loss. **Effort.** L.
**Dependencies.** Features 3 (MD line on firing), 5 (mentor letter
during dark week), 23 (mental health system overlaps).

---

## SECTION 4 — PLAYER JOURNEY

To check the design against an actual human, let's walk Sarah — a 3rd-year
Exeter student, the *patron saint* user defined in the Vision document —
through a year of Career play. This is the integration test for the 24
features above. If they don't compose, they're not features; they're a
list.

### Week 1 — Sarah signs in (Features 1, 2, 3)

Sarah signs in on a Sunday night with her @exeter.ac.uk email. The auth
screen confirms her. The next screen is *not* the main menu. It is the
**Day One Cinematic** (Feature 2): four slides, 30 seconds, the year is
2026, the city is London, the MD is R. Hartwell, the desk's expectation
is $5m. The fourth slide ends with a chair and a chart. She clicks.

She is at the desk. The **90-Second First Trade** (Feature 1) walkthrough
begins: a chart of crude oil, a guided overlay, three commodities. The
brief reads "supply scare in the Gulf of Mexico; desk leans long." She
buys ten lots of crude. The day advances. She closes 90 seconds later up
$2,400. The **Live MD** (Feature 3) chat strip pops in the corner:
"Solid first day. Most interns break even. See you tomorrow." She
screenshots it.

A small form asks: "We need a name for the paperwork." She types
"Sarah Khan." Day 2 starts. The brief is now signed by Adrian (Feature 7,
soft preview). She trades twice, closes both, MD reacts to each. Day 3:
the full **RunSetup** opens but now she *understands what she's
choosing* — she picks the Inflation Shock era, the Analyst archetype,
and stays in London. The run reshapes around her. She closes the laptop
at 11:47pm having played for forty-five minutes.

### Month 3 — Sarah is hooked (Features 5, 7, 9, 10, 16)

Day 90. Sarah has been playing 25 minutes a day, four to five days a
week. She has reached Analyst rank. Her **mentor** (Feature 5) is
Jonathan Pendry, a retired softs trader, who has written her three
letters so far. The third one called out a specific copper trade she
made in week 7 — she remembers the trade and feels *seen*. The
**personal newsfeed** (Feature 16) has mentioned her name twice in the
weekly Friday Profile rotation; she screenshotted both and posted them
to the society's WhatsApp group with the caption "lol I'm in the FT
again."

Each **Friday Cocktail** (Feature 9) is now the moment she actively
looks forward to. Two weeks ago she had a brutal Wednesday (took a
short on gas right before a Texas freeze; lost $14,000 in two hours);
the **Crisis Playbook** (Feature 10) appeared with a red-tinted screen
and four options. She panicked, picked Hold, watched the position
recover Thursday — and on Friday the Cocktail's narrative framed the
week as "A Comeback Story." She has shown it to two non-players who
both asked how to download the app.

### Year 1 — Sarah is recognizable (Features 4, 6, 8, 13, 14, 17, 18, 21)

Day 365. Sarah is now a Senior Trader in Singapore (she took a transfer
in month 8 because the **era flavor** (Feature 17) of Inflation Shock
had felt different in Singapore than London and she wanted to feel that
difference; the city's **floor view** (Feature 11) of glass and skyline
became her favorite screen). Her cumulative P&L is $4.2m. She has had
two **Historic Moments** (Feature 8) — the Texas freeze and a sanctions
shock — and both are pinned in her **Career Timeline** (Feature 6) and
quoted in mentor letters.

The **Annual Gala** (Feature 14) happens. Sarah walks in (on the gala
screen), takes congratulations from the mentor, gets a measured handshake
from Hartwell, and watches the Trade of the Year award go to a rival
(Marlowe, who hedged the same freeze better). She wins Desk MVP. She
types her speech — twelve words — and goes to bed. In the morning, the
CommodTimes runs a profile of her on the front page. Three days later,
a **FT Bloomberg Moment** (Feature 21) article publishes — a full-page
profile titled "The Quiet Singapore Trader." She exports the
Instagram-sized image and posts it. Her society league chat goes off.

Sarah is now in conversations with her real friends about her **virtual
career**. She has become a *recurring character* in her own social life
because the Career mode gave her a story to tell. The **legacy trader**
(Feature 18) Jonathan Pendry — her mentor — is also her teammate's MD
in a different save, and that has become an in-joke in her year group.

She is not on the edge of churning. She is recruiting.

---

## SECTION 5 — WHAT TO CUT

A design bible is the moment to subtract, not just add. The Career
codebase has accumulated 182 components, 143 reducer actions, and ~50
engines. Much of it is *finished but not loved*. The cuts below are
proposed *before* implementing any of the 24 features above, because
the new features deserve clean ground.

**Cut 1: The duplicate achievement panel.** `AchievementPanel.jsx` and
`AchievementsPanel.jsx` both exist. One is dead. Delete the unused one;
audit imports.

**Cut 2: The forecast game.** `ForecastGame.jsx` asks the player to call
one commodity's direction every Monday. The mechanic is busywork — it
does not connect to the trading the player is actually doing. Cut it,
fold the "Monday call" into the Weekly Focus / Trading Plan flow.

**Cut 3: The cohort consensus panel.** `CohortConsensus.jsx`,
`CohortLeaderboard.jsx` — Career is a *private* mode. Comparison to a
synthetic cohort is the wrong texture for a solo narrative game. Move
this content (if any) into Leagues; remove from Career.

**Cut 4: The five separate year-end modals.** Replaced by the **Annual
Gala** (Feature 14). Delete `AnnualReview.jsx`, `AnnualDeskAwards.jsx`,
`YearEndBonus.jsx`, `AnnualTradingLetter.jsx`, `AnnualReportScreen.jsx`
once the gala lands.

**Cut 5: The legacy trade screen.** `LegacyTradeScreen.jsx` is a thin
splash modal that the new **Legacy Trader Web** (Feature 18) replaces
in a much richer form. Delete after Feature 18 ships.

**Cut 6: The hot take / expert take / sentiment gauge thicket.**
`HotTake.jsx`, `ExpertTake.jsx`, `SentimentGauge.jsx`, `ThesisScorecard.jsx`,
and `TradeCoachPanel.jsx` overlap heavily. Consolidate into a single
"Adrian's Take" panel that the personalized brief (Feature 7) writes.
Cut the rest.

**Cut 7: The two leaderboards.** `Leaderboard.jsx` and
`CohortLeaderboard.jsx` and `SeasonLeaderboard.jsx` and
`RivalLeaderboard.jsx` and `BenchmarkTracker.jsx` — five leaderboards
in a *private solo mode* is incoherent. Keep `RivalLeaderboard.jsx`
only (one named rival, head-to-head). Delete the rest.

**Cut 8: The PWA install prompt and update banner.** Move to a shared
infrastructure layer, not Career-specific UI. Out of scope for this
mode's surface.

**Cut 9: The classroom mode.** `ClassroomMode.jsx` is the seed of a
pedagogy product — admirable, but not the *game* product. Park it in a
separate spike; it competes with the trader-life tone.

The cuts above remove ~25 components and ~2,000 lines of code. The
result: cleaner ground for the 24 new features, less surface area to
maintain, and a clearer identity for what Career *is*.

---

## SECTION 6 — IMPLEMENTATION ORDER

Six months. Three two-month phases. The order is opinionated; it
optimizes for *daily engagement payoff* in months 1-2, *narrative
density* in months 3-4, and *long-arc depth* in months 5-6.

### Phase 1 — Months 1-2: Front Door + Daily Hook

The retention crisis lives in the first session and the daily reopen.
Fix those before anything else.

1. **Feature 1 — 90-Second First Trade.** First. Recovers ~25% of new
   players we lose at the front door today.
2. **Feature 2 — Day One Cinematic.** Pairs with Feature 1; ships
   together.
3. **Feature 3 — Live MD.** The single largest "feels different"
   per-hour return. The new daily hook.
4. **Feature 7 — Personalized Brief.** Adrian becomes a recurring NPC;
   morning brief becomes anticipated.
5. **Feature 9 — Friday Cocktail.** The week now ends with anticipation.

Cuts 1, 6, 7 happen in parallel (delete to make space).

### Phase 2 — Months 3-4: Narrative Density

The product now *engages* daily. Time to make it *resonate*.

6. **Feature 5 — Mentor's Notebook.** The mentor relationship becomes
   the run's spine.
7. **Feature 6 — Career Timeline Scrubber.** Player can see and own
   their story.
8. **Feature 8 — Historic Moments.** War stories enter the game.
9. **Feature 16 — Personal Newsfeed.** The world starts *seeing* the
   player.
10. **Feature 10 — Crisis Playbook.** Crises become the most-felt
    moments of the week.
11. **Feature 12 — City Flair.** Each city now *feels* different.

Cut 4 (year-end modals) — replaced by Feature 14 (planned for Phase 3).

### Phase 3 — Months 5-6: Long-Arc Depth and Recognition

The daily and weekly layers are solid. Now build the *yearly* layer
and the *career-long* layer.

12. **Feature 4 — Career Memoir.** Retirement becomes shareable.
13. **Feature 14 — Annual Gala.** The year-end ceremony.
14. **Feature 13 — Long-Term Arc Choice.** Late game has shape.
15. **Feature 18 — Legacy Trader Web.** Retired selves persist.
16. **Feature 21 — FT Bloomberg Moment.** Annual recognition.
17. **Feature 24 — Bankruptcy Arc.** Failure becomes story.

Features 11 (Trading Floor), 15 (Research Arm), 17 (Era Lore), 19
(Named Markets), 20 (What-If), 22 (Protégé), and 23 (Mental Health) are
parked for Phase 4 (months 7+). They are real, they matter, but they
should not block the core six-month transformation.

### Acceptance bar for each phase

End of Phase 1: a new Exeter member can sign up, play 5 minutes, and
say "I want to come back tomorrow." End of Phase 2: a member who has
played for a month can show three non-players a screenshot they took
voluntarily. End of Phase 3: a member who has played for six months can
hand a friend a PDF of their career and watch the friend download the
app. That's the test. If the phases ship and those moments don't happen,
we built the wrong things.

---

*End of CAREER_DEEP_DESIGN.md. The 24 features above are a North Star,
not a queue. The Implementation Order is the queue. Update this file
when the design changes; do not let the code drift away from it without
saying so here first.*

*Last updated: 2026-05-19. Branch: arch/design-career-20260519.*










