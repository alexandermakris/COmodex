// BehavioralAnalytics.jsx — Analyzes closed trade history for behavioral patterns.
// Requires at least 5 closed trades to show meaningful data.

import React from 'react'
import { useStore } from '../state/store.jsx'
import { fmtUSD } from '../utils/format.js'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function tradingStyle(avgHold) {
  if (avgHold < 3)  return { label: 'Momentum',        color: '#FC8181' }
  if (avgHold <= 7) return { label: 'Swing',            color: '#F6E05E' }
  return               { label: 'Position Trader',   color: '#68D391' }
}

function tradingBias(trades) {
  if (trades.length === 0) return { label: 'Balanced', color: '#C8A84B' }
  const longs  = trades.filter(t => t.direction === 'long').length
  const pctL   = longs / trades.length
  if (pctL > 0.6)      return { label: 'Trend Follower', color: '#68D391' }
  if (pctL < 0.4)      return { label: 'Contrarian',     color: '#FC8181' }
  return                      { label: 'Balanced',        color: '#C8A84B' }
}

function StatChip({ label, value, sub, highlight }) {
  return (
    <div className="bg-bg-secondary border border-border rounded-lg px-3 py-2 space-y-0.5">
      <div className="text-micro text-text-secondary uppercase tracking-wider">{label}</div>
      <div className={`text-data font-semibold mono ${highlight || ''}`}>{value}</div>
      {sub && <div className="text-micro text-text-secondary">{sub}</div>}
    </div>
  )
}

function MiniBarRow({ label, value, maxValue, pnl }) {
  const pct = maxValue > 0 ? Math.min(100, (Math.abs(value) / maxValue) * 100) : 0
  const color = pnl >= 0 ? '#48BB78' : '#FC8181'
  return (
    <div className="space-y-0.5">
      <div className="flex justify-between items-center">
        <span className="text-micro text-text-secondary">{label}</span>
        <span className={`text-micro mono font-semibold ${pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
          {pnl >= 0 ? '+' : ''}{fmtUSD(value, { sign: false, decimals: 0 })}
        </span>
      </div>
      <div className="h-1 rounded-full bg-bg-tertiary overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  )
}

export default function BehavioralAnalytics() {
  const { state } = useStore()
  const trades = state.closedTrades || []

  if (trades.length < 5) {
    return (
      <div className="card p-4 space-y-2">
        <div className="text-micro uppercase tracking-widest text-text-secondary font-semibold">
          Behavioral Analytics
        </div>
        <div className="text-data text-text-secondary">
          Not enough data (min 5 trades). Keep trading to unlock behavioral insights.
        </div>
        <div className="text-micro text-text-secondary mono">{trades.length}/5 trades recorded</div>
      </div>
    )
  }

  // --- Core metrics ---
  const total    = trades.length
  const wins     = trades.filter(t => (t.pnl ?? 0) > 0).length
  const winRate  = wins / total

  const avgHold = trades.reduce((sum, t) => {
    const hold = (t.exitDay != null && t.entryDay != null)
      ? Math.max(1, t.exitDay - t.entryDay)
      : 1
    return sum + hold
  }, 0) / total

  // Win rate by direction
  const longs  = trades.filter(t => t.direction === 'long')
  const shorts = trades.filter(t => t.direction === 'short')
  const longWR  = longs.length  ? longs.filter(t  => t.pnl > 0).length / longs.length  : null
  const shortWR = shorts.length ? shorts.filter(t => t.pnl > 0).length / shorts.length : null

  // Best commodity by avg pnl
  const byComm = {}
  for (const t of trades) {
    const id = t.commodityId || 'UNKNOWN'
    if (!byComm[id]) byComm[id] = []
    byComm[id].push(t.pnl ?? 0)
  }
  const commStats = Object.entries(byComm)
    .map(([id, pnls]) => ({
      id,
      avg: pnls.reduce((a, b) => a + b, 0) / pnls.length,
      count: pnls.length,
    }))
    .sort((a, b) => b.avg - a.avg)

  const bestComm = commStats[0]

  // Best day of week
  const byDay = {}
  for (const t of trades) {
    if (t.exitDay == null) continue
    const day = DAYS[t.exitDay % 7]
    if (!byDay[day]) byDay[day] = []
    byDay[day].push(t.pnl ?? 0)
  }
  const dayStats = Object.entries(byDay)
    .map(([d, pnls]) => ({ day: d, avg: pnls.reduce((a, b) => a + b, 0) / pnls.length }))
    .sort((a, b) => b.avg - a.avg)
  const bestDay = dayStats[0]

  const style = tradingStyle(avgHold)
  const bias  = tradingBias(trades)

  // Top 3 commodities
  const top3     = commStats.slice(0, 3)
  const maxAvg   = Math.max(...top3.map(c => Math.abs(c.avg)), 1)

  return (
    <div className="card p-4 space-y-4">
      {/* Title */}
      <div className="text-micro uppercase tracking-widest text-text-secondary font-semibold">
        Behavioral Analytics
      </div>

      {/* Row 1 stats */}
      <div className="grid grid-cols-3 gap-2">
        <StatChip
          label="Total Trades"
          value={total}
        />
        <StatChip
          label="Win Rate"
          value={`${(winRate * 100).toFixed(0)}%`}
          highlight={winRate >= 0.5 ? 'text-profit' : 'text-loss'}
        />
        <StatChip
          label="Avg Hold"
          value={`${avgHold.toFixed(1)}d`}
        />
      </div>

      {/* Row 2 stats */}
      <div className="grid grid-cols-3 gap-2">
        <StatChip
          label="Long Win %"
          value={longWR != null ? `${(longWR * 100).toFixed(0)}%` : '—'}
          sub={longs.length ? `${longs.length} trades` : undefined}
          highlight={longWR != null ? (longWR >= 0.5 ? 'text-profit' : 'text-loss') : ''}
        />
        <StatChip
          label="Short Win %"
          value={shortWR != null ? `${(shortWR * 100).toFixed(0)}%` : '—'}
          sub={shorts.length ? `${shorts.length} trades` : undefined}
          highlight={shortWR != null ? (shortWR >= 0.5 ? 'text-profit' : 'text-loss') : ''}
        />
        <StatChip
          label="Best Day"
          value={bestDay?.day ?? '—'}
          sub={bestDay ? `avg ${fmtUSD(bestDay.avg, { decimals: 0 })}` : undefined}
          highlight="text-gold"
        />
      </div>

      {/* Style + Bias badges */}
      <div className="flex gap-2 flex-wrap">
        <span
          className="text-micro font-semibold px-2 py-0.5 rounded"
          style={{ backgroundColor: style.color + '22', color: style.color, border: `1px solid ${style.color}44` }}
        >
          {style.label}
        </span>
        <span
          className="text-micro font-semibold px-2 py-0.5 rounded"
          style={{ backgroundColor: bias.color + '22', color: bias.color, border: `1px solid ${bias.color}44` }}
        >
          {bias.label}
        </span>
        {bestComm && (
          <span
            className="text-micro font-semibold px-2 py-0.5 rounded"
            style={{ backgroundColor: '#C8A84B22', color: '#C8A84B', border: '1px solid #C8A84B44' }}
          >
            Best: {bestComm.id}
          </span>
        )}
      </div>

      {/* Top 3 commodities by avg PnL */}
      {top3.length > 0 && (
        <div className="space-y-2">
          <div className="text-micro uppercase tracking-wider text-text-secondary font-semibold">
            Top Commodities
          </div>
          {top3.map(c => (
            <MiniBarRow
              key={c.id}
              label={`${c.id} · ${c.count} trades`}
              value={c.avg}
              maxValue={maxAvg}
              pnl={c.avg}
            />
          ))}
        </div>
      )}
    </div>
  )
}
