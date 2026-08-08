// MondayRecap.jsx — Bloomberg-style Monday morning brief shown at the start of each new week.
// Props: { onDismiss } — called when the player taps "Start the week"

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'

// ── helpers ──────────────────────────────────────────────────────────────────

function weekNumber(dayIndex) {
  // dayIndex starts at 365 (the pre-generated history offset) and increments each game day.
  // We want the in-game week number (1-based). Day 365 = game day 1 = Week 1.
  const gameDay = dayIndex - 364 // 1-based game day
  return Math.ceil(gameDay / 5)
}

function lastWeekTrades(closedTrades, dayIndex) {
  // Last week = game days [gameDay-5 … gameDay-1]
  const gameDay = dayIndex - 364
  const lastWeekStart = dayIndex - ((gameDay - 1) % 5) - 5
  const lastWeekEnd   = lastWeekStart + 4
  return (closedTrades || []).filter(
    t => t.exitDay >= lastWeekStart && t.exitDay <= lastWeekEnd
  )
}

function biggestMover(priceHistory, dayIndex) {
  if (!priceHistory) return null
  let best = null
  let bestPct = 0
  for (const [sym, arr] of Object.entries(priceHistory)) {
    if (!Array.isArray(arr) || arr.length < 6) continue
    const today  = arr.find(p => p.day === dayIndex)
    const weekAgo = arr.find(p => p.day === dayIndex - 5)
    if (!today || !weekAgo || weekAgo.price === 0) continue
    const pct = ((today.price - weekAgo.price) / weekAgo.price) * 100
    if (Math.abs(pct) > Math.abs(bestPct)) {
      bestPct = pct
      best = { symbol: sym, pct }
    }
  }
  return best
}

function generateRecapText(closedLastWeek, openPositions, eventQueue) {
  const totalPnl = closedLastWeek.reduce((s, t) => s + (t.pnl || 0), 0)
  const wins   = closedLastWeek.filter(t => t.pnl > 0).length
  const losses = closedLastWeek.filter(t => t.pnl <= 0).length

  let text = `Last week closed with ${wins} winner${wins !== 1 ? 's' : ''} and ${losses} loser${losses !== 1 ? 's' : ''}`

  if (totalPnl > 0) {
    text += `, booking a net gain of £${Math.round(Math.abs(totalPnl)).toLocaleString()}.`
  } else if (totalPnl < 0) {
    text += `, with a net loss of £${Math.round(Math.abs(totalPnl)).toLocaleString()} — a week to learn from.`
  } else {
    text += `. Flat on the week — the market gave nothing away.`
  }

  if (openPositions?.length > 0) {
    text += ` You carry ${openPositions.length} open position${openPositions.length > 1 ? 's' : ''} into the new week`
    const largest = openPositions.reduce((a, b) =>
      (a.units * a.entryPrice || 0) >= (b.units * b.entryPrice || 0) ? a : b
    )
    text += `, with your ${largest.commodity} ${largest.direction} as the largest exposure.`
  } else {
    text += ` You enter the week flat — no overnight exposure.`
  }

  if (eventQueue?.[0]) {
    text += ` The week's first catalyst: ${eventQueue[0].headline || 'a scheduled data release'}.`
  }

  return text
}

// ── sub-components ────────────────────────────────────────────────────────────

function TradeCard({ trade, label, positive }) {
  if (!trade) {
    return (
      <div className="flex-1 rounded-lg border border-border bg-bg-secondary p-3 opacity-40">
        <div className="text-micro text-text-secondary uppercase tracking-wider mb-1">{label}</div>
        <div className="text-data text-text-secondary">None</div>
      </div>
    )
  }
  const pnlColour = positive ? 'text-[#68D391]' : 'text-[#FC8181]'
  const borderColour = positive ? 'border-[#68D391]/40' : 'border-[#FC8181]/40'
  return (
    <div className={`flex-1 rounded-lg border ${borderColour} bg-bg-secondary p-3`}>
      <div className="text-micro text-text-secondary uppercase tracking-wider mb-1">{label}</div>
      <div className="text-data font-semibold text-[#E6E4E2]">
        {trade.commodity} <span className="text-text-secondary font-normal">{trade.direction}</span>
      </div>
      <div className={`mono text-data font-semibold ${pnlColour} mt-1`}>
        {trade.pnl >= 0 ? '+' : ''}£{Math.round(trade.pnl).toLocaleString()}
      </div>
      {trade.thesis && (
        <div className="text-micro text-text-secondary italic mt-2 leading-snug line-clamp-2">
          "{trade.thesis}"
        </div>
      )}
    </div>
  )
}

function OpenPositionRow({ pos }) {
  const notional = pos.units * pos.entryPrice
  const pnl = pos.unrealisedPnl ?? null
  return (
    <div className="flex items-center justify-between text-data py-1 border-b border-border/40 last:border-0">
      <span className="text-[#E6E4E2] font-medium">{pos.commodity}</span>
      <span className="text-text-secondary">{pos.direction}</span>
      {notional > 0 && (
        <span className="mono text-text-secondary">£{Math.round(notional).toLocaleString()}</span>
      )}
      {pnl !== null && (
        <span className={`mono font-semibold ${pnl >= 0 ? 'text-[#68D391]' : 'text-[#FC8181]'}`}>
          {pnl >= 0 ? '+' : ''}£{Math.round(pnl).toLocaleString()}
        </span>
      )}
    </div>
  )
}

// ── main component ────────────────────────────────────────────────────────────

export default function MondayRecap({ onDismiss }) {
  const { state } = useStore()

  const week = weekNumber(state.dayIndex)

  const closedLastWeek = useMemo(
    () => lastWeekTrades(state.closedTrades, state.dayIndex),
    [state.closedTrades, state.dayIndex]
  )

  const totalPnl  = closedLastWeek.reduce((s, t) => s + (t.pnl || 0), 0)
  const wins      = closedLastWeek.filter(t => t.pnl > 0).length
  const losses    = closedLastWeek.filter(t => t.pnl <= 0).length
  const startEq   = state.startingEquity ?? state.initialCash ?? 10000
  const pnlPct    = startEq > 0 ? (totalPnl / startEq) * 100 : 0

  const bestTrade  = closedLastWeek.length > 0
    ? closedLastWeek.reduce((a, b) => (a.pnl >= b.pnl ? a : b))
    : null
  const worstTrade = closedLastWeek.length > 0
    ? closedLastWeek.reduce((a, b) => (a.pnl <= b.pnl ? a : b))
    : null

  const mover = useMemo(
    () => biggestMover(state.history?.priceHistory, state.dayIndex),
    [state.history?.priceHistory, state.dayIndex]
  )

  const recapText = useMemo(
    () => generateRecapText(closedLastWeek, state.openPositions, state.eventQueue),
    [closedLastWeek, state.openPositions, state.eventQueue]
  )

  const openPositions = state.openPositions ?? []

  const pnlPositive = totalPnl >= 0
  const pnlColour   = pnlPositive ? 'text-[#68D391]' : 'text-[#FC8181]'

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center px-4 py-6 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 16 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="w-full max-w-lg bg-[#0D1117] rounded-xl border border-[#EEB765]/40 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="bg-[#EEB765]/10 border-b border-[#EEB765]/30 px-6 py-4">
          <div className="text-micro uppercase tracking-[0.18em] text-[#EEB765] font-semibold">
            Week {week} Morning Brief
          </div>
          <div className="text-h font-semibold text-[#E6E4E2] mt-0.5">
            Monday, Week {week}
          </div>
          <div className="text-micro text-text-secondary mt-0.5">
            COmodex Trading Desk — Internal Briefing
          </div>
        </div>

        <div className="px-6 py-5 space-y-5">

          {/* Week summary headline */}
          {closedLastWeek.length > 0 && (
            <div className="rounded-lg bg-bg-secondary border border-border p-3">
              <div className="text-micro text-text-secondary uppercase tracking-wider mb-1">Last week</div>
              <div className="text-data font-semibold text-[#E6E4E2]">
                Week {week - 1} closed{' '}
                <span className={pnlColour}>
                  {pnlPositive ? '+' : ''}£{Math.round(Math.abs(totalPnl)).toLocaleString()}{' '}
                  ({pnlPositive ? '+' : ''}{pnlPct.toFixed(1)}%)
                </span>
                {' '}|{' '}
                <span className="text-[#68D391]">{wins}W</span>
                {' '}
                <span className="text-[#FC8181]">{losses}L</span>
              </div>
            </div>
          )}

          {/* Journalist recap */}
          <p className="text-data text-text-secondary leading-relaxed">
            {recapText}
          </p>

          {/* Best / worst trade */}
          {closedLastWeek.length > 0 && (
            <div>
              <div className="text-micro text-text-secondary uppercase tracking-wider mb-2">Last week's standouts</div>
              <div className="flex gap-3">
                <TradeCard trade={bestTrade}  label="Best trade"  positive={true}  />
                <TradeCard trade={worstTrade} label="Worst trade" positive={false} />
              </div>
            </div>
          )}

          {/* Biggest mover */}
          {mover && (
            <div className="flex items-center gap-3 rounded-lg border border-border bg-bg-secondary p-3">
              <div className="flex-1">
                <div className="text-micro text-text-secondary uppercase tracking-wider">Biggest weekly move</div>
                <div className="text-data font-semibold text-[#E6E4E2] mt-0.5">{mover.symbol}</div>
              </div>
              <div className={`mono text-data font-semibold ${mover.pct >= 0 ? 'text-[#68D391]' : 'text-[#FC8181]'}`}>
                {mover.pct >= 0 ? '▲ +' : '▼ '}{Math.abs(mover.pct).toFixed(1)}%
              </div>
            </div>
          )}

          {/* Carry-over positions */}
          {openPositions.length > 0 && (
            <div>
              <div className="text-micro text-text-secondary uppercase tracking-wider mb-2">
                Carrying into this week ({openPositions.length})
              </div>
              <div className="rounded-lg border border-border bg-bg-secondary px-3 py-1">
                {openPositions.map(pos => (
                  <OpenPositionRow key={pos.id ?? pos.commodity} pos={pos} />
                ))}
              </div>
            </div>
          )}

          {/* This week's outlook */}
          {state.eventQueue?.length > 0 && (
            <div className="rounded-lg border border-[#EEB765]/20 bg-[#EEB765]/5 p-3">
              <div className="text-micro text-[#EEB765] uppercase tracking-wider mb-1">This week — watch for</div>
              <ul className="space-y-1">
                {state.eventQueue.slice(0, 3).map((ev, i) => (
                  <li key={i} className="text-data text-[#E6E4E2] flex items-start gap-2">
                    <span className="text-[#EEB765] mt-px">›</span>
                    <span>{ev.headline || ev.type}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

        </div>

        {/* Footer CTA */}
        <div className="px-6 pb-6">
          <button
            onClick={onDismiss}
            className="w-full py-3 rounded-lg bg-[#EEB765] text-[#0D1117] font-semibold text-data tracking-wide hover:bg-[#D4B85A] transition-colors"
          >
            Start the week →
          </button>
        </div>
      </motion.div>
    </div>
  )
}
