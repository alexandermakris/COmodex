import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITY_LIST, COMMODITIES } from '../engine/commodities.js'
import { fmtPct } from '../utils/format.js'

const SEASONAL = {
  OIL:    [+2, +1, -1, -2, -3, +4, +5, +3, -1, -2, +1, +2],
  GOLD:   [+3, -1, +0, +1, +2, -2, -1, +3, +2, +1, -1, +2],
  WHEAT:  [+1, +2, +3, -4, -5, -3, +1, +2, -1, +0, +1, +2],
  COPPER: [-1, +2, +3, +2, +1, +0, -1, -2, +1, +2, +3, -1],
  NATGAS: [+4, +2, -2, -3, -4, -1, +1, +2, +3, +5, +4, +6],
  CORN:   [+1, +0, +2, +3, -2, -4, -2, +1, +2, +3, -1, +0],
  SILVER: [+2, +1, +0, +1, +3, -1, -2, +2, +3, +1, -1, +1],
  COFFEE: [+3, +2, -1, +0, +1, -2, -3, +1, +2, +0, -1, +3],
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function tendencyBg(val) {
  if (val > 2) return 'bg-green-900/40 text-profit'
  if (val < -2) return 'bg-red-900/40 text-loss'
  return 'bg-bg-secondary text-text-secondary'
}

function tendencyBgMini(val) {
  if (val > 2) return 'bg-green-700'
  if (val < -2) return 'bg-red-700'
  return 'bg-neutral-700'
}

// Map commodity IDs from COMMODITIES to SEASONAL keys
function getSeasonalId(commodityId) {
  const map = {
    CRUDE: 'OIL',
    GOLD: 'GOLD',
    WHEAT: 'WHEAT',
    COPPER: 'COPPER',
    NATGAS: 'NATGAS',
    CORN: 'CORN',
    SILVER: 'SILVER',
    COFFEE: 'COFFEE',
  }
  return map[commodityId] ?? null
}

export default function SeasonalPatternPanel() {
  const { state } = useStore()
  const [view, setView] = useState('month') // 'month' | 'year'

  // Determine current month (1-12)
  let currentMonth = state.calendar?.month
  if (!currentMonth) {
    const dayIndex = state.dayIndex ?? 0
    currentMonth = Math.min(12, Math.max(1, Math.floor((dayIndex % 365) / 30.4) + 1))
  }
  const monthIdx = currentMonth - 1 // 0-based

  // Build per-commodity tendency for current month
  const rows = COMMODITY_LIST
    .map((c) => {
      const seasonalId = getSeasonalId(c.id)
      if (!seasonalId || !SEASONAL[seasonalId]) return null
      return {
        id: c.id,
        symbol: c.symbol ?? c.id,
        name: c.name,
        seasonalId,
        tendency: SEASONAL[seasonalId][monthIdx],
        allMonths: SEASONAL[seasonalId],
      }
    })
    .filter(Boolean)

  if (rows.length === 0) return null

  // Best seasonal bets
  const sorted = [...rows].sort((a, b) => b.tendency - a.tendency)
  const topLong = sorted.slice(0, 2)
  const topShort = sorted.slice(-2).reverse()

  return (
    <div className="card p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-h">Seasonal Patterns</span>
        <div className="flex gap-1">
          <button
            className={`btn text-micro px-2 py-1 ${view === 'month' ? 'btn-primary' : ''}`}
            onClick={() => setView('month')}
          >
            This Month
          </button>
          <button
            className={`btn text-micro px-2 py-1 ${view === 'year' ? 'btn-primary' : ''}`}
            onClick={() => setView('year')}
          >
            Full Year
          </button>
        </div>
      </div>

      <div className="text-micro text-text-secondary mb-3">
        {MONTH_LABELS[monthIdx]} seasonal tendency (% bias)
      </div>

      {view === 'month' && (
        <>
          {/* Current month grid */}
          <div className="grid grid-cols-2 gap-2 mb-4">
            {rows.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded px-2 py-1 bg-bg-secondary border border-border"
              >
                <span className="mono text-micro text-text-secondary">{r.symbol}</span>
                <span
                  className={`chip text-micro font-semibold px-2 py-0.5 rounded ${tendencyBg(r.tendency)}`}
                >
                  {r.tendency >= 0 ? '+' : ''}{r.tendency}%
                </span>
              </div>
            ))}
          </div>

          {/* Best bets */}
          <div className="border-t border-border pt-3 space-y-2">
            <div className="text-micro text-text-secondary font-semibold mb-1">Best seasonal bets this month</div>

            <div>
              <span className="text-micro text-profit font-semibold">Long candidates</span>
              <div className="flex gap-2 mt-1">
                {topLong.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center gap-1 rounded bg-green-900/30 border border-green-800/40 px-2 py-1"
                  >
                    <span className="mono text-micro text-text-primary">{r.symbol}</span>
                    <span className="text-micro text-profit">+{r.tendency}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <span className="text-micro text-loss font-semibold">Short candidates</span>
              <div className="flex gap-2 mt-1">
                {topShort.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center gap-1 rounded bg-red-900/30 border border-red-800/40 px-2 py-1"
                  >
                    <span className="mono text-micro text-text-primary">{r.symbol}</span>
                    <span className="text-micro text-loss">{r.tendency}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {view === 'year' && (
        <div className="overflow-x-auto">
          {/* Month header */}
          <div className="flex gap-0.5 mb-1 pl-12">
            {MONTH_LABELS.map((m, i) => (
              <div
                key={m}
                className={`w-7 shrink-0 text-center text-micro ${i === monthIdx ? 'text-gold font-bold' : 'text-text-secondary'}`}
              >
                {m.slice(0, 1)}
              </div>
            ))}
          </div>

          {/* Per-commodity rows */}
          <div className="space-y-1">
            {rows.map((r) => (
              <div key={r.id} className="flex items-center gap-0.5">
                <span className="mono text-micro text-text-secondary w-12 shrink-0">{r.symbol}</span>
                {r.allMonths.map((val, i) => (
                  <div
                    key={i}
                    title={`${MONTH_LABELS[i]}: ${val >= 0 ? '+' : ''}${val}%`}
                    className={`w-7 h-6 shrink-0 rounded-sm flex items-center justify-center text-micro font-semibold ${tendencyBgMini(val)} ${i === monthIdx ? 'ring-1 ring-white/40' : ''}`}
                  >
                    <span className="text-white/80" style={{ fontSize: '9px' }}>
                      {val >= 0 ? '+' : ''}{val}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="mt-2 text-micro text-text-secondary italic">
            Highlighted column = current month
          </div>
        </div>
      )}
    </div>
  )
}
