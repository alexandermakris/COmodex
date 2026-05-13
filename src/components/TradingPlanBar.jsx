// Pre-market trading plan — shown at the top of the trading phase.
// Player writes their daily thesis before the market opens; saved per day.

import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'

const MIN_MEANINGFUL_CHARS = 30

export default function TradingPlanBar() {
  const { state, dispatch } = useStore()
  const [text, setText] = useState('')

  const hasPlanToday = state.tradingPlan?.dayIndex === state.dayIndex
  const savedText    = hasPlanToday ? state.tradingPlan.text : ''
  const charCount    = text.length
  const isMeaningful = charCount >= MIN_MEANINGFUL_CHARS

  function handleSave() {
    const trimmed = text.trim()
    if (!trimmed) return
    dispatch({ type: 'SAVE_TRADING_PLAN', text: trimmed, dayIndex: state.dayIndex })
  }

  // ---- Saved state (read-only) ----
  if (hasPlanToday) {
    return (
      <div className="card p-3 border border-profit/20 bg-profit/5">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-micro uppercase tracking-wider text-profit">✓ Plan locked in</span>
        </div>
        <p className="text-data text-text-primary leading-snug whitespace-pre-wrap">{savedText}</p>
      </div>
    )
  }

  // ---- Unsaved state (editable) ----
  return (
    <div className="card p-4 border border-gold/20">
      <div className="text-micro uppercase tracking-wider text-text-secondary mb-3">
        Trading Plan
      </div>

      <textarea
        rows={2}
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="What's your plan for today? Which commodities are you watching, and what would trigger a trade?"
        className="w-full bg-bg-secondary border border-border rounded-lg px-3 py-2 text-data text-text-primary
                   placeholder:text-text-secondary/50 focus:outline-none focus:border-gold resize-none"
      />

      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-3">
          <span className="text-micro text-text-secondary mono">{charCount} chars</span>
          {isMeaningful && (
            <span className="text-micro text-profit">✓ Specific enough</span>
          )}
        </div>

        <button
          onClick={handleSave}
          disabled={!text.trim()}
          className="btn text-data disabled:opacity-40"
        >
          Save plan
        </button>
      </div>
    </div>
  )
}
