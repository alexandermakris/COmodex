import React from 'react'
import { useStore } from '../state/store.jsx'
import { fmtUSD } from '../utils/format.js'

export default function WeeklyPeerComparison() {
  const { state } = useStore()
  const rivals = state.rivals || []
  if (rivals.length === 0) return null

  // Get this week's P&L (approx: last 5 closed trades)
  const closedTrades = state.closedTrades || []
  const recentTrades = closedTrades.filter(t => t.day >= (state.dayIndex - 5))
  const playerWeekPnl = recentTrades.reduce((s, t) => s + (t.pnl || 0), 0)

  // Rivals' week P&L (simulated from their stats/equity)
  const rivalData = rivals.map(r => ({
    name: r.name,
    weekPnl: r.weeklyPnl || (Math.random() * 2000 - 800), // fallback if not tracked
    rank: r.rank || 'analyst'
  })).sort((a, b) => b.weekPnl - a.weekPnl)

  // Find player rank
  const allPnls = [...rivalData.map(r => r.weekPnl), playerWeekPnl].sort((a, b) => b - a)
  const playerRank = allPnls.indexOf(playerWeekPnl) + 1
  const total = allPnls.length
  const median = allPnls[Math.floor(total / 2)]
  const top = rivalData[0]

  const beatCount = rivalData.filter(r => playerWeekPnl > r.weekPnl).length
  const pctBeat = total > 1 ? Math.round((beatCount / (total - 1)) * 100) : 0

  return (
    <div className="card p-5 mt-4 space-y-4">
      <div className="text-micro uppercase tracking-wider text-text-secondary">This Week vs. Your Cohort</div>

      {/* Player summary */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-data font-semibold">You</div>
          <div className="text-micro text-text-secondary">Ranked #{playerRank} of {total}</div>
        </div>
        <div className="text-h font-bold" style={{ color: playerWeekPnl >= 0 ? '#48BB78' : '#FC8181' }}>
          {playerWeekPnl >= 0 ? '+' : ''}{fmtUSD(playerWeekPnl)}
        </div>
      </div>

      {/* Comparison bar */}
      <div className="space-y-2">
        {[
          { label: 'Top performer', name: top?.name, pnl: top?.weekPnl },
          { label: 'Median', name: 'Cohort median', pnl: median },
          { label: 'You', name: state.name || 'You', pnl: playerWeekPnl, highlight: true }
        ].map((row, i) => {
          const maxAbs = Math.max(...allPnls.map(Math.abs), 1)
          const pct = Math.min(100, Math.abs(row.pnl / maxAbs) * 100)
          const positive = row.pnl >= 0
          return (
            <div key={i} className="space-y-1">
              <div className="flex justify-between text-micro text-text-secondary">
                <span>{row.label} {row.name ? `(${row.name})` : ''}</span>
                <span style={{ color: positive ? '#48BB78' : '#FC8181' }}>{positive ? '+' : ''}{fmtUSD(row.pnl)}</span>
              </div>
              <div className="h-1.5 bg-bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: row.highlight ? '#C8A84B' : (positive ? '#48BB78' : '#FC8181')
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>

      <div className="text-data text-text-secondary">
        {playerWeekPnl > median
          ? `You outperformed ${pctBeat}% of your cohort this week. ${playerWeekPnl > (top?.weekPnl || 0) ? 'Top of the desk — well done.' : `${top?.name || 'The top performer'} led the desk.`}`
          : `You underperformed the median this week. Review your thesis quality and position sizing.`}
      </div>
    </div>
  )
}
