// RivalsPanel.jsx — Tycoon T3: Named Rival Firm Tracker With Histories
//
// Expanded rival surface. Each rival has a card with: AUM, personality
// label, recent moves (last 5 events involving them), and a "next move
// expected" prediction based on their personality. Tap-to-expand reveals
// their full history.

import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st,
} from '../../styles/tokens.js'
import { NARRATIVE_RIVALS } from './rivals.js'

function dollars(n) {
  if (!Number.isFinite(n)) return '$0'
  if (Math.abs(n) >= 1e9) return `$${(n / 1e9).toFixed(1)}B`
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(0)}M`
  return `$${Math.round(n / 1000)}k`
}

const PERSONALITY_LABEL = {
  aggressive: 'Aggressive',
  steady: 'Old guard',
  contrarian: 'Contrarian',
  quant: 'Quant',
  boutique: 'Boutique',
  scrappy: 'Scrappy',
}

const NEXT_MOVE_PROBABLE = {
  aggressive: 'Likely a big public bet within the quarter.',
  steady: 'Likely a quiet enormous fund close.',
  contrarian: 'Likely an against-consensus position when crowded.',
  quant: 'Likely a quiet PhD hiring spree.',
  boutique: 'Likely to politely turn down new LP capital.',
  scrappy: 'Likely a hustled poach of one of your traders.',
}

function RivalCard({ rival, history }) {
  const [open, setOpen] = useState(false)
  const recent = history.slice(0, 5)
  return (
    <motion.button
      onClick={() => setOpen(v => !v)}
      whileHover={{ y: -1 }}
      className="text-left rounded-2xl overflow-hidden w-full"
      style={{
        background: surface.raised,
        border: `1px solid ${open ? rival.accent + '88' : surface.borderHi}`,
      }}
    >
      <div
        className="px-4 py-3 flex items-baseline justify-between"
        style={{ borderBottom: open ? `1px solid ${surface.border}` : 'none' }}
      >
        <div>
          <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 16, fontWeight: 500 }}>
            {rival.name}
          </div>
          <div className="text-[10px] mt-0.5" style={{ color: rival.accent, fontFamily: type_.mono, letterSpacing: '0.18em', textTransform: 'uppercase' }}>
            {PERSONALITY_LABEL[rival.personality] || rival.personality} · Founded {rival.foundedYear}
          </div>
        </div>
        <div className="text-right tabular-nums">
          <div style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 14, fontWeight: 700 }}>
            {dollars(rival.aum)}
          </div>
          <div className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono }}>AUM</div>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 py-3">
              <div className="text-[12px] italic mb-3" style={{ color: ink.body, fontFamily: type_.serif }}>
                {rival.narrative}
              </div>
              {recent.length > 0 && (
                <div className="mb-3">
                  <div
                    className="text-[10px] mb-1.5"
                    style={{ color: ink.faint, fontFamily: type_.mono, letterSpacing: '0.18em', textTransform: 'uppercase' }}
                  >
                    Recent moves
                  </div>
                  <div className="flex flex-col gap-1">
                    {recent.map((m, i) => (
                      <div key={i} className="text-[12px] flex gap-2" style={{ color: ink.body }}>
                        <span style={{ color: rival.accent, fontFamily: type_.mono, fontSize: 9 }}>●</span>
                        <span>{m.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div
                className="text-[11px] px-3 py-2 rounded-lg"
                style={{
                  background: surface.deep,
                  border: `1px solid ${rival.accent}33`,
                  color: ink.body,
                }}
              >
                <span style={{ color: rival.accent, fontFamily: type_.mono, letterSpacing: '0.1em', textTransform: 'uppercase', fontSize: 9 }}>
                  Watch for ·{' '}
                </span>
                {NEXT_MOVE_PROBABLE[rival.personality]}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

export default function RivalsPanel({ state }) {
  // Filter event log for rival mentions per rival.
  const history = useMemo(() => {
    const events = state.events || []
    const byId = {}
    NARRATIVE_RIVALS.forEach(r => {
      byId[r.id] = events.filter(e =>
        (e.text || '').toLowerCase().includes(r.name.toLowerCase())
        || e.rivalId === r.id,
      )
    })
    return byId
  }, [state.events])

  return (
    <div className="rounded-3xl overflow-hidden" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
      <div
        className="px-5 py-3 flex items-baseline justify-between"
        style={{ borderBottom: `1px solid ${surface.border}` }}
      >
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 14 }}>⚔️</span>
          <span
            style={{
              color: gold.warm,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
          >
            The rivals
          </span>
        </div>
        <span className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
          {NARRATIVE_RIVALS.length} firms
        </span>
      </div>
      <div className="p-3 flex flex-col gap-2">
        {NARRATIVE_RIVALS.map(r => (
          <RivalCard key={r.id} rival={r} history={history[r.id] || []} />
        ))}
      </div>
    </div>
  )
}
