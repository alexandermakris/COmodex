# COmodex Career-Mode Bot Playthrough Report

*Five bot personas, 60 trading days, identical market (seed 1729), £50,000 starting bankroll.*

## TL;DR

- **Winner:** Trend-rider Tomás (+25.11%) — 16 trades, 13W/3L, -6.77% max drawdown.
- **Loser:** Contrarian Coco (-27.77%) — 22 trades, 3W/19L, -27.77% max drawdown.
- **4 of 5** bots finished profitable — random play would expect ~3/5.
- The engine **rewards trend-following and conservative sizing** in this seed and punishes systematic contrarianism.

## Methodology

This report comes from `tools/sim/runBots.mjs`, a headless simulator that imports the same engine modules the live game uses:

- `src/engine/prices.js` — `generateHistory()` builds the same 365-day market every player sees for a given seed.
- `src/engine/prng.js` — `mulberry32` seeded RNGs for per-bot decision noise.
- `src/engine/commodities.js` — `COMMODITIES` definitions (drift, vol, base price).

Each bot starts on **day 30** of the generated history (so it has 30 prior days of price data to read) and plays for **60 consecutive days**. Bots can hold up to **4 concurrent positions**, pay a **5bp round-trip fee** per trade, and are subject to a **20-day hard-close** on any single position. Position notional is sized as a percentage of available cash; opening a position locks the notional out of cash until close, so no synthetic leverage stacks. Any positions still open at day 59 are force-closed at the final-bar price.

**The pool of 12 tradable commodities:** CRUDE, BRENT, GOLD, SILVER, COPPER, NATGAS, WHEAT, CORN, SOYBEAN, COCOA, COFFEE, SUGAR.

## Market the bots saw

Pre-scripted historical events that fired inside the bots' window (day 30 → day 89):

- *None.* The 60-day window happened to be a quiet stretch of scripted history; only the daily Brownian noise + variable-driven drift moved prices.

Per-commodity start → end prices over the window:

| Commodity | Start | End | Return |
|---|---:|---:|---:|
| NATGAS | 3.03 | 3.73 | +23.15% |
| COPPER | 8387.60 | 9316.88 | +11.08% |
| GOLD | 1919.10 | 2061.98 | +7.45% |
| SILVER | 23.60 | 25.28 | +7.11% |
| CRUDE | 77.48 | 80.84 | +4.33% |
| SOYBEAN | 1369.25 | 1208.60 | -11.73% |
| COCOA | 2456.68 | 2154.77 | -12.29% |
| BRENT | 96.70 | 83.42 | -13.74% |
| WHEAT | 545.01 | 434.97 | -20.19% |
| SUGAR | 0.19 | 0.13 | -33.56% |
| CORN | 378.10 | 240.48 | -36.40% |
| COFFEE | 135.44 | 78.77 | -41.84% |

5 of 12 commodities rose over the window; 7 fell. A naïve "long everything equal-weight" portfolio would have returned roughly -9.72%.

## Final standings

| # | Bot | Final equity | P&L | Trades | W/L | Win rate | Avg hold | Max DD |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | **Trend-rider Tomás** | £62,554 | +25.11% | 16 | 13/3 | 81% | 8.8d | -6.77% |
| 2 | **Conservative Carl** | £54,023 | +8.05% | 19 | 14/5 | 74% | 4.3d | -1.61% |
| 3 | **Coinflip Casey** | £53,665 | +7.33% | 33 | 13/20 | 39% | 4.3d | -3.28% |
| 4 | **Aggressive Annie** | £52,157 | +4.31% | 6 | 3/3 | 50% | 9d | -10.45% |
| 5 | **Contrarian Coco** | £36,115 | -27.77% | 22 | 3/19 | 14% | 6.9d | -27.77% |

### Equity curves (60-day sparklines)

```
Trend-rider Tomás        ▁▁▁▂▂▃▃▃▃▃▃▄▄▄▅▄▄▄▃▃▃▃▄▄▄▅▄▅▅▅▅▆▆▆▆▆▆▆▆▆▆▆▇▇▇██▇████▇▇█▇▇▇▇▇     £62,554    +25.1%
Conservative Carl        ▁▁▁▂▂▂▂▃▃▃▃▃▃▃▃▃▃▃▃▂▂▂▂▃▃▄▃▄▄▄▄▅▅▅▅▄▄▄▄▄▄▅▅▆▆▆▅▆▆▇▇▇▇██████▇     £54,023     +8.1%
Coinflip Casey           ▃▁▂▁▁▁▁▁▂▂▂▂▂▃▂▃▃▃▃▃▄▄▄▄▃▂▃▃▂▃▃▃▃▂▂▃▃▂▂▂▃▄▄▅▆▆▆▇▆▆▆▇▇▇▇█▇▇██     £53,665     +7.3%
Aggressive Annie         ▁▁▂▃▄▄▄▅▄▄▄▆▆▆▆▇▇▇▇▆▆▆▆▅▅▅▅▄▄▄▅▅▆▆▆▅▄▄▄▄▅▇██▇▇▇▆▆▇▆▆▅▅▅▄▄▄▄▃     £52,157     +4.3%
Contrarian Coco          ███▇▇▇▇▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▅▅▆▆▅▅▄▄▄▄▄▄▄▄▄▃▃▃▃▃▂▂▂▂▂▁▁▂▁▁▁▁▁▁▁     £36,115    -27.8%
```

## Per-bot dossiers

### Trend-rider Tomás — +25.11% (£62,554)

**16 trades** · 13W / 3L · avg hold 8.8d · max drawdown -6.77%.

#### Every trade

| # | Day in | Day out | Hold | Commodity | Dir | Entry | Exit | Notional | Return | P&L |
|---:|---:|---:|---:|---|:--|---:|---:|---:|---:|---:|
| 1 | 0 | 5 | 5d | COCOA | short | 2456.68 | 2227.49 | £40,000 | +9.33% | £3,712 |
| 2 | 1 | 5 | 4d | COFFEE | short | 136.51 | 125.32 | £7,281 | +8.19% | £593 |
| 3 | 6 | 21 | 15d | COCOA | short | 2227.82 | 2180.58 | £43,425 | +2.12% | £899 |
| 4 | 7 | 22 | 15d | COFFEE | short | 120.77 | 113.70 | £8,668 | +5.85% | £503 |
| 5 | 22 | 29 | 7d | CORN | short | 314.19 | 287.69 | £41,885 | +8.43% | £3,511 |
| 6 | 24 | 36 | 12d | SUGAR | short | 0.16 | 0.15 | £3,568 | +9.43% | £335 |
| 7 | 23 | 38 | 15d | COPPER | long | 9017.77 | 9449.34 | £7,638 | +4.79% | £362 |
| 8 | 36 | 42 | 6d | NATGAS | long | 3.93 | 4.26 | £11,282 | +8.48% | £951 |
| 9 | 30 | 44 | 14d | CORN | short | 282.71 | 258.72 | £37,717 | +8.49% | £3,182 |
| 10 | 39 | 45 | 6d | COFFEE | short | 94.96 | 84.85 | £8,388 | +10.64% | £889 |
| 11 | 46 | 50 | 4d | COFFEE | short | 86.60 | 79.31 | £10,791 | +8.42% | £903 |
| 12 | 45 | 55 | 10d | NATGAS | long | 4.17 | 3.90 | £39,592 | -6.56% | −£2,617 |
| 13 | 43 | 58 | 15d | SUGAR | short | 0.13 | 0.13 | £11,724 | +3.36% | £388 |
| 14 | 51 | 59 | 8d | COFFEE | short | 80.07 | 78.77 | £11,509 | +1.62% | £181 |
| 15 | 56 | 59 | 3d | WHEAT | short | 421.50 | 434.97 | £29,494 | -3.19% | −£957 |
| 16 | 58 | 59 | 1d | CORN | short | 238.40 | 240.48 | £12,761 | -0.87% | −£118 |

**Best trade:** SHORT COCOA day 0 → 5 (5d). Entered 2456.68, exited 2227.49 — +9.33% on a £40,000 stake → **£3,712**.

**Worst trade:** LONG NATGAS day 45 → 55 (10d). Entered 4.17, exited 3.90 — -6.56% on a £39,592 stake → **−£2,617**.

#### Commodity P&L breakdown

| Commodity | Trades | Cumulative P&L |
|---|---:|---:|
| CORN | 3 | £6,575 |
| COCOA | 2 | £4,611 |
| COFFEE | 5 | £3,069 |
| SUGAR | 2 | £723 |
| COPPER | 1 | £362 |
| WHEAT | 1 | −£957 |
| NATGAS | 2 | −£1,666 |

---

### Conservative Carl — +8.05% (£54,023)

**19 trades** · 14W / 5L · avg hold 4.3d · max drawdown -1.61%.

#### Every trade

| # | Day in | Day out | Hold | Commodity | Dir | Entry | Exit | Notional | Return | P&L |
|---:|---:|---:|---:|---|:--|---:|---:|---:|---:|---:|
| 1 | 0 | 3 | 3d | COCOA | short | 2456.68 | 2337.80 | £12,500 | +4.84% | £599 |
| 2 | 3 | 7 | 4d | CORN | short | 376.89 | 359.68 | £12,648 | +4.57% | £571 |
| 3 | 6 | 11 | 5d | COCOA | short | 2227.82 | 2112.95 | £9,484 | +5.16% | £484 |
| 4 | 9 | 14 | 5d | NATGAS | long | 3.60 | 3.42 | £10,417 | -5.02% | −£528 |
| 5 | 15 | 18 | 3d | CORN | short | 334.73 | 323.91 | £10,199 | +3.23% | £325 |
| 6 | 12 | 19 | 7d | COCOA | short | 2105.50 | 2211.97 | £10,304 | -5.06% | −£526 |
| 7 | 21 | 23 | 2d | CORN | short | 319.26 | 304.59 | £10,152 | +4.60% | £461 |
| 8 | 18 | 27 | 9d | COPPER | long | 9078.50 | 9366.85 | £10,279 | +3.18% | £321 |
| 9 | 24 | 28 | 4d | CORN | short | 300.33 | 290.54 | £10,266 | +3.26% | £330 |
| 10 | 27 | 31 | 4d | COFFEE | short | 109.14 | 105.29 | £10,348 | +3.53% | £360 |
| 11 | 33 | 37 | 4d | NATGAS | long | 4.06 | 3.86 | £10,482 | -4.76% | −£505 |
| 12 | 30 | 38 | 8d | CORN | short | 282.71 | 273.22 | £10,409 | +3.36% | £344 |
| 13 | 39 | 43 | 4d | SUGAR | short | 0.14 | 0.13 | £13,043 | +5.37% | £695 |
| 14 | 42 | 44 | 2d | COFFEE | short | 90.48 | 87.71 | £9,781 | +3.06% | £294 |
| 15 | 45 | 49 | 4d | COFFEE | short | 84.85 | 81.63 | £13,288 | +3.80% | £498 |
| 16 | 48 | 50 | 2d | WHEAT | short | 446.46 | 431.27 | £9,964 | +3.40% | £334 |
| 17 | 51 | 55 | 4d | COFFEE | short | 80.07 | 76.58 | £13,493 | +4.35% | £580 |
| 18 | 54 | 59 | 5d | WHEAT | short | 421.86 | 434.97 | £10,118 | -3.11% | −£319 |
| 19 | 57 | 59 | 2d | COFFEE | short | 77.47 | 78.77 | £11,105 | -1.67% | −£191 |

**Best trade:** SHORT SUGAR day 39 → 43 (4d). Entered 0.14, exited 0.13 — +5.37% on a £13,043 stake → **£695**.

**Worst trade:** LONG NATGAS day 9 → 14 (5d). Entered 3.60, exited 3.42 — -5.02% on a £10,417 stake → **−£528**.

#### Commodity P&L breakdown

| Commodity | Trades | Cumulative P&L |
|---|---:|---:|
| CORN | 5 | £2,031 |
| COFFEE | 5 | £1,542 |
| SUGAR | 1 | £695 |
| COCOA | 3 | £557 |
| COPPER | 1 | £321 |
| WHEAT | 2 | £14 |
| NATGAS | 2 | −£1,033 |

---

### Coinflip Casey — +7.33% (£53,665)

**33 trades** · 13W / 20L · avg hold 4.3d · max drawdown -3.28%.

#### Every trade

| # | Day in | Day out | Hold | Commodity | Dir | Entry | Exit | Notional | Return | P&L |
|---:|---:|---:|---:|---|:--|---:|---:|---:|---:|---:|
| 1 | 1 | 3 | 2d | COCOA | long | 2442.07 | 2337.80 | £9,754 | -4.27% | −£421 |
| 2 | 0 | 5 | 5d | SOYBEAN | long | 1369.25 | 1328.78 | £29,653 | -2.96% | −£891 |
| 3 | 10 | 12 | 2d | BRENT | long | 93.96 | 94.50 | £8,377 | +0.57% | £44 |
| 4 | 14 | 16 | 2d | GOLD | long | 1982.92 | 1983.77 | £3,757 | +0.04% | −£0 |
| 5 | 8 | 19 | 11d | CORN | short | 360.26 | 320.09 | £13,346 | +11.15% | £1,482 |
| 6 | 16 | 20 | 4d | SUGAR | long | 0.17 | 0.17 | £4,202 | +1.52% | £62 |
| 7 | 4 | 21 | 17d | WHEAT | short | 531.44 | 493.83 | £8,621 | +7.08% | £606 |
| 8 | 13 | 21 | 8d | COFFEE | short | 115.09 | 117.99 | £9,212 | -2.52% | −£237 |
| 9 | 20 | 21 | 1d | COPPER | long | 8996.35 | 9066.11 | £25,819 | +0.78% | £187 |
| 10 | 22 | 23 | 1d | SILVER | long | 24.57 | 24.21 | £8,103 | -1.46% | −£122 |
| 11 | 21 | 25 | 4d | NATGAS | short | 3.49 | 3.60 | £26,688 | -3.18% | −£861 |
| 12 | 28 | 30 | 2d | COCOA | long | 2174.19 | 2140.20 | £3,586 | -1.56% | −£58 |
| 13 | 24 | 31 | 7d | WHEAT | short | 502.42 | 494.88 | £18,150 | +1.50% | £263 |
| 14 | 27 | 34 | 7d | GOLD | long | 2046.04 | 2017.70 | £24,905 | -1.39% | −£357 |
| 15 | 32 | 36 | 4d | NATGAS | short | 3.94 | 3.93 | £10,480 | +0.24% | £20 |
| 16 | 35 | 36 | 1d | GOLD | short | 2045.32 | 2045.93 | £8,512 | -0.03% | −£7 |
| 17 | 31 | 37 | 6d | SOYBEAN | short | 1297.57 | 1270.35 | £10,593 | +2.10% | £217 |
| 18 | 37 | 38 | 1d | COPPER | long | 9361.32 | 9449.34 | £9,214 | +0.94% | £82 |
| 19 | 36 | 39 | 3d | WHEAT | long | 501.68 | 493.63 | £28,647 | -1.60% | −£474 |
| 20 | 38 | 39 | 1d | GOLD | long | 2042.11 | 2042.99 | £14,862 | +0.04% | −£1 |
| 21 | 41 | 42 | 1d | WHEAT | short | 493.87 | 496.01 | £4,041 | -0.43% | −£20 |
| 22 | 39 | 44 | 5d | COFFEE | short | 94.96 | 87.71 | £37,975 | +7.63% | £2,879 |
| 23 | 40 | 45 | 5d | CORN | short | 277.17 | 260.63 | £2,553 | +5.97% | £151 |
| 24 | 43 | 45 | 2d | SOYBEAN | long | 1219.37 | 1237.66 | £2,204 | +1.50% | £32 |
| 25 | 46 | 49 | 3d | SOYBEAN | short | 1216.41 | 1218.55 | £24,276 | -0.18% | −£55 |
| 26 | 47 | 49 | 2d | SILVER | long | 25.59 | 25.29 | £16,538 | -1.15% | −£199 |
| 27 | 52 | 55 | 3d | COFFEE | long | 79.14 | 76.58 | £3,539 | -3.23% | −£116 |
| 28 | 50 | 57 | 7d | COCOA | long | 2195.84 | 2183.95 | £10,886 | -0.54% | −£64 |
| 29 | 49 | 58 | 9d | NATGAS | short | 4.22 | 3.82 | £26,002 | +9.63% | £2,491 |
| 30 | 48 | 59 | 11d | CORN | long | 264.14 | 240.48 | £5,898 | -8.96% | −£531 |
| 31 | 56 | 59 | 3d | COPPER | short | 9217.34 | 9316.88 | £2,137 | -1.08% | −£24 |
| 32 | 57 | 59 | 2d | CRUDE | long | 81.89 | 80.84 | £13,759 | -1.28% | −£184 |
| 33 | 59 | 59 | 0d | NATGAS | long | 3.73 | 3.73 | £15,383 | +0.00% | −£8 |

**Best trade:** SHORT COFFEE day 39 → 44 (5d). Entered 94.96, exited 87.71 — +7.63% on a £37,975 stake → **£2,879**.

**Worst trade:** LONG SOYBEAN day 0 → 5 (5d). Entered 1369.25, exited 1328.78 — -2.96% on a £29,653 stake → **−£891**.

#### Commodity P&L breakdown

| Commodity | Trades | Cumulative P&L |
|---|---:|---:|
| COFFEE | 3 | £2,525 |
| NATGAS | 4 | £1,643 |
| CORN | 3 | £1,101 |
| WHEAT | 4 | £376 |
| COPPER | 3 | £245 |
| SUGAR | 1 | £62 |
| BRENT | 1 | £44 |
| CRUDE | 1 | −£184 |
| SILVER | 2 | −£321 |
| GOLD | 4 | −£366 |
| COCOA | 3 | −£544 |
| SOYBEAN | 4 | −£697 |

---

### Aggressive Annie — +4.31% (£52,157)

**6 trades** · 3W / 3L · avg hold 9d · max drawdown -10.45%.

#### Every trade

| # | Day in | Day out | Hold | Commodity | Dir | Entry | Exit | Notional | Return | P&L |
|---:|---:|---:|---:|---|:--|---:|---:|---:|---:|---:|
| 1 | 0 | 4 | 4d | COCOA | short | 2456.68 | 2283.98 | £47,500 | +7.03% | £3,315 |
| 2 | 5 | 11 | 6d | COCOA | short | 2227.49 | 2112.95 | £50,627 | +5.14% | £2,578 |
| 3 | 12 | 32 | 20d | SILVER | long | 24.59 | 24.50 | £53,052 | -0.33% | −£202 |
| 4 | 33 | 42 | 9d | NATGAS | long | 4.06 | 4.26 | £52,835 | +5.13% | £2,684 |
| 5 | 43 | 55 | 12d | NATGAS | long | 4.29 | 3.90 | £55,360 | -9.14% | −£5,087 |
| 6 | 56 | 59 | 3d | COFFEE | short | 77.31 | 78.77 | £50,501 | -1.88% | −£977 |

**Best trade:** SHORT COCOA day 0 → 4 (4d). Entered 2456.68, exited 2283.98 — +7.03% on a £47,500 stake → **£3,315**.

**Worst trade:** LONG NATGAS day 43 → 55 (12d). Entered 4.29, exited 3.90 — -9.14% on a £55,360 stake → **−£5,087**.

#### Commodity P&L breakdown

| Commodity | Trades | Cumulative P&L |
|---|---:|---:|
| COCOA | 2 | £5,893 |
| SILVER | 1 | −£202 |
| COFFEE | 1 | −£977 |
| NATGAS | 2 | −£2,402 |

---

### Contrarian Coco — -27.77% (£36,115)

**22 trades** · 3W / 19L · avg hold 6.9d · max drawdown -27.77%.

#### Every trade

| # | Day in | Day out | Hold | Commodity | Dir | Entry | Exit | Notional | Return | P&L |
|---:|---:|---:|---:|---|:--|---:|---:|---:|---:|---:|
| 1 | 0 | 4 | 4d | COCOA | long | 2456.68 | 2283.98 | £25,000 | -7.03% | −£1,770 |
| 2 | 4 | 8 | 4d | COFFEE | long | 126.26 | 117.91 | £17,859 | -6.61% | −£1,189 |
| 3 | 2 | 9 | 7d | CORN | long | 377.30 | 354.54 | £12,494 | -6.03% | −£760 |
| 4 | 6 | 13 | 7d | COCOA | long | 2227.82 | 2085.41 | £8,925 | -6.39% | −£575 |
| 5 | 8 | 16 | 8d | NATGAS | short | 3.49 | 3.32 | £12,795 | +4.93% | £624 |
| 6 | 10 | 22 | 12d | COFFEE | long | 117.71 | 113.70 | £12,261 | -3.40% | −£423 |
| 7 | 16 | 23 | 7d | SILVER | short | 25.28 | 24.21 | £11,858 | +4.20% | £492 |
| 8 | 22 | 25 | 3d | CORN | long | 314.19 | 294.76 | £11,845 | -6.18% | −£739 |
| 9 | 14 | 26 | 12d | SUGAR | long | 0.17 | 0.16 | £10,303 | -5.52% | −£574 |
| 10 | 26 | 31 | 5d | NATGAS | short | 3.58 | 3.97 | £16,462 | -10.72% | −£1,773 |
| 11 | 24 | 32 | 8d | COFFEE | long | 111.09 | 102.74 | £12,095 | -7.52% | −£915 |
| 12 | 28 | 39 | 11d | CORN | long | 290.54 | 271.03 | £8,227 | -6.72% | −£557 |
| 13 | 34 | 40 | 6d | COFFEE | long | 98.84 | 92.77 | £8,519 | -6.14% | −£527 |
| 14 | 32 | 41 | 9d | NATGAS | short | 3.94 | 4.19 | £17,046 | -6.41% | −£1,101 |
| 15 | 42 | 45 | 3d | COFFEE | long | 90.48 | 84.85 | £14,013 | -6.22% | −£879 |
| 16 | 40 | 46 | 6d | SUGAR | long | 0.14 | 0.13 | £12,088 | -6.18% | −£754 |
| 17 | 46 | 50 | 4d | COFFEE | long | 86.60 | 79.31 | £15,734 | -8.42% | −£1,333 |
| 18 | 44 | 52 | 8d | NATGAS | short | 4.22 | 3.99 | £7,003 | +5.57% | £387 |
| 19 | 50 | 58 | 8d | CORN | long | 259.30 | 238.40 | £11,130 | -8.06% | −£903 |
| 20 | 48 | 59 | 11d | WHEAT | long | 446.46 | 434.97 | £7,863 | -2.57% | −£206 |
| 21 | 52 | 59 | 7d | COFFEE | long | 79.14 | 78.77 | £9,257 | -0.48% | −£49 |
| 22 | 58 | 59 | 1d | NATGAS | long | 3.82 | 3.73 | £9,740 | -2.27% | −£226 |

**Best trade:** SHORT NATGAS day 8 → 16 (8d). Entered 3.49, exited 3.32 — +4.93% on a £12,795 stake → **£624**.

**Worst trade:** SHORT NATGAS day 26 → 31 (5d). Entered 3.58, exited 3.97 — -10.72% on a £16,462 stake → **−£1,773**.

#### Commodity P&L breakdown

| Commodity | Trades | Cumulative P&L |
|---|---:|---:|
| SILVER | 1 | £492 |
| WHEAT | 1 | −£206 |
| SUGAR | 2 | −£1,328 |
| NATGAS | 5 | −£2,088 |
| COCOA | 2 | −£2,345 |
| CORN | 4 | −£2,958 |
| COFFEE | 7 | −£5,316 |

---

## Cross-bot analysis

### Risk vs reward

| Bot | Return | Max DD | Return / |DD| |
|---|---:|---:|---:|
| Trend-rider Tomás | +25.11% | -6.77% | 3.71 |
| Conservative Carl | +8.05% | -1.61% | 5.00 |
| Coinflip Casey | +7.33% | -3.28% | 2.23 |
| Aggressive Annie | +4.31% | -10.45% | 0.41 |
| Contrarian Coco | -27.77% | -27.77% | -1.00 |

The **return ÷ |drawdown|** ratio is the closest thing to a Sharpe proxy from such a short window. A trader who finishes flat but never drew down meaningfully is more impressive than one who matches the same return after a 20% intra-period drawdown.

### Trade-count vs win-rate

| Bot | Trades | Win rate | Avg P&L per trade |
|---|---:|---:|---:|
| Trend-rider Tomás | 16 | 81% | £785 |
| Conservative Carl | 19 | 74% | £212 |
| Coinflip Casey | 33 | 39% | £111 |
| Aggressive Annie | 6 | 50% | £359 |
| Contrarian Coco | 22 | 14% | −£631 |

## Engine observations

1. **Trend-following beats fading.** The trend-rider's +25.11% vs the contrarian's -27.77% on the same market is the loudest signal in this run. The price engine's drift component (`driftForCommodity` in `prices.js`) plus the mean-reversion coefficient `c.mr` together produce price paths that trend on multi-day horizons before reverting — long enough for a 5d/20d SMA crossover to extract edge. Pure fading on the most-extended commodity is a recipe for catching falling knives that haven't reverted yet.

2. **Conservative sizing survives, aggressive sizing whipsaws.** Aggressive Annie opened 6 positions at near-100% size and hit a -10.45% drawdown. Conservative Carl opened 19 positions at 25% size, drew down -1.61%, and finished +8.05%. Position size dominates path-shape over a 60-day window — the player who can keep their risk in single-digit-percent drawdown per trade compounds gracefully.

3. **Random play makes money.** Coinflip Casey finished +7.33% with a 39% win rate. That's signal worth taking seriously: the market on this seed had enough underlying drift that random size + random direction averaged out positive over 60 days. The implication for game design: **a fresh player who is paying no attention will probably feel like they're winning**, which is a strong first-session experience but a weak skill signal. The mission system and the MD reactions need to do the work of telling the player whether their gains are luck or skill.

4. **Volatility per commodity is uneven.** Looking at `COMMODITIES` definitions: `vol` ranges from ~0.012 (gold) to ~0.034 (natgas, cocoa). In the simulator's window, the highest-return commodity was NATGAS (+23.15%) and the worst was COFFEE (-41.84%). The dispersion is real — a player who concentrates correctly can outperform; a player who diversifies dilutes both upside and downside.

5. **Forced position closes matter.** The 20-day hard-cap closes positions that have run too long without hitting a take-profit or stop-loss. Across all bots, 1 trades hit the hard cap, totalling −£202 P&L. That's the engine's natural maximum-hold safeguard; for a real career it would correspond to MD pressure / margin-call mechanics.

## Recommendations for the live Career experience

1. **Tutorial trade should be a trend trade.** Day-1 new players should be guided into a long position on whichever commodity has the strongest 10-day momentum at game start. The simulator shows trend-following has the highest expectation; biasing the first trade in that direction means the first close is more likely to be a green close (better retention).

2. **The Crisis Playbook should fire earlier for high-size traders.** Aggressive Annie's -10.45% drawdown crossed the existing CrisisPlaybook 15% threshold. That's the right trigger but the *messaging* could lean harder into "you sized too big" rather than the current generic "manage the drawdown" copy. Players sized at 100% notional + 1 commodity is a specific failure mode; the playbook can name it.

3. **Random play producing positive returns is a UX risk.** A new player who happens to coinflip their way to +7% in the first session may form the belief that the game is easy. Two ways to fix without nerfing the market: (a) the MD reactions can explicitly call out high-variance outcomes ("you got lucky on that one — your sizing wasn't connected to your conviction"), or (b) introduce a *skill-adjusted* equity display that shows what the trader would have made with proper sizing/timing, alongside actual equity. The friction is good — it pushes the player toward learning the mechanics rather than coasting on noise.

4. **The Conservative archetype is under-rewarded relative to its strategic clarity.** Conservative Carl had a beautiful equity curve — almost monotonic, max DD under 2% — but finished mid-pack. The game can lean into this by awarding a "Steady Hand" achievement / DNA-axis bonus when a player runs 10+ consecutive trades with <3% drawdown. Conservative play should *feel* validated even when it's not topping the absolute-return leaderboard.

5. **Volatility-adjusted scoring.** The current leaderboard is pure final-equity. A secondary "risk-adjusted" leaderboard (return ÷ max drawdown, or Sortino) would reward the play style this simulator says is most sustainable, and give skilled players a second axis to compete on once they've maxed the absolute-return axis.

## Reproducibility

- **Run the sim:** `node tools/sim/runBots.mjs`
- **Rebuild this report:** `node tools/sim/buildReport.mjs`
- **Seed:** 1729 (change `SEED` constant for a different market)
- **Bots are deterministic.** Each bot uses `mulberry32(0xBEEF ^ hash(botId))` so re-running with the same seed produces identical results.
- **Raw data:** `tools/sim/results.json` ({{ 5 bots, full day-by-day equity + every trade }})

*Report generated 2026-05-20 from real engine modules.*
