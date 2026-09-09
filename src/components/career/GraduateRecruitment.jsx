// GraduateRecruitment.jsx — the first screen of the new graduate onboarding
// pipeline: browse the firms running a graduate programme and apply to up to
// four of them. Deliberately NOT styled like the character creator (no
// podium/hero-figure stage) — a more institutional, office-toned screen,
// reusing the same gold/dark COMMODEX tokens as CreateTrader.jsx.
//
// The roster is large enough (a global merchant like Trafiyoura has a
// separate, individually-applicable entry per regional office — see
// src/data/firms.js) that browsing needs search + filters, not just a
// static 8-card grid.
//
// This is a one-time, pre-career flow: it runs before newCareer() is ever
// called, so it has no store/StoreProvider to read from — everything here is
// local component state, lifted to App.jsx.

import React, { useMemo, useState } from 'react'
import useFillScale, { CANVAS_W, CANVAS_H } from '../shared/useFillScale.js'
import { sliceGraduateFirms } from '../../data/firms.js'
import { CITIES, CITY_ORDER } from '../../data/cities.js'
import { sfx } from '../../utils/sound.js'

const SERIF = "'Playfair Display', Georgia, serif"
const MONO = "'JetBrains Mono', monospace"
const GOLD = '#C9A063'
const GOLD_BRIGHT = '#E4C078'
const GOLD_DEEP = '#9A7A4C'
const INK = {
  ground: '#0A0908', cardTop: '#14110D', cardBot: '#0D0B09',
  edgeA: '#2A241C', edgeB: '#2E2921', edgeC: '#3A3226',
  txtHi: '#F1ECE2', txtBody: '#EDE8DE', txtDim: '#B4B4B2', txtFaint: '#8E8B86', txtGhost: '#6E6B66',
}
const MAX_APPLICATIONS = 4
const PRESTIGE_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 1, label: 'Entry-tier' },
  { id: 2, label: 'Mid-tier' },
  { id: 3, label: 'Elite' },
]

function TopBar({ initials }) {
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 58, borderBottom: `1px solid ${INK.edgeB}`,
      display: 'flex', alignItems: 'center', padding: '0 30px', gap: 20, background: INK.ground, zIndex: 5 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.22em', color: INK.txtGhost }}>CAREER</span>
        <span style={{ fontSize: 10, color: INK.edgeC }}>❯</span>
        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.22em', color: GOLD_BRIGHT }}>GRADUATE RECRUITMENT</span>
      </div>
      <div style={{ flex: 1, textAlign: 'center', fontFamily: SERIF, fontSize: 17, fontWeight: 600, letterSpacing: '0.3em', color: INK.txtBody }}>COMMODEX</div>
      <div style={{ width: 32, height: 32, borderRadius: '50%', border: `1px solid ${INK.edgeC}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: GOLD }}>{initials}</div>
    </div>
  )
}

function Chip({ active, onClick, children }) {
  return (
    <button onClick={onClick} style={{ padding: '7px 14px', cursor: 'pointer', fontSize: 10.5, fontWeight: 600,
      letterSpacing: '0.08em', border: `1px solid ${active ? GOLD : INK.edgeC}`,
      background: active ? 'rgba(201,160,99,0.14)' : 'transparent', color: active ? GOLD_BRIGHT : INK.txtFaint,
      whiteSpace: 'nowrap' }}>{children}</button>
  )
}

function FirmCard({ firm, selected, disabled, onToggle }) {
  const city = CITIES[firm.city]
  const [hover, setHover] = useState(false)
  return (
    <div onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{ background: `linear-gradient(180deg,${INK.cardTop} 0%,${INK.cardBot} 100%)`,
        border: `1px solid ${selected ? GOLD : hover ? INK.edgeC : INK.edgeA}`,
        boxShadow: selected ? '0 0 0 1px rgba(201,160,99,0.25), 0 14px 30px -14px rgba(0,0,0,0.6)' : '0 10px 22px -14px rgba(0,0,0,0.5)',
        padding: '18px 20px', display: 'flex', flexDirection: 'column', transition: 'border-color 0.2s' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <div>
          <div style={{ fontFamily: SERIF, fontSize: 17, fontWeight: 600, color: INK.txtHi, lineHeight: 1.15 }}>{firm.name}</div>
          <div style={{ fontSize: 11, color: INK.txtFaint, marginTop: 3 }}>{city?.name}, {city?.country}</div>
        </div>
        {firm.prestige === 3 && (
          <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: '0.18em', color: GOLD_BRIGHT,
            border: `1px solid ${GOLD_DEEP}`, borderRadius: 2, padding: '3px 6px', whiteSpace: 'nowrap', flexShrink: 0 }}>ELITE</span>
        )}
      </div>
      <div style={{ marginTop: 12, fontSize: 12.5, color: INK.txtDim, fontWeight: 500 }}>{firm.graduateRole}</div>
      <div style={{ fontSize: 11, color: INK.txtGhost, marginTop: 3, letterSpacing: '0.01em' }}>{firm.graduateMarkets}</div>
      <div style={{ height: 1, background: INK.edgeB, margin: '13px 0 11px' }} />
      <button onClick={() => { sfx.click(); onToggle() }} disabled={disabled}
        style={{ padding: '10px 0', width: '100%', cursor: disabled ? 'not-allowed' : 'pointer', border: '1px solid',
          borderColor: selected ? GOLD_BRIGHT : disabled ? INK.edgeA : 'rgba(228,192,120,0.5)',
          background: selected ? 'linear-gradient(180deg,#C9A063,#E4C078)' : disabled ? 'transparent' : 'linear-gradient(180deg,rgba(228,192,120,0.12),rgba(228,192,120,0.03))',
          color: selected ? INK.ground : disabled ? INK.txtGhost : GOLD_BRIGHT,
          fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', opacity: disabled ? 0.5 : 1 }}>
        {selected ? 'APPLICATION SELECTED ✓' : disabled ? 'LIMIT REACHED' : 'APPLY'}
      </button>
    </div>
  )
}

export default function GraduateRecruitment({ initials, onSubmit }) {
  const [fitRef, scale] = useFillScale()
  const [applied, setApplied] = useState([])
  const [query, setQuery] = useState('')
  const [cityFilter, setCityFilter] = useState('all')
  const [prestigeFilter, setPrestigeFilter] = useState('all')
  const allFirms = useMemo(() => sliceGraduateFirms(), [])

  const citiesInUse = useMemo(() => CITY_ORDER.filter(c => allFirms.some(f => f.city === c)), [allFirms])

  const firms = useMemo(() => {
    const q = query.trim().toLowerCase()
    return allFirms.filter(f => {
      if (cityFilter !== 'all' && f.city !== cityFilter) return false
      if (prestigeFilter !== 'all' && f.prestige !== prestigeFilter) return false
      if (!q) return true
      const hay = `${f.name} ${f.graduateRole} ${f.graduateMarkets} ${CITIES[f.city]?.name || ''}`.toLowerCase()
      return hay.includes(q)
    })
  }, [allFirms, query, cityFilter, prestigeFilter])

  const toggle = (id) => {
    setApplied(prev => prev.includes(id) ? prev.filter(x => x !== id)
      : prev.length < MAX_APPLICATIONS ? [...prev, id] : prev)
  }

  return (
    <div ref={fitRef} className="h-screen w-full overflow-hidden flex flex-col justify-center" style={{ background: INK.ground }}>
      <div style={{ height: CANVAS_H * scale, width: CANVAS_W * scale, margin: '0 auto' }}>
        <div className="relative" style={{ width: CANVAS_W, height: CANVAS_H, transform: `scale(${scale})`, transformOrigin: 'top left', background: INK.ground }}>

          {/* Institutional office atmosphere — deliberately no photographic
              backdrop (every shipped public/home/*.jpg is a baked full-screen
              reference for its own screen, with COMMODEX chrome already in
              the pixels; reusing one here would ghost through). */}
          <div style={{ position: 'absolute', inset: 0,
            background: 'radial-gradient(ellipse 70% 55% at 82% 0%, rgba(201,160,99,0.10), transparent 60%),' +
              'linear-gradient(180deg, #100E0B 0%, #0D0B09 45%, #0A0908 100%)' }} />
          <div style={{ position: 'absolute', inset: 0, opacity: 0.5,
            backgroundImage: 'linear-gradient(rgba(201,160,99,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(201,160,99,0.05) 1px, transparent 1px)',
            backgroundSize: '64px 64px' }} />

          <TopBar initials={initials} />

          <div style={{ position: 'absolute', left: 0, right: 0, top: 58, bottom: 96, display: 'flex', flexDirection: 'column', padding: '26px 60px 0' }}>
            <div style={{ flexShrink: 0 }}>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.28em', color: GOLD }}>GRADUATE RECRUITMENT</div>
              <div style={{ fontFamily: SERIF, fontSize: 29, fontWeight: 600, color: INK.txtHi, marginTop: 6, letterSpacing: '-0.01em', lineHeight: 1.2 }}>
                Your first employer will shape your desk, market exposure and career path.
              </div>
            </div>

            <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 14, marginTop: 20 }}>
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search firms, cities, markets…"
                style={{ background: 'transparent', border: `1px solid ${INK.edgeC}`, padding: '9px 14px', fontFamily: SERIF,
                  fontSize: 13.5, color: INK.txtHi, width: 260 }} />
              <div style={{ display: 'flex', gap: 6 }}>
                {PRESTIGE_FILTERS.map(p => (
                  <Chip key={p.id} active={prestigeFilter === p.id} onClick={() => setPrestigeFilter(p.id)}>{p.label}</Chip>
                ))}
              </div>
              <div style={{ width: 1, height: 20, background: INK.edgeB }} />
              <div style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>
                <Chip active={cityFilter === 'all'} onClick={() => setCityFilter('all')}>All cities</Chip>
                {citiesInUse.map(c => (
                  <Chip key={c} active={cityFilter === c} onClick={() => setCityFilter(c)}>{CITIES[c]?.name}</Chip>
                ))}
              </div>
              <div style={{ marginLeft: 'auto', fontFamily: MONO, fontSize: 11, color: INK.txtGhost, whiteSpace: 'nowrap' }}>
                {firms.length} of {allFirms.length} firms
              </div>
            </div>

            <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', marginTop: 20, paddingBottom: 20 }}>
              {firms.length ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
                  {firms.map(firm => (
                    <FirmCard key={firm.id} firm={firm} selected={applied.includes(firm.id)}
                      disabled={!applied.includes(firm.id) && applied.length >= MAX_APPLICATIONS}
                      onToggle={() => toggle(firm.id)} />
                  ))}
                </div>
              ) : (
                <div style={{ color: INK.txtGhost, fontSize: 13, padding: '40px 0', textAlign: 'center' }}>
                  No firms match that search.
                </div>
              )}
            </div>
          </div>

          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 96, borderTop: `1px solid ${INK.edgeB}`,
            background: `linear-gradient(180deg,${INK.cardBot} 0%,${INK.ground} 100%)`, display: 'flex', alignItems: 'center',
            justifyContent: 'space-between', padding: '0 60px' }}>
            <div style={{ fontFamily: MONO, fontSize: 12, letterSpacing: '0.12em', color: applied.length ? GOLD_BRIGHT : INK.txtGhost }}>
              {applied.length} / {MAX_APPLICATIONS} APPLICATIONS
            </div>
            <button onClick={() => { sfx.click(); onSubmit(applied) }} disabled={!applied.length}
              style={{ padding: '17px 46px', cursor: applied.length ? 'pointer' : 'not-allowed',
                border: '1px solid rgba(228,192,120,0.55)',
                background: applied.length ? 'linear-gradient(180deg,rgba(228,192,120,0.14),rgba(228,192,120,0.04))' : 'transparent',
                color: applied.length ? GOLD_BRIGHT : INK.txtGhost, fontSize: 11, fontWeight: 600, letterSpacing: '0.3em',
                opacity: applied.length ? 1 : 0.5, display: 'flex', alignItems: 'center', gap: 12 }}>
              SUBMIT APPLICATIONS <span style={{ fontSize: 13 }}>→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
