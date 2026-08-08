// Burnout & forced sabbatical screen.
// Triggered when energy stays below 20 for 5+ consecutive days.
// The player is signed off for 4 days. Trading suspended. Stats + energy restore.

import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'

const SABBATICAL_DAYS = 4

export default function SabbaticalScreen() {
  const { state, dispatch } = useStore()
  const sab = state.sabbatical
  if (!sab) return null

  const daysServed = state.dayIndex - sab.startDay
  const daysLeft = Math.max(0, SABBATICAL_DAYS - daysServed)
  const done = daysLeft === 0

  const [animDone, setAnimDone] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setAnimDone(true), 1400)
    return () => clearTimeout(t)
  }, [])

  const resume = () => {
    dispatch({ type: 'END_SABBATICAL' })
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-primary px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="card max-w-lg w-full p-10 space-y-6 text-center border-gold/20"
        style={{ boxShadow: '0 0 60px rgba(238,183,101,0.08)' }}
      >
        <div className="text-micro mono uppercase tracking-[0.4em] text-text-secondary">
          Mandatory Rest Period
        </div>

        <div className="text-cinema text-text-secondary opacity-40">◡‿◡</div>

        <div className="text-h font-semibold text-text-primary">
          {done ? 'Ready to return.' : 'You have been signed off.'}
        </div>

        <div className="text-body leading-relaxed text-text-secondary">
          {done
            ? 'The rest has cleared your head. Energy is restored. Your positions are intact. The desk is waiting.'
            : `HR has stepped in. You're off the desk for ${daysLeft} more day${daysLeft !== 1 ? 's' : ''}. No trading. No access to the book. The market will still be there.`
          }
        </div>

        {!done && (
          <div className="space-y-2">
            <div className="flex justify-between text-micro text-text-secondary">
              <span>Recovery progress</span>
              <span className="mono">{daysServed} / {SABBATICAL_DAYS} days</span>
            </div>
            <div className="stat-bar">
              <div
                className="h-full bg-gold rounded-full transition-all"
                style={{ width: `${(daysServed / SABBATICAL_DAYS) * 100}%`, opacity: 0.7 }}
              />
            </div>
            <div className="text-micro text-text-secondary mt-2 italic">
              Advance the day to serve your rest period.
            </div>
          </div>
        )}

        {done && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-data">
              <div className="bg-bg-secondary rounded-lg p-2 border border-border">
                <div className="text-micro text-text-secondary">Energy</div>
                <div className="mono text-profit">100%</div>
              </div>
              <div className="bg-bg-secondary rounded-lg p-2 border border-border">
                <div className="text-micro text-text-secondary">Wellbeing</div>
                <div className="mono text-profit">+{sab.wellbeingBonus || 8}</div>
              </div>
              <div className="bg-bg-secondary rounded-lg p-2 border border-border">
                <div className="text-micro text-text-secondary">Focus</div>
                <div className="mono text-profit">+{sab.focusBonus || 10}</div>
              </div>
            </div>
            <button onClick={resume} disabled={!animDone} className="btn-primary w-full disabled:opacity-50">
              Return to the desk →
            </button>
          </div>
        )}

        {!done && (
          <button
            onClick={() => dispatch({ type: 'STEP_MARKET' })}
            className="btn w-full text-text-secondary"
          >
            Advance a day →
          </button>
        )}
      </motion.div>
    </div>
  )
}
