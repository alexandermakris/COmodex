import React from 'react'
import { useStore } from '../state/store.jsx'

const COMMODITIES = ['CRUDE', 'NATGAS', 'GOLD', 'COPPER', 'WHEAT']
const COMMODITY_LABELS = { CRUDE: 'Crude', NATGAS: 'NatGas', GOLD: 'Gold', COPPER: 'Copper', WHEAT: 'Wheat' }
const COMMODITY_ICONS = { CRUDE: '🛢️', NATGAS: '🔥', GOLD: '🥇', COPPER: '🔩', WHEAT: '🌾' }

function buildTimeline(closedTrades, positions, dayIndex, days = 30) {
  const startDay = Math.max(0, dayIndex - days)
  // Build a map: commodityId -> { [day]: 'long' | 'short' | 'flat' }
  const timeline = {}
  COMMODITIES.forEach(c => {
    timeline[c] = {}
    for (let d = startDay; d <= dayIndex; d++) timeline[c][d] = 'flat'
  })

  // Fill from closed trades
  ;(closedTrades || []).forEach(t => {
    if (!t.commodityId) return
    const entry = t.entryDay ?? t.openDay ?? (dayIndex - (t.holdDays || 1))
    const exit = t.exitDay ?? t.closeDay ?? dayIndex
    for (let d = Math.max(entry, startDay); d <= Math.min(exit, dayIndex); d++) {
      if (timeline[t.commodityId]) timeline[t.commodityId][d] = t.direction || 'long'
    }
  })

  // Fill from open positions (still running)
  ;(positions || []).forEach(p => {
    if (!p.commodityId) return
    const entry = p.entryDay ?? p.openDay ?? startDay
    for (let d = Math.max(entry, startDay); d <= dayIndex; d++) {
      if (timeline[p.commodityId]) timeline[p.commodityId][d] = p.direction || 'long'
    }
  })

  return { timeline, startDay, days: Array.from({ length: dayIndex - startDay + 1 }, (_, i) => startDay + i) }
}

export default function PortfolioTimeline() {
  const { state } = useStore()
  const { timeline, startDay, days } = buildTimeline(
    state.closedTrades,
    state.positions,
    state.dayIndex || 0
  )

  if ((state.closedTrades || []).length === 0 && (state.positions || []).length === 0) {
    return (
      <div className="p-4 max-w-3xl mx-auto">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Portfolio</div>
        <div className="text-h font-semibold mt-1 mb-6">Position Timeline</div>
        <div className="card p-8 text-center text-data text-text-secondary">
          No trade history yet. Open positions to start building your timeline.
        </div>
      </div>
    )
  }

  const priceHistory = state.history?.priceHistory || {}

  return (
    <div className="p-4 max-w-3xl mx-auto space-y-6">
      <div>
        <div className="text-text-secondary text-micro uppercase tracking-wider">Portfolio</div>
        <div className="text-h font-semibold mt-1">Position Timeline</div>
        <div className="text-data text-text-secondary mt-1">
          When you were long, short, or flat in each market over the last 30 days.
        </div>
      </div>

      {/* Legend */}
      <div className="flex gap-4 text-micro text-text-secondary">
        {[['Long', '#48BB78'], ['Short', '#FC8181'], ['Flat', '#2D3748']].map(([l, c]) => (
          <div key={l} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: c }} />
            <span>{l}</span>
          </div>
        ))}
      </div>

      {/* Timeline grid */}
      <div className="space-y-4 overflow-x-auto">
        {COMMODITIES.filter(c => {
          const positions = Object.values(timeline[c] || {})
          return positions.some(p => p !== 'flat')
        }).map(commodityId => {
          const daySlots = days
          const ph = (priceHistory[commodityId] || [])
          // Price direction per day (simplified: compare to previous)
          return (
            <div key={commodityId} className="space-y-1">
              <div className="flex items-center gap-2 text-data">
                <span>{COMMODITY_ICONS[commodityId]}</span>
                <span className="font-semibold">{COMMODITY_LABELS[commodityId]}</span>
              </div>
              {/* Position bar */}
              <div className="flex gap-0.5 h-6">
                {daySlots.map(day => {
                  const pos = timeline[commodityId][day] || 'flat'
                  const bgColor = pos === 'long' ? '#48BB78' : pos === 'short' ? '#FC8181' : '#2D3748'
                  return (
                    <div
                      key={day}
                      className="flex-1 rounded-sm transition-all"
                      style={{ backgroundColor: bgColor, opacity: pos === 'flat' ? 0.3 : 0.8 }}
                      title={`Day ${day}: ${pos}`}
                    />
                  )
                })}
              </div>
              {/* Day labels (sparse) */}
              <div className="flex justify-between text-micro text-text-secondary opacity-50">
                <span>Day {daySlots[0]}</span>
                <span>Day {daySlots[daySlots.length - 1]}</span>
              </div>
            </div>
          )
        })}
      </div>

      <div className="card p-4 bg-bg-secondary">
        <div className="text-micro uppercase tracking-wider text-text-secondary mb-2">How to use this view</div>
        <p className="text-data text-text-secondary leading-relaxed">
          Look for patterns: Are you holding losing positions longer than winning ones? Do you exit too quickly and miss the continuation?
          Are you concentrated in one commodity for extended periods? This view makes invisible habits visible.
        </p>
      </div>
    </div>
  )
}
