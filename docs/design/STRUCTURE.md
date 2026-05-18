# Structural recommendations

Recommendations on the architecture of the player experience — modes,
onboarding, progression, information architecture, session shape.

---

## 1. Mode boundaries — are the 4 modes the right cut?

**Verdict: yes, but with sharper edges.**

The four-mode model (Career × Tycoon × Leagues × Competitions, with the
long-form/short-form and solo/multiplayer axes) is genuinely clever and
should not be relitigated. It's the rare two-dimensional product model
that produces four meaningfully different experiences and a memorable
brand story.

**What needs sharpening:**

1. **Career and Leagues should not share the same career substrate.**
   Today they do — and the player feels it. Leagues inherits Career's
   intern → partner rank ladder, its weekly reckonings, its mentor
   letters, its retirement screen. That's why Leagues feels like
   "Career with a leaderboard."

   *Fix:* Leagues uses a slimmer career object. **No rank ladder.**
   No promotions inside a league. No retirement. No mentor letters. The
   player has one stat: their *league position*. The trading is the
   trading; the social layer is the social layer.

2. **Competitions should be even slimmer than Leagues.** Today it's
   getting there (separate folder, fresh $50k sandbox, format-specific
   rules). Keep going. No rank ladder. No persistent stats. No
   day-to-day NPC dialogue. The contest is the whole product.

3. **Tycoon stays solo by default but should leak.** A future move:
   in your league, you can see *each other's Tycoon firms*. That makes
   Tycoon's AUM number suddenly social without making Tycoon itself
   multiplayer. The leak is just a stat shown next to your league
   profile. Cheap; high payoff.

**Is there a missing 5th mode?**

Honestly, no — and the discipline to *resist* one is part of the
product's identity. The 2×2 is the brand. A fifth mode (mobile minigame,
real-money tournament, classroom mode) would dilute that.

The one possible exception, far in the future: **Spectator Mode**.
Non-members can watch a league in real time, see the standings, read
the auto-generated Power Rankings, but can't trade. Acquisition surface
for the society. Decide once the four modes are great.

---

## 2. Onboarding — the first 90 seconds

**Today.** Profile setup → main menu → Career Hub → "My Career" expansion
→ empty save slot → RunSetup (archetype + modifiers + city) →
Onboarding (name + identity) → game. **Six screens before a trade.**

**Should be:** one screen, three taps, two minutes to first trade.

### Recommended sequence

**Screen 1 — Welcome (10 seconds).**
- Logo + one sentence: *"Welcome to COmodex. The market opens in 12
  seconds."*
- One button: *"Take a seat."*

**Screen 2 — Guided first trade (90 seconds).**
- Drops the player directly into a Career, pre-named "Trader," in
  London, as an intern, on a deterministic seed designed to *teach*.
- A glowing overlay says: *"The morning brief tells you the day's
  story. Read it."*
- *"Crude is bid this morning. Look at the chart. See the trend?"*
- *"Buy 1 contract. The button's in the corner."*
- *"Wait an hour. The OPEC headline fires. Crude jumps. Sell."*
- *"You made $1,840. That's how this works. Tomorrow you're on your
  own."*

**Screen 3 — Earn your profile (after day 3).**
- "Three days in. Time to make this yours."
- Profile setup happens *now*, not at minute 0. By this point the
  player has earned the right to care about their avatar.

### Why this works

- The current onboarding asks the player to make decisions (city,
  archetype, name) before they have any context to make them.
- The recommended flow shows the player **what the product is** before
  asking who they are.
- The first 90 seconds is the entire conversion window. Spend it on
  the trade, not on the menu.

### Where the existing screens go

- `PlayerProfileSetup.jsx` becomes a day-3 unlock, not a day-0 gate.
- `RunSetup.jsx` (archetype + modifiers) becomes an *advanced* option
  for the second Career run, accessed from the Career Hub. First run
  has no archetype.
- The Eras picker stays — but rolls "Peak Oil" deterministically for
  the first run so the player has a single themed world to learn in.

---

## 3. Progression curve — Career

**Today.** Eight ranks, stat thresholds, tenure windows. Player
progression is real but feels diffuse: stats tick up, the player
isn't sure why, promotions arrive as overlays.

**Recommended shape:** progression has **act structure**.

### Act I — *Internship & Graduate* (game-days 1-30; real-time 1-2 hours)
- One commodity at a time (crude only on day 1, gas day 2, etc.).
- One position max.
- Single-day trades.
- Promotion arrives at day 25 with a felt moment: an MD letter, a
  promotion ceremony, a salary number change.

### Act II — *Analyst & Junior* (days 30-180; real-time 3-8 hours)
- Two positions allowed.
- Multi-day holds unlock.
- Spread trading unlocks.
- First city move (London → Geneva or Chicago).
- The player picks a *specialisation* (energy / metals / agri).

### Act III — *Trader & Senior* (days 180-500; real-time 8-25 hours)
- Three to four positions.
- Options unlock.
- Leverage to 2x.
- Eras-specific arcs play out (the player lives through the era's
  signature events).
- The legacy-trader mechanic activates — the player sees ex-traders
  appear in news headlines.

### Act IV — *VP & Partner* (days 500+; real-time 25+ hours)
- Open mandate.
- Found your own firm (transitions into Tycoon).
- Retirement looms — the trader sees a clock.

### Act V — *Retirement* (the close)
- A cinematic retirement screen (already exists).
- An exportable trading memoir (a PDF/image of the run).
- The player's name and stats enter the legacy-trader pool.
- An invitation to start a new run *in a different Era*.

**Total game length:** 30-50 hours real-time for a full career. The
player who wants 100+ hours plays multiple Careers in different Eras,
in different cities, with different archetypes.

### Should there be prestige loops?

**Yes, but light.** The legacy-trader mechanic *is* the prestige loop:
your retired Career persists in the world. No "restart at +20% XP"
mechanic. The novelty of a new Era + new city + new archetype + new
random events is enough to make a second run feel different.

---

## 4. Information architecture — fix the top-bar

**Today.** `TopBar.jsx` has ~30 routes behind a "..." menu. That's an
admission that the IA broke. Every screen the designer thought was
important got a slot; everything else got hidden.

**Recommended IA — six top-level surfaces, period:**

| Top-bar slot | What's in it |
|--------------|--------------|
| **Day** | The DailyLoop. The default surface. |
| **Markets** | Prices, charts, your positions, the heat map. |
| **Desk** | Your colleagues (DeskCharacters), the MD, the rumours, the calendar. |
| **Career** | Stats, achievements, rank progress, journal, timeline. |
| **World** | The city map, the world map, travel, league/competitions. |
| **Paper** | CommodTimes — news, society page, Sunday power rankings. |

**Everything else moves to drill-down within one of these six.** No
"...".

### Specific moves

- `Markets.jsx`, `PriceChart`, `CorrelationMatrix`, `CommodityHeatMap`,
  `CommodityMastery`, `Positions` → all live under **Markets**.
- `DeskCharacters`, `MentorLetter`, `MentorsNotebook`,
  `MDWeeklyConversation`, `RumourMill`, `CatalystCalendar`,
  `WeeklyFocus` → all live under **Desk**.
- `StatsPage`, `AchievementPanel`, `Journal`, `CareerTimeline`,
  `SkillsPanel`, `RankObjectivesPanel`, `BenchmarkTracker` → all live
  under **Career**.
- `CityMap`, `WorldMap`, `LeaguesMode`, `CompetitionsMode` (when
  accessed mid-Career, which today is via Career Hub) → all live under
  **World**.
- `CommodTimes`, `WeeklyReport`, `WeeklyReportsArchive`,
  `AnnualTradingLetter` → all live under **Paper**.

### Components to retire

The dead-code audit identified ~7 components to adjudicate. Many of
the components currently routed but rarely surfaced (PsychologyPanel,
StressTest, ForwardCurvePanel, ForecastGame) are either:

1. Genuinely good but unsurfaced → make them drill-downs in a
   relevant top-bar section.
2. Vestigial sketches of features that didn't land → kill them.

The lead-designer call: **trim ~20% of the 182 components**. Aim for
~150. Each surviving component earns its keep by serving one of the six
top-level surfaces.

---

## 5. Session shape — what does X minutes feel like?

The product needs to serve three session sizes well. Today it
broadly serves one (the 20-minute "advance a few days" session).

### The 5-minute session

**Use case:** between lectures. On the tube. Lunch queue.

**What happens:**
- Open the app → Daily Mission (the Wordle moment).
- One trade, one decision, one event. Maybe a stat check on your
  league.
- Close the app feeling satisfied that the needle moved.

**Build implication:** the Daily Mission must be designed for this
session. It's the *only* thing that fits in 5 minutes today.

### The 20-minute session

**Use case:** evening, sofa, between Netflix episodes.

**What happens:**
- Open the app → resume Career save.
- Read the brief, do the situation, react to one event, place 1-2
  trades, advance 1-2 days.
- Check the Power Rankings if it's a Sunday.

**Build implication:** the existing daily loop already serves this.
Polish it; don't change it.

### The 60-minute session

**Use case:** Sunday morning. Long flight. Weekend study break.

**What happens:**
- Open the app → resume Career.
- Advance 5-10 days. Live through a weekly cycle.
- Tycoon check. Read the in-game paper (CommodTimes).
- Maybe enter a Competition.
- Plan next week's trades from the Catalyst Calendar.

**Build implication:** the 60-minute session needs *variety* across
the hour. The current product doesn't have enough new mechanics
firing per hour to fill it — the player ends up doing the same thing
12 times. Adding the Catalyst Calendar and the Sunday Power Rankings
fixes most of this; richer events (more data, per the DATA_PLAN) does
the rest.

### What sessions to *avoid* enabling

**Multi-hour grinding.** A player who plays for 4 hours straight is
either delighted (good) or stuck in a slot-machine loop (bad). The
product should respect time — at hour 3 of continuous play, show a
gentle "you've been at this a while" card. No hostile lockouts; just
a nudge. The product is for the long arc, not the bender.

---

## Cross-cutting recommendation

The single biggest structural lever, larger than any individual move
above, is this:

**Build less new UI. Build more substrate.**

The game has 182 components in front of 5 commodities, 5 cities, ~10
NPCs. Every hour spent on a new screen has a 10x larger payoff if
spent on a new commodity, a new NPC, a new city, a new historical
scenario, or a new event template.

The product team's instinct (every team's instinct) is to build new
screens. Discipline this. **The next six months should be 80% data
expansion and 20% new UI**, until the substrate catches up to the
surface. Then the ratio can flip again.

---

*Push back hard on any of this. The architecture matters; the
discipline matters more.*
