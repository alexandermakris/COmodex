// ColleagueTradeIdea — Sidebar card shown when state.colleagueIdea is non-null.
// A desk colleague pitches a trade with their reasoning and conviction level.

import React from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'
import { fmtUSD } from '../utils/format.js'

export default function ColleagueTradeIdea() {
  const { state, dispatch } = useStore()
  const idea = state.colleagueIdea

  if (!idea) return null

  const { charName, commodity, direction, reasoning, confidence, sizePct } = idea
  const c = COMMODITIES[commodity]
  const symbol = c?.symbol ?? commodity
  const colour = c?.colour ?? '#A6A5A9'

  const isLong = direction === 'long'

  const accept = () => dispatch({ type: 'ACCEPT_COLLEAGUE_IDEA' })
  const dismiss = () => dispatch({ type: 'DISMISS_COLLEAGUE_IDEA' })

  return (
    <div className="card p-4 space-y-4 border-border">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="text-data font-semibold text-text-primary leading-snug">
          💡 Desk Idea — {charName}
        </div>
      </div>

      {/* Commodity + direction */}
      <div className="flex items-center gap-2">
        <span
          className="mono font-bold text-data px-2 py-0.5 rounded border"
          style={{ color: colour, borderColor: colour + '55', backgroundColor: colour + '18' }}
        >
          {symbol}
        </span>
        <span
          className={`text-micro font-semibold uppercase tracking-wider px-2 py-0.5 rounded border ${
            isLong
              ? 'text-profit border-profit bg-profit/10'
              : 'text-loss border-loss bg-loss/10'
          }`}
        >
          {direction}
        </span>
        {sizePct != null && (
          <span className="text-micro text-text-secondary mono ml-auto">
            {sizePct}% size
          </span>
        )}
      </div>

      {/* Reasoning */}
      {reasoning && (
        <p className="text-data italic text-text-secondary leading-relaxed">
          "{reasoning}"
        </p>
      )}

      {/* Confidence bar */}
      <div className="space-y-1">
        <div className="flex justify-between text-micro text-text-secondary uppercase tracking-wider">
          <span>Conviction</span>
          <span className="mono text-text-primary">{confidence}%</span>
        </div>
        <div className="stat-bar">
          <div
            className="h-full"
            style={{
              width: `${Math.max(0, Math.min(100, confidence))}%`,
              backgroundColor: confidence >= 70 ? 'var(--colour-profit, #4ADE80)' : confidence >= 40 ? '#F59E0B' : 'var(--colour-loss, #F87171)',
            }}
          />
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2">
        <button onClick={accept} className="btn-primary flex-1">
          Copy trade
        </button>
        <button onClick={dismiss} className="btn flex-1">
          Pass
        </button>
      </div>

      {/* Expiry note */}
      <div className="text-micro text-text-secondary text-center">
        Idea expires end of day
      </div>
    </div>
  )
}
