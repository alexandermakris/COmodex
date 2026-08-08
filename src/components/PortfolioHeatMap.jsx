import React from 'react'
import { useStore } from '../state/store.jsx'
import { fmtUSD } from '../utils/format.js'

const COMMODITY_TAGS = { CRUDE: 'CL', NATGAS: 'NG', GOLD: 'AU', COPPER: 'CU', WHEAT: 'ZW' }

function pnlColor(pnl, max) {
  if (max === 0) return '#565A60'
  const ratio = Math.max(-1, Math.min(1, pnl / Math.max(Math.abs(max), 1)))
  if (ratio > 0.5) return '#276749'
  if (ratio > 0.1) return '#2F855A'
  if (ratio > -0.1) return '#565A60'
  if (ratio > -0.5) return '#9B2C2C'
  return '#C53030'
}

export default function PortfolioHeatMap() {
  const { state } = useStore()
  const positions = state.positions || []
  const prices = state.prices || {}

  if (positions.length === 0) {
    return (
      <div className="p-4 max-w-2xl mx-auto">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Portfolio</div>
        <div className="text-h font-semibold mt-1 mb-6">Heat Map</div>
        <div className="card p-8 text-center text-text-secondary text-data">No open positions. Open trades in the Markets page to see your portfolio heat map.</div>
      </div>
    )
  }

  // Compute P&L per position
  const enriched = positions.map(p => {
    const cur = prices[p.commodityId] || p.entryPrice
    const qty = (p.notional || 0) / p.entryPrice
    const sign = p.direction === 'long' ? 1 : -1
    const pnl = (cur - p.entryPrice) * qty * sign
    const pnlPct = ((cur - p.entryPrice) / p.entryPrice) * 100 * sign
    return { ...p, pnl, pnlPct, currentPrice: cur }
  })

  const maxAbsPnl = Math.max(...enriched.map(p => Math.abs(p.pnl)), 1)
  const totalPnl = enriched.reduce((s, p) => s + p.pnl, 0)
  const totalNotional = enriched.reduce((s, p) => s + (p.notional || 0), 0)

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-6">
      <div>
        <div className="text-text-secondary text-micro uppercase tracking-wider">Portfolio</div>
        <div className="text-h font-semibold mt-1">Heat Map</div>
        <div className="text-data text-text-secondary mt-1">
          Tile size = position notional. Colour = unrealised P&L.
        </div>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Open positions', value: enriched.length },
          { label: 'Total notional', value: fmtUSD(totalNotional) },
          { label: 'Unrealised P&L', value: (totalPnl >= 0 ? '+' : '') + fmtUSD(totalPnl), colour: totalPnl >= 0 ? '#48BB78' : '#FC8181' }
        ].map(s => (
          <div key={s.label} className="card p-3 text-center">
            <div className="text-micro text-text-secondary uppercase tracking-wider">{s.label}</div>
            <div className="text-data font-semibold mt-1" style={s.colour ? { color: s.colour } : {}}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Heat map grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {enriched.map((p, i) => (
          <div
            key={i}
            className="rounded-lg p-4 flex flex-col gap-2 min-h-[100px]"
            style={{ backgroundColor: pnlColor(p.pnl, maxAbsPnl) }}
          >
            <div className="flex items-center justify-between">
              <span className="text-micro font-bold mono text-white/80 tracking-wider">{COMMODITY_TAGS[p.commodityId] || p.commodityId}</span>
              <span className="text-micro font-bold text-white/80 uppercase">{p.direction}</span>
            </div>
            <div>
              <div className="text-data font-semibold text-white">{p.commodityId}</div>
              <div className="text-micro text-white/70">Entry: {p.entryPrice?.toFixed(2)}</div>
              <div className="text-micro text-white/70">Now: {p.currentPrice?.toFixed(2)}</div>
            </div>
            <div className="mt-auto">
              <div className="text-data font-bold text-white">
                {p.pnl >= 0 ? '+' : ''}{fmtUSD(p.pnl)}
              </div>
              <div className="text-micro text-white/70">
                {p.pnlPct >= 0 ? '+' : ''}{p.pnlPct.toFixed(1)}%
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Biggest winner / loser */}
      {enriched.length >= 2 && (() => {
        const best = [...enriched].sort((a, b) => b.pnl - a.pnl)[0]
        const worst = [...enriched].sort((a, b) => a.pnl - b.pnl)[0]
        return (
          <div className="grid grid-cols-2 gap-3">
            <div className="card p-3 border-l-2" style={{ borderColor: '#48BB78' }}>
              <div className="text-micro text-text-secondary uppercase tracking-wider">Best position</div>
              <div className="text-data font-semibold mt-1">{best.commodityId} {best.direction}</div>
              <div className="text-data" style={{ color: '#48BB78' }}>+{fmtUSD(best.pnl)}</div>
            </div>
            <div className="card p-3 border-l-2" style={{ borderColor: '#FC8181' }}>
              <div className="text-micro text-text-secondary uppercase tracking-wider">Worst position</div>
              <div className="text-data font-semibold mt-1">{worst.commodityId} {worst.direction}</div>
              <div className="text-data" style={{ color: '#FC8181' }}>{fmtUSD(worst.pnl)}</div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
