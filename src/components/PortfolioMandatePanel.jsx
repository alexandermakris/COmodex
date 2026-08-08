// PortfolioMandatePanel.jsx
// Displays the active client portfolio mandate the player is managing.
// Tracks return vs target, drawdown vs limit, and days remaining.

import React from 'react'
import { useStore, totalEquity } from '../state/store.jsx'
import { fmtUSD, fmtPct } from '../utils/format.js'

export default function PortfolioMandatePanel() {
  const { state } = useStore()
  if (!state.portfolioMandate) return null

  const mandate = state.portfolioMandate

  const equity = (() => {
    try { return totalEquity(state) } catch { return state.cash ?? 0 }
  })()

  const returnPct = (equity - mandate.startEquity) / mandate.startEquity
  const drawdown = Math.max(0, (mandate.startEquity - equity) / mandate.startEquity)
  const daysLeft = mandate.deadline - (state.dayIndex ?? 0)
  const onTrack = returnPct >= mandate.targetReturnPct * 0.5
  const atRisk = drawdown >= mandate.maxDrawdownPct * 0.7

  // Border colour signals urgency
  const borderColor = atRisk ? '#FC8181' : onTrack ? '#48BB78' : '#EEB765'

  // Return progress bar: clamp 0–100% toward target
  const returnProgress = Math.min(
    100,
    Math.max(0, (returnPct / mandate.targetReturnPct) * 100)
  )

  // Drawdown bar: clamp 0–100% toward max drawdown
  const drawdownProgress = Math.min(
    100,
    Math.max(0, (drawdown / mandate.maxDrawdownPct) * 100)
  )

  // Drawdown bar colour shifts amber → red as it fills
  const drawdownBarColor =
    drawdownProgress >= 70 ? '#FC8181' : '#F6AD55'

  return (
    <div
      className="card p-4 border-l-4 space-y-3"
      style={{ borderLeftColor: borderColor }}
    >
      {/* Header */}
      <div className="text-micro mono uppercase tracking-wider text-gold">
        📋 Mandate — {mandate.clientName}
      </div>

      {/* KPI chips */}
      <div className="flex flex-wrap gap-2">
        <span
          className={`chip text-micro mono ${
            returnPct >= mandate.targetReturnPct
              ? 'border-profit text-profit'
              : returnPct < 0
              ? 'border-loss text-loss'
              : 'border-border text-text-primary'
          }`}
        >
          Return: {fmtPct(returnPct)}
        </span>
        <span className="chip text-micro mono text-text-secondary">
          Target: {fmtPct(mandate.targetReturnPct)}
        </span>
        <span className="chip text-micro mono text-text-secondary">
          {daysLeft}d left
        </span>
      </div>

      {/* Return progress bar */}
      <div>
        <div className="flex justify-between mb-1">
          <span className="text-micro text-text-secondary">Return vs target</span>
          <span className="text-micro mono text-text-secondary">
            {fmtPct(returnPct, { sign: true })} / {fmtPct(mandate.targetReturnPct, { sign: false })}
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-bg-secondary overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${returnProgress}%`,
              backgroundColor: returnProgress >= 100 ? '#48BB78' : '#EEB765',
            }}
          />
        </div>
      </div>

      {/* Drawdown bar */}
      <div>
        <div className="flex justify-between mb-1">
          <span className="text-micro text-text-secondary">Drawdown</span>
          <span className="text-micro mono text-text-secondary">
            {fmtPct(drawdown, { sign: false })} / {fmtPct(mandate.maxDrawdownPct, { sign: false })} max
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-bg-secondary overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${drawdownProgress}%`,
              backgroundColor: drawdownBarColor,
            }}
          />
        </div>
      </div>

      {/* Status line */}
      {mandate.status === 'completed' ? (
        <div className="text-micro text-profit font-semibold">✓ Mandate complete</div>
      ) : mandate.status === 'failed' ? (
        <div className="text-micro text-loss font-semibold">
          ✗ Mandate failed — client withdrew
        </div>
      ) : atRisk ? (
        <div className="text-micro text-loss font-semibold">⚠ Drawdown warning</div>
      ) : onTrack ? (
        <div className="text-micro text-profit">On track</div>
      ) : (
        <div className="text-micro" style={{ color: '#F6AD55' }}>Behind target</div>
      )}
    </div>
  )
}
