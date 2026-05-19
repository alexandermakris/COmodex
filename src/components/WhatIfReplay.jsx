import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'
import { fmtUSD, fmtPct } from '../utils/format.js'

export default function WhatIfReplay() {
  const { state } = useStore()
  const [expanded, setExpanded] = useState(false)

  if (!state.closedTrades || state.closedTrades.length < 1) return null

  const last = state.closedTrades[state.closedTrades.length - 1]
  const currentPrice = state.prices?.[last.commodityId]

  if (!currentPrice) return null

  const symbol = COMMODITIES[last.commodityId]?.symbol ?? last.commodityId

  const currentMove = (currentPrice - last.exitPrice) / last.exitPrice
  const hypotheticalPnl =
    last.pnl +
    currentMove * last.size * last.exitPrice * (last.direction === 'long' ? 1 : -1)

  const delta = hypotheticalPnl - last.pnl

  // Career bible Feature 20 — "if you'd cut earlier" branch.
  // Look at price history between entry and exit. Pick the worst point
  // (for long) or best point (for short, since "earlier cut" on a short
  // is from a different angle). Compute what would have happened if the
  // player had stopped out at, say, 80% through the holding period.
  const hist = state.history?.priceHistory?.[last.commodityId] || []
  const cutEarlierPnl = (() => {
    if (!last.entryPrice || !last.exitDay || !last.entryDay) return null
    const holdDays = last.exitDay - last.entryDay
    if (holdDays <= 1) return null
    const earlyDay = last.entryDay + Math.floor(holdDays * 0.5)
    const earlyPoint = hist.find(h => h.day === earlyDay)
    if (!earlyPoint) return null
    const earlyMove = (earlyPoint.price - last.entryPrice) / last.entryPrice
    const directionMult = last.direction === 'long' ? 1 : -1
    return earlyMove * (last.notional || last.size * last.entryPrice || 0) * directionMult
  })()
  const cutDelta = cutEarlierPnl != null ? cutEarlierPnl - last.pnl : null

  const pnlColor = (n) => (n >= 0 ? 'text-profit' : 'text-loss')

  let verdict
  if (delta > 1000) verdict = 'Early exit — significant upside left on the table'
  else if (delta < -1000) verdict = 'Smart exit — you avoided further losses'
  else if (delta > 0) verdict = 'Slightly early, but reasonable'
  else verdict = 'Clean exit timing'

  const deltaColor =
    delta > 1000
      ? 'text-gold'
      : delta < -1000
      ? 'text-profit'
      : delta > 0
      ? 'text-gold'
      : 'text-loss'

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <span className="text-h">Last Trade Replay</span>
        <button
          className="btn text-micro px-2 py-1"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? 'Collapse' : `Show — ${symbol}`}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 space-y-2">
          <div className="text-micro text-text-secondary mb-3">
            {COMMODITIES[last.commodityId]?.name ?? last.commodityId} &middot;{' '}
            {last.direction.toUpperCase()} &middot; Day {last.entryDay} → {last.closeDay}
          </div>

          {/* Your exit row */}
          <div className="flex items-center justify-between border-b border-border pb-2">
            <span className="text-micro text-text-secondary">Your exit</span>
            <span className={`mono text-data ${pnlColor(last.pnl)}`}>
              {fmtUSD(last.pnl, { sign: true })}
            </span>
          </div>

          {/* Hypothetical row */}
          <div className="flex items-center justify-between border-b border-border pb-2">
            <span className="text-micro text-text-secondary">If held to now</span>
            <div className="text-right">
              <span className={`mono text-data ${pnlColor(hypotheticalPnl)}`}>
                {fmtUSD(hypotheticalPnl, { sign: true })}
              </span>
              <span className="text-micro text-text-secondary ml-2">
                @ {fmtUSD(currentPrice, { decimals: 2 })}
              </span>
            </div>
          </div>

          {/* Delta row */}
          <div className="flex items-center justify-between pb-1">
            <span className="text-micro text-text-secondary">Difference</span>
            <span className={`mono text-data ${deltaColor}`}>
              {fmtUSD(delta, { sign: true })}
            </span>
          </div>

          {/* Career bible Feature 20 — "if you'd cut earlier" branch */}
          {cutEarlierPnl != null && (
            <div className="flex items-center justify-between border-t border-border pt-2 mt-2">
              <span className="text-micro text-text-secondary">If cut at mid-hold</span>
              <div className="text-right">
                <span className={`mono text-data ${pnlColor(cutEarlierPnl)}`}>
                  {fmtUSD(cutEarlierPnl, { sign: true })}
                </span>
                {cutDelta != null && (
                  <span className={`text-micro ml-2 ${pnlColor(cutDelta)}`}>
                    ({fmtUSD(cutDelta, { sign: true })} vs you)
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Verdict */}
          <div className="mt-3 rounded bg-bg-secondary px-3 py-2">
            <span className="text-micro text-text-secondary italic">{verdict}</span>
            {cutDelta != null && cutDelta > 0 && Math.abs(last.pnl) > 5000 && (
              <div className="text-micro text-text-secondary italic mt-1">
                The mid-hold cut would have been the more disciplined exit.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
