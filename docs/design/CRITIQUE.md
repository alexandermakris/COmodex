# Ruthless design critique — the four modes today

This is the honest read. Not aspirational, not defensive. What is actually
on the screen, minute-to-minute, today.

---

## 1. Career — the deepest mode and the most overbuilt

**What the player does minute-to-minute.** Boots into the day. Reads a
brief. Reads a situation card and picks one of three options. Watches an
event card fire. Opens a trade. Closes a trade. Sees an end-of-day
summary. Advances. Tomorrow looks structurally identical to today.

**Is it fun?** *In the first 20 minutes, yes.* The roguelite framing,
the named MDs, the elegantly-staged daily phases, the brief signal, the
thesis grading — these are genuinely well-thought-out moments. Past
hour two, the loop starts to grind. The player notices that situation
cards repeat, that the daily brief follows three or four templates,
that promotion is a slow drip rather than an event. The novelty curve
crashes harder than the depth curve climbs.

**Depth-to-surface ratio.** *Inverted.* 182 components in `src/components/`
implies a mode the size of Football Manager. The actual systems running
behind them — 5 commodities, ~10 named characters, a handful of event
templates per category — would fit comfortably behind 30 components.
The product feels rich at first glance and thin after a session.

**Friction in onboarding.** The first-run flow is too long. Profile
setup → main menu → Career Hub → "My Career" expansion → empty save slot →
RunSetup (archetype + modifiers + city) → Onboarding (name + identity) →
game. The player has clicked through 6 screens before they see a
price chart. **Compare:** Slay the Spire dumps you into combat in 30
seconds.

**Progression curve.** *Too flat in the early game and too vague in the
late game.* Intern → graduate is mostly waiting; graduate → analyst is
"hit stat thresholds." There are no felt unlocks ("you now trade
options!") that map to rank changes. Late-game (VP / partner) is barely
implemented — the player who reaches it finds an empty stage.

**The "I want to keep playing" hook.** Today: "what's my next
promotion." That's a slow hook — measured in hours, not minutes. There's
no per-session reward strong enough to bring a casual player back
tomorrow night. Compare to OSM (your league position changed since
yesterday), Stardew (you have a new crop / fishing weather is good),
Hades (you unlocked a weapon aspect). COmodex has no per-day "the
needle moved" payoff that's strong enough to drag a tired player to
the desk at 11pm.

**Verdict.** Career has the bones of a great long-form mode. It is
undercut by content thinness (5 commodities, ~10 NPCs), by a missing
felt-progression layer, and by a daily loop that doesn't yet escalate.
Fixable. The fix is *less new UI* and *more content density* + *more
narrative beats per week*.

---

## 2. Tycoon — the most under-developed mode

**What the player does minute-to-minute.** Boots Tycoon. Sees an
office floor. Sees a hire roster. Sees an AUM number. Closes Tycoon.
Opens it tomorrow, sees a slightly higher number. That's it. *Today
the named-rival and scandal-event work just merged, so this is about
to get better.*

**Is it fun?** *Today, no.* Tycoon is a number that goes up. The new
rivals + scandals layer (post-merge) is the first thing that gives the
mode dramatic shape. Without it, Tycoon was a clicker without the
clicking.

**Depth-to-surface ratio.** *Too little of both.* Twelve files. The
mode is an idea, not a product. The "while you were away" delta was —
until the merge — literally a single dollar number. The new return
screen wraps a story around it, which is the right move.

**Friction in onboarding.** *Almost none — and that's the problem.*
Tycoon drops you into an office with a firm, no fanfare, no founding
story, no choice of strategy. A founding cinematic that asks "what
kind of firm are you building?" would be Tycoon's first felt moment.

**Progression curve.** *Linear and shallow.* AUM rises. Hires get
hired. That's it. There's no "AUM milestone unlocks Geneva office" or
"prestige > 50 unlocks LP pitches" or "year 3 unlocks dynasty
succession." Tycoon has no act structure.

**The "I want to keep playing" hook.** Today the only hook is "see
how much my firm made overnight." That's identical to a banking app.
The new return screen, IF it surfaces a pending decision (scandal
choice, rival poach), becomes a real hook. **One real decision per
return is worth a hundred polished AUM charts.**

**Verdict.** Tycoon is at the start of its real life. The rivals +
scandals merge moves it from "idle math" toward "idle narrative." The
next moves: founding cinematic, geographic expansion, strategy slots,
year-end firm letter, named LPs. A focused 6-week sprint takes Tycoon
from skeleton to genuinely loved.

---

## 3. Leagues — the social product, in name only

**What the player does minute-to-minute.** Creates or joins a league.
Enters the league as a fresh career. Plays a date-locked daily loop
that is structurally the same as Career. Looks at the leaderboard.
*Post the recent merge*: picks a theme at creation, sees themed
events fire, gets a Friday digest with biggest winner / biggest loser
/ headline per member.

**Is it fun?** *On its own, no — yet.* The themed worlds and Friday
reveal are the first things that make Leagues feel like its own mode
rather than "Career with strangers." But the day-to-day during the
week is still identical to Career. The social *moment* (Friday) is
there; the social *anticipation* (Mon-Thu) isn't.

**Depth-to-surface ratio.** *Mostly correct now.* The themes + reveal
layer adds genuine flavor on top of a thin scaffolding. The mode is
~5 files; that's appropriate for what's there.

**Friction in onboarding.** The "join with a friend's link → preview
→ confirm" flow is reasonable but the player still has to climb the
intern-to-MD ladder *inside the league*, which is the wrong
substrate (see structural critique). New player joins league at day 14
of the season, gets dropped at intern, has to grind through five
ranks to compete with friends who're already at Senior. That's
hostile design.

**Progression curve.** *Wrong shape for the mode.* Leagues should
have one progression axis — your standing relative to friends — not
two (rank ladder + standing). The rank ladder dilutes the league
position and frustrates late joiners.

**The "I want to keep playing" hook.** *Friday is the hook,
Monday-Thursday isn't.* The reveal is the climax of the week. The
mode needs **anticipation across the week**: power rankings on Sunday,
mid-week shock event Wednesday, hot streaks visible Thursday, then
reveal Friday. Without anticipation infrastructure, the reveal feels
isolated.

**Verdict.** Leagues is the mode with the highest social ceiling and
the lowest current depth. The next moves: drop the in-league rank
ladder, add daily/weekly social beats (power rankings, rivalries,
mid-season shocks), and treat each league as a *world* the friend
group inhabits, not a leaderboard. Friday-reveal is the proof point
that the mode can have heat; it needs the rest of the week to match.

---

## 4. Competitions — fresh paint on a thin frame

**What the player does minute-to-minute.** Boots Competitions. Sees a
list of active competitions ("OPEC Week", "Copper Squeeze",
"Volatility Week"). Joins one. Plays a fresh $50k career on the
scenario's seed, with a format-specific rule (Standard, All-In, or
Last Man Standing). End of week, leaderboard ranks them.

**Is it fun?** *In a first sitting, yes.* Format variety is doing the
work — All-In and Last Man Standing genuinely feel different from a
plain P&L race. Competitions ships with three formats, which is more
honest than the brief asked for. Good move.

**Depth-to-surface ratio.** *Appropriately thin.* The mode is meant
to be lightweight — a weekly drop-in, not a deep system. The new
folder has ~6 files. That's fine. The risk is treating each format as
a one-off; the win is treating them as an expanding library.

**Friction in onboarding.** *Low for a returning player. Medium for a
first-timer.* The competition list doesn't yet explain WHY you'd pick
one format over another. "All-In" sounds aggressive; "Last Man
Standing" sounds dramatic; "Standard" sounds dull. A new player will
default to Standard and miss the formats that make Competitions
interesting.

**Progression curve.** *Non-existent — and that might be right.* The
mode is per-contest. The cross-contest layer doesn't exist yet
(streaks, badges, win counts). Without that, there's no reason to play
*next* week beyond format curiosity. Streaks + a personal best per
format would carry the mode for months on near-zero new content.

**The "I want to keep playing" hook.** Today: "I want to win this
competition." Next week: "...?" The mode needs a meta-layer that gives
last week's finish meaning this week — streaks, badges, lifetime
leaderboard.

**Verdict.** Competitions is the most architecturally healthy of the
four — small folder, format-first, scenarios are data. The next moves
are not more code: they are **content scale** (more formats, more
scenarios, more themed campaigns) and a **meta-layer** (streaks,
badges, lifetime stats). Compete with the casual cadence of NYT Games,
not the long-form depth of Football Manager.

---

## Cross-mode pattern

The four modes share three structural problems:

1. **They run on the same substrate.** Career, Leagues, and
   Competitions all consume the same prices, the same events, the
   same rank ladder. That's an efficient codebase but a same-y player
   experience. Each mode should consume the substrate differently —
   Career fully, Leagues selectively (drop ranks), Competitions
   minimally (drop ranks + many systems).

2. **They have UI in front of systems that don't fully exist.**
   `MentorsNotebook`, `RegulatoryArc`, `FactionPanel`, `PsychologyPanel`,
   `RumourMill` — these read like a beloved game's feature list, but
   the underlying systems behind them are thin. The UI promised the
   player a depth the engine doesn't deliver.

3. **They under-use the calendar.** A trading sim's most powerful
   tool is the calendar. Today, days roll, weeks turn, but very
   little compounds across the week. Anticipated events (CPI prints,
   OPEC meetings, weather windows, earnings) barely register. Adding
   a real *catalyst calendar* that the player learns to position
   around would deepen every mode at once.

---

*Written by the lead-designer pass, 2026-05-14. Not gospel — push back.*
