// Takes state object, returns array of { title: string, text: string, type: 'signal'|'warning'|'opportunity'|'context' }

export function interpretBrief(state) {
  const insights = []
  const v = state.variables || {}
  const prices = state.prices || {}
  const positions = state.positions || []

  // --- CRUDE / OPEC signal ---
  if (v.opec !== undefined) {
    if (v.opec < 75) {
      insights.push({
        type: 'warning',
        title: 'OPEC compliance is breaking down',
        text: `Compliance at ${v.opec?.toFixed(0)}% means member countries are pumping more oil than agreed. When quotas are cheated, the cartel loses its ability to support prices. Watch for crude weakness.`
      })
    } else if (v.opec > 92) {
      insights.push({
        type: 'signal',
        title: 'OPEC compliance is unusually tight',
        text: `With compliance at ${v.opec?.toFixed(0)}%, the cartel is holding firm. This typically supports crude prices — less supply than agreed. Any demand surprise here could spike oil significantly.`
      })
    }
  }

  // --- EIA inventory ---
  if (v.eia !== undefined) {
    if (v.eia < -2) {
      insights.push({
        type: 'signal',
        title: 'Crude inventory draw is accelerating',
        text: `EIA data is showing consistent inventory draws. This means demand is outpacing supply in the US market — typically bullish for crude prices. Watch refinery utilisation for confirmation.`
      })
    } else if (v.eia > 2) {
      insights.push({
        type: 'warning',
        title: 'Crude inventory build is bearish',
        text: `Inventories are building. When storage fills, it puts pressure on the spot price — producers have fewer options for moving barrels. A build above 3m bbls/week is considered a significant bearish signal.`
      })
    }
  }

  // --- Real rates and gold ---
  if (v.realRate !== undefined) {
    if (v.realRate > 2.5) {
      insights.push({
        type: 'warning',
        title: 'High real rates are a gold headwind',
        text: `Real rates at ${v.realRate?.toFixed(1)}% make bonds attractive relative to gold. Gold pays no yield — so when real returns on cash and bonds are high, the opportunity cost of holding gold rises. Typically bearish for XAU.`
      })
    } else if (v.realRate < 0) {
      insights.push({
        type: 'opportunity',
        title: 'Negative real rates support gold',
        text: `Real rates are negative — meaning cash is losing purchasing power in real terms. This is historically the most supportive environment for gold, which acts as a store of value when real returns elsewhere are negative.`
      })
    }
  }

  // --- PMI and copper ---
  if (v.pmi !== undefined) {
    if (v.pmi < 48) {
      insights.push({
        type: 'warning',
        title: 'PMI below 50 — manufacturing contracting',
        text: `PMI at ${v.pmi?.toFixed(1)} signals manufacturing is shrinking. Copper and other industrial metals are sensitive to this — less manufacturing activity means less demand for base metals. Watch for copper weakness.`
      })
    } else if (v.pmi > 53) {
      insights.push({
        type: 'signal',
        title: 'Strong PMI — industrial metals supported',
        text: `PMI at ${v.pmi?.toFixed(1)} — manufacturing is expanding. This is positive for copper and industrial commodities. China's PMI is particularly important since it consumes 55% of global copper.`
      })
    }
  }

  // --- Black Sea / wheat ---
  if (v.blackSea !== undefined && v.blackSea > 7) {
    insights.push({
      type: 'warning',
      title: 'Black Sea disruption is elevated',
      text: `Disruption at ${v.blackSea?.toFixed(1)} — Ukraine and Russia together supply 30% of global wheat exports. When Black Sea shipping is disrupted, food prices spike globally. Wheat is the most directly exposed commodity.`
    })
  }

  // --- Geopolitical risk ---
  if (v.geo !== undefined && v.geo > 7) {
    insights.push({
      type: 'warning',
      title: 'Geopolitical risk is elevated',
      text: `Geo risk at ${v.geo?.toFixed(1)} means there is heightened probability of supply disruption events. Crude and gold typically benefit from safe-haven demand. This environment favours smaller position sizes and tighter stops.`
    })
  }

  // --- USD ---
  if (v.usd !== undefined) {
    if (v.usd > 107) {
      insights.push({
        type: 'context',
        title: 'Strong USD is a commodity headwind',
        text: `USD index at ${v.usd?.toFixed(0)} — a strong dollar makes commodities more expensive in other currencies, reducing global demand. Most commodities are priced in USD, so dollar strength creates systematic headwinds for the entire complex.`
      })
    } else if (v.usd < 97) {
      insights.push({
        type: 'context',
        title: 'Weak USD is supportive for commodities',
        text: `USD index at ${v.usd?.toFixed(0)} — dollar weakness makes commodities cheaper for buyers in other currencies, supporting demand. A weak dollar environment is typically constructive for commodity longs.`
      })
    }
  }

  // --- Position-specific context ---
  for (const p of positions.slice(0, 2)) {
    const cur = prices[p.commodityId]
    const move = cur ? (cur - p.entryPrice) / p.entryPrice : 0
    if (p.type === 'option' || p.type === 'spread') continue
    if (Math.abs(move) > 0.05) {
      insights.push({
        type: move > 0 ? 'signal' : 'warning',
        title: `Your ${p.commodityId} ${p.direction} is ${move > 0 ? 'working' : 'under pressure'}`,
        text: `You're ${Math.abs(move * 100).toFixed(1)}% ${move > 0 ? 'up' : 'down'} on this position. ${move > 0 ? 'Review whether the original thesis still holds before adding.' : 'If your thesis is still intact, review your stop-loss level. If the thesis has changed, consider reducing size.'}`
      })
    }
  }

  // --- Gas storage ---
  if (v.storage !== undefined) {
    if (v.storage < -5) {
      insights.push({
        type: 'signal',
        title: 'Gas storage below seasonal norms',
        text: `Storage is ${Math.abs(v.storage).toFixed(1)} below seasonal average. Tight storage means less buffer if winter demand spikes. This is typically bullish for Henry Hub natural gas, especially heading into heating season.`
      })
    }
  }

  // Always ensure at least 2 insights — add a generic one if needed
  if (insights.length < 2) {
    insights.push({
      type: 'context',
      title: 'Markets in a quiet phase',
      text: 'No major variable extremes today. This is a good time to review open positions, check your stop-loss levels, and plan for upcoming calendar events. The quiet periods are where preparation happens.'
    })
  }

  return insights.slice(0, 5)
}
