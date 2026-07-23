// Geopolitical Crisis Events — sudden market-moving events with a 48h positioning window.
// Each event is a template with seeded probability rolls.

const CRISIS_TEMPLATES = [
  {
    id: 'opec_surprise_cut',
    headline: 'OPEC+ Agrees Surprise 1.5 mb/d Production Cut',
    type: 'supply_shock',
    commodity: 'CRUDE',
    secondaryComm: 'NATGAS',
    priceImpact: 0.07,
    varDelta: { opec: 6 },
    windowDays: 2,
    narrative: 'Ministers in Riyadh reached a consensus faster than markets expected. The coordinated cut signals political will to keep the floor under oil, and the knock-on for gas markets is already being priced.',
    minDaysPlayed: 20,
    weight: 1.2,
    why: "A surprise OPEC+ cut is one of the most powerful supply shocks in commodity markets — 1.5 mb/d represents roughly 1.5% of global oil consumption removed from the market in a single decision. The 'surprise' element is crucial: the market had not priced in the cut, so the entire move reprices crude immediately on the announcement. Traders have a 48-hour window because the initial spike often overshoots — the real question is how much of the cut will actually be implemented versus announced.",
  },
  {
    id: 'us_sanctions_russia',
    headline: 'US Expands Sanctions — Russian Energy Exports Targeted',
    type: 'sanctions',
    commodity: 'CRUDE',
    secondaryComm: null,
    priceImpact: 0.05,
    varDelta: { geo: 4 },
    windowDays: 2,
    narrative: 'The Treasury Department issued new designations covering three major Russian export routes. European buyers are scrambling for alternative supply, and the disruption window could be wider than the headline suggests.',
    minDaysPlayed: 30,
    weight: 0.8,
    why: "Russia exports approximately 5 million barrels of crude per day, making it the world's second-largest exporter — US sanctions targeting specific export routes, shipping companies, or insurance providers can effectively strand significant volumes of oil that buyers cannot legally purchase. European refineries designed to process Russian Urals crude face the most acute challenge since they cannot easily switch feedstock grades. Traders watch which specific entities are sanctioned, because secondary sanctions on third-country buyers are the mechanism that gives US designations real teeth.",
  },
  {
    id: 'china_demand_surge',
    headline: 'China Posts Surprise 8.4% GDP — Commodity Demand Revisions Surge',
    type: 'demand_surge',
    commodity: 'COPPER',
    secondaryComm: 'CRUDE',
    priceImpact: 0.06,
    varDelta: { pmi: 2 },
    windowDays: 2,
    narrative: 'The Q2 print came in well above the 6.8% consensus. Infrastructure spending has accelerated beyond official targets, and base metals are the first beneficiary — copper is already moving in Shanghai.',
    minDaysPlayed: 15,
    weight: 1.0,
    why: "China accounts for approximately 50% of global copper consumption and 15% of global oil demand, so a significant GDP beat immediately triggers upward revisions to commodity demand forecasts across every major bank and trading house. The surprise element drives immediate buying in Shanghai copper futures (SHFE) — often before Western markets open — and the move typically carries through when LME opens as European traders follow the Asian lead. Positioning ahead of China GDP prints is one of the most widely traded macro events in commodity markets.",
  },
  {
    id: 'panama_canal_closure',
    headline: 'Panama Canal Closes to Large Tankers — Shipping Routes Disrupted',
    type: 'disruption',
    commodity: 'CRUDE',
    secondaryComm: null,
    priceImpact: 0.04,
    varDelta: { freight: 8 },
    windowDays: 3,
    narrative: 'Low water levels have forced the Canal Authority to restrict draught limits on Panamax-class vessels. Rerouting around Cape Horn adds 14 days to transit times and is already pushing freight rates higher.',
    minDaysPlayed: 10,
    weight: 0.9,
    why: "The Panama Canal handles about 6% of world trade and is especially critical for US Gulf Coast crude exports to Asia and LNG flows from the US to Pacific markets. Drought-induced water restrictions — like those in 2023 that cut daily transits from 36 to 22 vessels — create a bottleneck that delays cargoes and forces expensive re-routing around Cape Horn. The 3-day positioning window reflects the physical market: existing cargoes in transit are immediately affected, but the full supply disruption takes days to materialise as voyage times lengthen.",
  },
  {
    id: 'ukraine_wheat_ban',
    headline: 'Ukraine Bans Wheat Exports Amid Domestic Shortage Fears',
    type: 'supply_shock',
    commodity: 'WHEAT',
    secondaryComm: null,
    priceImpact: 0.09,
    varDelta: { blackSea: 4 },
    windowDays: 2,
    narrative: 'The agriculture ministry cited domestic food security concerns after a poor harvest season. Ukraine represents roughly 10% of global wheat exports — the shortfall will be felt most acutely in North Africa and the Middle East.',
    minDaysPlayed: 10,
    weight: 1.0,
    why: "Ukraine exports around 20 million tonnes of wheat annually — roughly 10% of global trade — making an export ban one of the most disruptive agricultural policy events possible for global food prices. Countries like Egypt, Turkey, and Lebanon that rely heavily on Ukrainian wheat have no immediate alternative and must bid aggressively for US, EU, or Australian wheat, driving Chicago CBOT futures sharply higher. The 9% price impact reflects the severity: export bans create genuine physical scarcity, not just speculative positioning.",
  },
  {
    id: 'chile_copper_strike',
    headline: 'Escondida Mine Workers Begin Indefinite Strike',
    type: 'supply_shock',
    commodity: 'COPPER',
    secondaryComm: null,
    priceImpact: 0.05,
    varDelta: { mineDisrupt: 5 },
    windowDays: 3,
    narrative: 'Workers at the world\'s largest copper mine walked off the job after pay talks collapsed. Historical precedent suggests stoppages here last 2-4 weeks. The LME copper price is already reflecting a supply risk premium.',
    minDaysPlayed: 15,
    weight: 0.85,
    why: "The Escondida mine in northern Chile produces roughly 5% of global copper supply — a single mine strike is equivalent to removing an entire mid-sized nation's copper output from the market. The 44-day Escondida strike in 2017 became a textbook case study: copper rallied sharply and held gains even as the market debated whether stockpiled concentrate would cushion the loss. Traders assess the length of prior strikes, worker demands versus company offers, and LME inventory levels to judge how much the physical market can absorb before prices break higher.",
  },
  {
    id: 'fed_pivot_gold',
    headline: 'Fed Chair Signals Early Rate Cuts — Gold Breaks Out',
    type: 'demand_surge',
    commodity: 'GOLD',
    secondaryComm: null,
    priceImpact: 0.05,
    varDelta: { realRate: -0.8 },
    windowDays: 2,
    narrative: 'The Chair\'s congressional testimony contained language markets interpreted as more dovish than expected. Dollar-denominated gold moved immediately, and inflows into ETFs accelerated within the hour.',
    minDaysPlayed: 20,
    weight: 1.0,
    why: "Gold's price is fundamentally driven by real interest rates — the yield on inflation-protected government bonds (TIPS). When the Fed signals rate cuts, real rates fall, reducing the opportunity cost of holding gold (which pays no yield) relative to bonds. The pivot also weakens the dollar, making gold cheaper for foreign buyers and mechanically lifting its dollar price. ETF inflows typically accelerate within hours as systematic funds rebalance their models — giving traders a 48-hour window to ride the wave before positioning becomes crowded.",
  },
  {
    id: 'middle_east_escalation',
    headline: 'Regional Escalation Raises Strait of Hormuz Risk Premium',
    type: 'supply_shock',
    commodity: 'CRUDE',
    secondaryComm: 'NATGAS',
    priceImpact: 0.08,
    varDelta: { geo: 5 },
    windowDays: 2,
    narrative: 'Drone strikes on shipping in the Gulf of Oman have reignited risk premium in oil markets. Around 20% of global oil trade transits this chokepoint — even the threat of closure moves prices materially.',
    minDaysPlayed: 25,
    weight: 1.1,
    why: "The Strait of Hormuz is irreplaceable — there is no viable alternative route for the 20 million barrels per day of crude that Saudi Arabia, Iraq, UAE, Kuwait, and Iran export through it. Even a partial disruption from drone attacks, tanker seizures, or naval confrontation forces tanker insurers to raise war-risk premiums dramatically and may cause ships to divert, creating immediate tightness in European and Asian markets. The risk premium embedded in crude futures during Hormuz incidents historically ranges from $5-15/barrel and can spike far higher if escalation appears serious.",
  },
]

/**
 * Roll for a geopolitical crisis event. Returns an event object or null.
 * Probability ~1/60 days (1.7%), weighted by template.
 */
export function rollGeopoliticalCrisis(rng, state) {
  if (state.daysPlayed < 10) return null
  // Don't roll if one is already active
  if (state.geopoliticalCrisis) return null

  const roll = rng()
  if (roll >= 0.017) return null  // ~1/60 chance

  const eligible = CRISIS_TEMPLATES.filter(t =>
    (state.daysPlayed >= (t.minDaysPlayed || 0)) &&
    !(state.completedGeopoliticalCrises || []).includes(t.id)
  )
  if (eligible.length === 0) return null

  // Weighted selection
  const totalWeight = eligible.reduce((s, t) => s + (t.weight || 1), 0)
  let pick = rng() * totalWeight
  for (const t of eligible) {
    pick -= (t.weight || 1)
    if (pick <= 0) return { ...t, dayIndex: state.dayIndex }
  }
  return { ...eligible[eligible.length - 1], dayIndex: state.dayIndex }
}
