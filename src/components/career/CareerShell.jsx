// CareerShell.jsx — the FIFA-style career chrome, per the approved DESK
// design (design/references/05_Desk_Hub.webp, 1672×941).
//
// One fixed full-bleed canvas (nothing scrolls): the identity plaque
// (COMMODEX · trader name/desk · LEVEL), the five category tabs
// (DESK · MARKETS · OFFICE · CAREER, with a live unread badge on
// OFFICE), and the content region beneath. Category hubs render inside
// this shell; gameplay states (the day flow, reviews, crises) keep their
// own focused screens.
//
// LEVEL is the rank's step on the real ladder (RANKS tier + 1) — the
// "obvious sign at the top" that a promotion email talks about.

import React from 'react'
import useFillScale from '../shared/useFillScale.js'
import { useStore } from '../../state/store.jsx'
import { RANKS } from '../../engine/ranks.js'
import { firmById } from '../../data/firms.js'
import { unreadCount } from '../../engine/mailbox.js'
import { getEra } from '../../data/eras.js'
import { calendarFor } from '../../state/calendar.js'
import { sfx } from '../../utils/sound.js'

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// The campaign anchor: every career begins in January 2027 (year 1 of the
// calendar = 2027), whatever era script is running. The eras keep their
// character; the years are the game's own near future.
export function eraBaseYear() {
  return 2026
}

// "Jan 1, 2027" — a calendar day rendered in campaign years, matching
// the DESK hub header (the engine's own label says "Yr 2" instead).
export function careerDate(state, absDay) {
  const cal = calendarFor(absDay)
  return `${MONTH_SHORT[cal.month]} ${cal.day}, ${eraBaseYear(state) + cal.year}`
}

const REF_W = 1672
const REF_H = 941
export const SERIF = "'Playfair Display', Georgia, serif"
export const SANS = "'Inter', -apple-system, sans-serif"

export const INK = {
  page: '#0B0A09',
  panel: 'linear-gradient(180deg, #12100E 0%, #0D0C0A 100%)',
  panelBorder: '#3A3226',
  headline: '#D9B87C',
  serifInk: '#E6D9C2',
  body: '#B4B4B2',
  dim: '#8E8B86',
  faint: '#6E6B66',
  gold: '#C9A063',
  goldBright: '#E4C078',
  rule: 'rgba(255,255,255,0.09)',
  badge: '#C9A063',
  green: '#A5BD9F',
  red: '#D98A80',
}

const TABS = [
  { key: 'hub', label: 'DESK' },
  { key: 'markets', label: 'MARKETS' },
  { key: 'office', label: 'OFFICE' },
  { key: 'me', label: 'CAREER' },
]

function Bars({ h = 26, color = '#C9A063' }) {
  const bars = [[0, 0.3, 0.7], [0.22, 0.1, 0.9], [0.44, 0, 1], [0.66, 0.1, 0.9], [0.88, 0.3, 0.7]]
  return (
    <svg width={h * 0.74} height={h} viewBox="0 0 74 100" aria-hidden="true">
      {bars.map(([x, t, b], i) => (
        <rect key={i} x={x * 74} y={t * 100} width={9} height={(b - t) * 100} fill={color} />
      ))}
    </svg>
  )
}

export default function CareerShell({ active, onNav, onExit, children, tabs = true, back = null }) {
  const { state } = useStore()
  const [fitRef, scale] = useFillScale()
  const firm = firmById?.(state.firmId)
  const level = Math.max(1, (RANKS.findIndex(r => r.id === state.rank) + 1) || 1)
  const unread = unreadCount(state)

  return (
    <div ref={fitRef} className="h-screen w-full overflow-hidden flex flex-col justify-center"
      style={{ background: INK.page }}>
      <div style={{ height: REF_H * scale, width: REF_W * scale, margin: '0 auto' }}>
        <div className="relative" style={{ width: REF_W, height: REF_H, transform: `scale(${scale})`,
          transformOrigin: 'top left',
          background: 'radial-gradient(120% 90% at 30% 0%, #14110E 0%, #0B0A09 55%, #080706 100%)' }}>

          {/* ── identity plaque ── */}
          <div className="absolute flex" style={{ left: 62, top: 46, height: 80, zIndex: 20 }}>
            <button onClick={() => { sfx.click(); onExit && onExit() }} title="Exit to Career Hub"
              className="flex items-center"
              style={{ gap: 14, padding: '0 30px', background: INK.panel,
                border: `1px solid ${INK.panelBorder}`, borderRight: 'none', cursor: 'pointer' }}>
              <Bars h={30} />
              <span style={{ fontFamily: SERIF, fontSize: 19, letterSpacing: '0.32em', color: '#EDEBE6' }}>
                COMMODEX
              </span>
            </button>
            <div className="flex flex-col justify-center"
              style={{ padding: '0 34px', minWidth: 300, background: INK.panel,
                border: `1px solid ${INK.panelBorder}`, borderRight: 'none' }}>
              <span style={{ fontFamily: SERIF, fontSize: 27, color: '#EFEDE8', lineHeight: 1.15 }}>
                {state.name || 'Trader'}
              </span>
              <span style={{ fontFamily: SERIF, fontSize: 16, color: INK.gold, lineHeight: 1.3 }}>
                {state.startingDesk || (firm?.specialtyLabel ? `${firm.specialtyLabel} Desk` : 'Trading Desk')}
              </span>
            </div>
            <div className="flex flex-col items-center justify-center"
              style={{ width: 96, background: INK.panel, border: `1px solid ${INK.panelBorder}`,
                clipPath: 'polygon(0 0, 100% 0, calc(100% - 26px) 100%, 0 100%)', paddingRight: 14 }}>
              <span style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 600, letterSpacing: '0.22em',
                color: INK.gold }}>LEVEL</span>
              <span style={{ fontFamily: SERIF, fontSize: 34, color: INK.goldBright, lineHeight: 1 }}>
                {level}
              </span>
            </div>
          </div>

          {/* ── category tabs (hidden on full-screen sub-pages) ── */}
          {!tabs && back && (
            <button onClick={() => { sfx.click(); onNav(back.to) }}
              className="absolute" style={{ right: 62, top: 72, zIndex: 20, fontFamily: SANS,
                fontSize: 11, fontWeight: 600, letterSpacing: '0.18em', color: INK.body,
                background: 'rgba(11,10,9,0.72)', border: `1px solid ${INK.panelBorder}`,
                padding: '8px 16px', cursor: 'pointer' }}>
              ← {back.label}
            </button>
          )}
          {tabs && <div className="absolute flex" style={{ left: 62, top: 150, height: 52, zIndex: 20,
            background: INK.panel, border: `1px solid ${INK.panelBorder}` }}>
            {TABS.map((t, i) => {
              const on = t.key === active
              return (
                <button key={t.key} onClick={() => { sfx.click(); onNav(t.key) }}
                  className="relative flex items-center justify-center"
                  style={{ width: 184, height: '100%', cursor: 'pointer', background: 'transparent',
                    borderLeft: i ? `1px solid ${INK.rule}` : 'none',
                    borderBottom: on ? `2px solid ${INK.gold}` : '2px solid transparent' }}>
                  <span style={{ fontFamily: SERIF, fontSize: 17, letterSpacing: '0.14em',
                    color: on ? INK.goldBright : INK.body }}>
                    {t.label}
                  </span>
                  {t.key === 'office' && unread > 0 && (
                    <span className="absolute flex items-center justify-center rounded-full"
                      style={{ right: 20, top: '50%', transform: 'translateY(-50%)', width: 21, height: 21,
                        background: INK.badge, color: '#14110C', fontFamily: SANS, fontSize: 11.5,
                        fontWeight: 700 }}>
                      {Math.min(unread, 9)}
                    </span>
                  )}
                </button>
              )
            })}
          </div>}

          <div className="absolute inset-0"
            style={{ transform: tabs ? 'none' : 'translateY(-64px)' }}>
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
