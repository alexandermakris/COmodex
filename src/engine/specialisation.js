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

// Is this trade in the player's specialisation commodity?
export function isSpecialisationTrade(trade, state) {
  const spec = playerSpecialisation(state)
  return spec && trade.commodityId === spec.commodityId
}

// F8: Edge progression — what intel perks has the player unlocked?
// Returns an array of active perks based on trade count in specialisation commodity.
//   15 trades → weekly price direction signal
//   25 trades → early variable signal (supply chain intel)
//   40 trades → counterparty flow data (strong directional bias)
export function specialisationIntelPerks(state) {
  const spec = playerSpecialisation(state)
  if (!spec) return []
  const { commodityId, count } = spec
  const perks = []
  if (count >= 15) {
    perks.push({
      kind: 'weekly_direction',
      commodityId,
      label: 'Market Read',
      description: `Weekly price direction signal for ${commodityId}`
    })
  }
  if (count >= 25) {
    perks.push({
      kind: 'variable_early',
      commodityId,
      label: 'Supply Chain Intel',
      description: `Early variable signal for ${commodityId} supply chain`
    })
  }
  if (count >= 40) {
    perks.push({
      kind: 'flow_data',
      commodityId,
      label: 'Counterparty Flow',
      description: `Strong directional flow data for ${commodityId}`
    })
  }
  return perks
}

// Generate an intel hint based on the player's edge perks.
// Called in brief.js / morning brief generation.
export function generateEdgeIntel(state) {
  const perks = specialisationIntelPerks(state)
  if (!perks.length) return null
  const spec = playerSpecialisation(state)
  if (!spec) return null

  // Only generate every 3-5 days to avoid flooding the brief
  if ((state.dayIndex % 4) !== 1) return null

  const history = state.history?.priceHistory?.[spec.commodityId] || []
  if (history.length < 7) return null

  // Compute recent trend direction for the signal
  const recent = history.slice(-7)
  const trend = (recent[recent.length-1].price - recent[0].price) / recent[0].price
  const direction = trend > 0.01 ? 'bullish' : trend < -0.01 ? 'bearish' : 'mixed'
  const dirWord = trend > 0.015 ? 'strongly bullish' : trend > 0.005 ? 'mildly bullish' : trend < -0.015 ? 'strongly bearish' : trend < -0.005 ? 'mildly bearish' : 'range-bound'

  const topPerk = perks[perks.length - 1]  // highest unlocked perk
  const lines = {
    weekly_direction: `Your ${spec.commodityId} instincts are flagging: price action is ${dirWord} this week. Your edge is showing.`,
    variable_early: `Supply chain contacts are leaning ${direction} on ${spec.commodityId} — inventory and transport signals are consistent.`,
    flow_data: `Counterparty flows in ${spec.commodityId} are ${direction}. At ${spec.count} trades deep, you're reading this before most of the desk.`
  }
  return lines[topPerk.kind] || null
}
