// Compact tier badge — used on the main menu profile card and the result-card
// component. Three sizes: 'sm' (chip), 'md' (chip + progress), 'lg' (full panel).

import React, { useMemo } from 'react'
import { getTraderTier } from '../../engine/traderTier.js'

export default function TraderTierBadge({ size = 'md', showProgress = true }) {
  const tier = useMemo(() => getTraderTier(), [])
  if (!tier) return null
  const { current, next, pct, pointsToNext, points, breakdown } = tier

  if (size === 'sm') {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-semibold tracking-widest uppercase"
        style={{ borderColor: `${current.accent}66`, color: current.accent, background: `${current.accent}10` }}
        title={`${points} points · ${current.tagline}`}
      >
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: current.accent }} />
        {current.label}
      </span>
    )
  }

  return (
    <div
      className="inline-flex flex-col gap-1 px-3 py-2 rounded-xl border"
      style={{ borderColor: `${current.accent}55`, background: `${current.accent}0d` }}
      title={`Career ${breakdown.career} · Tycoon ${breakdown.tycoon} · Leagues ${breakdown.leagues} · Competitions ${breakdown.competitions}`}
    >
      <div className="flex items-center gap-2">
        <span
          className="text-[10px] font-semibold tracking-[0.25em] uppercase"
          style={{ color: current.accent, fontFamily: "'Playfair Display', Georgia, serif" }}
        >
          {current.label}
        </span>
        <span className="text-[9px] text-[#8899AA] tracking-wider uppercase">
          {points} pts
        </span>
      </div>
      {showProgress && next && (
        <div className="flex items-center gap-2">
          <div className="w-24 h-1 rounded-full bg-[#1C2333] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${(pct * 100).toFixed(1)}%`, background: next.accent }}
            />
          </div>
          <span className="text-[9px] text-[#8899AA] mono">
            {pointsToNext} → {next.label}
          </span>
        </div>
      )}
      {showProgress && !next && (
        <div className="text-[9px] text-[#8899AA] italic">peak tier reached</div>
      )}
    </div>
  )
}
