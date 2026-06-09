import React from 'react'
import { useStore } from '../state/store.jsx'

const EVENT_COMMODITY = {
  OPEC_MEETING: 'CRUDE',
  EIA_REPORT: 'CRUDE',
  FED_MEETING: 'GOLD',
  PMI_RELEASE: 'COPPER',
  GEOPOLITICAL: 'WHEAT',
}

export default function CohortConsensus({ event }) {
  const { state } = useStore()
  if (!event) return null

  const commodityId = EVENT_COMMODITY[(event?.id || event?.type || '').toUpperCase()]
    || Object.values(EVENT_COMMODITY)[0]

  // Simulate cohort positioning from rivals
  const rivals = state.rivals || []
  const playerPos = (state.positions || []).find(p => p.commodityId === commodityId)
  const playerBias = playerPos ? playerPos.direction : 'flat'

  // Simulate rival positioning based on personality + OPEC
  const opec = state.marketVariables?.opecCompliance ?? 82
  const personalityBias = (r) => {
    const p = r.personality || 'fundamental'
    if (commodityId === 'CRUDE') {
      if (p === 'trend_follower') return opec > 82 ? 'long' : 'short'
      if (p === 'contrarian') return opec > 82 ? 'short' : 'long'
      if (p === 'event_driven') return Math.random() > 0.5 ? 'long' : 'short'
      return Math.random() > 0.45 ? 'long' : 'short'
    }
    return Math.random() > 0.5 ? 'long' : 'flat'
  }

  const allBiases = [playerBias, ...rivals.map(personalityBias)]
  const total = allBiases.length
  const longs = allBiases.filter(b => b === 'long').length
  const shorts = allBiases.filter(b => b === 'short').length
  const flats = total - longs - shorts
  const longPct = Math.round((longs / total) * 100)
  const shortPct = Math.round((shorts / total) * 100)
  const flatPct = 100 - longPct - shortPct

  const crowded = longPct > 70 || shortPct > 70
  const contrarian = (playerBias === 'long' && longPct > 70) || (playerBias === 'short' && shortPct > 70)

  return (
    <div className="card p-4 space-y-3 mb-3 border border-white/10">
      <div className="text-micro uppercase tracking-wider text-text-secondary">Cohort Positioning — {commodityId}</div>
      <div className="flex gap-1 h-5 rounded overflow-hidden">
        <div className="bg-profit/70 transition-all" style={{ width: `${longPct}%` }} title={`${longPct}% long`} />
        <div className="bg-bg-secondary" style={{ width: `${flatPct}%` }} title={`${flatPct}% flat`} />
        <div className="bg-loss/70 transition-all" style={{ width: `${shortPct}%` }} title={`${shortPct}% short`} />
      </div>
      <div className="flex justify-between text-micro text-text-secondary">
        <span className="text-profit">{longPct}% long</span>
        <span>{flatPct}% flat</span>
        <span className="text-loss">{shortPct}% short</span>
      </div>
      {crowded && (
        <div className="text-micro p-2 bg-bg-secondary rounded" style={{ color: '#F6AD55' }}>
          ⚠ The trade is crowded — {longPct > 70 ? `${longPct}% of your cohort is long` : `${shortPct}% is short`}.
          Crowded trades are vulnerable to sharp reversals when the consensus is wrong.
          {contrarian && ' You are on the consensus side.'}
        </div>
      )}
      <div className="text-micro text-text-secondary">
        You are: <span className="font-semibold" style={{ color: playerBias === 'long' ? '#1F7A43' : playerBias === 'short' ? '#BE3A2B' : '#586A5B' }}>{playerBias}</span>
      </div>
    </div>
  )
}
