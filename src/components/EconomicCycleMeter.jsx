// EconomicCycleMeter — sidebar card showing a simulated macro economic cycle
// position derived from a slow sine wave on dayIndex, adjusted by risk sentiment.
// No dispatch needed — purely derived display.

import React from 'react'
import { useStore } from '../state/store.jsx'

// ─── Phase definitions ───────────────────────────────────────────────────────

const PHASES = [
  {
    label: 'Trough',
    min: 0,
    max: 20,
    colour: '#FC8181',
    insight: 'Energy and metals lagging. Contraction tail risks elevated.',
    overweight: ['Gold', 'Wheat'],
  },
  {
    label: 'Recovery',
    min: 20,
    max: 40,
    colour: '#F6AD55',
    insight: 'Demand recovery supports industrial metals and energy.',
    overweight: ['Copper', 'Oil'],
  },
  {
    label: 'Expansion',
    min: 40,
    max: 60,
    colour: '#68D391',
    insight: 'Broad commodity strength. Overweight cyclicals.',
    overweight: ['Copper', 'Nat Gas', 'Oil'],
  },
  {
    label: 'Peak',
    min: 60,
    max: 80,
    colour: '#F6E05E',
    insight: 'Supply tightens. Watch for vol spikes. Risk management key.',
    overweight: ['Gold', 'Wheat'],
  },
  {
    label: 'Contraction',
    min: 80,
    max: 100,
    colour: '#FC8181',
    insight: 'Safe haven flows. Agricultural defensives outperform.',
    overweight: ['Gold', 'Wheat', 'Coffee'],
  },
]

function getPhase(cyclePct) {
  for (const p of PHASES) {
    if (cyclePct < p.max) return p
  }
  return PHASES[PHASES.length - 1]
}

function computeCyclePct(dayIndex, equityRisk) {
  const raw = ((Math.sin((dayIndex / 180) * Math.PI) + 1) / 2) * 100
  let adjusted = raw
  if (equityRisk > 0.6) adjusted -= 15
  else if (equityRisk < 0.3) adjusted += 10
  return Math.max(0, Math.min(100, adjusted))
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function EconomicCycleMeter() {
  const { state } = useStore()

  const dayIndex   = state.dayIndex   ?? 365
  const variables  = state.variables  ?? {}
  // engine/variables.js has no `equity_risk`; derive the risk adjustment from the
  // real `risk` sentiment variable (-100..100, risk-on positive) inverted to a
  // 0..1 fear scale — same phantom-key remap applied in economicSurprises.js.
  const riskSentiment = variables.risk ?? 0
  const equityRisk = Math.max(0, Math.min(1, (100 - riskSentiment) / 200))

  const cyclePct = computeCyclePct(dayIndex, equityRisk)
  const phase    = getPhase(cyclePct)

  return (
    <div className="card p-4 space-y-3">
      {/* ── Header ── */}
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm font-semibold text-text-primary">Macro Cycle</div>
        <span
          className="chip text-xs font-semibold px-2 py-0.5 rounded"
          style={{ color: phase.colour, backgroundColor: phase.colour + '22' }}
        >
          {phase.label}
        </span>
      </div>

      {/* ── Track bar ── */}
      <div className="relative">
        {/* Rail */}
        <div className="w-full h-1.5 rounded-full bg-bg-secondary relative overflow-visible">
          {/* Coloured fill up to position */}
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-all duration-700"
            style={{ width: `${cyclePct}%`, backgroundColor: phase.colour, opacity: 0.55 }}
          />
          {/* Marker dot */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-bg-primary transition-all duration-700 shadow"
            style={{
              left: `clamp(6px, ${cyclePct}%, calc(100% - 6px))`,
              transform: 'translate(-50%, -50%)',
              backgroundColor: phase.colour,
              borderColor: 'var(--color-bg-primary, #0f1117)',
            }}
          />
        </div>

        {/* Phase labels below rail */}
        <div className="flex justify-between mt-2">
          <span className="text-[10px] text-text-secondary">Trough</span>
          <span className="text-[10px] text-text-secondary">Expansion</span>
          <span className="text-[10px] text-text-secondary">Contraction</span>
        </div>
      </div>

      {/* ── Phase insight ── */}
      <div
        className="rounded-md px-3 py-2 text-xs leading-relaxed"
        style={{ backgroundColor: phase.colour + '14', borderLeft: `2px solid ${phase.colour}88` }}
      >
        {phase.insight}
      </div>

      {/* ── Overweight chips ── */}
      <div className="space-y-1">
        <div className="text-[10px] text-text-secondary uppercase tracking-wider">Overweight</div>
        <div className="flex flex-wrap gap-1">
          {phase.overweight.map(c => (
            <span
              key={c}
              className="chip text-[10px] px-2 py-0.5 rounded border font-medium"
              style={{
                color: phase.colour,
                borderColor: phase.colour + '55',
                backgroundColor: phase.colour + '18',
              }}
            >
              {c}
            </span>
          ))}
        </div>
      </div>

      {/* ── Footer ── */}
      <div className="pt-1 border-t border-border">
        <div className="text-[10px] text-text-secondary mono">
          Cycle position: {cyclePct.toFixed(0)}% · Risk adj: {(equityRisk * 100).toFixed(0)}
        </div>
      </div>
    </div>
  )
}
