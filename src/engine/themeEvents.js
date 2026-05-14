/**
 * themeEvents.js — Theme-specific shock event pools.
 *
 * Each theme gets 5-10 bespoke events on top of the base SHOCK_EVENTS pool
 * (see events.js). When a league has an active theme, store.rollShock() pulls
 * these in additively and applies the theme's category-weight bias to the
 * combined pool — so an Energy Crisis league sees OPEC drama far more often
 * than a Soft Commodities league, even though both still draw from the
 * shared baseline.
 *
 * Event shape mirrors SHOCK_EVENTS items: { id, title, category, headline,
 * apply(state, rng), weight, why? }.
 */

const ev = (id, title, category, headline, applyFn, weight, why) => ({
  id, title, category, headline, apply: applyFn, weight, why,
})

// ─── Energy Crisis ────────────────────────────────────────────────────────────
const ENERGY_CRISIS = [
  ev('opec_emergency', 'OPEC emergency meeting called', 'energy',
    'OPEC convenes emergency session — quotas in question',
    (s, rng) => ({
      varDelta: { opec: -3 + rng() * 6, geo: +1.2 },
      priceImpact: { CRUDE: 0.03 + rng() * 0.02 },
      log: 'OPEC emergency meeting',
    }), 1.4,
    'Out-of-cycle OPEC meetings always rattle crude — they usually mean compliance is breaking or a member is pushing for deeper cuts.'),
  ev('strait_blockade', 'Strait of Hormuz tanker blockade', 'energy',
    'Tankers held at Hormuz — war-risk premium spikes',
    () => ({
      varDelta: { geo: +3, freight: +6 },
      priceImpact: { CRUDE: 0.045, NATGAS: 0.01 },
      log: 'Hormuz blockade',
    }), 1.0,
    "Around 20% of global crude passes through Hormuz. Any blockade — even threatened — sends shipping insurance and crude prices vertical."),
  ev('european_gas_squeeze', 'European gas storage crisis deepens', 'energy',
    'EU gas inventories drop below 5-year minimum',
    () => ({
      varDelta: { storage: -8, geo: +0.8 },
      priceImpact: { NATGAS: 0.06 },
      log: 'EU gas storage crisis',
    }), 1.1,
    'When EU gas storage falls below seasonal floor, utilities must bid aggressively in spot markets to refill before winter — TTF and Henry Hub both spike.'),
  ev('saudi_drone_strike', 'Drone strike on Saudi processing facility', 'energy',
    'Abqaiq-class facility hit — Saudi exports interrupted',
    () => ({
      varDelta: { geo: +2.5, opec: +2 },
      priceImpact: { CRUDE: 0.055 },
      log: 'Saudi drone strike',
    }), 0.7,
    'The 2019 Abqaiq attack briefly removed 5% of global supply. Markets price the tail risk for weeks afterwards even when output is restored.'),
  ev('opec_cheat_revealed', 'Tanker data shows OPEC quota cheating', 'energy',
    'Compliance falls apart — cartel discipline questioned',
    () => ({
      varDelta: { opec: -10 },
      priceImpact: { CRUDE: -0.04 },
      log: 'OPEC quota cheating revealed',
    }), 0.9,
    'Satellite tanker tracking has made it harder to hide above-quota exports. Each revelation chips away at the cartel premium.'),
  ev('us_spr_release', 'US announces SPR emergency release', 'energy',
    'Strategic Petroleum Reserve drawdown announced',
    () => ({
      varDelta: { geo: -0.5 },
      priceImpact: { CRUDE: -0.03 },
      log: 'SPR release',
    }), 0.8,
    'The SPR is the largest emergency stockpile in the world. Releases are political signals as much as supply moves — they cap rallies in the short run.'),
  ev('russia_pipeline_sabotage', 'Pipeline sabotage in Eastern Europe', 'energy',
    'Major gas trunk line ruptured — supply rerouted',
    () => ({
      varDelta: { geo: +2, freight: +2 },
      priceImpact: { NATGAS: 0.05, CRUDE: 0.015 },
      log: 'Pipeline sabotage',
    }), 0.6,
    'Nord Stream-style incidents force flows onto longer-haul LNG routes, raising European gas prices and adding a geopolitical risk premium.'),
]

// ─── The 2008 Replay ──────────────────────────────────────────────────────────
const REPLAY_2008 = [
  ev('hedge_fund_blowup', 'Large macro hedge fund liquidating', 'macro',
    'Forced liquidation cascade across commodities',
    () => ({
      varDelta: { risk: -25, usd: +1.5 },
      priceImpact: { CRUDE: -0.045, COPPER: -0.04, GOLD: -0.02 },
      log: 'Hedge fund liquidation',
    }), 1.3,
    "Forced de-leveraging is indiscriminate — funds sell what they can, not what they want. Even gold falls initially in a true liquidity event."),
  ev('credit_spreads_blow', 'Credit spreads at 2008 levels', 'macro',
    'High-yield credit market freezes — recession imminent',
    () => ({
      varDelta: { risk: -30, pmi: -1.2 },
      priceImpact: { COPPER: -0.05, CRUDE: -0.03 },
      log: 'Credit spreads blow out',
    }), 1.1,
    'When CDX HY spreads break above 800bps, financial conditions tighten violently. Industrial commodities lead the selloff.'),
  ev('regional_bank_run', 'Regional bank run — deposits flee', 'macro',
    'Regional bank fails — contagion fears mount',
    () => ({
      varDelta: { risk: -22, usd: +2 },
      priceImpact: { GOLD: 0.03, CRUDE: -0.03 },
      log: 'Regional bank run',
    }), 1.0,
    'After SVB 2023, every bank failure is read as systemic risk. Gold benefits as a haven; risk assets sell off until the Fed steps in.'),
  ev('china_property_default', 'Major Chinese developer defaults', 'macro',
    'Chinese property giant misses dollar bond payment',
    () => ({
      varDelta: { pmi: -1.5, infra: -2 },
      priceImpact: { COPPER: -0.045 },
      log: 'China property default',
    }), 1.2,
    'Chinese property accounts for ~30% of global copper demand. Each developer default sets back the copper demand outlook materially.'),
  ev('commodity_index_unwind', 'Pension funds cut commodity allocations', 'macro',
    'Long-only commodity index funds reduce exposure',
    () => ({
      varDelta: { risk: -10 },
      priceImpact: { CRUDE: -0.025, COPPER: -0.02, WHEAT: -0.015 },
      log: 'Commodity index unwind',
    }), 0.9,
    'Pension-fund commodity allocation flows are enormous. A 2% rebalance away from commodities can pressure the whole complex for weeks.'),
  ev('shadow_bank_seized', 'Shadow-banking entity placed in receivership', 'macro',
    'Major non-bank lender goes into administration',
    () => ({
      varDelta: { risk: -28, usd: +2 },
      priceImpact: { COPPER: -0.035, CRUDE: -0.025, GOLD: 0.015 },
      log: 'Shadow bank receivership',
    }), 0.7,
    "Shadow banks finance commodity warehouses and trade flows. When one falters, physical commodity financing tightens immediately."),
  ev('fed_emergency_facility', 'Fed announces emergency liquidity facility', 'macro',
    'Federal Reserve opens emergency lending window',
    () => ({
      varDelta: { risk: +18, usd: -1.5, realRate: -0.3 },
      priceImpact: { GOLD: 0.04, CRUDE: 0.02, COPPER: 0.02 },
      log: 'Fed emergency facility',
    }), 0.8,
    'The Fed only opens emergency facilities when something is broken. The first reaction is risk-on, but the underlying message is bearish.'),
]

// ─── Green Transition ─────────────────────────────────────────────────────────
const GREEN_TRANSITION = [
  ev('eu_carbon_floor', 'EU carbon price hits new high', 'metals',
    'EU ETS carbon price prints €130/t',
    () => ({
      varDelta: { ev: +1.5, infra: +1 },
      priceImpact: { COPPER: 0.025, CRUDE: -0.015, NATGAS: 0.02 },
      log: 'EU carbon at record',
    }), 1.2,
    'Higher carbon prices accelerate the fuel-switching trade — gas over coal short-term, renewables over both long-term. Copper benefits structurally.'),
  ev('china_ev_subsidy', 'China extends EV purchase subsidy', 'metals',
    'Chinese EV subsidy programme extended through 2030',
    () => ({
      varDelta: { ev: +3, pmi: +0.6 },
      priceImpact: { COPPER: 0.03 },
      log: 'China extends EV subsidy',
    }), 1.3,
    "Chinese EV sales drive the marginal increase in global copper demand. Subsidy extensions are direct demand-pull on the metal."),
  ev('oil_demand_peak', 'IEA declares oil demand has peaked', 'energy',
    'IEA: global oil demand peaked last year',
    () => ({
      varDelta: { opec: -3 },
      priceImpact: { CRUDE: -0.045 },
      log: 'IEA peak oil demand call',
    }), 1.0,
    "When the IEA officially calls peak demand, long-dated crude curves flatten and producers race to monetise reserves — a bearish self-fulfilling prophecy."),
  ev('lithium_squeeze', 'Lithium spot market squeeze', 'metals',
    'Lithium carbonate prices double in a month',
    () => ({
      varDelta: { ev: +1 },
      priceImpact: { COPPER: 0.018 },
      log: 'Lithium squeeze',
    }), 0.9,
    "Lithium constraints push battery makers towards copper-richer chemistries (LFP) and force more copper into cathode foils."),
  ev('coal_phaseout', 'G7 coal phase-out timeline accelerated', 'macro',
    'G7 commits to coal-free power by 2030',
    () => ({
      varDelta: { infra: +1.5 },
      priceImpact: { NATGAS: 0.025, COPPER: 0.02, CRUDE: -0.02 },
      log: 'Coal phase-out accelerated',
    }), 0.8,
    "Coal-to-gas switching boosts NATGAS short-term; coal-to-renewables boosts COPPER long-term. Both at once is the energy transition in microcosm."),
  ev('grid_upgrade', 'US grid modernisation bill passes', 'metals',
    '$1.2T US grid upgrade signed into law',
    () => ({
      varDelta: { infra: +3, ev: +1 },
      priceImpact: { COPPER: 0.035 },
      log: 'US grid upgrade bill',
    }), 0.7,
    "Grid copper intensity is enormous — every km of transmission needs roughly a tonne of copper. Multi-year demand pulled forward into the market today."),
  ev('saudi_solar_mega', 'Saudi Arabia announces mega solar project', 'energy',
    'Saudi Arabia commits $500B to renewables',
    () => ({
      varDelta: { opec: -2, infra: +1 },
      priceImpact: { CRUDE: -0.025, COPPER: 0.02 },
      log: 'Saudi solar mega-project',
    }), 0.6,
    'When the world\'s swing oil producer pivots to solar, the structural case for crude weakens and the case for grid metals strengthens.'),
]

// ─── Inflation Era ────────────────────────────────────────────────────────────
const INFLATION_ERA = [
  ev('cpi_upside_shock', 'CPI prints above consensus by 0.4%', 'macro',
    'CPI surprise — Fed credibility under pressure',
    (s, rng) => ({
      varDelta: { inflation: +0.4 + rng() * 0.3, usd: +0.5 },
      priceImpact: { GOLD: 0.025, WHEAT: 0.015, CRUDE: 0.012 },
      log: 'CPI upside surprise',
    }), 1.4,
    "Inflation surprises trump Fed forward guidance. Gold rallies on real-rate compression even if the dollar is also bid."),
  ev('wage_spiral', 'Wage growth re-accelerates', 'macro',
    'Average hourly earnings rise +5.2% YoY',
    () => ({
      varDelta: { inflation: +0.3 },
      priceImpact: { GOLD: 0.018, WHEAT: 0.012 },
      log: 'Wage spiral signal',
    }), 1.0,
    "Service-sector wages are the stickiest inflation component. When wages re-accelerate, the inflation-is-transitory narrative dies."),
  ev('cb_buys_gold', 'EM central bank doubles gold reserves', 'metals',
    'Major EM central bank announces gold purchase programme',
    () => ({
      varDelta: { cbBuying: +100, usd: -1 },
      priceImpact: { GOLD: 0.04 },
      log: 'Major CB gold buying',
    }), 1.3,
    "EM central banks have been net buyers of gold every year since 2010. Each programme announcement reinforces the de-dollarisation theme."),
  ev('food_security_buy', 'Sovereign grain reserve build', 'ags',
    'MENA importer locks in 5m tonnes of wheat',
    () => ({
      varDelta: { foodAlert: +1.2 },
      priceImpact: { WHEAT: 0.035 },
      log: 'Sovereign wheat buy',
    }), 1.1,
    "Food security buying is price-insensitive. When sovereigns lock in supply, speculators front-run the next move."),
  ev('real_rates_negative', 'Real yields turn deeply negative', 'macro',
    'TIPS yields collapse — real rates at -1.2%',
    () => ({
      varDelta: { realRate: -0.4, usd: -1 },
      priceImpact: { GOLD: 0.035, COPPER: 0.018 },
      log: 'Real yields turn negative',
    }), 1.0,
    "Gold's opportunity cost is the real rate. Deeply negative real yields are the cleanest macro signal for sustained gold strength."),
  ev('treasury_auction_fail', 'Long-bond auction stops at huge concession', 'macro',
    'Treasury auction tail signals fading demand',
    () => ({
      varDelta: { inflation: +0.2, realRate: +0.2 },
      priceImpact: { GOLD: 0.025, COPPER: -0.012 },
      log: 'Treasury auction tail',
    }), 0.8,
    "Auction tails are a fiscal-dominance warning shot. Gold rallies as faith in the long bond as a store of value erodes."),
  ev('opec_inflation_hedge', 'OPEC+ defends $90 floor on Crude', 'energy',
    'OPEC+ cuts deeper — defending oil-as-inflation-hedge',
    () => ({
      varDelta: { opec: +4, inflation: +0.2 },
      priceImpact: { CRUDE: 0.04 },
      log: 'OPEC defends price floor',
    }), 0.9,
    "OPEC+ producers have become explicit about defending a price floor as inflation eats fiscal balances. They cut when prices wobble."),
]

// ─── Soft Commodities ─────────────────────────────────────────────────────────
const SOFT_COMMODITIES = [
  ev('el_nino_confirmed', 'NOAA confirms El Niño event', 'ags',
    'El Niño confirmed — global crop risk elevated',
    () => ({
      varDelta: { harvest: -6, foodAlert: +1 },
      priceImpact: { WHEAT: 0.045 },
      log: 'El Niño confirmed',
    }), 1.5,
    "El Niño years correlate with Australian and Indian crop failures and South American flooding. The whole ag complex re-prices on confirmation."),
  ev('frost_warning_brazil', 'Brazil frost warning issued', 'ags',
    'Severe frost warning across Brazilian growing belt',
    () => ({
      varDelta: { harvest: -3 },
      priceImpact: { WHEAT: 0.03 },
      log: 'Brazil frost warning',
    }), 1.2,
    "Brazilian frosts can wipe out coffee, sugar, and corn in a single night. Global softs markets react first; wheat follows on substitution flows."),
  ev('monsoon_failure', 'Indian monsoon underperforms', 'ags',
    'Indian monsoon 18% below long-term average',
    () => ({
      varDelta: { harvest: -5, foodAlert: +1 },
      priceImpact: { WHEAT: 0.04 },
      log: 'Weak monsoon',
    }), 1.3,
    "The Indian monsoon is the most-watched single weather pattern in commodity markets. Sub-90% rainfall typically triggers export bans across the subcontinent."),
  ev('usda_yield_cut', 'USDA cuts US wheat yield estimate', 'ags',
    'USDA WASDE revises US wheat yield lower',
    (s, rng) => ({
      varDelta: { harvest: -2 - rng() * 3 },
      priceImpact: { WHEAT: 0.028 },
      log: 'USDA yield cut',
    }), 1.4,
    "WASDE reports are the canonical monthly supply-demand reset. Yield cuts in major exporters move global benchmarks immediately."),
  ev('china_grain_buy', 'China announces strategic grain reserve build', 'ags',
    'China buys 8m tonnes of global wheat',
    () => ({
      varDelta: { foodAlert: +0.8 },
      priceImpact: { WHEAT: 0.04 },
      log: 'China grain purchase',
    }), 1.1,
    "China's reserve buying is opaque but enormous. When it appears in trade data, futures gap higher overnight."),
  ev('typhoon_asia', 'Major typhoon hits Asian rice belt', 'ags',
    'Typhoon devastates Asian rice and grain crops',
    () => ({
      varDelta: { harvest: -4, foodAlert: +0.6 },
      priceImpact: { WHEAT: 0.025 },
      log: 'Asian typhoon damage',
    }), 1.0,
    "When rice crops fail, wheat is the substitute. Asian typhoons reliably push wheat prices higher even though they don't directly hit wheat farms."),
  ev('fertilizer_squeeze', 'Fertilizer supply chain disrupted', 'ags',
    'Global urea and potash availability tightens',
    () => ({
      varDelta: { harvest: -2 },
      priceImpact: { WHEAT: 0.022, NATGAS: 0.025 },
      log: 'Fertilizer squeeze',
    }), 0.9,
    "Fertilizer costs are gas-linked (urea/ammonia) and potash-concentrated (Russia/Belarus). Squeezes affect next year's crop and natural-gas demand."),
  ev('locust_swarm_major', 'Major locust swarm in East Africa', 'ags',
    'Largest locust swarm in 25 years spreading',
    () => ({
      varDelta: { foodAlert: +1.5 },
      priceImpact: { WHEAT: 0.03 },
      log: 'Major locust outbreak',
    }), 0.7,
    "Locust swarms devastate cropland and trigger sovereign buying. A single swarm can consume a town's food in a day."),
]

// ─── Wildcard ────────────────────────────────────────────────────────────────
// Wildcard pulls 1-2 events from each theme so it stays unpredictable.
const WILDCARD = [
  ev('mystery_volatility', 'Cross-asset volatility regime shift', 'macro',
    'VIX and MOVE indices spike together — regime change',
    () => ({
      varDelta: { risk: -15 },
      priceImpact: { GOLD: 0.025, CRUDE: -0.02, COPPER: -0.02 },
      log: 'Volatility regime shift',
    }), 1.0,
    "When equity (VIX) and rates (MOVE) volatility spike together, the macro regime has changed. Gold leads the response."),
  ev('multi_event_day', 'Three news shocks land at once', 'macro',
    'OPEC, CPI, and a geopolitical headline cross simultaneously',
    (s, rng) => ({
      varDelta: { geo: +1, inflation: +0.2, opec: rng() < 0.5 ? -3 : +3 },
      priceImpact: { CRUDE: (rng() - 0.4) * 0.04, GOLD: 0.018 },
      log: 'Triple-shock day',
    }), 0.9,
    "Some days carry three uncorrelated shocks at once. The market trades on whichever the algos prioritise first."),
]

// ─── Registry ─────────────────────────────────────────────────────────────────

export const THEME_SHOCK_EVENTS = {
  energy_crisis: ENERGY_CRISIS,
  replay_2008: REPLAY_2008,
  green_transition: GREEN_TRANSITION,
  inflation_era: INFLATION_ERA,
  soft_commodities: SOFT_COMMODITIES,
  wildcard: WILDCARD,
}

export function themeShockEvents(themeId) {
  return THEME_SHOCK_EVENTS[themeId] || []
}
