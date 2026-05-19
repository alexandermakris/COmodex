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
