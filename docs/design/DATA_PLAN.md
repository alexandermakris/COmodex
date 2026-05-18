# Data expansion plan

COmodex's depth scales with its data. The engine is rich (40+ modules);
the substrate it consumes is thin (5 commodities, 5 cities, ~10 NPCs).
This document lays out a concrete, build-ready plan for expanding each
data dimension.

These are *targets and lists*, not production code. Builders implement.

---

## 1. Commodities — target: 32

Today: CRUDE (WTI), NATGAS, GOLD, COPPER, WHEAT. Five.

Below is the full target list grouped by complex. Each commodity has
**volatility profile** (Low / Med / High), **seasonality strength**
(None / Mild / Strong), and **three key drivers** that the event engine
should weight when generating headlines.

### Energy (12)

| ID | Name | Vol | Season | Key drivers |
|----|------|-----|--------|-------------|
| CRUDE_WTI | WTI Crude (NYMEX) | Med | Mild | OPEC, US inventories, USD |
| CRUDE_BRENT | Brent Crude (ICE) | Med | Mild | OPEC, geopolitics, Asian demand |
| NATGAS_HH | Natural Gas (Henry Hub) | High | Strong | Weather, EIA storage, LNG exports |
| NATGAS_TTF | EU Natural Gas (TTF) | High | Strong | Russia, weather, storage levels |
| NATGAS_NBP | UK Natural Gas (NBP) | High | Strong | Norwegian flows, weather, LNG cargoes |
| GASOLINE | RBOB Gasoline | Med | Strong | Summer driving, refinery outages, crude |
| HEATING_OIL | Heating Oil | Med | Strong | Winter weather, distillate margins |
| COAL_API2 | API2 Coal | Med | Mild | China demand, freight, EU policy |
| URANIUM | Uranium U3O8 | High | None | Nuclear policy, supply contracts, Cameco |
| CARBON_EUA | EU ETS Carbon | High | None | EU policy, industrial output, weather |
| POWER_PJM | PJM West Power | High | Strong | Weather, gas prices, demand |
| JET_FUEL | Jet Fuel | Med | Mild | Air travel, distillates, geopolitics |

### Metals (11)

| ID | Name | Vol | Season | Key drivers |
|----|------|-----|--------|-------------|
| GOLD | Gold OTC | Low | None | USD, real yields, geopolitics |
| SILVER | Silver | Med | None | Gold ratio, industrial demand, ETF flows |
| PLATINUM | Platinum | Med | None | Auto-cat demand, SA supply, hydrogen |
| PALLADIUM | Palladium | High | None | Auto-cat demand, Russian supply, ICE decline |
| COPPER_LME | Copper (LME) | Med | Mild | China property, EV demand, USD |
| ALUMINIUM | Aluminium (LME) | Med | None | Energy prices, China, Russian sanctions |
| NICKEL | Nickel (LME) | High | None | Indonesian supply, EV batteries, Russia |
| ZINC | Zinc (LME) | Med | None | China construction, mine supply, USD |
| IRON_ORE | Iron Ore | High | None | China steel, Brazilian supply, USD |
| LITHIUM | Lithium Carbonate | High | None | EV demand, Chilean policy, battery tech |
| COBALT | Cobalt | High | None | DRC supply, EV demand, Glencore |

### Grains (5)

| ID | Name | Vol | Season | Key drivers |
|----|------|-----|--------|-------------|
| WHEAT_CBOT | Wheat (CBOT) | Med | Strong | Weather, Black Sea, USDA WASDE |
| WHEAT_KCBT | Wheat Kansas (HRW) | Med | Strong | US Plains drought, export demand |
| CORN | Corn | Med | Strong | US planting, ethanol, weather |
| SOYBEAN | Soybeans | Med | Strong | China demand, Brazil supply, weather |
| RICE | Rough Rice | High | Strong | Indian export bans, Asian demand |

### Softs (5)

| ID | Name | Vol | Season | Key drivers |
|----|------|-----|--------|-------------|
| COFFEE | Coffee (Arabica) | High | Strong | Brazilian frost, drought, Vietnam |
| COCOA | Cocoa | High | Strong | West African blight, weather, Ghana/Ivory Coast |
| SUGAR | Sugar (#11) | Med | Mild | Brazilian ethanol parity, India, weather |
| COTTON | Cotton | Med | Strong | US planting, China demand, weather |
| PALM_OIL | Palm Oil | Med | Mild | Indonesia/Malaysia policy, biodiesel mandates |

### Livestock (3)

| ID | Name | Vol | Season | Key drivers |
|----|------|-----|--------|-------------|
| LIVE_CATTLE | Live Cattle | Med | Mild | US herd, feed costs, exports |
| LEAN_HOGS | Lean Hogs | High | Mild | African swine fever, China imports, feed |
| MILK | Class III Milk | Med | Mild | Dairy herd, school season, exports |

**Total: 36 commodities.** Trim 4 in implementation if scope tightens
(prime candidates to cut: COAL_API2, JET_FUEL, ZINC, MILK).

**Sequencing:** Ship in waves of ~8. Wave 1 (the existing 5 + crude
Brent, EU gas, silver, copper, lithium) gets to 10. Wave 2 adds the
agri set (wheat KS, corn, soybeans, coffee, cocoa, sugar). Wave 3
finishes metals + energy. Wave 4 adds livestock + uranium + carbon.

---

## 2. Cities — target: 10

Today: London, Geneva, Singapore, Dubai, Houston. Five.

Add five more. Each city is a *world*, not a backdrop: a distinct
culture, a commodity focus, a recurring NPC cast, an event flavour.

### Existing five — minor flavour edits

- **London.** Old-school financial centre. MD: R. Hartwell (already).
  Focus: crude, gold. Vibe: clipped, conservative, regulator-shadowed.
- **Geneva.** Commodity-trading-house capital. MD: M. Voss. Focus:
  Brent, agri, physical. Vibe: precise, secretive, three-Michelin lunches.
- **Singapore.** Asian crude and gas hub. MD: L. Tan. Focus: natgas,
  copper, palm oil. Vibe: 7am to 11pm, phones never quiet.
- **Dubai.** Gulf money + sanctions arbitrage. MD: A. Al-Maktoum
  (rename pool). Focus: crude, gold, shipping. Vibe: hot, fast, half-legal.
- **Houston.** US energy heartland. MD: D. Lassiter. Focus: WTI,
  natgas, refining. Vibe: cowboy, gas-flare horizon, refinery skyline.

### New five — proposed

| City | Focus | MD vibe | Distinct hook |
|------|-------|---------|---------------|
| **Chicago** | Grains, ags, livestock | Midwest, plain-spoken | The agri trader's city; WASDE day matters |
| **New York** | Metals, macro, ETFs | Wall Street, hedge-fund-adjacent | Macro day-trading energy; "where the smart money lives" |
| **Shanghai** | Industrial metals (copper, iron, coal), rebar | Disciplined, opaque, party-aware | China property crisis lives or dies here |
| **São Paulo** | Soft commodities (coffee, sugar, soy), iron ore | Loud, warm, fast-talking | The grain belt's nerve centre; Real volatility = career risk |
| **Lagos** | West African crude, cocoa, FX risk | Hustle, ingenuity, Nigerian-English cadence | Half-legal, half-genius; the most dramatic backdrop on the map |

**Why these five.** Each unlocks a commodity complex that London/Geneva
can't serve credibly. Lagos is the choice over a safer pick (Frankfurt,
Tokyo) because it gives the world a *frontier* — and frontier-trading
stories are the genre's best content.

**City progression:** new cities unlock as the player ranks up. Intern
→ London. Graduate → unlocks Chicago (agri rotation). Analyst →
unlocks Geneva, New York. Junior → unlocks Singapore, Houston, São
Paulo. Trader → unlocks Shanghai. Senior → unlocks Dubai, Lagos.
Partner → all cities accessible.

---

## 3. NPC characters — target: 40

Today: Tom, Fiona, James, Sarah, Deirdre — five named characters,
roughly one per current city. Plus a few specific MDs.

Below is a target roster of 40 NPCs. Each is one of: **MD** (sets the
city's tone), **Desk colleague** (recurring relationship), **Broker**
(external, transactional), **Journalist** (gossip + intel),
**Mentor/legend** (deep memory). All have city homes; some travel.

### London (4)
- **R. Hartwell** — MD. *"Quiet money. Knows everyone. Reads three
  newspapers before 7am."*
- **Henry Pemberton** — Senior trader. *"Etonian. Genuinely brilliant.
  Spectacularly unreliable after 6pm."*
- **Aiko Tanaka-Reed** — Quant desk lead. *"Joined from Renaissance.
  Doesn't speak unless she has data."*
- **Sebastian Cole** — *Financial Times* commodities reporter.
  *"Always knows where the trade was. Never goes on record."*

### Geneva (4)
- **M. Voss** — MD. *"Clinical. Precise. Reads every memo. Forgives
  nothing."*
- **Pieter Klaussen** — Senior physical-oil trader. *"40 years on the
  desk. Has seen every cycle. Tells stories that turn out to be true."*
- **Camille Renard** — Compliance head. *"Knows where every body is
  buried. Files the paperwork anyway."*
- **Yannick Marchand** — Independent broker. *"Speaks five languages.
  Lies in four of them."*

### Singapore (4)
- **L. Tan** — MD. *"Relentless. Always on the phone to Asia.
  Decides on instinct. Wrong sometimes — never indecisive."*
- **Devraj Iyer** — LNG desk lead. *"Engineering brain in a trader's
  seat. Hates risk that isn't priced."*
- **Wei Chen** — Refining/cracks analyst. *"Mainland-trained. Knows the
  flows nobody talks about."*
- **Mei Chua** — Bloomberg journalist. *"Aggressive, fast, fair.
  Friends with everyone. Trusted by no one."*

### Dubai (4)
- **A. Al-Maktoum** — MD. *"Royal-adjacent. Polite. Dangerous to
  cross. Excellent at golf."*
- **Karim Habibi** — Sanctions-grey-area broker. *"Charming.
  Connected. Don't ask twice."*
- **Talia Rosen** — Israeli-Dubaian quant. *"Builds models nobody
  else can. Skis at weekends in St. Anton."*
- **Hassan Reza** — Gold trader. *"Old Tehran money. Trades only
  gold, only large size, only on Tuesdays."*

### Houston (4)
- **D. Lassiter** — MD. *"Texas oil-money. Talks slow. Trades fast.
  Owns a small ranch."*
- **Becky Walsh** — Crude options trader. *"Marine vet, second
  career. Best in the room at risk-reward."*
- **Carlos Ortega** — Refining specialist. *"Mexican-American.
  Knows every refinery's quirks."*
- **Jim Brennan** — *Reuters* energy correspondent. *"Drinks too
  much. Calls every shock 24 hours early."*

### Chicago (4)
- **Mary-Beth Halloran** — MD. *"Old CBOT family. Five generations
  on the floor. Wears boots to the office."*
- **Eli Goldstein** — Grains lead. *"Comes alive on WASDE day. Sleeps
  through Fed meetings."*
- **Sarah Henderson** — Livestock + soft commodities. *"Grew up on a
  farm. Knows what a drought feels like before the satellite does."*
- **Bart Reisman** — Pit-floor veteran turned consultant. *"Pre-electronic
  era. Tells you which trades have stopped, not just where prices are."*

### New York (4)
- **Ben Schreiber** — MD. *"Goldman alum. Brutal hours. Forgives no
  excuses. Pays the best comp in the world."*
- **Layla Khoury** — Macro PM. *"Ex-Fed researcher. Calls regime
  shifts six weeks before the FT writes about them."*
- **Marcus Vance** — Metals options trader. *"Trinidadian. Quiet. The
  desk's best after the third coffee."*
- **Eric Park** — *Bloomberg Markets* feature writer. *"Friendly,
  ambitious, will write you a profile in 48 hours if you give him a
  trade story."*

### Shanghai (4)
- **Zhang Wei** — MD. *"Party-adjacent. Cautious. Never says no
  outright. Says yes only when the deal is done."*
- **Yang Mei** — Iron ore + rebar specialist. *"Reads every steel-mill
  inventory report. Speaks to mill managers daily."*
- **Henry Liu** — Western-educated copper trader. *"Stanford MBA.
  Bridges Shanghai and London. Both sides distrust him slightly."*
- **Ling Chen** — Caixin journalist. *"Sharp. Brave. Has been visited
  by the regulator twice this year."*

### São Paulo (4)
- **Bruno Costa** — MD. *"Loud. Generous. Talks his book aggressively.
  Always right about half the time."*
- **Camila Souza** — Coffee + sugar specialist. *"Third-generation
  trader. Reads weather better than the weatherman."*
- **Pedro Almeida** — Soybean export broker. *"Connected to every
  Mato Grosso farm. Owns three of them."*
- **Renata Lima** — *Valor Econômico* commodities columnist. *"Glamour
  and bite. Writes the column everyone reads on Monday."*

### Lagos (4)
- **Chinedu Adebayo** — MD. *"Trained at Glencore. Returned home with
  capital. Now the most powerful trader in West Africa."*
- **Adaeze Okonkwo** — Crude flows + secondary cargoes. *"Knows every
  Niger Delta operator. Has survived three attempts to undermine her."*
- **Kingsley Eze** — FX + sanctions arbitrage. *"Brilliant. Slightly
  dangerous. Owns a Lagos nightclub on the side."*
- **Funmi Salami** — *Premium Times* business reporter. *"Hardest
  journalist on the continent. Calls every fact twice."*

**Total: 40 city-resident NPCs.** Across the 10 cities, 4 per city.

**Plus floating recurring NPCs (8):**
- **Sir Edmund Whitfield** — Retired London legend; mentor archetype;
  drops by Career like a guardian angel.
- **Tatiana Petrova** — Russian commodity baron; villain archetype;
  appears in news headlines; player can intersect.
- **Davide Marini** — Italian shipping magnate; physical-trading
  intermediary; appears in Geneva/Dubai.
- **Stefan Reinhart** — Bundesbank-ex-economist; macro NPC; surfaces
  in events.
- **Min Joon Park** — South Korean refiner; appears in Asian deals.
- **Nadia Klein** — Berlin-based green-fund manager; appears as the
  Era's voice in Green Transition runs.
- **Jasper Hollings** — *FT* Lex columnist; the in-game journalist
  whose Friday column moves prices.
- **Vivian Cross** — Society legend (recently retired) — appears in
  legacy-trader mechanics.

**Grand total: 48 named NPCs.** Above target, room to trim.

---

## 4. Historical scenarios — target: 18

Real market events that make great Career anecdotes and Competition
themes. Each one has an **educational hook**, a **dramatic hook**, and
a **difficulty rating** (1-5).

| # | Event | Year | Educational hook | Dramatic hook | Difficulty |
|---|-------|------|------------------|--------------|------------|
| 1 | Lehman week | 2008 | Cross-asset contagion | "Did you see it coming?" | 4 |
| 2 | Saudi-Russia oil war + COVID | Mar 2020 | Demand collapse vs supply war | Two-front shock | 5 |
| 3 | Nickel squeeze (LME suspend) | Mar 2022 | Short squeeze mechanics | Trading halted mid-move | 5 |
| 4 | Russia-Ukraine invasion | Feb 2022 | Geopolitical pricing | "The Friday before" | 4 |
| 5 | Saudi crude collapse | Nov 2014 | OPEC policy shift | The end of $100 oil | 3 |
| 6 | Saudi Aramco drone strike | Sep 2019 | Supply shock single event | One morning, 5% of world supply | 3 |
| 7 | Negative WTI prices | Apr 2020 | Storage capacity + settlement | The day oil cost less than nothing | 4 |
| 8 | Flash Crash | May 2010 | Microstructure / algo cascade | 20 minutes of chaos | 2 |
| 9 | Fukushima + LNG demand | Mar 2011 | Energy regime shift | Single Friday changes the gas market | 3 |
| 10 | China devaluation | Aug 2015 | EM contagion to commodities | Bear market begins | 3 |
| 11 | Texas freeze + natgas | Feb 2021 | Weather-driven blowout | ERCOT collapse, +400% in one session | 4 |
| 12 | Arab Spring | Dec 2010 - 2011 | Geopolitics → oil + grains | Tunisia → Egypt → Libya domino | 3 |
| 13 | Cobalt boom | 2017-2018 | EV demand-pull shock | The DRC supply chain comes online | 2 |
| 14 | Subprime contagion | Aug 2007 | Financial → commodity spillover | The first crack | 3 |
| 15 | Crimea annexation | Mar 2014 | Sanctions-driven repricing | The Russian premium begins | 3 |
| 16 | Trump tariff escalation | 2018 | Trade-war commodity impact | Soybean exports collapse | 3 |
| 17 | El Niño 2015-2016 | 2015-2016 | Weather → softs | Cocoa + sugar + coffee all bid | 2 |
| 18 | UK gilt crisis | Sep 2022 | Sovereign credibility shock | Gilts → sterling → commodities | 4 |

**Implementation note.** Each scenario needs real price data, period
headlines, and 5-8 day windows. Public-domain price data from FRED,
EIA, USDA. Headlines can be written in-period style without
copyrighted text.

---

## 5. News article templates — target: 100

The in-game `CommodTimes` newspaper needs ~100 distinct templates to
feel like a real paper. Each template has slots filled by the game
state (commodity, NPC name, event, magnitude).

Distribution:

- **Energy headlines (25):** OPEC, refinery, storage, weather,
  geopolitics, Iran/Russia/Saudi, deepwater, hurricanes.
- **Metals headlines (20):** LME stockpiles, China demand, supply
  shocks, EV demand, exchange specs, ETF flows.
- **Grains / softs headlines (15):** USDA WASDE, weather, Black Sea,
  China demand, harvest progress, frost/drought.
- **Macro/Fed headlines (15):** CPI prints, FOMC, ECB, BoE, USD
  index, yield-curve, bond auctions.
- **Geopolitical headlines (15):** sanctions, war risk, election
  surprises, central-bank credibility, sovereign defaults.
- **Society / desk headlines (10):** player profiles, NPC profiles,
  league round-ups, retirement profiles.

**Example template structure (writeable as data):**

```
{
  id: 'opec-surprise-cut',
  category: 'energy',
  weight: 1.2,
  headline: '{{producer}} announces surprise {{magnitude}} cut. Brent {{move}} pre-market.',
  body: '{{producer}}'s decision to {{action}} caught markets {{adverb}}. {{quote_from_npc}}. Traders had been expecting {{expectation}}.',
  slots: { producer: ['OPEC+', 'Saudi Arabia', 'OPEC'], magnitude: ['production', '1.5mbpd', '2mbpd'], move: ['+4%', '+7%', '+9%'], action: ['cut output', 'extend cuts'], adverb: ['off-guard', 'unprepared'], expectation: ['no change', 'a smaller cut'], quote_from_npc: ['{{npc}}-style quote'] }
}
```

The full 100 templates should live in `src/engine/newsTemplates/` —
one file per category, with each template testable in isolation.

**Build approach.** Write 30 templates in the first sprint (across
all 6 categories). Test the tone. Iterate. Then scale to 100 over a
month.

---

## 6. Achievements — target: 50 new

Roughly half should be common-but-satisfying, half rare-and-meaningful.
All should be earnable through play, not grinding.

### Trade quality (12)

1. **First Hundred** — Close a trade for +$100 profit. *(common)*
2. **Tenbagger** — Close a trade for +1000% on starting size. *(rare)*
3. **Perfect Setup** — Win on a thesis the engine graded "high
   conviction". *(med)*
4. **Read the Tape** — Win a contrarian trade against the cohort
   consensus. *(med)*
5. **The Patient Hand** — Hold a position 30+ days for a profit.
   *(med)*
6. **In and Out** — Win a trade with an intraday hold (closed same
   day). *(common)*
7. **Catch the Knife** — Buy within 5% of the absolute low of a
   shock event. *(rare)*
8. **The Top Tick** — Sell within 5% of the absolute high of a
   rally. *(rare)*
9. **The Forced Hand** — Profit on a position you opened on a
   mid-week event card. *(med)*
10. **Three in a Row** — Close 3 consecutive winning trades. *(common)*
11. **Ten in a Row** — Close 10 consecutive winning trades. *(rare)*
12. **The Re-buy** — Re-enter a position you stopped out on, and win.
    *(med)*

### Risk discipline (8)

13. **The Survivor** — Survive a 20%+ drawdown and recover to new
    high. *(med)*
14. **Never Margined** — Reach Senior Trader without a single margin
    call. *(rare)*
15. **The Iron Stop** — Honour 50 consecutive stop-losses without
    overriding. *(rare)*
16. **Cleared the Audit** — Complete 12 months without a compliance
    flag. *(med)*
17. **The Boring Quarter** — End a quarter with +5% returns and
    Sharpe > 2. *(med)*
18. **No Stop No Trade** — Use a stop-loss on every trade for 30
    days. *(common)*
19. **The Two-Percent Rule** — Never risk more than 2% on a single
    trade for 50 trades. *(rare)*
20. **MD-Limit Free** — Reach VP without breaching an MD position
    limit. *(rare)*

### Knowledge / mastery (7)

21. **Specialist** — Reach 80%+ mastery on a single commodity.
    *(med)*
22. **Generalist** — Reach 50%+ mastery on 8 commodities. *(med)*
23. **Polyglot** — Reach 60%+ mastery in three different cities.
    *(med)*
24. **The Regime Caller** — Correctly identify three regime shifts in
    a row via forecast quizzes. *(rare)*
25. **The Catalyst Reader** — Win 10 trades positioned ahead of
    scheduled events. *(med)*
26. **The Macro Whisperer** — Forecast 5 consecutive CPI surprises
    correctly. *(rare)*
27. **The Weather Trader** — Win 5 trades on weather catalysts.
    *(med)*

### Career milestones (10)

28. **The First Promotion** — Reach Graduate. *(common)*
29. **Made Senior** — Reach Senior Trader without bankruptcy. *(med)*
30. **Made Partner** — Reach Partner. *(rare)*
31. **Founder** — Found your own firm during a Career run. *(rare)*
32. **The Quiet Retirement** — Retire from a Career with $5m+ realized
    P&L. *(rare)*
33. **The Pyrrhic Win** — Reach Senior after at least one bankruptcy.
    *(rare)*
34. **The Quick Climb** — Reach Trader rank in under 100 days played.
    *(med)*
35. **The Cross-City Tour** — Play in all 10 cities across one Career.
    *(med)*
36. **The Era Scholar** — Complete a Career in all 6 Eras. *(rare,
    long-arc)*
37. **The Trading Legend** — Retire with at least one Career
    referenced by name in the in-game CommodTimes society page.
    *(rare)*

### Society / social (13)

38. **League Founder** — Create your first league. *(common)*
39. **Cup Defender** — Win a league. *(med)*
40. **The Streak** — Enter every Competition for 4 consecutive weeks.
    *(med)*
41. **The Top Finisher** — Place top 10% in a Competition. *(med)*
42. **The Comeback** — Worst-to-Top-Half in a single league season.
    *(rare)*
43. **The Iron Stomach** — Survive a 25%+ drawdown in a league and
    still finish top half. *(rare)*
44. **MVP of the Week** — Win the Power Rankings MVP three times in
    one season. *(rare)*
45. **The Recruiter** — Three friends join the platform via your
    invite link. *(med)*
46. **The Champion** — Win the Exeter Cup. *(legendary)*
47. **The Founding Member** — One of the first 100 society members.
    *(time-bound)*
48. **The Format Master** — Win at least one Competition of each
    format. *(rare)*
49. **The Public Voice** — Have a trade profile published in the
    in-game society page. *(med)*
50. **The Cross-Mode** — Reach Trader Tier "Senior" or above.
    *(med-rare)*

**Total: 50 new achievements.** Plus the existing set continues to
fire. Each new achievement should generate a shareable card on unlock.

---

## 7. Events / catalysts — target: 80

Distinct event templates the engine can pull from. Each event has a
trigger, a magnitude, a commodity impact set, and a 1-2 line news
flash.

### Macro & scheduled (15)
CPI print (US, EU, UK), FOMC decision, ECB decision, BoE decision,
Non-farm payrolls, PMI prints, retail sales, GDP, USDA WASDE, EIA
crude inventories, EIA natgas storage, OPEC monthly report, IEA
report, Aramco pricing, central-bank emergency meeting.

### Weather (15)
Atlantic hurricane formation, Gulf of Mexico landfall, US Plains
drought intensification, Brazilian frost, West African blight, Texas
freeze (ERCOT), European cold snap, summer heatwave / power demand,
La Niña / El Niño confirmation, monsoon arrival, monsoon failure,
Australian cattle weather event, hurricane in palm-oil regions,
mid-west tornado season, late frost.

### Geopolitical (20)
Strait of Hormuz incident, Suez disruption, Russia-Ukraine
flare-up, Israel-Iran flare-up, Korean peninsula tension, Taiwan
strait incident, Saudi domestic event, Venezuelan crisis, Nigerian
militancy / pipeline attack, Libyan unrest, Yemen / Houthi strike,
Iran nuclear deal news, Russia gas threat, OPEC+ surprise meeting,
sanctions package announcement, secondary sanctions news, Chinese
property contagion, Indian export ban (rice/wheat), Argentine
political shock, Indonesian export levy change.

### Corporate / supply-side (15)
Refinery fire, refinery turnaround announcement, deepwater rig
accident, LNG terminal outage, copper mine strike (Chile/Peru),
nickel mine flood (Indonesia), lithium permit dispute (Chile),
cobalt artisanal mining scandal, soybean export deal (Brazil-China),
shipping incident (specific commodity), Aramco IPO news, Glencore
M&A news, Trafigura legal news, BHP / Vale earnings shock, Tesla
EV demand guide.

### Financial / market structure (10)
Margin requirement change (LME / CME), ETF flow shock (gold,
copper), short-squeeze unwind, Bitcoin spillover (sentiment),
yield-curve inversion, dollar index breakout, EM currency
crisis, oil curve goes into backwardation / contango, China
strategic reserve build, sovereign-wealth-fund commodity move.

### Society / Career events (5)
Cohort member promoted, cohort member fired, your firm wins a
mandate, your MD breaks a position limit, *Bloomberg* profile request
for you.

**Total: 80 events.** Each is 5-15 lines of structured data. The full
set should live in `src/engine/eventTemplates/` grouped by category.

---

## Sequencing summary

If shipping in waves over a term:

- **Wave 1 (weeks 1-3):** Commodities to 10 (existing + Brent, EU
  gas, silver, copper LME, lithium); cities stay at 5; NPCs add 6
  (one new per city + 1 floating); events add 20 (focus macro +
  energy); news templates add 30; achievements add 15.
- **Wave 2 (weeks 4-6):** Commodities to 20 (add agri set, more
  metals); cities add Chicago + New York; NPCs add 8; events add
  20 (focus weather + corporate); news templates add 25; achievements
  add 15; ship 6 historical scenarios.
- **Wave 3 (weeks 7-9):** Commodities to 30; cities add Shanghai +
  São Paulo; NPCs add 8; events add 20; news templates add 25;
  achievements add 10; ship 6 more historical scenarios.
- **Wave 4 (weeks 10-12):** Commodities to 36; cities add Lagos
  (the most distinct, save the best for last); NPCs add 18 to
  complete the roster; events to 80; news templates to 100;
  achievements to 50; final 6 historical scenarios.

By end of term, the game has 7x more substrate than it has today.
The UI has not grown (deliberately). The engine has consumed all the
new data and gotten dramatically richer.

---

*This is a build plan, not a wish list. Each item here can be coded
by a builder from the lines above without further design input.*
