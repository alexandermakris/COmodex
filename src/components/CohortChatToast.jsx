// CohortChatToast.jsx — Career 50 #1: cohort flash messages.
//
// Listens for state.cohortChatter (single transient message) and shows
// it as a 4-second toast in the lower-left corner. Fires when a
// cohort member reacts to a player trade close. Dismisses on tap or
// auto-dismisses after the timeout.

import React, { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'

const PERSONALITY_COLOUR = {
  steady: '#63B3ED',
  cowboy: '#FC8181',
  contrarian: '#9F7AEA',
  trend: '#48BB78',
  erratic: '#A6A5A9',
}

export default function CohortChatToast() {
  const { state, dispatch } = useStore()
  const msg = state.cohortChatter
  const timerRef = useRef(null)

  useEffect(() => {
    if (!msg) return
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => dispatch({ type: 'CLEAR_COHORT_CHATTER' }), 4500)
    return () => { if (timerRef.current) clearTimeout(timerRef.current) }
  }, [msg?.id])

  const accent = msg ? (PERSONALITY_COLOUR[msg.speakerPersonality] || '#A6A5A9') : '#A6A5A9'

  return (
    <div className="fixed left-4 bottom-24 z-40 pointer-events-none" style={{ maxWidth: 320 }}>
      <AnimatePresence>
        {msg && (
          <motion.button
            key={msg.id}
            initial={{ opacity: 0, x: -12, y: 8 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ type: 'spring', stiffness: 280, damping: 26 }}
            onClick={() => dispatch({ type: 'CLEAR_COHORT_CHATTER' })}
            className="pointer-events-auto px-4 py-3 rounded-2xl text-left"
            style={{
              background: '#071017',
              border: `1px solid ${accent}55`,
              boxShadow: `0 12px 32px -16px rgba(0,0,0,0.6)`,
            }}
          >
            <div
              className="mb-1 text-[10px]"
              style={{
                color: accent,
                fontFamily: 'JetBrains Mono, monospace',
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                fontWeight: 700,
              }}
            >
              {msg.speakerName}
            </div>
            <div style={{ color: '#FCFBFA', fontFamily: 'Playfair Display, serif', fontSize: 14, lineHeight: 1.35, fontStyle: 'italic' }}>
              "{msg.text}"
            </div>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}
