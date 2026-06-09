// Economic Surprise Alert — shows when a data release has just moved the market.
// Appears in the right sidebar and auto-dismisses after the day advances.

import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'

export default function EconomicSurpriseAlert() {
  const { state } = useStore()
  const [dismissed, setDismissed] = useState(null)

  const surprise = state.lastEconomicSurprise
  const weather  = state.lastWeatherEvent

  // Show both surprise and weather in one panel if both exist today
  const todayDay = state.dayIndex ?? 0

  const showSurprise = surprise && surprise.dayIndex >= todayDay - 1 && dismissed !== surprise.id
  const showWeather  = weather  && weather.dayIndex  >= todayDay - 1 && dismissed !== weather.id

  if (!showSurprise && !showWeather) return null

  return (
    <div className="card p-4 space-y-3">
      {showSurprise && (
        <div>
          <div className="flex items-center justify-between mb-1">
            <div
              className="text-micro uppercase tracking-widest font-semibold"
              style={{ color: surprise.beat ? '#1F7A43' : '#BE3A2B' }}
            >
              📊 {surprise.title}
            </div>
            <button
              className="text-micro text-text-secondary hover:text-text-primary"
              onClick={() => setDismissed(surprise.id)}
            >
              ×
            </button>
          </div>
          <p className="text-micro text-text-secondary leading-relaxed">{surprise.narrative}</p>
          <div className="text-micro mono text-text-secondary mt-1">{surprise.release}</div>
        </div>
      )}

      {showWeather && (
        <div className={showSurprise ? 'border-t border-border pt-3' : ''}>
          <div className="flex items-center justify-between mb-1">
            <div className="text-micro uppercase tracking-widest font-semibold text-gold">
              🌩 {weather.title}
            </div>
            <button
              className="text-micro text-text-secondary hover:text-text-primary"
              onClick={() => setDismissed(weather.id)}
            >
              ×
            </button>
          </div>
          <p className="text-micro text-text-secondary leading-relaxed">{weather.narrative}</p>
        </div>
      )}
    </div>
  )
}
