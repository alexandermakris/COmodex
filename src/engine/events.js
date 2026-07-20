// Event library. Scheduled events fire on known calendar days. Shock events fire
// probabilistically each day. Extreme events are rare and fire at most once.
//
// Each event has:
//   id, title, kind ('scheduled'|'shock'|'extreme'), category
//   headline(state)        -> string shown on interruption card
//   apply(state)           -> { varDelta, priceImpact, log, flags }
//   weight(state)?         -> probability weight for shocks (default 1)
//   fires(state)?          -> boolean for scheduled events (based on calendar)
//
// The apply() function returns modifications that are applied immediately to
// live variables and produce a short-lived price impact that the simulator
// folds into the next day's opening print.

import { clamp } from './prng.js'
import { eraCommodityWeight, itemMatchesEra } from '../data/eras.js'

const bump = (k, delta, min = -200, max = 200) => ({ [k]: { delta, min, max } })

// ---------- Scheduled events ----------

export const SCHEDULED_EVENTS = [
  {
    id: 'opec_meeting',
    title: 'OPEC Monthly Meeting',
    category: 'energy',
    fires: s => s.calendar.day === 15,
    hint: (s) => s.variables.opec < 80
      ? 'Compliance is slipping — a surprise cut is possible.'
      : s.variables.opec > 90
      ? 'Compliance already tight — market expects a hold.'
      : 'Mixed signals on compliance.',
    headline: () => 'OPEC Monthly Meeting Outcome',
    why: "OPEC (Organization of Petroleum Exporting Countries) is a cartel of oil-producing nations that sets production quotas for its members. When they agree to cut output, less crude reaches the market and prices rise; when they increase production or compliance falls apart, prices drop. Traders watch two things: the official quota decision and the compliance data — because member countries frequently cheat on quotas, the real impact depends on how strictly the cut is enforced.",
    apply: (s, rng) => {
      const compliance = s.variables.opec
      const r = rng()
      let outcome, varDelta = {}, priceImpact = {}, log
      if (compliance < 80 && r < 0.55) {
        outcome = 'Surprise deeper cut announced'
        varDelta = { opec: +6, geo: +0.5 }
        priceImpact = { CRUDE: 0.04 }
      } else if (compliance > 92 && r < 0.3) {
        outcome = 'Surprise increase — discipline breaks'
        varDelta = { opec: -8 }
        priceImpact = { CRUDE: -0.035 }
      } else {
        outcome = 'Hold — production quotas unchanged'
        varDelta = { opec: +1 }
        priceImpact = { CRUDE: -0.005 }
      }
      log = `OPEC: ${outcome}`
      return { varDelta, priceImpact, log }
    }
  },
  {
    id: 'eia_weekly',
    title: 'US EIA Weekly Inventory Report',
    category: 'energy',
    fires: s => s.calendar.dayOfWeek === 3, // Wed
    hint: (s) => s.variables.refinery > 89 ? 'High refinery runs — inventory likely drew.' : 'Refinery runs soft — build possible.',
    headline: () => 'EIA Weekly Inventory',
    why: "The US Energy Information Administration publishes weekly crude oil and product storage data every Wednesday morning. A larger-than-expected inventory draw — less oil in storage than analysts forecast — is bullish for crude because it signals strong demand or constrained supply. Traders react to the surprise versus consensus estimates, not the absolute level; a 3-million-barrel draw when the market expected 1 million will move the market far more than the same draw when fully anticipated.",
    apply: (s, rng) => {
      const expected = (s.variables.refinery - 87) * -0.5 // high refinery -> draw
      const actual = expected + (rng() - 0.5) * 4
      const surprise = actual - expected
      const varDelta = { eia: surprise * 0.7 }
      const priceImpact = { CRUDE: -surprise * 0.006 }
      return { varDelta, priceImpact, log: `EIA inventory: ${actual.toFixed(1)}m bbl` }
    }
  },
  {
    id: 'gas_storage_weekly',
    title: 'US EIA Weekly Gas Storage Report',
    category: 'energy',
    fires: s => s.calendar.dayOfWeek === 4, // Thu — the real report lands Thursday 10:30 ET
    hint: (s) => s.variables.hdd > 4 ? 'Cold week — a deep draw is likely.' : 'Mild weather — expect a routine injection.',
    headline: () => 'EIA Gas Storage Report',
    why: "The EIA publishes natural gas storage levels every Thursday. Storage is the market's shock absorber: gas demand swings wildly with weather, and the level of inventories versus the five-year average tells traders how much cushion exists before a cold snap becomes a crisis. A bigger-than-expected draw (or smaller injection) is bullish because it means the cushion is thinning faster than forecast. Henry Hub futures react within seconds of the print.",
    apply: (s, rng) => {
      const expected = (s.variables.hdd || 0) * -0.4  // cold week -> storage draws down
      const actual = expected + (rng() - 0.5) * 3
      const surprise = actual - expected
      const varDelta = { storage: surprise * 0.8 }
      const priceImpact = { NATGAS: -surprise * 0.007 }
      return { varDelta, priceImpact, log: `Gas storage ${actual >= 0 ? 'injection' : 'draw'}: ${Math.abs(actual).toFixed(1)} vs 5yr avg` }
    }
  },
  {
    id: 'boe_decision',
    title: 'Bank of England Rate Decision',
    category: 'macro',
    fires: s => s.calendar.day === 8 && s.calendar.month % 3 === 0,
    hint: () => 'BoE decision day — watch USD crosses.',
    headline: () => 'BoE Rate Decision',
    why: "The Bank of England sets UK interest rates, which directly affects the value of the British pound. A rate hike strengthens GBP against the dollar, which matters for commodity traders because most commodities are priced in USD — a weaker dollar makes those commodities cheaper for foreign buyers, often lifting prices. Traders position in currency markets ahead of the decision and watch the accompanying statement for forward guidance on the rate path.",
    apply: (s, rng) => {
      const move = rng() < 0.5 ? +0.25 : 0
      return {
        varDelta: { usd: -move * 1.4, realRate: move * 0.1 },
        priceImpact: { GOLD: -move * 0.006 },
        log: `BoE rate move: ${move > 0 ? '+25bps' : 'hold'}`
      }
    }
  },
  {
    id: 'fed_decision',
    title: 'Federal Reserve Decision',
    category: 'macro',
    fires: s => s.calendar.day === 22 && [1,3,4,6,7,9,10,12].includes(s.calendar.month + 1),
    hint: (s) => s.variables.inflation > 2.8 ? 'Inflation runs hot — hawkish risk.' : 'Inflation easing — dovish risk.',
    headline: () => 'FOMC Rate Decision',
    why: "The Federal Reserve's rate decisions are the single most important macro driver for commodity markets globally. Higher rates strengthen the US dollar and raise the opportunity cost of holding non-yielding assets like gold, pressuring prices; rate cuts do the opposite. Commodities priced in dollars become more expensive for buyers using other currencies when the dollar rises, dampening global demand across crude, copper, and agricultural markets simultaneously.",
    apply: (s, rng) => {
      const hawkish = s.variables.inflation > 2.8
      const move = hawkish ? (rng() < 0.7 ? +0.25 : 0) : (rng() < 0.5 ? -0.25 : 0)
      return {
        varDelta: { usd: move * 2.2, realRate: move * 0.2, risk: move * -8 },
        priceImpact: { GOLD: -move * 0.012, CRUDE: -move * 0.008, COPPER: -move * 0.008 },
        log: `FOMC: ${move > 0 ? '+25bps' : move < 0 ? '-25bps' : 'hold'}`
      }
    }
  },
  {
    id: 'china_pmi',
    title: 'China Manufacturing PMI Release',
    category: 'metals',
    fires: s => s.calendar.day === 1,
    hint: (s) => s.variables.pmi < 50 ? 'Expectations soft — miss possible.' : 'Recent strength — beat on the table.',
    headline: () => 'China PMI Release',
    why: "China's Manufacturing PMI (Purchasing Managers' Index) is a monthly survey of factory activity — a reading above 50 signals expansion, below 50 signals contraction. China consumes roughly half the world's copper and is a massive importer of crude oil and food, so its factory activity is a direct leading indicator for commodity demand. Traders use the PMI as an early signal: a strong beat will lift copper and crude prices immediately as markets price in higher future Chinese imports.",
    apply: (s, rng) => {
      const val = clamp(s.variables.pmi + (rng() - 0.5) * 1.4, 45, 55)
      const surprise = val - 50
      return {
        varDelta: { pmi: (val - s.variables.pmi) * 0.7, risk: surprise * 1.2 },
        priceImpact: { COPPER: surprise * 0.012, CRUDE: surprise * 0.005 },
        log: `China PMI: ${val.toFixed(1)}`
      }
    }
  },
  {
    id: 'blacksea_harvest',
    title: 'Black Sea Harvest Report',
    category: 'ags',
    fires: s => s.calendar.day === 20 && (s.calendar.month === 5 || s.calendar.month === 9),
    hint: () => 'Harvest report imminent — wheat volatility ahead.',
    headline: () => 'Black Sea Harvest Report',
    why: "Russia and Ukraine together account for about 25-30% of global wheat exports, making the Black Sea region the world's breadbasket. Seasonal harvest reports update yield estimates, directly setting the baseline for global wheat supply. A bumper harvest pushes prices down as more grain enters the market; a poor yield triggers sharp rallies as importing nations — particularly in the Middle East and North Africa — scramble to secure alternative supplies.",
    apply: (s, rng) => {
      const yld = 80 + rng() * 25
      const surprise = yld - 95
      return {
        varDelta: { harvest: surprise, foodAlert: -surprise * 0.05 },
        priceImpact: { WHEAT: -surprise * 0.006 },
        log: `Black Sea harvest yield index: ${yld.toFixed(0)}`
      }
    }
  }
]

// ---------- Shock events ----------

function e(id, title, category, headline, applyFn, weight = 1) {
  return { id, title, category, headline, apply: applyFn, weight }
}

export const SHOCK_EVENTS = [
  // Energy
  { ...e('pipeline_kz', 'Pipeline explosion in Kazakhstan', 'energy',
    'Kazakh crude pipeline ruptures — supply disruption',
    () => ({ varDelta: { geo: +1, freight: +2 }, priceImpact: { CRUDE: 0.025 }, log: 'Kazakh pipeline rupture' }), 0.6),
    why: "Kazakhstan's CPC (Caspian Pipeline Consortium) pipeline carries roughly 1.4 million barrels per day of crude to the Black Sea, making it one of the largest single export arteries in the world. A rupture or force majeure event at this chokepoint removes a meaningful chunk of Brent-grade supply almost instantly. Traders immediately bid up crude futures while freight rates spike as buyers scramble for alternative supply routes." },
  { ...e('refinery_tx', 'Refinery fire in Texas', 'energy',
    'Major Texas refinery offline — WTI tightens',
    () => ({ varDelta: { refinery: -3 }, priceImpact: { CRUDE: 0.02, NATGAS: 0.01 }, log: 'Texas refinery fire' }), 0.7),
    why: "Texas hosts the highest concentration of US refinery capacity along the Gulf Coast, processing crude into gasoline, diesel, and jet fuel. When a major refinery goes offline, it reduces demand for crude as feedstock in the short run — but can tighten finished-product markets (like gasoline) sharply. Traders watch for WTI crude-to-crack-spread dynamics: the crude price may initially dip on lower refinery demand, but product prices typically spike faster." },
  { ...e('lng_aus', 'LNG terminal closure in Australia', 'energy',
    'Asian gas spikes on Australian outage',
    () => ({ varDelta: { lng: -4 }, priceImpact: { NATGAS: 0.03 }, log: 'Australian LNG closure' }), 0.5),
    why: "Australia is the world's largest LNG exporter, supplying roughly 20% of global liquefied natural gas — much of it to Japan, South Korea, and China. An outage at a major terminal like Gorgon or Wheatstone removes a significant volume from the Asian spot market, where buyers have few short-notice alternatives. Asian spot LNG prices (the JKM benchmark) can move dramatically on supply news because buyers are often locked into long-term contracts and cannot easily pivot." },
  { ...e('hurricane_gom', 'Hurricane warning — Gulf of Mexico', 'energy',
    'Offshore production at risk — crude & gas spike',
    () => ({ varDelta: { geo: +0.5, freight: +2, refinery: -1.5 }, priceImpact: { CRUDE: 0.028, NATGAS: 0.035 }, log: 'GoM hurricane' }), 0.7),
    why: "Gulf of Mexico hurricanes force oil platforms and refineries to shut down preventively, removing US crude and natural gas production from the market within hours. The impact is sharp but typically short-lived — platforms usually restart within days to weeks after a storm passes. Traders position for the initial spike on supply fear, then fade the move as operators confirm restart timelines and pre-storm inventory builds cushion the actual disruption." },
  { ...e('hormuz_collision', 'Tanker collision — Strait of Hormuz', 'energy',
    'Freight spikes on Hormuz incident',
    () => ({ varDelta: { geo: +2, freight: +3 }, priceImpact: { CRUDE: 0.03 }, log: 'Hormuz collision' }), 0.4),
    why: "The Strait of Hormuz is the world's most critical oil chokepoint — around 20% of global petroleum supply, including one-third of all seaborne crude, passes through its 21-mile-wide navigation channel every day. Any incident that raises doubt about free passage sends crude prices and shipping insurance rates (war risk premiums) sharply higher. The market prices in tail risk: even a low probability of closure justifies a large risk premium given the volume at stake." },
  { ...e('shale_guidance', 'US shale producers raise output guidance', 'energy',
    'Shale outlook lifted — supply-side headwind',
    () => ({ varDelta: { refinery: +0.5, opec: -1 }, priceImpact: { CRUDE: -0.018 }, log: 'Shale output guidance' }), 0.7),
    why: "US shale producers (primarily in the Permian Basin) can respond to higher oil prices by ramping up drilling within months, unlike conventional oil that takes years to develop. When major shale operators raise production guidance, the market prices in future supply increases that will compete with OPEC barrels. This puts downward pressure on crude prices and directly undermines OPEC's ability to manage the market through quotas." },
  { ...e('norway_strike', 'Norwegian offshore strike announced', 'energy',
    'North Sea output hit',
    () => ({ varDelta: { geo: +0.4 }, priceImpact: { CRUDE: 0.018, NATGAS: 0.02 }, log: 'Norway strike' }), 0.4),
    why: "Norway is Western Europe's largest oil and gas producer, supplying a significant share of the UK and Continental Europe's natural gas through pipelines. Offshore worker strikes can shut platforms relatively quickly, reducing both Brent crude and European gas supply. European gas markets are particularly sensitive to Norwegian outages because the continent relies heavily on Norwegian pipeline flows, especially when LNG alternatives are constrained." },
  { ...e('iran_sanctions', 'Iran sanctions tightened', 'energy',
    'Iranian barrels squeezed from market',
    () => ({ varDelta: { geo: +1.5 }, priceImpact: { CRUDE: 0.026 }, log: 'Iran sanctions' }), 0.4),
    why: "Iran holds the world's fourth-largest proven oil reserves and can produce around 3-4 million barrels per day, but US sanctions restrict which countries can buy Iranian crude without facing penalties. When sanctions are tightened, Iranian oil is effectively removed from the international market, reducing global supply. The degree of enforcement matters most — when waivers exist or enforcement is lax, Iranian barrels continue flowing via shadow tankers; genuine enforcement tightens the market materially." },

  // Metals
  { ...e('chile_mine', 'Mine collapse in Chile', 'metals',
    'Chile copper output disrupted — 3 weeks minimum',
    () => ({ varDelta: { mineDisrupt: +8 }, priceImpact: { COPPER: 0.035 }, log: 'Chile mine collapse' }), 0.5),
    why: "Chile produces roughly 25% of the world's mined copper, and individual mines like Escondida can account for 5% of global supply on their own. A collapse or significant safety incident forces a shutdown for investigation, sometimes for weeks or months. Because copper supply is highly concentrated geographically, a single major disruption in Chile moves global LME prices significantly — traders immediately factor in the likely outage duration against current inventory levels at LME warehouses." },
  { ...e('indo_nickel', 'Indonesian nickel export ban', 'metals',
    'Copper substitution demand firms',
    () => ({ varDelta: {}, priceImpact: { COPPER: 0.015 }, log: 'Indonesian nickel ban' }), 0.4),
    why: "Indonesia holds the world's largest nickel reserves and its export restrictions (like the 2020 ore ban) have repeatedly shocked battery and stainless steel supply chains. When nickel supply is constrained, manufacturers may substitute towards copper in certain applications, or battery chemistry shifts create indirect demand signals. The event also signals broader resource nationalism risk across Southeast Asia, which raises supply-risk premiums across the base metals complex." },
  { ...e('pboc_gold', 'PBoC announces gold buying programme', 'metals',
    'Chinese central bank gold buying — demand surge',
    () => ({ varDelta: { cbBuying: +80 }, priceImpact: { GOLD: 0.02 }, log: 'PBoC gold buying' }), 0.4),
    why: "Central bank gold purchases are a structural demand driver — unlike speculative buying, central bank accumulation is persistent and driven by reserve diversification away from the US dollar. When China's PBoC (People's Bank of China) announces a formal buying programme, it signals both large sustained demand and a strategic intent to reduce dollar dependency. Traders interpret PBoC buying as a long-term bullish floor under gold, often triggering copycat buying from other EM central banks." },
  { ...e('cb_sale', 'Central bank gold sale rumour', 'metals',
    'Gold pressured on CB sale talk',
    () => ({ varDelta: { cbBuying: -60 }, priceImpact: { GOLD: -0.015 }, log: 'CB gold sale rumour' }), 0.5),
    why: "Central banks collectively hold roughly 35,000 tonnes of gold — around 17% of all gold ever mined. Rumours of coordinated sales can pressure prices sharply because the market anticipates a large additional supply overhang. The Washington Agreement on Gold (and its successors) was created specifically to manage this risk by capping annual central bank sales. Traders watch for any deviation from expected reserve levels or official statements signalling a shift in reserve policy." },
  { ...e('zambia_disrupt', 'Zambia copper rail disruption', 'metals',
    'African copper flows hit',
    () => ({ varDelta: { mineDisrupt: +3, freight: +1 }, priceImpact: { COPPER: 0.018 }, log: 'Zambia rail disruption' }), 0.5),
    why: "Zambia is Africa's second-largest copper producer and exports via rail through Tanzania and South Africa to ports, creating a single-point-of-failure logistics chain. Rail disruptions — from infrastructure failures, labour disputes, or political instability — delay shipments to LME-registered warehouses, reducing visible inventory and tightening the spot market. Traders watch African copper shipment data closely because regional disruptions can suddenly tighten the global concentrate market." },
  { ...e('india_gold', 'India hikes gold import duty', 'metals',
    'Retail demand signals weaken',
    () => ({ varDelta: {}, priceImpact: { GOLD: -0.01 }, log: 'India gold duty' }), 0.6),
    why: "India is the world's second-largest consumer of gold, driven by wedding demand and cultural saving traditions, importing around 700-900 tonnes annually. Import duties directly raise the domestic price premium over international levels, suppressing retail jewellery and investment demand. When India raises duties, global traders mark down near-term demand forecasts — particularly for physical delivery — which puts modest but real downward pressure on spot gold prices." },
  { ...e('peru_unrest', 'Peru civil unrest near mines', 'metals',
    'Copper supply risk',
    () => ({ varDelta: { mineDisrupt: +4, geo: +0.3 }, priceImpact: { COPPER: 0.022 }, log: 'Peru unrest' }), 0.5),
    why: "Peru is the world's second-largest copper producer, with major mines like Las Bambas and Antamina concentrated in regions with histories of community protests over land rights and environmental concerns. Civil unrest can block access roads, interrupt concentrate shipments, or force temporary shutdowns lasting weeks. Because community conflicts are difficult to resolve quickly, traders treat Peruvian disruptions as potentially persistent — unlike a weather event — and price in a larger risk premium." },

  // Agriculture
  { ...e('ukraine_drought', 'Drought declared in Ukraine', 'ags',
    'Wheat spikes on Ukrainian drought',
    () => ({ varDelta: { harvest: -5, foodAlert: +0.8 }, priceImpact: { WHEAT: 0.04 }, log: 'Ukraine drought' }), 0.5),
    why: "Ukraine is one of the world's top five wheat exporters, and its fertile Black Earth (Chernozem) region is a critical breadbasket for global grain markets. Drought during the growing season reduces crop yields below planted-area estimates, directly lowering exportable surplus. Wheat traders closely monitor rainfall data and Ukrainian Agricultural Ministry crop condition reports because a supply shortfall in Ukraine ripples immediately into global prices, especially for import-dependent Middle East and North African nations." },
  { ...e('argentina_tax', 'Argentine export tax announcement', 'ags',
    'Soy & grain flows disrupted',
    () => ({ varDelta: { freight: +1 }, priceImpact: { WHEAT: 0.02 }, log: 'Argentine export tax' }), 0.5),
    why: "Argentina is a top-three global exporter of wheat, soybeans, and corn, and the government frequently uses export taxes (retenciones) as a fiscal tool. Higher taxes make Argentine grain more expensive for foreign buyers and incentivise domestic producers to hold grain rather than sell — a phenomenon called 'soybean hoarding' that regularly disrupts global soy markets. Traders watch Argentine tax announcements closely because even the anticipation of new levies shifts sourcing patterns towards US and Brazilian origins." },
  { ...e('india_ban', 'Indian wheat export ban', 'ags',
    'Global wheat supply tightens',
    () => ({ varDelta: { foodAlert: +1 }, priceImpact: { WHEAT: 0.035 }, log: 'India wheat ban' }), 0.4),
    why: "India became a major wheat exporter when its 2022 crop was strong, but the government can flip to an export ban overnight when domestic food security concerns arise. Because India is a relatively new and unpredictable exporter, bans catch the market off guard and remove unexpected supply from a market that had already factored in Indian exports. The move is particularly bearish for importing countries that had been building relationships with Indian suppliers as an alternative to Black Sea sources." },
  { ...e('locust_africa', 'Locust outbreak in East Africa', 'ags',
    'Agricultural supply concern',
    () => ({ varDelta: { foodAlert: +0.6 }, priceImpact: { WHEAT: 0.015 }, log: 'Locust outbreak' }), 0.3),
    why: "Desert locust swarms can consume the equivalent of 35,000 people's daily food in a single day per square kilometre of swarm, devastating crops across East Africa and the Arabian Peninsula. While East Africa is not a major commercial wheat exporter, severe outbreaks raise global food security concerns and can push import-dependent nations to buy grain earlier and in larger volumes on international markets. The market primarily prices the demand-pull effect from affected nations rushing to build grain reserves." },
  { ...e('russia_quota', 'Russia introduces wheat export quota', 'ags',
    'Black Sea grain supply tightens',
    () => ({ varDelta: { blackSea: +2 }, priceImpact: { WHEAT: 0.028 }, log: 'Russian wheat quota' }), 0.5),
    why: "Russia is the world's largest wheat exporter, shipping around 40-45 million tonnes annually from Black Sea ports. Export quotas cap how much grain can leave the country within a given period, directly capping global supply availability. Quotas are typically introduced when Russian domestic prices rise uncomfortably — but the market effect is immediate because buyers who relied on Russian supply must now bid for alternatives from the EU, US, or Australia, pushing global benchmark prices higher." },
  { ...e('us_bumper', 'Bumper US wheat harvest report', 'ags',
    'Global supply eases',
    () => ({ varDelta: { harvest: +4 }, priceImpact: { WHEAT: -0.025 }, log: 'US bumper harvest' }), 0.5),
    why: "The USDA's weekly Crop Progress report and final production estimates for the US wheat harvest are closely watched supply benchmarks. A bumper crop increases US exportable surplus and signals that global supply is ample, pushing Chicago wheat futures lower. The US is particularly important in hard red winter wheat (HRW) — the benchmark for global pricing — so above-trend yields in Kansas and Oklahoma directly set the tone for global physical markets." },

  // Macro
  { ...e('usd_flash', 'US dollar flash crash', 'macro',
    'USD plunges — commodities spike',
    () => ({ varDelta: { usd: -3 }, priceImpact: { CRUDE: 0.02, GOLD: 0.018, COPPER: 0.018, WHEAT: 0.012 }, log: 'USD flash crash' }), 0.25),
    why: "Most commodities are priced globally in US dollars, so a sudden drop in the dollar's value makes those commodities cheaper for buyers using other currencies, stimulating demand and pushing dollar prices up. Flash crashes in the dollar can occur from algorithmic stop-loss cascades, unexpected Fed communication, or large sovereign FX interventions. Traders in commodity markets often run FX overlays specifically to hedge this dollar risk — or to exploit it when moves are sharp and temporary." },
  { ...e('em_crisis', 'Emerging market currency crisis', 'macro',
    'Risk-off — USD surges, commodities pressured',
    () => ({ varDelta: { usd: +3, risk: -18 }, priceImpact: { COPPER: -0.02, CRUDE: -0.015 }, log: 'EM currency crisis' }), 0.3),
    why: "Emerging market currency crises — like Turkey 2018, Argentina 2019, or broader EM contagion events — trigger a flight to safety into the US dollar and US Treasuries. As the dollar strengthens, commodity prices denominated in dollars become more expensive for EM buyers, directly reducing their purchasing power and demand. Copper is particularly vulnerable because EM economies (led by China) drive the majority of global copper consumption — risk-off EM sentiment is the quickest way to kill copper's demand outlook." },
  { ...e('ship_strike', 'Global shipping strike', 'macro',
    'Freight index spikes — all flows disrupted',
    () => ({ varDelta: { freight: +8 }, priceImpact: { WHEAT: 0.025, CRUDE: 0.015, COPPER: 0.012 }, log: 'Global shipping strike' }), 0.2),
    why: "Global seaborne trade carries around 80% of world commerce by volume, and a coordinated shipping strike can halt flows of every commodity simultaneously. Unlike a supply disruption that only affects one market, a shipping strike raises freight rates and delays all physical commodity deliveries at once, creating broad-based tightness across markets. Traders in agricultural markets are particularly exposed because grain cargoes are time-sensitive — delays can cause delivery default risks on futures contracts." },
  { ...e('pandemic_fear', 'Pandemic fear event', 'macro',
    'Demand destruction fears hit cyclicals',
    () => ({ varDelta: { pmi: -1.5, risk: -20 }, priceImpact: { CRUDE: -0.03, COPPER: -0.025 }, log: 'Pandemic fear' }), 0.15),
    why: "The COVID-19 pandemic demonstrated how quickly a demand shock can overwhelm commodity markets — WTI crude briefly traded negative in April 2020 as storage filled and demand collapsed. Pandemic fears trigger immediate risk-off selling in cyclical commodities (crude, copper) because traders anticipate sharp drops in industrial activity, travel, and global trade. Gold initially falls in the panic (as investors sell everything liquid), then recovers as investors price in monetary stimulus." },
  { ...e('eu_stimulus', 'EU announces industrial stimulus', 'macro',
    'Industrial metals bid',
    () => ({ varDelta: { infra: +4, risk: +6 }, priceImpact: { COPPER: 0.02 }, log: 'EU stimulus' }), 0.4),
    why: "Large EU infrastructure spending programmes — like the European Green Deal or post-pandemic recovery funds — create long-dated demand commitments for industrial metals, particularly copper (wiring, EV infrastructure) and aluminium (construction). Commodity markets price future demand, so an announcement of multi-year spending can lift prices immediately even if actual purchases are years away. Traders especially watch green energy buildout plans because the energy transition is uniquely copper-intensive compared to fossil fuel infrastructure." },
  { ...e('cold_snap', 'Arctic blast hits US Midwest', 'energy',
    'Heating demand surges — natural gas rockets',
    () => ({ varDelta: { hdd: +8, storage: -3 }, priceImpact: { NATGAS: 0.06 }, log: 'Arctic blast' }), 0.5),
    why: "Natural gas demand for home heating spikes dramatically during polar vortex events, drawing down storage inventories at rates that can significantly alter the storage deficit versus five-year averages. The Henry Hub gas price (the US benchmark) is extremely sensitive to HDD (Heating Degree Days) because gas storage must cover demand until the next injection season — if a cold snap draws storage below critical levels, prices can spike exponentially as utilities scramble for spot supply. The 2021 Texas freeze showed how a single weather event can cause historic price spikes." },
  { ...e('mild_winter', 'Mild winter forecast revised', 'energy',
    'Heating demand collapses',
    () => ({ varDelta: { hdd: -6, storage: +3 }, priceImpact: { NATGAS: -0.04 }, log: 'Mild winter forecast' }), 0.5),
    why: "Natural gas prices are highly seasonal — winter heating demand typically sets the price floor, and mild weather forecasts remove the 'cold risk' premium from the market. When the Climate Prediction Center revises winter outlooks towards above-normal temperatures, traders immediately sell gas futures because storage withdrawals will be lower, leaving a larger cushion heading into spring injection season. A well-supplied entry into injection season pushes summer and forward prices lower in a cascading curve flattening." },
  { ...e('china_stim', 'Chinese stimulus package leaked', 'metals',
    'Copper firms on China support',
    () => ({ varDelta: { pmi: +1, infra: +3, risk: +4 }, priceImpact: { COPPER: 0.025 }, log: 'Chinese stimulus leak' }), 0.4),
    why: "China's government uses infrastructure spending as a primary economic stimulus tool — every major Chinese stimulus package involves railways, power grids, and urban development, all of which are copper-intensive. A leaked stimulus package triggers a sharp copper rally because it signals a direct injection of demand into the metal's most important end-use market. The effect is amplified on the Shanghai Futures Exchange (SHFE) where Chinese domestic speculators trade and the market is open while Western traders sleep." },
  { ...e('cyber_grid', 'Cyberattack on European grid', 'energy',
    'Power grid scare — gas demand firms',
    () => ({ varDelta: { geo: +0.8 }, priceImpact: { NATGAS: 0.025 }, log: 'Grid cyberattack' }), 0.3),
    why: "European electricity grids increasingly depend on natural gas as the dispatchable backup for intermittent renewables, so a cyberattack threatening grid stability raises gas demand expectations as utilities move to ensure they have flexible backup capacity. Energy security has become a critical geopolitical issue post-2022, and any grid vulnerability event raises both the geopolitical risk premium and the demand signal for gas as a reliability backstop. Traders also watch for spillover into EU carbon pricing (EUAs), which affects the economics of gas versus coal switching." },
  { ...e('venezuela_sanction', 'Venezuela sanctions eased', 'energy',
    'Additional barrels on offer',
    () => ({ varDelta: { opec: -1 }, priceImpact: { CRUDE: -0.015 }, log: 'Venezuela eased' }), 0.3),
    why: "Venezuela holds the world's largest proven oil reserves but US sanctions have suppressed its production from over 3 million b/d historically to under 700,000 b/d at peak sanctions. Easing sanctions — even partially via licences to specific buyers — signals additional supply returning to the market, which weighs on crude prices. The market discount applied to Venezuelan heavy crude also matters: it can compete with Middle Eastern heavy grades and displace OPEC+ volumes in key Asian refinery markets." },
  { ...e('ev_boost', 'New EV mandates announced in EU', 'metals',
    'Long-dated copper demand outlook lifts',
    () => ({ varDelta: { ev: +2 }, priceImpact: { COPPER: 0.012 }, log: 'EV mandate' }), 0.4),
    why: "Electric vehicles use approximately 4x the copper of traditional internal combustion engine cars — in motors, batteries, charging infrastructure, and wiring. EU fleet electrification mandates create long-dated, policy-guaranteed demand growth that analysts incorporate into multi-year copper supply-demand models. Because new mine supply takes 10-15 years to develop, a structural demand increase that arrives before new mines come online is particularly bullish — the market prices the long-run deficit today." },
  { ...e('refiner_maintenance', 'US refinery maintenance extended', 'energy',
    'Near-term crude runs reduced',
    () => ({ varDelta: { refinery: -1.5 }, priceImpact: { CRUDE: -0.01 }, log: 'Refinery maintenance' }), 0.6),
    why: "US refineries schedule planned maintenance (turnarounds) in shoulder seasons — spring and autumn — when gasoline and heating oil demand is relatively low. When maintenance is extended beyond schedule, refinery throughput drops, temporarily reducing crude oil demand from processors. The near-term effect is slightly bearish for crude (less demand from refineries) but can be bullish for finished products like gasoline if product inventories are already tight heading into peak demand season." },
]

// ---------- Extreme events (rare, max once per playthrough) ----------

export const EXTREME_EVENTS = [
  {
    id: 'world_war',
    title: 'World War event',
    category: 'extreme',
    once: true,
    weightFn: (s) => s.flags.geoElevatedDays > 30 ? 0.012 : 0.0015,
    headline: () => 'GLOBAL CONFLICT — EMERGENCY BULLETIN',
    why: "A global conflict simultaneously disrupts supply chains, destroys demand for industrial commodities, and triggers massive safe-haven flows. Oil and wheat spike immediately on supply disruption fears; gold surges as investors flee to safety; copper drops because war collapses industrial activity and confidence. Over weeks, demand destruction from the economic contraction begins to outweigh the supply shock — experienced traders recognize this pattern and look to fade the initial commodity spikes once the chaos stabilises.",
    apply: () => ({
      varDelta: { geo: +13, blackSea: +8, freight: +40, risk: -80 },
      priceImpact: { GOLD: 0.08, CRUDE: 0.12, WHEAT: 0.15, COPPER: -0.05 },
      cascade: [
        { offset: 7, priceImpact: { CRUDE: -0.08 }, log: 'Demand destruction fears hit crude' },
        { offset: 14, priceImpact: { COPPER: -0.04 }, log: 'Industrial demand collapses' },
        { offset: 30, varDelta: { risk: +20 }, log: 'Initial risk-off partially retraces' }
      ],
      log: 'World War event: cascading impacts over 30 days'
    })
  },
  {
    id: 'bank_insolvency',
    title: 'Major bank insolvency',
    category: 'extreme',
    once: true,
    weightFn: () => 0.004,
    headline: () => 'Major bank announces insolvency',
    why: "A major bank insolvency triggers a systemic risk event — counterparties freeze lending and interbank credit markets seize up, as seen in the 2008 Lehman Brothers collapse. Commodities initially sell off as investors liquidate everything to meet margin calls and raise cash. Within days, gold typically recovers strongly as the safe-haven bid returns and central banks step in with emergency rate cuts and liquidity injections — the playbook from every financial crisis since 2008.",
    apply: () => ({
      varDelta: { risk: -40, usd: +3 },
      priceImpact: { CRUDE: -0.04, COPPER: -0.05, GOLD: -0.01 },
      cascade: [
        { offset: 2, priceImpact: { GOLD: 0.04 }, log: 'Safe-haven demand kicks in' },
        { offset: 14, varDelta: { risk: +10 }, log: 'Central bank intervention' }
      ],
      log: 'Bank insolvency — systemic risk event'
    })
  },
  {
    id: 'suez_closure',
    title: 'Suez Canal closure',
    category: 'extreme',
    once: true,
    weightFn: () => 0.003,
    headline: () => 'Suez Canal fully blocked',
    why: "The Suez Canal connects the Mediterranean to the Red Sea and carries about 12% of global trade and roughly 8-10% of seaborne crude oil. A blockage — as demonstrated by the Ever Given in March 2021 — forces tankers to reroute around the Cape of Good Hope, adding up to two weeks of voyage time and dramatically increasing freight costs. This creates a geographic supply squeeze: oil and grain physically cannot reach European buyers on schedule, pushing spot prices sharply higher while tanker day rates explode.",
    apply: () => ({
      varDelta: { freight: +30 },
      priceImpact: { CRUDE: 0.04, WHEAT: 0.03 },
      cascade: [
        { offset: 7, varDelta: { freight: -10 }, log: 'Partial reopening rumours' },
        { offset: 14, varDelta: { freight: -15 }, log: 'Full reopening' }
      ],
      log: 'Suez Canal closure'
    })
  },
  {
    id: 'chile_quake',
    title: 'Major earthquake — Chile',
    category: 'extreme',
    once: true,
    weightFn: () => 0.003,
    headline: () => 'Major earthquake strikes Chile',
    why: "Chile sits on the Pacific Ring of Fire and experiences frequent major earthquakes that can damage port infrastructure, rail lines, and concentrate pipelines critical for moving copper from mines to export terminals. A severe earthquake affecting Antofagasta or Valparaíso — Chile's main copper export ports — can take the country's entire copper export capacity offline for weeks. Given Chile's 25% share of global copper production, this is a true supply shock with no short-term substitute, and LME prices can move 5-10% on the initial announcement.",
    apply: () => ({
      varDelta: { mineDisrupt: +14 },
      priceImpact: { COPPER: 0.08 },
      log: 'Chile earthquake — copper supply shock'
    })
  },
  {
    id: 'me_quake',
    title: 'Major earthquake — Middle East',
    category: 'extreme',
    once: true,
    weightFn: () => 0.002,
    headline: () => 'Major earthquake in the Middle East',
    why: "A major earthquake in the oil-rich Middle East — near Saudi Arabia's Eastern Province, Iraq's Basra oil fields, or Iran's Khuzestan region — threatens the world's most concentrated oil production infrastructure. Beyond the physical damage, earthquakes in politically volatile regions can trigger a broader geopolitical risk premium as governments focus on disaster response rather than maintaining production operations. The crude market's immediate reaction prices the uncertainty: how much production is offline and for how long?",
    apply: () => ({
      varDelta: { geo: +5 },
      priceImpact: { CRUDE: 0.07 },
      log: 'Middle East quake — geopolitical premium spikes'
    })
  },
  {
    id: 'ukraine_quake',
    title: 'Major earthquake — Ukraine region',
    category: 'extreme',
    once: true,
    weightFn: () => 0.002,
    headline: () => 'Earthquake in Black Sea region',
    why: "A significant earthquake in the Black Sea region can damage port and pipeline infrastructure critical for exporting wheat and natural gas from Ukraine and Romania. The Black Sea ports of Odessa and Constanta together handle enormous volumes of global grain exports — infrastructure damage causes immediate shipment delays and raises insurance costs for vessels operating in the region. Gas traders watch the Turkish Strait and Bosphorus for any transit disruptions that would affect natural gas flows from Russia or Azerbaijan to European markets.",
    apply: () => ({
      varDelta: { blackSea: +4 },
      priceImpact: { WHEAT: 0.06, NATGAS: 0.03 },
      log: 'Black Sea quake — wheat/gas disruption'
    })
  },
  {
    id: 'cb_emergency_cut',
    title: 'Emergency central bank rate cut',
    category: 'extreme',
    once: true,
    weightFn: s => s.variables.risk < -40 ? 0.02 : 0.001,
    headline: () => 'Emergency rate cut announced',
    why: "Emergency rate cuts — unscheduled reductions outside the normal FOMC meeting calendar — signal that central banks see the economic situation as severe enough to require immediate intervention. The Fed has used emergency cuts in major crises (2001, 2008, 2020) and they reliably trigger a powerful risk-on bounce. Gold surges as real interest rates fall immediately; industrial commodities recover as recession fears ease; the dollar weakens, providing a further boost to all dollar-denominated commodity prices.",
    apply: () => ({
      varDelta: { usd: -3, risk: +25, realRate: -0.5 },
      priceImpact: { GOLD: 0.035, CRUDE: 0.02, COPPER: 0.025 },
      log: 'Emergency CB rate cut'
    })
  },
  {
    id: 'opec_plus_collapse',
    title: 'OPEC+ coalition collapses',
    category: 'extreme',
    once: true,
    weightFn: s => s.variables.opec < 70 ? 0.008 : 0.0008,
    headline: () => 'OPEC+ coalition collapses',
    why: "The OPEC+ coalition (OPEC plus Russia and other allies) collapsed in March 2020 when Saudi Arabia and Russia failed to agree on production cuts, triggering an oil price war that sent Brent below $20/barrel within weeks. When the alliance breaks down, members race to maximise market share by pumping at capacity, flooding the market with supply. The price decline is typically severe and fast — experienced traders know that an OPEC+ collapse is one of the most bearish fundamental scenarios possible for crude oil.",
    apply: () => ({
      varDelta: { opec: -25 },
      priceImpact: { CRUDE: -0.14 },
      log: 'OPEC+ falls apart — oil price war'
    })
  },
  {
    id: 'taiwan_crisis',
    title: 'Taiwan Strait crisis',
    category: 'extreme',
    once: true,
    weightFn: s => s.variables.geo > 6 ? 0.01 : 0.0015,
    headline: () => 'Taiwan Strait crisis escalates',
    why: "Taiwan produces roughly 60% of the world's semiconductors and sits astride shipping lanes that carry oil from the Middle East to Japan, South Korea, and China. A military escalation in the Taiwan Strait raises dual fears: supply chain disruption for electronics (which affects copper demand) and the possibility of broader conflict that could disrupt Asian energy imports. Gold rallies as the premier safe haven; copper falls because markets anticipate reduced Chinese industrial activity and the risk of Western sanctions against China.",
    apply: () => ({
      varDelta: { geo: +5, risk: -25, pmi: -1.5 },
      priceImpact: { GOLD: 0.04, COPPER: -0.03 },
      log: 'Taiwan Strait crisis'
    })
  },
  {
    id: 'black_swan_ags',
    title: 'Pandemic of African swine fever',
    category: 'extreme',
    once: true,
    weightFn: () => 0.0018,
    headline: () => 'Agricultural pandemic spreads in Asia',
    why: "African Swine Fever (ASF) devastated China's pig herd in 2018-2020, killing an estimated 40% of China's pigs and triggering massive grain market disruptions as China's import patterns shifted dramatically. When hog herds are decimated, grain demand patterns change (less feed grain needed initially, then a rebuild phase as the herd recovers) and food security fears spike in affected countries. Wheat and other food grains see direct demand-pull buying from governments building strategic reserves against broader food supply disruption.",
    apply: () => ({
      varDelta: { foodAlert: +2 },
      priceImpact: { WHEAT: 0.07 },
      log: 'Agricultural pandemic'
    })
  },
  {
    id: 'hormuz_seizure',
    title: 'Strait of Hormuz tanker seizure',
    category: 'extreme',
    once: true,
    weightFn: s => s.variables.geo > 5 ? 0.014 : 0.002,
    headline: () => 'Tanker seized in the Strait of Hormuz',
    why: "Roughly a fifth of the world's oil — and a similar share of globally traded LNG — passes through the Strait of Hormuz, a 21-mile chokepoint between Iran and Oman with no practical detour. A seizure or blockade there doesn't just threaten a cargo; it threatens the route itself, so insurers reprice war-risk cover on every hull transiting the Gulf within hours. Brent, priced off Gulf-origin barrels, jumps harder than WTI. Qatari LNG cargoes share the same chokepoint, so gas moves too. The premium usually fades faster than it spiked once the strait reopens or an escort convoy forms — traders who bought the initial panic are often selling into the retrace within two weeks.",
    apply: () => ({
      varDelta: { geo: +7, freight: +18 },
      priceImpact: { CRUDE: 0.08, BRENT: 0.12, NATGAS: 0.05 },
      cascade: [
        { offset: 4, priceImpact: { BRENT: 0.03 }, log: 'War-risk insurance premiums spike further' },
        { offset: 12, priceImpact: { BRENT: -0.05, CRUDE: -0.03 }, log: 'Escort convoys resume transit — premium partly unwinds' },
      ],
      log: 'Strait of Hormuz tanker seizure'
    })
  }
]

// ---- City-specific scheduled events (F6) ----
// These fire based on both calendar AND player's current city.
export const CITY_EVENTS = [
  // LONDON — FCA regulatory activity, BOE, GBP volatility
  {
    id: 'fca_review_quarter',
    title: 'FCA Quarterly Review Publication',
    category: 'regulatory',
    cities: ['LONDON'],
    fires: s => s.cityId === 'LONDON' && s.calendar.day === 15 && s.calendar.month % 3 === 0,
    hint: () => 'FCA quarterly risk review due — watch compliance flags.',
    headline: () => 'FCA Quarterly Risk Review',
    why: "The FCA (Financial Conduct Authority) is the UK regulator overseeing commodity trading firms, brokers, and market conduct on exchanges like the ICE. Quarterly risk reviews can flag concerns about position limits, client money handling, or market manipulation — a compliance warning from the FCA can restrict a firm's trading permissions or trigger larger investigations. London's status as the global hub for metals (LME) and energy (ICE Brent) trading means FCA oversight is central to how commodity markets operate.",
    apply: (s, rng) => {
      const warned = (s.flags?.complianceWarning || 0) > 0
      if (warned) {
        return { varDelta: {}, priceImpact: {}, log: 'FCA review: compliance note issued to desk' }
      }
      return { varDelta: { risk: 2 }, priceImpact: {}, log: 'FCA quarterly review: clean bill of health' }
    }
  },
  {
    id: 'gbp_flash',
    title: 'GBP Flash Move — BoE Surprise',
    category: 'macro',
    cities: ['LONDON'],
    fires: s => s.cityId === 'LONDON' && s.calendar.day === 28 && s.calendar.month % 6 === 0,
    hint: () => 'Sterling positioning is stretched — flash risk elevated.',
    headline: () => 'GBP Flash Move',
    why: "GBP flash moves — like the October 2016 'fat finger' crash or the September 2022 sterling crisis during the Truss mini-budget — happen when large speculative positions unwind rapidly in thin liquidity. London-based commodity traders are exposed because GBP/USD moves affect the relative cost of dollar-denominated commodities for UK-based buyers and hedgers. A GBP flash crash also spikes volatility across all financial markets simultaneously, forcing risk managers to reduce positions across asset classes.",
    apply: (s, rng) => {
      const up = rng() > 0.5
      return {
        varDelta: { usd: up ? -1.5 : +2 },
        priceImpact: { GOLD: up ? 0.01 : -0.008 },
        log: `GBP ${up ? 'flash rally' : 'flash crash'} — BoE surprise`
      }
    }
  },
  // SINGAPORE — LNG spot auctions, ASEAN PMI, Malacca flows
  {
    id: 'sing_lng_auction',
    title: 'Singapore LNG Spot Auction',
    category: 'energy',
    cities: ['SINGAPORE'],
    fires: s => s.cityId === 'SINGAPORE' && s.calendar.day === 10,
    hint: () => 'Monthly LNG spot auction — watch Asian gas spreads.',
    headline: () => 'LNG Spot Auction Result',
    why: "Singapore is the Asian trading hub for LNG, with Pavilion Energy and other traders conducting spot tenders that set the JKM (Japan Korea Marker) benchmark price. Spot LNG auctions reveal the real-time supply-demand balance for Asian gas — how aggressively buyers are bidding indicates whether the market is tight or well-supplied. Singapore traders have an informational advantage: their proximity to regional buyers means they often see demand signals before LNG data reaches Western markets.",
    apply: (s, rng) => {
      const tight = s.variables.lng > 88
      const varDelta = tight ? { lng: +3, storage: -1 } : { lng: -2, storage: +1 }
      const priceImpact = tight ? { NATGAS: 0.025 } : { NATGAS: -0.012 }
      return { varDelta, priceImpact, log: `LNG auction: ${tight ? 'tight market, prices up' : 'ample supply, prices ease'}` }
    }
  },
  {
    id: 'asean_pmi',
    title: 'ASEAN Manufacturing PMI',
    category: 'metals',
    cities: ['SINGAPORE'],
    fires: s => s.cityId === 'SINGAPORE' && s.calendar.day === 3,
    hint: () => 'ASEAN PMI release — leading indicator for regional demand.',
    headline: () => 'ASEAN PMI Data',
    why: "ASEAN economies (Vietnam, Thailand, Indonesia, Malaysia, Philippines) have become significant manufacturing hubs as supply chains diversify away from China, making their PMI data increasingly important for copper and base metal demand forecasts. A strong ASEAN PMI signals growing factory activity across electronics, automotive, and construction sectors — all copper-intensive industries. Singapore-based traders see this data first and can position in LME copper and SHFE before Western markets fully absorb the implications.",
    apply: (s, rng) => {
      const val = 48 + rng() * 8
      const surprise = val - 52
      return {
        varDelta: { pmi: surprise * 0.3, indDemand: surprise * 0.8 },
        priceImpact: { COPPER: surprise * 0.008 },
        log: `ASEAN PMI: ${val.toFixed(1)}`
      }
    }
  },
  // DUBAI — Gulf proximity OPEC rumour (early signal, before official meeting)
  {
    id: 'dubai_opec_rumour',
    title: 'Gulf OPEC Delegation Movements',
    category: 'energy',
    cities: ['DUBAI'],
    fires: s => s.cityId === 'DUBAI' && s.calendar.day === 10,
    hint: () => 'Private jet movements at Gulf airports. OPEC positioning may be shifting.',
    headline: () => 'Gulf OPEC Delegation Intel',
    why: "Dubai sits at the geographic and political centre of the Gulf oil world, making it a hub for informal OPEC intelligence. Private jets shuttling between Dubai, Riyadh, and Abu Dhabi carry energy ministers and senior Aramco officials whose movements are monitored by traders for signals ahead of official meetings. This kind of soft intelligence — delegation movements, hotel bookings, rumoured agenda leaks — routinely moves crude prices days before any official announcement because professional traders act on probabilities, not certainties.",
    apply: (s, rng) => {
      const bullish = s.variables.opec > 82 || rng() > 0.45
      return {
        varDelta: { opec: bullish ? +3 : -2, geo: bullish ? +0.3 : 0 },
        priceImpact: { CRUDE: bullish ? 0.015 : -0.008 },
        log: `Dubai OPEC rumour: ${bullish ? 'cut signals' : 'quota fatigue'}`
      }
    }
  },
  {
    id: 'dubai_sovereign_fund',
    title: 'Gulf Sovereign Fund Rebalancing',
    category: 'metals',
    cities: ['DUBAI'],
    fires: s => s.cityId === 'DUBAI' && s.calendar.day === 22 && s.calendar.month % 2 === 0,
    hint: () => 'Quarter-end sovereign fund flows — GOLD typically benefits.',
    headline: () => 'Gulf SWF Rebalancing',
    why: "Gulf sovereign wealth funds (Saudi Arabia's PIF, Abu Dhabi's ADIA, Kuwait Investment Authority) collectively manage over $3 trillion in assets and systematically allocate to gold as a store of value and dollar hedge. Quarter-end rebalancing flows — when funds buy underperforming assets and sell outperforming ones — can create predictable but large gold buying windows. Dubai-based traders who understand these flow patterns can anticipate demand before it appears on exchange, positioning ahead of the visible institutional buying.",
    apply: (s, rng) => {
      return {
        varDelta: { cbBuying: +18 },
        priceImpact: { GOLD: 0.018 },
        log: 'Gulf SWF GOLD buying — quarter-end rebalancing'
      }
    }
  },
  // GENEVA — SNB intervention, Swiss franc volatility
  {
    id: 'snb_intervention',
    title: 'SNB Intervenes in FX Markets',
    category: 'macro',
    cities: ['GENEVA'],
    fires: s => s.cityId === 'GENEVA' && s.calendar.day === 5 && s.calendar.month % 4 === 0,
    hint: () => 'CHF is moving. SNB has been flagged in the market.',
    headline: () => 'SNB Currency Intervention',
    why: "The Swiss National Bank actively manages the Swiss Franc to protect Swiss export competitiveness, and its interventions are among the largest and most sudden in currency markets. The SNB famously removed the EUR/CHF floor in January 2015 in a shock move that caused 20-30% CHF appreciation in minutes — wiping out retail brokers. Geneva sits at the intersection of commodity trading (Gunvor, Mercuria, Trafigura are headquartered there) and FX markets, so CHF moves directly affect trader P&L and gold pricing given Switzerland's historic role as a gold market intermediary.",
    apply: (s, rng) => {
      const strong = rng() > 0.4
      return {
        varDelta: { usd: strong ? -0.8 : +1.2, realRate: strong ? -0.1 : +0.1 },
        priceImpact: { GOLD: strong ? 0.012 : -0.006 },
        log: `SNB intervention: ${strong ? 'weakening CHF' : 'supporting CHF'}`
      }
    }
  },
  {
    id: 'geneva_grain_conference',
    title: 'Geneva Grain Trade Conference',
    category: 'ags',
    cities: ['GENEVA'],
    fires: s => s.cityId === 'GENEVA' && s.calendar.day === 18 && s.calendar.month % 6 === 1,
    hint: () => 'Annual grain conference — major supply forecasts released.',
    headline: () => 'Geneva Grain Conference Outlook',
    why: "Geneva hosts major international grain trade conferences where the world's largest trading houses (Cargill, ADM, Louis Dreyfus — some headquartered nearby) share production and consumption forecasts that often differ from official USDA numbers. These private-sector supply estimates are closely watched because the trading houses have proprietary crop-monitoring data, shipping booking data, and buyer order flow that gives them informational advantages over public forecasts. A conference forecast that diverges from USDA can be a market-moving catalyst in its own right.",
    apply: (s, rng) => {
      const bearish = s.variables.harvest > 96
      return {
        varDelta: { harvest: bearish ? +3 : -2, foodAlert: bearish ? -0.5 : +0.8 },
        priceImpact: { WHEAT: bearish ? -0.018 : 0.022 },
        log: `Grain conference: ${bearish ? 'ample supply, wheat pressured' : 'tight supply, wheat supported'}`
      }
    }
  },
  // HOUSTON — Gulf of Mexico weather, refinery capacity
  {
    id: 'houston_hurricane',
    title: 'Gulf of Mexico Hurricane Warning',
    category: 'energy',
    cities: ['HOUSTON'],
    fires: s => s.cityId === 'HOUSTON' && s.calendar.day === 12 && (s.calendar.month >= 7 && s.calendar.month <= 9),
    hint: () => 'NHC tracking a system in the Gulf. Platforms on stand-by.',
    headline: () => 'Gulf Hurricane Warning',
    why: "Houston is the capital of the US energy industry — home to major oil company headquarters and the Gulf Coast refinery complex that processes 40% of US petroleum products. A Gulf hurricane warning triggers mandatory platform evacuations under Bureau of Safety regulations, halting offshore crude and gas production that can total 1.5-2 million b/d in the deepwater Gulf. Houston-based energy traders have direct operational knowledge of which platforms are evacuating and can track the storm track in real time alongside NOAA data — an informational edge over traders in other cities.",
    apply: (s, rng) => {
      const severe = rng() > 0.5
      return {
        varDelta: { refinery: -6, storage: -2, hdd: +3 },
        priceImpact: { CRUDE: severe ? 0.038 : 0.018, NATGAS: severe ? 0.05 : 0.02 },
        log: `Gulf hurricane: ${severe ? 'major disruption — platforms evacuated' : 'precautionary shutdown'}`
      }
    }
  },
  {
    id: 'houston_refinery_fire',
    title: 'Major Refinery Outage — Houston Ship Channel',
    category: 'energy',
    cities: ['HOUSTON'],
    fires: s => s.cityId === 'HOUSTON' && s.calendar.day === 7 && s.calendar.month % 5 === 2,
    hint: () => 'Refinery operations on the Ship Channel are running hot.',
    headline: () => 'Houston Refinery Outage',
    why: "The Houston Ship Channel hosts one of the world's densest concentrations of petrochemical refining capacity — a fire or major mechanical failure at any of these facilities is a significant supply event for US refined product markets. Unlike crude oil disruptions (which affect upstream), a refinery outage tightens the downstream product market: less gasoline, diesel, and jet fuel is produced per barrel of crude processed. Houston traders watch real-time air quality monitoring data and Coast Guard vessel traffic restrictions as early signals of refinery incidents.",
    apply: () => ({
      varDelta: { refinery: -8, eia: +2 },
      priceImpact: { CRUDE: 0.025 },
      log: 'Houston refinery fire — capacity offline'
    })
  }
]

// Probability each day of rolling a standard shock
export const SHOCK_DAILY_PROB = 0.07

// Weight modifier for contextual relevance (e.g. winter increases cold-snap weight)
export function shockWeight(ev, state) {
  // Era gate: era-tagged events only fire in their era.
  if (!itemMatchesEra(ev, state.era)) return 0
  let w = ev.weight
  const month = state.calendar.month
  const isWinter = month === 11 || month <= 1
  const isSummer = month >= 5 && month <= 7
  if (ev.id === 'cold_snap' && isWinter) w *= 2.5
  if (ev.id === 'cold_snap' && isSummer) w *= 0.1
  if (ev.id === 'mild_winter' && isWinter) w *= 2
  if (ev.id === 'hurricane_gom' && (month >= 7 && month <= 10)) w *= 3
  if (ev.id === 'ukraine_drought' && (month >= 5 && month <= 8)) w *= 2.5
  // Era tilt: shocks affecting era-starring commodities fire more often.
  if (state.era && ev.priceImpact) {
    let mul = 1
    for (const k of Object.keys(ev.priceImpact)) {
      mul = Math.max(mul, eraCommodityWeight(state.era, k))
    }
    w *= mul
  }
  return w
}
