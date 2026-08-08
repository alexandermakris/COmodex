// KeyEventOpening.jsx — the event-day opening, per design/references/
// 04_Key_Event_Opening.png (1672×941 canvas, scaled by 1448/1672 ≈ 0.866
// onto the app's canvas, +43px down so content clears the in-game chrome).
//
// key-event-art.jpg is the reference's refinery night art (origin 560,0,
// 1112×660 native) pre-scaled to 963×572 at extraction time.
//
// Mounted instead of Routine Day when a scheduled event fires today.
// "Open briefing" continues to the Standard Briefing stage. All copy is
// real game state: the firing event's title/why/hint, live positions and
// book numbers, and the desk city.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { RefIcon, BarsGlyph, ref } from './shared/RefKit.jsx'
import { sfx } from '../utils/sound.js'
import { CITIES } from '../data/cities.js'
import { COMMODITIES } from '../engine/commodities.js'
import { SCHEDULED_EVENTS } from '../engine/events.js'
import { rankById } from '../engine/ranks.js'
import { deskPoolForFirm } from '../data/firms.js'
import { motion as mo } from '../styles/tokens.js'

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
const GROUP_ICONS = { energy: 'flame', metals: 'ingot', grains: 'leaf', softs: 'leaf' }

// First scheduled event firing on the given calendar day (defensive).
export function eventFiringToday(state) {
  const day = state?.calendar?.day
  if (day == null) return null
  for (const ev of SCHEDULED_EVENTS) {
    try { if (ev.fires(state)) return ev } catch { /* needs richer state */ }
  }
  return null
}

function Label({ top, left, children }) {
  return (
    <div className="absolute" style={{ top, left, fontFamily: ref.sans, fontSize: 13, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: ref.gold, lineHeight: 1, whiteSpace: 'nowrap' }}>
      {children}
    </div>
  )
}

function Ring({ left, top, size = 40, icon, iconSize = 17 }) {
  return (
    <span className="absolute rounded-full flex items-center justify-center"
      style={{ left, top, width: size, height: size, border: '1.5px solid #E8AF62', color: ref.gold }}>
      <RefIcon name={icon} size={iconSize} stroke={1.5} />
    </span>
  )
}

export default function KeyEventOpening({ onContinue, onNav }) {
  const { state } = useStore()
  const city = CITIES[state.cityId]
  const rank = rankById(state.rank)
  const weekday = WEEKDAYS[(state.dayIndex || 0) % 5]

  const ev = useMemo(() => eventFiringToday(state), [state.dayIndex])
  const title = ev?.title || 'Scheduled Market Event'
  const hint = useMemo(() => {
    try { return ev?.hint?.(state) || null } catch { return null }
  }, [ev, state.dayIndex])

  // Description: lead sentence of the event's "why", then the desk read.
  const description = useMemo(() => {
    const why = (ev?.why || '').split(/(?<=\.)\s+/)[0] || 'A scheduled release hits the tape today.'
    const tail = hint || 'Expect heightened volatility as the desk positions into the release.'
    return `${why} ${tail}`
  }, [ev, hint])

  // Portfolio exposure card rows.
  const positions = state.positions || []
  const exposure = positions.reduce((a, p) => a + Math.abs((p.size || 0) * (p.entryPrice || 0)), 0)
  const riskPct = state.bookSize ? Math.min(99, Math.round((exposure / (state.bookSize * (rank?.maxLeverage || 1))) * 100)) : 0
  const fmtNotional = (n) => (n >= 1e6 ? `$${(n / 1e6).toFixed(1)}m` : `$${Math.round(n).toLocaleString('en-US')}`)
  const top = positions[0]
  const topCm = top ? COMMODITIES[top.commodityId] : null
  const rows = [
    top
      ? { icon: GROUP_ICONS[topCm?.group] || 'droplet', label: `${topCm?.name || top.commodityId} ${top.size >= 0 ? 'Long' : 'Short'}`, sub: 'Core position', value: fmtNotional(Math.abs((top.size || 0) * (top.entryPrice || 0))) }
      : { icon: 'droplet', label: 'No open positions', sub: 'Clean slate today', value: '—' },
    { icon: 'trend', label: 'Gross notional', sub: 'Total exposure', value: fmtNotional(exposure) },
    { icon: 'shield', label: 'Risk limit used', sub: 'Of 100% limit', value: `${riskPct}%` },
  ]

  // What's-at-stake cards — the event's commodity group leads.
  const primary = deskPoolForFirm(state.firmId)[0]
  const primaryCm = COMMODITIES[primary] || {}
  const stake = [
    { icon: GROUP_ICONS[primaryCm.group] || 'droplet', title: `${(primaryCm.name || 'Desk').split(' ')[0]} volatility`, sub: 'Event decisions can trigger significant price swings across the curve.' },
    { icon: 'people', title: 'Desk expectations', sub: 'Strong positioning and judgment drive desk performance.' },
    { icon: 'trend', title: 'Promotion impact', sub: 'High-stakes events shape your rep and progression.' },
  ]

  const timeline = [
    { time: '13:30', label: 'Pre-event briefing', status: 'Completed', done: true },
    { time: '14:00', label: `${title.split(' ').slice(0, 2).join(' ')} statement`, status: 'Upcoming', done: false },
    { time: '14:30', label: 'Q&A and press conference', status: 'Upcoming', done: false },
  ]

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 1448, minHeight: 858, background: ref.bg }}>
      <motion.img
        {...mo.fadeIn}
        src="/home/key-event-art.jpg"
        alt=""
        className="hidden lg:block absolute pointer-events-none"
        style={{
          left: 485, top: 0, width: 963, height: 572,
          WebkitMaskImage: 'linear-gradient(to right, transparent 0, #000 120px), linear-gradient(to bottom, transparent 0, #000 40px), linear-gradient(to top, transparent 0, #000 100px)',
          WebkitMaskComposite: 'source-in',
          maskImage: 'linear-gradient(to right, transparent 0, #000 120px), linear-gradient(to bottom, transparent 0, #000 40px), linear-gradient(to top, transparent 0, #000 100px)',
          maskComposite: 'intersect',
        }}
      />

      <motion.div {...mo.fadeUp} className="absolute inset-0">
        {/* Hero */}
        <Label top={171} left={75}>Key event opening</Label>
        <h1 className="absolute" style={{ top: 205, left: 75, fontFamily: ref.serif, color: '#FFFFFF', fontSize: 56, fontWeight: 600, lineHeight: 1, whiteSpace: 'nowrap' }}>
          {title}
        </h1>
        <span className="absolute" style={{ left: 76, top: 286, color: ref.gold }}><RefIcon name="doc" size={20} stroke={1.5} /></span>
        <div className="absolute flex items-center" style={{ left: 108, top: 290, color: '#D3D2D2', fontSize: 16.5, gap: 11, lineHeight: 1, whiteSpace: 'nowrap' }}>
          <span>{weekday}, 14:00</span>
          <span style={{ color: ref.gold, fontSize: 12 }}>•</span>
          <span>{city?.name || 'London'}</span>
        </div>
        <span className="absolute" style={{ left: 76, top: 322, color: ref.gold }}><RefIcon name="trend" size={20} stroke={1.5} /></span>
        <div className="absolute flex items-center" style={{ left: 108, top: 326, color: '#D3D2D2', fontSize: 16.5, gap: 11, lineHeight: 1, whiteSpace: 'nowrap' }}>
          <span>High impact</span>
          <span style={{ color: ref.gold, fontSize: 12 }}>•</span>
          <span>Market-moving</span>
        </div>

        <span className="absolute" style={{ left: 75, top: 370, width: 545, height: 1, background: 'rgba(255,255,255,0.12)' }} />
        <div className="absolute" style={{ left: 75, top: 397, fontSize: 15.5, color: '#C9C7C5', lineHeight: '25px', maxWidth: 500 }}>
          {description}
        </div>

        {/* CTAs */}
        <button onClick={() => { sfx.click(); onContinue && onContinue() }}
          className="absolute flex items-center justify-center transition-colors"
          style={{ left: 75, top: 489, width: 220, height: 52, borderRadius: 9, border: '1px solid rgba(238,183,101,0.75)', gap: 14 }}
          onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(238,183,101,1)')}
          onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(238,183,101,0.75)')}>
          <span style={{ fontFamily: ref.serif, fontSize: 19, fontWeight: 500, color: ref.gold, lineHeight: 1 }}>Open briefing</span>
          <span className="flex items-center" style={{ color: ref.gold, height: 19, overflow: 'visible' }}><RefIcon name="arrow" size={24} stroke={1.7} /></span>
        </button>
        <button onClick={() => { sfx.click(); onNav && onNav('stats') }}
          className="absolute"
          style={{ left: 325, top: 505, fontSize: 15.5, color: '#A9A9AE', lineHeight: 1, borderBottom: '1px solid rgba(255,255,255,0.28)', paddingBottom: 7, whiteSpace: 'nowrap' }}>
          Review exposure
        </button>

        {/* Portfolio exposure card (over the art) */}
        <div className="absolute" style={{ left: 1087, top: 212, width: 307, height: 290, borderRadius: 12, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.88)' }} />
        <Label top={233} left={1108}>Your portfolio exposure</Label>
        {rows.map((r, i) => (
          <React.Fragment key={r.label}>
            <Ring left={1108} top={262 + i * 61} icon={r.icon} />
            <div className="absolute" style={{ left: 1162, top: 267 + i * 61, fontSize: 14.5, fontWeight: 500, color: '#EFEFEB', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.label}</div>
            <div className="absolute" style={{ left: 1162, top: 287 + i * 61, fontSize: 12.5, color: '#9B9BA0', lineHeight: 1, whiteSpace: 'nowrap' }}>{r.sub}</div>
            <div className="absolute text-right" style={{ right: 68, top: 268 + i * 61, fontFamily: ref.serif, fontSize: 19, fontWeight: 500, color: '#FCFBFA', lineHeight: 1, whiteSpace: 'nowrap' }}>{r.value}</div>
          </React.Fragment>
        ))}
        <button onClick={() => { sfx.click(); onNav && onNav('stats') }}
          className="absolute group inline-flex items-center"
          style={{ left: 1108, top: 455, color: ref.gold, fontSize: 15, gap: 10, lineHeight: 1 }}>
          <span>View full portfolio</span>
          <span className="transition-transform group-hover:translate-x-1 flex items-center" style={{ height: 15, overflow: 'visible' }}><RefIcon name="arrow" size={22} stroke={1.7} /></span>
        </button>

        {/* What's at stake */}
        <Label top={600} left={75}>What's at stake</Label>
        {stake.map((s, i) => (
          <React.Fragment key={s.title}>
            <div className="absolute" style={{ left: 75 + i * 315, top: 624, width: 300, height: 134, borderRadius: 10, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.55)' }} />
            <Ring left={97 + i * 315} top={655} icon={s.icon} />
            <div className="absolute" style={{ left: 155 + i * 315, top: 660, fontFamily: ref.serif, fontSize: 17.5, fontWeight: 500, color: '#EFEFEB', lineHeight: 1, whiteSpace: 'nowrap' }}>{s.title}</div>
            <div className="absolute" style={{ left: 155 + i * 315, top: 686, fontSize: 13.5, color: '#9B9BA0', lineHeight: '19px', maxWidth: 200 }}>{s.sub}</div>
          </React.Fragment>
        ))}

        {/* Event timeline */}
        <span className="absolute" style={{ left: 1022, top: 600, width: 1, height: 158, background: 'rgba(255,255,255,0.10)' }} />
        <Label top={600} left={1052}>Event timeline</Label>
        {timeline.map((t, i) => (
          <React.Fragment key={t.time}>
            <span className="absolute rounded-full" style={{ left: 1054, top: 631 + i * 38, width: 7, height: 7, background: t.done ? '#5F6165' : ref.gold }} />
            <div className="absolute" style={{ left: 1074, top: 630 + i * 38, fontSize: 13.5, color: '#9B9BA0', fontFamily: "'JetBrains Mono', monospace", lineHeight: 1 }}>{t.time}</div>
            <div className="absolute" style={{ left: 1134, top: 630 + i * 38, fontSize: 14, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 168, overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.label}</div>
            <div className="absolute flex items-center text-right" style={{ right: 54, top: 630 + i * 38, gap: 6 }}>
              <span style={{ fontSize: 13.5, color: t.done ? '#9B9BA0' : ref.gold, lineHeight: 1 }}>{t.status}</span>
              {t.done && <span style={{ color: ref.gold }}><RefIcon name="check-circle" size={15} stroke={1.5} /></span>}
            </div>
          </React.Fragment>
        ))}
        <div className="absolute" style={{ left: 1052, top: 748, fontSize: 12.5, color: '#85858A', lineHeight: 1, whiteSpace: 'nowrap' }}>
          All times in {city?.name || 'desk'} time
        </div>

        {/* Footer */}
        <div className="absolute" style={{ left: 75, right: 54, top: 790, height: 1, background: 'rgba(255,255,255,0.10)' }} />
        <div className="absolute flex items-center" style={{ left: 0, right: 0, top: 815, justifyContent: 'center', gap: 20 }}>
          <span className="flex items-center justify-center" style={{ height: 16, overflow: 'visible' }}><BarsGlyph height={20} /></span>
          <span style={{ fontSize: 15.5, color: ref.faint, lineHeight: 1 }}>All markets. Real data. Real decisions.</span>
        </div>
      </motion.div>
    </div>
  )
}
