# Auto-Loop Queue

This file is owned by the auto-loop (see `docs/AUTO_LOOP.md`). Designer
prepends new briefs to `## Next up`. Builder pops the top. Reviewer
moves items to `## Shipped` on merge or `## Needs attention` on kickback.

Operator may prepend a brief manually to force a focus. Operator may
also add an `## Off-limits modes` section to pause a mode.

## Off-limits modes

tycoon, leagues

---

## Next up

### [competitions] Rival of the Week — your shadow on the leaderboard

**Why (player-facing):** Solo Competitions are great but lonely. A named rival you're chasing (or who's chasing you) turns a scoreboard into a story.

**What:** On the in-game `CompetitionGameView` header, under the existing FormatBanner, surface a "Your rival" chip naming one deterministic simulated entrant. Pick the entrant whose current equity is closest to the player's *and* sits one position ahead (if the player is mid-pack) or one position behind (if the player is top-3). Show their name, their delta vs the player (e.g. "+$1,240" or "−$430"), and a one-line flavour tag drawn deterministically from a small pool ("won OPEC Week last month", "all-in on copper", "37-day streak"). Refresh on day rollover. If the player is alone at #1, copy reads "Untouched at the top — for now." Use `simulatedEntrantEquities` + the existing `competitionLeaderboard` to pick; don't add a new entrant pool. Hide on Inverse Week (the framing breaks under reversed scoring).

**Files (estimate):**
- `src/modes/competitions/CompetitionGameView.jsx` (add the rival chip under the banner)
- `src/modes/competitions/competitionState.js` (export a small `pickRivalForPlayer(scenario, playerEquity, dayInComp, playerName)` helper)

**Acceptance:**
- Open any active Standard / All-In / LMS / Pairs / Speedrun / Time Travel scenario in dev → header shows a named rival chip with a delta, under the existing banner.
- Advance a day → rival reselects (may be same name if still the closest neighbour); delta updates.
- Open Inverse Week → no rival chip shown.
- `npm run build` passes.
- No edits outside the two files above.

**Filed:** 2026-05-19 by Designer.

---

### [competitions] Best-trade callout on the end card

**Why (player-facing):** The end screen tells you where you placed but not what made it happen. A "Trade of the week" callout above the leaderboard hands the player one specific, screenshot-worthy moment to remember.

**What:** On `CompetitionEnd.jsx`, after the result hero card and before the leaderboard, render a "Trade of the week" panel when the player has at least one closed trade. Scan `career.closedTrades` (loaded via the existing `loadCompetitionCareer(scenario.id)`) and pick the single trade with the highest absolute P&L. Display: commodity name + ticker, direction (long/short), size, entry → exit price, P&L in $ and %, and one short auto-generated subtitle (e.g. "Caught the OPEC reversal" if it's the focus commodity, "Quick fade" if held ≤2 days, "Patience paid" if held ≥5 days, else "Your best swing this week"). Style: rounded-2xl card, gold edge, mono numbers, matching the existing leaderboard panel. If no closed trades exist (player held to expiry or never traded), skip the panel entirely. Include the trade detail in the existing `buildShareString` output as a second line: `· Best trade: long CRUDE +$1,840 (+8.2%)`.

**Files (estimate):**
- `src/modes/competitions/CompetitionEnd.jsx` (new panel + extended share string)

**Acceptance:**
- Finish any competition with at least one closed trade in dev → "Trade of the week" panel appears between the hero card and the leaderboard with correct commodity / direction / P&L.
- Click "Copy result card" → clipboard text includes a "Best trade" line.
- Finish a competition with zero closed trades → panel is skipped, layout still looks tight.
- `npm run build` passes.
- No edits outside `CompetitionEnd.jsx`.

**Filed:** 2026-05-19 by Designer.

---

### [competitions] Whispers on the upcoming-scenario cards

**Why (player-facing):** Upcoming contests are dead pixels right now — grey card, "Upcoming" dot, disabled button. A weekly "Whispers" tease turns the wait into anticipation. Same energy as the Bloomberg Sunday rumour column.

**What:** On `CompetitionList.jsx`, for any scenario card whose status is `upcoming`, render a small "Whispers from the desk" footer strip below the existing date/duration/entrants line and above the CTA. Show two short, italicised lines deterministically picked from a per-scenario whisper pool (seeded by `scenario.seed`) — e.g. for OPEC Week: "Traders are buying calls hand over fist." / "Geneva says someone big is positioning." For Lehman Week: "If you weren't there, you can't imagine the screens." / "The phones never stopped." Each scenario gets a pool of 4–6 whispers in its scenario file under a new `whispers: []` field; the list picks 2 deterministically per scenario+day. Active/ended cards are untouched. Pool can be empty — in that case the footer is skipped silently.

**Files (estimate):**
- `src/modes/competitions/CompetitionList.jsx` (render the whispers strip)
- `src/modes/competitions/scenarios/opec-week.js`, `copper-squeeze.js`, `volatility-week.js`, `time-travel-lehman.js`, `time-travel-nickel.js`, `time-travel-aramco.js`, `inverse-week.js`, `pairs-week.js`, `speedrun.js` (add `whispers: [...]` to each — keep changes localised, ~4 lines each)

**Acceptance:**
- In dev, scroll the Competitions list → every `upcoming` card shows two italicised whisper lines tagged "Whispers from the desk".
- Hard refresh → same two whispers (deterministic).
- Active and ended cards are visually unchanged.
- `npm run build` passes.
- No edits outside `CompetitionList.jsx` and the nine scenario files.

**Filed:** 2026-05-19 by Designer.

---

## In flight

*(None.)*

---

## Needs attention

*(None.)*

---

## Shipped

*(None yet.)*
