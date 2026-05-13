// Market Storyline Engine
// 2-week narrative arcs for each commodity — builds over ~10 game days toward a resolution.
// Students can read the escalating headlines and position accordingly.

export const STORYLINES = [
  // ---- CRUDE OIL ----
  {
    id: 'opec_compliance_crisis',
    commodity: 'CRUDE',
    title: 'OPEC Compliance Crisis',
    teaser: 'Compliance data shows cracks in the coalition...',
    days: [
      { day: 1, headline: 'Iraq overproduces for third straight month, IEA data shows', hint: 'Watch compliance data closely this week', direction: null },
      { day: 2, headline: 'Saudi Arabia warns coalition partners about quota violations', hint: 'Tension rising between key producers', direction: null },
      { day: 3, headline: 'UAE defends its output levels, cites domestic demand growth', hint: 'Coalition unity fracturing', direction: null },
      { day: 4, headline: 'OPEC secretariat calls emergency compliance review', hint: 'Market starting to price in uncertainty', direction: 'long' },
      { day: 5, headline: 'Leaked minutes show sharp disagreement at last OPEC meeting', hint: 'Signal is building — consider your position', direction: 'long' },
      { day: 6, headline: 'Saudi Arabia threatens to flood market if compliance fails', hint: 'Binary outcome approaching — stay alert', direction: null },
      { day: 7, headline: 'Nigeria and Libya also exceed quotas — coalition fraying badly', hint: 'Three major producers over quota is historically bearish', direction: null },
      { day: 8, headline: 'Emergency OPEC+ summit announced for next week', hint: 'Summit is make-or-break for the production pact', direction: 'long' },
      { day: 9, headline: 'Russia signals support for extended cuts ahead of summit', hint: 'Russia backing cuts is a bullish catalyst', direction: 'long' },
      { day: 10, headline: 'Markets hold breath ahead of OPEC summit — crude range-bound', hint: 'Resolution imminent — this is the window to act', direction: 'long' },
    ],
    resolution: {
      bullish: { probability: 0.55, description: 'Emergency OPEC cut announced — crude spikes on reduced supply outlook', priceMove: '+8%' },
      bearish: { probability: 0.45, description: 'Coalition fractures, production ramps — crude falls on oversupply fears', priceMove: '-6%' }
    },
    educationalNote: 'OPEC compliance directly affects global crude supply. When member nations exceed quotas, more oil reaches the market, depressing prices. A united, compliant OPEC supports prices by restricting supply below demand.'
  },

  {
    id: 'strategic_reserve_release',
    commodity: 'CRUDE',
    title: 'Strategic Reserve Release',
    teaser: 'Inflation concerns push governments toward emergency oil supplies...',
    days: [
      { day: 1, headline: 'US CPI data shows energy component at 3-year high', hint: 'Political pressure on energy prices building', direction: null },
      { day: 2, headline: 'White House calls energy executives to discuss price relief', hint: 'Watch for policy response signals', direction: null },
      { day: 3, headline: 'IEA member states discuss coordinated strategic reserve action', hint: 'Coordinated release would be bearish for crude', direction: 'short' },
      { day: 4, headline: 'Europe urges US leadership on strategic petroleum reserve decision', hint: 'Multi-nation release is more impactful than solo action', direction: 'short' },
      { day: 5, headline: 'Sources: US planning 30–50 million barrel SPR release', hint: 'Significant volume — markets not fully pricing this yet', direction: 'short' },
      { day: 6, headline: 'OPEC responds: will adjust output targets if reserves released', hint: 'OPEC countermove could neutralise bearish impact', direction: null },
      { day: 7, headline: 'Congress questions effectiveness of SPR releases historically', hint: 'Political friction may delay or reduce release size', direction: null },
      { day: 8, headline: 'Logistics confirmed: reserve release to begin within days', hint: 'Physical barrels reaching market is the key catalyst', direction: 'short' },
      { day: 9, headline: 'Japan and South Korea confirm participation in coordinated release', hint: 'Global coordination amplifies bearish pressure', direction: 'short' },
      { day: 10, headline: 'Market awaits final release announcement — crude under pressure', hint: 'Sell the rumour, buy the news? Or sustained pressure?', direction: 'short' },
    ],
    resolution: {
      bullish: { probability: 0.30, description: 'OPEC offsets release with production cuts — crude finds floor and rebounds', priceMove: '+5%' },
      bearish: { probability: 0.70, description: 'Full coordinated release hits market — crude drops sharply on supply surge', priceMove: '-9%' }
    },
    educationalNote: 'Strategic Petroleum Reserves (SPR) are emergency oil stocks held by governments. Coordinated releases by IEA member states can inject tens of millions of barrels into the market, temporarily suppressing prices. OPEC often retaliates with output cuts.'
  },

  {
    id: 'demand_shock_china',
    commodity: 'CRUDE',
    title: 'China Demand Shock',
    teaser: 'Conflicting signals from China\'s economy are rattling energy markets...',
    days: [
      { day: 1, headline: 'China PMI misses expectations for second consecutive month', hint: 'Manufacturing weakness = less energy demand', direction: null },
      { day: 2, headline: 'Chinese refiners cut run rates citing weak domestic margins', hint: 'Refinery slowdowns directly reduce crude imports', direction: 'short' },
      { day: 3, headline: 'Satellite data shows congestion at Shandong ports easing sharply', hint: 'Port activity is a real-time demand proxy', direction: 'short' },
      { day: 4, headline: 'Beijing hints at infrastructure stimulus package', hint: 'Stimulus could reverse demand weakness — watch carefully', direction: null },
      { day: 5, headline: 'Chinese crude imports fell 8% in latest monthly data', hint: 'Hard data confirming what PMI suggested', direction: 'short' },
      { day: 6, headline: 'PBOC cuts reserve requirement ratio to boost lending', hint: 'Monetary stimulus often precedes commodity demand recovery', direction: null },
      { day: 7, headline: 'China\'s National Development Commission approves new rail projects', hint: 'Fiscal stimulus is copper-positive, crude-neutral', direction: null },
      { day: 8, headline: 'Chinese teapot refiners resume buying — imports tick higher', hint: 'Bottom-up demand recovery signal from independent refiners', direction: 'long' },
      { day: 9, headline: 'Caixin PMI rebounds to 51.2 — expansion territory', hint: 'PMI above 50 = expansion; watch for crude demand to follow', direction: 'long' },
      { day: 10, headline: 'China\'s state oil company announces record import orders for Q2', hint: 'Strategic stocking by China at low prices = demand floor', direction: 'long' },
    ],
    resolution: {
      bullish: { probability: 0.60, description: 'Stimulus package restores Chinese demand — crude recovers strongly', priceMove: '+7%' },
      bearish: { probability: 0.40, description: 'Stimulus underwhelms, demand weakness persists — crude stays depressed', priceMove: '-5%' }
    },
    educationalNote: 'China accounts for ~15% of global crude imports and is the marginal price-setter for oil. PMI data, port congestion, and refinery run rates are leading indicators of Chinese demand. Stimulus announcements often precede demand recovery by 6-8 weeks.'
  },

  // ---- NATURAL GAS ----
  {
    id: 'winter_storage_deficit',
    commodity: 'NATGAS',
    title: 'Winter Storage Deficit',
    teaser: 'Storage levels heading into winter are below the seasonal norm...',
    days: [
      { day: 1, headline: 'EIA weekly gas storage report: injection below 5-year average', hint: 'Watch weekly storage reports — they move nat gas hard', direction: null },
      { day: 2, headline: 'Forecasters revise winter temperature outlook — colder than expected', hint: 'Cold forecasts increase heating demand', direction: 'long' },
      { day: 3, headline: 'US production growth slowing as rig counts decline', hint: 'Supply constraint compounds storage deficit concern', direction: 'long' },
      { day: 4, headline: 'Storage deficit vs 5-year average widens to 12%', hint: 'Widening deficit = tighter winter supply cushion', direction: 'long' },
      { day: 5, headline: 'LNG export facilities running near capacity — less gas for domestic storage', hint: 'LNG exports compete with domestic storage injection', direction: 'long' },
      { day: 6, headline: 'Polar vortex disruption signals early cold air intrusion into Midwest', hint: 'Early cold season = demand spike before storage is adequate', direction: 'long' },
      { day: 7, headline: 'Power generators switching from coal to gas amid gas price stability', hint: 'Fuel switching increases demand if gas prices stay low relative to coal', direction: null },
      { day: 8, headline: 'Storage deficit now 15% below 5-year average — winter risk acute', hint: 'At this level, any cold snap could spike prices severely', direction: 'long' },
      { day: 9, headline: 'Henry Hub forward curve surges — traders pricing in winter squeeze', hint: 'Futures market is already moving — spot may follow', direction: 'long' },
      { day: 10, headline: 'NOAA confirms La Nina conditions — colder eastern US winter likely', hint: 'La Nina historically correlates with higher gas demand in US East', direction: 'long' },
    ],
    resolution: {
      bullish: { probability: 0.65, description: 'Cold snap hits with inadequate storage — nat gas spikes on supply squeeze', priceMove: '+18%' },
      bearish: { probability: 0.35, description: 'Mild weather offsets deficit — demand disappoints, gas falls', priceMove: '-8%' }
    },
    educationalNote: 'Natural gas storage levels are reported weekly by the EIA. When storage goes into winter at a deficit vs the 5-year average, any demand surprise from cold weather can cause violent price spikes. The Henry Hub spot price is the US benchmark.'
  },

  {
    id: 'lng_export_surge',
    commodity: 'NATGAS',
    title: 'LNG Export Surge',
    teaser: 'A wave of new LNG capacity is changing global gas dynamics...',
    days: [
      { day: 1, headline: 'New Louisiana LNG terminal exports first cargo to Europe', hint: 'New export capacity increases US domestic demand for gas', direction: 'long' },
      { day: 2, headline: 'European gas storage below 50% — buyers scrambling for winter supply', hint: 'European demand for US LNG is intense', direction: 'long' },
      { day: 3, headline: 'Asian LNG spot prices surge to $18/mmbtu — US arbitrage window opens', hint: 'High Asian prices pull US LNG exports east, tightening domestic supply', direction: 'long' },
      { day: 4, headline: 'Second LNG export terminal achieves full capacity ahead of schedule', hint: 'More US gas going to global markets = less for domestic storage', direction: 'long' },
      { day: 5, headline: 'US gas production hits record — can supply meet rising export demand?', hint: 'Supply vs demand race — production data critical here', direction: null },
      { day: 6, headline: 'Pipeline constraints limit gas flow to Gulf Coast export terminals', hint: 'Infrastructure bottlenecks cap how much gas can be exported', direction: null },
      { day: 7, headline: 'Qatar announces LNG price cuts to defend market share', hint: 'Competing suppliers may cap US gas price upside', direction: null },
      { day: 8, headline: 'US weather turns cold — export vs domestic demand conflict intensifies', hint: 'Dual demand from heating and export creates acute tightness', direction: 'long' },
      { day: 9, headline: 'Trading houses book record LNG cargo volumes for next 60 days', hint: 'Committed cargo volumes lock in demand — prices supported', direction: 'long' },
      { day: 10, headline: 'Henry Hub rally accelerates — domestic tightness meets export pull', hint: 'Classic supply squeeze dynamic — duration is the key question', direction: 'long' },
    ],
    resolution: {
      bullish: { probability: 0.60, description: 'Export surge meets domestic cold snap — nat gas spikes sharply', priceMove: '+15%' },
      bearish: { probability: 0.40, description: 'Production surge absorbs export demand — prices stay contained', priceMove: '-6%' }
    },
    educationalNote: 'LNG (Liquefied Natural Gas) exports link US gas prices to global markets. When Asian or European prices are high, US exporters maximise volumes, reducing domestic gas supply and pushing Henry Hub prices higher. This is a structural shift in how US gas prices are set.'
  },

  // ---- GOLD ----
  {
    id: 'fed_pivot_signal',
    commodity: 'GOLD',
    title: 'Fed Pivot Signal',
    teaser: 'Federal Reserve language is shifting — markets are listening...',
    days: [
      { day: 1, headline: 'Fed minutes show officials discussing pace of future rate adjustments', hint: 'Fed minutes are a goldmine of forward guidance signals', direction: null },
      { day: 2, headline: 'US CPI print comes in below consensus for second straight month', hint: 'Falling inflation increases probability of rate cuts', direction: 'long' },
      { day: 3, headline: 'Fed governor suggests current policy "may be sufficiently restrictive"', hint: 'Coded language for rate hold or cut — watch carefully', direction: 'long' },
      { day: 4, headline: 'Real yields (TIPS) fall 12bp as market prices in rate cut timing', hint: 'Gold and real yields have a strong inverse relationship', direction: 'long' },
      { day: 5, headline: 'Jobs data disappoints — unemployment ticks up to 4.3%', hint: 'Weak labour market gives Fed more room to cut', direction: 'long' },
      { day: 6, headline: 'Fed Chair speech signals data-dependence — no commitment yet', hint: 'Ambiguity can be bullish if market reads dovish intent', direction: null },
      { day: 7, headline: 'CME FedWatch: market now pricing 2.5 cuts in next 12 months', hint: 'Futures market expectations directly move gold', direction: 'long' },
      { day: 8, headline: 'Dollar weakens 1.2% on rate cut expectations — gold benefits', hint: 'USD weakness = gold strength (inversely correlated)', direction: 'long' },
      { day: 9, headline: 'Fed Reserve Bank presidents express divided views in public comments', hint: 'Internal division delays pivot — creates uncertainty premium', direction: null },
      { day: 10, headline: 'FOMC meeting next week — first rate decision of the pivotal quarter', hint: 'Position ahead of FOMC; gold often runs before the decision', direction: 'long' },
    ],
    resolution: {
      bullish: { probability: 0.65, description: 'Fed signals rate cuts — real yields fall, dollar drops, gold rallies hard', priceMove: '+6%' },
      bearish: { probability: 0.35, description: 'Fed stays hawkish — real yields hold, dollar firms, gold reverses', priceMove: '-4%' }
    },
    educationalNote: 'Gold has a strong inverse relationship with real interest rates (nominal rates minus inflation). When the Fed pivots toward cutting rates, real yields fall, the opportunity cost of holding gold decreases, and gold typically rallies. The USD also weakens on rate cut expectations, providing a second tailwind for gold (priced in USD globally).'
  },

  {
    id: 'geopolitical_safe_haven',
    commodity: 'GOLD',
    title: 'Geopolitical Safe Haven',
    teaser: 'Escalating conflict is driving safe-haven flows into hard assets...',
    days: [
      { day: 1, headline: 'Regional conflict escalates — US issues travel advisory for three countries', hint: 'Early-stage geopolitical risk — watch for escalation', direction: null },
      { day: 2, headline: 'Oil tanker attacked in Strait of Hormuz — shipping rates spike', hint: 'Straits disruption raises energy AND safe-haven demand', direction: 'long' },
      { day: 3, headline: 'UN Security Council emergency session fails to reach consensus', hint: 'No diplomatic resolution = sustained risk premium', direction: 'long' },
      { day: 4, headline: 'NATO members put rapid response forces on heightened readiness', hint: 'Military escalation signals are strongly gold-bullish', direction: 'long' },
      { day: 5, headline: 'Central bank gold purchases surge — EM central banks buying hard', hint: 'Central bank demand is structural, not speculative', direction: 'long' },
      { day: 6, headline: 'Equities sell off — global risk-off trade accelerates', hint: 'When stocks fall on geopolitical risk, gold benefits', direction: 'long' },
      { day: 7, headline: 'Ceasefire talks announced — initial cautious optimism', hint: 'De-escalation could unwind safe-haven premium sharply', direction: null },
      { day: 8, headline: 'Ceasefire talks collapse — fighting resumes with greater intensity', hint: 'Failed diplomacy amplifies the risk-off trade', direction: 'long' },
      { day: 9, headline: 'US announces additional sanctions packages — economic war intensifies', hint: 'Economic conflict alongside military = prolonged uncertainty', direction: 'long' },
      { day: 10, headline: 'Gold tests multi-year highs as safe-haven demand overwhelms sellers', hint: 'Price discovery at highs — momentum is strong', direction: 'long' },
    ],
    resolution: {
      bullish: { probability: 0.70, description: 'Conflict escalation persists — gold breaks to new highs on sustained safe-haven demand', priceMove: '+9%' },
      bearish: { probability: 0.30, description: 'Surprise diplomatic breakthrough — risk sentiment reverses, gold gives back gains', priceMove: '-5%' }
    },
    educationalNote: 'Gold serves as a safe-haven asset during geopolitical crises. Investors move capital into gold when uncertainty about other assets increases. Central banks also tend to increase gold purchases during periods of geopolitical stress, providing structural demand. The key risk is a sudden peace deal or de-escalation.'
  },

  // ---- COPPER ----
  {
    id: 'china_stimulus_package',
    commodity: 'COPPER',
    title: 'China Stimulus Package',
    teaser: 'Beijing is preparing economic stimulus — copper is watching closely...',
    days: [
      { day: 1, headline: 'China\'s National People\'s Congress opens with growth target of 5%', hint: 'Growth targets require infrastructure — copper demand proxy', direction: null },
      { day: 2, headline: 'PBOC announces 50bp reserve requirement ratio cut', hint: 'RRR cuts inject liquidity — constructive for risk assets', direction: 'long' },
      { day: 3, headline: 'Ministry of Finance signals special bond issuance for infrastructure', hint: 'Infrastructure bonds directly translate to copper demand', direction: 'long' },
      { day: 4, headline: 'Chinese property sector data shows new starts falling 18% year-on-year', hint: 'Property weakness is copper-negative — offsetting factor', direction: null },
      { day: 5, headline: 'State Grid China announces $45bn power grid upgrade programme', hint: 'Power infrastructure is copper-intensive — major bullish catalyst', direction: 'long' },
      { day: 6, headline: 'Shanghai copper inventories fall 25% in two weeks', hint: 'Inventory drawdowns confirm demand is picking up', direction: 'long' },
      { day: 7, headline: 'Stimulus package details leaked: 2 trillion yuan focus on green energy', hint: 'EV and renewables are structurally copper-intensive', direction: 'long' },
      { day: 8, headline: 'Chile copper production disrupted by strike at two major mines', hint: 'Supply disruption on top of demand stimulus = double bullish', direction: 'long' },
      { day: 9, headline: 'LME copper inventories fall to lowest level in 5 years', hint: 'Global inventory signal confirms demand exceeds production', direction: 'long' },
      { day: 10, headline: 'Full stimulus package announced: 2.3 trillion yuan, copper-heavy', hint: 'This is the moment — position is either on or off', direction: 'long' },
    ],
    resolution: {
      bullish: { probability: 0.70, description: 'Stimulus delivers — copper surges on construction and grid investment demand', priceMove: '+11%' },
      bearish: { probability: 0.30, description: 'Stimulus disappoints in scale — copper rally fades as details underwhelm', priceMove: '-5%' }
    },
    educationalNote: 'Copper is known as "Dr. Copper" for its ability to predict economic cycles — it\'s used in construction, EVs, power grids, and industrial manufacturing. China consumes ~55% of global copper production. Stimulus packages targeting infrastructure and green energy directly increase copper demand. LME and Shanghai inventory levels are real-time demand gauges.'
  },

  // ---- WHEAT ----
  {
    id: 'black_sea_grain_crisis',
    commodity: 'WHEAT',
    title: 'Black Sea Grain Crisis',
    teaser: 'Disruption to the world\'s breadbasket is threatening global supply...',
    days: [
      { day: 1, headline: 'Ukraine reports new attacks on Odessa port infrastructure', hint: 'Odessa is Ukraine\'s primary grain export hub', direction: null },
      { day: 2, headline: 'Russia withdraws from Black Sea grain initiative without warning', hint: 'No inspection agreement = no export corridor = supply risk', direction: 'long' },
      { day: 3, headline: 'UN and Turkey scramble to restore grain deal — talks underway', hint: 'Diplomatic progress could cap wheat upside', direction: null },
      { day: 4, headline: 'Egypt, the world\'s largest wheat importer, announces emergency purchases', hint: 'Panic buying by major importers amplifies price moves', direction: 'long' },
      { day: 5, headline: 'India considers relaxing wheat export ban to offset global shortage', hint: 'Alternative suppliers can partially substitute — bearish counterpoint', direction: null },
      { day: 6, headline: 'UN talks collapse — Russia demands concessions on ammonia pipeline', hint: 'Political entanglement suggests protracted disruption', direction: 'long' },
      { day: 7, headline: 'Drought conditions in Argentine wheat belt threaten 2024 crop', hint: 'Secondary supply disruption compounds Black Sea pressure', direction: 'long' },
      { day: 8, headline: 'Turkish vessels attempt to transit Black Sea — one turned back', hint: 'Physical corridor remains blocked — supply disruption real', direction: 'long' },
      { day: 9, headline: 'UN Food and Agriculture report: global wheat stocks lowest since 2008', hint: 'Stocks-to-use ratio is the key fundamental metric for wheat', direction: 'long' },
      { day: 10, headline: 'CBOT wheat futures approach $9/bushel — highest since crisis peak', hint: 'Price at technical resistance — will supply news break it?', direction: 'long' },
    ],
    resolution: {
      bullish: { probability: 0.55, description: 'Supply disruption deepens — wheat breaks to multi-year highs on shortage fears', priceMove: '+12%' },
      bearish: { probability: 0.45, description: 'New supply agreement reached — wheat gives back gains sharply', priceMove: '-8%' }
    },
    educationalNote: 'Ukraine and Russia combined account for roughly 30% of global wheat exports. The Black Sea grain corridor was a UN-brokered agreement allowing Ukrainian grain exports during the war. When this corridor is disrupted, global wheat supply tightens rapidly. Egypt, as the world\'s largest wheat importer, is the key demand bellwether.'
  },
]

// ---- Engine functions ----

/**
 * Pick a storyline for the current commodity context that hasn't been seen recently.
 * Prefers storylines matching the most-recently-traded commodity; falls back to any unseen.
 * Returns a storyline object or null.
 */
export function pickStoryline(state) {
  const seenIds = state.seenStorylineIds || []
  const activeIds = (state.activeStorylines || []).map(s => s.id)

  // Build candidate pool: not currently active, not seen recently
  let candidates = STORYLINES.filter(sl => !activeIds.includes(sl.id) && !seenIds.includes(sl.id))

  // If all seen, reset pool (allow reruns but still avoid duplicating current)
  if (candidates.length === 0) {
    candidates = STORYLINES.filter(sl => !activeIds.includes(sl.id))
  }

  if (candidates.length === 0) return null

  // Prefer the commodity the player has been most active in recently
  const closedRecent = (state.closedTrades || []).slice(-20)
  const commodityCounts = {}
  for (const t of closedRecent) {
    commodityCounts[t.commodityId] = (commodityCounts[t.commodityId] || 0) + 1
  }
  const topCommodity = Object.entries(commodityCounts).sort((a, b) => b[1] - a[1])[0]?.[0]

  // Prefer matching commodity, otherwise pick pseudo-randomly based on dayIndex seed
  const preferred = topCommodity ? candidates.filter(sl => sl.commodity === topCommodity) : []
  const pool = preferred.length > 0 ? preferred : candidates

  // Deterministic pick based on dayIndex so it doesn't thrash on re-render
  const idx = (state.dayIndex || 0) % pool.length
  return pool[idx]
}

/**
 * Returns the day entry for the current game day within a storyline.
 * dayIndex = current game day, startDay = day the storyline began.
 */
export function getStorylineDay(storyline, dayIndex, startDay) {
  const storyDay = Math.min(dayIndex - startDay, storyline.days.length - 1)
  return storyDay >= 0 ? storyline.days[storyDay] : null
}

/**
 * Randomly resolve a storyline based on its probability weights.
 * Returns 'bullish' or 'bearish'.
 */
export function resolveStoryline(storyline) {
  const roll = Math.random()
  return roll < storyline.resolution.bullish.probability ? 'bullish' : 'bearish'
}
