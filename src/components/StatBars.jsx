import React from 'react'

const COLOURS = {
  ret: 'bg-profit',
  risk: 'bg-blue-400',
  decision: 'bg-gold',
  knowledge: 'bg-purple-400'
}
const LABELS = {
  ret: 'Return',
  risk: 'Risk',
  decision: 'Decision',
  knowledge: 'Knowledge'
}

export default function StatBars({ stats, max = { ret: 110, risk: 100, decision: 100, knowledge: 600 } }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {Object.keys(LABELS).map(k => {
        const value = stats[k] ?? 0
        const m = max[k] || 100
        const pct = Math.max(0, Math.min(100, (value / m) * 100))
        return (
          <div key={k} className="flex flex-col gap-1">
            <div className="flex justify-between text-micro text-text-secondary uppercase tracking-wider">
              <span>{LABELS[k]}</span>
              <span className="mono text-text-primary">{Math.round(value)}</span>
            </div>
            <div className="stat-bar">
              <div className={`h-full ${COLOURS[k]}`} style={{ width: pct + '%' }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}
