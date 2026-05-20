// OnboardingArc.jsx — Meta F2: 7-day onboarding arc UI
// Surfaces a toast-style tooltip on each of the first 7 days played.

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_,
} from '../styles/tokens.js'
import { getStreak } from '../utils/dailyStreak.js'
import { nextStep, markSeen } from '../engine/onboardingArc.js'
import { sfx } from '../utils/sound.js'

export default function OnboardingArc() {
  const [step, setStep] = useState(null)

  useEffect(() => {
    const streak = getStreak()
    const next = nextStep(streak.current)
    if (next) {
      setTimeout(() => { setStep(next); sfx.modalSpring() }, 1500)
    }
  }, [])

  function dismiss() {
    if (step) markSeen(step.day)
    setStep(null)
  }

  return (
    <AnimatePresence>
      {step && (
        <motion.button
          onClick={dismiss}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ type: 'spring', stiffness: 280, damping: 26 }}
          className="fixed bottom-20 right-4 z-40 rounded-2xl px-5 py-4 text-left max-w-sm"
          style={{
            background: `linear-gradient(165deg, ${gold.faint} 0%, ${surface.raised} 80%)`,
            border: `1px solid ${gold.edge}`,
            boxShadow: '0 16px 40px -20px rgba(0,0,0,0.6)',
          }}
        >
          <div
            className="mb-1"
            style={{
              color: gold.warm,
              fontSize: 10,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
              fontWeight: 700,
            }}
          >
            {step.eyebrow}
          </div>
          <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 17, fontWeight: 500, marginBottom: 4 }}>
            {step.title}
          </div>
          <div style={{ color: ink.body, fontSize: 13, lineHeight: 1.45 }}>
            {step.body}
          </div>
          <div className="mt-3 text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Tap to dismiss
          </div>
        </motion.button>
      )}
    </AnimatePresence>
  )
}
