// ClientPortfolioPanel.jsx
// Displays up to 3 simultaneous client mandates with different risk profiles.
// Tracks return vs target and drawdown vs limit for each mandate.

import React from 'react'
import { useStore } from '../state/store.jsx'
import { fmtPct } from '../utils/format.js'

const TYPE_STYLES = {
  conservative: { label: 'Conservative', colour: '#60A5FA' },
  balanced:     { label: 'Balanced',     colour: '#EEB765' },
  aggressive:   { label: 'Aggressive',   colour: '#FC8181' },
}

function MiniBar({ fill, colour, label }) {
  const clampedFill = Math.min(100, Math.max(0, fill * 100))
  return (
    <div className="flex-1 min-w-0">
      <div className="text-micro text-text-secondary mb-0.5">{label}</div>
      <div className="h-1.5 rounded-full bg-bg-secondary overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${clampedFill}%`, backgroundColor: colour }}
        />
      </div>
    </div>
  )
}

function DaysChip({ deadlineDay, startDay, currentDay }) {
  const total = deadlineDay - startDay
  const elapsed = currentDay - startDay
  const remaining = deadlineDay - currentDay
  const pctElapsed = total > 0 ? elapsed / total : 1

  const colour =
    pctElapsed >= 0.85 ? '#FC8181' :
    pctElapsed >= 0.6  ? '#F6AD55' :
    '#9CA3AF'

  return (
    <span className="chip text-micro mono" style={{ color: colour, borderColor: colour }}>
      {remaining > 0 ? `${remaining}d left` : 'Due'}
    </span>
  )
}

function PortfolioRow({ p, currentDay, dispatch }) {
  const typeStyle = TYPE_STYLES[p.type] ?? TYPE_STYLES.balanced

  const returnFill = p.targetReturnPct > 0
    ? p.currentReturnPct / p.targetReturnPct
    : 0

  const drawdownFill = p.maxDrawdownPct > 0
    ? p.currentDrawdownPct / p.maxDrawdownPct
    : 0

  const drawdownColour =
    drawdownFill >= 0.7 ? '#FC8181' : '#F6AD55'

  return (
    <div className="bg-bg-secondary border border-border rounded-lg p-3 space-y-2">
      {/* Name + type badge + status */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-data font-semibold truncate">{p.clientName}</span>
          <span
            className="chip text-micro flex-shrink-0"
            style={{ color: typeStyle.colour, borderColor: typeStyle.colour }}
          >
            {typeStyle.label}
          </span>
        </div>

        {/* Status badge */}
        {p.status === 'met' && (
          <span className="chip text-micro text-profit border-profit flex-shrink-0">✓ Met</span>
        )}
        {p.status === 'breached' && (
          <span className="chip text-micro text-loss border-loss flex-shrink-0">✗ Breached</span>
        )}
        {p.status === 'expired' && (
          <span className="chip text-micro text-text-secondary flex-shrink-0">Expired</span>
        )}
      </div>

      {/* Progress bars */}
      <div className="flex gap-3">
        <MiniBar
          fill={returnFill}
          colour="#48BB78"
          label={`Return ${fmtPct(p.currentReturnPct)} / ${fmtPct(p.targetReturnPct)}`}
        />
        <MiniBar
          fill={drawdownFill}
          colour={drawdownColour}
          label={`Drawdown ${fmtPct(p.currentDrawdownPct)} / ${fmtPct(p.maxDrawdownPct)}`}
        />
      </div>

      {/* Footer: days + allocation + abandon */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          {p.status === 'active' && (
            <DaysChip
              deadlineDay={p.deadlineDay}
              startDay={p.startDay}
              currentDay={currentDay}
            />
          )}
          <span className="chip text-micro text-text-secondary mono">
            {fmtPct(p.allocation)} book
          </span>
        </div>

        {p.status === 'active' && (
          <button
            className="btn text-micro px-2 py-0.5"
            onClick={() => dispatch({ type: 'ABANDON_CLIENT_PORTFOLIO', id: p.id })}
          >
            Abandon
          </button>
        )}
      </div>
    </div>
  )
}

export default function ClientPortfolioPanel() {
  const { state, dispatch } = useStore()

  if (!state.clientPortfolios || state.clientPortfolios.length === 0) return null

  const portfolios = state.clientPortfolios.slice(0, 3)
  const currentDay = state.dayIndex ?? 0
  const pending = state.pendingClientPortfolio

  return (
    <div className="card p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-h">Client Mandates</span>
        <span className="chip text-micro mono">{portfolios.length}</span>
      </div>

      {/* Portfolio rows */}
      <div className="space-y-2">
        {portfolios.map(p => (
          <PortfolioRow
            key={p.id}
            p={p}
            currentDay={currentDay}
            dispatch={dispatch}
          />
        ))}
      </div>

      {/* Pending mandate banner */}
      {pending && (
        <div
          className="rounded-lg border p-3 space-y-2"
          style={{ borderColor: '#EEB765', backgroundColor: 'rgba(238,183,101,0.06)' }}
        >
          <div className="flex items-center gap-2">
            <span className="text-micro mono uppercase tracking-wider" style={{ color: '#EEB765' }}>
              New Mandate Available
            </span>
          </div>

          {pending.clientName && (
            <div className="text-data font-semibold">{pending.clientName}</div>
          )}

          {pending.description && (
            <div className="text-micro text-text-secondary leading-relaxed">
              {pending.description}
            </div>
          )}

          <div className="flex gap-2">
            <button
              className="btn flex-1 text-micro"
              onClick={() => dispatch({ type: 'DISMISS_PENDING_PORTFOLIO' })}
            >
              Pass
            </button>
            <button
              className="btn-primary flex-1 text-micro"
              onClick={() => dispatch({ type: 'ACCEPT_CLIENT_PORTFOLIO' })}
            >
              Accept →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
