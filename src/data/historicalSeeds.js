// Historical market seeds — let players start their career inside a famous crisis.
// Each seed overrides the starting variable state and applies a narrative wrapper.

export const HISTORICAL_SEEDS = [
  {
    id: 'baseline',
    label: 'Modern Markets',
    description: 'Standard market conditions. Balanced risk across commodities.',
    emoji: '📊',
    difficulty: 'Balanced',
    variables: {}  // no overrides — use generated defaults
  },
  {
    id: 'gfc_2008',
    label: '2008 Financial Crisis',
    description: 'Credit markets are seizing. Commodities are collapsing. Volatility is at generational extremes. Survival is the only play.',
    emoji: '🔥',
    difficulty: 'Extreme',
    variables: {
      geo: 9.2,
      opec: 55,
      refinery: 72,
      eia: 4.5,
      storage: -8,
      pmi: 44.2,
      inflation: 4.8,
      realRate: -1.2,
      usd: 112,
      cbBuying: 280,
      infra: 88,
      mineDisrupt: 7.5,
      harvest: 88,
      blackSea: 3.0,
      foodAlert: 3.8,
      hdd: 18,
      lng: 78,
      indDemand: 92,
      indProd: 88
    },
    priceOffsets: {
      CRUDE: -0.35,
      NATGAS: -0.12,
      GOLD: 0.18,
      COPPER: -0.28,
      WHEAT: 0.22
    },
    startingNote: 'September 2008. Lehman has filed. The desk is in shock. Every model is broken. You are trading by instinct now.'
  },
  {
    id: 'covid_2020',
    label: 'COVID-19 Crash',
    description: 'A global pandemic has locked down economies. Demand has evaporated overnight. Oil is in freefall. Gold is the only haven.',
    emoji: '🦠',
    difficulty: 'Hard',
    variables: {
      geo: 7.5,
      opec: 45,
      refinery: 60,
      eia: 8.2,
      storage: 12,
      pmi: 41.5,
      inflation: 0.8,
      realRate: -0.5,
      usd: 108,
      cbBuying: 380,
      infra: 82,
      mineDisrupt: 5.5,
      harvest: 96,
      blackSea: 1.5,
      foodAlert: 2.2,
      hdd: 22,
      lng: 65,
      indDemand: 78,
      indProd: 75
    },
    priceOffsets: {
      CRUDE: -0.55,
      NATGAS: -0.18,
      GOLD: 0.08,
      COPPER: -0.15,
      WHEAT: 0.05
    },
    startingNote: 'March 2020. The WHO has declared a pandemic. Cities are shutting down. Oil demand has fallen off a cliff. Gold is bid. Everything else is uncertain.'
  },
  {
    id: 'energy_crisis_2022',
    label: '2022 Energy Crisis',
    description: 'Russia has invaded Ukraine. European gas supplies are threatened. Energy prices are at multi-decade highs. Inflation is surging.',
    emoji: '⚡',
    difficulty: 'Hard',
    variables: {
      geo: 9.8,
      opec: 88,
      refinery: 92,
      eia: -3.5,
      storage: -6,
      pmi: 52.8,
      inflation: 9.1,
      realRate: -4.2,
      usd: 107,
      cbBuying: 420,
      infra: 115,
      mineDisrupt: 3.5,
      harvest: 78,
      blackSea: 9.5,
      foodAlert: 7.2,
      hdd: 32,
      lng: 96,
      indDemand: 108,
      indProd: 102
    },
    priceOffsets: {
      CRUDE: 0.45,
      NATGAS: 1.80,
      GOLD: 0.10,
      COPPER: 0.08,
      WHEAT: 0.65
    },
    startingNote: 'February 2022. Russia has crossed into Ukraine. Gas pipelines are political weapons. Wheat is a geopolitical flashpoint. Everything energy is bid — and staying there.'
  }
]

// Apply a historical seed's variable overrides to a freshly-generated state.
export function applySeed(state, seedId) {
  const seed = HISTORICAL_SEEDS.find(s => s.id === seedId)
  if (!seed || seedId === 'baseline') return state

  // Merge variable overrides
  const variables = { ...state.variables, ...seed.variables }

  // Apply price offsets to starting prices
  const prices = { ...state.prices }
  for (const [commodityId, offset] of Object.entries(seed.priceOffsets || {})) {
    if (prices[commodityId] != null) {
      prices[commodityId] = +(prices[commodityId] * (1 + offset)).toFixed(4)
    }
  }

  return {
    ...state,
    variables,
    prices,
    seedId,
    seedLabel: seed.label,
    seedNote: seed.startingNote
  }
}
