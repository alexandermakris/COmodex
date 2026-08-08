// BurnoutWarning.jsx
// Career bible Feature 23 — Mental Health Texture.
//
// Surfaces BEFORE the forced sabbatical (engine kicks in at 5 consecutive
// low-energy days). At 3 days the player gets a structured choice — take
// a preemptive sabbatical, gear down for the week, or push through. The
// engine respects the choice via state.burnoutChoice.
//
// Existing forced-sabbatical flow (SabbaticalScreen) is unchanged.

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { sfx } from '../utils/sound.js'

export default function BurnoutWarning() {
  const { state, dispatch } = useStore()
  const [dismissed, setDismissed] = useState(false)

  const lowDays = state.lowEnergyDays || 0
  const wellbeing = state.wellbeing ?? 60
  const inSabbatical = !!state.sabbatical
  // Fire at 3 consecutive low-energy days (and not already in forced rest)
  const shouldShow =
    !inSabbatical &&
    !dismissed &&
    state.burnoutChoice == null &&
    (lowDays >= 3 || wellbeing <= 25) &&
    (state.daysPlayed || 0) > 8

  useEffect(() => { if (shouldShow) sfx.error() }, [shouldShow])
  if (!shouldShow) return null

  function choose(choice) {
    dispatch({ type: 'CHOOSE_BURNOUT_RESPONSE', choice })
    setDismissed(true)
  }

  function pushThrough() {
    // Just dismiss locally — engine will force the sabbatical at 5 days
    // if the player keeps running on fumes. This dispatch records the
    // choice so the warning doesn't re-pop tomorrow.
    dispatch({ type: 'CHOOSE_BURNOUT_RESPONSE', choice: 'push' })
    setDismissed(true)
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.3 }}
        className="border-l-4 rounded-lg overflow-hidden mb-3"
        style={{
          borderLeftColor: '#FC8181',
          background: 'linear-gradient(180deg, #1A1410 0%, #14110a 100%)',
          boxShadow: '0 2px 14px rgba(252,129,129,0.10)',
        }}
      >
        <div className="px-5 py-4">
          <div className="flex items-center gap-2 mb-3">
            <span
              className="inline-block w-2 h-2 rounded-full animate-pulse"
              style={{ background: '#FC8181' }}
            />
            <span
              style={{
                color: '#FEB2B2',
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.32em',
                textTransform: 'uppercase',
              }}
            >
              You are running low
            </span>
          </div>

          <div
            style={{
              color: '#FCFBFA',
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: 18,
              lineHeight: 1.4,
              fontStyle: 'italic',
              marginBottom: 14,
            }}
          >
            {lowDays >= 4
              ? '"You\'ve looked like you haven\'t slept all week," your colleague says quietly. "The MD has noticed too."'
              : '"You\'re thinner than I\'ve seen you," your mentor mentions, not making it a question. "Something to think about before Monday."'}
          </div>

          <div
            style={{
              color: '#D3D2D2',
              fontSize: 13,
              lineHeight: 1.5,
              marginBottom: 14,
            }}
          >
            {lowDays} consecutive day{lowDays === 1 ? '' : 's'} of low energy. The desk has seen this pattern before.
            One more day at this pace and HR will step in. Or you can choose.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              onClick={() => choose('sabbatical')}
              className="rounded-lg px-3 py-2.5 text-left transition-colors"
              style={{
                background: 'rgba(72,187,120,0.10)',
                border: '1px solid rgba(72,187,120,0.30)',
              }}
            >
              <div style={{ color: '#48BB78', fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 4 }}>
                Take a sabbatical
              </div>
              <div style={{ color: '#D3D2D2', fontSize: 12, lineHeight: 1.4 }}>
                4 days off, on your terms. Energy + wellbeing restore.
              </div>
            </button>
            <button
              onClick={() => choose('gear_down')}
              className="rounded-lg px-3 py-2.5 text-left transition-colors"
              style={{
                background: 'rgba(238,183,101,0.10)',
                border: '1px solid rgba(238,183,101,0.30)',
              }}
            >
              <div style={{ color: '#EEB765', fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 4 }}>
                Gear down this week
              </div>
              <div style={{ color: '#D3D2D2', fontSize: 12, lineHeight: 1.4 }}>
                Trade smaller. Slower energy bleed. No forced rest.
              </div>
            </button>
            <button
              onClick={pushThrough}
              className="rounded-lg px-3 py-2.5 text-left transition-colors"
              style={{
                background: 'rgba(252,129,129,0.10)',
                border: '1px solid rgba(252,129,129,0.30)',
              }}
            >
              <div style={{ color: '#FC8181', fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 4 }}>
                Push through
              </div>
              <div style={{ color: '#D3D2D2', fontSize: 12, lineHeight: 1.4 }}>
                Carry on. HR may step in at 5 days. You know yourself.
              </div>
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
