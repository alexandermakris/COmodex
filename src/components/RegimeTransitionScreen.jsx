// RegimeTransitionScreen — full-screen dramatic overlay shown when the market
// regime has just shifted. Dispatches DISMISS_REGIME_TRANSITION when acknowledged.

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'

function bgGradient(direction) {
  if (direction === 'up') {
    return 'radial-gradient(ellipse at center, #052e16 0%, #0a0f0a 100%)'
  }
  if (direction === 'down') {
    return 'radial-gradient(ellipse at center, #2d0a0a 0%, #0f0a0a 100%)'
  }
  return 'radial-gradient(ellipse at center, #EBE0C6 0%, #0a0a0f 100%)'
}

function arrowClass(direction) {
  if (direction === 'up') return 'text-profit'
  if (direction === 'down') return 'text-loss'
  return 'text-gold'
}

function arrowGlyph(direction) {
  if (direction === 'up') return '↑'
  if (direction === 'down') return '↓'
  return '→'
}

export default function RegimeTransitionScreen() {
  const { state, dispatch } = useStore()
  const transition = state.pendingRegimeTransition

  if (!transition) return null

  const { from, to, direction, headline, implication } = transition

  return (
    <AnimatePresence>
      <motion.div
        key="regime-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.35 }}
        className="fixed inset-0 z-50 flex items-center justify-center px-4"
        style={{ background: bgGradient(direction) }}
      >
        {/* Central card */}
        <motion.div
          initial={{ scale: 0.85, y: 40, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.92, y: 20, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26, delay: 0.1 }}
          className="card p-8 max-w-lg w-full border-border space-y-5"
          style={{ background: 'rgba(10,10,15,0.92)', backdropFilter: 'blur(12px)' }}
        >
          {/* Label */}
          <div className="text-micro uppercase tracking-[0.5em] text-text-secondary text-center">
            Market Regime Shift
          </div>

          {/* Animated divider */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.55, delay: 0.3, ease: 'easeOut' }}
            className="h-px bg-border origin-center"
          />

          {/* Transition names */}
          <div className="text-center space-y-1">
            <div className="text-cinema font-bold text-text-primary leading-tight flex items-center justify-center gap-3 flex-wrap">
              <span className="animate-pulse">{from}</span>
              <span className={`text-cinema font-bold ${arrowClass(direction)}`}>
                {arrowGlyph(direction)}
              </span>
              <span className="animate-pulse">{to}</span>
            </div>
          </div>

          {/* Divider */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.4, delay: 0.5, ease: 'easeOut' }}
            className="h-px bg-border origin-center"
          />

          {/* Headline */}
          <div className="text-h italic text-text-primary text-center leading-snug">
            "{headline}"
          </div>

          {/* Implication block */}
          <div className="space-y-1.5">
            <div className="text-micro uppercase tracking-widest text-text-secondary">
              What this means for your desk:
            </div>
            <p className="text-data text-text-secondary leading-relaxed">
              {implication}
            </p>
          </div>

          {/* Acknowledge button */}
          <motion.button
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65 }}
            className="btn btn-primary w-full mt-2"
            onClick={() => dispatch({ type: 'DISMISS_REGIME_TRANSITION' })}
          >
            Acknowledge — return to desk
          </motion.button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
