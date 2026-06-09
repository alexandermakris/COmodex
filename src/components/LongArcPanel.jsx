// LongArcPanel.jsx
// Career bible Feature 13 — surfaces the player's long-term trajectory
// (CEO / Star Trader / Professor / Veteran / Burnout / Early Exit).
// Mounts in StatsPage when there's enough signal (>30 days played).

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { computeLongArc } from '../engine/longArc.js'

const CONF_COPY = {
  strong:    'A strong trajectory.',
  moderate:  'A moderate trajectory.',
  tentative: 'An emerging trajectory.',
  low:       'Too early to tell. The signal will sharpen.',
}

export default function LongArcPanel() {
  const { state } = useStore()
  const arc = useMemo(() => computeLongArc(state), [state.daysPlayed, state.peakEquity, state.rank, state.wellbeing, state.closedTrades?.length])
  if (!arc) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="rounded-2xl p-5"
      style={{
        background: `linear-gradient(165deg, ${arc.accent}14 0%, #FCF8EE 100%)`,
        border: `1px solid ${arc.accent}55`,
      }}
    >
      <div
        className="mb-3"
        style={{
          color: arc.accent,
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: '0.36em',
          textTransform: 'uppercase',
        }}
      >
        Where this is heading
      </div>

      <div className="flex items-start gap-4 mb-4">
        <span
          className="shrink-0 inline-flex items-center justify-center rounded-2xl"
          style={{
            width: 56,
            height: 56,
            background: `${arc.accent}1a`,
            border: `1px solid ${arc.accent}66`,
            color: arc.accent,
            fontSize: 28,
            textShadow: `0 0 20px ${arc.accent}55`,
          }}
        >
          {arc.glyph}
        </span>
        <div className="flex-1 min-w-0">
          <div
            style={{
              color: '#17271B',
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: 24,
              fontWeight: 500,
              lineHeight: 1.1,
              marginBottom: 6,
            }}
          >
            {arc.label}
          </div>
          <div style={{ color: arc.accent, fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase' }}>
            {CONF_COPY[arc.confidence] || ''}
          </div>
        </div>
      </div>

      <p
        style={{
          color: '#2E3C30',
          fontFamily: "'Playfair Display', Georgia, serif",
          fontStyle: 'italic',
          fontSize: 15,
          lineHeight: 1.5,
          marginBottom: 12,
        }}
      >
        {arc.blurb}
      </p>

      {arc.runnerUp && arc.confidence !== 'low' && (
        <div
          className="text-[11px] mt-3 pt-3"
          style={{ color: '#7B8B7C', borderTop: '1px solid #FCF8EE' }}
        >
          Adjacent path:{' '}
          <span style={{ color: arc.runnerUp.accent }}>{arc.runnerUp.label}</span>
          {' '}— behaviour shifts could pull you that way.
        </div>
      )}
    </motion.div>
  )
}
