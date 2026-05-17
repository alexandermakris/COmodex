import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { saveLegacyTrader } from '../engine/legacyTraders.js'

export default function BankruptcyScreen({ onContinue, onRestart }) {
  const { state, dispatch } = useStore()
  const equity = state.equity || 0
  const startEquity = state.startingEquity || 10000
  const loss = startEquity - equity
  const lossPct = ((loss / startEquity) * 100).toFixed(0)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-6"
    >
      <div className="max-w-md w-full space-y-6 text-center">
        <div className="text-6xl">📉</div>
        <div>
          <div className="text-micro uppercase tracking-widest text-loss mb-2">Margin Call</div>
          <div className="text-h font-bold text-text-primary">Your book is wiped out</div>
          <div className="text-data text-text-secondary mt-2">
            You've lost {lossPct}% of your starting capital. The risk desk has stepped in.
          </div>
        </div>

        <div className="card p-4 text-left space-y-2">
          <div className="text-micro uppercase tracking-wider text-text-secondary">What happened</div>
          <p className="text-data text-text-secondary leading-relaxed">
            Every trader blows up at least once. The ones who survive learn one thing:
            position sizing and stop-losses aren't optional. They're what separate
            a career-ending loss from a recoverable one.
          </p>
        </div>

        <div className="space-y-3">
          <button
            onClick={() => {
              dispatch({ type: 'BANKRUPT' })
              onContinue && onContinue()
            }}
            className="btn-primary w-full text-data"
          >
            Continue in survival mode (book reset to $1,000)
          </button>
          <button
            onClick={() => {
              saveLegacyTrader(state, 'bankruptcy')
              onRestart && onRestart()
            }}
            className="btn w-full text-data text-text-secondary"
          >
            Start a new career
          </button>
        </div>

        <div className="text-micro text-text-secondary opacity-60">
          Real traders face margin calls. What matters is what you do next.
        </div>
      </div>
    </motion.div>
  )
}
