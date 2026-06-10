// StalenessAlert — warns the player about positions they've been holding too long.
// Stale = 10+ days open (non-option). Thesis check = 5–9 days open (non-option).
// Returns null if nothing to flag.

import React from 'react'
import { useStore } from '../state/store.jsx'

const COMMODITY_LABELS = {
  CRUDE: 'Crude',
  NATGAS: 'NatGas',
  GOLD: 'Gold',
  COPPER: 'Copper',
  WHEAT: 'Wheat',
}

function label(commodityId) {
  return COMMODITY_LABELS[commodityId] ?? commodityId
}

export default function StalenessAlert() {
  const { state } = useStore()
  const { positions, dayIndex } = state

  if (!positions || positions.length === 0) return null

  const nonOptions = positions.filter(p => p.type !== 'option')

  const stale = nonOptions.filter(p => (dayIndex - p.entryDay) >= 10)
  const thesisCheck = nonOptions.filter(p => {
    const age = dayIndex - p.entryDay
    return age >= 5 && age < 10
  })

  if (stale.length === 0 && thesisCheck.length === 0) return null

  return (
    <div className="card p-3 space-y-2">
      <div className="text-micro uppercase tracking-widest text-text-secondary font-semibold">
        Position Review
      </div>

      {/* Stale positions — 10+ days */}
      {stale.length > 0 && (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <span className="bg-[#ED893622] text-[#ED8936] text-micro px-1.5 py-0.5 rounded">
              ⏱ Stale Positions
            </span>
          </div>
          <div className="space-y-0.5">
            {stale.map((pos, i) => {
              const age = dayIndex - pos.entryDay
              return (
                <div key={pos.id ?? i} className="text-micro text-text-secondary">
                  {label(pos.commodityId)}{' '}
                  <span className={pos.direction === 'long' ? 'text-[#68D391]' : 'text-[#FC8181]'}>
                    {pos.direction}
                  </span>
                  {' '}— {age} days open
                </div>
              )
            })}
          </div>
          <div className="text-micro text-[#ED8936]">
            Review your thesis or consider closing.
          </div>
        </div>
      )}

      {/* Thesis check — 5–9 days */}
      {thesisCheck.length > 0 && (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <span className="bg-[#F6E05E22] text-[#F6E05E] text-micro px-1.5 py-0.5 rounded">
              📋 Thesis Check
            </span>
          </div>
          <div className="space-y-0.5">
            {thesisCheck.map((pos, i) => {
              const age = dayIndex - pos.entryDay
              return (
                <div key={pos.id ?? i} className="text-micro text-text-secondary">
                  {label(pos.commodityId)} — {age} days, check your reasoning
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
