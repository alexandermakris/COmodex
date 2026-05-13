// Desk banter feed — F13
// Small sidebar card showing 1-2 live floor one-liners generated from rival
// performance, price moves, and variable state. Pure atmosphere.

import React, { useMemo } from 'react'
import { useStore } from '../state/store.jsx'
import { generateDeskBanter } from '../engine/deskBanter.js'

export default function DeskBanter() {
  const { state } = useStore()
  const lines = useMemo(() => {
    try { return generateDeskBanter(state) } catch { return [] }
  }, [state.dayIndex, state.rivals, state.positions?.length])

  if (!lines.length) return null

  return (
    <div className="card p-4">
      <div className="text-text-secondary text-micro uppercase tracking-wider mb-2">Floor</div>
      <div className="space-y-2">
        {lines.map((line, i) => (
          <div key={i} className="flex gap-2 items-start">
            <span className="text-text-secondary text-micro mt-0.5 flex-none">—</span>
            <div className="text-data text-text-primary leading-snug">{line}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
