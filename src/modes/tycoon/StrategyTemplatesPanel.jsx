// StrategyTemplatesPanel.jsx — Tycoon T9: Strategy Templates That Actually Diverge
//
// Surfaces the founding strategy's actual mechanical effects so the
// player understands what they picked + how the firm differs from a
// "default" build. Shown as a sidebar tile in OfficeView.

import React from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st,
} from '../../styles/tokens.js'

// Each strategy ships with its own multipliers + traits.
export const STRATEGY_DEFS = {
  prime_brokerage: {
    label: 'Prime Brokerage',
    pitch: 'Credibility-first. Institutional from day one.',
    mods: [
      ['LP confidence', '+15%', 'profit'],
      ['Operational fees', '+8%', 'loss'],
      ['First LP raise speed', '+20%', 'profit'],
    ],
    color: gold.warm,
  },
  contrarian: {
    label: 'Contrarian',
    pitch: 'Fade the consensus. Get paid for being right alone.',
    mods: [
      ['Returns when news.mult is bearish', '+25%', 'profit'],
      ['Returns when news.mult is bullish', '-10%', 'loss'],
      ['Press visibility', '+10%', 'profit'],
    ],
    color: '#FC8181',
  },
  conservative: {
    label: 'Conservative',
    pitch: 'Slow returns. Quiet letters. Long tenure.',
    mods: [
      ['LP redemption pressure', '-30%', 'profit'],
      ['Headline-grabbing PnL', '-15%', 'loss'],
      ['Trader retention', '+15%', 'profit'],
    ],
    color: '#63B3ED',
  },
  aggressive: {
    label: 'Aggressive',
    pitch: 'Concentration, conviction, willing to be wrong loudly.',
    mods: [
      ['Win-week PnL', '+20%', 'profit'],
      ['Loss-week PnL', '-20%', 'loss'],
      ['LP confidence volatility', '+30%', 'warn'],
    ],
    color: '#F6AD55',
  },
  quant: {
    label: 'Quant',
    pitch: 'Model-first, intuition-second. PhDs only.',
    mods: [
      ['Hiring cost', '+25%', 'loss'],
      ['Returns smoothness', '+20%', 'profit'],
      ['Press visibility', '-20%', 'loss'],
    ],
    color: '#9F7AEA',
  },
}

function ModRow({ label, delta, kind }) {
  const color = kind === 'profit' ? st.profit : kind === 'loss' ? st.loss : st.warn
  return (
    <div className="flex items-baseline justify-between px-3 py-1.5 rounded-md"
      style={{ background: surface.deep, border: `1px solid ${surface.border}` }}>
      <span style={{ color: ink.body, fontSize: 12 }}>{label}</span>
      <span className="tabular-nums" style={{ color, fontFamily: type_.mono, fontSize: 12, fontWeight: 600 }}>
        {delta}
      </span>
    </div>
  )
}

export default function StrategyTemplatesPanel({ state }) {
  const key = state.strategyKey
  const def = STRATEGY_DEFS[key]
  if (!def) return null
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{ background: surface.raised, border: `1px solid ${def.color}55` }}
    >
      <div
        className="px-5 py-3 flex items-baseline justify-between"
        style={{ borderBottom: `1px solid ${surface.border}` }}
      >
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 14 }}>♟️</span>
          <span
            style={{
              color: def.color,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
          >
            {def.label}
          </span>
        </div>
      </div>
      <div className="px-5 py-4">
        <div className="mb-3 italic" style={{ color: ink.body, fontFamily: type_.serif, fontSize: 13 }}>
          "{def.pitch}"
        </div>
        <div className="flex flex-col gap-1.5">
          {def.mods.map(([label, delta, kind]) => (
            <ModRow key={label} label={label} delta={delta} kind={kind} />
          ))}
        </div>
      </div>
    </motion.div>
  )
}
