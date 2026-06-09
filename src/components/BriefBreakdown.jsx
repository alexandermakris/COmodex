import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { interpretBrief } from '../engine/briefInterpreter.js'

export default function BriefBreakdown() {
  const { state } = useStore()
  const [open, setOpen] = useState(false)

  const insights = interpretBrief(state)

  return (
    <div className="mt-3">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 text-data text-[#A07D18] hover:text-gold transition-colors"
      >
        <span>🔍 Break it down</span>
        <span className="text-micro">{open ? '▴' : '▾'}</span>
      </button>

      {open && (
        <div className="mt-3 space-y-2">
          <div className="text-micro text-text-secondary uppercase tracking-wider mb-2">
            What this means for your book today
          </div>
          {insights.map((insight, i) => (
            <InsightCard key={i} insight={insight} />
          ))}
        </div>
      )}
    </div>
  )
}

function InsightCard({ insight }) {
  const colours = {
    signal:      { border: '#1F7A43', text: 'text-profit',         label: '▲ Signal' },
    warning:     { border: '#BE3A2B', text: 'text-loss',           label: '⚠ Watch' },
    opportunity: { border: '#A07D18', text: 'text-gold',           label: '◆ Opportunity' },
    context:     { border: '#4A5568', text: 'text-text-secondary', label: '· Context' }
  }
  const c = colours[insight.type] || colours.context

  return (
    <div className="bg-bg-secondary rounded-lg p-3 border-l-2" style={{ borderColor: c.border }}>
      <div className="flex items-center gap-2 mb-1">
        <span className={`text-micro font-semibold ${c.text}`}>{c.label}</span>
        <span className="text-data font-medium text-text-primary">{insight.title}</span>
      </div>
      <div className="text-data text-text-secondary leading-relaxed">{insight.text}</div>
    </div>
  )
}
