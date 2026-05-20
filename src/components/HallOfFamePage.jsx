// HallOfFamePage.jsx — Meta F15: Hall of Fame
//
// Society-wide cultural memory. Combines retired Careers + finished
// leagues + (when wired) dead firms into one browsable page.
//
// v1 reads the local archives (league legacy + career retirement
// log) — v2 mirrors to a society-wide table.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, cls,
} from '../styles/tokens.js'
import { readLegacy } from '../engine/leagueLegacy.js'

function readRetiredCareers() {
  try { return JSON.parse(localStorage.getItem('commodex_retired_careers_v1') || '[]') } catch { return [] }
}

function fmtDate(ts) {
  try { return new Date(ts).toLocaleDateString(undefined, { year: 'numeric', month: 'short' }) } catch { return '—' }
}

function Section({ title, count, children }) {
  return (
    <section className="mb-10">
      <div className="flex items-baseline justify-between mb-4">
        <h2 style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 22, fontWeight: 500 }}>
          {title}
        </h2>
        <span className="tabular-nums text-[12px]" style={{ color: ink.faint, fontFamily: type_.mono, letterSpacing: '0.18em' }}>
          {count} entries
        </span>
      </div>
      {children}
    </section>
  )
}

export default function HallOfFamePage({ onExit }) {
  const leagues = useMemo(() => readLegacy(), [])
  const careers = useMemo(() => readRetiredCareers(), [])

  return (
    <div className={cls.page}>
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        <div className="flex items-center justify-between mb-8">
          <button onClick={onExit} className="text-[14px]" style={{ color: ink.muted }}>← Back</button>
          <div className={cls.ceremonialLabel}>COmodex</div>
        </div>

        <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <div style={{ color: gold.warm, fontSize: 11, letterSpacing: '0.32em', textTransform: 'uppercase', fontFamily: type_.mono }}>
            🏛️ Hall of Fame
          </div>
          <h1 style={{ color: gold.base, fontFamily: type_.serif, fontSize: 'clamp(2.4rem, 6vw, 3.4rem)', fontWeight: 500, lineHeight: 1.05, letterSpacing: '-0.02em' }}>
            Cultural memory.
          </h1>
          <p className="mt-3 max-w-xl" style={{ color: ink.body, fontSize: 15, lineHeight: 1.55 }}>
            Every retired career, every league season, every dead firm — preserved. The year-3 society talks about names from here; year-1 reads them.
          </p>
        </motion.header>

        <Section title="🏆 League champions" count={leagues.length}>
          {leagues.length === 0 ? (
            <div className="text-[13px] italic" style={{ color: ink.faint }}>None yet. Win a league to engrave a name here.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {leagues.slice(0, 8).map(l => {
                const champ = l.standings[0]
                return (
                  <div key={l.league_id} className="px-4 py-3 rounded-xl" style={{ background: surface.raised, border: `1px solid ${l.theme_accent ? l.theme_accent + '55' : surface.borderHi}` }}>
                    <div className="text-[10px] mb-1" style={{ color: l.theme_accent || gold.warm, fontFamily: type_.mono, letterSpacing: '0.2em', textTransform: 'uppercase' }}>
                      {l.theme_name || l.format} · {fmtDate(l.ended_at)}
                    </div>
                    <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 17, fontWeight: 500 }}>{l.name}</div>
                    <div className="flex items-center gap-2 mt-1 text-[13px]" style={{ color: ink.body }}>
                      <span>🥇</span>
                      <span style={{ color: gold.warm }}>{champ?.display_name}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Section>

        <Section title="🎩 Retired careers" count={careers.length}>
          {careers.length === 0 ? (
            <div className="text-[13px] italic" style={{ color: ink.faint }}>None yet. Retire a Career and it lives here forever.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {careers.map(c => (
                <div key={c.id} className="px-4 py-3 rounded-xl" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
                  <div className="text-[10px] mb-1" style={{ color: gold.warm, fontFamily: type_.mono, letterSpacing: '0.2em', textTransform: 'uppercase' }}>
                    {c.cityId || 'London'} · retired {fmtDate(c.retiredAt)}
                  </div>
                  <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 17, fontWeight: 500 }}>{c.name || 'Trader'}</div>
                  <div className="mt-1 italic text-[12px]" style={{ color: ink.body }}>
                    "{c.epitaph || 'A long quiet career at the desk.'}"
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>

        <div className="text-[11px] italic text-center" style={{ color: ink.ghost, fontFamily: type_.serif }}>
          v1: local archives. Society-wide mirror lands with the careers_archive table.
        </div>
      </div>
    </div>
  )
}
