// RecruitPipeline.jsx — Tycoon T10: Recruit Pipeline (Alumni Network)
// + Tycoon T2 partial: Cross-Device Talent Pool surface
//
// Two related panels:
//   • Recruit pipeline — shows the firm's alumni network growing each
//     year. After 5 years, alumni-recommended candidates show up in
//     HireRoster with a gold ribbon.
//   • Talent Pool — a "see traders from other player firms" tab. v1
//     uses a seeded mock pool; v2 reads from a shared `tycoon_talent_pool`
//     table where opted-in player firms list available traders.

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st,
} from '../../styles/tokens.js'

const YEAR_MS = 365 * 24 * 60 * 60 * 1000

// Mock cross-device talent pool. v2 replaces with real query.
const POOL = [
  { name: 'Ada Yusuf',     specialty: 'metals',  exp: 7,  ask: 280_000, from: 'Hartwell & Co alumni' },
  { name: 'Bilal Saeed',   specialty: 'energy',  exp: 5,  ask: 210_000, from: 'Greycliff Partners alumni' },
  { name: 'Chiara Romano', specialty: 'softs',   exp: 9,  ask: 340_000, from: 'Sterling Macro alumni' },
  { name: 'Daniel Park',   specialty: 'grains',  exp: 3,  ask: 140_000, from: 'Vortex Trading alumni' },
  { name: 'Esther Quinn',  specialty: 'metals',  exp: 11, ask: 420_000, from: 'Marlowe Capital alumni' },
]

function dollars(n) {
  if (!Number.isFinite(n)) return '—'
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`
  return `$${Math.round(n / 1000)}k`
}

export default function RecruitPipeline({ state }) {
  const [tab, setTab] = useState('alumni')
  const firmAgeYears = useMemo(() => {
    const ms = Date.now() - (state.createdAt || Date.now())
    return Math.floor(ms / YEAR_MS)
  }, [state.createdAt])

  const alumniCount = Math.min(60, (state.firedHistory?.length || 0) + firmAgeYears * 4)
  const networkStrength = Math.min(100, Math.round(alumniCount * 1.6))

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
      <div
        className="px-5 py-3 flex items-baseline justify-between"
        style={{ borderBottom: `1px solid ${surface.border}` }}
      >
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 14 }}>🎓</span>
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
            Recruit pipeline
          </span>
        </div>
        <div className="flex gap-1">
          {['alumni', 'pool'].map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-2 py-1 rounded text-[10px]"
              style={{
                background: tab === t ? gold.faint : 'transparent',
                color: tab === t ? gold.warm : ink.faint,
                border: tab === t ? `1px solid ${gold.edge}` : `1px solid transparent`,
                fontFamily: type_.mono,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              {t === 'alumni' ? 'Alumni' : 'Pool'}
            </button>
          ))}
        </div>
      </div>
      <div className="p-4">
        {tab === 'alumni' ? (
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <div className="tabular-nums" style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 22, fontWeight: 700 }}>
                  {alumniCount}
                </div>
                <div className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono, letterSpacing: '0.16em', textTransform: 'uppercase' }}>
                  alumni in the network
                </div>
              </div>
              <div className="text-right">
                <div className="tabular-nums" style={{ color: gold.warm, fontFamily: type_.mono, fontSize: 13, fontWeight: 700 }}>
                  {networkStrength}%
                </div>
                <div className="text-[10px]" style={{ color: ink.faint }}>strength</div>
              </div>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden mb-3" style={{ background: surface.deep }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${networkStrength}%` }}
                transition={{ duration: 0.8 }}
                style={{ background: `linear-gradient(90deg, ${gold.base}, ${gold.warm})`, height: '100%' }}
              />
            </div>
            <div className="text-[11px]" style={{ color: ink.body, lineHeight: 1.5 }}>
              {firmAgeYears < 5
                ? `Year ${firmAgeYears + 1}. Alumni begin recommending candidates at year 5 (gold ribbon in the hire roster).`
                : 'Alumni are recommending candidates to your hire roster. Look for the gold ribbon — those hires onboard cheaper and stay longer.'}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {POOL.map((p, i) => (
              <div
                key={i}
                className="px-3 py-2 rounded-lg flex items-center justify-between"
                style={{ background: surface.deep, border: `1px solid ${surface.border}` }}
              >
                <div className="min-w-0">
                  <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 13 }}>{p.name}</div>
                  <div className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
                    {p.specialty} · {p.exp}y · {p.from}
                  </div>
                </div>
                <div className="text-right">
                  <div className="tabular-nums" style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 12 }}>
                    {dollars(p.ask)}
                  </div>
                  <div className="text-[10px]" style={{ color: gold.warm }}>cross-firm</div>
                </div>
              </div>
            ))}
            <div className="text-[10px] italic mt-2" style={{ color: ink.ghost }}>
              v1: seeded mock pool. v2 reads opted-in player firms.
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
