// Monthly MD check-in modal — blocks the desk until dismissed.
// Triggered when state.monthlyCheckIn is not null.

import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { fmtPct } from '../utils/format.js'

function sentimentBorderClass(sentiment) {
  if (sentiment === 'positive') return 'border-profit/30'
  if (sentiment === 'negative') return 'border-loss/30'
  return 'border-border'
}

function returnColourClass(monthReturn) {
  if (monthReturn > 0) return 'text-profit'
  if (monthReturn < 0) return 'text-loss'
  return 'text-text-primary'
}

export default function MonthlyCheckIn({ onDismiss }) {
  const { state, dispatch } = useStore()
  const checkIn = state.monthlyCheckIn

  if (!checkIn) return null

  const { message, sentiment, monthLabel, monthReturn } = checkIn
  const borderClass = sentimentBorderClass(sentiment)
  const returnColour = returnColourClass(monthReturn)

  function handleDismiss() {
    dispatch({ type: 'DISMISS_MONTHLY_CHECKIN' })
    if (onDismiss) onDismiss()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="card max-w-lg w-full p-8 space-y-5"
      >
        {/* Header */}
        <div>
          <div className="text-micro uppercase tracking-wider text-gold mb-1">
            End of Month
          </div>
          <div className="text-h font-semibold text-text-primary">
            {monthLabel}
          </div>
        </div>

        {/* Monthly return */}
        <div className="flex items-baseline gap-3">
          <span className="text-micro uppercase text-text-secondary tracking-wider">Monthly return</span>
          <span className={`mono text-h font-semibold ${returnColour}`}>
            {fmtPct(monthReturn)}
          </span>
        </div>

        {/* MD letter */}
        <div className={`bg-bg-secondary border ${borderClass} rounded-lg p-4`}>
          <div className="text-micro text-text-secondary uppercase tracking-wider mb-3">
            Internal — From the desk of R. Hartwell, MD London
          </div>
          <p className="italic text-data text-text-primary leading-relaxed whitespace-pre-wrap">
            {message}
          </p>
          <div className="mt-4 text-micro text-text-secondary">
            — R. Hartwell
          </div>
        </div>

        {/* Dismiss */}
        <div className="flex justify-end">
          <button
            onClick={handleDismiss}
            className="btn-primary text-data px-6 py-2"
          >
            Understood.
          </button>
        </div>
      </motion.div>
    </div>
  )
}
