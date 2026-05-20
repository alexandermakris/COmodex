// SocietyDashboard.jsx — Meta F14: Society dashboard
// Per-society page. v1 surfaces Exeter (or whichever uni the user
// detects to). Shows total members, current league standings,
// trader of the month, event calendar, officer-curated feature.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st, cls,
} from '../styles/tokens.js'
import { allUniversities } from '../utils/universityDetect.js'

const SEEDED_EVENTS = [
  { date: 'Tue 21 May', label: 'Society Sunday wrap-up · Career hub' },
  { date: 'Thu 23 May', label: 'Quant workshop · the trading floor' },
  { date: 'Sun 26 May', label: 'Society Sunday — featured contest' },
  { date: 'Fri 31 May', label: 'Exeter Cup quarter-final · semifinals seed' },
]

const TRADER_OF_MONTH = {
  name: 'Kayla',
  blurb: 'Three league wins in May plus a top-10 daily-contest finish on a Speedrun Friday. Captained copper four weeks running. Backed by every chat sticker.',
}

export default function SocietyDashboard({ onExit, socId = 'exeter' }) {
  const soc = useMemo(() => allUniversities().find(u => u.id === socId) || allUniversities()[0], [socId])

  return (
    <div className={cls.page}>
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        <div className="flex items-center justify-between mb-8">
          <button onClick={onExit} className="text-[14px]" style={{ color: ink.muted }}>← Back</button>
          <div className={cls.ceremonialLabel}>COmodex</div>
        </div>

        <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <div style={{ color: gold.warm, fontSize: 11, letterSpacing: '0.32em', textTransform: 'uppercase', fontFamily: type_.mono }}>
            🏛️ {soc.name}
          </div>
          <h1 style={{ color: gold.base, fontFamily: type_.serif, fontSize: 'clamp(2.4rem, 6vw, 3.4rem)', fontWeight: 500, lineHeight: 1.05, letterSpacing: '-0.02em' }}>
            The society.
          </h1>
          <p className="mt-3 max-w-xl" style={{ color: ink.body, fontSize: 15, lineHeight: 1.55 }}>
            Per-society shared surface. Members see this. Officers edit the featured story + event calendar.
          </p>
        </motion.header>

        <div className="grid grid-cols-3 gap-3 mb-10">
          {[
            { label: 'Members', value: 88 },
            { label: 'Active leagues', value: 14 },
            { label: 'Society rank · UK', value: '#2' },
          ].map(s => (
            <div key={s.label} className="px-4 py-4 rounded-xl text-center" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
              <div className="tabular-nums" style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 26, fontWeight: 700 }}>{s.value}</div>
              <div className="text-[10px] mt-1" style={{ color: ink.faint, fontFamily: type_.mono, letterSpacing: '0.18em', textTransform: 'uppercase' }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          {/* Trader of the month */}
          <div className="rounded-2xl px-6 py-5" style={{ background: `linear-gradient(165deg, ${gold.faint} 0%, ${surface.raised} 80%)`, border: `1px solid ${gold.edge}` }}>
            <div className="mb-2" style={{ color: gold.warm, fontSize: 10, letterSpacing: '0.24em', textTransform: 'uppercase', fontFamily: type_.mono, fontWeight: 700 }}>
              ⭐ Trader of the month
            </div>
            <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 22, fontWeight: 500, marginBottom: 6 }}>{TRADER_OF_MONTH.name}</div>
            <p style={{ color: ink.body, fontSize: 13, lineHeight: 1.5 }}>{TRADER_OF_MONTH.blurb}</p>
          </div>

          {/* Events */}
          <div className="rounded-2xl px-6 py-5" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
            <div className="mb-3" style={{ color: gold.warm, fontSize: 10, letterSpacing: '0.24em', textTransform: 'uppercase', fontFamily: type_.mono, fontWeight: 700 }}>
              📅 Events
            </div>
            <div className="flex flex-col gap-1.5">
              {SEEDED_EVENTS.map(ev => (
                <div key={ev.date} className="text-[12px] flex gap-3" style={{ color: ink.body }}>
                  <span style={{ color: gold.warm, fontFamily: type_.mono, minWidth: 80 }}>{ev.date}</span>
                  <span>{ev.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="text-[11px] italic text-center" style={{ color: ink.ghost, fontFamily: type_.serif }}>
          v1: seeded numbers for the operator. Real aggregation hooks to a societies table.
        </div>
      </div>
    </div>
  )
}
