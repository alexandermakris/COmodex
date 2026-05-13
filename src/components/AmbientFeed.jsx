// Ambient city feed. A small scrolling list of flavour lines from all
// 5 cities. The player's current city bubbles to the top and is tinted.

import React from 'react'
import { useStore } from '../state/store.jsx'
import { CITIES } from '../data/cities.js'

export default function AmbientFeed({ limit = 6 }) {
  const { state } = useStore()
  const all = state.ambientCityEvents || []
  // Sort: player-city first, then most recent
  const sorted = [...all].sort((a, b) => {
    if (a.cityId === state.cityId && b.cityId !== state.cityId) return -1
    if (b.cityId === state.cityId && a.cityId !== state.cityId) return 1
    return b.day - a.day
  })
  const visible = sorted.slice(0, limit)
  if (visible.length === 0) return null
  return (
    <div className="card p-4">
      <div className="text-text-secondary text-micro uppercase tracking-wider mb-2">Ambient</div>
      <div className="space-y-2">
        {visible.map((e, i) => {
          const c = CITIES[e.cityId]
          return (
            <div key={i} className="flex gap-2">
              <span className="w-1.5 h-1.5 rounded-full mt-2 flex-none" style={{ background: c?.tint || '#888' }} />
              <div className="min-w-0">
                <div className="text-micro text-text-secondary mono">{c?.name} · d{state.dayIndex - e.day}d</div>
                <div className="text-data text-text-primary leading-snug">{e.text}</div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
