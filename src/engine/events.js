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
      // M2 — no naked CRUDE impact: the market prices the decision through
      // the opec/geo coefficients the same day, and the physical chain reads
      // vars.opec daily (compliance throttles Middle East supply into
      // Rotterdam), so the flow consequences follow causally.
      if (compliance < 80 && r < 0.55) {
        outcome = 'Surprise deeper cut announced'
        varDelta = { opec: +6, geo: +0.5 }
      } else if (compliance > 92 && r < 0.3) {
        outcome = 'Surprise increase — discipline breaks'
        varDelta = { opec: -8 }
      } else {
        outcome = 'Hold — production quotas unchanged'
        varDelta = { opec: +1 }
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
      // M2 — the print is a REVEAL of the physical world, not a dice roll:
      // the chain's true weekly US inventory change plus small reporting
      // noise, priced against the analyst consensus proxy (refinery runs).
      // The eia VARIABLE itself is owned by the chain and needs no delta.
      const expected = (s.variables.refinery - 87) * -0.5 // high refinery -> draw
      const truth = s.world?.physical
        ? s.world.physical.invHistory[s.world.physical.invHistory.length - 1] - s.world.physical.invHistory[0]
        : expected + (rng() - 0.5) * 4                    // pre-world saves: old behavior
      const actual = truth + (rng() - 0.5) * 0.8          // reporting noise
      const surprise = actual - expected
      const varDelta = s.world?.physical ? {} : { eia: surprise * 0.7 }
      const priceImpact = { CRUDE: -surprise * 0.006 }
      return {
        varDelta, priceImpact,
        // M3 — the published numbers correct the firm's beliefs (handled in
        // APPLY_EVENT); the firm's own prior estimate is captured there so
        // the player can see how right or wrong the desk was.
        intelPrint: { day: s.dayIndex, actual: +actual.toFixed(1), expected: +expected.toFixed(1) },
        log: `EIA inventory: ${actual >= 0 ? '+' : ''}${actual.toFixed(1)}m bbl vs ${expected >= 0 ? '+' : ''}${expected.toFixed(1)}m expected`,
      }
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
  // M2 — the canonical physical shock: no price impact at all. Production
  // falls, Cushing inflows thin, inventories draw, the eia variable turns
  // negative, and WTI firms through the existing coefficient stack. The
  // freeze IS the cause; the market move is downstream.
  { ...e('permian_freeze', 'Permian freeze — wellheads shut in', 'energy',
    'Deep freeze shuts in Permian production',
    () => ({
      physicalEffect: { productionOutage: { days: 10, cut: 0.35 } },
      varDelta: {},
      log: 'Permian freeze — production shut-ins'
    }), 0.35),
    why: "West Texas wellheads, gathering lines and separators are not winterised the way northern fields are — a hard freeze gels crude in the lines and trips electric pumps, shutting in production within hours, as February 2021's Winter Storm Uri demonstrated when Permian output fell by roughly a third. The market impact arrives on a delay: fewer barrels flow up the pipes to Cushing, inventories start drawing days later, and the weekly EIA print confirms what pipeline schedulers already knew. Traders who track wellhead freeze-offs directly are positioned before the storage data makes it official." },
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

  // ---- Expansion wave: energy ----
  { ...e('us_lng_terminal_fire', 'US LNG export terminal fire', 'energy',
    'Gulf Coast LNG terminal offline — Henry Hub sinks, TTF bid',
    () => ({ varDelta: { lng: -4, storage: +2 }, priceImpact: { NATGAS: -0.035, TTF_GAS: 0.035 }, log: 'US LNG terminal fire' }), 0.4),
    why: "A liquefaction terminal is the only door between the US gas market and the rest of the world, and when one burns the gas it would have shipped stays home. Freeport's 2022 fire took roughly 2 billion cubic feet a day offline for months: Henry Hub fell as domestic storage builds accelerated, while European TTF rose because the cargoes Europe had counted on never sailed. Same molecule, opposite trades, depending on which side of the Atlantic you sit." },
  { ...e('spr_release_ordered', 'Strategic Petroleum Reserve release ordered', 'energy',
    'Washington orders SPR drawdown — emergency barrels head to market',
    () => ({ varDelta: { eia: +3 }, priceImpact: { CRUDE: -0.03, BRENT: -0.02 }, log: 'SPR release ordered' }), 0.5),
    why: "The US Strategic Petroleum Reserve holds hundreds of millions of barrels in Gulf Coast salt caverns, and a coordinated release puts real supply into the market within weeks while signalling political will to cap prices. The initial move is reliably bearish, but the effect decays: released barrels must eventually be bought back, which puts a soft bid under the market later. Traders sell the headline, then watch the weekly EIA data to see whether the barrels actually flow at the promised rate." },
  { ...e('eu_storage_target_early', 'European gas storage hits target early', 'energy',
    'EU storage brimming months ahead of schedule — TTF risk premium deflates',
    () => ({ varDelta: { storage: +6, lng: +2 }, priceImpact: { TTF_GAS: -0.05, NATGAS: -0.01 }, log: 'EU storage target hit early' }), 0.6),
    why: "Brussels mandates that member states fill gas storage to roughly 90% by the start of November, and hitting the target early removes the single biggest source of buying from the market. Injection demand vanishes while contracted LNG keeps arriving, so the winter risk premium built into TTF deflates and prompt prices can fall hard — in autumn 2023 cargoes floated offshore waiting for a berth. A full tank is the market's best insurance, and insurance you already own commands no premium." },
  { ...e('asian_lng_diversion', 'Asian buyers pull Atlantic LNG cargoes', 'energy',
    'JKM premium reopens — Atlantic cargoes turn east, Europe left short',
    () => ({ varDelta: { lng: -3, storage: -2 }, priceImpact: { TTF_GAS: 0.04, NATGAS: 0.015 }, log: 'LNG cargoes divert east' }), 0.7),
    why: "LNG is the swing supply between the Atlantic and Pacific basins, and cargoes go wherever the netback is highest. When Asian spot prices (the JKM benchmark) rise above TTF plus the freight to get there, traders divert ships mid-ocean, and Europe must raise its own bid to pull them back. A hot Asian summer or a Chinese restocking programme can flip the arbitrage in a week, which is why TTF and JKM trade as a coupled system rather than two separate markets." },
  { ...e('german_coal_restarts', 'Germany returns mothballed coal units', 'energy',
    'Berlin waves reserve coal plants back onto the grid — gas burn eases',
    () => ({ varDelta: { storage: +2 }, priceImpact: { TTF_GAS: -0.03, COAL: 0.025, CARBON: 0.015 }, log: 'German coal restarts' }), 0.5),
    why: "Power generators run whichever fuel is cheapest per megawatt-hour after carbon costs, and returning mothballed coal units to the grid displaces gas burn directly. The switch is bearish for TTF, bullish for seaborne coal, and bullish for carbon permits, because coal emits roughly twice the CO2 of gas per unit of power and every extra tonne needs an allowance. One policy decision in Berlin moves three markets through a single mechanism: the coal-to-gas switching channel." },
  { ...e('ets_supply_tightening', 'Brussels accelerates carbon permit withdrawals', 'energy',
    'Market Stability Reserve to absorb more EUAs — compliance buyers on notice',
    () => ({ varDelta: { indDemand: -1 }, priceImpact: { CARBON: 0.05, COAL: -0.02 }, log: 'EU carbon supply tightening' }), 0.4),
    why: "The EU Emissions Trading System is a cap-and-trade market, and the Market Stability Reserve is the mechanism that withdraws surplus allowances from future auctions. Accelerating those withdrawals shrinks supply in a market where utilities must buy permits years forward to hedge the power they have already sold. Dearer carbon hits coal generation hardest — its emissions per megawatt-hour are roughly double gas — so a tightening announcement lifts EUAs while eroding the economics of coal burn." },
  { ...e('kazakh_uranium_cut', 'Kazakh uranium producer cuts output guidance', 'energy',
    "World's largest uranium miner trims guidance — acid shortage bites",
    () => ({ varDelta: { geo: +0.5 }, priceImpact: { URANIUM: 0.045 }, log: 'Kazakh uranium guidance cut' }), 0.4),
    why: "Kazakhstan mines around 40% of the world's uranium, almost all of it by in-situ leaching, a process that depends on large volumes of sulphuric acid. When the national producer cuts guidance — over acid shortages, wellfield delays, or anything else — the pounds cannot be replaced quickly, because new mines take a decade to permit and build. The spot market is thin, utilities buy on long-term contracts, and financial holders sit on much of the free float, so a modest supply cut moves price disproportionately." },
  { ...e('japan_reactor_restarts', 'Japan approves reactor restarts', 'energy',
    'Tokyo clears reactors back online — LNG demand outlook cut, uranium bid',
    () => ({ varDelta: { lng: +3 }, priceImpact: { URANIUM: 0.03, TTF_GAS: -0.02, NATGAS: -0.01 }, log: 'Japan reactor restarts' }), 0.4),
    why: "After Fukushima, Japan replaced its idled reactors with imported LNG and became the world's largest buyer for a decade — so each reactor that returns to the grid cancels future cargo demand. That is bearish for Asian spot LNG and, through the diversion channel, European TTF, since cargoes Japan no longer needs are freed for other buyers. At the same time a restart programme is quietly bullish uranium: fuel that has not been ordered in years goes back on the shopping list. One policy decision, two markets moving in opposite directions." },
  { ...e('russia_diesel_ban', 'Russia bans diesel exports', 'energy',
    'Moscow halts product exports — global distillate pool loses a top supplier',
    () => ({ varDelta: { geo: +1 }, priceImpact: { HEATING_OIL: 0.05, GASOLINE: 0.02 }, log: 'Russian diesel export ban' }), 0.35),
    why: "Russia is one of the largest seaborne diesel exporters, shipping around a million barrels a day, and an export ban removes that supply from the global distillate pool overnight. Diesel demand is the least elastic in the barrel — trucks, trains, tractors, and generators do not switch fuels — so the crack spread over crude widens sharply rather than demand adjusting. Gasoline firms in sympathy because refiners maximising distillate yield produce less of everything else." },
  { ...e('gasoline_demand_miss', 'US driving season disappoints', 'energy',
    'Gasoline stocks build through peak season — cracks compress',
    () => ({ varDelta: { eia: +2, refinery: +1 }, priceImpact: { GASOLINE: -0.04, CRUDE: -0.015 }, log: 'Driving season demand miss' }), 0.8),
    why: "Refiners spend spring building gasoline inventory and running flat out for the summer driving season, so when demand fails to show — weak consumers, high pump prices, more efficient fleets — stocks build precisely when they should be draining. The crack spread compresses first, and then refiners cut runs, which transmits the weakness back into crude demand with a lag. Product markets lead crude on the way down: watch the crack, not the flat price." },
  { ...e('distillate_stocks_low', 'Distillate stocks hit multi-year low', 'energy',
    'Heating oil cover thinnest in years as winter approaches',
    () => ({ varDelta: { eia: -2, hdd: +1 }, priceImpact: { HEATING_OIL: 0.045, CRUDE: 0.012 }, log: 'Distillate stocks at lows' }), 0.6),
    why: "Distillate inventories are meant to build through the autumn shoulder season, and entering winter at multi-year lows means the market has almost no cushion against cold. Heating oil and diesel are drawn from the same pool, so households, hauliers, and industry compete for every barrel when temperatures drop. With cover this thin, each incremental heating-degree day moves price harder than it would in a well-stocked year, and crude firms as refiners bid feedstock to maximise distillate yield." },
  { ...e('french_nuclear_outages', 'French nuclear fleet extends outages', 'energy',
    'EDF pushes reactor returns into winter — gas fills the gap',
    () => ({ varDelta: { storage: -3 }, priceImpact: { TTF_GAS: 0.045, CARBON: 0.02 }, log: 'French nuclear outages extend' }), 0.5),
    why: "France's reactor fleet normally makes it Europe's largest power exporter, and when outages extend — as with the stress-corrosion inspections of 2022 that halved output — the country flips to importing electricity instead. The marginal replacement across the Continent is gas-fired generation, which draws storage faster than planned and lifts carbon permits as fossil output rises. European gas traders track EDF's reactor-return schedule as closely as the weather forecast, because every idle reactor is a gas plant running somewhere else." },

  // ---- Expansion wave: shipping ----
  { ...e('panama_draft_restrictions', 'Panama Canal cuts daily transits', 'shipping',
    'Gatun Lake falls — canal authority slashes transit slots and drafts',
    () => ({ varDelta: { freight: +7, lng: -2 }, priceImpact: { CORN: 0.02, WHEAT: 0.015, NATGAS: 0.01 }, log: 'Panama Canal restrictions' }), 0.5),
    why: "The Panama Canal runs on fresh water: each transit flushes roughly 50 million gallons from Gatun Lake, so drought forces the authority to cut both daily transits and maximum draft. The main casualties are US Gulf exports to Asia — grain and LNG — which either queue for weeks, pay extraordinary sums at slot auctions, or detour via Suez or the Cape, adding weeks of voyage time. Longer routes absorb ships, so effective fleet supply shrinks and freight firms well beyond the canal itself." },
  { ...e('bosphorus_tanker_queue', 'Tanker queue builds in the Bosphorus', 'shipping',
    'Insurance paperwork stalls transits — laden tankers stack up off Istanbul',
    () => ({ varDelta: { freight: +4, geo: +0.5 }, priceImpact: { CRUDE: 0.02, WHEAT: 0.015 }, log: 'Bosphorus tanker queue' }), 0.5),
    why: "The Bosphorus is the only way out of the Black Sea, narrowing to about 700 metres as it winds through central Istanbul, and every barrel of CPC crude and much of the world's traded grain must pass through it. Turkey controls the queue and can slow it with paperwork: in December 2022 a demand for fresh insurance letters stacked laden tankers up for weeks. Each day at anchor is supply delayed and tonnage subtracted from the market, so the commodity and the freight leg tighten together." },
  { ...e('malacca_piracy_surge', 'Piracy incidents rise in the Malacca Strait', 'shipping',
    'Underwriters reprice Malacca risk after a run of boardings',
    () => ({ varDelta: { freight: +3, geo: +0.8 }, priceImpact: { CRUDE: 0.015 }, log: 'Malacca piracy surge' }), 0.4),
    why: "The Malacca Strait carries about a quarter of seaborne trade, including most Middle East crude bound for China, Japan, and Korea, through a channel less than two miles wide at its narrowest point. A run of armed boardings does not close the strait — it reprices it: war-risk and hull premiums rise, some owners detour via Lombok adding days, and charterers pay for both. The market prices friction rather than catastrophe, which is why the move is real but measured." },
  { ...e('shadow_fleet_crackdown', 'G7 tightens tanker price-cap enforcement', 'shipping',
    'Sanctions net closes on the shadow fleet — compliant tonnage suddenly scarce',
    () => ({ varDelta: { freight: +5, geo: +1 }, priceImpact: { BRENT: 0.025, CRUDE: 0.018 }, log: 'Shadow fleet crackdown' }), 0.4),
    why: "The G7 price cap allows Russian crude to move on Western ships and insurance only if sold below a fixed price, so a shadow fleet of ageing, opaquely insured tankers carries the rest. When enforcement tightens and specific hulls are designated, that tonnage effectively leaves the world fleet: charterers scramble for compliant ships, freight firms, and some Russian barrels stall in transit. Brent gains more than WTI because the barrels at risk price into the Atlantic basin." },
  { ...e('tanker_newbuild_wave', 'Tanker newbuild deliveries flood the market', 'shipping',
    'Yards hand over a record quarter of tonnage — day rates buckle',
    () => ({ varDelta: { freight: -9 }, priceImpact: { CRUDE: -0.01 }, log: 'Tanker delivery wave' }), 0.5),
    why: "Shipowners order tankers when rates are high, and yards deliver them two to three years later into whatever market happens to exist — the classic cobweb cycle. A delivery wave expands fleet supply faster than cargo demand grows, so day rates buckle. Cheaper freight narrows the delivered cost of distant barrels, which compresses geographic arbitrage and takes a little of the premium out of flat price too." },
  { ...e('port_congestion_unwinds', 'Global port congestion clears', 'shipping',
    'Anchorage queues melt away — effective fleet supply jumps',
    () => ({ varDelta: { freight: -7 }, priceImpact: { WHEAT: -0.015, COAL: -0.012 }, log: 'Port congestion clears' }), 0.5),
    why: "A ship waiting at anchor is supply subtracted from the market, so when port congestion clears the same fleet suddenly moves more cargo per year — the effect on freight is the same as a delivery wave arriving overnight. Rates fall first, and the delivered premiums that congestion had been quietly supporting deflate after them. Freight traders learned in 2021-22 that congestion, not fleet size, set the market; the unwind works with equal force in the other direction." },

  // ---- Expansion wave: metals ----
  { ...e('nickel_short_squeeze', 'Nickel short squeeze on the LME', 'metals',
    'Nickel shorts trapped — margin calls cascade through the LME',
    () => ({ varDelta: { risk: -8 }, priceImpact: { NICKEL: 0.06 }, log: 'LME nickel squeeze' }), 0.3),
    why: "In March 2022 nickel rose 250% in two days when a large producer's over-the-counter short hedge met a rally it could not fund, and the LME suspended trading and cancelled deals. In a squeeze the price stops describing metal and starts describing balance sheets: every margin call forces more buying, which forces more margin calls. The pros either stand aside entirely or position for the unwind — a squeezed price has no natural sellers on the way up and no natural buyers on the way down." },
  { ...e('yunnan_smelter_cuts', 'Yunnan power shortage curtails smelters', 'metals',
    'Chinese aluminium smelters ordered to shed load',
    () => ({ varDelta: { mineDisrupt: +3, pmi: -0.3 }, priceImpact: { ALUMINIUM: 0.035, ZINC: 0.015 }, log: 'Yunnan smelter curtailments' }), 0.6),
    why: "Aluminium is congealed electricity — roughly 14 MWh per tonne — and around a tenth of Chinese capacity sits in Yunnan running on hydropower. When the reservoirs fall, provincial authorities order curtailments, and restarts take weeks because a cooled pot line has to be rebuilt, not switched on. Zinc smelting in the province takes the same hit. Traders watch Yunnan rainfall and reservoir data, not smelter press releases — the water level is the production forecast." },
  { ...e('lme_copper_stocks', 'LME copper stocks hit multi-year low', 'metals',
    'Copper backwardation blows out as LME warehouses drain',
    () => ({ varDelta: { mineDisrupt: +2 }, priceImpact: { COPPER: 0.03 }, log: 'LME copper stocks drain' }), 0.7),
    why: "LME warehouse stocks are the only daily visible copper inventory, and at the lows they cover less than two days of global consumption. When stocks drain, the cash price trades above the three-month — backwardation — and anyone short physical delivery pays dearly to borrow metal. The tell before the headline is cancelled warrants: metal earmarked to leave the sheds. The pros read the warehouse report the way equity traders read earnings — it is the day's one hard fact." },
  { ...e('pgm_autocat_downgrade', 'Autocatalyst demand forecast cut', 'metals',
    'EV share revision guts the palladium demand outlook',
    () => ({ varDelta: { ev: +1.5 }, priceImpact: { PALLADIUM: -0.04, PLATINUM: -0.02 }, log: 'Autocat demand downgrade' }), 0.6),
    why: "Around 80% of palladium demand is catalytic converters in petrol engines, and a battery-electric car needs no catalyst at all — every point of EV market share is palladium demand that never comes back. Platinum falls less: its diesel exposure already shrank and it keeps industrial and hydrogen-electrolyser uses. The professionals trade the platinum-palladium ratio rather than either leg outright, because the substitution between the two metals in catalysts is itself a trade." },
  { ...e('gold_etf_redemptions', 'Gold ETF outflows accelerate', 'metals',
    'Real yields bite — bullion funds bleed tonnage',
    () => ({ varDelta: { realRate: +0.4 }, priceImpact: { GOLD: -0.025, SILVER: -0.02 }, log: 'Gold ETF redemptions' }), 0.7),
    why: "Gold pays no coupon, so its price competes with the real yield on Treasuries — when inflation-adjusted rates rise, holding bullion costs you the difference. Western ETFs hold around 3,000 tonnes between them, and redemptions push that metal straight back into the market. Silver falls harder on the way down, as it always does. The trade to watch is the divergence: when the ETFs are selling and the price refuses to fall, someone larger — usually the official sector — is quietly on the bid." },
  { ...e('silver_solar_demand', 'Solar installation forecasts raised', 'metals',
    'Photovoltaic silver offtake revised sharply higher',
    () => ({ varDelta: { infra: +2, ev: +0.5 }, priceImpact: { SILVER: 0.03 }, log: 'Solar silver demand raised' }), 0.6),
    why: "Silver leads a double life — half monetary asset, half industrial input — and photovoltaics are now its largest industrial use, with 10-20 grams of conductive paste in every panel and newer cell designs using more per watt. Supply cannot respond: most silver comes as a byproduct of lead, zinc and copper mines, which do not expand because silver rallied. Industrial deficits grind prices higher slowly; monetary flows spike them. Know which of the two you are trading before you size the position." },
  { ...e('lithium_contract_reset', 'Cathode makers force lithium contract resets', 'metals',
    'Term lithium reprices toward spot — downward',
    () => ({ varDelta: { ev: -1 }, priceImpact: { LITHIUM: -0.05 }, log: 'Lithium contract resets' }), 0.5),
    why: "Lithium trades mostly on term contracts between miners and battery-chain buyers, so when spot falls below contract, buyers simply walk deliveries and force renegotiation — marking the whole book down at once. Spot carbonate fell roughly 80% peak-to-trough in 2023 on exactly this dynamic, with spodumene auctions the only honest price print in an opaque market. The lesson: in a market without a proper exchange, the auction result is the price everyone was pretending not to see." },
  { ...e('cobalt_hydroxide_glut', 'Congolese cobalt supply swamps the market', 'metals',
    'Hydroxide payables slide as DRC units stack up',
    () => ({ varDelta: { mineDisrupt: -2, ev: -0.5 }, priceImpact: { COBALT: -0.04 }, log: 'Cobalt hydroxide glut' }), 0.5),
    why: "Around three-quarters of mined cobalt comes from the DRC, most of it as a byproduct of copper — so output rises with copper economics whether cobalt wants the units or not, and artisanal diggers return the moment prices rally. Meanwhile LFP battery chemistry needs no cobalt at all, eating the demand story from the other end. The professionals watch payables — the percentage of metal price paid for hydroxide — because that number cracks weeks before the headline price does." },
  { ...e('china_property_default', 'Chinese developer default rattles steel', 'metals',
    'Iron ore slides as property starts crater',
    () => ({ varDelta: { pmi: -0.8, infra: -2 }, priceImpact: { IRON_ORE: -0.045, ZINC: -0.015 }, log: 'Chinese developer default' }), 0.6),
    why: "China buys roughly 70% of seaborne iron ore and property construction accounts for a third of Chinese steel demand, so a major developer default freezes new starts and hits ore harder than any other commodity. Zinc catches sympathy through galvanised steel. The tells are steel mill margins and iron ore port inventories — when mills lose money on every tonne, they stop buying ore regardless of price. Iron ore is the purest China-macro trade on the board: the price is a daily referendum on Chinese construction." },
  { ...e('zinc_tc_collapse', 'Zinc treatment charges collapse', 'metals',
    'Smelters squeezed as zinc concentrate runs scarce',
    () => ({ varDelta: { mineDisrupt: +3 }, priceImpact: { ZINC: 0.03 }, log: 'Zinc TCs collapse' }), 0.5),
    why: "Treatment charges are what miners pay smelters to turn concentrate into metal — when concentrate is scarce, smelters compete for feed and TCs collapse, with the annual benchmark capable of falling from around $270 a tonne to near zero and spot terms going negative in 2024. Loss-making smelters then cut refined output, so a mining shortfall becomes a metal shortfall with a lag. TCs are the market's plumbing: read them and you see the shortage a quarter before it reaches the exchange price." },

  // ---- Expansion wave: ags & softs ----
  { ...e('cocoa_black_pod', 'Black pod disease spreads in West Africa', 'ags',
    'Cocoa firms as Ivorian pod counts disappoint',
    () => ({ varDelta: { harvest: -3, foodAlert: +0.3 }, priceImpact: { COCOA: 0.05 }, log: 'Black pod spreads' }), 0.5),
    why: "Ivory Coast and Ghana grow around 60% of the world's cocoa, and persistent heavy rain spreads black pod — a fungal rot that takes pods off the tree before harvest. Grinders run thin forward cover, so the weekly port arrivals figures at Abidjan and San Pedro become the market's pulse. Cocoa supply is essentially two countries and their weather; when arrivals run behind the prior year, the market does not wait for the official crop estimate to reprice." },
  { ...e('ivorian_arrivals_surge', 'Ivorian port arrivals run ahead of last year', 'ags',
    'Cocoa eases on heavy main-crop arrivals',
    () => ({ varDelta: { harvest: +3 }, priceImpact: { COCOA: -0.03 }, log: 'Ivorian arrivals surge' }), 0.6),
    why: "Weekly arrivals at Abidjan and San Pedro, measured against the prior year, are the highest-frequency supply data cocoa has. When they run ahead, the main crop is bigger than feared and origin selling accelerates as farmers deliver into strength. Certified exchange stocks rebuild and the shorts get braver. In soft commodities the crop is opinion until it reaches port — arrivals are fact, and the market always trades fact over forecast." },
  { ...e('brazil_ethanol_switch', 'Brazilian mills swing cane to ethanol', 'ags',
    'Sugar mix falls as ethanol parity beckons',
    () => ({ varDelta: { inflation: +0.2 }, priceImpact: { SUGAR: 0.035 }, log: 'Brazil ethanol switch' }), 0.6),
    why: "Centre-South Brazilian mills can direct each tonne of cane to sugar or to ethanol, and they follow the money — when domestic ethanol, tracking gasoline, pays better, the sugar mix drops from around 48% toward the low forties and millions of tonnes quietly leave the world sugar balance. No crop failed; the cane simply went into fuel tanks. The professionals watch the ethanol parity spread, which means sugar traders are, at the margin, trading crude oil in fancy dress." },
  { ...e('india_sugar_release', 'India clears sugar export quota', 'ags',
    'Delhi releases tonnage; the whites premium sags',
    () => ({ varDelta: { foodAlert: -0.3, harvest: +2 }, priceImpact: { SUGAR: -0.03 }, log: 'India sugar quota release' }), 0.5),
    why: "India is the world's second-largest producer and its swing exporter, but exports are gated by ministry decree to protect domestic food prices and the ethanol blending programme. A quota release can put two to six million tonnes back on the world market with a single circular. Indian sugar policy is announced, not forecast — the professional's job is to be positioned for either outcome, not to pretend they can predict the ministry." },
  { ...e('monsoon_deficit', 'Indian monsoon runs well below normal', 'ags',
    'Cotton and rice firm on the monsoon deficit',
    () => ({ varDelta: { harvest: -3, foodAlert: +0.5 }, priceImpact: { COTTON: 0.035, RICE: 0.03 }, log: 'Monsoon deficit widens' }), 0.5),
    why: "The southwest monsoon waters over half of India's cropland between June and September, and cotton and kharif rice are largely unirrigated — the rain is the crop. The weekly IMD deficit figures and reservoir levels are the tells, but the bigger risk is the policy response: a weak monsoon raises the odds of export restrictions on rice, as 2023 demonstrated. With India you are trading the government's reaction as much as the weather itself." },
  { ...e('indo_palm_levy', 'Indonesia hikes palm oil export levy', 'ags',
    'Jakarta tightens palm exports; the veg-oil complex catches a bid',
    () => ({ varDelta: { foodAlert: +0.4, freight: +1 }, priceImpact: { PALM_OIL: 0.04, SOYBEAN: 0.015 }, log: 'Indonesian palm levy hike' }), 0.5),
    why: "Indonesia supplies around 60% of world palm oil exports and uses levies and domestic market obligations to fund its biodiesel mandate and cap cooking-oil prices at home — the 2022 outright export ban showed how far Jakarta will go. When palm flow is throttled, buyers substitute into soybean oil, which drags beans along in sympathy. Vegetable oils trade as one complex: a palm shock never stays in palm, and the professionals trade the spread between the oils, not the headline." },
  { ...e('vietnam_robusta_drought', 'Drought in the Vietnamese highlands hits robusta', 'ags',
    'Robusta tightens; roasters chase cover',
    () => ({ varDelta: { harvest: -2 }, priceImpact: { COFFEE: 0.04 }, log: 'Vietnam robusta drought' }), 0.5),
    why: "Vietnam grows around 40% of the world's robusta, concentrated in the Central Highlands where the crop depends on reservoir irrigation through the dry season — an El Niño year empties the reservoirs. When robusta tightens, roasters substitute toward arabica and the whole coffee board lifts. Vietnamese farmers also hoard beans into a rally, which makes the physical squeeze worse precisely when it matters. Watch the farmer selling pace, not just the weather." },
  { ...e('brazil_arabica_onyear', 'Brazil arabica on-year crop confirmed large', 'ags',
    'Coffee eases as Brazilian estimates climb',
    () => ({ varDelta: { harvest: +3 }, priceImpact: { COFFEE: -0.03 }, log: 'Brazil on-year crop large' }), 0.6),
    why: "Arabica trees bear biennially — a heavy year follows a light one — and Brazil grows roughly a third of the world's supply, so its on-year sets the size of the global surplus. Through the season the crop agency and trade-house estimates climb, certified exchange stocks rebuild, and the carry structure softens. The discipline is to sell rallies in an on-year unless frost intervenes: the calendar is public information, and the market still manages to forget it every two years." },
  { ...e('china_soy_cancellations', 'China cancels US soybean cargoes', 'ags',
    'Beijing washes out US beans; Brazil takes the business',
    () => ({ varDelta: { geo: +0.5, pmi: -0.3 }, priceImpact: { SOYBEAN: -0.035, CORN: -0.01 }, log: 'China soy cancellations' }), 0.6),
    why: "China buys around 60% of the world's traded soybeans, almost all of it for crushing into hog feed, so a round of cargo cancellations is the single most bearish demand headline the US market can print. The tells are negative net sales in the USDA weekly export report and a widening Brazilian FOB premium — that spread tells you exactly where the cargo went. Corn sags in sympathy through the feed complex. Follow the basis, not the diplomacy." },
  { ...e('corn_pollination_heat', 'Heat dome parks over the corn belt', 'ags',
    'Pollination at risk — corn rallies with the forecast',
    () => ({ varDelta: { harvest: -3 }, priceImpact: { CORN: 0.04, SOYBEAN: 0.02 }, log: 'Corn belt heat dome' }), 0.6),
    why: "Corn yield is decided in roughly two weeks of July pollination — days above 35C with warm nights sterilise pollen, and yield lost then is lost for good. The US supplies around a third of world corn exports, so the market trades the weather model runs twice a day, repricing on every shift in the GFS and ECMWF. Beans tag along, though their critical month is August. Weather markets end when the forecast breaks: the professionals sell the rain, not the high." },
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
    // M2 — physical closure: Middle East barrels reroute round the Cape, the
    // chain's freight premium ramps toward +28 and decays as it reopens, and
    // Rotterdam draws. Wheat stays a direct sympathy impact (grain flows are
    // outside the modelled chain).
    apply: () => ({
      physicalEffect: { closeChokepoint: { chokepoint: 'suez', days: 14 } },
      priceImpact: { WHEAT: 0.03 },
      cascade: [
        { offset: 7, log: 'Partial reopening rumours' },
        { offset: 14, log: 'Full reopening' }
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
    // M2 — the closure is a PHYSICAL fact: Middle East seaborne supply into
    // Rotterdam thins, the chain's geo/freight premiums ramp and decay, and
    // crude reprices through those channels plus the inventory draw that
    // follows. Only the gas sympathy move stays as a direct impact (gas is
    // outside the modelled chain). Cascades become narration — the unwind
    // happens physically when the strait reopens.
    apply: () => ({
      physicalEffect: { closeChokepoint: { chokepoint: 'hormuz', days: 12 } },
      priceImpact: { NATGAS: 0.05 },
      cascade: [
        { offset: 4, log: 'War-risk insurance premiums spike further' },
        { offset: 12, log: 'Escort convoys resume transit — premium partly unwinds' },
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
  if (ev.id === 'permian_freeze' && isWinter) w *= 3
  if (ev.id === 'permian_freeze' && !isWinter) w *= 0.05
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
