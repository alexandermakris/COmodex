import React, { useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'

const CLIFFHANGER_LINES = [
  "The market doesn't care about your thesis. Prove it wrong tomorrow.",
  "Tomorrow opens with a gap. Whose side will it be on?",
  "Sleep on it. The trade will still be there in the morning.",
  "Marcus Webb has already read tomorrow's data. Have you?",
  "Your stop-loss is set. But is it set right?",
]

function getCliffhangerLine(dayIndex) {
  return CLIFFHANGER_LINES[dayIndex % CLIFFHANGER_LINES.length]
}

function buildTeaser(eventQueue, openPositions, dayIndex) {
  const nextEvent = eventQueue?.[0]
  if (nextEvent) {
    const exposedPosition = openPositions?.find(
      p => p.commodity && nextEvent.commodity &&
        p.commodity.toUpperCase() === nextEvent.commodity.toUpperCase()
    )
    const headline = nextEvent.headline || `${nextEvent.type || 'Data release'} lands tomorrow`
    if (exposedPosition) {
      return `${headline}. Your ${exposedPosition.commodity} ${exposedPosition.direction} position is exposed.`
    }
    return `${headline}. Watch how the market reacts at the open.`
  }

  if (openPositions?.length > 0) {
    // Pick the position with the largest notional value
    const pos = openPositions.reduce((a, b) =>
      (a.units * a.entryPrice || 0) >= (b.units * b.entryPrice || 0) ? a : b
    )
    const unrealised = pos.unrealisedPnl ?? null
    const pnlStr = unrealised !== null
      ? ` on ${unrealised >= 0 ? '+' : ''}£${Math.round(unrealised).toLocaleString()}`
      : ''
    return `Your ${pos.commodity} ${pos.direction}${pnlStr ? ` is sitting${pnlStr}` : ' is open'}. What does tomorrow bring?`
  }

  return "A new week begins Monday. Fresh catalysts. Fresh P&L."
}

function buildThesisGrades(closedTrades, dayIndex) {
  const today = (closedTrades || []).filter(t =>
    t.exitDay === dayIndex && t.thesis && t.thesis.length >= 20
  )
  return today.map(t => ({
    commodityId: t.commodityId || t.commodity,
    direction: t.direction,
    thesis: t.thesis,
    pnl: t.pnl,
    supported: t.pnl > 0,
  }))
}

function buildCauseEffect(data, state) {
  // data has: biggestMove, totalPositionPnl, eventsFired
  // state has: variables, positions, closedTrades, prices
  const v = state.variables || {}
  const lines = []

  // If positions closed today with P&L
  const todayTrades = (state.closedTrades || []).filter(t => t.exitDay === state.dayIndex)
  for (const t of todayTrades.slice(0, 2)) {
    const pnl = t.pnl || 0
    const won = pnl > 0
    const commodity = t.commodity || t.commodityId || ''
    const direction = t.direction || ''

    // Generate cause based on commodity + direction + variables
    let cause = ''
    if (commodity === 'CRUDE') {
      if (won && direction === 'long') cause = `inventory draws (EIA: ${v.eia?.toFixed(1)}) supported your long`
      else if (won && direction === 'short') cause = `inventory builds (EIA: +${v.eia?.toFixed(1)}) validated your short`
      else if (!won && direction === 'long') cause = `inventory builds worked against your long position`
      else cause = `OPEC compliance held, squeezing your short`
    } else if (commodity === 'NATGAS') {
      if (won) cause = `storage ${v.storage < 0 ? 'deficit' : 'surplus'} moved with your ${direction}`
      else cause = `storage data moved against your ${direction} — market was more ${direction === 'long' ? 'bearish' : 'bullish'}`
    } else if (commodity === 'GOLD') {
      if (won) cause = `real rates at ${v.realRate?.toFixed(1)}% ${direction === 'long' ? 'negative — gold\'s sweet spot' : 'rising — headwind removed'}`
      else cause = `real rate moves worked against your ${direction}`
    } else if (commodity === 'COPPER') {
      if (won) cause = `PMI at ${v.pmi?.toFixed(1)} confirmed ${direction === 'long' ? 'manufacturing expansion' : 'demand slowdown'}`
      else cause = `PMI surprised, moving against your ${direction}`
    } else {
      cause = won ? `market moved in your direction` : `price moved against your position`
    }

    if (cause) {
      lines.push({
        text: `${commodity} ${direction.toUpperCase()}: ${won ? '+' : ''}£${Math.abs(Math.round(pnl)).toLocaleString()} — ${cause}.`,
        positive: won
      })
    }
  }

  // If biggest market move today
  if (data.biggestMove && lines.length === 0) {
    const { symbol, pct } = data.biggestMove
    let why = ''
    if (symbol === 'CL' || symbol === 'CRUDE') why = v.eia < -1 ? 'inventory draws accelerated' : v.opec > 88 ? 'OPEC compliance supported' : 'mixed supply signals'
    else if (symbol === 'XAU' || symbol === 'GOLD') why = v.realRate < 0 ? 'negative real rates drove demand' : 'rate expectations shifted'
    else if (symbol === 'NG' || symbol === 'NATGAS') why = v.hdd > 25 ? 'heating demand pickup' : 'storage data surprised'
    else why = 'macro flows'
    if (why) lines.push({ text: `${symbol} moved ${pct >= 0 ? '+' : ''}${pct?.toFixed(1)}% — ${why}.`, positive: pct >= 0 })
  }

  return lines
}

export default function DayCloseSummary({ data, onDismiss }) {
  const { state } = useStore()

  // Auto-dismiss after 4 seconds
  useEffect(() => {
    const t = setTimeout(onDismiss, 4000)
    return () => clearTimeout(t)
  }, [])

  if (!data) return null

  const teaser = useMemo(
    () => buildTeaser(state.eventQueue, state.openPositions, state.dayIndex),
    [state.eventQueue, state.openPositions, state.dayIndex]
  )
  const provocation = getCliffhangerLine(state.dayIndex ?? 0)

  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="card p-4 border-l-4 border-[#C8A84B] bg-[#1A1F2E] mb-3"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="text-micro uppercase tracking-wider text-[#C8A84B]">Day Close — {data.date}</div>
        <button onClick={onDismiss} className="text-text-secondary hover:text-text-primary">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
        </button>
      </div>

      {data.biggestMove && (
        <div className="text-data">
          Biggest move: <span className="font-semibold">{data.biggestMove.symbol}</span>{' '}
          <span className={data.biggestMove.pct >= 0 ? 'text-profit' : 'text-loss'}>
            {data.biggestMove.pct >= 0 ? '▲' : '▼'} {Math.abs(data.biggestMove.pct).toFixed(1)}%
          </span>
        </div>
      )}

      {data.eventsFired?.length > 0 && (
        <div className="text-data text-text-secondary mt-1">
          Events: {data.eventsFired.join(' · ')}
        </div>
      )}

      {data.totalPositionPnl !== undefined && (
        <div className={`text-data mt-1 ${data.totalPositionPnl >= 0 ? 'text-profit' : 'text-loss'}`}>
          Your book: {data.totalPositionPnl >= 0 ? '+' : ''}{data.totalPositionPnl.toFixed(0)} today
        </div>
      )}

      {data.keyInsight && (
        <div className="text-micro text-text-secondary italic mt-2 border-t border-border pt-2">
          {data.keyInsight}
        </div>
      )}

      {/* Cause-and-effect section */}
      {(() => {
        const lines = buildCauseEffect(data, state)
        if (lines.length === 0) return null
        return (
          <div className="mt-3 pt-3 border-t border-border space-y-1">
            <div className="text-[10px] uppercase tracking-widest text-text-secondary font-semibold">Why it moved</div>
            {lines.map((line, i) => (
              <div key={i} className={`text-micro leading-snug ${line.positive ? 'text-profit' : 'text-loss'}`}>
                {line.positive ? '▲' : '▼'} {line.text}
              </div>
            ))}
          </div>
        )
      })()}

      {/* Thesis grades */}
      {buildThesisGrades(state.closedTrades, state.dayIndex).map((g, i) => (
        <div key={i} className={`rounded-lg px-3 py-2 text-xs border-l-2 ${
          g.supported
            ? 'border-green-500/60 bg-green-500/8 text-green-300'
            : 'border-yellow-500/60 bg-yellow-500/8 text-yellow-300'
        }`}>
          <div className="font-semibold mb-0.5 flex items-center gap-1">
            {g.supported ? (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><polyline points="20 6 9 17 4 12" /></svg>
            ) : (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg>
            )}
            <span>{g.supported ? 'Thesis supported' : 'Thesis challenged'} — {g.commodityId} {g.direction}</span>
          </div>
          <div className="text-[10px] opacity-75 italic truncate">"{g.thesis}"</div>
          <div className="text-[10px] mt-0.5 opacity-80">
            {g.supported
              ? `Trade closed +$${Math.round(g.pnl).toLocaleString()} — your macro read was right.`
              : `Trade closed $${Math.round(g.pnl).toLocaleString()} — the market disagreed. Review your reasoning.`
            }
          </div>
        </div>
      ))}

      {/* Cliffhanger section */}
      <div className="mt-3 pt-3 border-t border-[#C8A84B]/30 bg-[#0D1117]/60 rounded-b-lg -mx-4 -mb-4 px-4 pb-4">
        <div className="text-micro uppercase tracking-widest text-[#C8A84B] font-semibold mb-1">
          Tomorrow
        </div>
        <p className="text-data text-[#E2E8F0] leading-snug mb-2">
          {teaser}
        </p>
        <p className="text-micro text-text-secondary italic">
          {provocation}
        </p>
      </div>
    </motion.div>
  )
}
