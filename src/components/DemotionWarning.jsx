// Demotion warning — shown when stats have been below the current rank floor
// for 30+ consecutive days. A gentle warning that performance review is coming.

import React from 'react'
import { useStore } from '../state/store.jsx'
import { rankById } from '../engine/ranks.js'

export default function DemotionWarning() {
  const { state } = useStore()
  const days = state.demotionWarningDays ?? 0

  if (days < 30) return null
  if (state.rank === 'intern') return null

  const rank = rankById(state.rank)
  const urgency = days >= 60 ? 'critical' : days >= 45 ? 'high' : 'moderate'

  const messages = {
    moderate: 'Your stats are dipping below the floor for your rank. The MD is watching.',
    high: 'Performance review threshold approaching. Regain form or face reassignment.',
    critical: 'You are significantly below rank minimum. A demotion review has been flagged.',
  }

  const colours = {
    moderate: '#F6AD55',
    high: '#FC8181',
    critical: '#FC8181',
  }

  return (
    <div
      className="card p-3"
      style={{ borderColor: colours[urgency] + '66' }}
    >
      <div
        className="text-micro uppercase tracking-widest font-semibold mb-1"
        style={{ color: colours[urgency] }}
      >
        {urgency === 'critical' ? '⚠ Demotion Review' : '⚠ Performance Warning'}
      </div>
      <p className="text-micro text-text-secondary">{messages[urgency]}</p>
      <div className="flex justify-between items-center mt-2">
        <span className="text-micro text-text-secondary mono">{days}d below floor</span>
        <span className="text-micro" style={{ color: colours[urgency] }}>
          Rank: {rank?.label}
        </span>
      </div>
    </div>
  )
}
