// FactionPanel.jsx — Compact card showing the player's faction alignment.
// factionScore: -100 (pure flow) to +100 (pure macro), default 0.
// Returns null if factionScore is not yet initialized.

import React from 'react'
import { useStore } from '../state/store.jsx'

const FACTION_CONFIG = {
  macro: {
    label:  'Macro Desk',
    color:  '#63B3ED',
    bonus:  '+5% decision stat growth',
    desc:   'Patient, thesis-driven. Rewards long conviction.',
  },
  flow: {
    label:  'Flow Desk',
    color:  '#F6AD55',
    bonus:  '+5% knowledge stat growth',
    desc:   'Active, opportunistic. Rewards trading frequency.',
  },
  undecided: {
    label:  'Finding Your Style',
    color:  '#586A5B',
    bonus:  'No bonuses yet',
    desc:   'Your style is not yet established.',
  },
}

export default function FactionPanel() {
  const { state } = useStore()

  // Not yet initialized
  if (state.factionScore == null) return null

  const faction    = state.faction ?? 'undecided'
  const score      = state.factionScore ?? 0
  const dayIndex   = state.dayIndex ?? 0
  const config     = FACTION_CONFIG[faction] ?? FACTION_CONFIG.undecided

  // Normalize score from [-100, 100] → [0%, 100%] for progress bar
  // Left = Flow (-100), Right = Macro (+100)
  const barPct = Math.round(((score + 100) / 200) * 100)

  // Undecided discovery copy
  let discoveryText
  if (faction === 'undecided') {
    discoveryText = dayIndex > 30
      ? 'Your style is emerging…'
      : 'Keep trading to discover your faction.'
  }

  return (
    <div className="card p-3 space-y-3">
      {/* Header row */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-micro uppercase tracking-widest text-text-secondary font-semibold">
          Desk Faction
        </span>
        <span
          className="text-micro font-semibold px-2 py-0.5 rounded"
          style={{
            color:           config.color,
            backgroundColor: config.color + '22',
            border:          `1px solid ${config.color}44`,
          }}
        >
          {config.label}
        </span>
      </div>

      {/* Progress bar: Flow ← ——— → Macro */}
      <div className="space-y-1">
        <div className="flex justify-between text-micro text-text-secondary">
          <span style={{ color: FACTION_CONFIG.flow.color }}>Flow</span>
          <span style={{ color: FACTION_CONFIG.macro.color }}>Macro</span>
        </div>
        <div className="h-2 rounded-full bg-bg-secondary overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width:           `${barPct}%`,
              backgroundColor: config.color,
            }}
          />
        </div>
        <div className="text-micro text-text-secondary text-right mono">
          {score > 0 ? '+' : ''}{score}
        </div>
      </div>

      {/* Current bonus */}
      <div className="bg-bg-secondary border border-border rounded-lg px-3 py-2 space-y-0.5">
        <div className="text-micro text-text-secondary uppercase tracking-wider">Active Bonus</div>
        <div
          className="text-micro font-semibold"
          style={{ color: config.color }}
        >
          {config.bonus}
        </div>
        <div className="text-micro text-text-secondary">{config.desc}</div>
      </div>

      {/* Footer copy */}
      {faction === 'undecided' ? (
        <div className="text-micro text-text-secondary italic">{discoveryText}</div>
      ) : (
        <div className="text-micro text-text-secondary">
          Score shifts based on your trading style.
        </div>
      )}
    </div>
  )
}
