// Firm founding engine — constants and helper functions.
// Used by FirmFoundingModal and any eligibility checks in the game.

export const FIRM_FOCUSES = [
  {
    id: 'energy',
    label: 'Energy-Focused',
    desc: 'Crude, natural gas, and refined products. Your core specialisation.',
    commodities: ['CRUDE', 'NATGAS'],
    bonus: 'edge_energy',
  },
  {
    id: 'metals',
    label: 'Metals & Precious',
    desc: 'Gold and copper. Safe haven and industrial cycles.',
    commodities: ['GOLD', 'COPPER'],
    bonus: 'edge_metals',
  },
  {
    id: 'agri',
    label: 'Agricultural',
    desc: 'Wheat and soft commodities. Seasonal cycles and supply disruption.',
    commodities: ['WHEAT'],
    bonus: 'edge_agri',
  },
  {
    id: 'macro',
    label: 'Global Macro',
    desc: 'All commodities. You trade the big picture — USD, risk, inflation.',
    commodities: ['CRUDE', 'GOLD', 'COPPER'],
    bonus: 'edge_macro',
  },
]

/**
 * Eligibility check: VP or Partner rank, socialCapital >= 70,
 * daysPlayed >= 400, and firm not already founded.
 */
export function canFoundFirm(state) {
  return (
    (state.rank === 'vp' || state.rank === 'partner') &&
    (state.socialCapital ?? 0) >= 70 &&
    (state.daysPlayed ?? 0) >= 400 &&
    !state.foundedFirm
  )
}

/**
 * Starting AUM based on current equity and social capital.
 * Rounded to nearest $10,000.
 */
export function startingAUM(state) {
  const equity = state.cash || 50000
  const scBonus = (state.socialCapital || 50) / 100
  return Math.round((equity * (1.5 + scBonus)) / 10000) * 10000
}

/**
 * Firm prestige score (0–100).
 * Factors: AUM, team size, age, and return performance.
 */
export function firmPrestige(firm) {
  if (!firm) return 0
  const ageDays  = firm.ageDays || 0
  const aumScore  = Math.min(40, (firm.aum || 0) / 50000)
  const teamScore = Math.min(20, (firm.teamSize || 1) * 5)
  const ageScore  = Math.min(20, ageDays / 10)
  const perfScore = Math.min(20, Math.max(0, (firm.returnPct || 0) * 40))
  return Math.round(aumScore + teamScore + ageScore + perfScore)
}
