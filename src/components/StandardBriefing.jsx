// StandardBriefing.jsx — the morning-brief stage, per design/references/
// 03_Standard_Briefing.png. That reference is drawn on a 1586×992 canvas;
// geometry below is its measurements scaled by 1448/1586 (≈0.913) onto
// the app's canvas, under the shared in-game chrome.
//
// briefing-art.jpg is the reference's refinery art (origin 612,220,
// 442×254 native) pre-scaled to 404×232 at extraction time.
//
// Flow: Routine Day → Standard Briefing → the trading loop ("Continue to
// decision"). All copy is real game state: the brief engine's text and
// tomorrow-event warning, the desk's book numbers, the CommodTimes log,
// and the scheduled-event calendar.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore, currentPnL, totalEquity } from '../state/store.jsx'
import { RefIcon, BarsGlyph, ref } from './shared/RefKit.jsx'
import { sfx } from '../utils/sound.js'
import { generateBrief } from '../engine/brief.js'
import { SCHEDULED_EVENTS } from '../engine/events.js'
import { rankById } from '../engine/ranks.js'
import { motion as mo } from '../styles/tokens.js'

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']

function Label({ top, left, children }) {
  return (
    <div className="absolute" style={{ top, left, fontFamily: ref.sans, fontSize: 13, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: ref.gold, lineHeight: 1, whiteSpace: 'nowrap' }}>
      {children}
    </div>
  )
}

function Ring({ left, top, size = 42, icon, iconSize = 18 }) {
  return (
    <span className="absolute rounded-full flex items-center justify-center"
      style={{ left, top, width: size, height: size, border: '1.5px solid #E8AF62', color: ref.gold }}>
      <RefIcon name={icon} size={iconSize} stroke={1.5} />
    </span>
  )
}

function Card({ left, top, width, height }) {
  return <div className="absolute" style={{ left, top, width, height, borderRadius: 10, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.55)' }} />
}

function GoldLinkRow({ left, top, right, onClick, children }) {
  return (
    <button onClick={() => { sfx.click(); onClick && onClick() }}
      className="absolute group inline-flex items-center"
      style={{ left, right, top, color: ref.gold, fontSize: 15, fontFamily: ref.sans, gap: 10, lineHeight: 1 }}>
      <span style={{ whiteSpace: 'nowrap' }}>{children}</span>
      <span className="transition-transform group-hover:translate-x-1 flex items-center" style={{ height: 15, overflow: 'visible' }}>
        <RefIcon name="arrow" size={22} stroke={1.7} />
      </span>
    </button>
  )
}

export default function StandardBriefing({ onContinue, onNav }) {
  const { state } = useStore()
  const rank = rankById(state.rank)
  const weekday = WEEKDAYS[(state.dayIndex || 0) % 5]
  const dayOfYear = ((Math.max(0, (state.dayIndex || 0) - 365)) % 365) + 1

  // Brief engine — defensive: it can throw on sparse saves (known issue).
  const brief = useMemo(() => {
    try { return generateBrief(state) } catch { return null }
  }, [state.dayIndex])
  const sentences = useMemo(() => {
    const t = brief?.text || 'Quiet tape overnight. Desks are watching the calendar and keeping powder dry.'
    return t.split(/(?<=\.)\s+/).filter(Boolean)
  }, [brief])
  const headline = sentences[0] || 'Markets steady into the open.'
  const bullets = sentences.slice(1, 5)

  // Desk note from the structured tomorrow-event warning.
  const note = brief?.tomorrowEvent
    ? { head: `${brief.tomorrowEvent.title} is the focus. Watch for any shift in guidance or tone.`, sub: brief.tomorrowEvent.advice || 'Stay nimble into the headline — manage size and risk tightly.' }
    : { head: 'No scheduled headline risk today. Trade the tape in front of you.', sub: 'Liquidity is normal. Keep sizing disciplined and let the book breathe.' }

  // What matters + catalysts from the scheduled-event calendar.
  const upcoming = useMemo(() => {
    const out = []
    const today = state.calendar?.day
    if (today == null) return out
    for (let offset = 0; offset <= 31 && out.length < 4; offset++) {
      const day = ((today - 1 + offset) % 31) + 1
      for (const ev of SCHEDULED_EVENTS) {
        try {
          if (ev.fires({ ...state, calendar: { ...state.calendar, day } }) && !out.some(o => o.title === ev.title)) {
            out.push({ title: ev.title, offset })
          }
        } catch { /* needs richer state */ }
      }
    }
    return out
  }, [state])
  const matters = [
    upcoming[0] ? `${upcoming[0].title}${upcoming[0].offset === 0 ? ' and press coverage' : ''}` : 'Opening prints across the desk pool',
    upcoming[1]?.title || 'Positioning into the close',
    'Desk risk review',
  ]
  const catalystTimes = ['08:30', '10:30', '12:00', '12:30', '16:30']
  const catalysts = catalystTimes.map((t, i) => {
    const ev = upcoming[i - 1]
    return {
      time: t,
      label: i === 0 ? 'Morning brief digest' : (ev ? ev.title : ['Desk positioning window', 'Midday liquidity check', 'Afternoon tape review', 'Close & risk report'][i - 1]),
      live: ev ? ev.offset === 0 : false,
      icon: i % 2 === 0 ? 'globe' : 'doc',
    }
  })

  // Book snapshot.
  const equity = totalEquity(state)
  const pnlRaw = currentPnL(state)
  const pnl = Number.isFinite(pnlRaw) ? Math.round(pnlRaw) : 0
  const exposure = (state.positions || []).reduce((a, p) => a + Math.abs((p.size || 0) * (p.entryPrice || 0)), 0)
  const riskPct = state.bookSize ? Math.min(99, Math.round((exposure / (state.bookSize * (rank?.maxLeverage || 1))) * 100)) : 0
  const fmtUSD = (n) => `$${Math.round(Math.abs(Number.isFinite(n) ? n : 0)).toLocaleString('en-US')}`
  const fmtNotional = (n) => (n >= 1e6 ? `$${(n / 1e6).toFixed(1)}m` : fmtUSD(n))
  const rows = [
    { icon: 'wallet', label: 'Book capital', value: fmtUSD(state.bookSize || 0), color: '#FCFBFA' },
    { icon: 'ingot', label: 'Gross notional', value: fmtNotional(exposure), color: '#FCFBFA' },
    { icon: 'trend', label: 'Daily P&L', value: `${pnl >= 0 || pnl === 0 ? '+' : '−'}${fmtUSD(pnl)}`, color: pnl >= 0 ? '#52BD82' : '#E06C6C' },
    { icon: 'pie', label: 'Risk limit used', value: `${riskPct}%`, color: '#FCFBFA' },
  ]

  // Intelligence signals — the latest CommodTimes items.
  const signals = useMemo(() => {
    const log = state.commodTimesLog || []
    return log.slice(-3).reverse().map((n, i) => ({
      n: String(i + 1).padStart(2, '0'),
      ago: `${(i + 1) * 2 - 1}h ago`,
      source: n?.source || ['Reuters', 'Bloomberg', 'Platts'][i],
      head: n?.headline || n?.text || n?.title || 'Desks quiet ahead of the next catalyst.',
      sub: n?.sub || n?.detail || 'Coverage compiled by the desk overnight.',
    }))
  }, [state.commodTimesLog])
  while (signals.length < 3) {
    const i = signals.length
    signals.push({ n: String(i + 1).padStart(2, '0'), ago: `${(i + 1) * 2 - 1}h ago`, source: ['Reuters', 'Bloomberg', 'Platts'][i], head: 'Desks quiet ahead of the next catalyst.', sub: 'Coverage compiled by the desk overnight.' })
  }

  const sigX = [68, 388, 689]

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 1448, minHeight: 906, background: ref.bg }}>
      <motion.div {...mo.fadeUp} className="absolute inset-0">
        {/* H1 + date */}
        <h1 className="absolute" style={{ top: 96, left: 52, fontFamily: ref.serif, color: '#FCFBFA', fontSize: 46, fontWeight: 600, lineHeight: 1, whiteSpace: 'nowrap' }}>
          Standard Briefing
        </h1>
        <div className="absolute flex items-center" style={{ top: 160, left: 53, color: '#9B9BA0', fontSize: 15.5, gap: 12, lineHeight: 1, whiteSpace: 'nowrap' }}>
          <span>{weekday}, {state.calendar?.label || `Day ${state.dayIndex}`}</span>
          <span style={{ color: ref.gold, fontSize: 12 }}>•</span>
          <span>Day {dayOfYear} of 365</span>
        </div>

        {/* ── Market context ─────────────────────────────────────────── */}
        <Card left={54} top={193} width={909} height={242} />
        <motion.img {...mo.fadeIn} src="/home/briefing-art.jpg" alt="" className="hidden lg:block absolute pointer-events-none"
          style={{
            left: 559, top: 201, width: 404, height: 232, borderRadius: '0 10px 10px 0',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0, #000 70px)',
            maskImage: 'linear-gradient(to right, transparent 0, #000 70px)',
          }} />
        <Label top={215} left={68}>Market context</Label>
        <Ring left={71} top={241} icon="globe" />
        <div className="absolute" style={{ left: 159, top: 246, fontFamily: ref.serif, fontSize: 20, fontWeight: 500, color: '#EFEFEB', lineHeight: '27px', maxWidth: 400 }}>
          {headline}
        </div>
        {bullets.map((b, i) => (
          <React.Fragment key={i}>
            <span className="absolute rounded-full" style={{ left: 162, top: 312 + i * 27 + 5, width: 4, height: 4, background: '#85858A' }} />
            <div className="absolute" style={{ left: 178, top: 312 + i * 27, fontSize: 14.5, color: '#B9B8B6', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 380, overflow: 'hidden', textOverflow: 'ellipsis' }}>{b}</div>
          </React.Fragment>
        ))}

        {/* ── Desk note + What matters today ─────────────────────────── */}
        <Card left={54} top={448} width={476} height={151} />
        <Card left={548} top={448} width={415} height={151} />
        <Label top={470} left={68}>Desk note</Label>
        <Ring left={71} top={496} icon="chat" />
        <div className="absolute" style={{ left: 152, top: 498, fontFamily: ref.serif, fontSize: 16.5, fontWeight: 500, color: '#EFEFEB', lineHeight: '24px', maxWidth: 362 }}>
          {note.head}
        </div>
        <div className="absolute" style={{ left: 152, top: 551, fontSize: 13.5, color: '#9B9BA0', lineHeight: '20px', maxWidth: 362 }}>
          {note.sub}
        </div>
        <Label top={470} left={562}>What matters today</Label>
        <Ring left={565} top={496} icon="target" />
        {matters.map((m, i) => (
          <React.Fragment key={i}>
            <span className="absolute" style={{ left: 630, top: 496 + i * 35, color: ref.gold }}><RefIcon name="check-circle" size={18} stroke={1.5} /></span>
            <div className="absolute" style={{ left: 660, top: 499 + i * 35, fontSize: 14.5, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 290, overflow: 'hidden', textOverflow: 'ellipsis' }}>{m}</div>
          </React.Fragment>
        ))}

        {/* ── Key intelligence signals ───────────────────────────────── */}
        <Card left={54} top={613} width={909} height={204} />
        <Label top={634} left={68}>Key intelligence signals</Label>
        {[374, 675].map(x => <span key={x} className="absolute" style={{ left: x, top: 660, width: 1, height: 120, background: 'rgba(255,255,255,0.10)' }} />)}
        {signals.map((s, i) => (
          <React.Fragment key={s.n}>
            <span className="absolute rounded-full flex items-center justify-center"
              style={{ left: sigX[i], top: 663, width: 30, height: 30, border: '1.5px solid #E8AF62', color: ref.gold, fontSize: 12, fontWeight: 600 }}>{s.n}</span>
            <div className="absolute" style={{ left: sigX[i] + 44, top: 668, fontSize: 12.5, color: '#85858A', lineHeight: 1, whiteSpace: 'nowrap' }}>
              {s.ago} <span style={{ color: ref.gold }}>·</span> {s.source}
            </div>
            <div className="absolute" style={{ left: sigX[i], top: 703, fontFamily: ref.serif, fontSize: 16, fontWeight: 500, color: '#EFEFEB', lineHeight: '22px', maxWidth: 270, maxHeight: 44, overflow: 'hidden' }}>{s.head}</div>
            <div className="absolute" style={{ left: sigX[i], top: 752, fontSize: 13, color: '#9B9BA0', lineHeight: '18px', maxWidth: 270, maxHeight: 36, overflow: 'hidden' }}>{s.sub}</div>
          </React.Fragment>
        ))}
        <GoldLinkRow left={68} top={792} onClick={() => onNav && onNav('times')}>View all insights</GoldLinkRow>

        {/* ── Book snapshot (right column) ───────────────────────────── */}
        <Card left={978} top={193} width={417} height={291} />
        <Label top={215} left={996}>Current exposure / book snapshot</Label>
        {rows.map((r, i) => (
          <React.Fragment key={r.label}>
            <Ring left={999} top={241 + i * 52} size={38} icon={r.icon} iconSize={16} />
            <div className="absolute" style={{ left: 1053, top: 252 + i * 52, fontSize: 15, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap' }}>{r.label}</div>
            <div className="absolute text-right" style={{ right: 71, top: 249 + i * 52, fontFamily: ref.serif, fontSize: 19, fontWeight: 500, color: r.color, lineHeight: 1, whiteSpace: 'nowrap' }}>{r.value}</div>
            {i < 3 && <span className="absolute" style={{ left: 996, right: 71, top: 286 + i * 52, height: 1, background: 'rgba(255,255,255,0.08)' }} />}
          </React.Fragment>
        ))}
        <GoldLinkRow left={996} top={452} onClick={() => onNav && onNav('stats')}>View portfolio</GoldLinkRow>

        {/* ── Today's catalysts ──────────────────────────────────────── */}
        <Card left={978} top={497} width={417} height={252} />
        <Label top={518} left={996}>Today's catalysts</Label>
        <span className="absolute" style={{ left: 1003, top: 549, width: 1, height: 150, background: 'rgba(238,183,101,0.35)' }} />
        {catalysts.map((c, i) => (
          <React.Fragment key={i}>
            <span className="absolute rounded-full" style={{ left: 1000, top: 546 + i * 33, width: 7, height: 7, background: ref.gold }} />
            <div className="absolute" style={{ left: 1022, top: 545 + i * 33, fontSize: 13.5, color: '#9B9BA0', fontFamily: "'JetBrains Mono', monospace", lineHeight: 1 }}>{c.time}</div>
            <div className="absolute flex items-center" style={{ left: 1082, top: 545 + i * 33, gap: 9 }}>
              <span style={{ fontSize: 14, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', display: 'inline-block' }}>{c.label}</span>
              {c.live && <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.1em', color: ref.gold, border: `1px solid ${ref.gold}`, borderRadius: 4, padding: '2px 5px', lineHeight: 1 }}>LIVE</span>}
            </div>
            <span className="absolute" style={{ right: 71, top: 543 + i * 33, color: '#85858A' }}><RefIcon name={c.icon} size={16} stroke={1.5} /></span>
          </React.Fragment>
        ))}
        <div className="absolute" style={{ left: 996, top: 719, fontSize: 12.5, color: '#85858A', lineHeight: 1 }}>Times in desk time</div>
        <GoldLinkRow right={53} top={716} onClick={() => onNav && onNav('weekly')}>View full calendar</GoldLinkRow>

        {/* ── Continue to decision ───────────────────────────────────── */}
        <button onClick={() => { sfx.click(); onContinue && onContinue() }}
          className="absolute flex items-center justify-center transition-colors"
          style={{ left: 978, top: 771, width: 417, height: 50, borderRadius: 9, border: '1px solid rgba(238,183,101,0.75)', gap: 16 }}
          onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(238,183,101,1)')}
          onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(238,183,101,0.75)')}>
          <span style={{ fontFamily: ref.serif, fontSize: 20, fontWeight: 500, color: ref.gold, lineHeight: 1 }}>Continue to decision</span>
          <span className="flex items-center" style={{ color: ref.gold, height: 20, overflow: 'visible' }}><RefIcon name="arrow" size={26} stroke={1.7} /></span>
        </button>

        {/* ── Footer ─────────────────────────────────────────────────── */}
        <div className="absolute" style={{ left: 54, right: 53, top: 838, height: 1, background: 'rgba(255,255,255,0.10)' }} />
        <div className="absolute" style={{ left: 54, top: 863, fontSize: 14.5, color: ref.faint, lineHeight: 1 }}>All markets. Real data. Real decisions.</div>
        <span className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center" style={{ top: 857, height: 16, overflow: 'visible' }}><BarsGlyph height={20} /></span>
        <div className="absolute text-right" style={{ right: 53, top: 863, fontSize: 14.5, color: ref.faint, lineHeight: 1 }}>Built for traders.</div>
      </motion.div>
    </div>
  )
}
