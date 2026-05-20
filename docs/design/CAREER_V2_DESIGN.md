# Career Mode v2 — Cohort, Firm, City

*A complete redesign of COmodex's single-player career arc. Replaces absolute stat thresholds with relative cohort competition, replaces the 30-commodity surface with firm specialisation, and gives cities real mechanical weight. The goal: a 12–15 game-year journey that feels like a real trading career rather than an RPG progression bar.*

**Owner:** open. **Status:** design proposal, not yet implementation-spec'd.
**Replaces:** the absolute-threshold ladder in `src/engine/ranks.js`.
**Preserves:** all 24 shipped Career features (they all still fit; this doc shows how).

---

## 1. The vision

### What Career mode IS

A 12–15 game-year journey from Summer Intern to Partner at a commodity trading firm. The player is **one trader in a named cohort of 5–6 others**, all competing for the same finite number of seats above them. Every promotion is decided by **relative performance against that cohort**, not by hitting an absolute stat threshold. Every firm **specialises** in a small basket of commodities. Every city has its own **regulator, market hours, event calendar, and risk personality**.

### The metaphor

Football promotion-relegation, not RPG levelling. You're playing for the title against named opponents in your own dressing room. Some seasons you're in the top three and you get bumped up. Some seasons you slip and someone you trained with takes your seat. At the top of the pyramid there are fewer chairs and the music plays longer.

### The five-line pitch

1. **Cohort-relative promotion.** You don't promote by hitting numbers — you promote by being top-of-class in your firm this quarter, for enough consecutive quarters, with min tenure met, when a slot opens above you.
2. **Slot scarcity at the top.** Partner doesn't open up because you're good enough. Partner opens up because someone retires, dies, transfers, or gets fired — and you happen to be the most-promotable Senior the day it happens.
3. **Firm + city specialisation.** A London metals desk trades 6 metals — not 30 commodities. A Houston energy desk trades 5 energy products. The player's daily decision surface is small and legible; the 30-commodity universe stays alive for Online leagues and CommodTimes news context.
4. **A steepening curve.** Intern → Graduate takes a quarter. VP → Partner takes 5+ game-years and a retirement above you. The further you climb, the longer you have to be excellent before the next seat opens.
5. **Career mobility is real.** At Senior Trader+, you can transfer firms or cities — a stalled VP at a top-tier London firm can take the Senior seat at a Houston energy boutique and ride that to Partner. The career has *moves* in it, not just *levels*.

### What stays from the current build

All 24 Career features that shipped (F1–F24 in `docs/design/CAREER_DEEP_DESIGN.md`) are preserved and re-purposed. The Mentor's Notebook now reads cohort rank instead of stat counters. The Annual Gala awards cohort-leader-of-the-year. The Bloomberg Moment fires when you beat a named cohort rival's record. The Bankruptcy arc gets a sibling: the Manage-Out arc, which fires when you're bottom-of-cohort for too long. Nothing shipped is wasted.

### What changes

- The **promotion engine** (`src/engine/ranks.js`) replaces absolute thresholds with a cohort-position query.
- The **firm engine** (`src/data/firms.js`) gets a `commodityPool` per firm, plus a per-rank `cohortSize`.
- The **city data** (`src/data/cities.js`) gets a `regulator`, `marketHours`, `localEvents`, and `costOfLivingMultiplier`.
- The **Markets panel** filters by your firm's pool, not the full 30 commodities.
- The **Trading Floor sidebar** (already named-cohort visualisation) becomes the literal cohort leaderboard, with quarterly ranking and slot-status pinned.

---

## 2. The mechanical loops

Career runs on five nested loops. Each loop has its own pacing, its own rewards, and its own narrative weight.

### 2.1 Daily loop (already exists)

`Brief → Trade → News → Close → Wrap`. Player opens positions, market ticks, MD reacts, day ends. Stays exactly as shipped today.

**v2 addition:** the daily brief mentions your cohort. *"Sarah is +2.1% on the week and climbing. Marcus is flat. You're third by P&L."* Reads from the cohort engine, not the stat counters.

### 2.2 Weekly loop (already exists, expanded)

**Friday Cocktail** card (F9) already fires Friday EOD. v2 adds a **cohort delta line**: *"Up 1.8% this week — that put you back into the top three. Marcus is now bottom of the rail."*

### 2.3 Quarterly loop (new — the heart of v2)

Every 60 game-days, the firm publishes an **internal ranking** of every trader at every rank. This is the football "league table" — you see your position, who's above you, who slipped, who's at risk of being cut.

The quarterly ranking metric isn't raw equity — it's **risk-adjusted return**:

```
quarterly_score = (quarterly_return × 100) − (max_drawdown × 50) + (consistency_bonus × 10)
```

Where:
- `quarterly_return` — P&L on book size over the quarter
- `max_drawdown` — worst peak-to-trough over the quarter
- `consistency_bonus` — number of weeks within ±1σ of the cohort median (rewards being predictable)

This formula matters because **it stops "max-size everything" from automatically winning** — which was the failure mode the bot simulation showed under absolute-threshold promotion. A risk-adjusted score lets the Conservative Carl persona compete against the Aggressive Annie persona on merit, not on raw P&L.

**The quarterly review ceremony.** When the quarter closes, the player gets a one-screen cinematic: their rank in the cohort, the names above and below them, who got promoted, who got cut, and the MD's quick read on their quarter. This is the Annual Gala (F14) cousin — smaller, every 60 days, but emotionally loaded.

### 2.4 Annual loop (already exists, expanded)

**Annual Gala** (F14) becomes the cohort-aware Gala. Awards include:
- **Trader of the Year** — highest quarterly score across all four quarters this year
- **Steady Hand** — lowest max drawdown with positive return (rewards Carl-style play)
- **Comeback** — biggest improvement in cohort position year-over-year
- **Wooden Spoon** — bottom of cohort for 3+ quarters

The 10-K (F14 cousin, T14 in Tycoon) gets a cohort section: *"Your year-end position: 2nd of 6 Junior Traders. Sarah Park was promoted to Trader in Q3. Marcus Vance was managed out in Q4."*

### 2.5 Career loop (the slowest, most important)

Promotions are checked **every quarter** but only happen when ALL of:

1. You ranked in the eligible band for this rank (top N of cohort)
2. You've been in that band for the required consecutive quarters
3. Your minimum tenure in current rank is met
4. A slot is open above you (or slots are unlimited for low ranks)

When all four align, you get **The Call**: a cinematic where the MD walks you into a room with the partner and offers you the promotion. The MD names a specific moment from your career as the reason (Mentor's Notebook excerpt). The cohort member you "beat" appears in the cinematic as the person whose seat you're filling — they shake your hand, or they don't.

---

## 3. The new rank ladder

### 3.1 The ranks themselves

Same 8 ranks as today (the labels are good), but with new promotion mechanics:

| Tier | Rank | Cohort cut | Min tenure | Consistency | Slot model |
|---:|---|---|---:|---|---|
| 0 | **Summer Intern** | top 80% (4 of 5) | 1 quarter (60d) | — | Unlimited |
| 1 | **Graduate** | top 67% (4 of 6) | 1 year (252d) | 2 consecutive quarters in top half | Unlimited |
| 2 | **Analyst** | top 50% (3 of 6) | 1.5 years (378d) | 3 of last 4 quarters in top half | Unlimited |
| 3 | **Junior Trader** | top 33% (2 of 6) | 2 years (504d) | 4 of last 6 quarters in top half | Slotted: 6 per firm |
| 4 | **Trader** | top 33% (2 of 6) | 3 years (756d) | 5 of last 8 quarters in top half | Slotted: 5 per firm |
| 5 | **Senior Trader** | top 25% (1 of 4) | 4 years (1008d) | 6 of last 10 quarters in top half | Slotted: 4 per firm |
| 6 | **VP / Desk Lead** | top 20% (1 of 5) | 5 years (1260d) | 8 of last 12 quarters in top half | Slotted: 3 per firm |
| 7 | **Partner** | top 1 of 6+ | 6+ years | Sustained excellence + mentor sign-off | **Slot scarcity: 2 per firm, 1 opens every 2–4 years** |

**Total career timeline under v2:**
- Intern → Analyst: ~3 game-years (the cut)
- Analyst → Trader: ~5 game-years (the climb)
- Trader → VP: ~5 game-years (the ceiling)
- VP → Partner: 3–7 game-years (the wait)

Total: **13–18 game-years from Intern to Partner**. Matches real-world investment-banking timelines. The sim showed Carl made Partner in 7 game-years under the old system — that was 2× too fast.

### 3.2 Slot scarcity (the killer mechanic)

At Tier 3+ (Junior Trader and above), every firm has a **finite number of seats** at each rank. To promote into a rank, a seat has to *be open*.

Seats open via:
- **Promotion above** — when a Senior Trader makes VP, their Senior seat opens up
- **Manage-out** — bottom-of-cohort for 3+ quarters → fired, seat opens
- **Transfer** — that trader leaves for another firm/city → seat opens
- **Retirement** — partner retires → cascading promotions all the way down
- **Scandal / death** — rare, narrative-driven, opens a seat dramatically

**At Partner level**, scarcity is brutal. Each firm has 2 Partners. Partner seats open every 2–4 game-years on average. The player can be the absolute best Senior Trader in their firm for 5 consecutive years and still be waiting for a slot. This is the real top-of-banking experience, and Career mode currently completely skips it.

**Counter-balance for the player's sanity:** if you're stuck waiting for a Partner slot, the **firm transfer mechanic** opens — a smaller firm in your city, or your same firm in a different city, has a Partner seat open *now*. You take it, you're a Partner — but at a different firm, with smaller AUM, lower prestige, smaller bonus pool. The trade-off mirrors real banking: do you wait 4 more years at Goldman or take MD at a boutique tomorrow?

### 3.3 The "at risk" state

At every rank above Intern, sitting in the bottom 20% of your cohort for too long triggers the **Manage-Out** narrative:

- **3 quarters bottom 20%** → the MD has a conversation with you (Crisis Playbook v2)
- **5 quarters bottom 20%** → official performance improvement plan
- **7 quarters bottom 20%** → you're fired. Career ends, but the player can take a job at a smaller firm at one rank lower (managed-out arc, similar to current Bankruptcy arc F24)

This means the player who is dramatically underperforming gets **caught early** rather than bleeding silently for 2000 days like Contrarian Coco did in the simulator.

### 3.4 The four stats — what they become

The current `ret/risk/decision/knowledge` stats don't disappear. They become **inputs** to the quarterly score rather than the promotion gate itself:

- `ret` → multiplier on quarterly_return calculation
- `risk` → adjustment to max_drawdown penalty (high risk stat = lighter penalty for the same drawdown, "you've earned the trust")
- `decision` → consistency_bonus multiplier
- `knowledge` → unlocks tools that improve future quarters (research access, options trading, leverage)

Stats are still earned the same way (trading, missions, MD interactions). They're still visible in the player profile. But they're now **the lever you pull** to influence quarterly score, not the gate themselves. **The promotion gate is your cohort rank.**

---

## 4. Firms, cities, and specialisation

### 4.1 Firms specialise

Each firm gets a `commodityPool` of 4–8 commodities they trade. The player's Markets panel filters to this pool. The 30-commodity universe stays alive in CommodTimes (the player reads about copper squeezes even when their firm doesn't trade metals) and in Online leagues (cross-firm contests can span the full pool).

**Firm specialisation matrix — proposed:**

| City | Firm | Specialty | Culture | Prestige |
|---|---|---|---|---|
| **London** | Marlowe Capital | Metals (Au, Ag, Cu, Pt, Pd, Zn) | Institutional | Tier 1 |
| London | Hartwell & Co | Macro spread (CL, BZ, Au, Cu, NG) | Old guard | Tier 1 |
| London | Greycliff Partners | Quant — softs + grains | Quant | Tier 2 |
| London | Vortex Trading | Energy concentrated (CL, BZ, NG) | Cowboy | Tier 3 |
| **Geneva** | Glencroft Trading | Physical crude + refined | Old guard | Tier 1 |
| Geneva | Sterling Macro | Cross-asset macro | Cowboy | Tier 2 |
| Geneva | Vance Office | Family-office ags | Family Office | Tier 2 |
| **Houston** | Lone Star Energy | WTI + NatGas | Cowboy | Tier 1 |
| Houston | Brazos Capital | NatGas + heating oil | Cowboy | Tier 2 |
| Houston | Permian Partners | Crude + condensate | Cowboy | Tier 2 |
| **Singapore** | Raffles Commodities | Palm oil + iron ore | Institutional | Tier 1 |
| Singapore | Marina Bay Trading | APAC ags + soybean | Cowboy | Tier 2 |
| Singapore | Asia Pacific Refined | Fuel oil + jet | Quant | Tier 2 |
| **NY** | Quill Metals | COMEX gold + silver | Institutional | Tier 1 |
| NY | Hudson Grain | CBOT grains via NY desk | Cowboy | Tier 2 |
| NY | Liberty Energy | Crude + heating oil | Cowboy | Tier 2 |
| **Chicago** | Lakeshore Grain | Wheat + corn + soy | Old guard | Tier 1 |
| Chicago | Loop Commodities | Grain + livestock | Cowboy | Tier 3 |
| **Shanghai** | Pudong Metals | SHFE copper + zinc | Quant | Tier 2 |
| Shanghai | Bund Trading | Iron ore + soybean crush | Cowboy | Tier 2 |

20 firms across 7 cities. Each has 4–8 commodities. The player joining London at random gets randomly placed at one of the 4 London firms (or chooses, if they used the customise flow). Their daily Markets panel shows that firm's 4–8 commodities.

### 4.2 Why firm specialisation matters

Three concrete payoffs:

1. **The Markets panel goes from a wall of 30 to a focused dashboard of 6.** New player decision fatigue drops massively. The current confusion the user flagged ("so many commodity options it's overwhelming") solves itself.
2. **Career mobility becomes meaningful.** Switching firms means switching specialty. The player who built expertise in metals at Marlowe and transfers to Hartwell now has to learn macro spreads. The Mentor's Notebook adapts — "Your first crude trade was clumsy because you'd never traded energy. Took you 3 months to learn the shape of the curve."
3. **Cohort identity gets sharper.** Your cohort isn't "5 other Junior Traders somewhere." It's "the other 5 Junior Traders on the Marlowe metals desk in London." You know them, you compete against them, you might transfer to a competitor and trade against them.

### 4.3 Cities get real weight

Currently cities are cosmetic (World Clock chip, ambient lines). v2 makes them mechanical:

**Per-city properties:**

```js
{
  id: 'london', label: 'London',
  regulator: 'FCA',
  marketHours: { open: '07:00', close: '16:30', tz: 'Europe/London' },
  costOfLivingMultiplier: 1.4,    // affects effective salary
  prestige: 'tier1',
  localEvents: [
    'LME inventory release (weekly, Wednesdays)',
    'BoE policy minutes (8x/year)',
    'Brexit-era regulatory letter (rare, scripted)',
  ],
  firms: ['marlowe', 'hartwell', 'greycliff', 'vortex'],
}
```

**Time zone matters.** Your desk is open during your city's hours. News drops from your time zone hit hardest. A London trader sees European data first; a Houston trader catches the EIA inventory release at 10:30 EST. Other cities' news is "overnight news" — you wake up to it but you can't react during it.

**Regulator matters.** Different regulators have different attention spans for different mistakes. FCA is strict on conduct; SEC is strict on disclosure; FINMA is strict on physical commodity flows. The player's compliance arc is shaped by their city.

**Cost of living matters.** Your salary buys different amounts of life. London at 1.4× COL means your £52k Analyst salary feels like £37k of buying power. A transfer to Singapore at 1.0× might bump your effective compensation 30%. This isn't pedantic — it's a real factor in career-mobility decisions.

**Local events** become city-flavour shocks. Houston refinery fires affect Houston firms' energy positions hardest. London LME inventory releases affect London metals firms. The Bot Sim showed events fire across the whole market — that's still true for the underlying price engine, but **the narrative weight** of an event is amplified for the city it happens in. "A Houston refinery fire" headlines harder for a Houston trader than for a London trader who only read about it.

### 4.4 The transfer mechanic

At **Senior Trader+** (Tier 5), the player can request a transfer. Three forms:

- **Lateral within city** — same rank, different firm. Resets cohort. New specialty. Faster promotion path if your old firm was stuck.
- **Lateral across cities** — same rank, different city + different firm. Bigger reset (new market hours, new regulator, new everything). Bigger upside.
- **Promotion-to-Partner shortcut** — take a Partner seat at a Tier 2 or Tier 3 firm in a smaller city. You become Partner *now* but at a less prestigious firm with smaller AUM and bonus pool.

Transfers are gated:
- Need a positive Mentor's Notebook rating (you're a good hire)
- Need to be in the top half of your current cohort (otherwise nobody's hiring you)
- Need to negotiate (a small text-based negotiation scene — what salary, what book size, what's your specialty signing bonus)

---

## 5. The four narrative arcs

A 12–18 game-year career has four distinct phases. Each phase has its own content, decisions, and emotional shape. v2 lets each phase carry its own weight rather than treating the entire career as one undifferentiated grind.

### 5.1 Year 0–3: **The Cut** (Intern → Graduate → Analyst)

**Theme:** "Will they keep me?"

The first three years are about surviving. The promotions are mostly automatic (top 80% of cohort makes Graduate; top 67% makes Analyst) — but each promotion has to be *earned* by not being in the bottom rail. The cohort cuts at this stage are gentle (you mostly don't get fired in Year 1) but they're visible: the intern who didn't get the Graduate offer goes home. That's a story moment.

**Mechanics:**
- Cohort size: 5–6 traders
- Promotions: lenient (top 4 of 6 makes it)
- Tools: max 1 position at a time, max 5–10% size
- Trade volume: low (1 trade every 2–4 days)
- Mentor: present and patient — this is the rank where MDs teach you

**Content that fits:**
- F1 90-second first trade (intern day 1)
- F2 Day One Cinematic (intern day 1)
- F3 Live MD reactions (every close)
- F7 Personalised brief (daily)
- F11 Visual Trading Floor (you see the cohort visually)
- F12 City flair (you're learning your desk's personality)

**The Cut ends with:** the Analyst promotion cinematic. One of your cohort doesn't get the offer. They pack up, the MD walks them out, you watch from your desk.

### 5.2 Year 3–8: **The Climb** (Analyst → Junior Trader → Trader)

**Theme:** "I have a seat now — but I want a bigger one."

The middle phase is when slot scarcity first appears. There are only 6 Junior Trader seats per firm. Someone has to leave for you to promote. The promotions become *political*: you're not just performing, you're being seen, you're building relationships with the partners who'll eventually decide.

**Mechanics:**
- Cohort size: 5–6 traders
- Promotions: harder (top 33% — 2 of 6)
- Tools: 2–3 positions, 20–30% size, leverage unlocks
- Trade volume: moderate (1 trade per day)
- Mentor: less hand-holding; you're expected to figure it out
- Specialisation: you start owning a commodity (the desk's "copper guy" or "wheat girl")

**Content that fits:**
- F4 Career Memoir export (mid-career milestone)
- F5 Mentor's Notebook (mentor starts writing about your patterns)
- F6 Career Timeline Scrubber (you can replay the arc)
- F10 Crisis Playbook (your first real drawdown happens here)
- F13 Long-term Arc (the panel that hints at where you're heading)
- F14 Annual Gala (annual ceremony)
- F15 Research Arm (you commission research; it gives you edge)
- F17 Era-specific lore (era voice begins to colour your decisions)
- F19 Player-named markets (your "career-defining trade" might happen here)
- F20 What-If Replay (the cinematic replay of a big trade)

**The Climb ends with:** the Trader promotion. By now you've watched 2–3 cohort members get cut. You've watched 1–2 get promoted above you. You know who you're up against for VP.

### 5.3 Year 8–12: **The Ceiling** (Trader → Senior → VP)

**Theme:** "How high can I go?"

Senior and VP ranks are where the cohort funnel really narrows. Only 1 of 4 Seniors makes VP per cycle. You're now a mentor yourself (Protégé Hub, F22) — junior traders look to you. You're building **LP relationships** (the firm's clients have opinions about you). You're shaping firm strategy.

**Mechanics:**
- Cohort size: 4 Seniors, 3 VPs
- Promotions: cohort-leader-only (top 1 of 4 makes VP)
- Tools: 4–5 positions, 40–50% size, options + leverage
- Trade volume: high (2–3 trades per day, multi-leg structures)
- Politics: real. Who you mentor, who you befriend, who you compete with all matter.
- Specialisation: you ARE the desk's [commodity] person.

**Content that fits:**
- F8 Where Were You moments (these hit harder for senior traders)
- F9 Friday Cocktail (becomes a senior-trader ritual)
- F16 Personal Newsfeed (CommodTimes profiles named senior traders)
- F18 Legacy Trader Web (retired traders mention you in their interviews)
- F21 Bloomberg Moment (the annual CommodTimes profile fires when you're a Senior/VP doing notable things)
- F22 The Protégé (you mentor a Junior at this rank — the Protégé Hub UI)
- F23 Mental Health Texture (burnout fires here — the slot above is open and you're competing for it)

**The Ceiling ends with:** the VP promotion. Three of your former cohort are gone — managed out, transferred, fired. One is now your peer at the next firm over (a future rival). You're VP. There's one rank left.

### 5.4 Year 12–18: **The Wait** (VP → Partner)

**Theme:** "When will it be my turn?"

The Partner rank is the most existential. The seat doesn't open because you're good enough — it opens because the named Partner above you retires, dies, transfers, or gets caught in a scandal. You can be the absolute best VP in London for 5 years and still wait. You start checking the obituaries.

**Mechanics:**
- Cohort size: 2 Partners per firm
- Promotions: glacial. Slots open every 2–4 game-years on average.
- Tools: 6 positions, 60% size, full options + leverage
- Trade volume: moderate (you trade less; you spend more time in meetings, with LPs, with the next generation)
- The wait: the player needs *something to do* for the 3–7 years between making VP and making Partner. v2 fills it with:
  - **LP relationship arcs** — multi-year stories with named LPs (Maple Capital wants you to take over their account; the Vance Office is unhappy and might pull capital)
  - **Mentoring multiple juniors** — the Protégé Hub scales to 2–3 mentees
  - **Firm-strategy decisions** — the partners are now consulting you on hiring, on new commodities to add, on which junior to promote
  - **The transfer dilemma** — every 12 game-months, you get an offer. Smaller firm, Partner-now. Stay or go?

**Content that fits:**
- F24 Bankruptcy as story (lateral mechanic: at VP+, "bankruptcy" becomes "scandal that ends your career")
- F14 Annual Gala (the Gala has more weight; the partners are watching)
- All Online competitive features (a VP is the kind of player who joins leagues for prestige)

**The Wait ends with:** the Partner cinematic. The named Partner above you announces their retirement. The firm convenes. You and your peer VP are both candidates. The story of who gets it depends on your decade of decisions, your LP relationships, the protégés you mentored, the cohort members you treated well. This is the **Career Memoir** (F4) ceremony moment — the doc gets exported with your name on the partnership letter.

### 5.5 Post-Partner: **The Legacy** (already partially shipped)

Partner is terminal but the game continues. The player runs the desk, takes on the **First Scandal Arc** (T7 / SCANDAL_ARC), eventually faces the **Succession Crisis** (T15), publishes their final **10-K** (T14), and retires. The retirement triggers **Career Memoir export** (F4) at full ceremony, the player joins the **Legacy Trader Web** (F18) for the next generation's brief mentions, and a Hall of Fame entry gets engraved.

---

## 6. Engine signatures

### 6.1 Firm data — `src/data/firms.js`

```js
export const FIRMS = {
  marlowe: {
    id: 'marlowe',
    name: 'Marlowe Capital',
    cityId: 'london',
    culture: 'institutional',           // existing: cowboy | institutional | quant | family_office
    prestige: 1,                         // 1 = tier-1 (Goldman-equivalent), 3 = boutique
    commodityPool: ['GOLD', 'SILVER', 'COPPER', 'PLATINUM', 'PALLADIUM', 'ZINC'],
    cohortSize: {
      intern: 4, graduate: 5, analyst: 6,
      junior: 6, trader: 5, senior: 4,
      vp: 3, partner: 2,
    },
    foundedYear: 1987,
    accent: '#C8A84B',
    description: 'Refuses to take new LPs. Profiled in FT Weekend.',
  },
  // ... 19 more
}
```

### 6.2 Rank ladder — `src/engine/ranks.js`

```js
export const RANKS = [
  {
    id: 'intern', label: 'Summer Intern', tier: 0,
    promotion: {
      cohortBand: { topN: 4, ofN: 5 },           // top 4 of 5 promotes
      minTenureDays: 60,                          // 1 quarter
      consecutiveQuartersInBand: 1,
      slotted: false,                             // unlimited slots above
    },
    atRisk: { quartersAtBottom: null },           // no manage-out at intern
    book: { maxPositions: 1, maxSizePct: 5, options: false, leverage: 1 },
    salary: 22_000,
    promotionObjective: 'Complete the internship. Show up. Avoid mistakes.',
  },
  // ...
  {
    id: 'partner', label: 'Partner', tier: 7,
    promotion: {
      cohortBand: { topN: 1, ofN: 6 },            // top 1 of cohort
      minTenureDays: 1260,                        // 5 game-years as VP
      consecutiveQuartersInBand: 12,              // 3 years of sustained excellence
      slotted: true,
      slotsPerFirm: 2,                            // 2 partner seats per firm
      slotOpenRate: { meanGameMonths: 36 },       // a slot opens roughly every 3 years
    },
    atRisk: { quartersAtBottom: 8 },              // scandal arc fires before manage-out
    book: { maxPositions: 6, maxSizePct: 60, options: true, leverage: 5 },
    salary: 750_000,
    promotionObjective: 'Wait for a seat. Mentor. Build the firm.',
  },
]

export function evaluateRank(state) {
  // v2: read cohort position from state.cohort, not stat thresholds
  const cohort = state.cohort
  if (!cohort) return RANKS[0]
  // ... cohort-position logic
}
```

### 6.3 Cohort state — new

```js
// state.cohort
{
  firmId: 'marlowe',
  rankId: 'junior',
  members: [
    { id: 'me', name: '<player>', equity: 67_320, quartersInBand: 2 },
    { id: 'sarah_park', name: 'Sarah Park', equity: 71_900, quartersInBand: 4 },
    { id: 'marcus_vance', name: 'Marcus Vance', equity: 64_200, quartersInBand: 1 },
    { id: 'eleni_dimitriou', name: 'Eleni Dimitriou', equity: 59_400, quartersInBand: 0 },
    { id: 'priya_basu', name: 'Priya Basu', equity: 55_100, quartersInBand: 0 },
    { id: 'tom_chen', name: 'Tom Chen', equity: 52_800, quartersInBand: 0 },
  ],
  quarterlyScores: [
    // last 12 quarters of scores per member
  ],
  lastReviewQuarter: 27,
}
```

### 6.4 Cohort engine — new file `src/engine/cohort.js`

```js
export function initialiseCohort(firm, rank, playerEntry) { /* ... */ }
export function stepCohort(state, daysElapsed) { /* simulates cohort trading */ }
export function computeQuarterlyScores(cohort, quarter) { /* risk-adjusted */ }
export function rankCohort(scores) { /* returns sorted list */ }
export function checkPromotion(state) { /* the big one — returns true/false + meta */ }
export function checkManageOut(state) { /* returns true/false + reason */ }
export function openSlotAbove(state) { /* simulates seat opening (retirements etc.) */ }
```

Note: `src/state/store.jsx` already has `initialiseCohort` / `stepCohort` functions but they're used differently today. v2 either extends them or supersedes them with `src/engine/cohort.js`.

### 6.5 Firm transfer — extends `src/engine/firmEngine.js`

```js
export function requestTransfer(state, targetFirmId, targetRankId) {
  // Validates: cohort top-half, mentor approval, slot open at target
  // Returns: { accepted: bool, reason: string, offer: { salary, signingBonus, bookSize } }
}

export function acceptTransfer(state, offer) {
  // Mutates: cityId, firmId, rankId, cohort reset, mentor reset
  // Preserves: stats, mentor's notebook entries, hall-of-fame
}
```

---

## 7. UI implications

### 7.1 The new Markets panel

Currently shows all 30 commodities sortable by anything. v2 shows **only your firm's 6**, with each commodity getting more screen real estate. The other 24 commodities are visible in CommodTimes (read-only, "we don't trade that here").

### 7.2 The cohort sidebar (replaces / extends the existing Trading Floor)

Always-visible rail showing the 5 other named members of your cohort at your firm at your rank, with live equity, this-quarter score, and quartersInBand counter. Each member has an expand-on-click panel that shows their last 5 quarter scores, their personal style (cowboy / quant / steady), and any history they share with you ("you started together as interns" / "you've been ahead of them 6 of last 8 quarters").

Pinned at the top: **your rank slot status** — "You are #3 of 6 Junior Traders this quarter. Top 2 promote when a slot opens. 1 slot likely to open in Q4."

### 7.3 The quarterly review cinematic (new)

Every 60 game-days, a one-screen cinematic:
- This quarter's cohort ranking (1–6)
- Your year-to-date in the cohort
- Who got promoted, who got cut, who's at risk
- MD's one-paragraph read on you specifically (templated)
- "Next quarter starts tomorrow" button

This is the Friday Cocktail (F9) cousin — same emotional shape, larger weight, once per quarter.

### 7.4 The promotion cinematic (replaces the existing simple rank-up screen)

When promotion fires (cohort band + tenure + slot all align):
- Full-screen cinematic
- The MD walks you to the office
- The named cohort member you "beat" (or the person whose seat opens) gets a one-line mention ("Sarah took the Tier-1 seat at Hartwell; this is yours now")
- A page from the Mentor's Notebook (F5) is shown — a specific moment the MD remembers about your career
- Player taps to continue. New rank confirmed. Markets panel may reload if a tool unlocks.

### 7.5 The transfer screen (new)

Available from the Career menu at Senior+:
- List of open offers (3–5 firms with seats open at your rank, or at one rank lower at a higher-prestige firm)
- Each offer shows: salary, book size, specialty, prestige tier, cohort at target
- Negotiation step (small text scene)
- Accept / decline / save for later

---

## 8. Migration plan from v1

This is a meaningful change — it can't ship in one PR. Suggested order:

### Phase 1 — Firm specialisation only (~3 days)
- Add `commodityPool` to `src/data/firms.js` for all firms
- Filter the Markets panel by it (one-line change)
- Update CommodTimes to mark which articles are about your-firm vs other-firm commodities
- **Ship this first.** It immediately reduces decision fatigue without changing any core mechanics. The biggest single legibility win for the smallest engineering cost.

### Phase 2 — Cohort sidebar (read-only) (~5 days)
- Add `state.cohort` to the engine. Initialise it from `state.firmId + state.rankId` using a named-trader pool.
- Build the cohort sidebar UI showing 5 named peers + their live equity + quarter scores.
- **Don't gate promotion on cohort yet.** Just show it. Players see their position, the engine still uses old stat-threshold promotion.
- The cohort sidebar alone makes Career mode 50% more emotionally engaging — you can see who you're racing.

### Phase 3 — Quarterly review cinematic (~2 days)
- Compute quarterly scores. Render the cinematic every 60 days.
- Still doesn't gate promotion. Player just sees the ranking.

### Phase 4 — Cohort-gated promotion (~5 days)
- Replace `evaluateRank` in `src/engine/ranks.js` with the new cohort + tenure + slot logic.
- Add the manage-out arc.
- Add the slot scarcity simulation for Tier 3+.
- Add the new promotion cinematic.
- **This is the big behavioural change.** Existing saves migrate by initialising cohort from current rank.

### Phase 5 — City mechanics (~5 days)
- Add `regulator`, `marketHours`, `costOfLivingMultiplier`, `localEvents` to `src/data/cities.js`.
- Wire time-zone gates into news drops.
- Wire local events into the shock generator.
- Adjust effective-salary displays to account for COL.

### Phase 6 — Firm transfer (~3 days)
- Build the transfer UI at Senior+.
- Implement `requestTransfer` / `acceptTransfer` in `firmEngine.js`.
- Generate transfer offers periodically based on player's cohort position + mentor rating.

### Phase 7 — Partner-rank slot scarcity arcs (~5 days)
- Multi-year LP relationship arcs at VP rank.
- Named-partner retirement events (the slot-opening drama).
- The "take Partner now at a smaller firm" dilemma flow.

**Total estimated work: ~4 weeks of focused builder time.** All seven phases preserve every shipped Career feature; none of them are deletions, all of them are *re-purposings* of existing UI + engine into the new model.

---

## 9. What the bots would do under v2

Re-running the simulation under v2 promotion rules:

- **Conservative Carl** — still makes Partner, but in 12 game-years not 7. Risk-adjusted scoring rewards his low-drawdown play. Slot scarcity at the top adds 4 years to his timeline. Cohort competition means he had to actively beat Annie's quarterly score on a risk-adjusted basis (not just on absolute return) to stay top of cohort.

- **Aggressive Annie** — finally promotable past Trader. Her absolute P&L crushes the cohort scores, but her drawdowns ding her. She'd make VP around game-year 8. Whether she makes Partner depends on whether her style holds up at VP rank (where the cohort is smaller and the competition tougher).

- **Trend-rider Tomás** — similar profile to Annie. Makes Senior around year 6, VP around year 9, Partner around year 12 (if a slot opens). His consistent +25% returns translate to consistently high quarterly scores.

- **Coinflip Casey** — gets managed out at Junior Trader around year 3. The cohort system catches the noise of his strategy quickly: 3 quarters in the bottom 20% triggers the conversation; 7 quarters fires him. He'd take the manage-out path and end up at a Tier 3 firm at one rank lower, still trading but not at a major.

- **Contrarian Coco** — managed out at Graduate by year 1.5. No more 2,000-day silent bleed. The system catches her early. She'd get the manage-out arc, take a job at a smaller firm or in a different specialty, and either course-correct or wash out of finance entirely. **This is mercy.** It's the v1 system that was cruel by letting her bleed silently.

---

## 10. Open questions

Things that aren't decided in this doc that need a human call:

1. **Do cohort members ever come back?** When Sarah Park gets managed out of your firm at Junior level, does she reappear later at a competitor as a rival? (Suggestion: yes, this is the **Legacy Trader Web** F18 feature naturally applied — fired/transferred cohort members go into the rivals pool.)

2. **Bonus pool dynamics.** Real desks have an annual bonus pool that's distributed by cohort ranking. v2 doesn't explicitly model this. Should it? (Suggestion: yes, as a year-end ceremony alongside the Gala. Bonus = function of (rank-base × quarter-score × cohort-multiplier). Gives the player a concrete "your bonus this year was £X, Sarah's was £Y" moment.)

3. **Cross-firm promotion paths.** Can a Tier-2 Senior at Sterling Macro be poached directly into a Tier-1 VP seat at Marlowe? (Suggestion: yes but rare; this is the head-hunter mechanic, fires randomly with low probability when the player is top-of-cohort at a lower-prestige firm.)

4. **Burnout vs Plateau.** Today the burnout arc (F23) fires after consecutive low-energy days. Under v2, plateau (stuck at the same rank for too long) is a separate emotional state. Should plateau have its own arc? (Suggestion: yes, fires at 4+ years stuck at one rank, gives the player a choice: change firms, change cities, take a sabbatical, or accept the plateau.)

5. **Two-Partner-seats vs three.** The doc proposes 2 Partner seats per firm. This makes the wait for Partner very slow (3+ years on average). Three would feel more achievable. (Suggestion: 2 is dramatically tighter and creates the desired tension. If playtesting says it's too brutal, ease to 3.)

6. **Cohort persistence across saves.** Does Sarah Park exist forever in the player's universe, or is she generated fresh each Career save? (Suggestion: per-save generation, but with seed inheritance from `playerProfile` so the names feel consistent across the player's runs.)

7. **The "good but not promoted" exit.** If a player spends 8 years at VP without a slot opening, do they get a forced retirement? Or do they stay there forever? (Suggestion: at 8 years stuck at VP, a special offer fires — Partner at a smaller firm, OR a Senior position with materially more book size at a top-tier firm in a new city. The player chooses; the choice is the cinematic.)

---

## 11. The one-line summary

**Career v2 turns the absolute-threshold RPG ladder into a cohort-competition football pyramid, narrows the daily decision surface from 30 commodities to your firm's specialty 6, and makes cities mechanically meaningful — preserving every shipped Career feature while finally giving the late game (Senior → Partner) the existential weight it deserves.**

*This document supersedes the promotion ladder section of `docs/design/CAREER_DEEP_DESIGN.md`. The 24 shipped features in that bible are still in scope — this doc re-frames how they fit into a more cohesive whole.*
