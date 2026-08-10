// EventResult.jsx — the morning-after event debrief, per design/
// references/07_Event_Result.png (1672×941, scaled ×0.866, +43px).
//
// event-result-art.jpg is the reference's refinery panorama (origin
// 620,60, 1052×410 native) pre-scaled to 911×355.
//
// Mounted as the first stage of the day AFTER a scheduled event fired.
// Verdicts are computed from what actually happened: yesterday's equity
// move, whether the book's direction matched the tape, and how hot the
// book ran into the release. Standing numbers mirror the Career Hub.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { RefIcon, ref, RefLabel, RefRing, RefCard, RefLinkRow, RefButton, RefFooter } from './shared/RefKit.jsx'
import { CITIES } from '../data/cities.js'
import { rankById, RANKS } from '../engine/ranks.js'
import { firmById } from '../data/firms.js'
import { eventsFiringOn, calendarFor, WEEKDAY_NAMES } from '../state/calendar.js'
import { motion as mo } from '../styles/tokens.js'

const GREEN = '#52BD82'
const RED = '#E0564C'

// The scheduled or city event that fired on the given absolute day index.
export function eventOnDay(state, absoluteDay) {
  if (absoluteDay == null) return null
  return eventsFiringOn(state, absoluteDay)[0] || null
}

export default function EventResult({ onContinue, onNav }) {
  const { state } = useStore()
  const city = CITIES[state.cityId]
  const rank = rankById(state.rank)
  const firm = firmById(state.firmId)
  // Header stamps when the debriefed event happened — yesterday.
  const weekday = WEEKDAY_NAMES[calendarFor((state.dayIndex || 1) - 1).dayOfWeek]

  const ev = useMemo(() => eventOnDay(state, (state.dayIndex || 1) - 1), [state.dayIndex])
  const title = ev?.title || 'Scheduled Market Event'

  // Yesterday's numbers.
  const yesterday = (state.dayIndex || 1) - 1
  const eq = state.equityHistory || []
  const eqAt = (d) => eq.filter(e => e.day <= d).pop()?.equity
  const before = eqAt(yesterday - 1) ?? state.initialCash
  const after = eqAt(yesterday) ?? before
  const impact = after - before
  // Memoized so their array identity is stable across renders — otherwise
  // both are freshly filtered every time, permanently defeating the
  // `judgment` memo below (which lists them as deps).
  const closedYesterday = useMemo(() => (state.closedTrades || []).filter(t => t.exitDay === yesterday), [state.closedTrades, yesterday])
  const posYesterday = useMemo(() => (state.positions || []).filter(p => p.openedDay <= yesterday), [state.positions, yesterday])

  // Judgment: did the book's direction match the event-day tape?
  const judgment = useMemo(() => {
    const lines = [...posYesterday, ...closedYesterday]
    if (!lines.length) return { v: 'Stood aside', c: '#D3D2D2', sub: 'No exposure into the event' }
    let score = 0
    for (const p of lines) {
      const h = state.history?.priceHistory?.[p.commodityId] || []
      const at = (d) => h.filter(x => x.day <= d).pop()?.price
      const a = at(yesterday - 1), b = at(yesterday)
      if (a && b) score += (b - a) * (p.direction === 'short' ? -1 : 1) * (p.qty || 1)
    }
    if (score > 0) return { v: 'Excellent', c: GREEN, sub: 'Directional call and timing' }
    if (score === 0) return { v: 'Flat', c: '#D3D2D2', sub: 'The tape went nowhere' }
    return { v: 'Fought the tape', c: RED, sub: 'Direction ran against you' }
  }, [posYesterday, closedYesterday, state.history, yesterday])

  // Risk discipline from book heat.
  const exposure = posYesterday.reduce((a, p) => a + Math.abs(p.notional ?? (p.qty || 0) * (p.entryPrice || 0)), 0)
  const maxAllow = ((typeof state.bookSize === 'number' ? state.bookSize : rank?.bookSize) || 1) * (rank?.maxLeverage || 1)
  const heat = Math.min(100, Math.round((exposure / maxAllow) * 100))
  const discipline = heat < 40 ? { v: 'Disciplined', c: GREEN, sub: 'Position sizing inside plan' }
    : heat < 75 ? { v: 'Moderate', c: ref.gold, sub: 'Position sizing above plan' }
    : { v: 'Aggressive', c: RED, sub: 'Book ran hot into the release' }

  // Standing (mirrors the hub).
  const statSum = Object.values(state.stats || {}).reduce((a, b) => a + (b || 0), 0)
  const level = Math.max(1, Math.floor(statSum / 10))
  const nextRank = RANKS.find(r => r.tier === (rank?.tier ?? 0) + 1) || null
  const nextGate = nextRank ? Object.values(nextRank.min || {}).reduce((a, b) => a + (b || 0), 0) : statSum
  const xp = statSum * 10
  const xpMax = Math.max(xp, nextGate * 10) || 10
  const reputation = state.reputation ?? 0
  const riskTrust = (state.mdBreachCount || 0) === 0 ? 'Good' : (state.mdBreachCount || 0) <= 2 ? 'Watch' : 'Strained'

  // Debrief copy from the real outcome.
  const debrief = useMemo(() => {
    const dirLine = judgment.v === 'Excellent'
      ? 'You read the release correctly and the book was on the right side of the move.'
      : judgment.v === 'Fought the tape'
        ? 'The release went against the book — the directional call did not hold.'
        : 'You carried no directional view into the release.'
    const sizeLine = heat >= 75
      ? 'Position sizing was aggressive, leaving little room for error.'
      : heat >= 40
        ? 'Position sizing ran above plan, adding volatility to the day.'
        : 'Sizing stayed disciplined, keeping the desk comfortable.'
    const pnlLine = impact >= 0
      ? `The day closed ${impact > 0 ? 'ahead' : 'flat'} after costs.`
      : 'The day closed underwater after costs.'
    return `${dirLine} ${sizeLine} ${pnlLine}`
  }, [judgment.v, heat, impact])

  // Next event — reads the calendar's precomputed lookahead (built once per
  // day advance in the reducer) rather than re-probing scheduled events.
  const nextEvent = useMemo(() => {
    const found = (state.calendar?.upcoming || []).find(u => u.daysAway >= 1)
    return found ? { title: found.title, days: found.daysAway } : null
  }, [state.calendar])

  const fmtN = (n) => `${n < 0 ? '−' : '+'}$${Math.round(Math.abs(n)).toLocaleString('en-US')}`
  const cardX = [69, 340, 601, 852, 1119]
  const cardW = [255, 245, 235, 251, 242]
  const cards = [
    { label: 'Financial impact', big: fmtN(impact), c: impact >= 0 ? GREEN : RED, sub: 'P&L after costs', ring: null },
    { label: 'Market judgment', big: judgment.v, c: judgment.c, sub: judgment.sub, ring: 'target' },
    { label: 'Risk discipline', big: discipline.v, c: discipline.c, sub: discipline.sub, ring: 'shield' },
    { label: `${(firm?.specialtyLabel || 'Desk').split(' ')[0]} reputation`, big: `${reputation} / 20`, c: '#EFEFEB', sub: 'Desk credibility standing', ring: 'globe' },
    { label: 'XP standing', big: xp.toLocaleString('en-US'), c: ref.gold, sub: `of ${xpMax.toLocaleString('en-US')} to next rank`, ring: null, xpRing: true },
  ]

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 1448, minHeight: 858, background: ref.bg }}>
      <motion.img {...mo.fadeIn} src="/home/event-result-art.jpg" alt="" className="hidden lg:block absolute pointer-events-none"
        style={{
          left: 537, top: 52, width: 911, height: 355,
          WebkitMaskImage: 'linear-gradient(to right, transparent 0, #000 110px), linear-gradient(to bottom, transparent 0, #000 36px), linear-gradient(to top, transparent 0, #000 80px)',
          WebkitMaskComposite: 'source-in',
          maskImage: 'linear-gradient(to right, transparent 0, #000 110px), linear-gradient(to bottom, transparent 0, #000 36px), linear-gradient(to top, transparent 0, #000 80px)',
          maskComposite: 'intersect',
        }} />

      <motion.div {...mo.fadeUp} className="absolute inset-0">
        <RefLabel top={158} left={84}>Event result</RefLabel>
        <h1 className="absolute" style={{ top: 182, left: 84, fontFamily: ref.serif, color: '#FCFBFA', fontSize: 54, fontWeight: 600, lineHeight: 1, whiteSpace: 'nowrap' }}>
          Event Complete
        </h1>
        <div className="absolute" style={{ top: 258, left: 85, fontSize: 18.5, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap' }}>{title}</div>
        <div className="absolute flex items-center" style={{ top: 296, left: 85, color: '#9B9BA0', fontSize: 14.5, gap: 13, lineHeight: 1, whiteSpace: 'nowrap' }}>
          <span>{city?.name || 'London'}</span>
          <span style={{ color: ref.gold, fontSize: 11 }}>•</span>
          <span>{weekday}, 14:00</span>
          <span style={{ color: ref.gold, fontSize: 11 }}>•</span>
          <span>Level {level}</span>
        </div>
        <div className="absolute" style={{ left: 84, top: 340, fontSize: 15.5, color: '#C9C7C5', lineHeight: '26px', maxWidth: 470 }}>
          {debrief}
        </div>

        {/* Career standing card */}
        <RefCard left={1148} top={107} width={247} height={270} style={{ background: 'rgba(7,16,23,0.88)' }} />
        <RefLabel top={128} left={1168} color="#D3D2D2">Career standing</RefLabel>
        <div className="absolute" style={{ left: 1168, top: 158, fontFamily: ref.serif, fontSize: 18.5, fontWeight: 500, color: '#EFEFEB', lineHeight: 1, whiteSpace: 'nowrap' }}>
          Level {level} <span style={{ color: ref.gold }}>·</span> {rank?.label || 'Trader'}
        </div>
        <div className="absolute" style={{ left: 1168, top: 184, fontSize: 13, color: '#979899', lineHeight: 1 }}>
          {xp.toLocaleString('en-US')} / {xpMax.toLocaleString('en-US')} XP
        </div>
        <div className="absolute" style={{ left: 1168, top: 206, width: 206, height: 3, borderRadius: 2, background: '#454140' }}>
          <div style={{ width: `${Math.round(Math.min(1, xp / xpMax) * 100)}%`, height: 3, borderRadius: 2, background: ref.gold }} />
        </div>
        {[
          { l: `${(firm?.specialtyLabel || 'Desk').split(' ')[0]} reputation`, v: `${reputation} / 20`, gold: false },
          { l: 'Risk trust', v: riskTrust, gold: riskTrust === 'Good' },
        ].map((r, i) => (
          <React.Fragment key={r.l}>
            <div className="absolute" style={{ left: 1168, top: 236 + i * 31, fontSize: 13.5, color: '#A6A5A9', lineHeight: 1, whiteSpace: 'nowrap' }}>{r.l}</div>
            <div className="absolute text-right" style={{ right: 73, top: 236 + i * 31, fontSize: 13.5, color: r.gold ? ref.gold : '#D6D3D4', lineHeight: 1 }}>{r.v}</div>
          </React.Fragment>
        ))}
        <RefLinkRow left={1168} top={330} size={14} onClick={() => onNav && onNav('me')}>View career progression</RefLinkRow>

        {/* Result cards */}
        {cards.map((c, i) => (
          <React.Fragment key={c.label}>
            <RefCard left={cardX[i]} top={456} width={cardW[i]} height={156} />
            <RefLabel top={478} left={cardX[i] + 20} color="#D3D2D2" size={12.5}>{c.label}</RefLabel>
            {c.ring && <RefRing left={cardX[i] + 20} top={508} size={46} icon={c.ring} iconSize={19} />}
            {c.xpRing && (
              <span className="absolute rounded-full flex items-center justify-center"
                style={{ left: cardX[i] + 20, top: 508, width: 46, height: 46, border: '1.5px solid #E8AF62', color: ref.gold, fontSize: 13, fontWeight: 700, letterSpacing: '0.04em' }}>XP</span>
            )}
            <div className="absolute" style={{ left: cardX[i] + (c.ring || c.xpRing ? 82 : 20), top: c.ring || c.xpRing ? 514 : 508, fontFamily: ref.serif, fontSize: 24, fontWeight: 500, color: c.c, lineHeight: 1, whiteSpace: 'nowrap' }}>{c.big}</div>
            <div className="absolute" style={{ left: cardX[i] + (c.ring || c.xpRing ? 82 : 20), top: c.ring || c.xpRing ? 548 : 550, fontSize: 12.5, color: '#9B9BA0', lineHeight: '17px', maxWidth: cardW[i] - (c.ring ? 100 : 40) }}>{c.sub}</div>
          </React.Fragment>
        ))}

        {/* Continue / review + next event */}
        <RefButton left={84} top={649} width={170} onClick={onContinue}>Continue</RefButton>
        <RefButton left={269} top={649} width={162} primary={false} onClick={() => onNav && onNav('journal')} style={{ gap: 0 }}>Review trade</RefButton>

        <RefCard left={652} top={637} width={743} height={110} />
        <RefLabel top={659} left={676}>Next event</RefLabel>
        <div className="absolute" style={{ left: 676, top: 684, fontFamily: ref.serif, fontSize: 24, fontWeight: 500, color: '#EFEFEB', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 330, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {nextEvent?.title || 'Quiet calendar'}
        </div>
        <div className="absolute" style={{ left: 676, top: 718, fontSize: 13.5, color: '#9B9BA0', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 350, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {nextEvent ? 'Scheduled market release on the desk calendar' : 'No scheduled releases inside the month'}
        </div>
        {nextEvent && (
          <>
            <div className="absolute text-center" style={{ left: 1052, top: 655, fontSize: 12.5, color: '#9B9BA0', lineHeight: 1 }}>In</div>
            <div className="absolute text-center" style={{ left: 1040, top: 672, width: 40, fontFamily: ref.serif, fontSize: 34, fontWeight: 500, color: '#FCFBFA', lineHeight: 1 }}>{nextEvent.days}</div>
            <div className="absolute text-center" style={{ left: 1043, top: 714, fontSize: 12.5, color: '#9B9BA0', lineHeight: 1 }}>days</div>
            <span className="absolute" style={{ left: 1116, top: 660, width: 1, height: 64, background: 'rgba(255,255,255,0.10)' }} />
            <span className="absolute" style={{ left: 1146, top: 664, color: ref.gold }}><RefIcon name="doc" size={20} stroke={1.5} /></span>
            <div className="absolute" style={{ left: 1180, top: 667, fontSize: 13.5, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap' }}>
              Day {(state.calendar?.day ?? 0) + nextEvent.days}
            </div>
            <div className="absolute" style={{ left: 1180, top: 687, fontSize: 12.5, color: '#85858A', lineHeight: 1, whiteSpace: 'nowrap' }}>All day · {city?.name || 'London'}</div>
            <RefLinkRow left={1180} top={712} size={13.5} onClick={() => onNav && onNav('weekly')}>View calendar</RefLinkRow>
          </>
        )}

        <RefFooter top={800} />
      </motion.div>
    </div>
  )
}
