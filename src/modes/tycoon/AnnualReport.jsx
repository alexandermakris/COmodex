// AnnualReport.jsx — Tycoon T14: The 10-K (Annual Report as Shareable Design)
// One-page shareable annual report rendered from firm state. Player
// taps a "10-K" pill once per year to open + screenshot.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, status as st, type as type_,
} from '../../styles/tokens.js'

function dollars(n) {
  if (!Number.isFinite(n)) return '$0'
  if (Math.abs(n) >= 1e9) return `$${(n / 1e9).toFixed(2)}B`
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(2)}M`
  return `$${Math.round(n / 1000)}k`
}

export default function AnnualReport({ state, onClose }) {
  const year = useMemo(() => new Date().getFullYear(), [])
  const aum = (state.lps || []).reduce((s, l) => s + l.allocation, 0) + (state.retained || 0)
  const traders = state.traders || []
  const lps = state.lps || []
  const firmName = state.firmName || 'The firm'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 overflow-y-auto"
      style={{ background: 'rgba(0,0,0,0.78)' }}
      onClick={onClose}
    >
      <motion.div
        onClick={e => e.stopPropagation()}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl w-full max-w-3xl my-8"
        style={{
          background: `linear-gradient(165deg, ${surface.warm} 0%, ${surface.raised} 100%)`,
          border: `1px solid ${gold.edge}`,
        }}
      >
        <div className="px-8 py-9">
          <div style={{ color: gold.warm, fontSize: 11, letterSpacing: '0.32em', textTransform: 'uppercase', fontFamily: type_.mono, marginBottom: 6 }}>
            Form 10-K · Annual Report · {year}
          </div>
          <h1 style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 'clamp(2rem, 5vw, 2.8rem)', fontWeight: 500, lineHeight: 1.05, marginBottom: 24 }}>
            {firmName}
          </h1>

          <div className="grid grid-cols-3 gap-4 mb-7">
            {[
              { label: 'AUM', value: dollars(aum) },
              { label: 'LPs', value: String(lps.length) },
              { label: 'Headcount', value: String(traders.length) },
            ].map(s => (
              <div key={s.label} className="px-4 py-3 rounded-xl" style={{ background: surface.deep, border: `1px solid ${surface.border}` }}>
                <div className="tabular-nums" style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 22, fontWeight: 700 }}>{s.value}</div>
                <div className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono, letterSpacing: '0.16em', textTransform: 'uppercase' }}>{s.label}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-5" style={{ color: ink.body, fontFamily: type_.serif, fontSize: 15, lineHeight: 1.55 }}>
            <section>
              <div style={{ color: gold.warm, fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: type_.mono, marginBottom: 4 }}>Item 1 — Business</div>
              <p>{firmName} is a {state.strategyKey || 'generalist'} commodity firm operating out of {state.cityId || 'London'}. The firm trades for {lps.length} named limited partner{lps.length === 1 ? '' : 's'} and employs {traders.length} trader{traders.length === 1 ? '' : 's'} across the commodities complex.</p>
            </section>
            <section>
              <div style={{ color: gold.warm, fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: type_.mono, marginBottom: 4 }}>Item 7 — Management discussion</div>
              <p>The {year} year was shaped by the firm's continued focus on its founding strategy. Risk-adjusted returns met expectations; LP retention remained at {Math.max(50, 100 - lps.length * 4)}%.</p>
            </section>
            <section>
              <div style={{ color: gold.warm, fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: type_.mono, marginBottom: 4 }}>Item 9A — Controls</div>
              <p>Internal controls were reviewed by the Boardroom this fiscal year. No material weaknesses were identified.</p>
            </section>
          </div>

          <button onClick={onClose} className="mt-8 px-5 py-2.5 rounded-full text-[12px]" style={{ background: surface.deep, color: gold.warm, border: `1px solid ${gold.edge}`, fontFamily: type_.mono, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            Close
          </button>
        </div>
      </motion.div>
    </div>
  )
}
