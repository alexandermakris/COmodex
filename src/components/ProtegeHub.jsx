// ProtegeHub.jsx
// Career bible Feature 22 — The Protégé.
//
// At Partner rank the engine auto-creates a juniorTrader (see store.jsx
// STEP_MARKET around line 1090). The junior auto-trades every 3 days,
// and the existing COACH_JUNIOR action lets the player spend 10 energy
// to bump the junior's rating +2.
//
// What was missing: a player-facing surface. This hub shows the junior's
// stats, their last few trades, and a one-click coach action. Mounts in
// the DailyLoop sidebar when state.juniorTrader exists.

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'

function ratingBadge(rating) {
  if (rating >= 85) return { label: 'Standout', color: '#A07D18' }
  if (rating >= 70) return { label: 'Promising', color: '#1F7A43' }
  if (rating >= 55) return { label: 'Coming along', color: '#63B3ED' }
  if (rating >= 40) return { label: 'Average', color: '#586A5B' }
  if (rating >= 25) return { label: 'Struggling', color: '#F6AD55' }
  return { label: 'At risk', color: '#BE3A2B' }
}

function fmtDollarsShort(n) {
  if (n == null) return '—'
  const abs = Math.abs(n)
  const sign = n >= 0 ? '+$' : '−$'
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(1)}k`
  return `${sign}${abs.toFixed(0)}`
}

export default function ProtegeHub() {
  const { state, dispatch } = useStore()
  const jt = state.juniorTrader
  if (!jt) return null  // engine only creates at Partner rank

  const badge = ratingBadge(jt.rating || 0)
  const recent = (jt.trades || []).slice(-3).reverse()
  const totalPnL = jt.pnl || 0
  const coachedToday = (state.juniorCoachDays || []).includes(state.dayIndex)
  const canCoach = !coachedToday && (state.energy ?? 0) >= 10

  function coach() {
    if (!canCoach) return
    dispatch({ type: 'COACH_JUNIOR' })
  }

  const daysAtFirm = Math.max(0, (state.dayIndex || 0) - (jt.startDay || 0))

  return (
    <div
      className="rounded-2xl p-5"
      style={{
        background: 'linear-gradient(165deg, #F3E9CE 0%, #FCF8EE 100%)',
        border: '1px solid rgba(200,168,75,0.30)',
        boxShadow: '0 8px 24px -12px rgba(200,168,75,0.20)',
      }}
    >
      <div className="flex items-baseline justify-between mb-3">
        <div
          style={{
            color: '#B8922F',
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.32em',
            textTransform: 'uppercase',
          }}
        >
          Your protégé
        </div>
        <div className="text-[11px]" style={{ color: '#7B8B7C', fontFamily: "'JetBrains Mono', monospace" }}>
          Day {daysAtFirm} at desk
        </div>
      </div>

      {/* Name + rating */}
      <div
        style={{
          color: '#17271B',
          fontFamily: "'Playfair Display', Georgia, serif",
          fontSize: 22,
          fontWeight: 500,
          marginBottom: 6,
        }}
      >
        {jt.name}
      </div>
      <div className="flex items-center gap-2 mb-4">
        <span
          className="px-2 py-0.5 rounded-full text-[11px] font-semibold"
          style={{
            color: badge.color,
            background: `${badge.color}18`,
            border: `1px solid ${badge.color}44`,
          }}
        >
          {badge.label} · {jt.rating}/100
        </span>
        <span
          className="text-[12px] tabular-nums"
          style={{ color: totalPnL >= 0 ? '#1F7A43' : '#BE3A2B', fontFamily: "'JetBrains Mono', monospace" }}
        >
          {fmtDollarsShort(totalPnL)} P&L · {(jt.trades || []).length} trades
        </span>
      </div>

      {/* Rating bar */}
      <div className="h-1.5 rounded-full overflow-hidden mb-4" style={{ background: '#FCF8EE' }}>
        <motion.div
          className="h-full"
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, Math.max(0, jt.rating))}%` }}
          transition={{ type: 'spring', stiffness: 140, damping: 22 }}
          style={{ background: `linear-gradient(90deg, ${badge.color}, #B8922F)` }}
        />
      </div>

      {/* Recent trades */}
      {recent.length > 0 && (
        <div className="mb-4">
          <div className="text-[10px] mb-2" style={{ color: '#7B8B7C', letterSpacing: '0.16em', textTransform: 'uppercase' }}>
            Recent trades
          </div>
          <div className="flex flex-col gap-1.5">
            <AnimatePresence initial={false}>
              {recent.map((t, i) => {
                const sym = COMMODITIES[t.commodityId]?.symbol || t.commodityId
                const pnlGood = (t.pnl || 0) >= 0
                return (
                  <motion.div
                    key={`${t.day}-${i}`}
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center justify-between px-3 py-2 rounded-lg"
                    style={{
                      background: '#F5EEDC',
                      border: '1px solid #FCF8EE',
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded"
                        style={{
                          color: t.direction === 'long' ? '#1F7A43' : '#BE3A2B',
                          background: t.direction === 'long' ? 'rgba(72,187,120,0.10)' : 'rgba(252,129,129,0.10)',
                        }}
                      >
                        {t.direction || 'long'}
                      </span>
                      <span className="text-[12px]" style={{ color: '#2E3C30', fontFamily: "'JetBrains Mono', monospace" }}>
                        {sym}
                      </span>
                    </div>
                    <span
                      className="text-[12px] tabular-nums"
                      style={{
                        color: pnlGood ? '#1F7A43' : '#BE3A2B',
                        fontFamily: "'JetBrains Mono', monospace",
                        fontWeight: 600,
                      }}
                    >
                      {fmtDollarsShort(t.pnl)}
                    </span>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Coach button */}
      <button
        onClick={coach}
        disabled={!canCoach}
        className="w-full rounded-full font-semibold transition-all"
        style={{
          padding: '12px 18px',
          fontSize: 13,
          background: canCoach
            ? 'linear-gradient(180deg, #B8922F, #A07D18)'
            : '#FCF8EE',
          color: canCoach ? '#F5EEDC' : '#A2AE9F',
          border: 'none',
          cursor: canCoach ? 'pointer' : 'not-allowed',
          boxShadow: canCoach
            ? '0 8px 24px -8px rgba(200,168,75,0.35)'
            : 'none',
        }}
      >
        {coachedToday
          ? 'Coached today ✓'
          : (state.energy ?? 0) < 10
          ? 'Need 10 energy to coach'
          : 'Coach today (−10 energy, +2 rating)'}
      </button>

      <div className="text-[11px] mt-3 italic text-center" style={{ color: '#7B8B7C', fontFamily: "'Playfair Display', Georgia, serif" }}>
        {jt.rating >= 80
          ? `${jt.name.split(' ')[0]} is on the senior track. The desk has noticed.`
          : jt.rating >= 60
          ? `${jt.name.split(' ')[0]} is finding their feet. Keep coaching.`
          : jt.rating >= 40
          ? `${jt.name.split(' ')[0]} needs your time. The early months matter.`
          : `${jt.name.split(' ')[0]} is struggling. They look to you.`}
      </div>
    </div>
  )
}
