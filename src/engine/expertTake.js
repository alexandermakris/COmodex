/**
 * Generate expert positioning bias from current game state variables.
 * Returns array of { commodity, symbol, bias, confidence, reasoning }
 */
export function generateExpertTake(state) {
  const v = state.marketVariables || {}
  const opec = v.opecCompliance ?? 82
  const eia = v.eiaInventoryChange ?? 0      // negative = draw (bullish crude)
  const realRate = v.realRate ?? 0
  const pmi = v.globalPMI ?? 50
  const blackSea = v.blackSeaDisruption ?? 40
  const storage = v.natgasStorage ?? 50      // % of seasonal norm
  const freight = v.freightIndex ?? 100
  const usdIndex = v.usdIndex ?? 100         // USD index: >104 = headwind for USD-denominated commodities

  const takes = []

  // CRUDE
  // Both signals must agree for high confidence; single-variable signals cap at medium
  const opecBullish = opec > 86
  const opecBearish = opec < 78
  const eiaBullish = eia < -1
  const eiaBearish = eia > 2
  const usdHeadwind = usdIndex > 104

  if (opecBullish && eiaBullish) {
    const usdNote = usdHeadwind ? ` USD at ${usdIndex.toFixed(0)} is a mild headwind — size accordingly.` : ''
    takes.push({ commodity: 'Crude Oil', symbol: 'CL', bias: 'long', confidence: 'high',
      reasoning: `OPEC compliance at ${opec}% and EIA inventories drawing — both signals align on tight fundamentals. Long bias supported.${usdNote}` })
  } else if (opecBullish && !eiaBearish) {
    takes.push({ commodity: 'Crude Oil', symbol: 'CL', bias: 'long', confidence: 'medium',
      reasoning: `OPEC compliance firm at ${opec}% but EIA data is not confirming. Single-variable signal — medium conviction only.` })
  } else if (eiaBullish && !opecBearish) {
    takes.push({ commodity: 'Crude Oil', symbol: 'CL', bias: 'long', confidence: 'medium',
      reasoning: `EIA inventories drawing (${eia.toFixed(1)}mb) but OPEC compliance is not at extremes. Demand signal without supply confirmation — medium conviction.` })
  } else if (opecBearish && eiaBearish) {
    takes.push({ commodity: 'Crude Oil', symbol: 'CL', bias: 'short', confidence: 'high',
      reasoning: `OPEC slippage (${opec}%) and inventory builds both signal loose supply — short crude bias, high confidence.` })
  } else if (opecBearish || eiaBearish) {
    takes.push({ commodity: 'Crude Oil', symbol: 'CL', bias: 'short', confidence: 'medium',
      reasoning: `${opecBearish ? `OPEC slippage (${opec}%)` : `Inventory build (${eia.toFixed(1)}mb)`} signals loose supply — short crude bias defensible, single-variable confidence.` })
  } else {
    takes.push({ commodity: 'Crude Oil', symbol: 'CL', bias: 'neutral', confidence: 'low',
      reasoning: `Crude fundamentals are mixed. No strong directional edge today.` })
  }

  // GOLD — real rate thresholds tightened; USD index is a significant headwind for gold
  // realRate < -1.0 → long high, < 0 → long medium, > 1.0 → short medium, > 2.0 → short high
  const usdGoldHeadwind = usdIndex > 104
  if (realRate < -1.0) {
    const usdNote = usdGoldHeadwind ? ` Note: strong USD (${usdIndex.toFixed(0)}) is a significant additional headwind despite the rate signal.` : ''
    takes.push({ commodity: 'Gold', symbol: 'XAU', bias: 'long', confidence: 'high',
      reasoning: `Real rates deeply negative at ${realRate.toFixed(1)}% — cash is losing purchasing power, gold opportunity cost is zero.${usdNote}` })
  } else if (realRate < 0) {
    const usdNote = usdGoldHeadwind ? ` Strong USD (${usdIndex.toFixed(0)}) offsets some of this tailwind.` : ''
    takes.push({ commodity: 'Gold', symbol: 'XAU', bias: 'long', confidence: 'medium',
      reasoning: `Negative real rates (${realRate.toFixed(1)}%) reduce gold's opportunity cost — medium conviction long.${usdNote}` })
  } else if (realRate > 2.0) {
    takes.push({ commodity: 'Gold', symbol: 'XAU', bias: 'short', confidence: 'high',
      reasoning: `Real rates at ${realRate.toFixed(1)}% — bonds are competing strongly with gold for capital. High confidence short bias.` })
  } else if (realRate > 1.0) {
    takes.push({ commodity: 'Gold', symbol: 'XAU', bias: 'short', confidence: 'medium',
      reasoning: `Real rates at ${realRate.toFixed(1)}% — meaningful opportunity cost for gold holders. Medium conviction short.` })
  } else if (usdGoldHeadwind) {
    // USD strength alone warrants a note even if rates are neutral
    takes.push({ commodity: 'Gold', symbol: 'XAU', bias: 'neutral', confidence: 'low',
      reasoning: `Real rates neutral but USD index at ${usdIndex.toFixed(0)} is a headwind for gold. No strong directional edge.` })
  }

  // COPPER
  if (pmi > 52) {
    takes.push({ commodity: 'Copper', symbol: 'HG', bias: 'long', confidence: 'medium',
      reasoning: `PMI at ${pmi} signals expanding manufacturing — copper demand typically follows.` })
  } else if (pmi < 48) {
    takes.push({ commodity: 'Copper', symbol: 'HG', bias: 'short', confidence: 'medium',
      reasoning: `PMI at ${pmi} — contraction territory. Copper is the leading indicator of industrial slowdown.` })
  }

  // WHEAT
  if (blackSea > 65) {
    takes.push({ commodity: 'Wheat', symbol: 'ZW', bias: 'long', confidence: 'medium',
      reasoning: `Black Sea disruption at ${blackSea}% — supply routes constrained. Wheat tends to spike on geopolitical risk.` })
  }

  // NATGAS — thresholds correct, leave unchanged
  if (storage < 85) {
    takes.push({ commodity: 'Natural Gas', symbol: 'NG', bias: 'long', confidence: 'medium',
      reasoning: `Storage at ${storage}% of seasonal norm — below average heading into demand season.` })
  } else if (storage > 115) {
    takes.push({ commodity: 'Natural Gas', symbol: 'NG', bias: 'short', confidence: 'low',
      reasoning: `Storage at ${storage}% of seasonal norm — well-supplied, limits upside.` })
  }

  // Return top 3 most confident
  const rank = { high: 0, medium: 1, low: 2 }
  return takes.sort((a, b) => rank[a.confidence] - rank[b.confidence]).slice(0, 3)
}

export const EXPERT_TAKE_DISCLAIMER = "Signals reflect simplified interpretations of market variables. Real commodity trading involves many additional factors including geopolitics, weather, logistics, and positioning data not captured here."
