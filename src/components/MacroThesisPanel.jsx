// MacroThesisPanel.jsx
// Lets the player commit to a multi-commodity macro thesis tracked as a portfolio.
// Each thesis has 2–3 commodity legs (long or short). The panel shows running P&L,
// days remaining, and a verdict (passed / failed / expired) when the deadline hits.

import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'
import { fmtUSD, fmtPct } from '../utils/format.js'

const THESIS_TEMPLATES = [
  {
    id: 'inflation',
    label: 'Inflation Surge',
    legs: [{ c: 'GOLD', d: 'long' }, { c: 'NATGAS', d: 'long' }, { c: 'WHEAT', d: 'short' }],
    rationale: 'Hard assets outperform when real rates turn negative. Energy and metals benefit; food sees demand destruction.',
  },
  {
    id: 'china_demand',
    label: 'China Demand Revival',
    legs: [{ c: 'COPPER', d: 'long' }, { c: 'CRUDE', d: 'long' }, { c: 'COFFEE', d: 'long' }],
    rationale: 'Chinese reopening drives industrial metals, energy, and consumer commodities simultaneously.',
  },
  {
    id: 'green_transition',
    label: 'Green Transition',
    legs: [{ c: 'COPPER', d: 'long' }, { c: 'SILVER', d: 'long' }, { c: 'CRUDE', d: 'short' }],
    rationale: 'Electrification requires copper and silver. Structural demand shift away from fossil fuels.',
  },
  {
    id: 'supply_crunch',
    label: 'Global Supply Crunch',
    legs: [{ c: 'WHEAT', d: 'long' }, { c: 'CORN', d: 'long' }, { c: 'NATGAS', d: 'long' }],
    rationale: 'Simultaneous supply disruptions across agri and energy create a broad commodity bull run.',
  },
  {
    id: 'risk_off',
    label: 'Risk-Off Flight',
    legs: [{ c: 'GOLD', d: 'long' }, { c: 'SILVER', d: 'long' }, { c: 'CRUDE', d: 'short' }],
    rationale: 'Macro uncertainty drives safe-haven demand. Industrial commodities suffer on growth fears.',
  },
]

// Colour for a commodity symbol — falls back to a neutral if the commodity isn't
// in the engine's COMMODITIES map (e.g. SILVER, CORN, COFFEE, OIL not yet added).
function commodityColour(id) {
  return COMMODITIES[id]?.colour ?? '#586A5B'
}

function commoditySymbol(id) {
  return COMMODITIES[id]?.symbol ?? id
}

// ── Leg chip used in both picker and active view ────────────────────────────
function LegChip({ leg }) {
  const col = commodityColour(leg.c)
  const sym = commoditySymbol(leg.c)
  return (
    <span
      className="chip text-micro mono"
      style={{ borderColor: col, color: col }}
    >
      {sym} {leg.d === 'long' ? '↑' : '↓'}
    </span>
  )
}

// ── Template picker ─────────────────────────────────────────────────────────
function ThesisPicker({ onClose, dispatch }) {
  return (
    <div className="space-y-3 mt-3">
      <div className="text-micro text-text-secondary uppercase tracking-wider">
        Select a macro thesis to commit to (30-day horizon)
      </div>
      {THESIS_TEMPLATES.map(t => (
        <div
          key={t.id}
          className="bg-bg-secondary rounded-lg p-3 border border-border space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-data font-semibold text-text-primary">{t.label}</span>
            <button
              className="btn btn-primary text-micro"
              onClick={() => {
                dispatch({ type: 'COMMIT_THESIS', thesis: t })
                onClose()
              }}
            >
              Commit
            </button>
          </div>

          {/* Leg chips */}
          <div className="flex flex-wrap gap-1">
            {t.legs.map(leg => (
              <LegChip key={leg.c} leg={leg} />
            ))}
          </div>

          {/* Rationale */}
          <p className="text-micro text-text-secondary leading-relaxed">
            {t.rationale}
          </p>
        </div>
      ))}

      <button
        className="btn text-micro w-full"
        onClick={onClose}
      >
        Cancel
      </button>
    </div>
  )
}

// ── Active thesis view ──────────────────────────────────────────────────────
function ActiveThesis({ thesis, state, dispatch }) {
  const dayIndex = state.dayIndex ?? 0
  const daysLeft = thesis.deadline - dayIndex
  const progress = Math.min(100, Math.max(0, ((dayIndex - thesis.startDay) / 30) * 100))

  // Compute per-leg and composite P&L
  const legStats = thesis.legs.map(leg => {
    const entry = thesis.entryPrices?.[leg.c] ?? 0
    const current = state.prices?.[leg.c] ?? entry
    const legMove = entry > 0
      ? (current - entry) / entry * (leg.d === 'long' ? 1 : -1)
      : 0
    return { ...leg, entry, current, legMove }
  })

  const pnlPct = legStats.length > 0
    ? legStats.reduce((sum, l) => sum + l.legMove, 0) / legStats.length
    : (thesis.pnlPct ?? 0)

  const isPassed  = thesis.status === 'passed'
  const isFailed  = thesis.status === 'failed'
  const isExpired = thesis.status === 'expired'
  const isSettled = isPassed || isFailed || isExpired

  const pnlClass = pnlPct >= 0 ? 'text-profit' : 'text-loss'

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-h text-text-primary">{thesis.label}</span>
        <div className="flex items-center gap-2">
          {!isSettled && (
            <span className={`chip text-micro mono ${daysLeft <= 5 ? 'text-loss border-loss' : 'text-text-secondary'}`}>
              {daysLeft}d left
            </span>
          )}
          {isPassed  && <span className="chip text-micro text-profit border-profit">Validated ✓</span>}
          {isFailed  && <span className="chip text-micro text-loss  border-loss" >Invalidated ✗</span>}
          {isExpired && <span className="chip text-micro text-text-secondary">Expired</span>}
        </div>
      </div>

      {/* Rationale */}
      <p className="text-micro text-text-secondary leading-relaxed">
        {thesis.rationale}
      </p>

      {/* Composite P&L */}
      <div className="text-center py-2">
        <div className="text-micro text-text-secondary uppercase tracking-wider mb-1">
          Composite P&L
        </div>
        <div className={`text-4xl mono font-bold ${pnlClass}`}>
          {fmtPct(pnlPct, { sign: true })}
        </div>
      </div>

      {/* Per-leg grid */}
      <div className="space-y-2">
        {legStats.map(leg => {
          const col = commodityColour(leg.c)
          const sym = commoditySymbol(leg.c)
          const legClass = leg.legMove >= 0 ? 'text-profit' : 'text-loss'
          return (
            <div
              key={leg.c}
              className="bg-bg-secondary rounded-lg p-3 border border-border flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <span className="text-data mono font-semibold" style={{ color: col }}>{sym}</span>
                <span className={`chip text-micro ${leg.d === 'long' ? 'text-profit border-profit' : 'text-loss border-loss'}`}>
                  {leg.d.toUpperCase()}
                </span>
              </div>
              <div className="text-right space-y-0.5">
                <div className="text-micro text-text-secondary mono">
                  {leg.entry > 0 ? leg.entry.toFixed(2) : '—'} → {leg.current > 0 ? leg.current.toFixed(2) : '—'}
                </div>
                <div className={`text-data mono font-semibold ${legClass}`}>
                  {fmtPct(leg.legMove, { sign: true })}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Progress bar — 30-day timeline */}
      {!isSettled && (
        <div>
          <div className="flex justify-between mb-1">
            <span className="text-micro text-text-secondary">Thesis timeline</span>
            <span className="text-micro mono text-text-secondary">{Math.round(progress)}% elapsed</span>
          </div>
          <div className="stat-bar">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${progress}%`,
                background: daysLeft <= 5 ? '#BE3A2B' : '#A07D18',
              }}
            />
          </div>
        </div>
      )}

      {/* Verdict banners */}
      {isPassed && (
        <div className="bg-bg-secondary rounded-lg p-3 border border-profit text-center space-y-1">
          <div className="text-data text-profit font-semibold">✓ Thesis Validated</div>
          <div className="text-micro text-text-secondary mono">+3 decision points awarded</div>
        </div>
      )}
      {isFailed && (
        <div className="bg-bg-secondary rounded-lg p-3 border border-loss text-center space-y-1">
          <div className="text-data text-loss font-semibold">✗ Thesis Invalidated</div>
          <div className="text-micro text-text-secondary mono">-1 decision point penalty</div>
        </div>
      )}

      {/* Abandon */}
      {!isSettled && (
        <button
          className="btn text-micro w-full"
          onClick={() => dispatch({ type: 'ABANDON_THESIS' })}
        >
          Abandon thesis
        </button>
      )}
    </div>
  )
}

// ── Main export ─────────────────────────────────────────────────────────────
export default function MacroThesisPanel() {
  const { state, dispatch } = useStore()
  const thesis = state.activeThesis
  const [showPicker, setShowPicker] = useState(false)

  return (
    <div className="card p-4">
      {/* Panel title */}
      <div className="text-micro mono uppercase tracking-wider text-gold mb-3">
        📐 Macro Thesis
      </div>

      {thesis ? (
        <ActiveThesis thesis={thesis} state={state} dispatch={dispatch} />
      ) : (
        <div className="space-y-3">
          <p className="text-data text-text-secondary">No active macro thesis.</p>
          <p className="text-micro text-text-secondary leading-relaxed">
            Commit to a multi-commodity directional view. If validated within 30 days you earn
            decision points; if it fails, you lose one.
          </p>

          {showPicker ? (
            <ThesisPicker
              onClose={() => setShowPicker(false)}
              dispatch={dispatch}
            />
          ) : (
            <button
              className="btn btn-primary text-micro w-full"
              onClick={() => setShowPicker(true)}
            >
              Commit to a thesis →
            </button>
          )}
        </div>
      )}
    </div>
  )
}
