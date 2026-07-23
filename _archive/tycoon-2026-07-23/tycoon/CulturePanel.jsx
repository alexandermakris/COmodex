// CulturePanel.jsx — Tycoon T12: Culture System + T17: Strategy Drift
//
// Computes the firm's current culture from the trader roster + recent
// hire history. Cultures: Cowboy / Institutional / Quant / Family Office.
// As you hire different specialties, culture drifts (T17).

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_,
} from '../../styles/tokens.js'

const CULTURES = {
  cowboy: {
    label: 'Cowboy',
    color: '#F6AD55',
    pitch: 'Big swings, loud chat, MDs back the gut call.',
  },
  institutional: {
    label: 'Institutional',
    color: '#63B3ED',
    pitch: 'Process-first. Letters before noise. Slow grow.',
  },
  quant: {
    label: 'Quant',
    color: '#9F7AEA',
    pitch: 'Model-led. Discretion suspect. Risk on the screens.',
  },
  family_office: {
    label: 'Family Office',
    color: '#48BB78',
    pitch: 'Patient capital. Wealth-preservation first. No drama.',
  },
}

function classifyTraders(traders) {
  const counts = { cowboy: 0, institutional: 0, quant: 0, family_office: 0 }
  ;(traders || []).forEach(t => {
    const tag = (t.specialty || '').toLowerCase()
    if (tag.includes('quant') || tag.includes('phd')) counts.quant++
    else if (tag.includes('macro') || tag.includes('discretionary')) counts.cowboy++
    else if (tag.includes('compliance') || tag.includes('ops')) counts.institutional++
    else counts.family_office++
  })
  return counts
}

function dominantCulture(counts) {
  const entries = Object.entries(counts)
  if (entries.every(([, n]) => n === 0)) return 'institutional'
  entries.sort((a, b) => b[1] - a[1])
  return entries[0][0]
}

export default function CulturePanel({ state }) {
  const counts = useMemo(() => classifyTraders(state.traders || []), [state.traders])
  const cultureKey = dominantCulture(counts)
  const culture = CULTURES[cultureKey]
  const total = Object.values(counts).reduce((s, n) => s + n, 0) || 1

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{ background: surface.raised, border: `1px solid ${culture.color}55` }}
    >
      <div className="px-5 py-3 flex items-baseline justify-between" style={{ borderBottom: `1px solid ${surface.border}` }}>
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 14 }}>🎭</span>
          <span style={{ color: culture.color, fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: type_.mono }}>
            Culture · {culture.label}
          </span>
        </div>
      </div>
      <div className="px-5 py-4">
        <div className="italic mb-3" style={{ color: ink.body, fontFamily: type_.serif, fontSize: 13 }}>
          "{culture.pitch}"
        </div>
        <div className="flex flex-col gap-1.5">
          {Object.entries(counts).map(([k, n]) => {
            const c = CULTURES[k]
            const pct = (n / total) * 100
            return (
              <div key={k}>
                <div className="flex items-baseline justify-between text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
                  <span style={{ color: c.color, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{c.label}</span>
                  <span className="tabular-nums">{n}</span>
                </div>
                <div className="h-1 rounded-full overflow-hidden" style={{ background: surface.deep }}>
                  <div style={{ background: c.color, height: '100%', width: `${pct}%`, transition: 'width 600ms ease' }} />
                </div>
              </div>
            )
          })}
        </div>
        <div className="mt-3 text-[10px] italic" style={{ color: ink.ghost }}>
          T17: hires drift culture in real time. New PhDs push quant; new discretionary MDs push cowboy.
        </div>
      </div>
    </motion.div>
  )
}
