# COmodex — Career Mode Core Loop

**Status: AUTHORITATIVE.** This is the locked gameplay specification for Career
Mode. Product decisions below are settled; build against them. Where an earlier
draft of this file disagreed, this file wins.

**Scope:** the career loop. Not UI design — screens follow from this, never the
reverse.

**Audience the product serves:** ambitious university students and young
professionals curious about a commodities career, who know close to nothing
about the market.

---

## 0. The governing principle

> **A day where nothing meaningful happens must cost the player zero time.**

COmodex is not a day-by-day trading simulator. The player does not complete a
briefing → trade → reaction → debrief cycle every in-game day. They live on the
**Career Hub**, press **Advance**, and the world moves: prices evolve, positions
are marked, P&L changes, news develops, relationships and career systems
progress. The game interrupts only when there is a genuine reason to care.

Pacing philosophy: **FIFA Career Mode, adapted honestly to commodity trading.**

---

## 1. Why the current loop must be replaced

Grounded in the code as it stands, not in the abstract.

**The loop today.** `src/components/DailyLoop.jsx` (2,115 lines) runs a six-phase
state machine per in-game day — `weekly → brief → situation → event → trading →
eod` (`PHASES`, line 172) — with ~20 full-screen surfaces able to pre-empt it.

**1.1 Every day costs the same whether or not anything happened.**
A day is ~60–120s of attention. `COHORT_PROMOTION` (`src/engine/cohortPromotion.js`)
demands 220 days in rank for junior, 400 for trader, 650 for senior, 950 for VP.
That is 4–16 hours of play *per promotion*. The code already records a retune of
those floors because the first Trader promotion was "an ~18-engaged-hour grind" —
but lowering tenure floors compressed the career fantasy instead of the empty
days. Wrong lever. The right lever is §0.

**1.2 Day granularity is fictionally wrong.** A commodity position is a
multi-week thesis — an OPEC cycle, a storage season, a harvest. Asking "what's
your trade today?" 250 times a year teaches the opposite of the thing this
product exists to teach.

**1.3 Nothing is scarce, so nothing is salient.** A brief every day, a situation
card every day, career-event rolls every day, `SHOCK_DAILY_PROB = 0.07` on top.
~15 independent per-day rolls across `START_DAY`, `STEP_MARKET` and the
`dayStep/` phases, none aware of the others. Simultaneously noisy and flat.

**1.4 Events move prices mechanically.** `APPLY_EVENT` multiplies price by a
fixed `priceImpact` the moment the card resolves — OPEC surprise cut = +4% crude,
deterministically. That teaches a false model. One event does it right:
`eia_weekly` computes `expected` from refinery utilisation and reacts to
`surprise = actual − expected`. That is the template; `opec_meeting`'s
branch-to-fixed-impact is the anti-pattern.

**1.5 The content is not the problem; the metering is.** 63 engine modules, 30
data files, ~230 components — served one teaspoon per in-game day.

---

## 2. Locked decisions

### 2.1 Advance is the heart of Career Mode

```
Career Hub → Advance → world simulation → meaningful interruption (if any)
           → player decision/action → Career Hub → Advance again
```

Most individual days pass with no interaction.

**Horizons: `Day` · `Week` · `Month` · `Next Catalyst`.**

- **Week becomes the normal cadence early.** Cadets may start slower as
  onboarding, but this is measured in a handful of sessions, **not dozens of
  mandatory day-by-day days**. The game opens up fast.
- **Seniority raises the *recommended/default* horizon. It never removes player
  control.** The player always chooses how far to advance, at every rank.
- `Next Catalyst` advances to the next scheduled market event, review, deadline
  or career milestone — whichever lands first.

### 2.2 No forced digest

**This is a hard rule.** Advancing five quiet days must not produce a mandatory
summary screen. That would recreate the daily debrief under a new name.

**The Career Hub is the update surface.** After a quiet Advance the player simply
sees the Hub, current: prices, P&L, positions, headlines, objectives, cohort
standing, relationships, upcoming catalysts. No modal, no acknowledgement, no
"continue" button.

**A Digest appears only when it earns its place:**

- after a meaningful interruption (Tier 1 or Tier 2)
- after a major market move
- after an important development in the player's book
- after a key career event
- **whenever the player explicitly asks to review what happened**

Engine consequence: `advance()` always *returns* a digest object; the **UI
decides whether to surface it**. Producing the record is cheap and always
correct; showing it is a presentation decision gated on `digest.notable` or an
explicit player request. The engine must never assume it will be displayed.

### 2.3 Interruptions are scarce

Keep the interrupt-ledger concept: sources *propose*, one central system decides
whether something deserves attention.

**Target ≈ 3–4 meaningful interruptions per in-game month — as a target, not a
quota.** Some months are genuinely quiet. Others are extremely eventful because
market conditions made them so. **Never manufacture an event because the player
has not interacted recently.** Scarcity is the product; a pity-timer would
destroy it.

| tier | name | behaviour |
|---|---|---|
| **0** | Background | Happens silently during Advance. Never stops. Recorded, nothing more. |
| **1** | Opportunity | May stop, if salient enough **to this player**. **Investigate / Trade / Adjust / Ignore**. Mutable by id or by category. |
| **2** | Consequential | Always stops. Never muted, never cooled down, never rate-limited. |

**Event generation and interrupt generation are not the same thing.** Events
occur without interrupting. The world stays fully active during a silent
Advance — prices move, data prints, shocks fire, the cohort trades, news
accumulates. The ledger only decides *"does the player need to care right
now?"*. The underlying simulation is never reduced to hit an interruption
count.

**Ignoring a Tier-1 opportunity carries no artificial penalty.** No score
deduction, no nag, no "missed opportunity" scolding. Consequences arrive only
through what subsequently happens in the market and the career — which is how it
works in reality.

**Tier 2 is rare enough to feel important.** Serious risk issues, major desk
decisions, important career events, critical client situations,
promotion/review, exceptional market events.

### 2.4 Salience is personal

Event importance depends on the player's actual career and book. A copper
development is high-salience to a player holding size in copper and near
irrelevant to someone on an unrelated desk. **The same world event carries
different tiers for different players.** That is what makes the loop feel
personal rather than scripted.

**Relationships shape the information available around interruptions:**

- a strong analyst → better-quality consensus estimates
- a trusted MD → warning about developing risk *before* it bites
- a rival or a colleague → altered information flow, sometimes against you

**Relationships are felt through gameplay, not read off meters.**

### 2.5 Trading is never mandatory

No important event requires a new trade. Positions are multi-week theses; a
player might initiate only a few meaningful positions per month.

Legitimate actions: **open · hold · add · reduce · hedge · close · stay flat ·
ignore.** Doing nothing can be correct.

**The game never nags the player into trading because time has passed.**
Pressure to trade emerges from the career itself: desk expectations, cohort
competition, risk budgets, live opportunities, objectives, bonus considerations,
and the player's own ambition.

### 2.6 Thesis and invalidation

Positions rest on a **thesis**, not merely an entry and a target.

Instead of only *"close Brent at $78"*, the player may commit to
*"my bullish thesis is invalidated if OPEC compliance falls below 78%."*

`variableSupportedTrade()` in `store.jsx` already performs exactly this analysis
**after the fact**. Promote it to something the player commits to **before** the
outcome. That yields a four-way verdict:

|  | sound reasoning | poor reasoning |
|---|---|---|
| **profitable** | earned it | got away with it |
| **unprofitable** | good trade, bad luck | deserved it |

**A profitable trade is not automatically a good trade.** This is one of the most
important educational mechanics in COmodex.

Old positions without an explicit thesis remain valid — see §2.13.

### 2.7 Prices react to surprise, not headlines

Move away from deterministic `priceImpact`. Events carry **expectations /
consensus**; outcomes are compared against them. Price reaction depends on:

- surprise versus consensus
- what was already priced in
- existing market positioning
- the relevant commodity variables
- offsetting information
- the prevailing market regime, where appropriate

Therefore **bullish headline ≠ higher price**. An OPEC announcement everyone
expected may barely move crude. An apparently bullish inventory number landing
alongside weak product demand may produce a counterintuitive reaction.

Because moves are generated from **identifiable contributions**, the game can
later explain *why* something moved without inventing a narrative after the
fact. Attribution falls out of the model rather than being authored.

**Remove or reframe mechanics that leak future direction with certainty.**
Research and Inside Track give **views, probabilities and information
advantages** — never a guaranteed future price. (`PEEK_TOMORROW` and the
directional `intelHints` produced in `START_DAY` are the current offenders.)

### 2.8 Progression changes how the player thinks

Difficulty is **not** bigger numbers or busier screens. Progression represents
**increasing professional trust**, and hand-holding reduces as part of that —
never via a difficulty toggle.

| stage | what changes |
|---|---|
| **Cadet** | Heavy guidance. Terminology explained inline. Consensus and causal relationships made relatively clear. |
| **Trader** | Less hand-holding. More independent decisions. Real responsibility for a book. |
| **Senior** | Conflicting information. Consensus becomes less explicit. Larger risk, more ambiguous situations. |
| **Partner / leadership** | Broad strategic responsibility. Interpreting information, managing people and risk — eventually authoring the kind of brief a junior once received. |

`engine/unlocks.js` already gates ~30 destinations by rank and days; extend the
same mechanism to gate **explanation density**, not only features.

### 2.9 Cohort matters, but is not the whole game

The cohort is a major motivator and a real source of career pressure. It must
**not** become the single dominant number on the Hub.

The Hub balances: **current career/rank · book health and P&L · next important
catalyst · current objectives · cohort standing · relevant inbox items ·
important market developments.**

Cohort comparison creates competition without turning COmodex into a leaderboard
simulator.

### 2.10 The player always knows what they are advancing toward

The Hub prominently communicates the next meaningful thing:

```
NEXT: OPEC Meeting — 6 days
```

There should almost always be something on the horizon — a scheduled market
catalyst, a review, a desk event, an objective deadline, a career milestone.
This creates the *"I'll advance one more time…"* pull that Career Mode needs.

### 2.11 Inbox — messages persist, actions expire

**Design principle: MESSAGES PERSIST. ACTIONS EXPIRE.**

An expired inbox item is **never** deleted and never becomes unreadable. Messages
form a persistent historical record of the player's career. What expires is the
**action attached** to the message.

| message | live action | after expiry |
|---|---|---|
| Transfer offer | Accept / Decline | Offer closed |
| Contract | Signature required | Deadline passed |
| Competition invitation | Apply | Applications closed |
| Client request | Response required | Request expired / resolved |
| Career opportunity | Accept / Decline | Opportunity passed |

After expiry the player can still open and read the original correspondence, and
every historical message shows its **final state**: *Accepted · Declined · Signed
· Completed · Offer closed · Deadline passed · Expired · Missed*.

Time-sensitive messages must clearly communicate their deadline **and what
happens if the player does not respond**, before it lapses.

The Inbox is therefore part communication system, part career history. It is also
where roughly fifteen currently-blocking full-screen surfaces (annual review,
research notes, client requests, MD notes, transfer offers, quarterly reviews,
mentor letters) belong — off the critical path, none of their content deleted.

### 2.12 Leagues and Competitions

**Advance is primarily a Career Mode verb.** If Leagues and Competitions come to
share the simulation engine, that does not mean they share pacing or interface.
They may use the same underlying market simulation while keeping their own
competition structure and wall-clock rules (today: one in-game day per real day,
deliberately).

### 2.13 Save migration

**The thesis system and the Advance refactor must not destroy existing careers.**

Existing positions without an explicit thesis remain valid and tradeable. A
migration supplies a default/absent-thesis representation so old saves keep
working; thesis mechanics apply to new positions going forward. A position
without a thesis simply has no invalidation condition — it is never force-closed,
never invalidated, and never blocks an Advance.

`migrateCareer()` (save version 2) is the existing hook.

### 2.14 Navigation architecture

Five tabs, each with a reason to exist that none of the others share. The
failure mode being designed against is two tabs that are both "a grid of tiles
you click into" — they read as the same page with different labels.

| tab | the question it answers | shape |
|---|---|---|
| **DESK** | What do I do today? | Hub mosaic, with one featured *what now* action |
| **BOOK** | What am I holding, and what can hurt me? | **A live workspace, not a hub** |
| **MARKETS** | What is happening outside my book? | Discovery / intelligence |
| **OFFICE** | What is happening with my job and my people? | Administrative hub |
| **CAREER** | Where am I going long-term? | Season / meta overview |

**BOOK is not a hub.** Opening it puts the player *in* their trading book
immediately — live positions, P&L, risk used, gross and net exposure,
concentration, selected-position detail, an exposure visual, with internal tabs
for Positions / P&L / Risk / Archive / Journal. No doorway tiles, no "Open
Positions" button that navigates somewhere else. It should read as the one
screen in Career Mode that feels like a professional workspace.

**OFFICE stays a tile hub**, because for administrative surfaces that is the
right shape: Inbox, Desk Expectations, People & Desk, Compliance, Compensation
& Contract, Junior Desk, Headhunters.

**Office shows Compensation, not Finances.** Book limit, P&L and exposure
belong in BOOK; salary, bonus status, contract and review date belong in
OFFICE. That overlap was the main thing blurring the two tabs.

### 2.15 Sports-career influence: structure, not spectacle

The sports-career-mode influence comes from **structure, progression and
rhythm** — never from making COmodex look or feel like a sports game.

Adopted:

- **Progression clarity** — rank, next promotion, review countdown, locked
  features, all legible at a glance.
- **Hub/tile architecture with one featured "what now" action.**
- **Week and season rhythm made visual** — the Advance strip, calendar,
  catalysts, reviews, quarter ends.
- **Time throttle / advance-to-next-stop.**

Explicitly not adopted:

- **Ceremony.** No cutscenes, no plaques. Promotions, annual reviews and major
  career moments earn their weight through **typography, pacing, sound and
  transition design** — restrained and institutional. Flashy ceremony would
  cost the Trafigura-grade credibility the product depends on.

---

## 3. The definitive loop

```
                            ┌───────────────────────────┐
                            │        CAREER HUB         │  ← the player lives here
                            │                           │
                            │  rank & career            │
                            │  book health · P&L        │
                            │  NEXT catalyst            │
                            │  objectives               │
                            │  cohort standing          │
                            │  inbox · market news      │
                            └───────────┬───────────────┘
                                        │
        free actions at any time        │  press ADVANCE
   (trade · adjust · hedge · research    │   Day / Week / Month / Next Catalyst
    · talk to desk · read inbox/news)   ▼
                            ┌───────────────────────────┐
                            │       SIMULATE  fast      │
                            │  per day:                 │
                            │   prices + variables      │
                            │   positions marked,       │
                            │    carry, standing orders,│
                            │    thesis invalidation    │
                            │   world · desk · career   │
                            │   interrupt evaluation    │
                            └───────────┬───────────────┘
                    ┌───────────────────┼───────────────────┐
                    ▼                   ▼                   ▼
              TIER 0 silent       TIER 1 opportunity   TIER 2 consequential
              → keep going        stop; investigate /  stop; the situation
                                  trade / adjust /     requires a real
                                  IGNORE (no penalty)  decision
                                        │
                                        ▼
                            ┌───────────────────────────┐
                            │   HUB updates in place    │
                            │   digest ONLY if notable  │
                            │   or explicitly requested │
                            └───────────────────────────┘
```

**Cadence intent**

- ≈ **3–4 meaningful interruptions per in-game month**, with genuine variance
- an in-game **year** in roughly **25–40 minutes** of engaged play
- a career, cadet to partner, in roughly **15–25 hours** (vs 100+ today)

**The seven invariants**

1. A day where nothing meaningful happens costs the player nothing.
2. No forced digest. The Hub is the update surface.
3. Interruptions are scarce and never manufactured.
4. Trading is never mandatory; doing nothing can be correct.
5. Prices move on surprise, and every move can explain itself.
6. Nothing consequential happens invisibly.
7. Messages persist; actions expire.

---

## 4. Implementation milestones

Sequential. **Each milestone requires explicit approval before the next begins.**

### Milestone 1 — headless multi-day simulation *(shipped)*

Build `src/engine/advance.js`:

```js
advance(state, { horizon, filters }) → { state, digest, stop }
```

Pure and headless. Move day orchestration currently owned by `DailyLoop.jsx` into
the engine so COmodex can simulate multiple days without rendering each one.
Preserve deterministic seeded behaviour. Extend the golden-master tests so this
refactor cannot silently alter the market simulation.

### Milestone 2 — the interrupt ledger *(shipped)*

`src/engine/interrupts.js`. Proposers, contextual salience, tiers, cooldowns,
density limits and player mutes, replacing Milestone 1's provisional
`STOP_RULES`. Includes the pacing bugs it depends on: cohort- and
quarterly-review cadence counted from the start of the career, the career
layer's `Math.random()` converted to seeded streams, regime-transition
hysteresis, and a player-relative Next Catalyst.

### Later milestones (not yet specified or approved)

- expectation/surprise price reactions and the priced-in state
- thesis and invalidation on the position model, and the four-way trade verdict
- the Inbox as a persistent career record with expiring actions
- the Career Hub itself
- explanation density keyed to rank

---

## 5. Settled questions

Recorded so they are not relitigated.

| question | decision |
|---|---|
| Forced digest after every Advance? | **No.** Hub updates in place; digest only when notable or requested (§2.2). |
| Interruptions per month | **≈3–4 as a target, not a quota.** Real variance; never manufactured (§2.3). |
| Penalty for ignoring an opportunity? | **None artificial.** Consequences arise naturally (§2.3). |
| Does seniority take away horizon control? | **No.** It changes the default/recommendation only (§2.1). |
| Is cohort rank the headline number? | **No.** The Hub is balanced (§2.9). |
| Do expired inbox items disappear? | **Never.** Messages persist, actions expire, final state is shown (§2.11). |
| Do Leagues/Competitions adopt Advance? | **No.** They may share the engine, not the pacing (§2.12). |
| What happens to positions in old saves? | **They stay valid.** Default absent-thesis representation; never force-closed (§2.13). |
| Is BOOK a hub of tiles? | **No.** It opens straight into the live book — the one workspace-shaped screen (§2.14). |
| Where do P&L, exposure and book limit live? | **BOOK.** Office shows Compensation instead; that overlap is what blurred the two tabs (§2.14). |
| Do promotions get cutscenes? | **No.** Weight comes from typography, pacing, sound and transitions — restrained and institutional (§2.15). |
