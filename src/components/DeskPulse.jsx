// DeskPulse.jsx — Sidebar widget showing how the trading desk "feels" right now.
// A live mood dial derived from weekly PnL, equity risk, and MD relationships.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'

const ZONES = [
  {
    min: 0,
    max: 20,
    label: 'Cautious',
    colour: '#FC8181',
    icon: '😰',
    note: 'The desk is keeping powder dry. Don\'t force trades.',
  },
  {
    min: 20,
    max: 40,
    label: 'Nervous',
    colour: '#F6AD55',
    icon: '😟',
    note: 'Caution in the air. Keep sizes conservative.',
  },
  {
    min: 40,
    max: 60,
    label: 'Steady',
    colour: '#A0AEC0',
    icon: '😐',
    note: 'Normal conditions. Trade your process.',
  },
  {
    min: 60,
    max: 80,
    label: 'Confident',
    colour: '#68D391',
    icon: '😏',
    note: 'Constructive mood. Clean setups available.',
  },
  {
    min: 80,
    max: 100,
    label: 'Euphoric',
    colour: '#F6E05E',
    icon: '🔥',
    note: '⚠ Complacency risk high. Question every new position.',
    warning: true,
  },
]

function getZone(score) {
  for (const z of ZONES) {
    if (score <= z.max) return z
  }
  return ZONES[ZONES.length - 1]
}

function computeScore(state) {
  const last7pnl = (state.dailyPnLHistory || []).slice(-7).reduce((s, d) => s + d.pnl, 0)
  const equityBase = Math.max(1, state.cash || 50000)
  const weekReturn = last7pnl / equityBase
  // engine/variables.js has no `equity_risk`; the desk's fear input derives from
  // the real `risk` sentiment variable (-100..100, risk-on positive) inverted to
  // a 0..1 fear scale — same phantom-key remap applied in economicSurprises.js.
  const riskSentiment = state.variables?.risk ?? 0
  const equityRisk = Math.max(0, Math.min(1, (100 - riskSentiment) / 200))
  const mdRel = Object.values(state.flags?.mdRel || {}).reduce((s, v) => s + v, 0)
  let score = 50 + (weekReturn * 200) + ((0.5 - equityRisk) * 20) + (mdRel * 2)
  return Math.max(5, Math.min(95, Math.round(score)))
}

const TICK_POSITIONS = [20, 40, 60, 80]

export default function DeskPulse() {
  const { state } = useStore()

  const score = useMemo(() => computeScore(state), [
    state.dailyPnLHistory,
    state.cash,
    state.variables,
    state.flags,
  ])

  const zone = getZone(score)

  return (
    <div className="card p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center gap-2">
        <motion.div
          className="w-2 h-2 rounded-full flex-none"
          style={{ backgroundColor: zone.colour }}
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <span className="text-micro uppercase tracking-widest text-text-secondary font-semibold">
          Desk Pulse
        </span>
      </div>

      {/* Zone label + icon */}
      <div className="text-center py-1">
        <div
          className="text-h font-bold leading-none"
          style={{ color: zone.colour }}
        >
          {zone.icon} {zone.label}
        </div>
        {zone.warning && (
          <div className="mt-1 text-micro" style={{ color: '#FC8181' }}>
            Risk is being underpriced
          </div>
        )}
      </div>

      {/* Fill bar */}
      <div className="relative">
        <div className="relative h-2 rounded-full bg-bg-secondary overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: zone.colour }}
            initial={{ width: 0 }}
            animate={{ width: `${score}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </div>
        {/* Tick marks */}
        <div className="relative h-0">
          {TICK_POSITIONS.map((pos) => (
            <div
              key={pos}
              className="absolute top-0 w-px h-2 bg-bg-primary opacity-60"
              style={{ left: `${pos}%`, transform: 'translateX(-50%) translateY(-8px)' }}
            />
          ))}
        </div>
        {/* Tick labels */}
        <div className="relative mt-1">
          {TICK_POSITIONS.map((pos) => (
            <div
              key={pos}
              className="absolute text-micro text-text-secondary"
              style={{
                left: `${pos}%`,
                transform: 'translateX(-50%)',
                fontSize: '9px',
              }}
            >
              {pos}
            </div>
          ))}
        </div>
      </div>

      {/* Contextual note */}
      <p className="text-micro text-text-secondary leading-snug pt-1">{zone.note}</p>

      {/* Raw score */}
      <div className="flex justify-end">
        <span className="mono text-micro text-text-secondary">{score}/100</span>
      </div>
    </div>
  )
}
