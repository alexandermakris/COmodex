// YearEndBonus — Full-screen blocking card shown when state.yearEndBonus is non-null.
// MD delivers the annual bonus result with grade, multiplier, and a personal note.

import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { fmtUSD } from '../utils/format.js'

const GRADE_STYLES = {
  Exceptional:        { text: 'text-gold',           border: 'border-gold' },
  Strong:             { text: 'text-profit',          border: 'border-profit' },
  'Meets Expectations': { text: 'text-text-secondary', border: 'border-border' },
  Below:              { text: 'text-loss',            border: 'border-loss' },
}

export default function YearEndBonus() {
  const { state, dispatch } = useStore()
  const bonus = state.yearEndBonus

  if (!bonus) return null

  const { yearNumber, bonusAmount, multiplier, grade, message, salary } = bonus
  const gradeStyle = GRADE_STYLES[grade] ?? GRADE_STYLES['Meets Expectations']

  const collect = () => dispatch({ type: 'COLLECT_YEAR_END_BONUS' })

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center px-4">
      <motion.div
        initial={{ scale: 0.88, opacity: 0, y: 24 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="card w-full max-w-lg p-8 space-y-6"
        style={{ boxShadow: '0 0 60px rgba(238,183,101,0.18)' }}
      >
        {/* Header */}
        <div className="text-center space-y-1">
          <div className="text-micro mono uppercase tracking-[0.3em] text-text-secondary">
            Year {yearNumber} Performance
          </div>
          <div className="text-h font-semibold text-text-primary mt-1">
            Year {yearNumber} Bonus
          </div>
        </div>

        {/* Bonus amount */}
        <div className="text-center space-y-2">
          <div className="text-cinema font-bold text-gold leading-none">
            {fmtUSD(bonusAmount, { decimals: 0 })}
          </div>

          {/* Multiplier chip */}
          <div className="inline-flex items-center gap-1.5 bg-bg-secondary border border-border rounded-full px-3 py-1">
            <span className="text-micro mono text-text-secondary">multiplier</span>
            <span className="text-data font-semibold text-text-primary mono">{multiplier}× salary</span>
          </div>
        </div>

        {/* Grade badge */}
        <div className="flex justify-center">
          <div
            className={`border rounded px-4 py-1.5 text-data font-semibold tracking-wide ${gradeStyle.text} ${gradeStyle.border}`}
          >
            {grade}
          </div>
        </div>

        {/* MD message */}
        {message && (
          <div className="bg-bg-secondary border border-border rounded-lg p-4">
            <p className="text-data italic text-text-secondary leading-relaxed">
              "{message}"
            </p>
          </div>
        )}

        {/* Base salary reference */}
        <div className="text-micro text-text-secondary text-center">
          Base salary: {fmtUSD(salary, { decimals: 0 })}
        </div>

        {/* Collect button */}
        <button onClick={collect} className="btn-primary w-full">
          Collect Bonus
        </button>
      </motion.div>
    </div>
  )
}
