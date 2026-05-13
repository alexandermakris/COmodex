// Flashes a "+2 Risk ↑" badge when stats change.
// Usage: <StatGainToast gains={gains} />  where gains = [{ stat, delta }]
// Self-dismisses after 2s

import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const STAT_META = {
  risk:      { icon: '🛡️', colour: 'text-blue-400',   label: 'Risk' },
  decision:  { icon: '⚡', colour: 'text-yellow-400',  label: 'Decision' },
  knowledge: { icon: '📚', colour: 'text-purple-400',  label: 'Knowledge' },
  pnl:       { icon: '💰', colour: 'text-green-400',   label: 'P&L' },
}

export default function StatGainToast({ gains }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!gains || !gains.length) return
    setVisible(true)
    const t = setTimeout(() => setVisible(false), 2000)
    return () => clearTimeout(t)
  }, [gains])

  const items = (gains || []).filter(g => STAT_META[g.stat] && g.delta !== 0)
  if (!items.length) return null

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.9 }}
          className="fixed bottom-32 right-4 z-50 flex flex-col gap-1.5 pointer-events-none"
        >
          {items.map(({ stat, delta }) => {
            const m = STAT_META[stat]
            const pos = delta > 0
            return (
              <div key={stat} className={`flex items-center gap-2 px-3 py-1.5 rounded-full
                bg-bg-primary border shadow-lg text-xs font-semibold mono
                ${pos ? 'border-green-500/50 text-green-400' : 'border-red-500/50 text-red-400'}`}>
                <span>{m.icon}</span>
                <span>{pos ? '+' : ''}{delta} {m.label}</span>
                <span>{pos ? '↑' : '↓'}</span>
              </div>
            )
          })}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
