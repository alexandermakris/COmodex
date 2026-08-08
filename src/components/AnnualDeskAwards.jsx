// AnnualDeskAwards — fun end-of-year awards card shown near year anniversaries
// Visible when state.dayIndex % 365 < 3 (first 3 days of each new game-year)

import React from 'react'
import { useStore } from '../state/store.jsx'
import { fmtUSD } from '../utils/format.js'

const AWARD_TILES = [
  { key: 'active',  label: 'Most Active',        icon: '📊' },
  { key: 'winner',  label: 'Biggest Winner',      icon: '🏅' },
  { key: 'winrate', label: 'Win Rate Champion',   icon: '🎯' },
  { key: 'streak',  label: 'Best Streak',         icon: '🔥' },
]

function derivePersonalLabel(state) {
  const stats    = state.stats ?? {}
  const identity = state.identity ?? state.trait ?? ''
  if ((stats.decision ?? 0) > 70)  return 'The Quant'
  if ((stats.risk     ?? 0) > 70)  return 'The Risk Master'
  if ((stats.knowledge ?? 0) > 150) return 'The Encyclopedia'
  return 'The Grinder'
}

export default function AnnualDeskAwards() {
  const { state } = useStore()

  const dayIndex = state.dayIndex ?? 0
  const dayOfYear = dayIndex % 365

  // Only show during first 3 days of each new year (and after enough time has passed)
  if (!(dayIndex > 50 && dayOfYear >= 0 && dayOfYear < 3)) return null

  const yearNumber = Math.floor(dayIndex / 365)

  const closed   = state.closedTrades ?? []
  const winCount = closed.filter(t => t.pnl > 0).length
  const winRate  = closed.length > 0 ? (winCount / closed.length) * 100 : 0

  const awards = {
    active:  { value: closed.length, display: `${closed.length} trades` },
    winner:  { value: state.personalBests?.biggestWin ?? 0, display: fmtUSD(state.personalBests?.biggestWin ?? 0) },
    winrate: { value: winRate, display: `${winRate.toFixed(1)}%` },
    streak:  { value: state.personalBests?.longestWinStreak ?? 0, display: `${state.personalBests?.longestWinStreak ?? 0} in a row` },
  }

  const personalLabel = derivePersonalLabel(state)
  const playerName    = state.name || 'Trader'

  return (
    <div
      className="card p-4"
      style={{ boxShadow: '0 0 30px rgba(238,183,101,0.25)' }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xl">🏆</span>
        <div>
          <div className="text-h font-semibold text-gold">Annual Desk Awards</div>
          <div className="text-micro text-text-secondary uppercase tracking-wider">
            Year {yearNumber}
          </div>
        </div>
      </div>

      {/* Award tiles grid */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        {AWARD_TILES.map(({ key, label, icon }) => {
          const { display } = awards[key]
          return (
            <div
              key={key}
              className="bg-bg-secondary border border-border rounded-lg p-3 flex flex-col gap-1"
            >
              <div className="text-lg leading-none">{icon}</div>
              <div className="text-micro text-text-secondary uppercase tracking-wide mt-1">
                {label}
              </div>
              <div className="mono text-data font-semibold text-gold">{display}</div>
            </div>
          )
        })}
      </div>

      {/* Personal verdict */}
      <div className="border-t border-border pt-3">
        <span className="text-micro text-text-secondary">
          This year&apos;s verdict:{' '}
        </span>
        <span className="text-micro text-gold font-semibold">{playerName} — {personalLabel}</span>
      </div>
    </div>
  )
}
