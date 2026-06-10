import React from 'react'
import { useStore } from '../state/store.jsx'

function analyseTradesByCommodity(trades) {
  const by = {}
  for (const t of trades) {
    if (!by[t.commodityId]) by[t.commodityId] = { wins: 0, losses: 0, totalPnl: 0 }
    if (t.pnl > 0) by[t.commodityId].wins++
    else by[t.commodityId].losses++
    by[t.commodityId].totalPnl += t.pnl || 0
  }
  return by
}

function behaviouralInsights(trades) {
  const insights = []
  if (trades.length === 0) return insights

  // Hold time asymmetry
  const winners = trades.filter(t => t.pnl > 0)
  const losers = trades.filter(t => t.pnl < 0)
  const avgWinHold = winners.length ? winners.reduce((s, t) => s + (t.holdDays || 1), 0) / winners.length : 0
  const avgLossHold = losers.length ? losers.reduce((s, t) => s + (t.holdDays || 1), 0) / losers.length : 0
  if (avgLossHold > avgWinHold * 1.3) {
    insights.push('You hold losing positions longer than winning ones. This is one of the most common behavioural biases in trading — the disposition effect. Cut losers faster.')
  } else if (avgWinHold > avgLossHold * 1.3) {
    insights.push('You let your winners run longer than your losers — good discipline. Keep developing this edge.')
  }

  // Win rate
  const winRate = trades.length ? (winners.length / trades.length) * 100 : 0
  if (winRate < 45) insights.push(`Your win rate was ${winRate.toFixed(0)}%. Below 50% is not necessarily bad — it depends on your average win vs. loss size. But review your entry criteria.`)
  else if (winRate > 65) insights.push(`Strong win rate of ${winRate.toFixed(0)}%. Make sure you are sizing winners appropriately — a high win rate can mask poor risk/reward ratios.`)

  // Overtrading
  if (trades.length > 40) insights.push('You made a high number of trades this year. More trades does not mean more edge — quality over quantity.')

  return insights
}

export default function AnnualTradingLetter() {
  const { state } = useStore()
  const closedTrades = state.closedTrades || []
  const year = Math.floor((state.dayIndex || 0) / 260) + 1
  const yearTrades = closedTrades.slice(-260) // Approximate last year

  const by = analyseTradesByCommodity(yearTrades)
  const insights = behaviouralInsights(yearTrades)

  const commodities = Object.entries(by).map(([id, data]) => ({
    id, ...data,
    winRate: data.wins + data.losses > 0 ? (data.wins / (data.wins + data.losses) * 100) : 0
  }))
  const best = [...commodities].sort((a, b) => b.winRate - a.winRate)[0]
  const worst = [...commodities].sort((a, b) => a.winRate - b.winRate)[0]
  const totalPnl = yearTrades.reduce((s, t) => s + (t.pnl || 0), 0)
  const wins = yearTrades.filter(t => t.pnl > 0).length
  const winRate = yearTrades.length ? (wins / yearTrades.length * 100) : 0

  const nextYearFocus = worst ? `${worst.id} (${worst.winRate.toFixed(0)}% win rate — your weakest market)` : 'risk management fundamentals'

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-6">
      {/* Letter header */}
      <div className="card p-6 space-y-1">
        <div className="text-micro uppercase tracking-wider text-text-secondary">Annual Review</div>
        <div className="text-h font-semibold">Year {year} Trading Letter</div>
        <div className="text-data text-text-secondary">{state.name || 'Trader'} · {state.cityId || 'London'} desk</div>
      </div>

      {/* Performance summary */}
      <div className="card p-5 border-l-4" style={{ borderColor: totalPnl >= 0 ? '#48BB78' : '#FC8181' }}>
        <div className="text-micro uppercase tracking-wider text-text-secondary mb-3">Year {year} Performance Summary</div>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-h font-bold" style={{ color: totalPnl >= 0 ? '#48BB78' : '#FC8181' }}>
              {totalPnl >= 0 ? '+' : ''}${Math.abs(totalPnl).toFixed(0)}
            </div>
            <div className="text-micro text-text-secondary">Total P&L</div>
          </div>
          <div>
            <div className="text-h font-bold">{yearTrades.length}</div>
            <div className="text-micro text-text-secondary">Trades</div>
          </div>
          <div>
            <div className="text-h font-bold">{winRate.toFixed(0)}%</div>
            <div className="text-micro text-text-secondary">Win rate</div>
          </div>
        </div>
      </div>

      {/* Commodity breakdown */}
      {commodities.length > 0 && (
        <div className="card p-5 space-y-3">
          <div className="text-micro uppercase tracking-wider text-text-secondary">By Commodity</div>
          {commodities.map(c => (
            <div key={c.id} className="flex items-center justify-between">
              <div className="text-data">{c.id}</div>
              <div className="flex items-center gap-4 text-data text-text-secondary">
                <span>{c.wins}W / {c.losses}L</span>
                <span className="mono" style={{ color: c.winRate >= 50 ? '#48BB78' : '#FC8181' }}>{c.winRate.toFixed(0)}%</span>
                <span style={{ color: c.totalPnl >= 0 ? '#48BB78' : '#FC8181' }}>{c.totalPnl >= 0 ? '+' : ''}${c.totalPnl.toFixed(0)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Best / worst */}
      {best && worst && best.id !== worst.id && (
        <div className="grid grid-cols-2 gap-3">
          <div className="card p-4 border-l-2" style={{ borderColor: '#48BB78' }}>
            <div className="text-micro text-text-secondary uppercase tracking-wider">Strongest market</div>
            <div className="text-data font-semibold mt-1">{best.id}</div>
            <div className="text-data" style={{ color: '#48BB78' }}>{best.winRate.toFixed(0)}% win rate</div>
          </div>
          <div className="card p-4 border-l-2" style={{ borderColor: '#FC8181' }}>
            <div className="text-micro text-text-secondary uppercase tracking-wider">Needs work</div>
            <div className="text-data font-semibold mt-1">{worst.id}</div>
            <div className="text-data" style={{ color: '#FC8181' }}>{worst.winRate.toFixed(0)}% win rate</div>
          </div>
        </div>
      )}

      {/* Behavioural insights */}
      {insights.length > 0 && (
        <div className="card p-5 space-y-3">
          <div className="text-micro uppercase tracking-wider text-text-secondary">Behavioural Analysis</div>
          {insights.map((ins, i) => (
            <div key={i} className="flex items-start gap-2 text-data text-text-secondary">
              <span className="text-gold flex-none mt-0.5">◆</span>
              <span>{ins}</span>
            </div>
          ))}
        </div>
      )}

      {/* Year ahead */}
      <div className="card p-5 border border-gold/20 space-y-2">
        <div className="text-micro uppercase tracking-wider text-gold">Year {year + 1} Focus</div>
        <div className="text-data text-text-secondary leading-relaxed">
          Based on your Year {year} data, prioritise: <strong className="text-text-primary">{nextYearFocus}</strong>.
          {insights.length === 0 && ' Continue developing your process systematically.'}
        </div>
      </div>
    </div>
  )
}
