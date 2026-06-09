import React from 'react'
import { useStore } from '../state/store.jsx'
import { fmtUSD } from '../utils/format.js'

const BENCHMARK_COMMODITY = 'CRUDE' // crude as the benchmark proxy

export default function BenchmarkTracker() {
  const { state } = useStore()
  const priceHistory = state.history?.priceHistory?.[BENCHMARK_COMMODITY] || []
  const closedTrades = state.closedTrades || []

  if (priceHistory.length < 2) {
    return (
      <div className="p-4 max-w-2xl mx-auto">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Performance</div>
        <div className="text-h font-semibold mt-1 mb-4">vs. Benchmark</div>
        <div className="card p-6 text-center text-data text-text-secondary">
          Not enough price history yet. Play for a few days to see benchmark comparison.
        </div>
      </div>
    )
  }

  const startPrice = priceHistory[0].price
  const currentPrice = priceHistory[priceHistory.length - 1].price
  const benchmarkReturn = ((currentPrice - startPrice) / startPrice) * 100

  // Player return
  const startEquity = state.startingEquity || 10000
  const currentEquity = state.equity || startEquity
  const playerReturn = ((currentEquity - startEquity) / startEquity) * 100
  const alpha = playerReturn - benchmarkReturn

  const beating = playerReturn > benchmarkReturn

  // Build comparison data points over time
  const equityHistory = state.equityHistory || []

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-6">
      <div>
        <div className="text-text-secondary text-micro uppercase tracking-wider">Performance</div>
        <div className="text-h font-semibold mt-1">vs. Buy-and-Hold Benchmark</div>
        <div className="text-data text-text-secondary mt-1">
          How your active trading compares to simply buying crude on Day 1 and holding.
        </div>
      </div>

      {/* Main comparison */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card p-4 text-center">
          <div className="text-micro uppercase tracking-wider text-text-secondary mb-2">Your Return</div>
          <div className="text-h font-bold" style={{ color: playerReturn >= 0 ? '#1F7A43' : '#BE3A2B' }}>
            {playerReturn >= 0 ? '+' : ''}{playerReturn.toFixed(1)}%
          </div>
          <div className="text-micro text-text-secondary mt-1">{fmtUSD(currentEquity - startEquity)} P&L</div>
        </div>
        <div className="card p-4 text-center">
          <div className="text-micro uppercase tracking-wider text-text-secondary mb-2">Buy & Hold Crude</div>
          <div className="text-h font-bold" style={{ color: benchmarkReturn >= 0 ? '#1F7A43' : '#BE3A2B' }}>
            {benchmarkReturn >= 0 ? '+' : ''}{benchmarkReturn.toFixed(1)}%
          </div>
          <div className="text-micro text-text-secondary mt-1">Passive benchmark</div>
        </div>
      </div>

      {/* Alpha */}
      <div className="card p-4 border-l-4" style={{ borderColor: beating ? '#1F7A43' : '#BE3A2B' }}>
        <div className="text-micro uppercase tracking-wider text-text-secondary mb-1">Your Alpha</div>
        <div className="text-h font-bold" style={{ color: beating ? '#1F7A43' : '#BE3A2B' }}>
          {alpha >= 0 ? '+' : ''}{alpha.toFixed(1)}%
        </div>
        <div className="text-data text-text-secondary mt-1">
          {beating
            ? `You are outperforming the benchmark by ${alpha.toFixed(1)}%. Your active trading is adding value over passive holding.`
            : `You are underperforming the benchmark by ${Math.abs(alpha).toFixed(1)}%. A passive crude position would have done better. Review your trade selection and timing.`}
        </div>
      </div>

      {/* Trade stats */}
      <div className="card p-4 space-y-3">
        <div className="text-micro uppercase tracking-wider text-text-secondary">Active vs. Passive</div>
        <div className="space-y-2">
          {[
            { label: 'Total trades made', value: closedTrades.length },
            { label: 'Trades needed to beat benchmark', value: closedTrades.length > 0 ? 'Each one' : '—' },
            { label: 'Win rate required to beat buy-and-hold', value: '> 50% with good sizing' },
          ].map(row => (
            <div key={row.label} className="flex justify-between text-data">
              <span className="text-text-secondary">{row.label}</span>
              <span>{row.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-4 bg-bg-secondary">
        <div className="text-micro uppercase tracking-wider text-text-secondary mb-2">What alpha means</div>
        <p className="text-data text-text-secondary leading-relaxed">
          Alpha is the return you generate above a passive benchmark. In the real world, fund managers are paid to generate alpha —
          to beat what an investor could get by just buying a commodity ETF. Most fail most of the time.
          If you can consistently generate positive alpha, you have a genuine edge.
        </p>
      </div>
    </div>
  )
}
