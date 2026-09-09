// ObjectivesPage.jsx — OFFICE → OBJECTIVES, per the approved handoff.
//
// A 2×3 category mosaic on the left; selecting a tile swaps the whole detail
// panel on the right (rating, state, objective list, footer).
//
// This is a full-screen room in the handoff's own "Midnight Iris" palette,
// not a CareerShell sub-page — the design carries its own breadcrumb and Back
// affordance, which is exactly what a standalone screen looks like. Rendering
// it inside the gold chrome is what made the two palettes fight.
//
// The rules the screen is built on (engine/objectives.js):
//   · a filled green tick means COMPLETE — partial progress never claims it
//   · partial rows are judged against the elapsed fraction of the quarter,
//     read from the live calendar, not a constant
//   · "0 / 0" is a constraint, not a progress bar: CLEAN at zero, else MISSED
//   · THE BOOK is locked below Junior Trader and the panel says why — juniors
//     are not handed P&L targets; the budget arrives with the book

import React, { useMemo, useState } from 'react'
import { useStore } from '../../state/store.jsx'
import useFillScale, { CANVAS_W, CANVAS_H } from '../shared/useFillScale.js'
import { objectivesFor, quarterPace, STATUS } from '../../engine/objectives.js'
import { sfx } from '../../utils/sound.js'

const DISPLAY = "'Barlow Semi Condensed', 'Inter', sans-serif"
const UI = "'Barlow', 'Inter', sans-serif"
const MONO = "'JetBrains Mono', 'SF Mono', monospace"

// ── Midnight Iris ──────────────────────────────────────────────────────────
const P = {
  ground: 'linear-gradient(152deg,#2A1C52 0%,#211640 46%,#150F26 100%)',
  ink: '#F6F2FF', text: '#EDE8FA', soft: '#BDB2DA', dim: '#9186B4', faint: '#8479A8',
  accent: '#BCA8E8', deep: '#5F35CE', selected: '#7A4FE8',
  green: '#3FCF9E', greenT: '#5FE0B8', coral: '#FF5C7A', amber: '#F0B450',
  glassBorder: 'rgba(216,204,255,0.20)',
  rule: 'rgba(216,204,255,0.12)', ruleStrong: 'rgba(216,204,255,0.16)',
}

// The mock's tiles were light cards punched into a dark room — striking on
// their own, but it read as two apps sitting next to each other once it was
// in-game. Every tile is dark glass now, in the same language as the panel,
// so one priority-colour set works everywhere (no more on-light/on-dark ink
// pair — there is no light card left to keep legible).
const PRI = { 1: '#FF5C7A', 3: '#C9A8FF', 4: '#8479A8' }

const TILE = {
  base: { bg: 'linear-gradient(180deg, rgba(122,79,232,0.10), rgba(95,53,206,0.045))',
    border: 'rgba(216,204,255,0.12)', title: '#D9CFF2', desc: '#9E93BE' },
  selected: { bg: 'linear-gradient(180deg, rgba(138,99,235,0.34), rgba(95,53,206,0.20))',
    border: 'rgba(188,168,232,0.5)', title: '#F6F2FF', desc: 'rgba(238,230,255,0.82)' },
  locked: { bg: 'linear-gradient(180deg, rgba(60,54,84,0.5), rgba(40,36,60,0.4))',
    border: 'rgba(148,138,178,0.14)', title: '#9187AC', desc: '#6B6288' },
}

const BADGE = {
  met:   { bg: P.green, edge: P.green, ink: '#08251B', size: 15, glow: '0 0 0 4px rgba(63,207,158,0.14)' },
  clean: { bg: P.green, edge: P.green, ink: '#08251B', size: 15, glow: '0 0 0 4px rgba(63,207,158,0.14)' },
  ahead: { bg: 'rgba(63,207,158,0.14)', edge: P.green, ink: P.greenT, size: 16, glow: 'none' },
  track: { bg: 'rgba(188,168,232,0.16)', edge: P.accent, ink: '#D8CCF5', size: 16, glow: 'none' },
  miss:  { bg: 'rgba(255,92,122,0.14)', edge: P.coral, ink: P.coral, size: 13, glow: 'none' },
  stall: { bg: 'rgba(240,180,80,0.14)', edge: P.amber, ink: P.amber, size: 14, glow: 'none' },
  info:  { bg: 'rgba(132,121,168,0.16)', edge: P.faint, ink: '#BCB2D6', size: 17, glow: 'none' },
}

export default function ObjectivesPage({ onNav }) {
  const { state } = useStore()
  const [fitRef, scale] = useFillScale()
  const cats = useMemo(() => objectivesFor(state), [state])
  const pace = quarterPace(state)
  const [sel, setSel] = useState('conduct')
  const p = cats.find(c => c.id === sel) || cats[0]

  return (
    <div ref={fitRef} className="fixed inset-0 z-30 h-screen w-full overflow-hidden flex flex-col justify-center"
      style={{ background: '#171029' }}>
      <div style={{ height: CANVAS_H * scale, width: CANVAS_W * scale, margin: '0 auto' }}>
        <div className="relative overflow-hidden" style={{ width: CANVAS_W, height: CANVAS_H,
          transform: `scale(${scale})`, transformOrigin: 'top left', background: P.ground }}>

          {/* two blooms and the 52px grid — the ground's whole texture */}
          <div className="absolute pointer-events-none" style={{ left: -140, top: -160, width: 760, height: 660,
            background: 'radial-gradient(circle,rgba(160,125,255,0.22) 0%,rgba(160,125,255,0) 64%)' }} />
          <div className="absolute pointer-events-none" style={{ right: -180, bottom: -200, width: 820, height: 700,
            background: 'radial-gradient(circle,rgba(125,110,205,0.18) 0%,rgba(125,110,205,0) 62%)' }} />
          <div className="absolute inset-0 pointer-events-none" style={{
            backgroundImage: 'linear-gradient(rgba(205,190,255,0.035) 1px,transparent 1px),'
              + 'linear-gradient(90deg,rgba(205,190,255,0.035) 1px,transparent 1px)',
            backgroundSize: '52px 52px' }} />

          {/* ── breadcrumb ── */}
          <div className="absolute flex items-center" style={{ left: 96, top: 74, gap: 14 }}>
            <span style={{ fontFamily: UI, fontSize: 15, fontWeight: 600, letterSpacing: '0.24em',
              color: P.faint }}>OFFICE</span>
            <span style={{ fontSize: 13, color: '#5C5183' }}>❯</span>
            <span style={{ fontFamily: UI, fontSize: 15, fontWeight: 700, letterSpacing: '0.24em',
              color: '#F3EFFC' }}>OBJECTIVES</span>
          </div>
          <div className="absolute" style={{ right: 96, top: 76, fontFamily: MONO, fontSize: 12,
            letterSpacing: '0.16em', color: P.faint }}>
            QUARTER · DAY {pace.day} / {pace.of}
          </div>

          {/* ── mosaic | panel ── */}
          <div className="absolute grid" style={{ left: 96, right: 96, top: 126, height: 660,
            gridTemplateColumns: '1fr 640px', gap: 26 }}>

            <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)',
              gridTemplateRows: '1fr 1fr', gap: 9 }}>
              {cats.map(c => {
                const on = c.id === sel
                const locked = c.pri === null
                const t = on ? TILE.selected : locked ? TILE.locked : TILE.base
                const priCol = locked ? '#7A7295' : PRI[c.pri]
                return (
                  <button key={c.id} onClick={() => { sfx.click(); setSel(c.id) }}
                    className="flex flex-col text-left relative overflow-hidden"
                    style={{ padding: '22px 24px', cursor: 'pointer', border: `1px solid ${t.border}`,
                      background: t.bg, backdropFilter: 'blur(14px) saturate(1.1)',
                      WebkitBackdropFilter: 'blur(14px) saturate(1.1)',
                      boxShadow: on ? '0 0 0 1px rgba(138,99,235,0.28), 0 16px 40px rgba(14,8,34,0.4)' : 'none' }}>
                    <span style={{ fontFamily: DISPLAY, fontSize: 30, fontWeight: 700, lineHeight: 1.02,
                      textTransform: 'uppercase', letterSpacing: '0.005em', color: t.title }}>
                      {c.title}
                    </span>
                    <span style={{ fontFamily: UI, fontSize: 13.5, lineHeight: 1.45, marginTop: 12,
                      color: t.desc }}>
                      {c.desc}
                    </span>
                    <span className="flex flex-col items-center" style={{ marginTop: 'auto', gap: 7 }}>
                      <span className="flex items-center justify-center rounded-full"
                        style={{ width: 26, height: 26, fontFamily: UI, fontSize: 13, fontWeight: 700,
                          background: `${priCol}22`, border: `1.5px solid ${priCol}`, color: priCol }}>
                        {locked ? '—' : c.pri}
                      </span>
                      <span style={{ fontFamily: UI, fontSize: 13, fontWeight: 700, letterSpacing: '0.14em',
                        color: priCol }}>
                        {c.priLabel}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>

            {/* frosted-glass detail panel */}
            <div className="flex flex-col" style={{ padding: '26px 30px',
              background: 'linear-gradient(180deg,rgba(210,198,255,0.115),rgba(210,198,255,0.06))',
              backdropFilter: 'blur(22px) saturate(1.15)',
              WebkitBackdropFilter: 'blur(22px) saturate(1.15)',
              border: `1px solid ${P.glassBorder}`,
              boxShadow: 'inset 0 1px 0 rgba(238,230,255,0.14)' }}>

              <div style={{ fontFamily: DISPLAY, fontSize: 30, fontWeight: 700, textTransform: 'uppercase',
                letterSpacing: '0.02em', color: P.ink }}>{p.panelTitle}</div>

              <div className="flex items-center" style={{ gap: 20, marginTop: 22 }}>
                <div className="flex items-center justify-center flex-shrink-0"
                  style={{ width: 88, height: 88, background: 'rgba(23,16,41,0.72)',
                    border: '1px solid rgba(216,204,255,0.26)' }}>
                  <span style={{ fontFamily: DISPLAY, fontSize: 52, fontWeight: 700, lineHeight: 1,
                    color: p.rating ? P.ink : P.faint }}>{p.rating ? p.rating : '—'}</span>
                </div>
                <div>
                  <div style={{ fontFamily: DISPLAY, fontSize: 26, fontWeight: 600, textTransform: 'uppercase',
                    letterSpacing: '0.03em', color: '#F3EFFC', lineHeight: 1.1 }}>{p.ratingLabel}</div>
                  <div style={{ fontFamily: UI, fontSize: 16, marginTop: 5,
                    color: p.good === null ? P.dim : p.good ? P.greenT : P.coral }}>{p.state}</div>
                </div>
              </div>

              <div style={{ fontFamily: DISPLAY, fontSize: 23, fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.03em', color: '#F3EFFC', marginTop: 26, paddingBottom: 10,
                borderBottom: `1px solid ${P.ruleStrong}` }}>{p.listTitle}</div>

              <div className="flex-1 overflow-y-auto" style={{ minHeight: 0 }}>
                {p.rows.map((row, i) => {
                  const b = BADGE[row.kind] || BADGE.info
                  return (
                    <div key={i} className="flex items-center" style={{ gap: 16, padding: '18px 2px',
                      borderBottom: `1px solid ${P.rule}` }}>
                      <span className="flex items-center justify-center rounded-full flex-shrink-0"
                        style={{ width: 28, height: 28, background: b.bg,
                          border: `1.5px solid ${b.edge}`, boxShadow: b.glow }}>
                        <span style={{ fontFamily: UI, fontSize: b.size, fontWeight: 700, lineHeight: 1,
                          color: b.ink }}>{STATUS[row.kind]?.mark || '·'}</span>
                      </span>
                      <span style={{ fontFamily: UI, fontSize: 16.5, color: P.text, flex: 1, minWidth: 0,
                        lineHeight: 1.4 }}>{row.txt}</span>
                      {row.val ? (
                        // The value keeps the supporting grey — the badge alone
                        // carries status, so no state word competes with it.
                        <span style={{ fontFamily: MONO, fontSize: 13, color: P.dim, flexShrink: 0,
                          letterSpacing: '0.02em' }}>{row.val}</span>
                      ) : null}
                    </div>
                  )
                })}
              </div>

              <div className="flex justify-between items-baseline" style={{ paddingTop: 16,
                borderTop: `1px solid ${P.ruleStrong}` }}>
                <span style={{ fontFamily: UI, fontSize: 14, color: P.dim }}>{p.foot}</span>
                <span style={{ fontFamily: UI, fontSize: 15, color: P.text }}>{p.pos}</span>
              </div>
            </div>
          </div>

          {/* ── back ── */}
          <button onClick={() => { sfx.click(); onNav('office') }}
            className="absolute flex items-center" style={{ left: 96, bottom: 70, gap: 11,
              background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}>
            <span style={{ fontFamily: UI, fontSize: 15, color: P.accent }}>❮</span>
            <span style={{ fontFamily: UI, fontSize: 17, fontWeight: 600, letterSpacing: '0.06em',
              color: P.text }}>Back</span>
          </button>
        </div>
      </div>
    </div>
  )
}
