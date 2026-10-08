# Career balance harness

```
npm run audit:career-balance                       # default, about two minutes
npm run audit:career-balance -- --quick            # smoke run, under a minute
npm run audit:career-balance -- --full             # more careers, classes and start days, several minutes
npm run audit:career-balance -- --json=out.json    # also write every number to a file
npm run audit:career-balance -- --strict           # exit code 1 if an expectation is WATCH
npm run audit:career-balance -- --only=timing,seats   # run just some sections
```

Run it from the repository root. It is **not** part of `npm test`.

## What it is for

The unit tests (`test/promotionTruth`, `promotionLadder`, `ladderEconomy`) prove the ladder
does what it says. This harness asks whether it is still a **good ladder**: whether
weak play stays out, strong play gets through in a believable time, and the
top rank stays hard but reachable. It plays fixed, deterministic yardstick
players through the real reducer and reports how far each gets. Use it as a
before/after check whenever you touch:

- the rank table (`COHORT_PROMOTION` in `src/engine/cohortPromotion.js`)
- the peer groups (`RANK_NPC_PROFILE` and the capacity rule in `src/engine/careerCohort.js`)
- the objectives (`src/engine/dayStep/progressionStep.js`)
- the seat chances, the mandate or the MD limits

The same code always gives the same numbers, so a number that moved was moved by your change.
A moving number is information, not a failure. Only the EXPECTATIONS block can flag
anything, and only for properties that should hold whatever the tuning.

## The yardsticks

| name | plays |
|---|---|
| `idle` | never trades, collects every year-end bonus |
| `coin_flip` | random side, half size |
| `buy_hold` | long crude, half size, 40-day holds |
| `contrarian` | fades 20-day moves, half size (a materially different style) |
| `trend_half` | follows 20-day momentum, half the rank's size and leverage |
| `trend_full` | the same at full size and leverage |

They are not meant to be good traders. They are repeatable rulers. All of them collect
bonuses so the harness also shows bonuses cannot lift anyone up the ladder.

## Spread

Every section varies what the ladder is known to be sensitive to:

- **NPC cohort class**: one class per save slot (a class is drawn from slot, firm and rank).
- **Market start day**: the same class is much easier or harder depending on the stretch of market it meets (a rank band rate can swing 60% to 100% on start day alone).
- **Seed**: the market seed differs per career.

Tune on one class or one start day and you will fit noise. `--full` widens all three.

## The sections

1. **Earliest promotion.** Days after entering a rank, best case: the player is far ahead of the class and a seat is open. `tenure` and `reviews` show normal/with-objectives. `earliest` is the normal route, `w/ obj.` the route when every rank objective is done as early as possible, `saved` the difference. It must equal the larger of tenure and reviews x 60 days. This is the floor on how fast anyone can climb.
2. **Seat wait.** Days a player waits for a seat after being ready for everything else, from a seeded Monte Carlo of the real seat roll and bad-luck protection. `no wait` is the share who never wait because a seat opened earlier. `max` must never exceed `bound`, the guaranteed upper limit.
3. **One rank at a time.** A yardstick starts AT a rank with a seat open. `band` is the share of desk reviews it finished in the promotion band; `promoted` is how many stays ended in a promotion, with the median days. This isolates how hard each rank's class is. Read it as difficulty by rank. VP is run with an account larger than the book, as real careers are.
4. **Whole careers.** Ten-year careers from Graduate. The first table shows how many careers reached each rank and the median day they got there. The second shows band frequency by rank (it skews high because a stay ends once enough in-band reviews are banked, so use section 3 for difficulty). The last shows where each career ended.

## Reading it

Healthy shape, roughly: `idle`, `coin_flip`, `buy_hold` and `contrarian` stay near the bottom; `trend_half` climbs to the middle or upper ranks over years; `trend_full` climbs fastest and reaches VP and sometimes Partner; Partner is reached by only some of the strongest careers. Warning signs: the weak yardsticks climbing, `trend_full` stuck at a middle rank, Partner reached by every strong career, or a section-3 cell going to 0/N or N/N across the board.

## Expectations

The closing block prints OK or WATCH for: objectives shorten the route at every rank; earliest timing matches the table; seat waits stay inside the guarantee; a coin-flipper is not promoted from most ranks; an idle player never leaves Graduate; a coin-flipper never reaches Senior; the strongest yardstick reaches Trader in at least half of careers and does not take Partner every time. WATCH means look, not necessarily fix.
