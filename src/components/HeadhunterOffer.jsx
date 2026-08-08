// Headhunter Offer — A rival firm is poaching you.
// Full-screen blocking modal like AnnualReview.
// Accept: move firms, salary bump, but MD relationship resets.
// Decline: small prestige boost, current firm loyalty noted.

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { FIRMS } from '../data/firms.js'
import { fmtUSD } from '../utils/format.js'

export default function HeadhunterOffer() {
  const { state, dispatch } = useStore()
  const offer = state.headhunterOffer
  if (!offer) return null

  const [decided, setDecided] = useState(false)
  const [choice, setChoice] = useState(null)

  const firm = FIRMS[offer.firmId]
  const currentFirm = FIRMS[state.firmId]

  const accept = () => {
    setChoice('accept')
    setDecided(true)
    dispatch({ type: 'ACCEPT_HEADHUNTER', firmId: offer.firmId, newSalary: offer.newSalary })
    setTimeout(() => dispatch({ type: 'CLEAR_HEADHUNTER' }), 2200)
  }

  const decline = () => {
    setChoice('decline')
    setDecided(true)
    dispatch({ type: 'DECLINE_HEADHUNTER' })
    setTimeout(() => dispatch({ type: 'CLEAR_HEADHUNTER' }), 1800)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center px-4">
      <motion.div
        initial={{ scale: 0.90, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="card w-full max-w-lg p-8 space-y-5 border-gold/40"
        style={{ boxShadow: '0 0 50px rgba(238,183,101,0.20)' }}
      >
        {!decided ? (
          <>
            <div className="text-center space-y-1">
              <div className="text-micro mono uppercase tracking-[0.3em] text-gold">Headhunter Call</div>
              <div className="text-h font-semibold text-text-primary mt-2">You've been approached.</div>
            </div>

            <div className="bg-bg-secondary border border-border rounded-lg p-4 space-y-3">
              <div className="text-data text-text-secondary italic leading-relaxed">
                "{offer.pitch || `${firm?.name || 'A rival firm'} has been watching your book. They want you on their desk.`}"
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-data">
              <div className="bg-bg-secondary rounded-lg p-3 border border-border">
                <div className="text-micro text-text-secondary uppercase">Current</div>
                <div className="font-semibold mt-1">{currentFirm?.name || '—'}</div>
                <div className="mono text-text-secondary">{fmtUSD(state.salary ?? 0, { decimals: 0 })}/yr</div>
                <div className="text-micro text-text-secondary mt-1">Prestige {currentFirm?.prestige ?? 1}/3</div>
              </div>
              <div className="bg-bg-secondary rounded-lg p-3 border border-gold/30">
                <div className="text-micro text-gold uppercase">Offer</div>
                <div className="font-semibold mt-1">{firm?.name || offer.firmId}</div>
                <div className="mono text-profit">{fmtUSD(offer.newSalary, { decimals: 0 })}/yr</div>
                <div className="text-micro text-text-secondary mt-1">Prestige {firm?.prestige ?? 2}/3</div>
              </div>
            </div>

            <div className="text-micro text-text-secondary space-y-1">
              <div className="font-semibold text-text-primary">If you accept:</div>
              <div>+ {fmtUSD(offer.newSalary - (state.salary ?? 0), { sign: true, decimals: 0 })}/yr salary</div>
              <div>+ New city, new firm, new network</div>
              <div>− MD relationship resets to neutral</div>
              <div>− Social capital takes a short-term hit</div>
            </div>

            <div className="flex gap-3">
              <button onClick={decline} className="btn flex-1">
                Decline — stay loyal
              </button>
              <button onClick={accept} className="btn-primary flex-1">
                Accept the offer
              </button>
            </div>
            <div className="text-micro text-text-secondary text-center">
              This offer expires at end of day. Decide now.
            </div>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center space-y-4 py-4"
          >
            {choice === 'accept' ? (
              <>
                <div className="text-cinema text-gold">✓</div>
                <div className="text-h font-semibold">Deal done.</div>
                <div className="text-data text-text-secondary">
                  You're joining {firm?.name || offer.firmId}. A new desk, a new challenge. The call ends. You start making arrangements.
                </div>
              </>
            ) : (
              <>
                <div className="text-cinema text-text-secondary">—</div>
                <div className="text-h font-semibold">You pass.</div>
                <div className="text-data text-text-secondary">
                  The headhunter thanks you for your time. Word will get back to your MD that you turned it down. That counts for something.
                </div>
              </>
            )}
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}
