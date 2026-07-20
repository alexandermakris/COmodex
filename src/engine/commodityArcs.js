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
