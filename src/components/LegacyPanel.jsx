// Legacy Mode — Available at Partner rank.
// A junior trader has been assigned to your book. Their performance contributes
// to your legacy score. You can spend energy to coach them each day.

import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { fmtUSD, fmtPct } from '../utils/format.js'

const COACH_ENERGY_COST = 10

export default function LegacyPanel() {
  const { state, dispatch } = useStore()
  const jt = state.juniorTrader
  if (!jt) return null

  const coachToday = (state.juniorCoachDays || []).includes(state.dayIndex)
  const canCoach = !coachToday && state.energy >= COACH_ENERGY_COST

  const ret = jt.pnl / Math.max(1, jt.startCash || 50000)
  const rating = jt.rating ?? 50
  const ratingLabel = rating >= 75 ? 'Excellent' : rating >= 60 ? 'Good' : rating >= 45 ? 'Developing' : 'Struggling'
  const ratingColour = rating >= 75 ? 'text-profit' : rating >= 60 ? 'text-gold' : rating >= 45 ? 'text-text-secondary' : 'text-loss'

  const trades = jt.trades || []
  const lastTrade = trades[trades.length - 1]

  return (
    <div className="card p-4">
      <div className="text-text-secondary text-micro uppercase tracking-wider mb-2">Legacy — Junior Trader</div>

      <div className="flex items-center justify-between">
        <div>
          <div className="text-data font-semibold text-text-primary">{jt.name}</div>
          <div className="text-micro text-text-secondary">Day {state.dayIndex - jt.startDay} on the desk</div>
        </div>
        <div className="text-right">
          <div className={`mono text-data font-semibold ${ratingColour}`}>{ratingLabel}</div>
          <div className="text-micro text-text-secondary">{rating}/100</div>
        </div>
      </div>

      {/* Rating bar */}
      <div className="mt-2">
        <div className="stat-bar">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${rating}%`,
              background: rating >= 75 ? '#48BB78' : rating >= 50 ? '#C8A84B' : '#FC8181',
              opacity: 0.75
            }}
          />
        </div>
      </div>

      {/* Performance */}
      <div className="mt-3 grid grid-cols-2 gap-2 text-data">
        <div className="bg-bg-secondary rounded p-2 border border-border">
          <div className="text-micro text-text-secondary">Book P&L</div>
          <div className={`mono ${jt.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
            {fmtUSD(jt.pnl, { sign: true, decimals: 0 })}
          </div>
        </div>
        <div className="bg-bg-secondary rounded p-2 border border-border">
          <div className="text-micro text-text-secondary">Trades</div>
          <div className="mono">{trades.length}</div>
        </div>
      </div>

      {/* Last trade */}
      {lastTrade && (
        <div className="mt-2 text-micro text-text-secondary">
          Last: {lastTrade.commodityId} {lastTrade.direction} →{' '}
          <span className={lastTrade.pnl >= 0 ? 'text-profit' : 'text-loss'}>
            {fmtUSD(lastTrade.pnl, { sign: true, decimals: 0 })}
          </span>
        </div>
      )}

      {/* Coach button */}
      <button
        onClick={() => dispatch({ type: 'COACH_JUNIOR' })}
        disabled={!canCoach}
        className="mt-3 w-full btn text-micro disabled:opacity-40"
      >
        {coachToday
          ? '✓ Coached today'
          : canCoach
          ? `Coach them today (−${COACH_ENERGY_COST}⚡)`
          : `Not enough energy to coach`}
      </button>

      {coachToday && (
        <div className="text-micro text-profit mt-1 text-center">
          +2 rating from today's session
        </div>
      )}

      <div className="mt-2 text-micro text-text-secondary text-center">
        Their performance shapes your legacy score.
      </div>
    </div>
  )
}
