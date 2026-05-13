import { useStore } from '../state/store.jsx'

function buildHeadlines(v) {
  const headlines = []

  try {
    // CRUDE
    if (v.opec != null) {
      if (v.opec < 75) headlines.push('OPEC compliance falls to ' + v.opec.toFixed(0) + '% — Brent facing headwinds')
      else if (v.opec > 92) headlines.push('OPEC compliance strengthens to ' + v.opec.toFixed(0) + '% — supply discipline intact')
    }
    if (v.eia != null) {
      if (v.eia > 2) headlines.push('EIA reports surprise inventory build — crude under pressure')
      else if (v.eia < -2) headlines.push('EIA shows unexpected inventory draw — bullish for WTI')
    }
    if (v.geo != null && v.geo > 8) headlines.push('Geopolitical risk premium elevated at ' + v.geo.toFixed(1) + ' — Middle East tensions cited')
    if (v.refinery != null && v.refinery < 80) headlines.push('Refinery utilisation drops to ' + v.refinery.toFixed(0) + '% — demand signal weakening')

    // NATGAS
    if (v.storage != null) {
      if (v.storage < -15) headlines.push('Natural gas storage running ' + Math.abs(v.storage).toFixed(0) + '% below 5-year average — supply tightness warning')
      else if (v.storage > 15) headlines.push('Gas storage at ' + v.storage.toFixed(0) + '% above seasonal norms — price cap pressure')
    }
    if (v.hdd != null && v.hdd > 30) headlines.push('Extreme cold forecast — heating demand spike expected in Henry Hub')
    if (v.lng != null && v.lng > 95) headlines.push('LNG export facilities running at full capacity — domestic market tightening')

    // GOLD
    if (v.realRate != null && v.realRate < 0) headlines.push('Negative real rates support gold — bullion bid strengthens')
    if (v.cbBuying != null && v.cbBuying > 600) headlines.push('Central bank gold purchases accelerating — ' + v.cbBuying.toFixed(0) + ' tonnes annualised pace')
    if (v.inflation != null && v.inflation > 3.5) headlines.push('Inflation expectations breach 3.5% — gold seen as hedge')

    // COPPER
    if (v.pmi != null) {
      if (v.pmi < 47) headlines.push('Chinese manufacturing PMI at ' + v.pmi.toFixed(1) + ' — copper demand outlook softens')
      else if (v.pmi > 52) headlines.push('Chinese PMI beats estimates at ' + v.pmi.toFixed(1) + ' — copper demand accelerating')
    }
    if (v.mineDisrupt != null && v.mineDisrupt > 10) headlines.push('Mining disruption index surges — copper supply chain at risk')
    if (v.ev != null && v.ev > 70) headlines.push('EV adoption index hits ' + v.ev.toFixed(0) + ' — copper long-term demand bull case intact')

    // WHEAT
    if (v.blackSea != null && v.blackSea > 7) headlines.push('Black Sea shipping disruption escalates — wheat export corridor at risk')
    if (v.harvest != null && v.harvest < 80) headlines.push('Global harvest yield index at ' + v.harvest.toFixed(0) + ' — below-average crop season developing')
    if (v.foodAlert != null && v.foodAlert > 3) headlines.push('UN raises food security alert — agri commodity prices supported')

    // GLOBAL
    if (v.usd != null) {
      if (v.usd > 108) headlines.push('USD index rallies to ' + v.usd.toFixed(1) + ' — commodity complex under pressure')
      else if (v.usd < 95) headlines.push('Dollar weakness continues — commodity markets rally broadly')
    }
    if (v.risk != null) {
      if (v.risk < -40) headlines.push('Risk-off sentiment dominates — flight to safe havens underway')
      else if (v.risk > 40) headlines.push('Risk appetite returns — commodity funds adding long exposure')
    }
    if (v.freight != null && v.freight > 130) headlines.push('Freight costs surge — shipping bottlenecks hitting commodity supply chains')
  } catch (_) {
    // swallow variable errors
  }

  // Neutral fillers always included
  const fillers = [
    'Commodities desk — London open',
    'Markets update — trading session in progress',
    'Volatility index steady — options premiums normalising',
  ]

  const combined = [...fillers, ...headlines]
  // Deduplicate
  const seen = new Set()
  const unique = combined.filter(h => {
    if (seen.has(h)) return false
    seen.add(h)
    return true
  })

  // Ensure at least 6
  while (unique.length < 6) unique.push(fillers[unique.length % fillers.length] + ' ')

  return unique
}

export default function NewsTicker() {
  try {
    const { state: storeState } = useStore()
    const variables = storeState?.variables || {}
    const headlines = buildHeadlines(variables)
    const text = headlines.join('   ·   ')

    return (
      <div className="bg-bg-secondary border-b border-border py-1 px-3 overflow-hidden flex items-center">
        <style>{`
          @keyframes ticker {
            from { transform: translateX(0) }
            to   { transform: translateX(-50%) }
          }
        `}</style>
        {/* LIVE badge */}
        <span className="bg-gold text-bg-primary px-2 py-0.5 rounded text-micro font-semibold mr-3 shrink-0">
          LIVE
        </span>
        {/* Scrolling text */}
        <div className="overflow-hidden flex-1">
          <div
            className="text-micro mono text-text-secondary"
            style={{
              whiteSpace: 'nowrap',
              animation: 'ticker 60s linear infinite',
              display: 'inline-block',
            }}
          >
            {text}{'     '}{text}
          </div>
        </div>
      </div>
    )
  } catch (_) {
    return null
  }
}
