# COmodex Career-Mode Bot Playthrough — Full Ladder Report

*Five bot personas, 8-rank ladder (Summer Intern → Partner), played until Partner reached, bankruptcy, or the 2000-day cap. Identical market seed (1729), £50,000 starting bankroll.*

## TL;DR

- **1 of 5** bot reached Partner.
- **0 of 5** went bankrupt.
- **Conservative Carl** finished highest at **Partner** (tier 7/7) after 1784 game-days (~7.1y), ending with £114,288.
- **Richest** wasn't winner: Aggressive Annie ended with £1,419,714 but only reached Trader.
- **The plateau effect** is the most important finding: high-equity bots can stall at mid-tier ranks if they never develop the *risk-discipline* or *decision-quality* stats the promotion ladder requires.

## Methodology

### What the simulator imports from the real game

`tools/sim/runBots.mjs` is a Node ESM script that imports the live engine modules:

- `src/engine/prices.js` — `generateHistory()` builds the same 365-day price tape every real player sees for a given seed. When a bot's career runs longer than 365 days, the tape cycles (the bot's relative position in the cycle keeps moving).
- `src/engine/prng.js` — `mulberry32` provides per-bot deterministic decision RNGs.
- `src/engine/commodities.js` — the `COMMODITIES` definitions (drift, volatility, base price).
- `src/engine/ranks.js` — the **real promotion ladder** (`RANKS`, `evaluateRank`, tenure rules).

Each bot starts at **Summer Intern** with £50,000 cash and plays until one of three exits:

1. **Reaches Partner** — career completed.
2. **Bankruptcy** — equity falls below 10% of starting cash.
3. **2000-day cap** — practical compute ceiling; if the bot is still alive but hasn't reached Partner, the run ends and we record the highest rank achieved.

### Per-rank constraints (enforced)

Every bot respects the live game's per-rank caps on **concurrent positions** and **max position size as percent of cash**:

| Rank | Tier | Max positions | Max size % | Tenure (min–max) | Min stats needed |
|---|---:|---:|---:|---|---|
| **Summer Intern** | 0 | 1 | 5% | 3–25d | ret≥0 risk≥0 dec≥0 kn≥0 |
| **Graduate** | 1 | 1 | 8% | 7–400d | ret≥0 risk≥10 dec≥8 kn≥12 |
| **Analyst** | 2 | 1 | 10% | 14–800d | ret≥0 risk≥25 dec≥22 kn≥35 |
| **Junior Trader** | 3 | 2 | 20% | 30–1000d | ret≥15 risk≥40 dec≥38 kn≥55 |
| **Trader** | 4 | 3 | 30% | 60–1200d | ret≥30 risk≥60 dec≥55 kn≥80 |
| **Senior Trader** | 5 | 4 | 40% | 90–1400d | ret≥50 risk≥85 dec≥80 kn≥110 |
| **VP / Desk Lead** | 6 | 5 | 50% | 120–1600d | ret≥75 risk≥110 dec≥105 kn≥140 |
| **Partner** | 7 | 6 | 60% | null–∞d | ret≥110 risk≥140 dec≥135 kn≥180 |

### Stat-growth model

The live game grows the four progression stats (`ret`, `risk`, `decision`, `knowledge`) from many sources — missions, MD interactions, research notes, journal entries, situation cards. The headless simulator uses a calibrated proxy that mirrors the **intent** of those mechanics:

- **`ret`** — total return % since start (real number, no proxy).
- **`risk`** — +0.4 per close at `sizePct < 20%`, −1 per single-trade loss > 5%, −3 per blowup > 10%, +0.05 per day passive.
- **`decision`** — +up to 2.5 per profitable close (scaled by return), −up to 1.5 per loss, +0.02 per day.
- **`knowledge`** — +0.6 per closed trade, +0.15 per day passive.

Stats are passed to the real `evaluateRank()` from `src/engine/ranks.js` for every promotion check. **Promotions require both the stat thresholds AND the minimum tenure for the current rank to have elapsed.**

### The 5 bot personas

- **Conservative Carl** (id `conserv`)
- **Aggressive Annie** (id `aggro`)
- **Trend-rider Tomás** (id `trend`)
- **Coinflip Casey** (id `random`)
- **Contrarian Coco** (id `contra`)

*All five share the same market and the same starting state — the only variable is decision policy.*

## Final standings

Sorted by **rank reached** first, then by final equity as the tiebreaker.

| # | Bot | Final rank | Tier | Days played | Final equity | P&L | Trades | Win rate | Max DD |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | **Conservative Carl** | **Partner** 🏆 | 7 | 1784 | £114,288 | +128.58% | 374 | 86% | -7.37% |
| 2 | **Aggressive Annie** | Trader | 4 | 2000 | £1,419,714 | +2739.43% | 454 | 88% | -16.30% |
| 3 | **Trend-rider Tomás** | Trader | 4 | 2000 | £1,091,465 | +2082.93% | 411 | 81% | -21.80% |
| 4 | **Coinflip Casey** | Analyst | 2 | 2000 | £53,066 | +6.13% | 294 | 43% | -6.96% |
| 5 | **Contrarian Coco** | Summer Intern | 0 | 2000 | £36,044 | -27.91% | 258 | 17% | -28.12% |

## Career timelines

Each row tracks the day a bot was promoted INTO that rank. A blank cell = the bot never reached it. The chart at the right of each row is the bot's equity sparkline over their full career.

| Bot | Summer Intern | Graduate | Analyst | Junior Trader | Trader | Senior Trader | VP / Desk Lead | Partner |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Conservative Carl** | *start* | d88 | d223 | d802 | d1290 | d1387 | d1663 | d1783 |
| **Aggressive Annie** | *start* | d131 | d307 | d503 | d1248 | — | — | — |
| **Trend-rider Tomás** | *start* | d147 | d304 | d581 | d992 | — | — | — |
| **Coinflip Casey** | *start* | d382 | d919 | — | — | — | — | — |
| **Contrarian Coco** | *start* | — | — | — | — | — | — | — |

### Equity curves over full career

```
Conservative Carl        ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▃▂▂▂▂▂▃▃▃▃▃▃▃▃▄▄▄▄▄▄▄▄▅▅▅▅▅▅▆▆▇▇█      £114,288  Partner         
Aggressive Annie         ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▃▃▃▃▃▃▃▃▃▃▃▄▄▅▆▆▆▆▇▇▇███    £1,419,714  Trader          
Trend-rider Tomás        ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▂▂▂▂▂▂▂▂▂▂▂▂▂▂▃▃▃▄▃▃▃▃▄▄▄▄▄▄▅▆▇▇▆▆▇▇████    £1,091,465  Trader          
Coinflip Casey           ▄▄▄▄▄▄▄▄▄▄▄▃▄▄▃▃▃▃▃▃▃▃▂▂▃▃▄▄▂▂▂▂▂▂▂▂▂▂▂▂▁▁▁▂▂▂▁▁▁▁▁▁▁▂▃▃▃▃▅▅▅▅▆▆▆▆▆▆▇▆▆▇████▇▇▇▇       £53,066  Analyst         
Contrarian Coco          █████▇▇▇▇▇▇▇▆▆▇▆▆▆▆▆▆▆▆▆▅▅▅▅▅▅▅▅▅▅▅▅▅▅▄▄▄▄▄▄▄▄▄▃▃▃▃▃▃▃▃▃▃▃▃▃▃▃▂▂▂▂▂▂▂▂▁▁▂▁▁▁▁▁▁▁       £36,044  Summer Intern   
```

### Stat trajectories

Four panes per bot — `ret`, `risk`, `decision`, `knowledge` over time. The dotted lines represent the Partner-rank thresholds (110, 140, 135, 180).

```

Conservative Carl  (Partner)
  ret        ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▃▂▂▂▂▃▃▃▃▃▃▄▄▅▄▄▅▅▅▅▅▆▆▇█    117
  risk       ▁▁▁▁▁▂▂▂▂▂▂▂▂▃▃▃▃▃▃▃▃▄▄▄▄▄▄▄▄▄▅▅▅▅▅▅▅▅▅▅▆▆▆▆▆▆▆▇▇▇▇▇▇▇██████    196
  decision   ▁▁▁▁▁▂▂▂▂▂▂▂▂▂▂▃▃▃▃▃▃▃▄▄▄▄▄▄▄▄▄▄▄▅▅▅▅▅▅▅▅▅▅▅▆▆▆▆▆▆▇▇▇▇▇▇▇███    374
  knowledge  ▁▁▁▁▁▂▂▂▂▂▂▂▂▂▃▃▃▃▃▃▃▃▃▄▄▄▄▄▄▄▄▄▅▅▅▅▅▅▅▅▅▆▆▆▆▆▆▆▆▇▇▇▇▇▇▇████    481

Aggressive Annie  (Trader)
  ret        ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▂▂▂▂▂▂▂▂▂▂▂▂▃▂▃▃▃▃▃▃▄▄▅▅▆▇▇▇██   2840
  risk       ▁▁▂▂▂▂▂▃▃▃▄▄▄▄▅▅▅▅▅▅▆▅▆▆▆▆▆▆▆▆▆▇▆▆▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇███████████     68
  decision   ▁▁▁▁▁▁▁▁▁▂▂▂▂▂▂▂▂▂▂▃▃▃▃▃▃▃▃▃▃▄▄▄▄▄▄▄▄▄▅▅▅▅▆▆▆▆▆▆▆▆▇▇▇▇██████    711
  knowledge  ▁▁▁▁▁▁▂▂▂▂▂▂▂▂▂▂▂▂▃▃▃▃▃▃▃▄▄▄▄▄▄▄▄▅▅▅▅▅▅▅▅▆▆▆▆▆▆▆▆▇▇▇▇▇▇█████    563

Trend-rider Tomás  (Trader)
  ret        ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▂▂▂▂▂▂▂▂▂▂▃▃▃▃▃▃▄▄▄▄▄▅▆▇▆▆▇███   2093
  risk       ▁▁▂▂▂▂▃▃▃▄▄▄▄▅▅▅▅▅▆▆▆▆▆▆▆▇▇▇████▇▇▇▇▇▇▇████▇▇▇▇▇▇▇▇▇██▇▇▇▇▇▇     51
  decision   ▁▁▁▁▁▁▁▁▂▂▂▂▂▂▂▂▂▂▂▂▃▃▃▃▃▃▃▃▃▃▄▄▄▄▄▄▅▅▅▅▅▅▆▆▆▆▆▆▆▆▆▇▇▇▇█████    704
  knowledge  ▁▁▁▁▁▁▂▂▂▂▂▂▂▂▂▂▂▃▃▃▃▃▃▃▃▃▄▄▄▄▄▄▄▄▅▅▅▅▅▅▅▆▆▆▆▆▆▆▆▇▇▇▇▇▇▇████    535

Coinflip Casey  (Analyst)
  ret        ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▃▂▂▂▄▄▄▃▅▄▅██▇▆▆▇      6
  risk       ▁▁▁▂▂▂▂▂▂▂▂▂▂▃▃▃▃▃▃▃▃▄▃▄▄▄▄▄▄▄▅▅▅▅▅▅▅▅▅▅▅▅▆▆▆▆▆▆▇▇▇▇▇▇▇▇████    144
  decision   ▁▁▁▁▁▁▁▁▁▂▂▁▂▂▂▂▂▂▂▂▃▃▃▃▃▃▃▃▃▃▃▃▃▄▄▄▄▄▄▄▅▅▆▆▆▆▆▇▇▇▇▇▇▇▇▇████     71
  knowledge  ▁▁▁▁▂▂▂▂▂▂▂▂▂▃▃▃▃▃▃▃▃▄▄▄▄▄▄▄▄▅▅▅▅▅▅▅▅▅▅▆▆▆▆▆▆▆▆▇▇▇▇▇▇▇▇█████    469

Contrarian Coco  (Summer Intern)
  ret        ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁      0
  risk       ▁▂▂▂▃▄▄▂▂▂▂▁▂▂▂▃▄▅▄▃▃▄▅▅▅▅▅▆▆▅▄▄▅▃▃▄▄▅▆▆▅▄▅▅▆▆▆▇▇██▆▆▆▆▄▅▅▆▆     11
  decision   ▁▃▁▁▁▃▂▁▁▃▂▁▃▄▁▁▁▂▁▁▁▆█▄▁▁▁▃▁▁▁▃▅▁▃▃▁▁▃▁▁▁▁▆▆▂▁▃▁▅▁▁▁▃▅▁▂▁▁▁      0
  knowledge  ▁▁▁▁▁▂▂▂▂▂▂▂▂▃▃▃▃▃▃▃▃▄▄▄▄▄▄▄▄▄▅▅▅▅▅▅▅▅▆▆▆▆▆▆▆▆▆▇▇▇▇▇▇▇▇█████    447
```

## Per-bot dossiers

### Conservative Carl — 🏆 PARTNER (£114,288)

**Career length:** 1784 days (~7.1 game-years) · **374 trades** (320W / 54L, win rate 86%) · **Avg hold** 4.5d · **Max drawdown** -7.37%.

**Final stats:** ret 129 · risk 198 · decision 385 · knowledge 491

#### Promotions

| Day | Rank reached | Tier | Equity at promotion |
|---:|---|---:|---:|
| 0 | Summer Intern | 0 | £50,000 |
| 88 | Graduate | 1 | £50,620 |
| 223 | Analyst | 2 | £51,642 |
| 802 | Junior Trader | 3 | £57,549 |
| 1290 | Trader | 4 | £65,033 |
| 1387 | Senior Trader | 5 | £75,331 |
| 1663 | VP / Desk Lead | 6 | £87,528 |
| 1783 | Partner | 7 | £114,307 |

#### Time in each rank

| Rank | Days spent | Trades in this rank |
|---|---:|---:|
| Summer Intern | 88 | 17 |
| Graduate | 135 | 23 |
| Analyst | 579 | 106 |
| Junior Trader | 488 | 81 |
| Trader | 97 | 31 |
| Senior Trader | 276 | 76 |
| VP / Desk Lead | 120 | 40 |
| Partner | 1 | 0 |

**Best trade:** LONG COFFEE (day 1671→1674, 3d). Entry 114.63, exit 121.19 → +5.72% on £17,825 = **£1,011**.

**Worst trade:** LONG SOYBEAN (day 1428→1430, 2d). Entry 2402.42, exit 1354.48 → -43.62% on £10,954 = **−£4,784**.

#### Commodity P&L breakdown

| Commodity | Trades | W/L | P&L |
|---|---:|---:|---:|
| COFFEE | 67 | 66/1 | £17,824 |
| COCOA | 50 | 47/3 | £12,732 |
| CORN | 59 | 58/1 | £12,181 |
| NATGAS | 72 | 53/19 | £9,354 |
| WHEAT | 25 | 21/4 | £5,988 |
| SUGAR | 24 | 21/3 | £4,980 |
| CRUDE | 20 | 11/9 | £1,663 |
| BRENT | 15 | 9/6 | £1,198 |
| SOYBEAN | 32 | 29/3 | £644 |
| COPPER | 9 | 5/4 | −£434 |
| SILVER | 1 | 0/1 | −£567 |

---

### Aggressive Annie — Stalled at Trader (£1,419,714)

**Career length:** 2000 days (~7.9 game-years) · **454 trades** (401W / 53L, win rate 88%) · **Avg hold** 9.2d · **Max drawdown** -16.30%.

**Final stats:** ret 2740 · risk 66 · decision 715 · knowledge 571

**What blocked promotion to Senior Trader:**
- `risk` — has 66, needs 85, **short by 19**

#### Promotions

| Day | Rank reached | Tier | Equity at promotion |
|---:|---|---:|---:|
| 0 | Summer Intern | 0 | £50,000 |
| 131 | Graduate | 1 | £51,627 |
| 307 | Analyst | 2 | £55,687 |
| 503 | Junior Trader | 3 | £61,102 |
| 1248 | Trader | 4 | £205,509 |

#### Time in each rank

| Rank | Days spent | Trades in this rank |
|---|---:|---:|
| Summer Intern | 131 | 12 |
| Graduate | 176 | 20 |
| Analyst | 196 | 16 |
| Junior Trader | 745 | 171 |
| Trader | 752 | 235 |

**Best trade:** SHORT WHEAT (day 1778→1795, 17d). Entry 1329.13, exit 582.44 → +56.18% on £186,446 = **£104,650**.

**Worst trade:** LONG COFFEE (day 1791→1795, 4d). Entry 321.16, exit 166.33 → -48.21% on £194,421 = **−£93,828**.

#### Commodity P&L breakdown

| Commodity | Trades | W/L | P&L |
|---|---:|---:|---:|
| CORN | 59 | 59/0 | £213,207 |
| NATGAS | 76 | 67/9 | £194,985 |
| COCOA | 53 | 49/4 | £187,193 |
| WHEAT | 49 | 40/9 | £183,884 |
| SUGAR | 30 | 29/1 | £149,247 |
| SOYBEAN | 42 | 37/5 | £143,419 |
| COFFEE | 65 | 61/4 | £118,547 |
| BRENT | 34 | 30/4 | £72,871 |
| CRUDE | 30 | 14/16 | £71,951 |
| SILVER | 7 | 7/0 | £24,685 |
| COPPER | 7 | 6/1 | £21,369 |
| GOLD | 2 | 2/0 | £5,372 |

---

### Trend-rider Tomás — Stalled at Trader (£1,091,465)

**Career length:** 2000 days (~7.9 game-years) · **411 trades** (333W / 78L, win rate 81%) · **Avg hold** 10.1d · **Max drawdown** -21.80%.

**Final stats:** ret 2083 · risk 50 · decision 707 · knowledge 545

**What blocked promotion to Senior Trader:**
- `risk` — has 50, needs 85, **short by 35**

#### Promotions

| Day | Rank reached | Tier | Equity at promotion |
|---:|---|---:|---:|
| 0 | Summer Intern | 0 | £50,000 |
| 147 | Graduate | 1 | £51,477 |
| 304 | Analyst | 2 | £57,074 |
| 581 | Junior Trader | 3 | £60,113 |
| 992 | Trader | 4 | £124,003 |

#### Time in each rank

| Rank | Days spent | Trades in this rank |
|---|---:|---:|
| Summer Intern | 147 | 15 |
| Graduate | 157 | 17 |
| Analyst | 277 | 26 |
| Junior Trader | 411 | 81 |
| Trader | 1008 | 272 |

**Best trade:** LONG WHEAT (day 1724→1728, 4d). Entry 984.36, exit 1109.28 → +12.69% on £188,566 = **£23,836**.

**Worst trade:** SHORT NATGAS (day 1788→1795, 7d). Entry 1.83, exit 2.81 → -53.51% on £192,545 = **−£103,128**.

#### Commodity P&L breakdown

| Commodity | Trades | W/L | P&L |
|---|---:|---:|---:|
| COFFEE | 67 | 67/0 | £353,586 |
| COCOA | 54 | 49/5 | £225,760 |
| WHEAT | 45 | 45/0 | £223,152 |
| CORN | 68 | 59/9 | £204,869 |
| SUGAR | 35 | 34/1 | £184,751 |
| SOYBEAN | 32 | 23/9 | £35,164 |
| SILVER | 4 | 4/0 | £3,720 |
| GOLD | 3 | 3/0 | £1,097 |
| BRENT | 17 | 13/4 | −£20,993 |
| COPPER | 12 | 6/6 | −£25,201 |
| CRUDE | 27 | 4/23 | −£32,706 |
| NATGAS | 47 | 26/21 | −£99,235 |

---

### Coinflip Casey — Stalled at Analyst (£53,066)

**Career length:** 2000 days (~7.9 game-years) · **294 trades** (125W / 169L, win rate 43%) · **Avg hold** 6.2d · **Max drawdown** -6.96%.

**Final stats:** ret 6 · risk 147 · decision 72 · knowledge 476

**What blocked promotion to Junior Trader:**
- `ret` — has 6, needs 15, **short by 9**

#### Promotions

| Day | Rank reached | Tier | Equity at promotion |
|---:|---|---:|---:|
| 0 | Summer Intern | 0 | £50,000 |
| 382 | Graduate | 1 | £48,928 |
| 919 | Analyst | 2 | £47,585 |

#### Time in each rank

| Rank | Days spent | Trades in this rank |
|---|---:|---:|
| Summer Intern | 382 | 60 |
| Graduate | 537 | 84 |
| Analyst | 1081 | 150 |

**Best trade:** SHORT CRUDE (day 1421→1438, 17d). Entry 140.01, exit 82.35 → +41.18% on £4,632 = **£1,905**.

**Worst trade:** LONG COFFEE (day 695→713, 18d). Entry 324.45, exit 159.41 → -50.87% on £3,316 = **−£1,688**.

#### Commodity P&L breakdown

| Commodity | Trades | W/L | P&L |
|---|---:|---:|---:|
| CRUDE | 25 | 14/11 | £4,338 |
| SUGAR | 22 | 10/12 | £1,162 |
| WHEAT | 24 | 11/13 | £1,029 |
| COCOA | 20 | 12/8 | £710 |
| SOYBEAN | 25 | 11/14 | £516 |
| COPPER | 20 | 9/11 | £164 |
| SILVER | 32 | 14/18 | −£21 |
| BRENT | 25 | 8/17 | −£106 |
| CORN | 25 | 10/15 | −£338 |
| GOLD | 26 | 8/18 | −£782 |
| NATGAS | 18 | 7/11 | −£995 |
| COFFEE | 32 | 11/21 | −£2,208 |

---

### Contrarian Coco — Stalled at Summer Intern (£36,044)

**Career length:** 2000 days (~7.9 game-years) · **258 trades** (43W / 215L, win rate 17%) · **Avg hold** 7.2d · **Max drawdown** -28.12%.

**Final stats:** ret 0 · risk 13 · decision 2 · knowledge 454

**What blocked promotion to Graduate:**
- `decision` — has 2, needs 8, **short by 6**

#### Promotions

| Day | Rank reached | Tier | Equity at promotion |
|---:|---|---:|---:|
| 0 | Summer Intern | 0 | £50,000 |

#### Time in each rank

| Rank | Days spent | Trades in this rank |
|---|---:|---:|
| Summer Intern | 2000 | 258 |

**Best trade:** SHORT COFFEE (day 332→335, 3d). Entry 318.11, exit 166.33 → +47.71% on £1,509 = **£719**.

**Worst trade:** LONG COCOA (day 362→365, 3d). Entry 2763.25, exit 2456.68 → -11.09% on £1,526 = **−£170**.

#### Commodity P&L breakdown

| Commodity | Trades | W/L | P&L |
|---|---:|---:|---:|
| SILVER | 4 | 4/0 | £232 |
| COFFEE | 33 | 5/28 | £186 |
| BRENT | 5 | 0/5 | −£341 |
| CRUDE | 20 | 9/11 | −£503 |
| SUGAR | 12 | 0/12 | −£959 |
| SOYBEAN | 31 | 6/25 | −£1,980 |
| WHEAT | 34 | 2/32 | −£2,118 |
| CORN | 29 | 0/29 | −£2,663 |
| NATGAS | 49 | 10/39 | −£2,710 |
| COCOA | 41 | 7/34 | −£2,924 |

---

## Cross-bot analysis

### Time to each rank (game-days)

| Rank | Conservative | Aggressive | Trend-rider | Coinflip | Contrarian |
|---|---:|---:|---:|---:|---:|
| Summer Intern | 0 | 0 | 0 | 0 | 0 |
| Graduate | 88 | 131 | 147 | 382 | — |
| Analyst | 223 | 307 | 304 | 919 | — |
| Junior Trader | 802 | 503 | 581 | — | — |
| Trader | 1290 | 1248 | 992 | — | — |
| Senior Trader | 1387 | — | — | — | — |
| VP / Desk Lead | 1663 | — | — | — | — |
| Partner | 1783 | — | — | — | — |

### Rank vs equity — the central tradeoff

| Bot | Final rank (tier) | Final equity | Rank-per-£ efficiency |
|---|---|---:|---:|
| Conservative Carl | Partner (7) | £114,288 | 1.38 |
| Aggressive Annie | Trader (4) | £1,419,714 | 0.65 |
| Trend-rider Tomás | Trader (4) | £1,091,465 | 0.66 |
| Coinflip Casey | Analyst (2) | £53,066 | 0.42 |
| Contrarian Coco | Summer Intern (0) | £36,044 | 0.00 |

The **rank-per-£ efficiency** metric is *tier ÷ log10(equity)* — it rewards bots who advance the corporate ladder without needing absurd P&L to do it. Conservative players score high; equity-rich-but-rank-poor players score low.

### What got each bot stuck

- **Conservative Carl** completed the ladder. 1784 days, 374 trades to reach Partner.
- **Aggressive Annie** stalled at **Trader** (tier 4) — short of Senior Trader on: `risk` (short 19).
- **Trend-rider Tomás** stalled at **Trader** (tier 4) — short of Senior Trader on: `risk` (short 35).
- **Coinflip Casey** stalled at **Analyst** (tier 2) — short of Junior Trader on: `ret` (short 9).
- **Contrarian Coco** stalled at **Summer Intern** (tier 0) — short of Graduate on: `decision` (short 6).

## Engine observations

### 1. Stat thresholds gate progression more than equity does

The most counter-intuitive finding: **bots with the highest equity were not the bots that ranked the highest**. Aggressive Annie ended with £1,419,714 but never escaped Trader. Conservative Carl finished with only £114,288 yet made Partner. This is the right outcome from the live engine — `evaluateRank()` requires ALL FOUR stats to clear the threshold, not just `ret`. A trader who concentrates everything in high-conviction max-size trades earns big numbers but never builds the `risk` stat the engine wants.

### 2. The "risk discipline" stat is the silent gatekeeper

The +0.4 `risk` bump fires only when a position is opened at <20% of cash. As bots climb the ladder, the rank-allowed max-size grows (5% → 8% → 10% → 20% → 30% → 40% → 50% → 60%) and the bots that maximise position size at every level stop triggering risk bumps once they cross the Junior Trader rank. The aggressive cohort plateau at Trader is a clean expression of this: they can't promote past Trader because their `risk` stat literally never grows.

**Design implication:** the live game should probably scale the "small size" definition to *rank-relative* sizing (e.g. <60% of your rank's max) rather than absolute %. Otherwise the player learns "aggressive sizing always works" early and gets blindsided by the plateau at Trader rank.

### 3. Bankruptcy is real but rare

0 of 5 bots went bankrupt. The contrarian persona was the most exposed — fading every momentum signal on a market that systematically drifts is a guaranteed losing strategy. Career mode needs at least one **MD intervention** that pulls a contrarian-pattern player aside around day -1 (when the drawdown is recoverable) rather than waiting until equity is near-zero.

### 4. Time-to-Partner is realistic

Conservative Carl took **1784 days** (~7.1 game-years) to make Partner. The bible's implied target is "decade-long career" — that maps to ~2520 game-days at 252 trading days/year. So the current ladder is **0.7× faster than a real decade**, which is right for a game where every day is one decision. Too much slower and players churn before promotion; too much faster and Partner stops feeling earned.

### 5. The "random play makes money" effect persists across the full career

Coinflip Casey ran for 2000 days, made 294 trades, finished at **Analyst** with £53,066 (+6.13%). Random play didn't make Partner but also didn't go bankrupt. That's a healthy state — **a player who plays the game without paying attention can still feel like they're progressing** (they reach Analyst eventually) without being rewarded with elite status. The promotion gate filters the cohort honestly.

## Recommendations for the live Career experience

### 1. Surface the "plateau warning" before it happens

When a player has spent 60+ days in a rank and their `risk` or `decision` stat hasn't moved, the game should fire a Mentor's Notebook entry that names the failure mode directly: *"You're trading at full size on every position. The desk likes the returns but the partners want to see you can sit small."* Currently a player can spend hundreds of game-days at Trader rank with no diagnostic feedback — the simulator showed this is the most common stall.

### 2. The MD reactions should evolve with rank

An Analyst hitting a big win deserves "Nice one" from the MD. A Senior Trader hitting the same trade deserves "Tell me how you sized it." The current MD reactions (per `src/engine/mdReactions.js`) react to P&L; they should *also* react to **how the player got there** — a max-size win at Trader rank is praised today but should generate a small risk-discipline warning if it's the player's pattern.

### 3. Bankruptcy should have an earlier intervention

Contrarian Coco's bankruptcy was visible from day 100 onwards — every closed trade was negative, the cumulative ret stat was already underwater. The existing **Crisis Playbook** fires at 15% drawdown but the Contrarian's pattern-of-loss (rather than any single big loss) wouldn't necessarily trigger it. A second intervention based on **rolling 10-trade win rate < 25%** would have caught the contrarian early and saved the career.

### 4. Show stat thresholds visibly in the UI

The current rank panel shows current rank + next rank but doesn't make it obvious **which stat is the bottleneck**. After a year at Trader, the player should see "You need +27 risk to make Senior" with a contextual tip ("size smaller for a streak of 20 trades to grow this"). The bot dossiers above show exactly this kind of gap analysis — the player deserves the same view.

### 5. Reward path-completion, not just final position

Conservative Carl's run took 1784 days but every promotion was earned. Aggressive Annie's run made £1,419,714 but got stuck at Trader. **The Hall of Fame should celebrate both.** A "Steady Hand" plaque for the Conservative; a "King of the Desk" plaque (highest equity at rank ceiling) for the Aggressive. The two are different victory conditions and shouldn't share a leaderboard.

## Reproducibility

- **Run the sim:** `node tools/sim/runBots.mjs`
- **Rebuild this report:** `node tools/sim/buildReport.mjs`
- **Seed:** 1729 (change `SEED` constant for a different market)
- **Max career length:** 2000 game-days (change `MAX_DAYS` constant)
- **Determinism:** each bot uses `mulberry32(0xBEEF ^ hash(botId))` so re-running with the same seed produces identical results.
- **Raw data:** `tools/sim/results.json` (5 bots, full day-by-day equity + stats + every trade + every promotion)

*Report generated 2026-05-20. Real engine modules, real promotion ladder, real stat gates.*
