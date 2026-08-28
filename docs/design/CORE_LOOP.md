# COmodex — Core Career Loop

**Status:** recommended design. Supersedes the per-day `DailyLoop` phase machine.
**Scope:** the career loop only. No UI design here — screens follow from this, not the reverse.
**Audience:** ambitious university students and young professionals who are curious
about a commodities career and know close to nothing about the market.

---

## 0. The one-line answer

> **Time is free. Attention is expensive. `Advance` is the machine that converts
> in-game time into player decisions, and its job is to spend as little of the
> player's attention as possible per unit of career.**

Everything below is that sentence, made concrete.

---

## 1. What is wrong with the loop we have

This is not a strawman — it is what `src/components/DailyLoop.jsx` (2,115 lines)
and the `STEP_MARKET` reducer actually do today.

**The current loop.** Each in-game day is a six-phase state machine —
`weekly → brief → situation → event → trading → eod` (`PHASES`, DailyLoop.jsx:172)
— with roughly twenty full-screen surfaces able to pre-empt it (Day One cinematic,
Where Were You, Annual Gala, Friday Cocktail, Annual Review, Year-End Bonus,
Regime Transition, Geopolitical Crisis, Monthly Check-In, promotion, bankruptcy…).

Five problems, in order of severity.

**1.1 Every day costs the same, whether or not anything happened.**
A day is ~60–120 seconds of engaged attention. Promotion tenure floors are
measured in hundreds of trading days — `COHORT_PROMOTION` requires 220 days in
rank for junior, 400 for trader, 650 for senior, 950 for VP
(`src/engine/cohortPromotion.js`). At one minute a day that is four to sixteen
hours of play *per promotion*. The code already knows this is broken: the
comment on that table records a retune because the first Trader promotion was
"an ~18-engaged-hour grind". But the fix lowered the *tenure floors* — it
compressed the career fantasy rather than the boring days. That is the wrong
lever. The right lever is the cost of a day where nothing happens, which should
be zero.

**1.2 Day granularity is fictionally wrong.**
Commodity traders do not put on a trade a day. A position is a thesis that plays
out over weeks — an OPEC cycle, a storage season, a harvest. A loop that asks
"what's your trade today?" every day teaches the exact opposite of the thing the
game exists to teach, and it teaches it 250 times a year.

**1.3 Nothing is scarce, so nothing is salient.**
A brief every day, a situation card every day, career-event rolls every day, and
`SHOCK_DAILY_PROB = 0.07` on top. Roughly fifteen independent per-day rolls are
spread across `START_DAY`, `STEP_MARKET` and the seventeen `dayStep/` phases, and
none of them knows the others exist. The result is simultaneously noisy and flat:
if every day interrupts you, no interruption means anything.

**1.4 Events move prices mechanically, immediately, and unrealistically.**
`APPLY_EVENT` multiplies the price by a fixed `priceImpact` the moment the card is
resolved. An OPEC surprise cut is `+4%` on crude — always, deterministically, given
the branch. There is no expectation, no positioning, no "already priced in". A
player who learns this model has learned something false and will be surprised by
the real market in the first week of an internship.

There is one event in the corpus that does it right — `eia_weekly` computes
`expected` from refinery utilisation, draws an `actual` around it, and reacts to
`surprise = actual - expected`. That is the template. Everything else is the
anti-pattern.

**1.5 The content is not the problem. The metering is.**
63 engine modules, 30 data files, ~230 components, a 6-city world, cohort
promotion, headhunters, MD relationships, partner arcs, regulatory investigations,
commodity arcs, historical scenarios. This is a *lot* of built game. It is being
served to the player one teaspoon per in-game day, which is why the career feels
slow while the codebase feels enormous. The loop is starving the content.

---

## 2. The twelve answers

### 2.1 What happens when the player presses Advance

`Advance` runs the existing day-step in a headless loop, evaluating one interrupt
check after each simulated day, and stops at the first admitted interrupt or at
the horizon — whichever comes first.

```
for each simulated day until horizon:
    1. prices + variables step          (stepPricesPhase — unchanged)
    2. positions marked, carry accrued,
       standing orders + thesis invalidation checked
    3. world / desk / career step       (the existing dayStep phases)
    4. interrupt ledger evaluated       (NEW — the only stop authority)
       ├─ nothing admitted   → continue
       ├─ Tier 1 admitted    → soft stop
       └─ Tier 2 admitted    → hard stop
accumulate everything into a DIGEST
```

Nothing in between is rendered as a screen. It is accumulated into a **digest** —
one scrollable summary shown on return: what moved and why, what the book did,
what happened at the desk, what is coming next.

The architectural consequence is the single biggest piece of work in this design:
**the simulation must run without the UI.** Today `DailyLoop.jsx` owns day
orchestration — it builds the event queue, decides phase order, constructs the day
summary, and fires the promotion reveal. `Advance` requires a pure engine entry
point:

```js
// src/engine/advance.js
advance(state, { horizon, filters }) → { state, digest, stop }
```

Pure, deterministic on `(seed, dayIndex)`, testable head-lessly, and reusable by
Leagues and Competitions, which already drive `STEP_MARKET` themselves.

### 2.2 How quickly time should move

**Default grain: one week (5 trading days) per press**, free to stop mid-week.
Player-selectable horizon: `Day` · `Week` · `Month` · `To next catalyst`.

**Wall clock:** ~250–400 ms per simulated week, with a visible ticker — dates
flicking, prices moving, equity counting. Fast, but visibly *simulating*. The
FIFA advance feel comes from watching time pass, not from teleporting.

**Budget targets:**

| | today (measured from the loop) | target |
|---|---|---|
| in-game month (21 days) | ~25–40 min | **3–5 min** |
| in-game year (252 days) | ~4–7 hrs | **25–40 min** |
| intern → partner | 100+ hrs | **15–25 hrs** |

Advance grain also *scales with rank* (§2.10): a Cadet advances in days because
they are still learning to read a market; a Partner advances in months because
they have delegated the reading.

### 2.3 What causes Advance to stop

One **interrupt ledger** — a single engine module, a single prioritised list, a
single severity scale. Every system that wants the player's attention proposes
into it and none of them stops the clock directly. Three tiers:

**Tier 0 — silent (normal day).** Never stops. Digest only. Ordinary price moves,
scheduled prints that landed near consensus, ambient desk chatter, rival drift,
carry accrual, news that does not touch the player's book.

**Tier 1 — soft stop (opportunity day).** Stops, but is dismissible in one action
with **zero penalty**. "A thesis is forming in gas." "Your crude stop is 1.2%
away." "Priya thinks the market has this backwards." The player may *investigate*
(spend a beat, reveal detail), *act*, or *ignore*. **Ignoring is a first-class
outcome and is frequently correct.** The game must never punish, nag, or
score-penalise a declined opportunity.

**Tier 2 — hard stop (key event).** Cannot be skipped. A decision with a real
consequence: margin call, risk-limit breach, thesis invalidation on a live
position, quarterly/annual review, promotion or manage-out gate, headhunter offer,
firm-level crisis, a mandated position decision.

Three requirements on the ledger:

- **Stop reasons are typed.** The game must always be able to say *why* it
  stopped — "stopped: your wheat thesis invalidated" — and tuning must be
  possible globally rather than by hunting fifteen scattered `Math.random()`
  calls.
- **The player can mute Tier-1 classes.** "Only stop me for energy." "Never stop
  me for stop-loss proximity." This is the mastery curve made mechanical: an
  expert player narrows their own interrupt surface.
- **Tier 2 is never mutable.** Money and career cannot be silently lost to a
  fast-forward.

### 2.4 How often important events should occur

Design to an **attention budget**, not to per-event probabilities. Per in-game
month (21 trading days) at mid-career:

| tier | count / month | what it is |
|---|---|---|
| 0 — silent | 15–17 days | nothing; digest only |
| 1 — opportunity | 3–4 | dismissible, no penalty |
| 2 — key event | ~1 | consequential decision |

≈ **5 stops per month, ~60 per year, one decision per 25–40 seconds of play.**
Today it is ~21 mandatory decision points per month plus interrupts.

Enforce this **in the ledger, with a rate limiter** — not with per-event
probabilities. Each source proposes candidates with a **salience** score; the
ledger admits at most N per rolling window, highest salience first, with a
per-category cooldown so the player never gets two headhunter beats in a
fortnight. Tune one table, not fifteen call sites.

Salience should be relative to the player's book and stated interests: a copper
event is high-salience to someone long copper and Tier 0 to someone who has never
traded it. **The same world event has different interrupt tiers for different
players.** That is what makes the loop feel personal.

### 2.5 Normal days vs key days

**Normal day.** The player is not there. No brief to read, no card to resolve, no
trade to place. The day exists in the digest as a line, or not at all.

**Opportunity day.** A short framing paragraph. Optionally drill in — the chart,
the driving variable, the desk's view, the position it would affect. Then act /
adjust / ignore. Total cost: 10–30 seconds.

**Key day.** One decision that visibly changes state: size up, hedge, cut, accept,
decline, escalate, sign. Total cost: 30–90 seconds. This is where the game spends
its production values.

And critically — **the player's own actions are never gated on an interrupt.**
From the Hub they may open a trade, adjust risk, do research, talk to the desk, or
read news at any time. `Advance` is one verb among several, not the only one.

### 2.6 How positions behave while days pass

This is where the current code is closest to correct.
`stepPositionAutoManagementPhase` already handles stop-loss, take-profit, option
expiry and maintenance-margin liquidation head-lessly. Formalise it into a
**standing-order contract** the player sets at trade time and may edit at any
time:

- **Stop** and **target** — as today.
- **Thesis invalidation, expressed in the variable domain** — *new, and the most
  important single mechanic in this design.* "Cut if OPEC compliance drops below
  78." "Cut if storage builds two weeks running." Not a price level: a *reason*.
- **Horizon** — a date by which the thesis should have worked, after which the
  game asks whether you still believe it.
- **Carry / financing** accrues daily and appears in the digest as a line item.
- **Roll handling** for dated contracts, with the roll cost shown — contango and
  backwardation get taught by being charged for them.

Two hard rules:

1. **A position may never be silently destroyed by a fast-forward.** Anything that
   closes a position is at minimum Tier 1; a margin call is Tier 2.
2. **Doing nothing is a decision the game records.** Holding through a drawdown
   and being right is a distinct, praiseworthy outcome from having no position.

Why the variable-domain invalidation matters so much: `variableSupportedTrade()`
in `store.jsx` already performs exactly this analysis *after the fact* — it asks
whether the key variable moved in the direction that supported the trade,
independent of whether the price did. Promoting that from a post-hoc check to a
**pre-committed input** turns the whole game into a prediction-and-verdict loop.
The player says why. The market answers. The game grades the reasoning, not just
the outcome.

### 2.7 How prices should evolve

Replace "event → fixed `priceImpact`" with **expectation and surprise**. This is
both how the market actually works and the single most valuable concept the
product can transmit.

**a. Every scheduled event carries a visible consensus.** Formalise
`expected(state) → number` on each event. The corpus is already halfway there —
scheduled events carry `hint()` functions that read exactly like a consensus
("High refinery runs — inventory likely drew"). Make it a number the player can
see before the print.

**b. The reaction is a function of the surprise, not the level.**
`priceImpact = f(actual − expected)`. `eia_weekly` already does this. Port every
other event to it. `opec_meeting`'s branch-to-fixed-impact is the pattern to
delete.

**c. Add a `pricedIn` state per commodity.** A slow-moving variable tracking how
much of a known story the market has already absorbed. A story two weeks in the
news moves price *less* on confirmation and *more* on disconfirmation. This yields,
for free and without scripting:

- buy the rumour, sell the fact
- the huge headline that moves nothing
- the counterintuitive drop on bullish news

**d. Let factors offset.** Prices already derive from a coefficient matrix over
~22 variables plus a factor model with market, group and idiosyncratic betas
(`engine/prices.js`, `engine/variables.js`). A bullish OPEC print landing into
collapsing Chinese PMI *should* net to nothing. Keep that, and **say so in the
digest**: "Crude finished flat — the OPEC cut was offset by demand data."

**e. Cap single-event dominance.** No one event may contribute more than a bounded
fraction of a day's move. Real days are the sum of many things.

**f. Attribute every move.** Because the move is *computed* as a sum of
contributions, the game can always answer "why did it move?" honestly, from the
same math. Attribution is not a content problem — it falls out of the model.

**g. Remove certainty leaks.** `PEEK_TOMORROW` and directional "Inside Track"
hints hand out ground truth and undermine the entire model. Reframe them as
*probabilistic views* — a colleague's opinion that is right 60% of the time — not
as a look at tomorrow's price.

### 2.8 When and why the player should trade

Trades originate from a **thesis**, and the loop makes theses scarce and legible.

**Placing a trade requires four inputs:** driver (which variable), direction,
horizon, invalidation. At Cadet rank this is a three-tap form with the reasoning
pre-written to choose from; at Senior it is freeform.

**Expected frequency: 2–6 open positions per in-game month at mid-career, most
held one to four weeks.** Being flat is a legitimate state and the game never
nags about it.

**Score the process, not only the P&L.** Every closed trade gets a two-axis
verdict:

|  | right reason | wrong reason |
|---|---|---|
| **made money** | earned it | got away with it |
| **lost money** | good trade, bad luck | deserved it |

The machinery exists — `variableSupportedTrade`, `engine/autopsy.js`,
`engine/traderDNA.js`. Elevate it to the primary feedback surface. *Telling a
twenty-year-old that their profitable trade was luck is the most valuable thing
this product can do.*

**And where does the pressure to trade come from, if not the loop?** From the
fiction: the MD expects the book to be working, the cohort is compounding while
you sit flat, the bonus pool is finite and shared. Never from "you must trade to
advance the day".

### 2.9 How news, inbox, relationships and career events plug in

All four become **producers into the interrupt ledger**, and all four get a
standing home on the Hub rather than a slot inside a day.

**News (CommodTimes)** — fills silently while advancing. Almost all Tier 0. An
item becomes Tier 1 only when it intersects the player's book or a watchlist
thesis. Reading news is optional and is how a player earns an edge — never a
chore, never a gate.

**Inbox** — the asynchronous channel, and the biggest single win available.
Roughly fifteen of the currently blocking full-screen surfaces (annual review,
research notes, client requests, MD notes, transfer offers, quarterly reviews,
mentor letters) become inbox items. Items **expire, and expiry is a consequence**.
This removes them from the critical path without deleting a line of their content.

**Desk relationships** — a slow state that **modulates the interrupt stream**
rather than generating days of its own:

- strong MD relationship → you get *warned* before a risk breach, not after
- strong analyst relationship → your consensus estimates are tighter
- a rival with a grudge → they front-run your idea, and you feel it in the price

Relationships should be felt *through the market*. That is far stronger than a
relationship meter on a screen.

**Career events** — fire on the career clock (quarter close, review, promotion
window, offer, manage-out) and are almost always Tier 2. The cohort machinery
already models this well: six named peers, quarterly reviews on a 60-day cadence,
slot scarcity, tenure floors. **Make it the spine of the calendar.** The player
should always know the date of the next career checkpoint and where they stand
against the cohort.

### 2.10 How the ladder changes gameplay complexity

Rank must change *what you are asked to decide*, not just how much money you are
given. Keep the eight ranks for flavour; group them into four phases that each
play differently.

| phase | ranks | advance grain | instruments | hand-holding | the question you are answering |
|---|---|---|---|---|---|
| **Cadet** | intern, graduate | days | one commodity, one position, outright only | every term glossed inline; the brief names what to watch; theses offered pre-written; interrupts explain themselves | *What is this market and why does it move?* |
| **Trader** | analyst, junior, trader | weeks | full outright roster, spreads, stops and targets | terms glossed on demand; consensus shown but not interpreted; you write your own invalidation | *What is my edge, and how big should this be?* |
| **Senior** | senior, VP | weeks–months | options, cross-commodity, hedges, book-level risk | no inline explanation; **consensus must be estimated by you, not handed to you**; the brief degrades into raw data | *Is the book right, and whose read do I trust?* |
| **Partner** | partner | months–quarters | delegate books to juniors, allocate risk, firm-level decisions | none; **you now write the brief that juniors read** | *What kind of desk am I building?* |

Two design rules:

1. **The reduction in hand-holding is automatic and irreversible, never a
   difficulty setting.** The fantasy is *being trusted more*. A settings toggle
   destroys that; a promotion that quietly stops explaining things delivers it.
2. **Feature unlocks already exist** (`engine/unlocks.js` gates ~30 destinations
   by rank and days). Extend the same mechanism to gate **explanation density**,
   not just features.

### 2.11 Teaching commodities without feeling like a course

Five rules, one anti-goal list.

1. **Never teach before it is needed.** Explanation attaches to the moment the
   concept costs or earns money. The asset already exists: scheduled events carry
   `why:` fields that are genuinely good short explanations of OPEC quotas, EIA
   inventories, storage-vs-five-year-average. Surface them **at the print**, not
   in a glossary nobody opens.
2. **Teach through attribution, not instruction.** Every move carries an honest
   one-line "why", generated from the same math that produced it (§2.7f).
3. **Make the player commit, then show them.** Prediction → outcome → verdict
   beats any tooltip. The pre-committed thesis (§2.6) is the vehicle; the
   two-axis trade verdict (§2.8) is the payoff.
4. **Punish the right things.** Losing money on a well-reasoned trade must cost
   *less* career progress than making money recklessly. This inverts the normal
   game incentive and is precisely the industry's own lesson.
5. **Let the desk teach.** A senior trader muttering "something's off in the vol
   surface on crude" teaches better than a modal. The `situationCards` corpus
   already does this well — keep it, meter it.

**Anti-goals:** no quizzes as gates. No XP for reading. No glossary wall. No
tutorial that blocks play beyond the first ninety seconds. No achievement for
learning a definition.

The test: *a player should be able to explain contango to a friend without ever
having read a screen titled "What is contango?"*

### 2.12 What makes the player want to press Advance again

Six engines running at different frequencies, so that something is always about
to resolve.

| horizon | engine | the hook |
|---|---|---|
| every press | the digest ticker | money moving while you watch; compounding equity |
| days–week | an open thesis with a **known catalyst date** | "OPEC is in six days and I'm long" |
| weeks | **the cohort** | six named peers whose equity you can see, and one seat |
| months | the **promotion clock**, always visible and always honest about what is blocking it | `checkCohortPromotion` already returns `blockedBy` — surface it permanently |
| rare | narrative arcs with pending resolution | a rival, an investigation, a partner retiring, a mentor's letter |
| across runs | the legacy/meta layer that already exists | unlocks, archetypes, records carried into the next career |

**The governing rule:**

> **The player must always be able to name the next thing they are advancing
> toward.** If they cannot, the Hub has failed.

Put a literal `Next: OPEC meeting — 6 days` on the Hub and never let it be empty.
Of the six engines, **the cohort is the most motivating and the most
under-exploited**: the number that should dominate the Hub is not P&L, it is
*your position among the six people who joined when you did*.

---

## 3. The definitive recommended loop

```
                            ┌───────────────────────────┐
                            │        CAREER HUB         │  ← home; the player lives here
                            │                           │
                            │  book · cohort position   │
                            │  promotion clock          │
                            │  next catalyst            │
                            │  inbox · news             │
                            └───────────┬───────────────┘
                                        │
              free actions at any time  │  press ADVANCE
      (trade · adjust risk · research   │
       · talk to desk · read news)      ▼
                            ┌───────────────────────────┐
                            │   SIMULATE  ~50ms / day   │
                            │                           │
                            │  1. prices + variables    │
                            │  2. positions marked,     │
                            │     carry accrued,        │
                            │     standing orders and   │
                            │     thesis invalidation   │
                            │  3. world · desk · career │
                            │  4. interrupt ledger      │
                            └───────────┬───────────────┘
                                        │
                    ┌───────────────────┼───────────────────┐
                    ▼                   ▼                   ▼
             nothing admitted     TIER 1 · soft       TIER 2 · hard
              → keep going        opportunity          key event
                                  act|adjust|ignore    one real decision
                                  → resume             → resume
                                        │
                                        ▼
                            ┌───────────────────────────┐
                            │          DIGEST           │
                            │  what moved, and why      │
                            │  what your book did       │
                            │  what happened at the desk│
                            │  what is coming next      │
                            └───────────┬───────────────┘
                                        │
                                        ▼
                                  back to HUB
```

**The cadence contract this loop promises:**

- an in-game **month** ≈ 21 days ≈ **3–5 minutes** ≈ **~5 stops**
- an in-game **year** ≈ **25–40 minutes** ≈ ~60 stops, 4 quarterly reviews,
  1 annual review, 1 bonus, and a promotion decision at the ranks that have one
- a **career**, intern to partner, in **15–25 hours**

**The five invariants the rest of the product must respect:**

1. **A day where nothing happens costs the player nothing.**
2. **Trading is never mandatory.** Flat, holding, reducing, and ignoring are all
   legitimate and all recorded.
3. **Prices move on surprise, not on headlines** — and every move can explain
   itself.
4. **Nothing consequential happens invisibly.** Anything that closes a position or
   changes the career is at least a soft stop.
5. **The player can always name what they are advancing toward.**

---

## 4. What this implies for the codebase

Sequenced, and not a UI plan.

1. **`src/engine/advance.js`** — `advance(state, {horizon, filters}) → {state,
   digest, stop}`. Pure and head-less. This is the keystone; everything else
   depends on it. Leagues and Competitions, which already drive `STEP_MARKET`
   directly, become callers.
2. **`src/engine/interrupts.js`** — the ledger: typed reasons, tier, salience,
   per-category cooldown, global rate limit. Migrate the ~15 scattered per-day
   rolls in `START_DAY`, `STEP_MARKET` and the `dayStep/` phases into proposers.
   Nothing else may stop the clock.
3. **Move day orchestration out of `DailyLoop.jsx`.** It becomes a renderer for
   interrupts and digests; the sequencing moves into the engine. This is what
   makes the 2,115-line component tractable again.
4. **Expectation and surprise in `engine/events.js`** — add `expected()` to every
   scheduled event, route `APPLY_EVENT` through a surprise function, add a
   `pricedIn` state per commodity in `engine/variables.js`, and cap single-event
   contribution.
5. **Thesis and invalidation on the position model** — extend
   `stepPositionAutoManagementPhase`; promote `variableSupportedTrade` from a
   post-hoc check to a pre-committed input and to the trade verdict.
6. **Inbox as a first-class store slice** — move the ~15 blocking full-screen
   surfaces onto it, with expiry.
7. **Explanation density keyed to rank** in `engine/unlocks.js`.

`test/goldenMaster.test.js` exists and pins the price series — keep it green
through steps 1–4, and extend it to pin the *interrupt stream* for a fixed seed
once the ledger lands. That test is what makes this refactor safe.

---

## 5. Open questions worth deciding before build

1. **Does `Advance` ever run backwards-compatibly over old saves?** Careers saved
   under the day-loop have a `dayIndex` and positions but no theses. Migration
   (`migrateCareer`, save version 2) can stamp a null thesis, but those positions
   will never invalidate — acceptable, or force-close on migrate?
2. **Do Leagues and Competitions adopt `Advance`?** They are wall-clock-paced
   (one in-game day per real day) and deliberately so. Recommendation: they share
   the engine but keep their own pacing; `Advance` is a Career-mode verb.
3. **How much of the cohort should be visible?** Full equity for all six peers is
   the most motivating and the least realistic. Recommendation: rank order always,
   exact numbers at review time only.
4. **Should the player be able to advance *past* a Tier 2 event?** Recommendation:
   no — but they may set a default response for a *class* of event once they have
   met it three times. That is what seniority feels like.
