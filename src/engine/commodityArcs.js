// Commodity Storylines — multi-episode narrative arcs that play out over 2-4 weeks.
// Each arc has phases that fire on a day-interval schedule, applying variable and
// price impacts and giving the player advance intel on likely direction.

// varImpact keys are matched to the real coefficients each commodity actually
// reads (see PRICE_COEFFS in commodities.js) — e.g. CRUDE responds to
// opec/eia/refinery/geo, WHEAT to blackSea/harvest/foodAlert, COPPER to
// pmi/infra/mineDisrupt/ev. These used to reference phantom keys
// (supply_shock/demand_shock/equity_risk) that don't exist anywhere in
// engine/variables.js — each varImpact silently created an orphaned field in
// state.variables that nothing ever reads, and 'OIL' isn't a real commodity
// id (it's CRUDE), so every priceImpact.OIL was silently dropped by the
// `if (prices[k] != null)` guard in store.jsx. Every phase below now moves a
// real variable that actually feeds this commodity's price drift.

export const ARC_TEMPLATES = [
  {
    id: 'oil_war',
    title: 'The Oil War',
    commodity: 'CRUDE',
    minRankTier: 1,
    signal: 'long',
    signalRationale: 'Supply disruption and geopolitical risk both favour long oil.',
    phases: [
      {
        title: 'Tensions Rising',
        summary: 'Diplomatic relations between two major oil-producing nations have deteriorated sharply. Markets are beginning to price in a risk premium.',
        varImpact: { geo: 3 }, priceImpact: { CRUDE: 0.03 }, daysUntilNext: 5, varImpactLabel: 'geo +3',
      },
      {
        title: 'Sanctions Threatened',
        summary: "The US has threatened coordinated sanctions on crude exports from the region. OPEC is holding an emergency session.",
        varImpact: { opec: 4, geo: 2 }, priceImpact: { CRUDE: 0.05, NATGAS: 0.02 }, daysUntilNext: 5, varImpactLabel: 'opec +4, geo +2',
      },
      {
        title: 'Conflict Escalates',
        summary: "Armed conflict has broken out near key pipeline infrastructure. Lloyd's of London is adding war risk premiums to shipping insurance.",
        varImpact: { geo: 5, opec: 6 }, priceImpact: { CRUDE: 0.08, SILVER: 0.03 }, daysUntilNext: 7, varImpactLabel: 'geo +5, opec +6',
      },
      {
        title: 'Ceasefire Agreed',
        summary: 'A UN-brokered ceasefire has been signed. Markets are exhaling — but the structural supply gap remains for at least a quarter.',
        varImpact: { geo: -4, opec: -2 }, priceImpact: { CRUDE: -0.04 }, daysUntilNext: null, varImpactLabel: 'geo −4',
      },
    ],
  },
  {
    id: 'gold_rush',
    title: 'The Gold Rush',
    commodity: 'GOLD',
    minRankTier: 1,
    signal: 'long',
    signalRationale: 'Central bank demand surge and falling real yields create a textbook long setup.',
    phases: [
      {
        title: 'Central Bank Pivot',
        summary: "The Fed's tone has shifted meaningfully dovish. Real yields are turning negative. Safe-haven assets are stirring.",
        varImpact: { realRate: -0.4 }, priceImpact: { GOLD: 0.04, SILVER: 0.03 }, daysUntilNext: 6, varImpactLabel: 'real rate −0.4',
      },
      {
        title: 'ETF Inflows Surge',
        summary: 'Gold ETF inflows have hit a four-year high. Retail and institutional buyers are both pulling in the same direction.',
        varImpact: { cbBuying: 3 }, priceImpact: { GOLD: 0.05 }, daysUntilNext: 5, varImpactLabel: 'CB buying +3',
      },
      {
        title: 'Central Bank Buying',
        summary: 'China and emerging market central banks have reported record gold purchases in Q1. Structural demand is outstripping mine supply.',
        varImpact: { cbBuying: 5 }, priceImpact: { GOLD: 0.07, SILVER: 0.05 }, daysUntilNext: 7, varImpactLabel: 'CB buying +5',
      },
      {
        title: 'Consolidation',
        summary: 'Gold has hit technical resistance. The rally pauses as profit-taking sets in. Fundamentals remain bullish but the easy move has been made.',
        varImpact: { cbBuying: -2 }, priceImpact: { GOLD: -0.03 }, daysUntilNext: null, varImpactLabel: 'CB buying −2',
      },
    ],
  },
  {
    id: 'wheat_crisis',
    title: 'The Bread Basket Burns',
    commodity: 'WHEAT',
    minRankTier: 0,
    signal: 'long',
    signalRationale: 'Crop shortfalls and export restrictions create sustained supply-side pressure.',
    phases: [
      {
        title: 'Drought Conditions',
        summary: "Unusually dry conditions are spreading across Ukraine's wheat belt. USDA has issued a first crop stress advisory.",
        varImpact: { harvest: -3 }, priceImpact: { WHEAT: 0.05, CORN: 0.03 }, daysUntilNext: 5, varImpactLabel: 'harvest −3',
      },
      {
        title: 'Export Restrictions',
        summary: "Russia has announced emergency export quotas. Egypt, the world's largest wheat importer, is scrambling to secure alternative supply.",
        varImpact: { blackSea: 5, geo: 2 }, priceImpact: { WHEAT: 0.09 }, daysUntilNext: 6, varImpactLabel: 'Black Sea +5, geo +2',
      },
      {
        title: 'Food Security Alarm',
        summary: 'The UN has issued a food security warning for 12 nations. Governments are building strategic reserves at any price.',
        varImpact: { foodAlert: 4 }, priceImpact: { WHEAT: 0.06, CORN: 0.04 }, daysUntilNext: 6, varImpactLabel: 'food alert +4',
      },
      {
        title: 'New Crop Hopes',
        summary: 'Rainfall has returned to key growing regions. New season planting is progressing well. The crisis premium begins to deflate.',
        varImpact: { harvest: 4 }, priceImpact: { WHEAT: -0.06 }, daysUntilNext: null, varImpactLabel: 'harvest +4',
      },
    ],
  },
  {
    id: 'copper_supercycle',
    title: 'The Green Metal Surge',
    commodity: 'COPPER',
    minRankTier: 2,
    signal: 'long',
    signalRationale: 'Green energy demand is structurally underpriced in copper supply forecasts.',
    phases: [
      {
        title: 'EV Demand Wake-Up',
        summary: "Electric vehicle sales have smashed forecasts for the third consecutive quarter. Analysts are revising copper demand models sharply upward.",
        varImpact: { ev: 4 }, priceImpact: { COPPER: 0.05 }, daysUntilNext: 6, varImpactLabel: 'EV demand +4',
      },
      {
        title: 'Grid Investment Wave',
        summary: 'Major government green infrastructure packages are being signed. Grid modernisation alone could absorb 15% of annual copper output.',
        varImpact: { infra: 5 }, priceImpact: { COPPER: 0.07, SILVER: 0.04 }, daysUntilNext: 7, varImpactLabel: 'infra +5',
      },
      {
        title: 'Mine Supply Crunch',
        summary: "Chile and Peru — accounting for 40% of global supply — are both facing permitting delays and water restrictions on new mine expansions.",
        varImpact: { mineDisrupt: 5 }, priceImpact: { COPPER: 0.09 }, daysUntilNext: 7, varImpactLabel: 'mine disruption +5',
      },
      {
        title: 'Recycling Response',
        summary: 'High prices have unlocked a surge in copper recycling and scrap collection. Secondary supply is meeting some of the shortfall.',
        varImpact: { mineDisrupt: -3 }, priceImpact: { COPPER: -0.04 }, daysUntilNext: null, varImpactLabel: 'mine disruption −3',
      },
    ],
  },
  {
    id: 'natgas_crunch',
    title: 'The Energy Crunch',
    commodity: 'NATGAS',
    minRankTier: 1,
    signal: 'long',
    signalRationale: 'Supply tightness heading into winter with low storage creates a high-conviction seasonal trade.',
    phases: [
      {
        title: 'Storage Deficit',
        summary: "European gas storage is 18% below the 5-year average heading into October. Any cold snap will expose the tightness immediately.",
        varImpact: { storage: -4 }, priceImpact: { NATGAS: 0.07 }, daysUntilNext: 5, varImpactLabel: 'storage −4',
      },
      {
        title: 'Pipeline Disruption',
        summary: 'Unplanned maintenance on the Trans-Baltic pipeline has cut flows by 30%. LNG spot prices are spiking in Asia and Europe simultaneously.',
        varImpact: { storage: -6, geo: 3 }, priceImpact: { NATGAS: 0.12, CRUDE: 0.03 }, daysUntilNext: 6, varImpactLabel: 'storage −6, geo +3',
      },
      {
        title: 'Demand Rationing',
        summary: 'Industrial users are being asked to reduce consumption. Several aluminium and fertiliser plants have curtailed production.',
        varImpact: { storage: -3 }, priceImpact: { NATGAS: 0.10 }, daysUntilNext: 7, varImpactLabel: 'storage −3',
      },
      {
        title: 'Emergency LNG Procurement',
        summary: 'Emergency LNG cargoes have been redirected from Asia to Europe. Storage is rebuilding. The acute phase of the crisis is over.',
        varImpact: { storage: 5, geo: -2 }, priceImpact: { NATGAS: -0.08 }, daysUntilNext: null, varImpactLabel: 'storage +5',
      },
    ],
  },
  {
    id: 'atomic_revival',
    title: 'The Atomic Revival',
    commodity: 'URANIUM',
    minRankTier: 1,
    signal: 'long',
    signalRationale: 'Reactor restarts and utility term-contracting are colliding with a mine supply base that spent a decade shrinking.',
    phases: [
      { title: 'Restart Approvals', summary: "Japan's nuclear regulator has cleared three more reactors for restart, and Germany has quietly extended the life of its remaining plants. Utilities are re-reading their fuel contracts.", varImpact: { indDemand: 2 }, priceImpact: { URANIUM: 0.04 }, daysUntilNext: 5, varImpactLabel: 'industrial demand +2' },
      { title: 'Term Market Awakens', summary: 'Contracted uranium volumes have hit a decade high as US utilities return to the term market. Cameco says it will not restart idled capacity to chase spot.', varImpact: { indDemand: 3 }, priceImpact: { URANIUM: 0.05 }, daysUntilNext: 6, varImpactLabel: 'industrial demand +3' },
      { title: 'Kazatomprom Cuts Guidance', summary: 'Kazatomprom, supplier of 40% of world output, has cut production guidance citing a sulphuric acid shortage. The Sprott physical trust is absorbing what little spot material remains.', varImpact: { geo: 3, indDemand: 2 }, priceImpact: { URANIUM: 0.09 }, daysUntilNext: 7, varImpactLabel: 'geo +3, industrial demand +2' },
      { title: 'Spot Overshoot', summary: 'Utilities have stepped back from a spot price they call unworkable, and carry traders are taking profits. The term-market story is intact; the froth is not.', varImpact: { indDemand: -2 }, priceImpact: { URANIUM: -0.05 }, daysUntilNext: null, varImpactLabel: 'industrial demand −2' },
    ],
  },
  {
    id: 'cocoa_fever',
    title: 'The Cocoa Fever',
    commodity: 'COCOA',
    minRankTier: 0,
    signal: 'long',
    signalRationale: "West Africa grows 60% of the world's cocoa and both crop and logistics are failing at once.",
    phases: [
      { title: 'Harmattan Damage', summary: 'A harsh harmattan season has stressed trees across Ivory Coast and Ghana, and black pod disease is spreading in the wetter districts. Early pod counts are poor.', varImpact: { harvest: -3 }, priceImpact: { COCOA: 0.05 }, daysUntilNext: 5, varImpactLabel: 'harvest −3' },
      { title: 'Port Arrivals Collapse', summary: "Bean arrivals at Abidjan and San Pedro are running 28% behind last season. Ghana's Cocobod has begun rolling forward contracts it cannot deliver.", varImpact: { harvest: -3, foodAlert: 2 }, priceImpact: { COCOA: 0.06 }, daysUntilNext: 6, varImpactLabel: 'harvest −3, food alert +2' },
      { title: 'Grinders Scramble', summary: 'Major grinders have suspended forward sales, and chocolate makers are hedging cover out to 2028. The market is trading on arrivals data no one believes.', varImpact: { harvest: -2, foodAlert: 3 }, priceImpact: { COCOA: 0.08 }, daysUntilNext: 6, varImpactLabel: 'harvest −2, food alert +3' },
      { title: 'Mid-Crop Relief', summary: 'Rains have arrived early and the mid-crop looks better than feared. Confectioners are shrinking bars and reformulating — demand destruction is doing the rest.', varImpact: { harvest: 3 }, priceImpact: { COCOA: -0.05 }, daysUntilNext: null, varImpactLabel: 'harvest +3' },
    ],
  },
  {
    id: 'property_chill',
    title: 'The Property Chill',
    commodity: 'IRON_ORE',
    minRankTier: 2,
    signal: 'short',
    signalRationale: 'Chinese property construction drives a third of global steel demand and it is contracting faster than mills can adjust.',
    phases: [
      { title: 'New Starts Slide', summary: 'Chinese property new starts are down 22% year on year and land sales have stalled in second-tier cities. Rebar inventories are building through what should be peak season.', varImpact: { pmi: -1 }, priceImpact: { IRON_ORE: -0.04 }, daysUntilNext: 5, varImpactLabel: 'PMI −1' },
      { title: 'Mill Margins Turn Negative', summary: 'Blast furnaces in Tangshan are idling as steel margins go negative. Port stockpiles at Qingdao have risen for six consecutive weeks.', varImpact: { pmi: -1, infra: -2 }, priceImpact: { IRON_ORE: -0.05 }, daysUntilNext: 6, varImpactLabel: 'PMI −1, infra −2' },
      { title: 'Developer Default', summary: 'A top-five Chinese developer has missed an offshore bond coupon. Pre-sales are freezing nationwide as buyers wait to see who else is insolvent.', varImpact: { infra: -3, pmi: -1 }, priceImpact: { IRON_ORE: -0.08, COPPER: -0.03 }, daysUntilNext: 7, varImpactLabel: 'infra −3, PMI −1' },
      { title: 'The Policy Put', summary: 'Beijing has cut rates and announced a special bond quota for infrastructure. It will not save the developers, but the market never fights the stimulus headline on day one.', varImpact: { infra: 2 }, priceImpact: { IRON_ORE: 0.04 }, daysUntilNext: null, varImpactLabel: 'infra +2' },
    ],
  },
  {
    id: 'lithium_hangover',
    title: 'The Lithium Hangover',
    commodity: 'LITHIUM',
    minRankTier: 2,
    signal: 'short',
    signalRationale: 'Supply built for an EV adoption curve that has flattened, and the destocking cycle has only just begun.',
    phases: [
      { title: 'The Supply Wave Lands', summary: 'New capacity in Australia, Chile and Chinese lepidolite is arriving simultaneously — the projects sanctioned at the 2022 peak. Spodumene auction prices have started slipping.', varImpact: { mineDisrupt: -2 }, priceImpact: { LITHIUM: -0.05 }, daysUntilNext: 5, varImpactLabel: 'mine disruption −2' },
      { title: 'EV Demand Disappoints', summary: 'Western carmakers are cutting EV prices into rising dealer inventories, and two flagship battery plant expansions have been deferred. Demand forecasts are coming down, not up.', varImpact: { ev: -3 }, priceImpact: { LITHIUM: -0.06 }, daysUntilNext: 6, varImpactLabel: 'EV demand −3' },
      { title: 'Destocking Cascade', summary: 'Cathode makers are running inventories down rather than buying, and spot carbonate has fallen through the marginal cost of Chinese lepidolite. Producers are selling into a bidless market.', varImpact: { ev: -2, mineDisrupt: -2 }, priceImpact: { LITHIUM: -0.09 }, daysUntilNext: 7, varImpactLabel: 'EV demand −2, mine disruption −2' },
      { title: 'The Cost Curve Bites', summary: 'Two Australian mines have gone to care and maintenance and lepidolite converters are shutting. The cure for low prices is arriving on schedule.', varImpact: { mineDisrupt: 3 }, priceImpact: { LITHIUM: 0.05 }, daysUntilNext: null, varImpactLabel: 'mine disruption +3' },
    ],
  },
  {
    id: 'smelter_squeeze',
    title: 'The Smelter Squeeze',
    commodity: 'ALUMINIUM',
    minRankTier: 1,
    signal: 'long',
    signalRationale: 'Aluminium is congealed electricity, and electricity is repricing faster than smelters can pass it on.',
    phases: [
      { title: 'Power Prices Bite', summary: 'European baseload power has doubled in six weeks on tight gas supply. Smelters, which take 15 megawatt-hours per tonne, are the first industrial casualties.', varImpact: { lng: 2 }, priceImpact: { TTF_GAS: 0.05, ALUMINIUM: 0.03 }, daysUntilNext: 5, varImpactLabel: 'LNG +2' },
      { title: 'Curtailments Announced', summary: '1.1 million tonnes of annualised European smelting capacity is now offline, with Yunnan hydropower rationing taking Chinese output down too. Physical buyers are quietly covering forward.', varImpact: { indDemand: 3 }, priceImpact: { ALUMINIUM: 0.06 }, daysUntilNext: 6, varImpactLabel: 'industrial demand +3' },
      { title: 'Stocks Run Dry', summary: 'LME warehouse inventories have fallen to a two-decade low and the Rotterdam duty-paid premium has doubled. Zinc smelters are announcing the same arithmetic.', varImpact: { indDemand: 4 }, priceImpact: { ALUMINIUM: 0.08, ZINC: 0.03 }, daysUntilNext: 7, varImpactLabel: 'industrial demand +4' },
      { title: 'Restarts Priced In', summary: 'Power prices have halved from the peak and two smelters have confirmed restart dates. A smelter takes nine months to bring back — but the market is already trading the restart, not the calendar.', varImpact: { indDemand: -3, lng: -2 }, priceImpact: { ALUMINIUM: -0.05 }, daysUntilNext: null, varImpactLabel: 'industrial demand −3, LNG −2' },
    ],
  },
  {
    id: 'catalyst_cliff',
    title: 'The Catalyst Cliff',
    commodity: 'PALLADIUM',
    minRankTier: 3,
    signal: 'short',
    signalRationale: 'Four-fifths of palladium demand is petrol-engine autocatalysts, a market that electrification is structurally retiring.',
    phases: [
      { title: 'The EV Milestone', summary: 'Battery-electric vehicles have taken 25% of new European registrations for the first time. Every one of them ships without the palladium-loaded catalyst a petrol car requires.', varImpact: { ev: 3 }, priceImpact: { PALLADIUM: -0.04 }, daysUntilNext: 5, varImpactLabel: 'EV demand +3' },
      { title: 'The Substitution Quietly Compounds', summary: 'Carmakers are swapping palladium for cheaper platinum in petrol catalysts at scale — an engineering change that took three years and is now irreversible. Platinum is the other side of this trade.', varImpact: { ev: 2, indDemand: -2 }, priceImpact: { PALLADIUM: -0.05, PLATINUM: 0.03 }, daysUntilNext: 6, varImpactLabel: 'EV demand +2, industrial demand −2' },
      { title: 'Forecast Capitulation', summary: 'Johnson Matthey has moved its palladium balance to structural surplus through 2030. Speculative length built over a decade of deficits is liquidating into a market with few natural buyers.', varImpact: { indDemand: -3 }, priceImpact: { PALLADIUM: -0.08 }, daysUntilNext: 7, varImpactLabel: 'industrial demand −3' },
      { title: 'The Squeeze Reminder', summary: 'A smelter outage at Norilsk, source of 40% of world supply, has caught the crowded short. The structural story is unchanged; the lesson about concentration risk in supply is not.', varImpact: { mineDisrupt: 3 }, priceImpact: { PALLADIUM: 0.05 }, daysUntilNext: null, varImpactLabel: 'mine disruption +3' },
    ],
  },
  {
    id: 'sweet_glut',
    title: 'The Sweet Glut',
    commodity: 'SUGAR',
    minRankTier: 1,
    signal: 'short',
    signalRationale: 'Record Brazilian output and returning Indian exports are landing on a market still priced for scarcity.',
    phases: [
      { title: 'Record Crush', summary: "UNICA data shows Brazil's Centre-South cane crush running at a record, with mills maximising sugar over ethanol. The market is still carrying last year's shortage premium.", varImpact: { harvest: 3 }, priceImpact: { SUGAR: -0.04 }, daysUntilNext: 5, varImpactLabel: 'harvest +3' },
      { title: 'India Reopens the Taps', summary: 'A strong monsoon has rebuilt Indian stocks and New Delhi has released a 4-million-tonne export quota. The world\'s second producer is back in the sellers\' queue.', varImpact: { harvest: 3 }, priceImpact: { SUGAR: -0.06 }, daysUntilNext: 6, varImpactLabel: 'harvest +3' },
      { title: 'Santos Backs Up', summary: 'Sixty vessels are queued off Santos waiting to load, and the white sugar premium has collapsed. Physical sellers are undercutting the futures curve to move volume.', varImpact: { harvest: 4 }, priceImpact: { SUGAR: -0.07 }, daysUntilNext: 7, varImpactLabel: 'harvest +4' },
      { title: 'The Ethanol Floor', summary: 'Rallying oil has flipped mill economics towards ethanol, and a dry spell is trimming next season\'s cane. Sugar found its floor where the energy market said it would.', varImpact: { harvest: -3 }, priceImpact: { SUGAR: 0.04 }, daysUntilNext: null, varImpactLabel: 'harvest −3' },
    ],
  },
  {
    id: 'solar_squeeze',
    title: 'The Solar Squeeze',
    commodity: 'SILVER',
    minRankTier: 1,
    signal: 'long',
    signalRationale: 'Photovoltaics have become the largest industrial use of silver and panel demand is growing faster than mine supply.',
    phases: [
      { title: 'The Installation Boom', summary: "Global solar capacity forecasts have been revised up 30% for the year. At roughly 500,000 ounces per gigawatt, the panel makers' order books are a silver demand shock in disguise.", varImpact: { indDemand: 2 }, priceImpact: { SILVER: 0.04 }, daysUntilNext: 6, varImpactLabel: 'industrial demand +2' },
      { title: 'Vaults Drain', summary: 'LBMA London vault holdings have fallen for a ninth consecutive month, and Shanghai silver is trading at a persistent premium over London. Metal is moving east and not coming back.', varImpact: { indDemand: 3 }, priceImpact: { SILVER: 0.05 }, daysUntilNext: 5, varImpactLabel: 'industrial demand +3' },
      { title: 'Lease Rates Spike', summary: 'Silver lease rates have jumped to levels last seen in 1998 as industrial users hoard physical. The paper market is discovering how little free-floating metal underpins it.', varImpact: { indDemand: 4 }, priceImpact: { SILVER: 0.08, GOLD: 0.02 }, daysUntilNext: 7, varImpactLabel: 'industrial demand +4' },
      { title: 'Thrifting Sets In', summary: 'Cell manufacturers have cut silver loadings per watt by a fifth, with copper-plating trials accelerating. High prices are curing high prices, one engineering revision at a time.', varImpact: { indDemand: -3 }, priceImpact: { SILVER: -0.04 }, daysUntilNext: null, varImpactLabel: 'industrial demand −3' },
    ],
  },
]

/**
 * Roll for a new arc to start. Returns an arc template or null.
 * Only fires if no arc is currently active.
 */
export function rollNewArc(rng, state) {
  if (state.activeArc?.active) return null
  if (rng() > 0.015) return null  // ~1.5% chance per day ≈ one arc every ~67 days

  const RANK_TIER = { intern: 0, graduate: 0, analyst: 1, junior: 2, trader: 2, senior: 3, vp: 3, partner: 4 }
  const rankTier = RANK_TIER[state.rank] ?? 0
  const completed = state.completedArcs || []
  const eligible = ARC_TEMPLATES.filter(a =>
    a.minRankTier <= rankTier && !completed.includes(a.id)
  )
  if (eligible.length === 0) return null

  const pick = eligible[Math.floor(rng() * eligible.length)]
  return {
    ...pick,
    currentPhase: 0,
    nextPhaseDay: (state.dayIndex ?? 365) + 5,
    active: true,
    startDay: state.dayIndex ?? 365,
    phases: pick.phases.map(p => ({ ...p, completed: false })),
  }
}

/**
 * Advance the active arc if the next phase day has been reached.
 * Returns { arc, varDelta, priceImpact, log } or null if no change.
 */
export function advanceArc(arc, dayIndex) {
  if (!arc?.active) return null
  if (dayIndex < arc.nextPhaseDay) return null

  const phase = arc.phases[arc.currentPhase]
  if (!phase) return null

  const nextPhaseIndex = arc.currentPhase + 1
  const isLast = nextPhaseIndex >= arc.phases.length

  const updatedArc = {
    ...arc,
    phases: arc.phases.map((p, i) => i === arc.currentPhase ? { ...p, completed: true } : p),
    currentPhase: isLast ? arc.currentPhase : nextPhaseIndex,
    nextPhaseDay: isLast ? null : dayIndex + (arc.phases[nextPhaseIndex]?.daysUntilNext ?? 5),
    active: !isLast,
  }

  return {
    arc: updatedArc,
    varDelta: phase.varImpact || {},
    priceImpact: phase.priceImpact || {},
    log: `[${arc.title}] ${phase.title}`,
    completed: isLast,
    arcId: arc.id,
  }
}
