// LiveMarketReaction.jsx — the live event-response screen, per design/
// references/06_Live_Market_Reaction.png (1672×941 canvas, scaled by
// 1448/1672 ≈ 0.866, +43px down to clear the in-game chrome).
//
// Mounted after the decision stage on event days. Every number is real:
// the day's event-log outcome, live prices (the engine applies the event
// at day start), the freshly-opened position's marks and unrealized P&L,
// exposure vs the desk limit, and vol-derived VaR. The intraday line is a
// deterministic interpolation between yesterday's close and the live
// price (seeded by the save's own seed — no randomness at render).
//
// Actions are real dispatches: ADD opens more of the same direction,
// HEDGE opens the offsetting position, TAKE PROFIT closes the book's
// event position. HOLD just continues to the desk loop.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { RefIcon, BarsGlyph, ref } from './shared/RefKit.jsx'
import { sfx } from '../utils/sound.js'
import { COMMODITIES } from '../engine/commodities.js'
import { rankById } from '../engine/ranks.js'
import { deskPoolForFirm } from '../data/firms.js'
import { eventFiringToday } from './KeyEventOpening.jsx'
import { motion as mo } from '../styles/tokens.js'

const RED = '#E0564C'
const GREEN = '#52BD82'

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function Label({ top, left, children, color = ref.gold }) {
  return (
    <div className="absolute" style={{ top, left, fontFamily: ref.sans, fontSize: 13, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color, lineHeight: 1, whiteSpace: 'nowrap' }}>
      {children}
    </div>
  )
}

function LivePill({ left, top, right }) {
  return (
    <span className="absolute" style={{ left, right, top, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: ref.gold, border: `1px solid ${ref.gold}`, borderRadius: 4, padding: '3px 7px', lineHeight: 1 }}>
      LIVE
    </span>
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

export default function LiveMarketReaction({ onDone }) {
  const { state, dispatch } = useStore()
  const rank = rankById(state.rank)
  const ev = useMemo(() => eventFiringToday(state), [state.dayIndex])

  // The event position: opened today if possible, else the biggest book line.
  const positions = state.positions || []
  const pos = positions.filter(p => p.openedDay === state.dayIndex).pop()
    || positions[positions.length - 1] || null
  const commodityId = pos?.commodityId || deskPoolForFirm(state.firmId)[0] || 'CRUDE'
  const cm = COMMODITIES[commodityId] || {}
  const price = state.prices?.[commodityId] || cm.base || 100
  const hist = state.history?.priceHistory?.[commodityId] || []
  const prevClose = hist.length > 1 ? hist[hist.length - 2].price : price
  const chg = price - prevClose
  const chgPct = prevClose ? (chg / prevClose) * 100 : 0
  const down = chg < 0
  const moveColor = down ? RED : GREEN

  // Today's event-log outcome (the engine wrote it at day start).
  const outcome = useMemo(() => {
    const log = state.eventLog || []
    const today = log.filter(e => (e.day ?? e.dayIndex) === state.dayIndex)
    const entry = today[today.length - 1] || log[log.length - 1]
    return entry?.text || entry?.log || `${ev?.title || 'Event'} outcome hits the tape.`
  }, [state.eventLog, state.dayIndex, ev])

  // Position marks.
  const dir = pos?.direction === 'short' ? -1 : 1
  const qty = pos?.qty || 0
  const entry = pos?.entryPrice || price
  const unrealized = pos ? (price - entry) * qty * dir : 0
  const upnlPct = pos?.notional ? (unrealized / pos.notional) * 100 : 0
  const upColor = unrealized >= 0 ? GREEN : RED
  const fmtN = (n) => `${n < 0 ? '−' : ''}$${Math.round(Math.abs(n)).toLocaleString('en-US')}`
  const unit = cm.unit || 'lots'

  // Exposure + risk.
  const exposure = positions.reduce((a, p) => a + Math.abs(p.notional ?? (p.qty || 0) * (p.entryPrice || 0)), 0)
  const bookCap = (typeof state.bookSize === 'number' ? state.bookSize : rank?.bookSize) || 1
  const maxAllow = bookCap * (rank?.maxLeverage || 1)
  const heat = Math.min(100, Math.round((exposure / maxAllow) * 100))
  const netQty = positions.filter(p => p.commodityId === commodityId).reduce((a, p) => a + (p.qty || 0) * (p.direction === 'short' ? -1 : 1), 0)
  const varDay = 1.65 * (cm.vol || 0.015) * exposure
  const concentration = pos && exposure ? Math.abs(pos.notional || 0) / exposure : 0

  // Deterministic intraday path from prev close to the live price.
  const chart = useMemo(() => {
    const rnd = mulberry32(((state.seed || 1) ^ (state.dayIndex || 1)) >>> 0)
    const N = 90, w = 770, h = 130
    const pts = []
    let noise = 0
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1)
      // most of the event move lands in the final quarter of the session
      const drift = prevClose + chg * (t < 0.72 ? t * 0.35 : 0.252 + ((t - 0.72) / 0.28) * 0.748)
      noise = noise * 0.82 + (rnd() - 0.5) * Math.abs(chg || price * 0.004) * 0.5
      pts.push(drift + (i === N - 1 ? 0 : noise))
    }
    const lo = Math.min(...pts), hi = Math.max(...pts)
    const span = hi - lo || 1
    const path = pts.map((p, i) => `${(i / (N - 1)) * w},${h - ((p - lo) / span) * h}`).join(' ')
    const endY = h - ((pts[N - 1] - lo) / span) * h
    // sparkline for the P&L card mirrors the same path scaled
    const sw = 190, sh = 64
    const spark = pts.map((p, i) => `${(i / (N - 1)) * sw},${sh - (((p - lo) / span) * sh * dir + (dir < 0 ? sh * 0 : 0))}`)
    const sparkPath = (dir >= 0 ? pts : pts.map(p => hi - (p - lo))).map((p, i) => `${(i / (N - 1)) * sw},${sh - (((p - lo) / span) * sh)}`).join(' ')
    return { path, endY, lo, hi, w, h, sparkPath, sw, sh }
  }, [prevClose, chg, price, state.seed, state.dayIndex, dir])

  const times = ['09:30', '10:00', '10:30', '11:00', '11:30', '12:00']

  const canAdd = positions.length < (rank?.maxPositions || 1)
  const act = (kind) => {
    sfx.click()
    if (kind === 'add' && canAdd && pos) {
      dispatch({ type: 'OPEN_POSITION', payload: { commodityId, direction: pos.direction, sizePct: Math.max(2, Math.round((rank?.maxSizePct || 10) / 4)), leverage: 1, reasoning: `Adding to the ${pos.direction} into the ${ev?.title || 'event'} move.`, thesis: null } })
    }
    if (kind === 'hedge' && canAdd && pos) {
      dispatch({ type: 'OPEN_POSITION', payload: { commodityId, direction: pos.direction === 'short' ? 'long' : 'short', sizePct: Math.max(2, Math.round((rank?.maxSizePct || 10) / 4)), leverage: 1, reasoning: `Hedging the ${pos.direction} ${commodityId} book after the ${ev?.title || 'event'}.`, thesis: null } })
    }
    if (kind === 'take' && pos) {
      dispatch({ type: 'CLOSE_POSITION', id: pos.id })
    }
    onDone && onDone()
  }

  const actions = [
    { key: 'hold', icon: 'doc', label: 'Hold', sub: 'Maintain current position', enabled: true },
    { key: 'add', icon: 'trend', label: 'Add', sub: `Increase ${pos?.direction || 'long'} exposure`, enabled: canAdd && !!pos },
    { key: 'hedge', icon: 'shield', label: 'Hedge', sub: 'Reduce downside risk', enabled: canAdd && !!pos },
    { key: 'take', icon: 'target', label: unrealized >= 0 ? 'Take profit' : 'Cut position', sub: unrealized >= 0 ? 'Lock in gains' : 'Stop the bleed', enabled: !!pos },
  ]
  const actX = [69, 390, 727, 1045]
  const actW = [303, 320, 302, 316]

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 1448, minHeight: 858, background: ref.bg }}>
      <motion.div {...mo.fadeUp} className="absolute inset-0">
        <Label top={132} left={69}>Live market reaction</Label>
        <h1 className="absolute" style={{ top: 151, left: 69, fontFamily: ref.serif, color: '#FCFBFA', fontSize: 46, fontWeight: 600, lineHeight: 1, whiteSpace: 'nowrap' }}>
          Market Reaction
        </h1>
        <div className="absolute" style={{ top: 216, left: 70, fontSize: 16.5, color: '#B9B8B6', lineHeight: 1, whiteSpace: 'nowrap' }}>
          Live response to: {ev?.title || 'scheduled event'}
        </div>

        {/* LIVE ticker band */}
        <div className="absolute flex items-center" style={{ left: 69, top: 243, width: 1310, height: 38, borderRadius: 8, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.55)', padding: '0 14px', gap: 12 }}>
          <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: ref.gold, border: `1px solid ${ref.gold}`, borderRadius: 4, padding: '3px 7px', lineHeight: 1 }}>LIVE</span>
          <span className="rounded-full" style={{ width: 5, height: 5, background: ref.gold }} />
          <span style={{ fontFamily: ref.sans, fontSize: 13, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: ref.gold, lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 560, overflow: 'hidden', textOverflow: 'ellipsis' }}>{outcome}</span>
          <span style={{ width: 1, height: 16, background: 'rgba(255,255,255,0.18)' }} />
          <span style={{ fontSize: 13.5, color: '#B9B8B6', lineHeight: 1, whiteSpace: 'nowrap' }}>Markets reacting. Volatility accelerating.</span>
          <span className="flex-1" />
          <span style={{ fontSize: 13, color: '#85858A', lineHeight: 1 }}>2m ago</span>
        </div>

        {/* Price chart card */}
        <div className="absolute" style={{ left: 69, top: 294, width: 810, height: 253, borderRadius: 12, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.55)' }} />
        <Label top={317} left={87} color="#D3D2D2">{(cm.name || commodityId)} (front month)</Label>
        <div className="absolute flex items-baseline" style={{ left: 87, top: 338, gap: 12 }}>
          <span style={{ fontFamily: ref.serif, fontSize: 29, fontWeight: 500, color: '#FCFBFA', lineHeight: 1 }}>${price.toFixed(2)}</span>
          <span style={{ fontSize: 14.5, color: moveColor, lineHeight: 1 }}>{chg >= 0 ? '+' : ''}{chg.toFixed(2)} ({chg >= 0 ? '+' : ''}{chgPct.toFixed(2)}%)</span>
        </div>
        <div className="absolute" style={{ left: 88, top: 376, fontSize: 12.5, color: '#85858A', lineHeight: 1 }}>Live</div>
        <div className="absolute flex items-center" style={{ right: 592, top: 317, gap: 10 }}>
          <span style={{ fontSize: 14, color: moveColor, lineHeight: 1 }}>{down ? '▼' : '▲'} {chgPct.toFixed(2)}%</span>
          <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', color: ref.gold, border: `1px solid ${ref.gold}`, borderRadius: 4, padding: '3px 7px', lineHeight: 1 }}>LIVE</span>
        </div>
        <svg className="absolute" style={{ left: 87, top: 398 }} width={chart.w} height={chart.h + 24} viewBox={`0 0 ${chart.w} ${chart.h + 24}`}>
          <defs>
            <linearGradient id="reactFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={moveColor} stopOpacity="0.22" />
              <stop offset="100%" stopColor={moveColor} stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.2, 0.45, 0.7, 0.95].map(f => (
            <line key={f} x1="0" x2={chart.w} y1={chart.h * f} y2={chart.h * f} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          ))}
          <polygon points={`0,${chart.h} ${chart.path} ${chart.w},${chart.h}`} fill="url(#reactFill)" />
          <polyline points={chart.path} fill="none" stroke={moveColor} strokeWidth="1.7" strokeLinejoin="round" />
          <circle cx={chart.w} cy={chart.endY} r="3.5" fill={moveColor} />
          {[chart.hi, (chart.hi + chart.lo) / 2, chart.lo].map((v, i) => (
            <text key={i} x={chart.w - 4} y={12 + i * (chart.h - 18) / 2} fill="#85858A" fontSize="10.5" textAnchor="end">{v.toFixed(2)}</text>
          ))}
          {times.map((t, i) => (
            <text key={t} x={(i / (times.length - 1)) * (chart.w - 40)} y={chart.h + 17} fill="#5F6165" fontSize="10.5">{t}</text>
          ))}
          <rect x={chart.w - 56} y={Math.max(2, chart.endY - 9)} width="54" height="17" rx="3" fill={moveColor} />
          <text x={chart.w - 50} y={Math.max(2, chart.endY - 9) + 12.5} fill="#0A0E14" fontSize="10.5" fontWeight="700">{price.toFixed(2)}</text>
        </svg>

        {/* Position P&L card */}
        <div className="absolute" style={{ left: 901, top: 294, width: 460, height: 253, borderRadius: 12, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.55)' }} />
        <Label top={317} left={919} color="#D3D2D2">Your position P&L</Label>
        <LivePill left={1091} top={312} />
        <div className="absolute" style={{ left: 919, top: 347, fontSize: 13.5, color: '#9B9BA0', lineHeight: 1 }}>Current P&L</div>
        <div className="absolute" style={{ left: 918, top: 369, fontFamily: ref.serif, fontSize: 33, fontWeight: 500, color: upColor, lineHeight: 1, whiteSpace: 'nowrap' }}>
          {pos ? fmtN(unrealized) : '—'}
        </div>
        <div className="absolute" style={{ left: 920, top: 411, fontSize: 14, color: upColor, lineHeight: 1 }}>
          {pos ? `${unrealized >= 0 ? '+' : '−'}${Math.abs(upnlPct).toFixed(2)}%` : 'No open event position'}
        </div>
        {pos && (
          <svg className="absolute" style={{ left: 1145, top: 349 }} width={chart.sw} height={chart.sh} viewBox={`0 0 ${chart.sw} ${chart.sh}`}>
            <polyline points={chart.sparkPath} fill="none" stroke={upColor} strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        )}
        <span className="absolute" style={{ left: 919, right: 105, top: 440, height: 1, background: 'rgba(255,255,255,0.08)' }} />
        {[
          { l: 'Position', v: pos ? `${pos.direction === 'short' ? 'Short' : 'Long'} ${Math.round(qty).toLocaleString('en-US')} ${unit}` : '—', x: 919 },
          { l: 'Mark price', v: `$${price.toFixed(2)}`, x: 1145 },
          { l: 'Entry price', v: pos ? `$${entry.toFixed(2)}` : '—', x: 919, y: 1 },
          { l: 'Unrealized P&L', v: pos ? fmtN(unrealized) : '—', x: 1145, y: 1, c: upColor },
        ].map((r, i) => (
          <React.Fragment key={r.l}>
            <div className="absolute" style={{ left: r.x, top: 456 + (r.y ? 46 : 0), fontSize: 12.5, color: '#85858A', lineHeight: 1 }}>{r.l}</div>
            <div className="absolute" style={{ left: r.x, top: 473 + (r.y ? 46 : 0), fontSize: 15, fontWeight: 500, color: r.c || '#EFEFEB', lineHeight: 1, whiteSpace: 'nowrap' }}>{r.v}</div>
          </React.Fragment>
        ))}

        {/* Middle info cards */}
        {[{ x: 69, w: 414 }, { x: 498, w: 394 }, { x: 905, w: 456 }].map((c, i) => (
          <div key={i} className="absolute" style={{ left: c.x, top: 561, width: c.w, height: 138, borderRadius: 12, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.55)' }} />
        ))}
        <Ring left={87} top={583} icon="doc" />
        <Label top={588} left={143} color="#D3D2D2">New information</Label>
        <div className="absolute" style={{ left: 143, top: 611, fontSize: 13.5, color: '#B9B8B6', lineHeight: '19px', maxWidth: 320, maxHeight: 38, overflow: 'hidden' }}>{outcome}</div>
        <div className="absolute" style={{ left: 143, top: 664, fontSize: 13.5, color: down ? RED : GREEN, lineHeight: 1 }}>Impact: {down ? 'Bearish' : 'Bullish'}</div>
        <div className="absolute" style={{ left: 400, top: 664, fontSize: 12.5, color: '#85858A', lineHeight: 1 }}>2m ago</div>

        <Ring left={516} top={583} icon="droplet" />
        <Label top={588} left={572} color="#D3D2D2">Current exposure</Label>
        <div className="absolute" style={{ left: 572, top: 613, fontSize: 12.5, color: '#85858A', lineHeight: 1 }}>Net {netQty >= 0 ? 'long' : 'short'}</div>
        <div className="absolute" style={{ left: 572, top: 631, fontFamily: ref.serif, fontSize: 20, fontWeight: 500, color: '#FCFBFA', lineHeight: 1, whiteSpace: 'nowrap' }}>
          {Math.round(Math.abs(netQty)).toLocaleString('en-US')} {unit}
        </div>
        <div className="absolute" style={{ left: 762, top: 613, fontSize: 12.5, color: '#85858A', lineHeight: 1 }}>Concentration</div>
        <div className="absolute" style={{ left: 762, top: 631, fontSize: 15.5, fontWeight: 500, color: concentration > 0.6 ? ref.gold : '#EFEFEB', lineHeight: 1 }}>
          {concentration > 0.6 ? 'High' : concentration > 0.3 ? 'Moderate' : 'Low'}
        </div>
        <div className="absolute" style={{ left: 572, top: 662, fontSize: 12.5, color: '#85858A', lineHeight: 1 }}>vs. max allowable</div>
        <div className="absolute" style={{ left: 572, top: 678, width: 220, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.10)' }}>
          <div style={{ width: `${heat}%`, height: 4, borderRadius: 2, background: `linear-gradient(to right, ${ref.gold}, ${heat > 70 ? RED : ref.gold})` }} />
        </div>
        <div className="absolute" style={{ left: 812, top: 673, fontSize: 15.5, fontWeight: 600, color: heat > 70 ? ref.gold : '#EFEFEB', lineHeight: 1 }}>{heat}%</div>

        <Ring left={923} top={583} icon="shield" />
        <Label top={588} left={979} color="#D3D2D2">Risk impact</Label>
        <div className="absolute" style={{ left: 979, top: 613, fontSize: 12.5, color: '#85858A', lineHeight: 1 }}>VaR (1-day, 95%)</div>
        <div className="absolute" style={{ left: 978, top: 631, fontFamily: ref.serif, fontSize: 20, fontWeight: 500, color: RED, lineHeight: 1, whiteSpace: 'nowrap' }}>−{`$${Math.round(varDay).toLocaleString('en-US')}`}</div>
        <div className="absolute" style={{ left: 1190, top: 613, fontSize: 12.5, color: '#85858A', lineHeight: 1 }}>Risk level</div>
        <div className="absolute" style={{ left: 1190, top: 631, fontSize: 15.5, fontWeight: 500, color: heat > 70 ? ref.gold : '#EFEFEB', lineHeight: 1 }}>
          {heat > 70 ? 'Elevated' : heat > 40 ? 'Moderate' : 'Contained'}
        </div>
        <div className="absolute" style={{ left: 979, top: 662, fontSize: 12.5, color: '#85858A', lineHeight: 1 }}>Portfolio heat</div>
        <div className="absolute" style={{ left: 979, top: 678, width: 300, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.10)' }}>
          <div style={{ width: `${heat}%`, height: 4, borderRadius: 2, background: RED }} />
        </div>
        <div className="absolute" style={{ left: 1310, top: 673, fontSize: 15.5, fontWeight: 600, color: RED, lineHeight: 1 }}>{heat}%</div>

        {/* Action row */}
        {actions.map((a, i) => (
          <button key={a.key} onClick={() => a.enabled && act(a.key)}
            className="absolute flex items-center transition-colors group"
            style={{ left: actX[i], top: 717, width: actW[i], height: 71, borderRadius: 12, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.55)', padding: '0 18px', gap: 14, opacity: a.enabled ? 1 : 0.45, cursor: a.enabled ? 'pointer' : 'default' }}
            onMouseEnter={e => { if (a.enabled) e.currentTarget.style.borderColor = 'rgba(238,183,101,0.7)' }}
            onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.13)')}>
            <span className="rounded-full flex items-center justify-center" style={{ width: 40, height: 40, border: '1.5px solid #E8AF62', color: ref.gold, flex: 'none' }}>
              <RefIcon name={a.icon} size={17} stroke={1.5} />
            </span>
            <span className="flex flex-col items-start" style={{ gap: 6 }}>
              <span style={{ fontFamily: ref.sans, fontSize: 13.5, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#FCFBFA', lineHeight: 1 }}>{a.label}</span>
              <span style={{ fontSize: 12.5, color: '#9B9BA0', lineHeight: 1, whiteSpace: 'nowrap' }}>{a.sub}</span>
            </span>
            <span className="flex-1" />
            <span className="transition-transform group-hover:translate-x-1 flex items-center" style={{ color: ref.gold }}>
              <RefIcon name="arrow" size={22} stroke={1.7} />
            </span>
          </button>
        ))}

        {/* Footer */}
        <div className="absolute" style={{ left: 69, top: 822, fontSize: 14.5, color: ref.faint, lineHeight: 1 }}>All markets. Real data. Real decisions.</div>
        <span className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center" style={{ top: 816, height: 16, overflow: 'visible' }}><BarsGlyph height={20} /></span>
        <div className="absolute text-right" style={{ right: 69, top: 822, fontSize: 14.5, color: ref.faint, lineHeight: 1 }}>Built for traders.</div>
      </motion.div>
    </div>
  )
}
