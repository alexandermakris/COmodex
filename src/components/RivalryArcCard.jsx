// RivalryArcCard.jsx — Career 50 #3: formal rivalry arc UI.
// Visible only when state.activeRivalryArc is set.

import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'

export default function RivalryArcCard() {
  const { state } = useStore()
  const arc = state.activeRivalryArc
  if (!arc) return null
  const today = state.dayIndex || 0
  const daysLeft = Math.max(0, (arc.startedDay + arc.durationDays) - today)
  if (daysLeft <= 0) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{ background: 'rgba(252,129,129,0.10)', border: '1px solid rgba(252,129,129,0.45)' }}
    >
      <div className="px-3 py-2.5" style={{ borderBottom: '1px solid rgba(252,129,129,0.30)' }}>
        <div className="flex items-baseline justify-between">
          <span style={{ color: '#BE3A2B', fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
            ⚔️ Rivalry of the quarter
          </span>
          <span className="text-[9px]" style={{ color: '#D9624F', fontFamily: 'JetBrains Mono, monospace' }}>
            {daysLeft}d left
          </span>
        </div>
      </div>
      <div className="px-3 py-3">
        <div className="text-[12px] italic" style={{ color: '#2E3C30', fontFamily: 'Playfair Display, serif', lineHeight: 1.5 }}>
          {arc.text}
        </div>
        <div className="mt-2 text-[10px]" style={{ color: '#D9624F', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          You vs {arc.rivalName} — settled at the next quarterly review.
        </div>
      </div>
    </motion.div>
  )
}
