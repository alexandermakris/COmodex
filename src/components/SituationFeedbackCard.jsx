// Shown after a situation card choice is resolved.
// Props: { choice, effect, onDismiss }
// choice = the chosen option object (has .text and .effect)
// effect = { risk: 2, knowledge: 1 } etc.
// onDismiss = callback

import React from 'react'
import { motion } from 'framer-motion'

const STAT_LESSONS = {
  risk:      { icon: '🛡️', name: 'Risk Management',  lesson: 'Managing risk is what separates professionals from gamblers.' },
  decision:  { icon: '⚡', name: 'Decision Making',   lesson: 'Speed and conviction under pressure define great traders.' },
  knowledge: { icon: '📚', name: 'Market Knowledge',  lesson: 'The more you know, the more edge you have.' },
  pnl:       { icon: '💰', name: 'P&L',               lesson: 'Every decision has a direct cost or benefit.' },
}

export default function SituationFeedbackCard({ choice, effect, onDismiss }) {
  const entries = Object.entries(effect || {}).filter(([k]) => STAT_LESSONS[k])
  if (!entries.length) { onDismiss?.(); return null }

  const biggest = entries.sort((a,b) => Math.abs(b[1]) - Math.abs(a[1]))[0]
  const meta = STAT_LESSONS[biggest[0]] || STAT_LESSONS.knowledge
  const delta = biggest[1]
  const positive = delta > 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
      className="card border border-border p-4 space-y-3"
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-text-secondary uppercase tracking-wider mono">Outcome</span>
        <button onClick={onDismiss} className="text-text-secondary hover:text-text-primary text-sm">✕</button>
      </div>

      {/* Stat change pills */}
      <div className="flex flex-wrap gap-2">
        {entries.map(([stat, val]) => {
          const m = STAT_LESSONS[stat]
          if (!m) return null
          const pos = val > 0
          return (
            <div key={stat} className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-semibold
              ${pos ? 'bg-green-500/15 text-green-400' : 'bg-red-500/15 text-red-400'}`}>
              <span>{m.icon}</span>
              <span>{m.name}</span>
              <span>{pos ? '+' : ''}{val}</span>
            </div>
          )
        })}
      </div>

      {/* Trading lesson */}
      <div className={`text-xs leading-relaxed px-3 py-2 rounded-lg border-l-2
        ${positive ? 'border-green-500/50 bg-green-500/5 text-green-300' : 'border-yellow-500/50 bg-yellow-500/5 text-yellow-300'}`}>
        <span className="font-semibold">{meta.icon} Trading lesson: </span>
        {meta.lesson}
      </div>

      <button
        onClick={onDismiss}
        className="w-full py-2 text-sm text-text-secondary hover:text-text-primary border border-border rounded-lg transition-colors"
      >
        Got it →
      </button>
    </motion.div>
  )
}
