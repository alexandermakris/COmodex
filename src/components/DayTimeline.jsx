// DayTimeline — compact single-row phase indicator.
// Shows which phase of the trading day you're in as small dots + labels.
// Deliberately minimal — the TimeControlBar carries all the heavy UI.

import React from 'react'

const Ico = ({ d }) => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
)

const PHASES = [
  { id: 'pre',       label: 'Open',    icon: <Ico d={<><circle cx="12" cy="14" r="4" /><path d="M12 4v2M4 14H2M22 14h-2M5.6 7.6 4.2 6.2M18.4 7.6l1.4-1.4" /></>} /> },
  { id: 'brief',     label: 'Brief',   icon: <Ico d={<><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h4" /></>} /> },
  { id: 'situation', label: 'Desk',    icon: <Ico d={<path d="M13 2 4 13h7l-2 9 9-11h-7z" />} /> },
  { id: 'event',     label: 'News',    icon: <Ico d={<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 9h6M7 13h6M16 9h1M16 13h1" /></>} /> },
  { id: 'trading',   label: 'Trade',   icon: <Ico d={<path d="M3 17 9 11l4 4 8-8M21 7v5M21 7h-5" />} /> },
  { id: 'eod',       label: 'Close',   icon: <Ico d={<><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M10 21a2 2 0 0 0 4 0" /></>} /> },
]

const PHASE_MAP = {
  weekly: 'pre', brief: 'brief', situation: 'situation',
  event: 'event', trading: 'trading', eod: 'eod',
}

export default function DayTimeline({ phase }) {
  const activeId = PHASE_MAP[phase] || 'brief'
  const activeIdx = PHASES.findIndex(p => p.id === activeId)

  return (
    <div className="bg-bg-secondary border-b border-[#181D22] px-3 py-1.5">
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
                  ${isActive  ? 'bg-gold text-bg-primary shadow-[0_0_8px_rgba(238,183,101,0.4)]'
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
