// Desk Rumour Mill — sidebar widget showing active rumours heard on the floor.
// Reads state.activeRumours, lets player dismiss individual items.

import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'

const COMMODITY_COLOURS = {
  CRUDE:  'text-amber-400',
  NATGAS: 'text-blue-400',
  GOLD:   'text-gold',
  COPPER: 'text-orange-400',
  WHEAT:  'text-yellow-500'
}

function reliabilityDots(truthRate) {
  if (truthRate < 0.45) return 1
  if (truthRate < 0.55) return 2
  return 3
}

function ReliabilityIndicator({ truthRate }) {
  const dots = reliabilityDots(truthRate)
  const filled   = '●'.repeat(dots)
  const unfilled = '○'.repeat(3 - dots)
  return (
    <span className="text-micro text-text-secondary">
      Source reliability: {filled}{unfilled}
    </span>
  )
}

function DirectionBadge({ direction }) {
  if (direction === 'bullish') {
    return <span className="text-micro text-profit font-medium">↑ Bullish</span>
  }
  if (direction === 'bearish') {
    return <span className="text-micro text-loss font-medium">↓ Bearish</span>
  }
  return <span className="text-micro text-text-secondary">→ Neutral</span>
}

export default function RumourMill() {
  const { state, dispatch } = useStore()
  const rumours = state.activeRumours || []

  if (rumours.length === 0) return null

  const highSocialCapital = state.socialCapital >= 70

  return (
    <div className="card p-3">
      <div className="text-micro uppercase tracking-wider text-text-secondary mb-3">
        Desk Rumours
      </div>

      <div className="space-y-0">
        {rumours.map((rumour, idx) => (
          <div key={rumour.id}>
            {idx > 0 && <div className="border-t border-border my-3" />}

            <div className="space-y-2">
              {/* Rumour text */}
              <p className="text-data text-text-primary leading-snug">
                "{rumour.text}"
              </p>

              {/* Meta row */}
              <div className="flex items-center gap-3 flex-wrap">
                {/* Commodity chip */}
                {rumour.commodity && (
                  <span className={`text-micro font-medium mono ${COMMODITY_COLOURS[rumour.commodity] || 'text-text-secondary'}`}>
                    {rumour.commodity}
                  </span>
                )}

                {/* Direction badge */}
                <DirectionBadge direction={rumour.direction} />

                {/* Reliability dots */}
                <ReliabilityIndicator truthRate={rumour.truthRate} />
              </div>

              {/* High social capital unlock */}
              {highSocialCapital && (
                <div className="text-micro text-gold">
                  High social capital: reliability confirmed —{' '}
                  <span className="mono">{Math.round(rumour.truthRate * 100)}% likely true</span>
                </div>
              )}

              {/* Dismiss */}
              <button
                onClick={() => dispatch({ type: 'DISMISS_RUMOUR', id: rumour.id })}
                className="text-micro text-text-secondary underline hover:text-text-primary transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
