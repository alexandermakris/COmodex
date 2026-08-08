// TradeThesisExecution.jsx — the trade ticket as a full screen, per
// design/references/05_Trade_Thesis_Execution.png (1672×941 canvas,
// scaled by 1448/1672 ≈ 0.866, +43px down to clear the in-game chrome).
//
// execution-art.jpg is the reference's refinery art (origin 1080,100,
// 566×210 native) pre-scaled to 490×182 at extraction time.
//
// Mounted as the decision stage of event days (04 → 03 → this). Confirm
// dispatches the store's real OPEN_POSITION action — rank caps, journal,
// thesis bonus and objectives all behave exactly as the modal ticket.
// "Neutral" direction turns Confirm into "Stand aside" (no trade).

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useStore, currentPnL } from '../state/store.jsx'
import { RefIcon, BarsGlyph, ref } from './shared/RefKit.jsx'
import { sfx } from '../utils/sound.js'
import { COMMODITIES } from '../engine/commodities.js'
import { rankById } from '../engine/ranks.js'
import { deskPoolForFirm } from '../data/firms.js'
import { eventFiringToday } from './KeyEventOpening.jsx'
import { motion as mo } from '../styles/tokens.js'

const GROUP_ICONS = { energy: 'flame', metals: 'ingot', grains: 'leaf', softs: 'leaf' }
const SIZE_STEPS = [0.25, 0.5, 0.75, 1]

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

function PillRow({ top, options, value, onPick }) {
  return (
    <div className="absolute flex" style={{ left: 205, top, gap: 10 }}>
      {options.map(o => {
        const active = o === value
        return (
          <button key={o} onClick={() => { sfx.click(); onPick(o) }}
            className="transition-colors"
            style={{
              height: 34, padding: '0 18px', borderRadius: 8, fontSize: 14, lineHeight: '32px',
              color: active ? ref.gold : '#A6A5A9', fontWeight: active ? 500 : 400,
              border: `1px solid ${active ? 'rgba(238,183,101,0.8)' : 'rgba(255,255,255,0.14)'}`,
              background: active ? 'rgba(238,183,101,0.06)' : 'transparent', whiteSpace: 'nowrap',
            }}>
            {o}
          </button>
        )
      })}
    </div>
  )
}

export default function TradeThesisExecution({ onDone, onNav, commodity = null }) {
  const { state, dispatch } = useStore()
  const rank = rankById(state.rank)
  const ev = useMemo(() => eventFiringToday(state), [state.dayIndex])

  // Event-relevant commodity from the desk pool (energy events pick the
  // pool's energy name; otherwise the desk's primary market).
  const commodityId = useMemo(() => {
    if (commodity && COMMODITIES[commodity]) return commodity
    const pool = deskPoolForFirm(state.firmId)
    if (ev?.category) {
      const match = pool.find(id => COMMODITIES[id]?.group === ev.category)
      if (match) return match
    }
    return pool[0] || 'CRUDE'
  }, [state.firmId, ev, commodity])
  const cm = COMMODITIES[commodityId] || {}
  const price = state.prices?.[commodityId] || cm.base || 100
  const hist = state.history?.priceHistory?.[commodityId] || []
  const prev = hist.length > 1 ? hist[hist.length - 2].price : price
  const chg = price - prev
  const chgPct = prev ? (chg / prev) * 100 : 0

  // Thesis inputs.
  const [direction, setDirection] = useState('Bullish')
  const [driver, setDriver] = useState('Supply')
  const [catalyst, setCatalyst] = useState(ev?.title?.toLowerCase().includes('opec') ? 'OPEC' : 'Inventory')
  const [confidence, setConfidence] = useState('Medium')
  const [horizon, setHorizon] = useState('Several days')
  const [note, setNote] = useState('')
  const [sizeStep, setSizeStep] = useState(1) // index into SIZE_STEPS (default 50%)
  const [range, setRange] = useState('3M')

  // Sizing against real rank/book limits (mirrors the reducer's caps).
  const equity = state.cash + (Number.isFinite(currentPnL(state)) ? currentPnL(state) : 0)
  const sizePct = Math.round((rank?.maxSizePct || 10) * SIZE_STEPS[sizeStep])
  let notional = equity * (sizePct / 100)
  const bookCap = typeof state.bookSize === 'number' ? state.bookSize : rank?.bookSize
  if (bookCap != null) notional = Math.min(notional, bookCap)
  const qty = price ? notional / price : 0
  const unit = cm.unit || 'lots'

  // Desk math for the stat cells: ~1-week 2σ move from the commodity's vol.
  const vol = cm.vol || 0.015
  const move2s = 2 * vol * Math.sqrt(5)
  const downside = notional * move2s
  const target = direction === 'Bearish' ? price * (1 - move2s) : price * (1 + move2s)
  const exposure = (state.positions || []).reduce((a, p) => a + Math.abs((p.notional ?? (p.qty || 0) * (p.entryPrice || 0))), 0)
  const riskUsed = bookCap ? ((exposure + notional) / (bookCap * (rank?.maxLeverage || 1))) * 100 : 0
  const fmtN = (n) => `$${Math.round(n).toLocaleString('en-US')}`
  const confDots = { Low: 2, Medium: 3, High: 4 }[confidence] || 3

  const neutral = direction === 'Neutral'
  const canTrade = !neutral && (state.positions?.length || 0) < (rank?.maxPositions || 1)

  const confirm = () => {
    sfx.click()
    if (!neutral && canTrade) {
      const reasoning = `${direction} on ${cm.name || commodityId}: ${driver.toLowerCase()}-driven, ${catalyst} catalyst, ${confidence.toLowerCase()} confidence, horizon ${horizon.toLowerCase()}. ${note.trim()}`.trim()
      dispatch({
        type: 'OPEN_POSITION',
        payload: {
          commodityId,
          direction: direction === 'Bearish' ? 'short' : 'long',
          sizePct,
          leverage: 1,
          reasoning,
          thesis: note.trim() || null,
        },
      })
    }
    onDone && onDone()
  }

  // Chart: real price history tail per selected range.
  const RANGE_POINTS = { '1D': 2, '1W': 7, '1M': 22, '3M': 66, '1Y': 252 }
  const chart = useMemo(() => {
    const tail = hist.slice(-(RANGE_POINTS[range] || 66))
    if (tail.length < 2) return null
    const w = 646, h = 118
    const lo = Math.min(...tail.map(p => p.price)), hi = Math.max(...tail.map(p => p.price))
    const span = hi - lo || 1
    const pts = tail.map((p, i) => `${(i / (tail.length - 1)) * w},${h - ((p.price - lo) / span) * h}`).join(' ')
    return { pts, lo, hi, w, h, days: [tail[0].day, tail[tail.length - 1].day] }
  }, [hist, range])

  const rowY = [273, 343.5, 413, 483, 552.5]
  const rows = [
    { icon: 'trend', label: 'Direction', options: ['Bullish', 'Bearish', 'Neutral'], value: direction, set: setDirection },
    { icon: 'droplet', label: 'Driver', options: ['Demand', 'Supply', 'Macro', 'Geopolitical'], value: driver, set: setDriver },
    { icon: 'globe', label: 'Catalyst', options: ['Inventory', 'OPEC', 'Geopolitical', 'Seasonal'], value: catalyst, set: setCatalyst },
    { icon: 'pie', label: 'Confidence', options: ['Low', 'Medium', 'High'], value: confidence, set: setConfidence },
    { icon: 'doc', label: 'Horizon', options: ['Intraday', '1–3 days', 'Several days', '1–2 weeks'], value: horizon, set: setHorizon },
  ]

  const cells = [
    { icon: 'wallet', label: 'Position size', value: `${Math.round(qty).toLocaleString('en-US')} ${unit}`, sub: fmtN(notional) },
    { icon: 'trend', label: 'Hedge', value: 'None', sub: 'Outright exposure' },
    { icon: 'droplet', label: 'Est. downside', value: `$${(direction === 'Bearish' ? target : price * (1 - move2s)).toFixed(2)}`, sub: `(−${fmtN(downside)})` },
    { icon: 'doc', label: 'Risk limit used', value: `${riskUsed.toFixed(2)}%`, sub: `of ${fmtN(bookCap * (rank?.maxLeverage || 1))}` },
    { icon: 'pie', label: 'Reward / Risk', value: '2 : 1', sub: `Est. target $${target.toFixed(2)}` },
    { icon: 'shield', label: 'Confidence', value: confidence, sub: null, dots: confDots },
  ]

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 1448, minHeight: 858, background: ref.bg }}>
      <motion.div {...mo.fadeUp} className="absolute inset-0">
        {/* ── Left: trade thesis ─────────────────────────────────────── */}
        <div className="absolute" style={{ left: 22, top: 130, width: 621, height: 636, borderRadius: 12, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.55)' }} />
        <Label top={167} left={67}>Trade thesis</Label>
        <div className="absolute" style={{ left: 67, top: 195, fontFamily: ref.serif, fontSize: 27, fontWeight: 500, color: '#FCFBFA', lineHeight: 1, whiteSpace: 'nowrap' }}>
          Build your edge. Define the trade.
        </div>
        {rows.map((r, i) => (
          <React.Fragment key={r.label}>
            <Ring left={67} top={rowY[i] - 8} icon={r.icon} size={38} iconSize={16} />
            <div className="absolute" style={{ left: 119, top: rowY[i] + 4, fontSize: 15, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap' }}>{r.label}</div>
            <PillRow top={rowY[i] - 3} options={r.options} value={r.value} onPick={r.set} />
          </React.Fragment>
        ))}
        <Ring left={67} top={614} icon="doc" size={38} iconSize={16} />
        <div className="absolute" style={{ left: 119, top: 626, fontSize: 15, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap' }}>Thesis note</div>
        <textarea
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder={`Why this trade? What would prove you wrong? (${ev?.title || 'today'}: write the desk's view — longer notes earn knowledge.)`}
          className="absolute resize-none focus:outline-none"
          style={{ left: 205, top: 610, width: 405, height: 84, background: 'transparent', border: '1px solid rgba(255,255,255,0.10)', borderRadius: 8, padding: '10px 12px', fontSize: 13.5, color: '#D3D2D2', lineHeight: '20px', fontFamily: ref.sans }}
        />
        <div className="absolute flex items-center" style={{ left: 67, top: 726, gap: 9, color: '#85858A' }}>
          <RefIcon name="check-circle" size={16} stroke={1.5} />
          <span style={{ fontSize: 13.5, lineHeight: 1 }}>Review all inputs before confirming your trade.</span>
        </div>

        {/* ── Right: execution ───────────────────────────────────────── */}
        <div className="absolute overflow-hidden" style={{ left: 656, top: 130, width: 770, height: 636, borderRadius: 12, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.55)' }}>
          <motion.img {...mo.fadeIn} src="/home/execution-art.jpg" alt="" className="hidden lg:block absolute pointer-events-none"
            style={{
              right: 0, top: 0, width: 490, height: 182,
              WebkitMaskImage: 'linear-gradient(to right, transparent 0, #000 110px), linear-gradient(to top, transparent 0, #000 60px)',
              WebkitMaskComposite: 'source-in',
              maskImage: 'linear-gradient(to right, transparent 0, #000 110px), linear-gradient(to top, transparent 0, #000 60px)',
              maskComposite: 'intersect',
            }} />
        </div>
        <Label top={167} left={723}>Execution</Label>
        <div className="absolute" style={{ left: 723, top: 194, fontFamily: ref.serif, fontSize: 31, fontWeight: 500, color: '#FCFBFA', lineHeight: 1, whiteSpace: 'nowrap' }}>
          {cm.name || commodityId}
        </div>
        <div className="absolute" style={{ left: 724, top: 239, fontSize: 14.5, color: '#9B9BA0', lineHeight: 1 }}>Current price</div>
        <div className="absolute flex items-baseline" style={{ left: 723, top: 262, gap: 13 }}>
          <span style={{ fontFamily: ref.serif, fontSize: 31, fontWeight: 500, color: '#FCFBFA', lineHeight: 1 }}>${price.toFixed(2)}</span>
          <span style={{ fontSize: 14.5, color: chg >= 0 ? '#52BD82' : '#E06C6C', lineHeight: 1 }}>
            {chg >= 0 ? '+' : ''}{chg.toFixed(2)} ({chg >= 0 ? '+' : ''}{chgPct.toFixed(2)}%)
          </span>
        </div>

        {/* Stat cells: 2 rows × 3 cols */}
        {cells.map((c, i) => {
          const col = i % 3, row = Math.floor(i / 3)
          const x = 701 + col * 240, y = 334 + row * 91
          return (
            <React.Fragment key={c.label}>
              <Ring left={x} top={y} size={36} icon={c.icon} iconSize={15} />
              <div className="absolute" style={{ left: x + 48, top: y + 1, fontSize: 13, color: '#9B9BA0', lineHeight: 1, whiteSpace: 'nowrap' }}>{c.label}</div>
              <div className="absolute" style={{ left: x + 48, top: y + 20, fontFamily: ref.serif, fontSize: 18.5, fontWeight: 500, color: '#FCFBFA', lineHeight: 1, whiteSpace: 'nowrap' }}>{c.value}</div>
              {c.sub && <div className="absolute" style={{ left: x + 48, top: y + 45, fontSize: 12.5, color: '#85858A', lineHeight: 1, whiteSpace: 'nowrap' }}>{c.sub}</div>}
              {c.dots != null && (
                <div className="absolute flex" style={{ left: x + 48, top: y + 46, gap: 6 }}>
                  {[0, 1, 2, 3, 4].map(d => (
                    <span key={d} className="rounded-full" style={{ width: 8, height: 8, background: d < c.dots ? ref.gold : 'rgba(255,255,255,0.18)' }} />
                  ))}
                </div>
              )}
            </React.Fragment>
          )
        })}

        {/* Chart */}
        <div className="absolute" style={{ left: 703, top: 517, fontFamily: ref.sans, fontSize: 12.5, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: ref.gold, lineHeight: 1 }}>
          {(cm.name || commodityId)} price <span style={{ color: '#85858A', textTransform: 'none', letterSpacing: 0 }}>(USD/{unit})</span>
        </div>
        <div className="absolute flex" style={{ right: 60, top: 511, gap: 6 }}>
          {Object.keys(RANGE_POINTS).map(r => (
            <button key={r} onClick={() => { sfx.click(); setRange(r) }}
              style={{ fontSize: 12.5, padding: '4px 8px', borderRadius: 6, lineHeight: 1, color: r === range ? ref.gold : '#85858A', border: `1px solid ${r === range ? 'rgba(238,183,101,0.6)' : 'transparent'}` }}>
              {r}
            </button>
          ))}
        </div>
        {chart ? (
          <svg className="absolute" style={{ left: 710, top: 540 }} width={chart.w} height={chart.h + 22} viewBox={`0 0 ${chart.w} ${chart.h + 22}`}>
            {[0, 0.5, 1].map(f => (
              <line key={f} x1="0" x2={chart.w} y1={chart.h * f} y2={chart.h * f} stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
            ))}
            <polyline points={chart.pts} fill="none" stroke={ref.gold} strokeWidth="1.6" strokeLinejoin="round" />
            <text x="2" y="10" fill="#85858A" fontSize="10.5">{chart.hi.toFixed(0)}</text>
            <text x="2" y={chart.h - 3} fill="#85858A" fontSize="10.5">{chart.lo.toFixed(0)}</text>
            <text x="0" y={chart.h + 16} fill="#5F6165" fontSize="10.5">D{chart.days[0]}</text>
            <text x={chart.w - 34} y={chart.h + 16} fill="#5F6165" fontSize="10.5">D{chart.days[1]}</text>
            <rect x={chart.w - 52} y={parseFloat(chart.pts.split(' ').pop().split(',')[1]) - 9} width="50" height="16" rx="3" fill={ref.gold} />
            <text x={chart.w - 46} y={parseFloat(chart.pts.split(' ').pop().split(',')[1]) + 3} fill="#0A0E14" fontSize="10.5" fontWeight="700">{price.toFixed(2)}</text>
          </svg>
        ) : (
          <div className="absolute" style={{ left: 710, top: 585, fontSize: 13.5, color: '#5F6165' }}>Price history unavailable for this market.</div>
        )}

        {/* Confirm + adjust */}
        <button onClick={confirm}
          className="absolute flex items-center justify-center transition-colors"
          style={{ left: 691, top: 699, width: 331, height: 47, borderRadius: 9, border: `1px solid ${neutral || canTrade ? 'rgba(238,183,101,0.75)' : 'rgba(255,255,255,0.18)'}`, gap: 14, opacity: neutral || canTrade ? 1 : 0.55 }}
          onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(238,183,101,1)')}
          onMouseLeave={e => (e.currentTarget.style.borderColor = neutral || canTrade ? 'rgba(238,183,101,0.75)' : 'rgba(255,255,255,0.18)')}>
          <span style={{ fontFamily: ref.serif, fontSize: 19, fontWeight: 500, color: ref.gold, lineHeight: 1 }}>
            {neutral ? 'Stand aside' : canTrade ? 'Confirm trade' : 'Book is full'}
          </span>
          <span className="flex items-center" style={{ color: ref.gold, height: 19, overflow: 'visible' }}><RefIcon name="arrow" size={24} stroke={1.7} /></span>
        </button>
        <button onClick={() => { sfx.click(); setSizeStep(s => (s + 1) % SIZE_STEPS.length) }}
          className="absolute"
          style={{ left: 1060, top: 713, fontSize: 15.5, color: '#A9A9AE', lineHeight: 1, borderBottom: '1px solid rgba(255,255,255,0.28)', paddingBottom: 7, whiteSpace: 'nowrap' }}
          title="Cycle position size">
          Adjust size · {Math.round(SIZE_STEPS[sizeStep] * 100)}%
        </button>

        {/* Footer */}
        <div className="absolute" style={{ left: 22, right: 22, top: 790, height: 1, background: 'rgba(255,255,255,0.10)' }} />
        <div className="absolute flex items-center" style={{ left: 0, right: 0, top: 815, justifyContent: 'center', gap: 20 }}>
          <span className="flex items-center justify-center" style={{ height: 16, overflow: 'visible' }}><BarsGlyph height={20} /></span>
          <span style={{ fontSize: 15.5, color: ref.faint, lineHeight: 1 }}>All markets. Real data. Real decisions.</span>
        </div>
      </motion.div>
    </div>
  )
}
