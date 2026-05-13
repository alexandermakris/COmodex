// DayTimeline — compact single-row phase indicator.
// Shows which phase of the trading day you're in as small dots + labels.
// Deliberately minimal — the TimeControlBar carries all the heavy UI.

import React from 'react'

const PHASES = [
  { id: 'pre',       label: 'Open',    icon: '🌅' },
  { id: 'brief',     label: 'Brief',   icon: '📋' },
  { id: 'situation', label: 'Desk',    icon: '⚡' },
  { id: 'event',     label: 'News',    icon: '📰' },
  { id: 'trading',   label: 'Trade',   icon: '📈' },
  { id: 'eod',       label: 'Close',   icon: '🔔' },
]

const PHASE_MAP = {
  weekly: 'pre', brief: 'brief', situation: 'situation',
  event: 'event', trading: 'trading', eod: 'eod',
}

export default function DayTimeline({ phase }) {
  const activeId = PHASE_MAP[phase] || 'brief'
  const activeIdx = PHASES.findIndex(p => p.id === activeId)

  return (
    <div className="bg-bg-secondary border-b border-border px-3 py-1.5">
      <div className="max-w-[1600px] mx-auto flex items-center justify-center gap-0">
        {PHASES.map((p, i) => {
          const isPast   = i < activeIdx
          const isActive = i === activeIdx
          return (
            <React.Fragment key={p.id}>
              {i > 0 && (
                <div className={`w-6 h-px flex-shrink-0 ${isPast ? 'bg-gold/50' : 'bg-border'}`} />
              )}
              <div className="flex items-center gap-1 flex-shrink-0">
                <div className={`
                  w-5 h-5 rounded-full flex items-center justify-center text-[10px] transition-all
                  ${isActive  ? 'bg-gold text-bg-primary shadow-[0_0_8px_rgba(200,168,75,0.4)]'
                  : isPast    ? 'bg-gold/25 text-gold'
                              : 'bg-bg-primary border border-border text-text-secondary/50'}
                `}>
                  {isPast ? '✓' : p.icon}
                </div>
                <span className={`text-[10px] hidden sm:inline ${isActive ? 'text-gold font-medium' : 'text-text-secondary/60'}`}>
                  {p.label}
                </span>
              </div>
            </React.Fragment>
          )
        })}
      </div>
    </div>
  )
}
