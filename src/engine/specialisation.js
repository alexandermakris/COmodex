// Commodity specialisation engine.
// After enough trades in a single commodity, the player develops an "edge"
// that manifests as a decision-score bonus and MD recognition in the brief.

import { COMMODITY_LIST } from './commodities.js'

// Returns the player's specialisation, or null if below threshold.
// Specialisation = commodity with most closed trades (min 8 required).
export function playerSpecialisation(state) {
  const trades = state.closedTrades || []
  if (trades.length < 8) return null
  const counts = {}
  for (const t of trades) {
    counts[t.commodityId] = (counts[t.commodityId] || 0) + 1
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
  if (!sorted.length || sorted[0][1] < 8) return null
  const [commodityId, count] = sorted[0]
  const commodity = COMMODITY_LIST.find(c => c.id === commodityId)
  // Tier determines the size of the decision bonus
  const tier = count >= 30 ? 3 : count >= 20 ? 2 : count >= 10 ? 1 : 0
  if (tier === 0) return null
  return {
    commodityId,
    count,
    tier,
    // Decision bonus per close in this commodity
    decisionBonus: tier * 0.8,
    label: tier === 3 ? 'Expert' : tier === 2 ? 'Specialist' : 'Developing Edge',
    colour: commodity?.colour || '#A6A5A9'
  }
}

