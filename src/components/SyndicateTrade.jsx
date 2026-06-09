// SyndicateTrade.jsx
// Shows a desk syndicate trade proposal. The desk is pooling capital into a
// shared position and inviting the player to contribute a slice of their book.

import React from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'
import { fmtUSD } from '../utils/format.js'

export default function SyndicateTrade() {
  const { state, dispatch } = useStore()
  const trade = state.syndicateTrade
  if (!trade) return null

  const c = COMMODITIES[trade.commodity]

  const joinSyndicate = () => dispatch({ type: 'JOIN_SYNDICATE' })
  const leaveSyndicate = () => dispatch({ type: 'LEAVE_SYNDICATE' })
  const dismiss = () => dispatch({ type: 'DISMISS_SYNDICATE' })

  return (
    <div
      className="card p-4 border-l-4 space-y-3"
      style={{ borderLeftColor: '#A07D18' }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-micro mono uppercase tracking-wider text-gold">
            🤝 Desk Syndicate — {trade.proposedBy}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span
              className="text-data font-semibold"
              style={{ color: c?.colour || '#A07D18' }}
            >
              {c?.name ?? trade.commodity}
            </span>
            <span
              className={`chip text-micro ${
                trade.direction === 'long'
                  ? 'border-profit text-profit'
                  : 'border-loss text-loss'
              }`}
            >
              {trade.direction.toUpperCase()}
            </span>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-micro text-text-secondary mono">
            Closes Day {trade.deadline}
          </div>
        </div>
      </div>

      {/* Pool info */}
      <div className="flex gap-4 flex-wrap">
        <div>
          <div className="text-micro text-text-secondary">Pool size</div>
          <div className="mono text-data">{fmtUSD(trade.poolSize, { decimals: 0 })}</div>
        </div>
        <div>
          <div className="text-micro text-text-secondary">Your share</div>
          <div className="mono text-data">{trade.yourContribution}% of book</div>
        </div>
      </div>

      {/* Reasoning */}
      <p className="text-data text-text-secondary leading-relaxed italic">
        {trade.reasoning}
      </p>

      {/* Actions */}
      {trade.joined ? (
        <div className="flex items-center gap-3">
          <span className="chip text-micro border-profit text-profit">✓ You're in</span>
          <button
            onClick={leaveSyndicate}
            className="btn text-micro"
          >
            Exit syndicate
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <button onClick={dismiss} className="btn flex-1 text-micro">
            Pass
          </button>
          <button onClick={joinSyndicate} className="btn-primary flex-1 text-micro">
            Join syndicate →
          </button>
        </div>
      )}
    </div>
  )
}
