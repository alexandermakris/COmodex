// Career timeline. Vertical list of milestones: promotions, big trades,
// permanent consequences (career-defining events). Rendered in the sidebar
// of the Journal / Stats page and also on a dedicated tab if wired.

import React from 'react'
import { useStore } from '../state/store.jsx'
import { CITIES } from '../data/cities.js'

const KIND_META = {
  promotion: { dot: '#C8A84B', label: 'PROMOTION' },
  big_win:   { dot: '#48BB78', label: 'BIG WIN'  },
  big_loss:  { dot: '#FC8181', label: 'BIG LOSS' },
  compliance:{ dot: '#FC8181', label: 'COMPLIANCE' },
  milestone: { dot: '#F6AD55', label: 'MILESTONE' }
}

export default function CareerTimeline({ compact = false }) {
  const { state } = useStore()
  const timeline = state.careerTimeline || []
  // Also synthesise entries from permanent consequences
  const fromCons = (state.consequenceLog || [])
    .filter(c => c.permanent && !timeline.some(t => t.day === c.day && t.text === c.text))
    .map(c => ({
      day: c.day,
      kind: c.kind === 'rank_up' ? 'promotion'
         : c.kind === 'compliance' ? 'compliance'
         : c.kind === 'trade_win' ? 'big_win'
         : c.kind === 'trade_loss' ? 'big_loss'
         : 'milestone',
      text: c.text
    }))
  const all = [...timeline, ...fromCons].sort((a, b) => b.day - a.day)
  if (all.length === 0) {
    return (
      <div className="card p-4">
        <div className="text-text-secondary text-micro uppercase tracking-wider mb-2">Career Timeline</div>
        <div className="text-data text-text-secondary">No milestones yet. Every trade is a line in the story.</div>
      </div>
    )
  }
  const visible = compact ? all.slice(0, 5) : all
  return (
    <div className="card p-4">
      <div className="text-text-secondary text-micro uppercase tracking-wider mb-3">Career Timeline</div>
      <ol className="space-y-3 relative">
        <div className="absolute left-[5px] top-1 bottom-1 w-px bg-border" aria-hidden="true" />
        {visible.map((e, i) => {
          const meta = KIND_META[e.kind] || KIND_META.milestone
          return (
            <li key={i} className="relative pl-6">
              <span className="absolute left-0 top-1 w-3 h-3 rounded-full" style={{ background: meta.dot, boxShadow: `0 0 6px ${meta.dot}` }} />
              <div className="text-micro text-text-secondary mono">Day {e.day} · {meta.label}</div>
              <div className="text-data text-text-primary leading-snug">{e.text}</div>
            </li>
          )
        })}
      </ol>
      {compact && all.length > 5 && <div className="text-micro text-text-secondary mt-2">+ {all.length - 5} earlier entries</div>}
    </div>
  )
}
