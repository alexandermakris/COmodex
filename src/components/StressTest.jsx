import React from 'react'
import { useStore } from '../state/store.jsx'

const SCENARIOS = [
  { label: '-5%',  pct: 0.05 },
  { label: '-10%', pct: 0.10 },
  { label: '-15%', pct: 0.15 },
]

function fmtUSD(n) {
  const abs = Math.abs(n)
  const str = abs >= 1000
    ? '$' + (abs / 1000).toFixed(1) + 'k'
    : '$' + abs.toFixed(0)
  return n < 0 ? '-' + str : str
}

function computeStressImpact(pos, prices, scenarioPct) {
  if (pos.type === 'spread') {
    // Both legs move adversely: long leg A drops, short leg B rises
    // Spread is long legA / short legB by convention
    const adverseA = (prices[pos.legA] ?? pos.entryPriceA) * (1 - scenarioPct)
    const adverseB = (prices[pos.legB] ?? pos.entryPriceB) * (1 + scenarioPct)
    const pnlA = ((adverseA - pos.entryPriceA) / pos.entryPriceA) * pos.notional
    const pnlB = -((adverseB - pos.entryPriceB) / pos.entryPriceB) * pos.notional
    return pnlA + pnlB
  }

  // Standard position
  const currentPrice = prices[pos.commodityId] ?? pos.entryPrice
  if (pos.direction === 'long') {
    // Adverse: price drops. P&L = (adversePrice - entryPrice) / entryPrice * notional (negative)
    const adversePrice = currentPrice * (1 - scenarioPct)
    return ((adversePrice - pos.entryPrice) / pos.entryPrice) * pos.notional
  }
  // Short: adverse = price rises. P&L = (entryPrice - adversePrice) / entryPrice * notional (negative)
  const adversePrice = currentPrice * (1 + scenarioPct)
  return ((pos.entryPrice - adversePrice) / pos.entryPrice) * pos.notional
}

function isStopTriggered(pos, prices, scenarioPct) {
  if (!pos.stopLoss) return false
  if (pos.type === 'spread') return false
  const currentPrice = prices[pos.commodityId] ?? pos.entryPrice
  if (pos.direction === 'long') {
    const adversePrice = currentPrice * (1 - scenarioPct)
    const movePct = (adversePrice - pos.entryPrice) / pos.entryPrice
    return Math.abs(movePct) >= pos.stopLoss
  }
  const adversePrice = currentPrice * (1 + scenarioPct)
  const movePct = (adversePrice - pos.entryPrice) / pos.entryPrice
  return movePct >= pos.stopLoss
}

function positionLabel(pos) {
  if (pos.type === 'spread') {
    return `${pos.legA}/${pos.legB} SPREAD`
  }
  return `${pos.commodityId} ${pos.direction.toUpperCase()}`
}

export default function StressTest({ onClose }) {
  const { state } = useStore()
  const { positions, prices } = state

  const rows = positions.map((pos) => {
    const scenarios = SCENARIOS.map(({ pct }) => ({
      impact: computeStressImpact(pos, prices, pct),
      stopTriggered: isStopTriggered(pos, prices, pct),
    }))
    return { pos, scenarios }
  })

  const totals = SCENARIOS.map((_, si) =>
    rows.reduce((sum, r) => sum + r.scenarios[si].impact, 0)
  )

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-bg-secondary border border-border rounded-xl p-5 w-full max-w-xl">
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <div>
            <div className="text-data font-semibold">Portfolio Stress Test</div>
            <div className="text-micro text-text-secondary">adverse simultaneous move vs all positions</div>
          </div>
          <button
            onClick={onClose}
            className="text-text-secondary hover:text-text-primary transition-colors text-lg leading-none ml-4"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {positions.length === 0 ? (
          <div className="text-data text-text-secondary text-center py-8">
            No open positions to stress test.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-micro">
              <thead>
                <tr className="border-b border-border text-text-secondary">
                  <th className="text-left pb-2 pr-3 font-medium">Position</th>
                  <th className="text-right pb-2 pr-3 font-medium">Notional</th>
                  {SCENARIOS.map((s) => (
                    <th key={s.label} className="text-right pb-2 pr-2 font-medium" style={{ color: '#FC8181' }}>
                      {s.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {rows.map(({ pos, scenarios }) => (
                  <tr key={pos.id} className="hover:bg-bg-primary/30 transition-colors">
                    <td className="py-2 pr-3 text-text-primary font-medium">
                      {positionLabel(pos)}
                    </td>
                    <td className="py-2 pr-3 text-right text-text-secondary mono">
                      {fmtUSD(pos.notional)}
                    </td>
                    {scenarios.map(({ impact, stopTriggered }, si) => (
                      <td key={si} className="py-2 pr-2 text-right">
                        <span className="mono" style={{ color: '#FC8181' }}>
                          {fmtUSD(impact)}
                        </span>
                        {stopTriggered && (
                          <div className="text-micro font-bold mt-0.5" style={{ color: '#FC8181' }}>
                            STOP TRIGGERED
                          </div>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border">
                  <td className="pt-2 pr-3 text-text-secondary font-semibold" colSpan={2}>
                    Total Impact
                  </td>
                  {totals.map((total, si) => (
                    <td key={si} className="pt-2 pr-2 text-right">
                      <span className="mono font-bold" style={{ color: '#FC8181' }}>
                        {fmtUSD(total)}
                      </span>
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
