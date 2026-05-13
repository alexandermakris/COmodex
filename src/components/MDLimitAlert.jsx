// MDLimitAlert.jsx — Shows a warning banner / card when the player has breached
// MD-approved risk limits, or is suspended from trading.

import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'

export default function MDLimitAlert() {
  const { state, dispatch } = useStore()
  const [dismissed, setDismissed] = useState(false)

  const breach     = state.mdLimitBreach     || null
  const suspension = state.mdSuspension      || null
  const dayIndex   = state.dayIndex          ?? 0

  // Active suspension takes precedence
  const isSuspended = suspension && dayIndex <= suspension.endDay

  // Nothing to show
  if (!isSuspended && (!breach || dismissed)) return null

  // --- Suspension banner ---
  if (isSuspended) {
    const daysLeft = Math.max(0, suspension.endDay - dayIndex)
    return (
      <div
        className="rounded-xl border p-4 space-y-1"
        style={{
          backgroundColor: '#FC818122',
          borderColor: '#FC818188',
        }}
      >
        <div className="flex items-center gap-2">
          <span
            className="text-micro font-bold px-2 py-0.5 rounded"
            style={{ backgroundColor: '#FC818144', color: '#FC8181' }}
          >
            TRADING SUSPENDED
          </span>
        </div>
        <div className="text-data font-semibold" style={{ color: '#FC8181' }}>
          Trading suspended by MD
        </div>
        <div className="text-micro text-text-secondary">
          Returns in <span className="mono font-semibold" style={{ color: '#FC8181' }}>{daysLeft} day{daysLeft !== 1 ? 's' : ''}</span>.
          {' '}Use this time to review your risk management.
        </div>
      </div>
    )
  }

  // --- Breach warning card ---
  const isNotional = breach.type === 'notional'
  const color      = '#ED8936'   // orange

  return (
    <div
      className="rounded-xl border p-4 space-y-3"
      style={{
        backgroundColor: '#ED893622',
        borderColor:     '#ED893688',
      }}
    >
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className="text-micro font-bold px-2 py-0.5 rounded"
            style={{ backgroundColor: '#ED893644', color }}
          >
            {isNotional ? 'NOTIONAL BREACH' : 'VAR BREACH'}
          </span>
          {(breach.breachCount != null && breach.breachCount > 1) && (
            <span className="text-micro text-text-secondary">
              Breach #{breach.breachCount}
            </span>
          )}
        </div>
        <button
          onClick={() => {
            dispatch({ type: 'ACK_MD_BREACH' })
            setDismissed(true)
          }}
          className="text-micro px-3 py-1 rounded border transition-all"
          style={{
            borderColor:     '#ED893666',
            color:           '#ED8936',
            backgroundColor: 'transparent',
          }}
        >
          Acknowledge
        </button>
      </div>

      {/* Message */}
      <div className="text-data" style={{ color }}>
        MD Risk Alert
      </div>
      <div className="text-micro text-text-secondary leading-relaxed">
        {breach.message}
      </div>

      {/* Limit detail */}
      <div className="flex gap-4 text-micro">
        <div>
          <span className="text-text-secondary uppercase tracking-wider">Current </span>
          <span className="mono font-semibold" style={{ color }}>
            {isNotional
              ? `$${(breach.value ?? 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`
              : `${(breach.value ?? 0).toFixed(1)}%`}
          </span>
        </div>
        <div>
          <span className="text-text-secondary uppercase tracking-wider">Limit </span>
          <span className="mono font-semibold text-text-primary">
            {isNotional
              ? `$${(breach.limit ?? 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`
              : `${breach.limit ?? 0}%`}
          </span>
        </div>
        {breach.breachDay != null && (
          <div>
            <span className="text-text-secondary uppercase tracking-wider">Day </span>
            <span className="mono text-text-primary">{breach.breachDay}</span>
          </div>
        )}
      </div>

      {/* Advice */}
      <div
        className="text-micro rounded px-3 py-2"
        style={{ backgroundColor: '#ED893611', border: '1px solid #ED893633' }}
      >
        Reduce position to comply — further breaches may result in a trading suspension.
      </div>
    </div>
  )
}
