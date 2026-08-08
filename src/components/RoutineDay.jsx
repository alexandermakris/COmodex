// RoutineDay.jsx — the day-opening landing, per design/references/
// 02_Routine_Day.png. That reference is drawn on a 1672×941 canvas; all
// geometry below is its measurements scaled by 1448/1672 (≈0.866) onto
// the app's 1448 canvas, shifted +43px down so the content clears the
// in-game chrome (global nav + status strip) the way the reference's
// content clears its slimmer nav.
//
// routine-day-hero.jpg is the reference's refinery art (origin 830,60,
// 842×272 native) pre-scaled to 729×236 at extraction time.
//
// Shown when the Desk opens on a new day; "Continue day" drops into the
// full day loop. All copy is real game state: desk commodities' overnight
// moves, book change from the equity curve, risk from live exposure, the
// CommodTimes log, and the scheduled-event calendar.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore, totalEquity } from '../state/store.jsx'
import { RefIcon, BarsGlyph, ref } from './shared/RefKit.jsx'
import { sfx } from '../utils/sound.js'
import { CITIES } from '../data/cities.js'
import { deskLabelForFirm, deskPoolForFirm, commodityPoolForFirm } from '../data/firms.js'
import { COMMODITIES } from '../engine/commodities.js'
import { SCHEDULED_EVENTS } from '../engine/events.js'
import { rankById } from '../engine/ranks.js'
import { motion as mo } from '../styles/tokens.js'

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
const GROUP_ICONS = { energy: 'flame', metals: 'ingot', grains: 'leaf', softs: 'leaf' }

// Serif CTA with a gold arrow, per the reference's three-button row.
function DayButton({ children, onClick, primary = false, style = {} }) {
  return (
    <button
      onClick={() => { sfx.click(); onClick && onClick() }}
      className="absolute flex items-center justify-center transition-colors"
      style={{
        height: 49, borderRadius: 8,
        border: `1px solid ${primary ? 'rgba(238,183,101,0.75)' : 'rgba(255,255,255,0.16)'}`,
        background: 'transparent', gap: 14, ...style,
      }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(238,183,101,0.9)')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = primary ? 'rgba(238,183,101,0.75)' : 'rgba(255,255,255,0.16)')}
    >
      <span style={{ fontFamily: ref.serif, fontSize: 19, fontWeight: 500, color: primary ? ref.gold : '#E6E4E2', lineHeight: 1 }}>{children}</span>
      <span className="flex items-center" style={{ color: ref.gold, height: 19, overflow: 'visible' }}>
        <RefIcon name="arrow" size={24} stroke={1.7} />
      </span>
    </button>
  )
}

// Gold tracked small-caps label.
function Label({ top, left, children }) {
  return (
    <div className="absolute" style={{ top, left, fontFamily: ref.sans, fontSize: 13, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: ref.gold, lineHeight: 1, whiteSpace: 'nowrap' }}>
      {children}
    </div>
  )
}

export default function RoutineDay({ onContinue, onNav }) {
  const { state } = useStore()
  const city = CITIES[state.cityId]
  const rank = rankById(state.rank)
  const deskLabel = deskLabelForFirm(state.firmId)
  const weekday = WEEKDAYS[(state.dayIndex || 0) % 5]

  // Overnight moves for the desk's first three commodities.
  const cells = useMemo(() => {
    const pool = [...new Set([...deskPoolForFirm(state.firmId), ...commodityPoolForFirm(state.firmId)])].slice(0, 3)
    return pool.map(id => {
      const cm = COMMODITIES[id] || {}
      const hist = state.history?.priceHistory?.[id] || []
      const last = hist[hist.length - 1]?.price
      const prev = hist[hist.length - 2]?.price
      const pct = last && prev ? ((last - prev) / prev) * 100 : 0
      return { id, name: cm.name || id, icon: GROUP_ICONS[cm.group] || 'droplet', pct }
    })
  }, [state.firmId, state.history, state.dayIndex])

  // Book change vs previous close, from the equity curve.
  const equity = totalEquity(state)
  const hist = state.equityHistory || []
  const prevClose = hist.length > 1 ? hist[hist.length - 2].equity : state.initialCash
  const rawChange = equity - prevClose
  const bookChange = Number.isFinite(rawChange) ? rawChange : 0

  // Risk status from live exposure vs the rank's book limits.
  const exposure = (state.positions || []).reduce((a, p) => a + Math.abs((p.size || 0) * (p.entryPrice || 0)), 0)
  const riskFrac = state.bookSize ? exposure / (state.bookSize * (rank?.maxLeverage || 1)) : 0
  const risk = riskFrac < 0.6 ? { v: 'Stable', sub: 'No action required' }
    : riskFrac < 0.9 ? { v: 'Elevated', sub: 'Watch your limits' }
    : { v: 'Stretched', sub: 'Reduce exposure' }

  // Desk development — latest CommodTimes item, defensively.
  const newsItem = (state.commodTimesLog || [])[Math.max(0, (state.commodTimesLog || []).length - 1)]
  const development = newsItem?.headline || newsItem?.text || newsItem?.title
    || 'Quiet overnight session — no desk developments.'

  // Today at a glance — the coming scheduled events plus a desk reminder.
  const glance = useMemo(() => {
    const out = []
    const today = state.calendar?.day
    if (today) {
      for (let offset = 1; offset <= 31 && out.length < 2; offset++) {
        const day = ((today - 1 + offset) % 31) + 1
        for (const ev of SCHEDULED_EVENTS) {
          try {
            if (ev.fires({ ...state, calendar: { ...state.calendar, day } })) {
              out.push(`${ev.title} ${offset === 1 ? 'tomorrow' : 'later this week'}.`)
              break
            }
          } catch { /* predicate needs richer state */ }
        }
      }
    }
    if (!out.length) out.push('No scheduled releases this week.')
    out.push("Watch your desk limits into the week's close.")
    return out.slice(0, 3)
  }, [state])

  const pctColor = (p) => (p >= 0 ? '#52BD82' : '#E06C6C')
  const fmtPctSigned = (p) => `${p >= 0 ? '+' : ''}${p.toFixed(1)}%`
  const fmtMoney = (n) => `${n >= 0 ? '+' : '−'}$${Math.round(Math.abs(n)).toLocaleString('en-US')}`

  // Overnight cell x-anchors (scaled from the reference's ring clusters).
  const cellX = [105, 302, 507]

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 1448, minHeight: 860, background: ref.bg }}>
      {/* Refinery art — reference extract, pre-scaled */}
      <motion.img
        {...mo.fadeIn}
        src="/home/routine-day-hero.jpg"
        alt=""
        className="hidden lg:block absolute pointer-events-none"
        style={{
          left: 719, top: 95, width: 729, height: 236,
          WebkitMaskImage: 'linear-gradient(to right, transparent 0, #000 80px), linear-gradient(to bottom, transparent 0, #000 36px), linear-gradient(to top, transparent 0, #000 34px)',
          WebkitMaskComposite: 'source-in',
          maskImage: 'linear-gradient(to right, transparent 0, #000 80px), linear-gradient(to bottom, transparent 0, #000 36px), linear-gradient(to top, transparent 0, #000 34px)',
          maskComposite: 'intersect',
        }}
      />

      <motion.div {...mo.fadeUp} className="absolute inset-0">
        {/* Hero copy */}
        <Label top={171} left={80}>Today's routine</Label>
        <h1 className="absolute" style={{ top: 195, left: 80, fontFamily: ref.serif, color: '#FFFFFF', fontSize: 56, fontWeight: 600, letterSpacing: '0.002em', lineHeight: 1, whiteSpace: 'nowrap' }}>
          Routine Day
        </h1>
        <div className="absolute flex items-center" style={{ top: 277, left: 81, color: '#9B9BA0', fontSize: 15.5, letterSpacing: '0.02em', lineHeight: 1, gap: 15, whiteSpace: 'nowrap' }}>
          <span>{weekday}</span>
          <span style={{ color: ref.gold, fontSize: 12 }}>•</span>
          <span>{city?.name || 'London'}</span>
          <span style={{ color: ref.gold, fontSize: 12 }}>•</span>
          <span>{deskLabel}</span>
        </div>

        {/* ── Overnight band ─────────────────────────────────────────── */}
        <div className="absolute" style={{ left: 80, top: 329, width: 1289, height: 163, borderRadius: 10, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.55)' }} />
        {[723, 978].map(x => <span key={x} className="absolute" style={{ left: x, top: 349, width: 1, height: 122, background: 'rgba(255,255,255,0.10)' }} />)}
        <Label top={352} left={105}>Overnight movement</Label>
        {cells.map((c, i) => (
          <React.Fragment key={c.id}>
            <span className="absolute rounded-full flex items-center justify-center"
              style={{ left: cellX[i], top: 389, width: 40, height: 40, border: '1.5px solid #E8AF62', color: ref.gold }}>
              <RefIcon name={c.icon} size={18} stroke={1.5} />
            </span>
            <div className="absolute" style={{ left: cellX[i] + 56, top: 391, fontSize: 15.5, fontWeight: 500, color: '#F3F2EB', lineHeight: 1, whiteSpace: 'nowrap' }}>{c.name}</div>
            <div className="absolute" style={{ left: cellX[i] + 56, top: 414, fontSize: 15.5, color: pctColor(c.pct), lineHeight: 1 }}>{fmtPctSigned(c.pct)}</div>
          </React.Fragment>
        ))}
        <div className="absolute" style={{ left: 105, top: 452, fontSize: 13.5, color: '#85858A', lineHeight: 1, whiteSpace: 'nowrap' }}>vs previous close</div>

        <Label top={362} left={771}>Book change</Label>
        <div className="absolute" style={{ left: 770, top: 394, fontFamily: ref.serif, fontSize: 31, fontWeight: 500, color: bookChange >= 0 ? '#52BD82' : '#E06C6C', lineHeight: 1, whiteSpace: 'nowrap' }}>
          {fmtMoney(bookChange)}
        </div>
        <div className="absolute" style={{ left: 771, top: 437, fontSize: 13.5, color: '#85858A', lineHeight: 1, whiteSpace: 'nowrap' }}>vs previous close</div>

        <Label top={362} left={997}>Risk status</Label>
        <div className="absolute" style={{ left: 996, top: 394, fontFamily: ref.serif, fontSize: 31, fontWeight: 500, color: '#FCFBFA', lineHeight: 1 }}>{risk.v}</div>
        <div className="absolute" style={{ left: 997, top: 437, fontSize: 13.5, color: '#85858A', lineHeight: 1, whiteSpace: 'nowrap' }}>{risk.sub}</div>

        {/* ── Desk development + Today at a glance ───────────────────── */}
        <div className="absolute" style={{ left: 80, top: 505, width: 646, height: 158, borderRadius: 10, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.55)' }} />
        <div className="absolute" style={{ left: 742, top: 505, width: 627, height: 158, borderRadius: 10, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.55)' }} />
        <Label top={529} left={102}>Desk development</Label>
        <span className="absolute rounded-full flex items-center justify-center"
          style={{ left: 102, top: 558, width: 37, height: 37, border: '1.5px solid #E8AF62', color: ref.gold }}>
          <RefIcon name="doc" size={16} stroke={1.5} />
        </span>
        <div className="absolute" style={{ left: 158, top: 566, fontSize: 15.5, color: '#D3D2D2', lineHeight: '24px', maxWidth: 540 }}>
          {development}
        </div>
        <div className="absolute" style={{ left: 158, top: 604, fontSize: 13.5, color: '#85858A', lineHeight: 1, whiteSpace: 'nowrap' }}>Update · 07:15</div>

        <Label top={529} left={764}>Today at a glance</Label>
        {glance.map((g, i) => (
          <React.Fragment key={i}>
            <span className="absolute rounded-full" style={{ left: 766, top: 561 + i * 27 + 5, width: 5, height: 5, background: ref.gold }} />
            <div className="absolute" style={{ left: 786, top: 561 + i * 27, fontSize: 15.5, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap' }}>{g}</div>
          </React.Fragment>
        ))}

        {/* ── CTA row ─────────────────────────────────────────────────── */}
        <div className="absolute" style={{ left: 80, right: 79, top: 692, height: 1, background: 'rgba(255,255,255,0.10)' }} />
        <DayButton primary onClick={onContinue} style={{ left: 80, top: 715, width: 363 }}>Continue day</DayButton>
        <DayButton onClick={() => onNav && onNav('stats')} style={{ left: 533, top: 715, width: 370 }}>Inspect book</DayButton>
        <DayButton onClick={() => onNav && onNav('markets')} style={{ left: 983, top: 715, width: 372 }}>Review markets</DayButton>
        <div className="absolute" style={{ left: 80, right: 79, top: 792, height: 1, background: 'rgba(255,255,255,0.10)' }} />

        {/* ── Footer ──────────────────────────────────────────────────── */}
        <div className="absolute flex items-center" style={{ left: 0, right: 0, top: 817, justifyContent: 'center', gap: 20 }}>
          <span className="flex items-center justify-center" style={{ height: 16, overflow: 'visible' }}><BarsGlyph height={20} /></span>
          <span style={{ fontSize: 15.5, color: ref.faint, lineHeight: 1 }}>All markets. Real data. Real decisions.</span>
        </div>
      </motion.div>
    </div>
  )
}
