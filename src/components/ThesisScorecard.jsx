import React from 'react'
import { useStore } from '../state/store.jsx'
import { fmtUSD, fmtPct } from '../utils/format.js'

function groupStats(trades) {
  const count = trades.length
  if (count === 0) return { count: 0, winRate: 0, avgPnl: 0 }
  const profitable = trades.filter(t => (t.pnl ?? 0) > 0).length
  const winRate = profitable / count
  const avgPnl = trades.reduce((sum, t) => sum + (t.pnl ?? 0), 0) / count
  return { count, winRate, avgPnl }
}

export default function ThesisScorecard() {
  const { state } = useStore()
  const closed = state.closedTrades ?? []

  if (closed.length < 5) return null

  const withThesis    = closed.filter(t => t.thesis && t.thesis.length >= 20)
  const withoutThesis = closed.filter(t => !t.thesis || t.thesis.length < 20)

  const wStats  = groupStats(withThesis)
  const woStats = groupStats(withoutThesis)

  const hasEnoughThesis = withThesis.length >= 5

  let headline, verdict
  if (!hasEnoughThesis) {
    headline = 'No clear edge yet'
    verdict  = 'No clear benefit yet — keep writing and the pattern will emerge.'
  } else if (wStats.winRate > woStats.winRate + 0.1) {
    const pct = Math.round((wStats.winRate - woStats.winRate) * 100)
    headline = `Thesis trades have ${pct}% better win rate`
    verdict  = 'Writing a thesis improves your edge significantly.'
  } else if (wStats.winRate > woStats.winRate) {
    const pct = Math.round((wStats.winRate - woStats.winRate) * 100)
    headline = `Thesis trades have ${pct}% better win rate`
    verdict  = 'Thesis trades show a modest edge.'
  } else {
    headline = 'No clear edge yet'
    verdict  = 'No clear benefit yet — keep writing and the pattern will emerge.'
  }

  return (
    <div className="card p-4">
      <h3 className="text-h mb-1">Trade Thesis Scorecard</h3>
      <p className="text-data text-text-secondary mb-4">{headline}</p>

      <div className="grid grid-cols-2 gap-3 mb-4">
        {/* With Thesis */}
        <div className="bg-bg-secondary border-l-2 border-yellow-500 rounded-r p-3 space-y-2">
          <p className="text-micro text-gold font-semibold uppercase tracking-wide">With Thesis</p>
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-micro text-text-secondary">Win Rate</span>
              <span className="text-data mono text-text-primary">
                {wStats.count > 0 ? fmtPct(wStats.winRate, { sign: false }) : '—'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-micro text-text-secondary">Avg P&amp;L</span>
              <span className={`text-data mono ${wStats.avgPnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                {wStats.count > 0 ? fmtUSD(wStats.avgPnl, { sign: true }) : '—'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-micro text-text-secondary">Count</span>
              <span className="text-data mono text-text-primary">{wStats.count}</span>
            </div>
          </div>
        </div>

        {/* Without Thesis */}
        <div className="bg-bg-secondary border-l-2 border-border rounded-r p-3 space-y-2">
          <p className="text-micro text-text-secondary font-semibold uppercase tracking-wide">Without Thesis</p>
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-micro text-text-secondary">Win Rate</span>
              <span className="text-data mono text-text-primary">
                {woStats.count > 0 ? fmtPct(woStats.winRate, { sign: false }) : '—'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-micro text-text-secondary">Avg P&amp;L</span>
              <span className={`text-data mono ${woStats.avgPnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                {woStats.count > 0 ? fmtUSD(woStats.avgPnl, { sign: true }) : '—'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-micro text-text-secondary">Count</span>
              <span className="text-data mono text-text-primary">{woStats.count}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-border pt-3">
        <p className="text-micro text-text-secondary">{verdict}</p>
      </div>
    </div>
  )
}
