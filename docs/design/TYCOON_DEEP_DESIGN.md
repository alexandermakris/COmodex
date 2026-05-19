# Tycoon Mode — Deep Design

*The firm-building ambient sim. The one mode that isn't about the player at
a desk — it's about the player as a founder, an employer, a name on the
door. What Hartwell does. What Trafiyoura did. What Marcus, second-year
Exeter, has just opened on his phone between Tuesday lectures.*

---

## Section 1 — Forensic Current State

This section documents what the Tycoon mode actually is right now, in
2026-05-19, on `main`. Not what the brochure promises, not what the brief
implies, not what the strategy doc on the wall claims — what the player
who clicks `Tycoon` from the Main Menu actually sees, in the order they
see it, with the systems running under the hood. Every file path is
real; every state field is one the engine touches.

### 1.1 Entry flow — first launch to first hire

When the player picks **Tycoon** from the Main Menu, control hands to
`src/modes/tycoon/TycoonMode.jsx`. The component is 89 lines, almost
all of it routing. It looks for a saved firm via
`firmEngine.loadFirm()` — a `localStorage.getItem('commodex_firm_v1')`
read. If nothing is there, it skips straight to the founding cinematic:
`<FoundingCinematic onDone={handleFoundingDone} />`.

The cinematic is `src/modes/tycoon/FoundingCinematic.jsx` — 701 lines,
the longest file in the mode by a wide margin. Internally it's a three-
stage state machine: **strategy → name → letter**.

**Stage 1 — strategy.** Five cards laid out in a grid: Global Commodity
House, Macro Hedge Fund, Prop Shop, Boutique Vol Fund, Family Office.
Each card carries a tagline, a one-liner, a glyph, and an accent colour.
Two are marked `depth: 'deep'` (Global, Macro). The other three are
`depth: 'stub'` — same loadout as Global, different colour, different
copy. The brief acknowledges this directly: only two strategies have
been built. The other three exist as scaffolding for a future pass that
will give each its own opening LP roster, commodity bias, and event
pool.

Each strategy carries a `starting` block: cash amount, list of LP IDs to
seed onto the cap table, a commodity focus, and an `eventBias` string
that the engine will eventually use to weight which news events fire.
Global starts at £1.5m with one polite British LP (Whitfield); Macro
starts at £3m with three demanding LPs (Karlsson, Marlin, Atlas); Prop
starts with the most cash (£5m) but zero LPs.

**Stage 2 — name.** The player either types a firm name or hits the
randomiser, which composes a name from a pool of founder-surname-plus-
suffix combinations. This is the most successful UX moment in the entire
mode: most players hit the randomiser, get a name that sounds plausible
("Greycliff Capital", "Marlowe Holdings"), and accept it without
editing. The name becomes the central identity object for the rest of
the run — every letter, every milestone overlay, every Leaderboard row
refers to the firm by this string.

**Stage 3 — letter.** A full-screen Playfair-Display letter written in
the voice of the founder ("Today I open the doors of [Firm Name]…"),
exportable as a PNG via html-to-image. This is the mode's first
genuine shareable artefact, and players do share it.

On completion, the cinematic fires `handleFoundingDone({ strategyKey,
firmName })`. TycoonMode looks up the strategy by key, calls
`firmEngine.createFirm({ founderProfile, firmName, strategy })`, saves
the result to localStorage, and transitions to `phase: 'playing'`.

`createFirm` does several things in one call. It generates the player's
first hire — a junior, forced to the junior tier even if the random
roll wanted a senior, so the early game has somewhere to grow. It
opens the London office. It seeds the AUM at `strategy.starting.cash`.
It generates a five-candidate hire roster. It instantiates the rival
firms with their starting AUMs and per-second growth rates. And then,
if the strategy has opening LPs, it calls `addLp(state, lpId, anchor)`
for each — but only at 5% of the LP's full allocation, with the rest
"earned" later as prestige rises and the LP makes a follow-on offer.

The player lands on `OfficeView` with a single junior at a single
London desk, an AUM counter spinning up at maybe £150/s, and a five-
candidate hire roster waiting. The whole first-launch flow, including
the founding cinematic, takes about ninety seconds.

### 1.2 Firm management loop — the ambient tick

`OfficeView.jsx` is the main screen and it is 1,370 lines. Most of those
lines are visual decoration; the underlying loop is small. A 100ms render
tick (`TICK_INTERVAL_MS = 100`) interpolates the AUM counter so it appears
to climb smoothly. A five-second commit interval (`COMMIT_INTERVAL_SEC =
5`) calls `applyElapsed(state, 5)` from the engine, updates React state,
and writes to localStorage. Between commits the counter is purely
cosmetic — the actual firm state only mutates every five seconds.

`applyElapsed` is the heart of the engine and the most important function
in the codebase to understand. In sequence, for each tick:

1. **News** — `tickNews(state, seconds)` expires finished events, auto-
   resolves any whose reaction window passed (defaults to flat), and
   fires new events whose `nextNewsAt` deadline has arrived.
2. **Rivals** — `tickRivals(state, seconds)` advances every rival firm's
   AUM by its `growthPerSec` with a ±15% variance multiplier.
3. **Revenue** — `rates(state)` computes per-second revenue (sum of
   every trader's `traderRevPerSec`) and per-second salary cost (sum of
   `salary/SECONDS_PER_YEAR`). The delta is added to both `cash` and
   `aum`.
4. **History** — appends an AUM snapshot to `aumHistory` (capped at 200
   samples).
5. **Story rolls** — over the elapsed window, rolls Bernoulli trials
   for rival narrative moves (`RIVAL_MOVE_PROB_PER_MINUTE = 0.05`, ~one
   per 20 minutes idle) and incidents (`INCIDENT_PROB_PER_MINUTE =
   0.012`, ~one per 80 minutes idle).
6. **Recap** — if the elapsed window exceeded 60 seconds, builds a
   `pendingRecap` story payload with the best earner, the biggest cost,
   and the most recent rival move.
7. **Letters** — runs `checkLpLetters`, `checkYearEndLetter`,
   `checkOfficeUnlock`, `checkRegulatorVisit` in sequence, surfacing at
   most one letter card at a time.

The genius of this design is that the same code path serves both live
play (5-second ticks) and offline catch-up (potentially eight hours of
seconds applied at once, capped at `OFFLINE_CAP_SECONDS = 28,800`). The
loop is identical; only the elapsed-time argument changes.

The visible loop the player experiences in OfficeView, between letters,
is: AUM counter climbs, occasional floating `+£X` particle, a news flash
overlay every minute or two, milestone celebrations on round numbers
(£100k, £250k, £1m, …, £1bn), one or two trader avatars showing a brief
"working" animation, the EventLog ticker scrolling at the bottom. There
is very little for the player to *do* in this loop. The play, when there
is play, is in reacting to news (Long / Hedge / Short / Flat within a
ten-second window), hiring or firing traders, training a trader, and
resolving letters when they arrive.

### 1.3 Trader hiring, firing, and the named rivals problem

The hire roster is generated by `generateRoster()` — five
`generateTrader()` calls with independent seeds. Each generated trader
gets a name (from `randomName(rng)`), a tier (`junior → mid → senior →
star → legend`, weighted toward the lower tiers), a skill value on a
3.00–11.00 scale, a salary scaled to tier, a specialisation (one of the
six commodity categories), and a full SVG-avatar appearance descriptor.

`HireRoster.jsx` (279 lines) renders these as a horizontal candidate
panel inside a modal. Each candidate card shows the avatar, name, tier
badge, skill bar, salary, and a Hire button. Hiring costs 5% of annual
salary as a one-off fee (`HIRE_FEE_PCT = 0.05`). The roster can be
refreshed for £5,000 (`REFRESH_FEE`).

Firing is a confirmation modal in OfficeView that costs one month's
salary as severance (`SEVERANCE_PCT = 1/12`). The fired trader vanishes;
they are not re-pooled, archived, or remembered. This is a notable
omission — there is no "Lawrence Stein who you fired last August now
runs Greycliff's metals desk" mechanic, which is the kind of thing
the rest of the game's narrative density suggests should exist.

The rival firms — Marlowe Capital, Hartwell & Co, Vortex Trading,
Greycliff Partners, and others — live in two separate places. The
leaderboard rivals in `src/data/rivalFirms.js` are pure AUM tickers,
existing only to populate the Leaderboard sort. The narrative rivals
in `src/modes/tycoon/rivals.js` are richer — each has a personality
(`aggressive`, `steady`, `contrarian`, `quant`, `boutique`, `scrappy`)
and a narrative blurb that surfaces in the EventLog as one-line move
posts ("Vortex went long copper this week. The street noticed.").

The duplication between the two rival lists is a piece of legacy debt
worth cleaning up — having two separate rival rosters with overlapping
names is the kind of thing that produces a bug where the leaderboard
shows "Hartwell & Co" but the EventLog says "Hartwell Capital" and
nobody can quite tell whether they're the same firm.

### 1.4 Boardroom, governance, and the LP cap table

The LPs are the one fully-realised non-trader system in Tycoon. Eight
named LPs in `src/modes/tycoon/lps.js`, each with an allocation,
mandate, personality blurb, drawdown threshold, prestige requirement,
accent colour, and signatory. Ravensford Endowment is the patient
generalist. Karlsson is old Nordic money, conservative, low drawdown
tolerance. Atlas is data-driven and will redeem on metrics. Pacific
is the sovereign whose patience runs only until the board is
embarrassed.

The cap table is browsed in `LPPanel.jsx` (143 lines). The UI is a list
of cards, each with an allocation bar, a mandate line, a drawdown
headroom indicator, and a fragility bar showing how close the firm is
to triggering that LP's redemption letter.

When a redemption letter fires (`rollRedemptionLetter` in
`lps.js`), it surfaces through `pendingLpLetter` and renders as a full-
screen `LPLetter.jsx` card. Three choices: **accept** (full payout,
small prestige bump), **negotiate** (50% redemption, prestige loss),
**fight** (invoke gate clause, big prestige loss, LP stays full).

When a new-LP offer fires (`rollNewLpOffer`), it surfaces as the same
`LPLetter.jsx` card with **accept** or **decline** choices. Accepting
adds the LP to the cap table at their full allocation.

This is the closest the mode gets to a real boardroom — which is to
say, not very. The LP system is letter-driven; it has no synchronous
conversation, no quarterly board meeting, no LP-vs-LP politics, no
co-investor pressure. A letter arrives, you click one of three
buttons, the cap table updates. The drama is in the letters; the
mechanism is single-decision.

Governance beyond LPs barely exists. There is no board of directors.
No partners with equity. No co-founder. No CFO who quits when you ignore
their advice. The founder is the firm.

### 1.5 Narrative wrappers — the three letters

The mode has three letter surfaces, each a Playfair-Display-styled
full-screen card, each exportable as a PNG.

**The founding letter** (Stage 3 of FoundingCinematic). Written by the
founder on day zero. "Today I open the doors of Greycliff Capital with
£1.5 million of committed capital and one polite British LP…" The
template is in `FoundingCinematic.jsx` around line 480.

**The office-unlock letter** (`OfficeLetter.jsx`, 120 lines). Fires when
AUM crosses a threshold for a new desk (New York at £10m, Geneva at
£50m, Singapore at £150m, Houston at £400m, Dubai at £1bn). The letter is
written as if from an established partner offering you the seat. The
player can accept or decline; declining is rare.

**The year-end firm letter** (`YearEndFirmLetter.jsx`, 275 lines). Fires
on first crossing of each major tier (£1m, £10m, £100m, £1bn — defined
in the same file as `YEAR_END_TIERS`). Written as an annual letter from
the founder to shareholders. Includes a numbered top-line stat, a
paragraph of reflection, and a sign-off. Exportable.

These three are the mode's strongest narrative surface and they are
genuinely good. The Playfair Display + gold-on-dark visual language is
distinctive, the writing is FT-supplement adjacent, and the share
artefact lands on Discord in a way that almost nothing else in the
product does.

What's missing is volume. Three letter types is not enough for a mode
intended to span weeks of real-time play. By month two a returning
player has seen every letter once, and the narrative density tails off.

### 1.6 Simulation engine — what firmEngine.js actually computes

`firmEngine.js` is 1,067 lines and computes, per tick:

- **Per-trader revenue** via `traderRevPerSec(trader, state)`:
  `pow(skill, 2.0) * 7.0 * specMul * newsMul * marketMul`. Skill
  curve is quadratic so a Senior (8) is ~4× a Junior (4); a Legend
  (11) is ~7.5× a Junior. Specialisation match adds 25%.
- **News multipliers** via `commodityNewsMultiplier`, walking active
  news events that target the trader's commodity and multiplying
  their `resolveNewsMultiplier` values (which themselves depend on
  the player's reaction).
- **Rival AUM growth** via `tickRivals`, each rival's
  `growthPerSec * variance(0.85–1.15)`.
- **Bernoulli rolls** for rival narrative moves and incidents over
  the elapsed window (capped at 4 rival moves per gap).
- **Letter triggers**: LP redemption checks, new-LP offers, year-end
  tier crossings, office-unlock thresholds, regulator visit cadence
  (based on `regulatorIntervalDays(aum)` from `difficulty.js`).
- **Difficulty multipliers** that *tighten* with size: drawdown
  thresholds shrink from 1.0× at seed to 0.75× at colossus; incident
  damage scales up 80×; rival aggression scales 8×; regulator visits
  go from never to every 60 days.

The engine is pure (no React imports), seedable (uses mulberry32 for
deterministic rolls where it matters), and well-instrumented for debug
(`debugTriggerIncident`, `debugTriggerDrawdown`, `debugBoostAum`). It
is the cleanest piece of code in the entire mode.

What the engine does **not** compute: any sense of trader-on-trader
interaction. Trader specialisation matching office spec is the only
multi-trader interaction in the model. There is no notion of
team chemistry, mentorship between juniors and seniors, a desk that
works better together than the sum of its parts, or a star trader who
dominates the firm's culture.

### 1.7 Visual surface

OfficeView is mostly visual. The screen is divided into:

- **Top bar**: firm name, founder name, AUM counter (the hero
  number), per-second net-rate gauge.
- **AUM chart strip**: `AumChart.jsx` renders a recharts line of the
  last ~16 minutes of sampled AUM.
- **OfficeFloor**: `OfficeFloor.jsx` is 1,223 lines of SVG. It draws
  the actual desks, the trader avatars, the working animations, the
  desk colour indicating spec match, the offices as separate rooms.
  This file is huge and is, by feel, the second strongest piece of
  visual identity in the mode (after the letters).
- **EventLog**: `EventLog.jsx`, a scrolling feed of rival moves, LP
  events, incident outcomes, office unlocks — anything that's
  story-worthy gets a one-line entry.
- **Commodity ticker**: `CommodityTicker.jsx`, a marquee strip
  across the bottom.
- **Action bar**: Hire, Leaderboard, LPs buttons.

The visual identity is strong: black background (`#0A0E1A`), gold
accent (`#C8A84B`), Playfair Display headers, mono numbers, generous
spacing. It looks like a private-bank app, not a game.

### 1.8 Time progression — the offline-first design

Time advances in real-world seconds, not game-time. Five seconds away
is five seconds of revenue. Five hours away is five hours, capped at
eight (the offline cap). There is no calendar, no notion of "today is
Wednesday in your firm," no advance-day mechanic. The firm exists in
a perpetual present.

This is a deliberate, defensible design choice — it makes Tycoon
genuinely "the thing you check between meetings" because the game is
running whether you watch or not. It also makes Tycoon structurally
incompatible with most of the rest of the game's mechanics, which
operate on a game-day cadence. There is no shared timeline between
Career and Tycoon. There can't be a "today both your Career and your
Tycoon firm reacted to the same OPEC headline" moment, because Career's
"today" and Tycoon's "now" are different clocks.

The offline-catch-up flow is the mode's most polished single screen:
`ReturnScreen.jsx` renders the three-line recap, surfaces any pending
incident card, and only releases the player to the main view once
they've resolved everything. The recap is in-character ("While you
were away…"), shows the best earner, the biggest cost, and one rival
move, then a quiet AUM-delta footer. It's lovely.

### 1.9 Relationship to Career mode

The two modes share almost no state. `state.founderProfile` on the firm
is the only object Tycoon takes from Career, and even then only the
name and a couple of cosmetic fields (which are then used to render a
founder avatar). The firm does not know whether the Career-mode
player is currently a junior or a Partner. The Career-mode player does
not know they founded a Tycoon firm. There is no cross-pollination of
events, of named NPCs, of news cycles.

The brochure has long hinted at one specific bridge: "found your own
firm transitions into Tycoon," from the Career Act IV → Tycoon hand-off.
This bridge does not exist in code. There is no Career-side "I'm
leaving to start a firm" path; Tycoon is opened from the Main Menu and
seeded from any active player profile, whether or not that profile
has reached the partner rank in Career.

The mode is, in practice, an orphan. It runs in parallel to Career
without intersecting it.

### 1.10 Bugs, fragility, and known-bad surfaces

A handful of known fragility points:

1. **Rival firm duplication.** The two rival lists
   (`src/data/rivalFirms.js` and `src/modes/tycoon/rivals.js`) overlap
   in names but not in fields, and a fix to one doesn't propagate to
   the other.
2. **Strategy stubs.** Three of the five strategies (Prop, Vol, Family)
   share Global's loadout. The cards exist in the UI but the gameplay
   differentiation does not.
3. **Letter stack risk.** Although `applyElapsed` is careful to surface
   only one letter at a time (LP > year-end > office > regulator), if
   a player accepts the LP letter and the next tick fires immediately,
   the year-end letter can stack on top of the just-acknowledged LP
   modal in a way that looks confused.
4. **Offline cap edge case.** A player who returns after 24 hours
   only sees 8 hours of earnings. The recap text doesn't acknowledge
   the cap, so the player thinks the firm "underperformed."
5. **OfficeFloor performance.** 1,223 lines of SVG with framer-motion
   animations is heavy. On a mid-range Android phone the animation
   stutters when more than ~12 traders are placed.
6. **No save migration tests.** `migrateFirm` is defensive but
   untested. A backfill miss would silently corrupt a save.

That's where we are. The mode works, it has a distinctive visual
voice, it has one fully-realised dramatic system (LPs), and it has
significant structural gaps (no boardroom, no Career bridge, no
post-letter narrative density, no trader-on-trader interaction). What
follows is what's strong, what's broken, and what to build.

---

## Section 2 — What Is Working, What Is Wrong

### 2.1 Five strengths worth protecting

**1. The visual voice is unique in the genre.** Black, gold, Playfair
Display, mono numbers, generous spacing, no chrome, no excess
iconography. No other commodity-trading game looks like this. No other
*game* in any genre looks like this. The visual identity reads as
"private bank app" and that read is precisely correct for a mode about
running a firm. Every other tycoon game on the App Store leans into
cartoon stylisation; Tycoon leans into restraint. Protect this. Every
new surface should look like it belongs in the same supplement.

**2. The letter system is the strongest narrative artefact in the
entire product.** The founding letter, the office-unlock letter, and the
year-end letter are three of the best individual screens in COmodex.
They are exportable, they read like real institutional writing, and
they produce share artefacts. The voice is settled: clipped, slightly
literary, faintly anachronistic, never corporate. The infrastructure
(`html-to-image`, Playfair Display, the letter component pattern) is
reusable for any new letter we want to add. The model is right; the
volume needs to scale 10×.

**3. The LP cap-table system genuinely works as a dramatic layer.**
Eight named LPs, each with a personality, an allocation, a drawdown
threshold, a prestige requirement. Redemption letters fire when the
firm hurts the LP's threshold; offer letters fire when prestige earns
the LP's attention. The three-choice resolution (accept / negotiate /
fight) gives the player real agency. This is the one Tycoon system
that produces the *kind* of decisions the rest of the game keeps
promising: irreversible, in-character, consequential.

**4. The offline-first time model is a real differentiator.** Tycoon
running while you're not watching is a feature, not a bug. The
return-screen recap is the strongest single screen in the mode and it
makes coming back feel like an event. "While you were away…" is the
mode's signature beat. Cookie Clicker invented this; Tycoon
re-skinned it correctly for a trading-firm context. The offline cap
(8 hours) is a reasonable compromise that protects against absurdity
without punishing casual play.

**5. The difficulty curve scales the right way.** As AUM grows, LP
drawdown thresholds *tighten*, incident damage scales up 80×, rival
aggression scales 8×, and regulators start visiting. This is the
correct shape for a tycoon game — growth makes the game *harder*, not
easier. Most idle games invert this and become a treadmill. Tycoon
doesn't. The colossus tier (£1bn+) is a real place to be afraid of.

### 2.2 Eight problems

**1. The mode is mechanically thin once the loop is understood.** A
five-minute session asks the player to: glance at the AUM counter,
react to one news event (Long / Hedge / Short / Flat), maybe hire one
trader, maybe resolve one letter. Once a player has done each of these
once, every subsequent session is a permutation. The narrative skin
(rival moves, recap stories) is doing 90% of the work; the underlying
gameplay is paper-thin.

**2. There is no boardroom screen.** The LP system is letter-driven,
not conversation-driven. There is no quarterly board meeting, no LP-on-
LP politics, no co-investor pressure, no place where the player walks
into a room and sees the cap-table characters as bodies in seats. The
narrative gestures at a boardroom; the UI never shows one. This is the
single biggest missing surface.

**3. Three of five strategies are stubs.** Prop Shop, Boutique Vol Fund,
and Family Office are reskins of Global. The cards exist in the UI but
the gameplay differentiation does not. A player who picks Family Office
for the third run gets Global with a different colour and is right to
feel cheated.

**4. There is no Career → Tycoon bridge.** The strategic vision is
"reach Partner in Career, found your own firm, transition into Tycoon."
The implementation is "Tycoon is a separate Main Menu option." This is
the largest structural gap in the game. It also means Tycoon's
narrative is divorced from the player's primary identity, weakening
both modes.

**5. Letter density tails off after week two.** Three letter types is
not enough for a mode intended to span months. By the second time the
player hits £1m, they've seen the £1m letter. By month two of play,
the letter system is exhausted. The mode needs 20+ letter templates
across more triggers (LP joins, trader leaves, scandal hits, rival
collapses, press profile, conference invite, succession crisis, etc.)
to sustain the share-artefact engine.

**6. Trader hiring has no memory.** Fired traders vanish. There is no
"Lawrence Stein who you fired last August now runs Greycliff's metals
desk and is about to poach your number two" arc. The trader pool is
generative; the trader history is non-existent. Adding even a simple
"alumni" list — fired traders surface in rival news, sometimes try to
poach, occasionally come back hat-in-hand — would 5× the narrative
weight of every hire/fire decision.

**7. The press surface is missing entirely.** There is no CommodTimes-
equivalent for the firm. No TechCrunch-style profile when you cross
£100m. No FT Weekend feature when your strategy is unusual. No
Bloomberg Markets piece when you blow up. The mode that most needs a
press layer — a firm has external observers; a Career trader doesn't —
has none.

**8. Mobile fit is dubious.** OfficeView's 1,370-line layout has been
designed for desktop. The trading-floor SVG is wide. The hire roster
modal is full-screen. The AUM chart needs horizontal space. On a
phone, the mode either crops aggressively or scrolls in a way that
feels like a desktop site on mobile, not a phone-native app. Vision
explicitly bets on phone-first ambient play. Tycoon does not yet
honour that bet.

### 2.3 The ambient-mode question

Vision describes Tycoon as "the ambient thing she checks between
meetings." The right comparison is to Strava, to the GitHub streak
graph, to the weather app — things you glance at, not things you live
in. The product question is: is Tycoon, as built, actually that?

The honest answer is: **half.** The five-second ambient loop, the
floating particles, the AUM counter that climbs in the background, the
"while you were away" recap — those are the ambient half, and they
work. The hire roster, the LP panel, the OfficeFloor's twelve trader
animations, the news-reaction window — those are the deep-mode half,
and they pull the player into 20-minute sessions, not 90-second
checks.

The mode has, organically, drifted from ambient toward deep. This is
not bad in itself — a player who's enjoying a 20-minute Tycoon session
is a delighted player. But it cannibalises Career, which is the
intended deep mode. And it creates a positioning problem: if Tycoon is
already a deep mode, then we have *two* deep modes and *no* ambient
mode, which breaks the four-mode promise from Vision.

The architectural recommendation, foreshadowed in CLAUDE.md and the
lead-designer pass: **Tycoon should be re-narrowed to ambient.** The
deep surfaces (boardroom, M&A, succession) should be optional drill-
downs reached from the ambient surface, not the default experience.
The 90-second check should be the canonical session. The 20-minute
session should be the rare deep dive when the player chooses to go in.

This re-narrowing is the architectural through-line of Section 3.
Every feature is designed to either deepen the ambient surface (so a
90-second session feels richer) or to be a deep-but-optional
drill-down (so the player who wants to go deeper has somewhere to go).
None of the features add new shallow surfaces or expand the default
session length.

### 2.4 The orphan-status cost

Tycoon doesn't talk to any other mode. This costs the mode in four
specific ways.

First, **the founder has no biography.** When the player opens Tycoon
for the first time, the founder is a name and a generic avatar with no
backstory. Compare to Career, where the player has lived through years
of identity-formation events. The founder of Greycliff Capital ought
to have been *somebody* before they opened the firm — Mom's basement,
ex-Goldman, family money, ex-academic. None of that exists.

Second, **rivals are anonymous.** The named rival firms (Marlowe,
Hartwell, Vortex) are pure NPCs with no relationship to anyone the
player has met. If those rivals were retired Career traders from the
same society, the rival ticker would suddenly carry real social weight.

Third, **the firm has no audience.** Nobody outside the player knows
the firm exists. In a society league, friends should be able to see
each other's Tycoon firms — at minimum, AUM and name shown next to a
league profile. The "stealth wealth" of friends quietly running £200m
firms would be exactly the kind of social signal Vision keeps asking
for.

Fourth, **the firm has no post-life.** When a Tycoon firm fails (LP
mass exodus, scandal, regulatory closure), the firm just resets. There
is no "Greycliff Capital collapsed in 2024 after a metals trading
scandal" entry in any other mode's news feed. The firm's existence
ends with the player's session.

Each of these is fixable cheaply. The orphan status is a choice, not a
constraint.

### 2.5 The mobile-fit question

Vision and Structure both commit to phone-first. CLAUDE.md acknowledges
mobile as a load-bearing constraint. OfficeView, as built, was
designed for a 1440-wide canvas with hover states and modal stacks. On
a 390-wide iPhone, the experience degrades in specific ways:

- The AUM chart compresses to the point of unreadability.
- The OfficeFloor crops, hiding traders on smaller desks.
- The hire roster modal scrolls vertically with full-screen-per-card
  height.
- Letters render legibly, but the export-PNG button is below the fold.
- News-flash overlays cover 80% of the screen and require an extra tap
  to dismiss.

The mode is not broken on mobile but it is not native. Fixing this is
not a polish pass — it requires a mobile-first re-layout that treats
the phone as the canonical surface and desktop as the wider variant.
This is treated as a first-class feature in Section 3 (the Mobile-First
Tycoon entry, #20).

---


## Section 3 — Twenty Huge Features

Each feature below is sized so a single small builder team could ship a
working MVP inside one or two weeks, with depth and polish trailing
behind in later passes. Every feature carries a specific theory of why
this is the *kind* of thing Tycoon, specifically, needs — not "would
be cool to have" but "the mode is incomplete without it." Features are
ordered by gravitational pull on the mode, not by build order;
implementation sequencing is in Section 6.

### Feature 1 — The Real Boardroom

**Pitch.** A literal screen showing your LPs sitting at a table. Three
times a year the screen wakes up: a quarterly board call, an annual
review, and a crisis convocation when you've hurt them. The LP system
today is letter-driven and one-on-one; the boardroom is the system
played as a *room*, with the LPs reacting to each other in real time.
The cap table becomes a cast.

**Problem.** The current LP system has no synchronous beat. Every LP
letter is a private one-on-one decision. There is no moment where the
player sees all eight investors in one frame, hears Karlsson
(conservative, Nordic) shake his head at Marlin's (aggressive, alpha-
demanding) suggestion to lever up, watches Pacific (sovereign)
silently take notes while Ravensford (patient) defends you. The mode
promises a boardroom in tone but never delivers a boardroom as place.

**Mechanics.** Three boardroom triggers, each rendered as the same
boardroom screen with different copy and different stakes. The
**quarterly call** fires every 90 in-game days or 60 real-minutes
played. Each active LP delivers one in-character line about the
quarter — drawn from a template pool flavoured by personality and
recent performance. The player picks one of three priorities for the
next quarter (defend the book, push for alpha, expand the franchise).
The choice shifts a `quarterlyMandate` field that biases news-event
weighting and trader-revenue variance for the next 90 days. The
**annual review** is a larger ceremony every 365 in-game days. Each
LP votes on a continuation question — reup, hold, or redeem — and the
composite vote is shown as a sentiment bar with each LP's face. The
player gets a single response slot, a one-paragraph letter back picked
from three drafted templates. The **crisis convocation** fires when
drawdown exceeds 18% in 60 days or after a major scandal. All LPs in
one room demanding a plan. Player picks: defend, restructure, or wind
down the affected book. Each choice has a permanent effect on LP
composition. The boardroom screen uses cell-shaded "characters at a
long table" illustration — eight chairs, each LP at their seat, with
the empty chairs of redeemed LPs visible to signal absence. LPs whose
threshold is closest to triggering glow faintly in red.

**UI/UX.** A landscape-oriented screen. Letterboxed top and bottom so
the table dominates. LP portraits are stylised line-art busts in
their accent colours. Dialogue appears as Aaron-Sorkin-style
overlapping text bubbles, one LP at a time, with a one-second beat
between speakers. The player's three choices are *responses* drafted
at a desk with a typewriter animation, not buttons at the bottom.

**Benchmark.** Mass Effect's Council scene. The Council of Elrond.
Football Manager's board confidence panel re-imagined as a
conversation. *Industry* (HBO) — the Pierpoint partnership meetings.

**Files.** New: `src/modes/tycoon/Boardroom.jsx`,
`boardroomDialogue.js`, `boardroomTriggers.js`. Edit:
`firmEngine.js` to add `quarterlyMandate` field and boardroom trigger
checks. Edit: `OfficeView.jsx` to surface the boardroom card.

**Why it's dramatic.** The boardroom is the room every LP letter
secretly wants to be. It's where the mode's main characters meet each
other for the first time. It's also the one screen with built-in
shareability — "the day Karlsson walked out" is the kind of moment a
player screenshots.

**Risk.** Easy to over-write. Dialogue must be tight or the screen
becomes a wall of text. Ship 60 short lines per personality, not
three monologues.

**Effort.** Large. Two weeks for the MVP boardroom screen, another
two for the dialogue pool, a week for crisis-convocation integration.

**Dependencies.** Existing LP cap table and `pendingLpLetter` system.

### Feature 2 — Hire From Real Careers (Cross-Device Talent Pool)

**Pitch.** When a Career-mode player retires (any device, any
society member), their final stat block becomes a hire-roster
candidate in every other player's Tycoon mode. The talent pool stops
being generative and becomes social. Hiring "Aiden Walsh, retired
Singapore lead, three Era arcs survived" is qualitatively different
from hiring a randomly-generated junior, because Aiden was a real
person playing the game. The mode's biggest narrative-density problem
solved with one cross-mode bridge.

**Problem.** Trader hiring today is hiring an NPC. The candidate has
a name, a tier, a skill number, and nothing else. There is no
biography, no past employer, no reason to care which of the five
candidates you pick beyond the salary number. With cross-Career
talent, every hire carries the social weight of "I know this person's
reputation from the Hall of Fame."

**Mechanics.** Three tiers of candidate composition. **Local retired
traders** (60% of the roster) pulled from the existing
`legacyTraders.js` roster on the same device. Their stat snapshot
becomes a Tycoon-tier candidate. Skill is derived from final Career
rank: Junior → tier 5, Senior → tier 7, VP → tier 9, Partner → tier
10. They carry a one-line bio drawn from Career history ("retired
after a 14-month stint at Mercurix; specialty: copper"). **Society
retired traders** (30% of the roster, future-state) pulled from a
Supabase `legacy_traders` table populated by every society member's
Career retirements. The candidate carries the society member's display
name as the founder ("ex-Eli Goldfarb's character"). Hiring sends a
notification to that player: "Eli's old trader Aiden just got hired by
Greycliff Capital." **Generated juniors** (10% of the roster) remain
the current `generateTrader` baseline. The cross-device dimension
makes hiring a social act. A society member's lost trader becomes
another member's star. The hire roster becomes a *who's-who* of the
local society's last twelve months of play.

**UI/UX.** The hire-roster card grows a "Provenance" line that shows
the candidate's source. A small Hall-of-Fame icon appears for
cross-society hires. Hovering shows their last three Career-mode
highlights.

**Benchmark.** Hades' shade meta-progression. Football Manager's
regen players named after retired stars. Dwarf Fortress legends mode.

**Files.** Edit: `legacyTraders.js` to expose a
`legacyTradersAsHireCandidates()` adapter. Edit: `firmEngine.js`
`generateRoster()` to mix legacy candidates into the pool. New: a
Supabase `legacy_traders` table and a `syncLegacyTraders.js` sync
layer for the cross-society tier.

**Why it's dramatic.** Every hire becomes a story. Every retirement
becomes a future hire. The mode's biggest weakness (generative
flatness) solved by leaning into the product's biggest strength
(named characters across modes).

**Risk.** Privacy. Cross-society sync needs to be opt-in per player.
Some players won't want their failed Career trader becoming a meme.

**Effort.** Medium for local-only adapter (~3 days). Large for the
cross-society Supabase tier (~2 weeks, plus backend).

**Dependencies.** Existing `legacyTraders.js`. The cross-society
tier depends on the broader cross-society backend implied by Vision.

### Feature 3 — Named Rival Firm Tracker With Histories

**Pitch.** The five-or-so named rivals (Marlowe, Hartwell, Vortex,
Greycliff) stop being AUM tickers and become tracked competitors with
multi-year arcs. Each rival has a *story this year* — they're
expanding into Singapore, they just blew up a metals book, they hired
your number two, they're on the cover of the FT. The player can open
a rival profile and see their cap table, their press, their last six
moves, their last quarter's AUM trajectory. The street stops being
wallpaper.

**Problem.** Today rivals appear in two places: a leaderboard sorted
by AUM, and a scrolling event-log feed of one-line moves. The player
has no way to dig deeper. "Vortex went long copper" flashes by; there
is no rival profile to click into, no history to read, no relationship
to track. Rivals are flavour, not characters.

**Mechanics.** A new screen reached from the Leaderboard: tap a
rival's row, get their full profile. The profile carries identity
(founder name, founded year, headquarter city, accent colour,
reputation blurb), cap table (their LPs — which can overlap with
yours, Karlsson doesn't only allocate to one fund; conflicts of
interest visible), trajectory (a 12-month AUM line chart, sampled),
press (the last three fictional FT-style headlines generated from the
rival's recent moves), recent moves (the last 10 event-log entries
grouped by month), and relationship (have you ever poached their
trader? have they poached yours? have you both bet against each other
on copper?). Each rival's AUM trajectory is no longer just a constant
`growthPerSec` — it's interrupted by *campaigns* (a six-week run of
above-trend growth when they get a strategy right) and *crises* (a
two-week dip when they blow up). The player learns to read the
trajectory: Vortex's chart spikes hard every six months, then
collapses back; Hartwell's chart is a slow, unstoppable rise.

**UI/UX.** A bottom-sheet panel reached from any rival row. Top-third
is the identity card. Middle is the trajectory chart. Bottom is a
tabbed view: cap table / press / moves. Pinch-zoom on the chart shows
event annotations.

**Benchmark.** Football Manager's club page. The FT's company-page
layout. Disco Elysium's NPC dossier system.

**Files.** Consolidate `src/data/rivalFirms.js` and
`src/modes/tycoon/rivals.js` into `src/data/tycoonRivals.js`. New:
`RivalProfile.jsx`. Edit: `Leaderboard.jsx` to make rows tappable.
New: `src/engine/rivalCampaigns.js`.

**Why it's dramatic.** Rivals become a *cast*. The street stops being
flavour and starts being characters. Every named rival earns a
recurring storyline; the player picks favourites and grudges. The
mode's named-character density triples.

**Risk.** Volume. Five rivals each with a full profile is a lot of
copy. Ship two fully-realised rivals (Marlowe, Vortex) at launch;
the others get template-flavoured profiles filled in across the term.

**Effort.** Medium. One week for the screen, one week for the
campaign/crisis system, three days for rival-list consolidation.

**Dependencies.** Existing rival templates. The press feed (Feature
5) deepens this surface significantly.

### Feature 4 — Firm Origin Story

**Pitch.** The founding cinematic's third screen is currently a
single template. Replace with a *biographical* beat: where you came
from. Did you walk out of Goldman in protest of a trade you couldn't
sign? Did you inherit £40m of grandmother's gold and decide to deploy
it yourself? Did you start in your mother's basement with £25k of
student loans? Each origin is a distinct opening chapter that flavours
the firm for years.

**Problem.** Today the firm is a brand-new entity with no backstory.
The founder, the firm name, and the strategy are picked in sequence;
nothing about *why* the firm exists is established. The letter
template is the same regardless of who the founder is. The mode opens
flat — a fund that simply… exists.

**Mechanics.** Five origin templates, each a one-screen biographical
beat shown before the strategy picker. Each carries a starting-cash
modifier (Mom's basement -50%, Family money +200%, Goldman walkout
+25%), a starting prestige modifier (Goldman walkout +15, Family
money -5), a starting LP bias (Family money: an "anchor LP" — usually
a parent's friend — joins free), a flavour event pool (Mom's-basement
gets more "scrappy hustle" events; Goldman-walkout gets more "old
colleague calls" events; Family-money gets more "society-pages
embarrassment" events), and a one-line bio that surfaces in every
letter, press piece, and boardroom moment ("Founded in 2024 by a
former Goldman analyst…"). The origins meaningfully diverge the early
game. A Mom's-basement firm on hard mode is a different experience
from a Family-money firm playing the same way.

**UI/UX.** A new founding stage between strategy and name. Five
postcard-style cards laid out in a row, each with a stylised
illustration (basement door, Goldman lobby, polo club, university
quad, divorce-settlement check). Tap to read the half-page bio. Pick
one to commit.

**Benchmark.** Disco Elysium's archetype select. *Suzerain*'s
backstory chapter. Crusader Kings 3's character origin screen.

**Files.** New: `src/modes/tycoon/origins.js`, `OriginPicker.jsx`.
Edit: `FoundingCinematic.jsx` to insert the origin stage. Edit:
`firmEngine.js` `createFirm` to consume origin modifiers. Edit:
every letter template to weave the origin bio line into its body.

**Why it's dramatic.** The firm finally has a *why*. The player can
play a different firm by picking a different origin, in the same way
they play a different character by picking a different Era in Career.
The mode gains a second axis of replayability for almost no cost.

**Risk.** Stub origins. Three of the five strategies are already
stubs; adding five origins risks doubling the unfinished surface.
Ship three deep origins (Mom's basement, Goldman walkout, Family
money) and mark the others "coming soon."

**Effort.** Medium. The picker is small (3 days); origin modifier
plumbing through letters/events is the longer tail (~1 week).

**Dependencies.** Founding cinematic. Event-bias system already
exists for strategies; origins extend it.

### Feature 5 — The CommodTimes Press Section for Firms

**Pitch.** A press surface inside Tycoon. Every milestone the firm
crosses generates an FT-style article: founding announcement, first
£10m, first office expansion, first scandal, first acquisition. The
player can archive their press, share individual pieces, and watch
their firm's media reputation evolve. The mode that most needs a press
layer (a firm has external observers; a trader at a desk doesn't)
finally gets one.

**Problem.** Tycoon today has no audience. The firm grows in private;
no fictional journalist notices. Every other dramatic surface in the
product — Career's CommodTimes, the Sunday Power Rankings —
acknowledges that the player is *being observed*. Tycoon does not.
The result is a mode where the firm's milestones feel solitary even
when they're significant.

**Mechanics.** A new section inside the existing CommodTimes
infrastructure called "Markets & Funds." Article triggers fire on
firm founding (single article day 1), each office unlock
(one-paragraph dispatch about your expansion), each year-end tier
crossing (feature-length piece), each scandal resolution (front-page
if mishandled, buried if not), each new-LP acceptance (one-line
"Whitfield Trust adds Greycliff to portfolio"), each major rival event
involving you (poach, public bet against, M&A approach), and an
annual year-end summary (a longer piece compiling the year's
narrative). Each article uses a template pool seeded by the firm's
strategy, origin, and current numbers. Voice: clipped, FT
Weekend-supplement, faintly sceptical of new money. Article length
varies from 50 words (short dispatch) to 400 words (year-end
feature). Each is exportable as a PNG with the existing letter-card
visual language. The articles accumulate in an archive. After a year
of play, the archive becomes the *biography* of the firm — narrated
by an imagined journalist, not the player.

**UI/UX.** A new tab inside CommodTimes called "Markets & Funds."
Articles in reverse-chron. Article view uses the existing layout
(Playfair Display headline, Inter body) with a byline that varies by
section. Share button generates a PNG. Archive view is a year-by-year
timeline.

**Benchmark.** Bloomberg Markets features. The FT Weekend's "Fund
Profile" column. *The Athletic's* mid-week long-reads. *Disco
Elysium*'s in-world journalism.

**Files.** Edit: `src/engine/commodTimes.js` to add firm-press
article templates and triggers. New:
`src/components/CommodTimesMarketsFunds.jsx`. Edit: `firmEngine.js`
to fire article triggers alongside the existing letter triggers.

**Why it's dramatic.** Every firm milestone is now witnessed. The
player's run accumulates a body of fictional press that they can
archive, share, and read back. The firm gains an external narrator.

**Risk.** Template thinness. Articles must be varied enough that a
returning player isn't reading the same words for the third time.
Ship 6+ template variants per trigger, with seeded variable
substitution.

**Effort.** Medium. The template system and trigger plumbing is ~1
week; copy work for 6× templates × ~12 triggers is the bulk (~2
weeks).

**Dependencies.** Existing CommodTimes infrastructure. Existing
letter trigger pattern in `firmEngine.js`.

### Feature 6 — The Trading Floor Visualization

**Pitch.** OfficeFloor.jsx already draws desks and traders, but it's a
flat 2D plan. Re-imagine it as a real *floor* — an isometric or
perspective view of the firm's bullpen, with hired traders animated
at their desks doing trader things (typing, shouting into phones,
crowding around a senior's screen during a news event, walking out
when fired). The floor breathes. The mode that's about *people in a
room* finally shows the room.

**Problem.** OfficeFloor today is a top-down grid. Trader avatars
appear as static portraits at desks. There is no sense of motion, no
sense of mood, no sense that the firm is a place with energy. When
news fires, nothing on the floor changes. When a trader is hired,
they materialise at their desk with no animation of arrival. When a
star trader is at the firm, you can't tell from looking at the floor.

**Mechanics.** The floor view stays mostly the same in terms of
state (each trader has a desk position) but gains an
**ambient-animation layer** driven by current firm conditions. When
news fires, traders animate "reaction" sequences — the head-trader
walks over to a junior's desk, hands gesture, screens are shared. When
a trader is the day's best earner, they get a faint halo. When a
trader is on the chopping block (you've opened the fire-confirm
modal), they slump. When the firm is in drawdown, the lighting cools.
When a year-end letter fires, the floor empties briefly for a "team
gathered in the boardroom" cutaway. Hired traders animate-in over a
two-second walk from the elevator to their desk. Fired traders pack a
box and walk out. New office unlocks open a new room of the floor
with a brief celebratory animation.

The state model needs almost no new fields — most ambient triggers
read from existing state (active news, recent recap, pending letters).
A new `traderMood` derived field gives the floor's animation layer a
single source of truth.

**UI/UX.** Switch from top-down grid to isometric tile view with
perspective. Each desk is a small isometric workstation with screens
and a chair. Traders are seated SVG figures with a four-frame ambient
animation (idle, typing, on-phone, reacting). The whole floor is
zoomable: pinch out to see all offices at once as a "world map of
desks"; pinch in to focus on a single desk and read its trader's
recent activity.

**Benchmark.** Theme Hospital's room view. The Sims 1's apartment
view. Yes, Your Grace's throne room. The bullpen scenes in *Industry*
or *Margin Call*.

**Files.** Heavy rewrite: `src/modes/tycoon/OfficeFloor.jsx` from
1,223 lines of flat SVG to an isometric system. New:
`src/modes/tycoon/traderMood.js` to compute mood from state. Edit:
`firmEngine.js` to expose mood-trigger events (hire, fire, news
react, drawdown).

**Why it's dramatic.** The floor stops being a sprite sheet and
starts being a *place*. Players will leave Tycoon open in a tab just
to watch the floor breathe. The visual difference between a quiet day
and a news-event day becomes visceral. This is the surface most
likely to produce ambient retention — the "I'll just check what the
floor's doing" reflex.

**Risk.** Performance. The current OfficeFloor already stutters on
mid-range Android with 12 traders; isometric perspective with
per-trader animations makes that worse. Mitigation: lazy-render
desks off-screen; cap animation frames at 30fps; gate the most
expensive animations behind a "Floor Animations" setting that defaults
on for desktop, off for mobile.

**Effort.** Large. The rewrite is two weeks of engine work plus a
week of art (isometric tile set). Ambient-mood plumbing is another
week.

**Dependencies.** Existing trader state. OfficeFloor's existing
trader-position model.

### Feature 7 — The First Scandal Arc (Year 2 Set Piece)

**Pitch.** A structured but unique narrative arc that fires once per
firm, between months 4 and 8 of real-time play. A junior trader of
yours commits an irregularity (mismarked a position, took an
unauthorized risk, traded ahead of a client). You discover it in a
ReturnScreen-style incident, but unlike normal incidents this one
*persists* across multiple play sessions — the regulator wants
documents, the LP wants explanations, the press wants a comment, the
junior wants a deal. Resolving the arc takes a week of real time and
permanently shapes the firm's reputation.

**Problem.** Today's incident system is one-card-per-incident. Pick
A/B/C and it's over. There is no incident that takes more than thirty
seconds to resolve. The mode lacks the kind of multi-session arc that
makes a story stick — the moment a player tells their friend "I'm
dealing with a real scandal in Tycoon right now, I can't fire him yet
because the FCA is still on the floor."

**Mechanics.** The arc is a state machine with five stages, each
lasting roughly 24 real-hours by default:

- **Stage 1 — Discovery.** A junior's tickets don't reconcile. The
  player gets a 3-line incident card with two preliminary choices:
  *escalate to compliance* or *handle quietly*. Each choice tints
  the rest of the arc.
- **Stage 2 — Investigation.** A ReturnScreen-equivalent card appears
  on the next session showing what the player's compliance officer
  (or the player themselves, if they chose "handle quietly") found.
  Player picks how to brief the LPs.
- **Stage 3 — Regulator.** The FCA visits. Three documents are
  requested. Player drafts answers (multiple-choice tone: cooperative
  / lawyered up / stonewall).
- **Stage 4 — Press.** A CommodTimes article fires. Player drafts a
  reply or declines to comment.
- **Stage 5 — Resolution.** The junior is fired, prosecuted,
  redeemed, or quietly moved on. A final letter to LPs goes out.

The arc state lives in `state.activeScandalArc` and persists across
sessions. Each stage's resolution writes a permanent line into the
firm's history. The arc's total impact on AUM, prestige, and LP
composition is meaningfully larger than any single incident.

**UI/UX.** A persistent "Scandal Open" pill in the top-bar throughout
the arc, with a stage indicator. Each stage uses the existing letter-
card visual language. The final-stage resolution shows a summary card
listing every choice the player made.

**Benchmark.** Persona 5's confidant arcs. Disco Elysium's case
investigations. The Wire's slow-build season structure.

**Files.** New: `src/engine/scandalArc.js` (the state machine).
Edit: `firmEngine.js` to trigger and tick the arc. New:
`src/modes/tycoon/ScandalStage.jsx` (the stage card UI). Edit:
`commodTimes.js` for the press-stage article template.

**Why it's dramatic.** A scandal that takes a week to resolve is a
scandal that the player remembers. Every choice along the way
compounds. The mode finally has a long-form story beat — not a
one-card incident, an *arc*.

**Risk.** Stickiness. If the arc fires for a player who's only
playing once a week, it'll take five weeks to resolve and lose
emotional weight. Mitigation: arc stages advance on session-open,
not real-time, so a returning player sees stage 2 the next time they
open the app even if a month has passed.

**Effort.** Large. Three weeks for the state machine and the five
stage cards. Two weeks for the copy across all stage variants.

**Dependencies.** Existing incident infrastructure. The press
section (Feature 5) for Stage 4.

### Feature 8 — M&A System (Acquire Rivals, Get Acquired, Hostile Takeovers)

**Pitch.** Once you cross the Mid-Market tier (£50m AUM), the
mergers-and-acquisitions deck opens. Smaller rivals become acquirable
(roll up their AUM and their LPs). Larger rivals can make
acquisition offers for you. Hostile bids fire at moments of
weakness. M&A is the late-game's most decisive lever — and the only
way to actually take over the leaderboard rather than slowly grind
past it.

**Problem.** Late-game Tycoon plateaus. Past Titan tier (£500m+),
revenue growth slows, rival AUMs are too high to catch organically,
and the mode runs out of new mechanics to introduce. There is no
strategic decision powerful enough to reshape the leaderboard. The
mode needs a late-game lever; M&A is it.

**Mechanics.** Three M&A surfaces:

- **Outbound acquisition.** Once at Mid-Market, a new "Acquisitions"
  drill-down appears in the top-bar. Lists every rival smaller than
  you with a sticker price (typically 1.2-1.8× their current AUM,
  paid in cash + your future revenue share). Acquiring a rival rolls
  their AUM into yours, transfers their LPs (some of whom may
  redeem on the news), and assigns one of their traders to your
  pool. The acquired rival vanishes from the leaderboard.
- **Inbound offer.** Larger rivals occasionally send an
  acquisition-offer letter. Three choices: *accept* (game over for
  this firm — you become a senior partner at the acquirer, and the
  player starts a new founder run with prestige carryover); *counter*
  (negotiate terms, bumps offer 30% but raises the stakes); *reject*
  (rival becomes hostile, opens a 30-day window for a hostile bid).
- **Hostile takeover.** During a drawdown or scandal, a hostile bid
  fires. The player must defend by acquiring LP commitments, taking
  on debt, or finding a white knight. If the defence fails, the firm
  is acquired against its will.

Each M&A event has a permanent leaderboard effect. The mode's
"strategic depth" question — what does a player do once they're #2 on
the leaderboard — finally has an answer.

**UI/UX.** A new top-bar drill-down: Acquisitions. Inside is a
Bloomberg-Terminal-styled grid of rivals with sticker prices,
quality scores, and a "Pursue" button. Hostile-defence is a
multi-screen drama lasting 30 in-game days.

**Benchmark.** Capitalism Lab. Hardwar (corporate takeover
mechanics). The HBO miniseries *Succession*.

**Files.** New: `src/engine/maEngine.js` (the M&A state and
trigger system). New: `src/modes/tycoon/Acquisitions.jsx`,
`src/modes/tycoon/InboundOffer.jsx`, `HostileDefence.jsx`. Edit:
`firmEngine.js` to integrate.

**Why it's dramatic.** Late-game gains a top-end mechanic. Players
who used to plateau at £600m have a reason to push to £1bn —
acquiring Marlowe Capital is a real possibility. Players being
acquired feel the weight of having built something worth buying.

**Risk.** Balancing. M&A is the most balance-sensitive system in
the mode; a wrong sticker price turns the leaderboard into a
roll-up game. Ship with conservative pricing, tune across 4 weeks.

**Effort.** Large. Three weeks for the engine, two for UI, one for
balance.

**Dependencies.** Rival profile tracker (Feature 3) for the
acquisition shortlist UI. The leaderboard system. Difficulty tiers.

### Feature 9 — Strategy Templates That Actually Diverge

**Pitch.** Replace the three stub strategies (Prop Shop, Boutique Vol
Fund, Family Office) with three deeply-differentiated strategies that
play meaningfully differently from Global and Macro. Each strategy
should produce a recognisably different mid-game — different LP
composition, different commodity bias, different event pool, different
late-game ceiling.

**Problem.** Three of five strategies are reskins. A player who
picks Family Office for their third run gets Global with a different
colour and rightly feels cheated. The mode's promise of replayability
is undercut by the absence of real strategic differentiation.

**Mechanics.** Each fleshed-out strategy gets:

- **Different starting LP pool.** Family Office starts with one
  conservative anchor LP (Karlsson, ungated, sticky); Prop Shop
  starts with zero LPs and double cash; Boutique Vol starts with one
  specialist LP (a new "Solana Vol Partners" niche LP).
- **Different commodity bias.** Boutique Vol biases news events
  toward natgas/copper (high-vol commodities); Family Office biases
  toward gold/crude (stable commodities); Prop Shop has no bias —
  pure broad-market.
- **Different LP threshold behaviour.** Family Office LPs have
  tighter drawdown thresholds but never send hostile letters (they
  send "concerned" letters with softer options); Prop Shop has no
  LPs at all to worry about until you decide to take outside capital.
- **Different ceiling.** Boutique Vol caps at Major tier (£500m) —
  the strategy explicitly refuses to scale further; Family Office is
  uncapped but grows slowly; Prop Shop scales fast but blows up
  spectacularly when it blows.
- **Different ending.** Each strategy has a unique end-state arc:
  Boutique Vol's is "we became the best in our niche"; Family Office's
  is "the third generation took over"; Prop Shop's is "we sold to a
  bank or we blew up."

**UI/UX.** The strategy picker stays mostly the same; the cards now
each have a "Depth: Deep" badge (vs the old "stub"). A new
"strategy character" preview shows what mid-game looks like.

**Benchmark.** Civilization's civ-pick differentiation. FTL ship
variants. The class system in any decent RPG.

**Files.** Edit: `src/modes/tycoon/FoundingCinematic.jsx`
strategy definitions. Edit: `firmEngine.js` to use strategy LP
biases. Edit: `newsEvents.js` for strategy-biased rolls. New: LPs in
`lps.js` for the niche specialists.

**Why it's dramatic.** The mode finally honours its replayability
promise. A player can pick a different strategy and get a
genuinely different game. The strategy choice becomes the most
consequential decision in the founding cinematic, not the most
cosmetic.

**Risk.** Volume. Five deep strategies × the systems they touch is a
lot of permutation. Mitigation: ship Family Office and Prop Shop in
full (the two most distinct from Global), leave Boutique Vol as a
stub for a later pass.

**Effort.** Medium-large. Two weeks per fully-deepened strategy.

**Dependencies.** The strategy infrastructure already exists; this
is filling it in.

### Feature 10 — Recruit Pipeline (Alumni Network Grows)

**Pitch.** A persistent "alumni network" that tracks every person
who's ever worked at your firm — current, former, fired, retired,
moved to rivals. The alumni network is the single most powerful
recruiting tool a real firm has, and the game's recruiting today has
none of it. With this feature, every hire becomes a long-term asset:
former employees send candidates, return for second tours, refer to
their old colleagues for warm-introduction LP meetings.

**Problem.** Hiring today is one-shot: a five-candidate roster,
pick one, the rest disappear. There is no compounding effect from
the firm's hiring history. Fired traders are gone. Retired traders
are gone. The mode's hiring loop is a treadmill, not a network.

**Mechanics.** A new `state.alumni` array, appended whenever a
trader leaves the firm (fired, retired, poached, moved to a rival).
Each alumni record carries the trader's identity, departure reason,
and current location. Alumni produce three kinds of in-game effects:

- **Warm-introduction candidates.** Periodically, an alumnus
  "introduces" a candidate to the hire roster. These candidates are
  one tier above what the roster would otherwise generate, with a
  one-line provenance ("Introduced by Lawrence Stein, ex-metals
  desk").
- **Return-for-second-tour offers.** When prestige is high, an
  alumnus may send a letter offering to come back — usually one
  tier higher than when they left, at a 20% salary premium. Comes
  with a free morale bump.
- **LP warm intros.** Alumni who've moved to rival firms or
  family offices occasionally introduce you to their new
  employer — a free new-LP-offer letter at a friendlier threshold.

Alumni who you fired badly (mishandled scandal, blamed publicly)
produce *negative* effects: they take their candidates to rivals,
they brief reporters when your scandal arc fires, they cite you in
the FT.

**UI/UX.** A new "Alumni" tab in the LPPanel/Hire stack. Lists every
former trader with their current location and last interaction. A
relationship-strength bar shows whether the alumnus left on good
terms.

**Benchmark.** Football Manager's player-history database.
LinkedIn's "your network" surface. The Wire's institutional memory.

**Files.** New: `src/modes/tycoon/alumni.js`. Edit: `firmEngine.js`
`fireTrader` and `removeTrader` to write alumni records. Edit:
`generateRoster` to occasionally surface alumni-introduced
candidates. New: `src/modes/tycoon/AlumniPanel.jsx`.

**Why it's dramatic.** Every hire becomes a long-term relationship,
not a one-shot transaction. The firm's history compounds. Players
start firing carefully because alumni remember.

**Risk.** State bloat. A firm running for a year may accumulate 80+
alumni; the UI needs filtering. Mitigation: cap displayed alumni at
30, sort by recency and relationship strength.

**Effort.** Medium. One week for the engine plumbing, three days for
the panel, four days for the alumni-effect surfaces (intros, return
offers, LP warm intros).

**Dependencies.** Existing fire/retire flows. Cross-Career hire pool
(Feature 2) for alumni who go on to new lives.

### Feature 11 — Trader-Led Research Notes (Analysts Publish, You Bet Against)

**Pitch.** Analysts on your floor publish research notes — short,
in-character pieces predicting commodity moves. The notes appear in
the AmbientFeed and accumulate in a "Research" archive. The wrinkle:
you can choose to *trade against* your own analyst's call, betting
they're wrong. Right calls boost the analyst's reputation; wrong calls
demolish it. The mode's analyst hires finally have an actionable
voice.

**Problem.** Today, hired traders just produce per-second revenue.
They have specialisations but they don't have *opinions*. There is
no in-character voice from the floor. The hire roster's diversity
in specialty matters arithmetically (spec-match bonus) but not
narratively.

**Mechanics.** Each trader publishes a research note roughly every 4
hours of real-time play. The note picks a commodity (biased toward
the trader's specialisation), a direction (long/short), and a
3-day target. Note text is generated from a template pool of ~30
patterns ("Crude looks soft into the OPEC meeting. We'd be sellers
above $89."). The note surfaces as a card in a new "Research" tab
inside CommodTimes.

The player has three choices per note: **back it** (your firm's
revenue from that commodity is amplified +20% if the note is right,
-20% if wrong); **fade it** (inverse — you bet against your own
analyst); **ignore** (no effect). After the 3-day target, the
multiplier resolves and the analyst's `noteScore` field updates.

Analysts with high noteScore become firm "stars" — their notes are
weighted heavier in the algorithm, they generate more revenue, rival
firms try to poach them. Analysts with low noteScore stop publishing
and may be fired by the player.

**UI/UX.** Research notes appear as small cards in the AmbientFeed
and a dedicated Research tab in CommodTimes. Each card shows the
analyst's portrait, the call, the target, the time remaining, and
the three action buttons. A small accuracy bar shows their
historical score.

**Benchmark.** Real sell-side research notes. The "betting on
yourself or against yourself" dynamic of *Margin Call*. The Athletic's
NBA prediction columns.

**Files.** New: `src/engine/researchNotes.js`. Edit: `firmEngine.js`
to tick notes and resolve them. New:
`src/modes/tycoon/ResearchTab.jsx`. New: a small `noteScore` field on
each trader.

**Why it's dramatic.** Every analyst becomes a *voice*. The player
forms opinions about who's a good caller and who's a bad caller.
Backing or fading a trader's call adds a layer of strategic decision
to the ambient loop that doesn't exist today.

**Risk.** Cognitive load. Notes that fire too often or that demand
too much player attention break the "ambient" promise. Mitigation: a
trader publishes at most one note per session; notes auto-resolve to
"ignore" if the player doesn't act before the 3-day window closes.

**Effort.** Medium. One week for the engine, four days for the UI,
three days for the template pool of analyst voices.

**Dependencies.** Existing trader state. The CommodTimes
infrastructure for the Research tab.

### Feature 12 — Culture System (Cowboy / Institutional / Quant / Family Office)

**Pitch.** Every firm has a culture, and the culture *drifts* with
your hiring choices. Hire a lot of aggressive specialists and your
culture trends Cowboy. Hire careful generalists and it trends
Institutional. Hire only quant types and it trends Quant. Hire only
relationship-driven seniors and it trends Family Office. Culture
affects everything: which LPs join, which incidents fire, which
strategies succeed, what the press writes about you.

**Problem.** Today the firm has a strategy (set at founding) but no
culture (set by your behaviour). The strategy is static; culture is
dynamic. A real firm's character changes as people come and go. The
mode has no system that captures this drift, which means the firm
always feels the same regardless of how the player has been hiring.

**Mechanics.** A four-axis culture score (each on a 0-100 scale):

- **Aggression** (raised by hiring aggressive specialists and
  high-risk traders; lowered by careful generalists)
- **Discipline** (raised by long-tenured hires and well-handled
  scandals; lowered by frequent firing and unauthorised positions)
- **Quant-orientation** (raised by hiring quant specialists; lowered
  by relationship-driven hires)
- **Relationship-orientation** (raised by long-tenured seniors and
  warm-introduction hires; lowered by quant-heavy desks)

The four axes are surfaced as a "culture wheel" in a new Firm
Profile screen. Each axis crossing a threshold (>70 or <30) shifts
the firm's stated culture archetype. The archetype is shown next to
the firm name throughout the UI ("Greycliff Capital · Cowboy fund").

Culture has concrete effects: LP offers are weighted toward LPs
whose mandate matches your archetype (Karlsson won't allocate to a
Cowboy fund); incidents are biased by archetype (Cowboy firms get
more rogue-trader events; Family Office firms get more "succession
crisis" events); press articles invoke the archetype ("Greycliff is
the City's loudest new cowboy fund").

**UI/UX.** A new Firm Profile screen accessible from OfficeView.
The four-axis culture wheel is the hero visual — a radar chart with
the archetype name in the centre. Below: a list of "How your culture
got here" — the last five hires that moved the dial.

**Benchmark.** Crusader Kings 3's traits and culture system. The
Sims' personality traits. Spotify Wrapped's "your music taste"
visual identity.

**Files.** New: `src/engine/firmCulture.js`. Edit: `firmEngine.js`
hire/fire functions to update culture on each transaction. New:
`src/modes/tycoon/FirmProfile.jsx`. Edit: LP and incident roll
weights to respect culture.

**Why it's dramatic.** The firm acquires a personality the player
shaped without ever explicitly choosing. The mode finally captures
the most subtle truth about firms: that they become what they hire.
Players start treating individual hires as identity-defining.

**Risk.** Over-determination. If culture too quickly locks the firm
into one archetype, the player feels railroaded. Mitigation: culture
drifts slowly (each hire moves the dial by 1-3 points on a 100-point
axis); archetype shifts only at thresholds that take 20+ hires to
cross.

**Effort.** Medium. Three days for the engine, one week for the
profile screen, four days for hooking culture into LP/incident/press
weighting.

**Dependencies.** Existing trader specialisations. LP catalogue.
Press section (Feature 5) for culture-invoking articles.

### Feature 13 — Quarterly Conferences (Networking Events)

**Pitch.** Four times a year, a conference fires — Davos (January),
SXSW (March), Sun Valley (July), the FT Commodities Summit (October).
Each conference is a 5-minute beat: a screen with a list of named
attendees (LPs, rivals, the founder), and the player picks who to
meet. Each meeting produces a small but persistent effect — a new
LP intro, a rival's secret, a deal opportunity. Conferences are
where the social layer of finance lives, and Tycoon currently has
none of it.

**Problem.** The firm is socially isolated. LPs interact only through
letters. Rivals interact only through event-log moves. There is no
moment where the player and the cast are physically in the same room
outside of the (proposed) boardroom. Real finance is largely
conducted at conferences; the mode has no surface for that.

**Mechanics.** Each conference fires on its real-world calendar date
(or a sped-up game-calendar equivalent). The conference screen shows
8-12 named attendees — a mix of your existing LPs, rivals, your
alumni who've moved on, and 2-3 "cameos" (named industry figures
from a fixed pool). The player picks 3 attendees to meet.

Each meeting resolves as a small narrative beat:

- **LP meeting** → faster prestige accrual with that LP, or a
  follow-on offer letter.
- **Rival meeting** → intel about their upcoming move (you see
  their next campaign before it fires).
- **Alumni meeting** → a warm-introduction candidate for the hire
  roster.
- **Cameo meeting** → a random opportunity — a one-time trade idea,
  a press intro, an invite to a private deal.

Each meeting is a 30-second card with three options: warm
(relationship +), transactional (intel +), or aggressive (deal +
relationship -). Outcomes accumulate as a small "Conference Summary"
post-mortem.

**UI/UX.** A magazine-spread visual: conference name, date, glamour
photo of the venue, a grid of attendee portraits. Selected attendees
are highlighted. The meeting cards use the existing letter visual
language. Post-conference summary is exportable as a PNG.

**Benchmark.** Persona 5's confidant meetings (one slot per
attendee per period). Crusader Kings 3's grand councils. The actual
agenda of Davos.

**Files.** New: `src/engine/conferences.js` (calendar + attendee
roll). New: `src/modes/tycoon/Conference.jsx`. Edit: `firmEngine.js`
to fire conferences on schedule.

**Why it's dramatic.** Conferences are the social heart of finance,
and the mode finally has them. The cast comes together four times a
year. Every conference produces a story ("I met Karlsson at Davos and
he warmed up to me"). The 5-minute session shape gets its first true
beat.

**Risk.** Fatigue. Four conferences a year is fine; eight is too
many. Hold the cadence strict.

**Effort.** Medium. One week for the engine, four days for the
conference screen, three days for the meeting-card pool.

**Dependencies.** Existing LP/rival rosters. Alumni system (Feature
10) for alumni cameos.

### Feature 14 — The 10-K (Annual Report as Shareable Design)

**Pitch.** Once a year, the firm publishes its 10-K — a 4-page
designed annual report. Page 1 is the year's hero stat (AUM growth,
top hire, biggest win). Page 2 is the cap table summary. Page 3 is
the trading performance breakdown. Page 4 is the chairman's letter
(written by the player's founder). The whole thing exports as a
single PDF or a multi-page PNG carousel, and it's the single most
shareable artefact the mode produces.

**Problem.** The year-end letter is the closest thing the mode has
to an annual report, but it's one screen. A real fund's annual
report is *the* artefact — it's what LPs read, what the FT covers,
what new LPs request before allocating. The mode's annual-summary
moment is undersized for the importance of the milestone.

**Mechanics.** Fires once per in-game year (every 365 in-game days
or once per 12 real-hours played, whichever first). The 10-K is a
4-page document with fixed structure:

- **Page 1 — Hero stat.** Big number, hero photo, year-in-review
  one-paragraph caption. Picked from the year's most impressive
  metric.
- **Page 2 — Capital.** The cap table summary — every LP's current
  allocation, joining date, drawdown headroom. Visualised as a
  stacked horizontal bar.
- **Page 3 — Performance.** Per-commodity P&L breakdown.
  Trader-by-trader contribution (anonymised by tier).
- **Page 4 — Chairman's letter.** The year-end letter content,
  signed by the founder.

The 10-K visual language is print-magazine: Playfair Display, two-
column body, large pull-quote, footnote-style numbers at the bottom.
Each page is exportable independently or as a 4-page carousel.

**UI/UX.** A new full-screen overlay that takes over the OfficeView
on the trigger day. Pages animate-in left-to-right. A "Generate
PDF" button at the end produces a single shareable artefact. Past
years' 10-Ks accumulate in an archive.

**Benchmark.** Berkshire Hathaway's annual letter. Spotify Wrapped's
end-of-year carousel. The Athletic's year-in-review pieces.

**Files.** New: `src/modes/tycoon/AnnualReport.jsx` (the 4-page
overlay). New: `src/modes/tycoon/annualReportTemplates.js`. Edit:
`firmEngine.js` to fire the 10-K trigger annually. Edit:
`YearEndFirmLetter.jsx` to feed its content into Page 4.

**Why it's dramatic.** The mode's biggest annual moment finally
matches its weight. Players will queue up their 10-K for the year-
in-review Discord drop. The artefact is the single most-shared
output the mode produces.

**Risk.** Template fatigue. If the 4-page template doesn't vary
year-to-year, the second year's report feels like a re-skin.
Mitigation: each year's hero stat varies based on what's actually
notable; each year's chairman's letter pulls from a different
template based on the year's tone (recovery year, growth year,
quiet year, scandal year).

**Effort.** Medium-large. Two weeks for the 4-page layout and PDF
export. One week for template variation.

**Dependencies.** Existing year-end letter. Cap table. Per-commodity
revenue tracking (which `firmEngine.js` doesn't fully break out
today — needs minor engine work to track per-commodity P&L).

### Feature 15 — Succession Crisis (Founder-CEO Hand-Off)

**Pitch.** After 18 in-game months of play, the firm faces a
succession question. The founder is the firm — but firms outlive
founders. The player gets a multi-stage succession arc: pick an
heir from among your seniors, structure the hand-off, decide whether
to retain a chair role or fully step back. The succession arc
permanently changes who runs the firm and how the LPs see it.

**Problem.** The mode has no end-state. A player who's been growing
the firm for six months has nowhere narrative to go. The mode keeps
ticking; the player keeps gaining AUM; nothing about the firm's
*identity* evolves past the year-3 mark. Succession is the missing
arc that lets the firm — and the mode — graduate.

**Mechanics.** A four-stage succession arc, triggered manually by
the player from a "Succession" drill-down once eligibility hits:

- **Stage 1 — Identify heirs.** The system surfaces 2-4 of your most
  senior, longest-tenured traders as candidate heirs. Each candidate
  carries strengths and risks ("Lawrence: deep relationships, soft
  on risk. Priya: brilliant calls, divisive with juniors.").
- **Stage 2 — Pick the heir.** The player picks one. The other
  candidates may resent the decision and leave for rivals.
- **Stage 3 — Structure the deal.** Three structures: clean break
  (player retires, heir runs everything, max prestige bump);
  chair role (player stays as a chair, advisory only, mid prestige);
  co-leadership (player stays operational, heir is COO, low
  prestige but no transition risk).
- **Stage 4 — LP reactions.** Each LP votes on whether the
  succession is acceptable. Their votes feed back into a final
  retention summary.

Post-succession, the firm has a new name on the door (the founder
becomes "Chairman" or "Founder Emeritus"). LP composition shifts.
A new generation of seniors becomes hireable. The mode keeps
running, but the firm's identity has shifted — and the player can
either start a new founder run (with a 10% prestige carryover) or
keep playing the now-elder-statesman role with the existing firm.

**UI/UX.** The four stages each use the boardroom visual language
(Feature 1). The heir-selection screen is a side-by-side comparison
of candidates. The final post-mortem is exportable as a 10-K-style
report (Feature 14).

**Benchmark.** *Succession* (HBO). The actual succession at JPMorgan.
Crusader Kings 3's heir-system.

**Files.** New: `src/engine/successionArc.js`. New:
`src/modes/tycoon/SuccessionStage.jsx`. Edit: `firmEngine.js` to
allow eligibility checks. Edit: `traderPool.js` for senior-eligibility
logic.

**Why it's dramatic.** The first true end-state in the mode. Players
who've invested 18+ months get a graduation ceremony. The mode
acquires real long-form structure.

**Risk.** Trigger timing. Players will hit the eligibility threshold
at very different real-times depending on play frequency. Mitigation:
succession is *available* but not *forced* — the player decides when
to trigger it.

**Effort.** Large. Three weeks for the four-stage arc. One week for
the post-succession state.

**Dependencies.** Existing senior-tier traders. Boardroom (Feature
1) for the visual language. 10-K (Feature 14) for the post-mortem.

### Feature 16 — LP Redemption Pressure (Defend the Book Mini-Game)

**Pitch.** When an LP issues a redemption letter (system already
exists), upgrade the resolution from three buttons to a *defend the
book* mini-game. The player has 5 minutes of real time to talk down
the LP — through a structured dialogue tree, a strategic position
adjustment, and a small commitment ("we'll cut the metals book by
20% next week"). The redemption is converted, deferred, or accepted
based on how well the player negotiates. The single biggest dramatic
moment in the mode gets the attention it deserves.

**Problem.** The redemption letter today resolves with a single
click: accept, negotiate, fight. It's the mode's most dramatic
beat — an LP threatening to leave — and it's over in two seconds.
The asymmetry between the stakes and the interaction depth is the
single biggest design opportunity in the LP system.

**Mechanics.** When a redemption letter fires, the player has the
option to enter "Defend the Book" — a 3-stage mini-game. **Stage 1
(Listen)**: read the LP's full grievance (4-6 lines, in their
voice). Pick which point to address first. The chosen point sets the
tone for the rest of the conversation. **Stage 2 (Respond)**: a
branching dialogue tree, 5-7 nodes deep. At each node, three replies
— defensive, accommodating, aggressive. Each shifts the LP's
sentiment up or down. The LP's sentiment is shown as a 0-100 bar
in the corner. **Stage 3 (Commit)**: pick one concrete commitment
— restructure the book (-15% AUM for 60 days, +20 LP sentiment); cut
salaries (-£200k cost, +10 LP sentiment, -5 hire quality);
appoint a co-CIO (free, +25 LP sentiment, -3 prestige with other
LPs).

Final sentiment determines outcome: above 75 = redemption fully
withdrawn; 40-75 = partial redemption (25%); below 40 = full
redemption proceeds. The mini-game is *optional* — the player can
still pick the existing three-button resolution if they don't want
the longer beat.

**UI/UX.** Full-screen takeover, letterboxed. The LP's stylised
portrait dominates the left half; the dialogue tree fills the right.
The sentiment bar lives at the top, ticking up or down with each
response. Background colour shifts cool when sentiment falls, warm
when it rises.

**Benchmark.** Disco Elysium's white-check dialogues. The Sun Also
Rises (real-money mediation simulators in business schools).
*Industry*'s LP-call scenes.

**Files.** New: `src/modes/tycoon/DefendBook.jsx`. New:
`src/modes/tycoon/lpDialogues.js` (the per-LP grievance + response
trees). Edit: `LPLetter.jsx` to offer the "Defend" option. Edit:
`firmEngine.js` for the commitment outcomes.

**Why it's dramatic.** The mode's single biggest emotional moment
finally has gameplay-weight to match. Players will tell their
friends about the night they talked Karlsson back. Defending the
book becomes a flagship surface, the kind of thing that gets a
trailer.

**Risk.** Length. 5-minute mini-games risk breaking the ambient
promise. Mitigation: opt-in, fully skippable, and the existing
three-button resolution remains.

**Effort.** Large. Two weeks for the engine and UI, two weeks for
the dialogue trees (5 LPs × 6 nodes × 3 replies each).

**Dependencies.** Existing LP letter system. The per-LP voice
established in `lps.js`.

### Feature 17 — Strategy Drift (Hires Change the Firm's Character)

**Pitch.** A complementary system to the culture wheel (Feature 12)
that tracks how the firm's *actual operating strategy* has drifted
from the strategy the player picked at founding. You picked Macro
but you've hired only physical-commodity traders? The system shows
you the drift and asks whether you want to formally pivot (with a
prestige cost) or continue the hypocrisy (with an LP-friction cost).
The mode's only strategic decision (the founding pick) becomes a
recurring decision.

**Problem.** Strategy today is set once at founding and never
revisited. A player who's been hiring physical traders for 6 months
still appears as a "Macro" firm to the LPs and the press. The mode
has no mechanism to capture or surface this drift. A real firm's
strategy is its working portfolio, not its incorporation document.

**Mechanics.** A `strategyDrift` score, derived per-tick from the
composition of current traders' specialisations vs the founding
strategy's expected mix. Above 30 points of drift, the player gets
a "Strategy Drift" letter — a one-page warning from the chairman
(themselves) noting that the firm has drifted from its stated
mandate. Three responses:

- **Formal pivot** (-15 prestige, -1 LP slot — the most rigid LP
  redeems on the news, but the firm's identity is updated and
  the drift score resets).
- **Hypocrisy continues** (no immediate cost; ongoing -5%
  effective per-second revenue because LPs are sceptical the
  firm is doing what it says).
- **Re-recruit aggressively** (the next 30 days' hire roster is
  biased back toward the original strategy, reducing drift
  organically).

Drift events fire at most twice per year. They surface in the press
section as "Greycliff's stated strategy at odds with its hiring
pattern."

**UI/UX.** The strategy-drift letter uses the existing letter visual
language with an extra "Drift Visualised" chart — a line from
"founding mandate" to "current actuality" with an axis labelled
*hypocrisy gap*. The three responses are buttons at the bottom; each
shows its specific consequence preview.

**Benchmark.** *The Big Short*'s "the prospectus said one thing"
beat. Football Manager's media-pressure system. The actual SEC
filings of every fund that quietly drifted.

**Files.** New: `src/engine/strategyDrift.js`. Edit: `firmEngine.js`
to compute drift per-tick and fire the letter. New letter template
in the same pattern as the existing year-end letter.

**Why it's dramatic.** The mode acknowledges that firms drift. The
strategic pick at founding stops being permanent. The player who
quietly turned Macro into Energy specialist gets to decide whether
to make the pivot official or to keep paying the friction cost.

**Risk.** Over-trigger. If drift fires too often, it becomes
nagging. Cap at two firings per year per firm.

**Effort.** Small-medium. Four days for the drift engine, three days
for the letter and the three responses.

**Dependencies.** Trader specialisations. Strategy infrastructure
(Feature 9). LP catalogue.

### Feature 18 — Global Offices (Singapore Desk, Hire Local)

**Pitch.** The office unlocks already exist as AUM-gated milestones
(New York, Geneva, Singapore, Houston, Dubai). Deepen them: when you
unlock a new office, you trigger a *local-hire* event that surfaces
2-3 region-specific candidates with stronger spec match for that
office. Each office accrues its own local culture — a Singapore desk
that's been running for a year develops a different personality from
a Houston desk that just opened. The office system stops being just
a slot count and becomes a geography.

**Problem.** Office unlocks today are mostly cosmetic. Unlocking
Singapore adds a desk slot count but no narrative texture, no
local-hire pipeline, no region-specific events. The firm "operates
in Singapore" only in the abstract.

**Mechanics.** Each office unlock fires a three-stage opening
sequence:

- **Stage 1 — Local-hire roster.** On unlock, a special 3-candidate
  roster appears — region-specialised traders with a 30% spec
  bonus for that office. The candidates are unique to that office
  unlock and don't re-roll if rejected.
- **Stage 2 — First-quarter narrative.** For the first 90 in-game
  days of the new office, region-specific news events are weighted
  +50% in that office's commodity multipliers (Singapore: LNG and
  copper; Houston: WTI and refining; Geneva: physical metals;
  Dubai: sanctions-arb crude).
- **Stage 3 — Office identity drift.** Each office accumulates a
  small culture score of its own. After a year, the office can be
  visited in a new "Office Identity" view showing its local hires,
  its specialty, its share of firm revenue, and its mood (busy,
  quiet, in-trouble).

Closing an office is also possible (after a major scandal or by
choice). The closure produces a small drama: laid-off traders
become alumni; LPs comment on the retreat; press notes the strategic
pivot.

**UI/UX.** Each office gets a small "city card" view: a stylised
illustration of the city skyline, the desk's current trader roster,
its quarter's revenue contribution, and a mood indicator. The
office map (existing `OfficeMap.jsx`) gains a "tap-to-visit" affordance.

**Benchmark.** Cities: Skylines' district system. Theme Park
World's per-zone management. The way real trading firms talk about
their regional offices.

**Files.** Edit: `src/modes/tycoon/officeUnlocks.js` to add local-
hire rosters. Edit: `firmEngine.js` to track per-office culture
drift. New: `src/modes/tycoon/OfficeIdentity.jsx`. Edit:
`OfficeMap.jsx` for the tap-to-visit affordance.

**Why it's dramatic.** Offices become characters. The Singapore desk
becomes a place the player feels they've built. Closing an office
becomes a loss. The global footprint becomes part of the firm's
identity, not just a slot count.

**Risk.** Volume. Five offices each with their own state is a lot
of new surface. Ship one fully-deepened office (Singapore — the
first non-London unlock) at launch; the others get template treatment
until proved out.

**Effort.** Medium-large. One week for the per-office state. Two
weeks for the Singapore deep-dive office identity. One week for
local-hire rosters.

**Dependencies.** Office unlock system. Trader pool. News events.

### Feature 19 — Whistleblower Arc (Junior Reports Irregularity)

**Pitch.** A junior on your floor sends you an anonymous tip: a
senior is doing something wrong. The arc plays out across 3-4
sessions: investigate or dismiss, confront the senior or shield them,
report to the regulator or contain it internally. Unlike the scandal
arc (Feature 7) — which starts with discovered wrongdoing — the
whistleblower arc starts with *suspected* wrongdoing and the player
has to decide whether to believe the source.

**Problem.** The mode has no system for the moral grey zone. Every
incident card today is binary (a wrong thing happened, pick your
response). There's no scenario where the player has to weigh
whether to trust an accuser, whether to investigate or dismiss,
whether to protect their senior or their junior. Finance is full of
that grey zone; the mode is not.

**Mechanics.** A three-stage arc, triggered when prestige > 30 and
randomly fires at low probability (one per ~6 months of play). The
arc state machine:

- **Stage 1 — Tip received.** A short anonymous letter from a
  junior. Names a senior, alleges an irregularity. Three options:
  *investigate* (small cost, advances to Stage 2); *dismiss*
  (closes the arc; the junior may leak to the press, with
  consequences fired 30 in-game days later); *confront the
  junior* (forces the source into the open, possibly damaging
  their career).
- **Stage 2 — Investigation.** Your compliance officer (or
  yourself, in a smaller firm) presents findings. The findings are
  ambiguous — there's evidence both ways. Three options:
  *escalate* (advances to Stage 3); *coach the senior* (closes the
  arc; small prestige bump, but risk of a future scandal arc with
  worse outcomes); *fire the senior preemptively* (closes the arc;
  loses the senior, but no further consequences).
- **Stage 3 — Report.** Decide whether to report to the regulator.
  Reporting yields prestige, an LP friendliness bump, and the loss
  of the senior. Concealing yields short-term safety but flagged
  state — if the next regulator visit (Feature: existing) finds
  the same issue, the consequences are catastrophic.

The arc resolves into one of six end-states, each writing a
permanent line into firm history.

**UI/UX.** Each stage is a letter-card variant — the visual
language is the existing letter, but each stage has a small
"Whistleblower Arc · Stage X" indicator. Each option shows its
explicit known consequences and an implicit "unknown" tag where
relevant.

**Benchmark.** *Spotlight* (the film). The Wire's institutional-
betrayal arcs. Telltale's binary-but-weighty choice structure.

**Files.** New: `src/engine/whistleblowerArc.js`. New:
`src/modes/tycoon/WhistleblowerStage.jsx`. Edit: `firmEngine.js`
to trigger and tick. Edit: incident pool to include the catastrophic
end-state.

**Why it's dramatic.** The mode acquires moral weight. The choice
to trust or dismiss an anonymous tip is the most player-character-
defining decision in the game. The arc's end-states stay with the
player — "I shielded Lawrence and the regulator found it" becomes a
canonical run memory.

**Risk.** Ambiguity. If the arc resolves with too clear a "right
answer," it loses its weight. The findings in Stage 2 must be
genuinely ambiguous, with neither option carrying a 60+% chance of
positive outcome.

**Effort.** Large. Two weeks for the state machine, one week for
the writing, one week for the consequence-firing system.

**Dependencies.** Incident system. Regulator-visit cadence. Scandal
arc (Feature 7) shares infrastructure.

### Feature 20 — Mobile-First Tycoon (Phone-Native Ambient Experience)

**Pitch.** Re-architect Tycoon's primary surface for phone-portrait
as the *canonical* layout, with desktop as the wider variant. The
390-wide iPhone becomes the design target. OfficeView's current
1,370-line desktop-first layout is replaced by a swipeable,
card-stacked phone layout that delivers the same content in
session-shaped chunks of 5, 20, or 60 seconds. Tycoon finally honours
the phone-first bet that Vision keeps making.

**Problem.** OfficeView was designed for a 1440-wide desktop canvas
with hover states and modal stacks. On phone, the AUM chart
compresses, the office floor crops, the hire roster modal scrolls
full-screen-per-card, letters render fine but their export-PNG
button is below the fold, and news-flash overlays cover 80% of the
screen. The mode that's *most explicitly* positioned as ambient/
between-meetings is the mode that's hardest to use on the device
those sessions happen on.

**Mechanics.** A wholesale re-layout, not a bolt-on responsive pass:

- **Default screen.** A vertically-stacked phone view: AUM hero at
  top (full-width), per-second net-rate gauge below, current best-
  earner pill, then a horizontally-scrollable carousel of action
  cards (Hire, LPs, Boardroom, Press, etc.). Trading floor lives
  as a separate "Floor" tab reached via bottom-nav.
- **Bottom navigation.** Four tabs: Desk (the default summary view),
  Floor (the trading floor visualisation), Cap Table (LPs +
  alumni), Paper (press archive + 10-K). Each tab fits in a phone
  scroll without zooming.
- **Letter modals.** Full-screen on phone (not centred dialogs).
  Export button at the top, not the bottom.
- **News-flash overlay.** A peek-style bottom-sheet on phone (40%
  height) instead of full-screen takeover. Player can dismiss with
  a swipe.
- **Boardroom.** The one explicit landscape screen — phone players
  rotate to landscape for the boardroom (with a visual cue
  prompting the rotate).

The desktop layout becomes a *widened* phone layout (two-column,
larger margins) rather than a separate design. Build the phone
first; widen for desktop.

**UI/UX.** Bottom-nav is the visual signature. Cards are full-width
on phone, two-column on desktop. Hero AUM number uses dynamic font
sizing to fit the device. Every interactive element has at least a
44pt tap target. Letters and overlays use phone-native bottom-sheet
patterns where appropriate.

**Benchmark.** Robinhood's mobile design. Strava's home tab. Cash
App's bottom-nav-led structure. Any phone-first trading app.

**Files.** Heavy rewrite of `src/modes/tycoon/OfficeView.jsx`. New:
`src/modes/tycoon/MobileNav.jsx`, `src/modes/tycoon/DeskTab.jsx`,
`src/modes/tycoon/FloorTab.jsx`, `src/modes/tycoon/CapTableTab.jsx`,
`src/modes/tycoon/PaperTab.jsx`. Edit: every existing modal
component to use bottom-sheet-on-phone patterns.

**Why it's dramatic.** The mode finally fits on the device its
target user actually uses. The 90-second between-meetings session
becomes physically pleasant on phone. Retention on mobile (where
ambient sessions happen) increases sharply.

**Risk.** Scope. This is a big rewrite touching nearly every
component in the mode. Done badly, it destroys the existing
desktop experience without fully delivering the mobile one.
Mitigation: ship behind a feature flag, dogfood for two weeks, only
flip the default once the mobile experience is unambiguously
better.

**Effort.** Large. Six weeks for the full re-layout, including the
new tab structure and the bottom-sheet pattern migration. Two
weeks of dogfooding.

**Dependencies.** Touches everything. Probably the last feature to
ship, because it codifies every other feature's mobile-shape.

---

## Section 4 — Player Journey: Marcus, Six Real Months

Marcus is a second-year Exeter student. Statistics-and-Economics joint
honours. He plays football on Wednesdays, attends Commodity Trading
Society meetings on Thursdays, and started COmodex in his first week
of October after the society's freshers' fair pitch. He picks up
Tycoon in his second month, after Career has become his evening
ritual. What follows is what his six months in Tycoon look like, in
the post-build state assumed by the features above.

**November.** Marcus opens Tycoon on a Tuesday between lectures. He
picks **Family Money** as his origin (Feature 4) — his real-life
parents will never see this, and he likes the half-page bio about
"trust-fund first deployment." He picks **Family Office** as his
strategy (Feature 9, now fully realised) for the same reason. He
names the firm Greycliff Capital because the randomiser surfaces it.
The founding letter (existing) exports as a PNG; he sends it to the
society Discord and gets four reactions. First session: 11 minutes.

**Late November.** Marcus opens Tycoon between two morning lectures
and finds his first **Quarterly Conference** firing (Feature 13).
It's Davos. He picks three attendees: Karlsson (a warm tone, his
sentiment ticks up), Marlowe Capital's founder (transactional —
gives him a heads-up about an upcoming copper play), and a cameo
("Hon. Tan Wei of Pacific Sovereign Wealth"). The 5-minute conference
fits perfectly into the gap between lectures. Total play time so
far: 1h 40m across 6 sessions.

**December.** Marcus hits his first **press article** (Feature 5)
when Greycliff crosses £10m AUM. The article is 80 words, headline
"Quiet new family office turns ten." He screenshots it. Two more
press articles follow that week as he opens the New York office and
takes on a new LP. The CommodTimes archive starts to feel like *his*
history. Total play time: 4h.

**January.** Marcus's first **redemption letter** fires from
Karlsson. He opts into **Defend the Book** (Feature 16). The
mini-game takes 7 minutes — he reads Karlsson's grievance, picks
"address the risk concentration" as the lead point, navigates the
6-node dialogue tree (he tries the "accommodating" tone, which fits
Karlsson's personality), and commits to a 15% book restructure.
Karlsson's sentiment ends at 78; the redemption is fully withdrawn.
Marcus tells two friends in the society about the session that
night. Cumulative play time: 7h.

**February.** Marcus's first **boardroom** scene fires (Feature 1)
— a quarterly call with three of his LPs. He's surprised by how
much Karlsson now defends him in front of Marlin Capital. He picks
"defend the book" as the next quarter's mandate. The call takes 5
minutes. Around the same time, his **culture wheel** (Feature 12)
shifts because he's been hiring senior relationship traders — the
firm's archetype drifts to Family Office (which lines up with his
strategy, no drift letter fires). Cumulative play time: 12h.

**Mid-February.** Marcus hires his first **cross-Career trader**
(Feature 2) — a retired trader from his society-mate Eli's last
Career run. The provenance line on the candidate card ("ex-Eli's
character, retired 2025-Q4") sells him instantly. The hire is
mid-tier but Marcus picks them anyway for the social-story value.
Eli gets a notification: "Greycliff just hired your old trader."
This is the moment Tycoon clicks for both of them socially.

**March.** The first **scandal arc** fires (Feature 7). One of his
juniors mismarked positions. Marcus chooses to escalate to
compliance. Across the next week, four of his sessions are
consumed by the arc — investigation, regulator, press, resolution.
The arc ends with the junior fired and a positive press piece about
"transparency at family-office Greycliff." Cumulative play time:
22h. Marcus is now in five sessions a week.

**April.** Marcus pulls the trigger on **his first acquisition**
(Feature 8) — he buys a small rival named Solace Capital for 1.4×
their AUM. Solace's two best traders join his pool. Solace
disappears from the leaderboard. Marcus immediately drops a
screenshot of the new leaderboard order into the society Discord.
The session takes 12 minutes — by far his longest. He plays again
that night.

**End of April.** The **annual 10-K** fires (Feature 14). Four
pages. Marcus reads it. Exports the carousel. Posts it to the
society's #year-in-review channel. Three society members reply with
their own 10-Ks. The artefact becomes the season's social currency.

**Through May.** Marcus is on cumulative ~40h of play, averaging
30-45 minutes a day across 5-6 sessions of 5-15 minutes each. His
firm sits at £180m AUM, ranked 3rd on a 6-firm society leaderboard.
He has a clear opinion about which rivals to fear (Vortex's
trajectory is spiking again), which LPs are loyal (Karlsson), and
which hires are paying off. The boardroom and conferences are now
recurring social events in his real life — he plans to be on his
phone during the Friday board call. The mode is part of his week.

What's notable about Marcus's journey: every single beat of his six
months involves at least one of the twenty features above. The
existing mode would have given him the founding letter, the AUM
counter, and the LPs — and nothing else as a recurring beat. The
fleshed-out mode gives him a calendar of dramatic moments stretching
forward indefinitely.

---

## Section 5 — What to Cut

Three things in the current Tycoon mode that should be cut, deferred,
or significantly reduced as part of this work:

**1. The two stub strategies (Boutique Vol Fund and the second
weakest stub).** Feature 9 deepens three of the five strategies. Two
should be cut from the picker entirely rather than left as visible
stubs. The lead candidates for cutting are Boutique Vol Fund (the
hardest to differentiate from Global at MVP) and either Prop Shop or
Family Office (whichever doesn't make Feature 9's deep-pass cut).
Five strategy cards in the picker, two of which are reskins of
Global, is worse than three good cards. Cut and replace with a
"More strategies coming soon" placeholder that doesn't pretend to be
a playable choice.

**2. The flat trader-revenue model.** The current
`traderRevPerSec` formula treats traders as standalone earners. With
Features 6 (trading floor), 11 (research notes), and 12 (culture),
this model becomes archaic. Cut the standalone formula and
replace with a *team-revenue* model where the floor's composite
output, modulated by the most recently-published research note's
direction, drives revenue. This is a meaningful engine simplification:
fewer per-trader fields, more interaction effects. The visible AUM
number doesn't change; the underlying model is more honest.

**3. The two separate rival lists.** Feature 3 already calls for
consolidation, but it bears emphasising. `src/data/rivalFirms.js`
and `src/modes/tycoon/rivals.js` should be one file. The two lists
have overlapping names, different fields, and produce subtle bugs.
Cut both, ship `src/data/tycoonRivals.js` as the single source.
This is a refactor, but it counts as a cut — it deletes ~150 lines
of duplicated data.

A fourth candidate, lower priority: the existing **single-screen
year-end letter** (`YearEndFirmLetter.jsx`). Feature 14's 10-K
supersedes it. The year-end letter should remain as Page 4 of the
10-K, not as a standalone screen. Cut the standalone trigger;
re-purpose the component as a sub-page of the new annual report.

---

## Section 6 — Implementation Order

The architect's plan called for *demoting* Tycoon — narrowing its
scope so Career can take centre stage. The right read is partly
true and partly wrong: Tycoon should be re-narrowed in *default
experience* (the ambient surface) but *deepened* in optional
drill-downs (the boardroom, the 10-K, the acquisitions screen). The
demotion-in-scope, promotion-in-depth shape is what the six-month
sequencing below honours.

### Month 1 — The foundations

- **Feature 4 (Origins).** Cheapest dramatic upgrade. Two weeks.
- **Feature 9 (Strategy depth, Family Office + Prop Shop).**
  Three weeks. Cuts the two weakest stubs.
- **Feature 3 (Rival profile tracker).** Two weeks. Includes the
  rival-list consolidation cut.

By end of month 1, the mode's *opening hour* has been
fundamentally upgraded: deeper strategies, real origins, named
rivals with histories. The investment is in mode-defining identity
work that compounds in every later feature.

### Month 2 — The press and the boardroom

- **Feature 5 (CommodTimes press for firms).** Three weeks.
- **Feature 1 (Boardroom, MVP form).** Three weeks (the dialogue
  pool extends into Month 3).

By end of month 2, the mode has its first true synchronous cast
moment (boardroom) and its first external narrator (press). The
mode's "social weight" jumps.

### Month 3 — Talent and culture

- **Feature 2 (Cross-Career hire pool, local-only tier).** One
  week.
- **Feature 10 (Alumni network).** Two weeks.
- **Feature 12 (Culture system).** Two weeks.

By end of month 3, the mode's hiring loop has compounding memory
and the firm has a personality the player has shaped.

### Month 4 — The long-form beats

- **Feature 7 (First scandal arc).** Four weeks.
- **Feature 16 (Defend the book mini-game).** Two weeks
  (overlapping).

By end of month 4, the mode has its first multi-session arc and
its biggest single dramatic moment. Players who've been in for 3+
months get a structural reason to stay.

### Month 5 — The shareables and the offices

- **Feature 14 (10-K annual report).** Three weeks.
- **Feature 18 (Global offices deepening, Singapore-first).**
  Two weeks.
- **Feature 11 (Research notes).** Two weeks (overlapping).

By end of month 5, the mode produces year-in-review shareables and
offices become characters. Existing players hit the natural
moment for cross-society virality.

### Month 6 — The endgame

- **Feature 8 (M&A system).** Three weeks.
- **Feature 15 (Succession crisis).** Three weeks.
- **Feature 17 (Strategy drift).** One week.

By end of month 6, the mode has a true endgame structure.

### Deferred to year 2

- **Feature 6 (Trading floor isometric rewrite)** — too large to
  fit in the six-month plan without delaying the higher-leverage
  systems. Schedule for year 2 after the dramatic systems prove
  they need the floor visualisation.
- **Feature 13 (Conferences)** — high-quality but lower-leverage
  than the dramatic systems. Year 2.
- **Feature 19 (Whistleblower arc)** — narrative-heavy, depends
  on the scandal arc (Feature 7) being solid first. Year 2.
- **Feature 20 (Mobile-first re-architecture)** — the right
  long-term bet, but a 6-week rewrite touching every component.
  Schedule for the first quarter of year 2, after the dramatic
  systems have settled.
- **Feature 2 (Cross-society Supabase tier)** — depends on the
  broader backend. Year 2.

### Pushback on the "demote Tycoon" recommendation

The architect's instinct to demote Tycoon is half-right: the
*default surface* of the mode should be ambient and shallow. But
the *available depth* of the mode is what makes Career and Tycoon
co-exist instead of compete. Demoting Tycoon to a thin idle game
makes Career the only deep mode and starves the product of
strategic variety. The right move is to keep Tycoon ambient on
arrival and let players opt into depth through the boardroom, the
10-K, M&A, and succession. The features above ship that shape. A
straight demotion ships less.

The six-month plan above represents roughly 26 weeks of single-
builder work. With two builders running in parallel (one on the
narrative/letters track, one on the systems/engine track) the plan
fits comfortably into the six-month window with room for polish
and dogfooding.

---

*This document is the design lead's plan for Tycoon Mode. The
ground truth is in `src/modes/tycoon/` and `src/engine/firmEngine.js`.
The architecture is settled; the writing — the dialogue pools, the
LP voices, the press articles, the boardroom lines — is the longer
tail and the bulk of the actual work.*
