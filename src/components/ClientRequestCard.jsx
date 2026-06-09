// Client request card — F6
// Shows a physical-market client asking for a hedging trade.
// Player can accept (commits to establishing a matching position) or decline.
// Fulfillment is checked automatically when a matching position is closed profitably.

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'
import { fmtUSD } from '../utils/format.js'

export default function ClientRequestCard() {
  const { state, dispatch } = useStore()
  const req = state.clientRequest
  if (!req || req.accepted) return null

  const c = COMMODITIES[req.commodity]
  const daysLeft = req.deadline - state.dayIndex
  const alreadyHasMatchingPos = state.positions.some(
    p => p.commodityId === req.commodity && p.direction === req.direction
  )

  const accept = () => {
    dispatch({ type: 'SET_CLIENT_REQUEST', request: { ...req, accepted: true } })
    dispatch({ type: 'ADD_TIMELINE', entry: {
      day: state.dayIndex,
      kind: 'client_request',
      text: `Accepted client mandate from ${req.clientName} — ${req.commodity} ${req.direction}`
    }})
  }

  const decline = () => {
    dispatch({ type: 'RESOLVE_CLIENT_REQUEST' })
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
        className="card p-4 border-l-4 space-y-3"
        style={{ borderLeftColor: c?.colour || '#A07D18' }}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-micro mono uppercase tracking-wider" style={{ color: c?.colour }}>
              Client Mandate — {c?.name}
            </div>
            <div className="text-data font-semibold mt-0.5">{req.clientName}</div>
          </div>
          <div className="text-right">
            <div className="text-micro text-text-secondary mono">{daysLeft}d left</div>
            <div className="mono text-profit text-micro">+{fmtUSD(req.bonus, { decimals: 0 })} if fulfilled</div>
          </div>
        </div>

        <div className="text-data text-text-secondary leading-relaxed">{req.description}</div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className={`chip text-micro ${req.direction === 'long' ? 'border-profit text-profit' : 'border-loss text-loss'}`}>
            {req.direction.toUpperCase()} {c?.symbol}
          </span>
          <span className="chip text-micro">{req.minSize}%+ size</span>
          <span className="chip text-micro">{daysLeft} day deadline</span>
          {alreadyHasMatchingPos && (
            <span className="chip text-micro border-gold text-gold">✓ Position open</span>
          )}
        </div>

        <div className="flex gap-2">
          <button onClick={decline} className="btn flex-1 text-micro">Pass</button>
          <button onClick={accept} className="btn-primary flex-1 text-micro">
            Accept mandate →
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
