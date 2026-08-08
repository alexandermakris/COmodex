// Breaking news flash — F3
// Full-screen dramatic overlay that fires before extreme/major events hit the
// EventCard. Red pulsing border, large headline, fades after 2.5s into the
// standard event card flow (or player can skip immediately).

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function BreakingNews({ event, onDismiss }) {
  const [visible, setVisible] = useState(true)
  const isExtreme = event?.category === 'extreme'

  // Auto-dismiss after 3s so it doesn't block players who look away
  useEffect(() => {
    if (!visible) return
    const t = setTimeout(() => {
      setVisible(false)
      setTimeout(onDismiss, 300)
    }, 3000)
    return () => clearTimeout(t)
  }, [visible])

  const handleSkip = () => {
    setVisible(false)
    setTimeout(onDismiss, 200)
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="breaking"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[60] flex items-center justify-center"
          style={{
            background: isExtreme
              ? 'radial-gradient(ellipse at center, rgba(252,129,129,0.18), rgba(10,14,26,0.97))'
              : 'radial-gradient(ellipse at center, rgba(238,183,101,0.15), rgba(10,14,26,0.97))'
          }}
        >
          {/* Pulsing border ring */}
          <motion.div
            animate={{ opacity: [0.4, 0.9, 0.4] }}
            transition={{ duration: 1.2, repeat: Infinity }}
            className="absolute inset-8 rounded-2xl border-2 pointer-events-none"
            style={{ borderColor: isExtreme ? '#FC8181' : '#EEB765' }}
          />

          <div className="text-center px-8 max-w-2xl">
            {/* Ticker label */}
            <motion.div
              initial={{ y: -10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="text-micro mono uppercase tracking-[0.5em] mb-4"
              style={{ color: isExtreme ? '#FC8181' : '#EEB765' }}>
              {isExtreme ? '⚠ Breaking — Emergency Bulletin' : '◉ Market Alert'}
            </motion.div>

            {/* Headline */}
            <motion.div
              initial={{ y: 15, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-cinema font-semibold text-text-primary leading-tight">
              {event?.title || 'Market Event'}
            </motion.div>

            {/* Sub-headline */}
            {event?.headline && (
              <motion.div
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="mt-4 text-body text-text-secondary leading-relaxed">
                {typeof event.headline === 'function' ? event.headline({}) : event.headline}
              </motion.div>
            )}

            {/* Dismiss */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="mt-8">
              <button onClick={handleSkip}
                className="text-micro text-text-secondary hover:text-text-primary mono uppercase tracking-wider transition-colors">
                React now →
              </button>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
