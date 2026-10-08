// TradingTerminal.jsx — the trading floor, per the approved handoff.
//
// This is the screen where the game stops being a price-guessing app and
// starts being commodity trading. You don't buy "wheat"; you buy one ZWK7
// contract — 5,000 bushels, quoted in cents, ticking a quarter-cent at
// $12.50 a tick, margined at a fixed $2,310 a lot. The board is on the left,
// the instrument and its chart in the middle, the ticket on the right, and
// your working orders and fills along the bottom.
//
// Every domain rule from the handoff is enforced rather than decorated:
//   · notional comes from contract size, never from the tick multiplier
//   · margin is fixed dollars per lot; there is no leverage selector
//   · rank gates position count and VaR — not leverage
//   · the depth ladder can only sit on real tick boundaries
//   · futures mark to prior settlement, shown in the touch, chart and ticket
//   · at a daily price limit the market is locked and the ticket is refused
//   · physical differentials widen when the world event that causes it fires

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../../state/store.jsx'
import { COMMODITIES, EXCHANGES } from '../../engine/commodities.js'
import { CONTRACTS, tickValue } from '../../data/contracts.js'
import { rankById } from '../../engine/ranks.js'
import { getMandate } from '../../engine/mandate.js'
import {
  listedMonths, touchFor, depthLadder, sessionFor, priorSettle, limitState,
  vol30, dayVaR, varLimitFor, marginUsed, boardRows, curveFor, contractPrice,
  candlesFor, chartLabels, differentialsFor, squawkFor, priceTicket, maxLots,
  fmtPx, money, onTick,
} from '../../engine/terminal.js'
import { SERIF, SANS, INK } from './CareerShell.jsx'
import { sfx } from '../../utils/sound.js'
import './market-chart.js'

const MONO = "'JetBrains Mono', 'SF Mono', monospace"
const GOLD = '#C9A063', GOLD_B = '#E4C078', TITLE = '#D9B87C'
const TXT = '#EDE8DE', BODY = '#B4B4B2', DIM = '#8E8B86', FAINT = '#6E6B66'
const EDGE = '#3A3226', EDGE2 = '#2E2921'
const UP = '#5FA96B', UP_T = '#7DC489', DOWN = '#D9403D', DOWN_T = '#E4736F'

const chip = (on, pad) => ({
  fontFamily: MONO, fontSize: 9, letterSpacing: '0.1em', fontWeight: 600,
  padding: pad || '5px 9px', border: `1px solid ${on ? GOLD : EDGE}`,
  background: on ? GOLD : 'transparent', color: on ? '#0B0A09' : DIM, cursor: 'pointer',
})
const micro = (extra) => ({ fontFamily: MONO, fontSize: 9, letterSpacing: '0.2em', color: GOLD, ...extra })
const panel = { background: 'linear-gradient(180deg,#100E0C,#0B0A09)', border: `1px solid ${EDGE}` }

function Row({ label, value, color }) {
  return (
    <div className="flex justify-between items-baseline" style={{ padding: '5px 0',
      borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
      <span style={{ fontFamily: SANS, fontSize: 9.5, fontWeight: 600, letterSpacing: '0.14em', color: DIM }}>
        {label}</span>
      <span style={{ fontFamily: MONO, fontSize: 11, color: color || TXT }}>{value}</span>
    </div>
  )
}

export default function TradingTerminal({ commodityId, initialSector, onNav }) {
  const { state, dispatch } = useStore()
  const chartRef = useRef(null)
  const curveRef = useRef(null)

  const board = useMemo(() => boardRows(state), [state])
  const fallback = board.find(b => b.id === 'WHEAT')?.id || board[0]?.id
  const [sel, setSel] = useState(
    commodityId && CONTRACTS[commodityId] ? commodityId
      : (initialSector && board.find(b => b.sector === initialSector.toUpperCase())?.id) || fallback)
  const [sector, setSector] = useState(initialSector ? initialSector.toUpperCase() : 'ALL')
  const [tf, setTf] = useState('3M')
  const [side, setSide] = useState('buy')
  const [ord, setOrd] = useState('MKT')
  const [lmt, setLmt] = useState('')
  const [lots, setLots] = useState(1)
  const [mIdx, setMIdx] = useState(0)
  const [lTab, setLTab] = useState('DIFFS')
  const [rTab, setRTab] = useState('DEPTH')
  const [blot, setBlot] = useState('WORKING')

  const cm = COMMODITIES[sel] || {}
  const spec = CONTRACTS[sel]
  const dec = spec?.dec ?? 2

  const months = useMemo(() => listedMonths(state, sel), [state, sel])
  const curve = useMemo(() => curveFor(state, sel, months), [state, sel, months])
  const month = months[Math.min(mIdx, months.length - 1)] || null
  const cPx = useMemo(() => onTick(contractPrice(state, sel, mIdx, curve), spec?.tick || 0.01),
    [state, sel, mIdx, curve, spec])
  const touch = useMemo(() => touchFor(state, sel, cPx), [state, sel, cPx])
  const depth = useMemo(() => depthLadder(state, sel, touch), [state, sel, touch])
  const lim = useMemo(() => limitState(state, sel, cPx), [state, sel, cPx])
  const sess = sessionFor(sel)
  const vol = useMemo(() => vol30(state, sel), [state, sel])
  const diffs = useMemo(() => differentialsFor(state, sel), [state, sel])
  const squawk = useMemo(() => squawkFor(state, (cm.group || '').toUpperCase()), [state, cm.group])

  const orderPx = ord === 'LMT' && lmt ? onTick(parseFloat(lmt) || cPx, spec?.tick || 0.01)
    : side === 'buy' ? touch?.ask ?? cPx : touch?.bid ?? cPx
  const ticket = useMemo(() => priceTicket(state, sel, lots, orderPx), [state, sel, lots, orderPx])
  const capLots = useMemo(() => maxLots(state, sel, orderPx), [state, sel, orderPx])
  const rank = rankById(state.rank)

  const held = (state.positions || []).filter(p => p.commodityId === sel && p.type !== 'spread')
  const working = (state.workingOrders || [])
  const fills = [...(state.closedTrades || [])].slice(-6).reverse()
  const dayPnl = (state.dailyPnLHistory || []).slice(-1)[0]?.pnl ?? 0

  // Reset the ticket when the instrument changes.
  useEffect(() => { setLots(1); setMIdx(0); setLmt(''); setOrd('MKT') }, [sel])

  // ── charts ──
  useEffect(() => {
    const el = chartRef.current
    if (!el || !el.setCandles) return
    const cs = candlesFor(state, sel, tf)
    if (!cs.length) return
    el.setCandles(cs, {
      dec, ma: 20, labels: chartLabels(state, tf, cs.length), w: 802, h: 222,
      settle: lim.settle, limitUp: lim.up, limitDn: lim.dn,
    })
  }, [state, sel, tf, dec, lim.settle, lim.up, lim.dn])

  useEffect(() => {
    const el = curveRef.current
    if (!el || !el.setLine || lTab !== 'CURVE' || !curve.length) return
    el.setLine(curve, { dec, w: 396, h: 118 })
  }, [curve, dec, lTab])

  const basis = curve.length > 1 ? curve[1].value - curve[0].value : 0
  const settle = lim.settle
  const chgPct = settle ? ((cPx - settle) / settle) * 100 : 0
  const listBoard = board.filter(b => sector === 'ALL' || b.sector === sector)

  const submit = () => {
    if (!ticket || ticket.reject) return
    sfx.click()
    if (ord === 'LMT' && lmt) {
      dispatch({ type: 'PLACE_WORKING_ORDER', order: {
        // Sequential within the career, not a 4-digit random. The random form
        // had only 9,000 possible values and was written into persisted state,
        // so two live orders could collide — and CANCEL_WORKING_ORDER filters
        // by id, which would then cancel both at once.
        id: `W-${state.dayIndex}-${(state.workingOrders?.length || 0) + 1}`,
        side: side === 'buy' ? 'BUY' : 'SELL', lots, commodityId: sel,
        code: month?.code || cm.symbol, px: orderPx, dec, type: 'LMT',
        placedDay: state.dayIndex,
        // Sent knowingly: the ticket warned that this is past the MD's comfort.
        acknowledgeMdBreach: !!ticket.mdBreach,
      } })
      setLmt('')
      return
    }
    dispatch({ type: 'OPEN_POSITION', payload: {
      commodityId: sel,
      direction: side === 'buy' ? 'long' : 'short',
      sizePct: 0, leverage: 1,
      // The player saw the MD warning on the ticket and chose to send it.
      acknowledgeMdBreach: !!ticket.mdBreach,
      reasoning: `${side === 'buy' ? 'Bought' : 'Sold'} ${lots} ${month?.code || cm.symbol} at ${fmtPx(orderPx, dec)}. `
        + `${lots} × ${spec.size}, margin ${money(ticket.margin)}, 1-day VaR ${money(ticket.varUsed)}.`,
      contract: {
        lots, code: month?.code || cm.symbol, month: month?.name || null,
        price: orderPx, notional: ticket.notional, margin: ticket.margin,
        tickVal: tickValue(spec),
      },
    } })
  }

  const ctaLabel = ticket?.reject
    || `${ticket?.mdBreach ? 'SEND ANYWAY · ' : ''}${side === 'buy' ? 'BUY' : 'SELL'} ${lots} ${month?.code || cm.symbol} @ ${ord === 'MKT' ? fmtPx(orderPx, dec) : (lmt || 'LIMIT')}`
  const canSubmit = !!ticket && !ticket.reject

  return (
    <div className="absolute" style={{ left: 62, right: 62, top: 226, bottom: -30 }}>

      {/* ── title row ── */}
      <div className="flex items-end justify-between" style={{ height: 46, paddingBottom: 10 }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.28em', color: DIM }}>
            MARKETS · TRADING TERMINAL</div>
          <div style={{ fontFamily: SERIF, fontSize: 24, fontWeight: 500, letterSpacing: '0.12em',
            marginTop: 4, background: 'linear-gradient(90deg,#E4C078,#C9A063 55%,#9A7A4C)',
            WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>
            {(cm.name || '').toUpperCase()}
          </div>
        </div>
        <div className="flex items-center" style={{ gap: 9 }}>
          <span className="rounded-full" style={{ width: 7, height: 7,
            background: lim.locked ? DOWN : UP }} />
          <span style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '0.16em',
            color: lim.locked ? DOWN : DIM }}>
            {lim.locked
              ? `${lim.limitBid ? 'LIMIT BID · NO OFFERS' : 'LIMIT OFFERED · NO BIDS'} · ${sess.label}`
              : `OPEN · ${sess.label} · SETTLE ${sess.settle} ${sess.tz}`}
          </span>
        </div>
      </div>

      {/* ── three columns ── */}
      <div className="grid" style={{ gridTemplateColumns: '296px 1fr 378px', gap: 14,
        height: 560 }}>

        {/* ── THE BOARD ── */}
        <div className="relative overflow-hidden" style={panel}>
          <div className="flex" style={{ gap: 4, padding: '12px 12px 10px', flexWrap: 'wrap' }}>
            {['ALL', 'ENERGY', 'METALS', 'GRAINS', 'SOFTS'].map(s => (
              <button key={s} onClick={() => { sfx.click(); setSector(s) }} style={chip(sector === s)}>{s}</button>
            ))}
          </div>
          <div className="absolute overflow-y-auto" style={{ left: 0, right: 0, top: 46, bottom: 0 }}>
            {listBoard.map(b => {
              const on = b.id === sel
              return (
                <button key={b.id} onClick={() => { sfx.click(); setSel(b.id) }}
                  className="w-full flex items-center justify-between text-left"
                  style={{ padding: '8px 12px', cursor: 'pointer', background: on ? 'rgba(201,160,99,0.07)' : 'transparent',
                    borderLeft: `2px solid ${on ? GOLD : 'transparent'}`, border: 'none',
                    borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <span style={{ minWidth: 0 }}>
                    <span className="block" style={{ fontFamily: SANS, fontSize: 12, color: on ? GOLD_B : TXT,
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 150 }}>
                      {b.name}</span>
                    <span className="block" style={{ fontFamily: MONO, fontSize: 8.5, color: FAINT, marginTop: 2 }}>
                      {b.sym} · {b.exch}</span>
                  </span>
                  <span style={{ textAlign: 'right' }}>
                    <span className="block" style={{ fontFamily: MONO, fontSize: 11, color: TXT }}>
                      {fmtPx(b.px, b.dec)}</span>
                    <span className="block" style={{ fontFamily: MONO, fontSize: 9.5, marginTop: 2,
                      color: b.chg >= 0 ? UP : DOWN }}>
                      {b.chg >= 0 ? '+' : '−'}{Math.abs(b.chg).toFixed(2)}%</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* ── CENTRE ── */}
        <div className="relative overflow-hidden" style={{ ...panel, padding: '12px 14px' }}>
          {/* instrument header */}
          <div className="flex items-center" style={{ gap: 12 }}>
            <span className="flex items-center justify-center rounded-full" style={{ width: 34, height: 34,
              border: `1px solid ${GOLD}`, fontFamily: SERIF, fontSize: 12, color: GOLD_B, flexShrink: 0 }}>
              {cm.symbol}</span>
            <span style={{ fontFamily: SERIF, fontSize: 21, color: TXT }}>{cm.name}</span>
            <span className="flex" style={{ gap: 5 }}>
              {[cm.symbol, EXCHANGES[sel], (cm.group || '').toUpperCase()].filter(Boolean).map(c => (
                <span key={c} style={{ fontFamily: MONO, fontSize: 8.5, letterSpacing: '0.1em', color: BODY,
                  border: `1px solid ${EDGE}`, padding: '2px 6px' }}>{c}</span>
              ))}
            </span>
            <button onClick={() => { sfx.click(); dispatch({ type: 'TOGGLE_WATCHLIST', id: sel }) }}
              style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 17, color: (state.watchlist || []).includes(sel) ? GOLD_B : FAINT }}>
              {(state.watchlist || []).includes(sel) ? '★' : '☆'}
            </button>
          </div>

          {/* touch + contract */}
          <div className="flex items-stretch" style={{ gap: 10, marginTop: 10 }}>
            <div style={{ flex: 1, border: `1px solid rgba(217,64,61,0.35)`, padding: '6px 10px' }}>
              <div style={{ fontFamily: MONO, fontSize: 8.5, letterSpacing: '0.18em', color: DOWN_T }}>
                BID · {touch?.bidSize}</div>
              <div style={{ fontFamily: MONO, fontSize: 17, color: DOWN_T, marginTop: 2 }}>
                {fmtPx(touch?.bid, dec)}</div>
            </div>
            <div style={{ flex: 1.1, textAlign: 'center', padding: '4px 0' }}>
              <div style={{ fontFamily: SERIF, fontSize: 26, color: TXT, lineHeight: 1 }}>{fmtPx(cPx, dec)}</div>
              <div style={{ fontFamily: MONO, fontSize: 10, marginTop: 3, color: chgPct >= 0 ? UP : DOWN }}>
                {chgPct >= 0 ? '+' : '−'}{Math.abs(chgPct).toFixed(2)}% {chgPct >= 0 ? '▲' : '▼'}
              </div>
              <div style={{ fontFamily: MONO, fontSize: 8, color: FAINT, marginTop: 3, letterSpacing: '0.12em' }}>
                1 TICK SPREAD · STL {fmtPx(settle, dec)}
              </div>
            </div>
            <div style={{ flex: 1, border: `1px solid rgba(95,169,107,0.35)`, padding: '6px 10px', textAlign: 'right' }}>
              <div style={{ fontFamily: MONO, fontSize: 8.5, letterSpacing: '0.18em', color: UP_T }}>
                ASK · {touch?.askSize}</div>
              <div style={{ fontFamily: MONO, fontSize: 17, color: UP_T, marginTop: 2 }}>
                {fmtPx(touch?.ask, dec)}</div>
            </div>
            <div style={{ width: 168, borderLeft: `1px solid ${EDGE2}`, paddingLeft: 12 }}>
              <div style={{ fontFamily: MONO, fontSize: 11, color: GOLD_B }}>{month?.code || cm.symbol}</div>
              <div style={{ fontFamily: MONO, fontSize: 8.5, color: FAINT, marginTop: 3 }}>{spec?.size}</div>
              <div style={{ fontFamily: MONO, fontSize: 8.5, marginTop: 3,
                color: month && month.roll <= 5 ? DOWN : month && month.roll <= 10 ? GOLD_B : DIM }}>
                EXP {month?.expiry} · {month ? `ROLLS ${month.roll}D` : '—'}
              </div>
            </div>
          </div>

          {/* timeframe + chart */}
          <div className="flex items-center" style={{ gap: 6, marginTop: 10 }}>
            {['1W', '1M', '3M', '1Y'].map(t => (
              <button key={t} onClick={() => { sfx.click(); setTf(t) }} style={chip(tf === t, '5px 11px')}>{t}</button>
            ))}
            <span style={{ marginLeft: 'auto', fontFamily: MONO, fontSize: 8.5, letterSpacing: '0.14em', color: FAINT }}>
              MA20 · LAST · PRIOR SETTLE
            </span>
          </div>
          <market-chart ref={chartRef} data-role="main"
            style={{ display: 'block', width: '100%', height: '222px', marginTop: 6 }} />

          {/* stat strip */}
          <div className="grid" style={{ gridTemplateColumns: 'repeat(6, 1fr)', gap: 0, marginTop: 8,
            borderTop: `1px solid ${EDGE2}`, borderBottom: `1px solid ${EDGE2}` }}>
            {[['PRIOR SETTLE', fmtPx(settle, dec), BODY],
              ['VOLATILITY 30D', `${vol.toFixed(1)}%`, BODY],
              ['TICK VALUE', `$${tickValue(spec).toFixed(2)}`, BODY],
              ['CONTRACT SIZE', spec?.size || '—', BODY],
              ['INIT MARGIN/LOT', money(spec?.im || 0), BODY],
              ['M1/M2 SPREAD', `${basis >= 0 ? '+' : '−'}${fmtPx(Math.abs(basis), dec)}`, basis >= 0 ? UP : DOWN],
            ].map(([l, v, c]) => (
              <div key={l} style={{ padding: '7px 8px', borderRight: `1px solid ${EDGE2}` }}>
                <div style={{ fontFamily: SANS, fontSize: 8, fontWeight: 700, letterSpacing: '0.14em', color: FAINT }}>{l}</div>
                <div style={{ fontFamily: MONO, fontSize: 11, color: c, marginTop: 3 }}>{v}</div>
              </div>
            ))}
          </div>

          {/* two analytic panels */}
          <div className="grid" style={{ gridTemplateColumns: '1fr 370px', gap: 12, marginTop: 10 }}>
            <div>
              <div className="flex items-center" style={{ gap: 5, marginBottom: 7 }}>
                {[['DIFFS', 'PHYSICAL DIFFS'], ['CURVE', 'FUTURES CURVE']].map(([v, l]) => (
                  <button key={v} onClick={() => { sfx.click(); setLTab(v) }} style={chip(lTab === v, '4px 9px')}>{l}</button>
                ))}
                <span style={{ marginLeft: 'auto', fontFamily: MONO, fontSize: 8,
                  color: lTab === 'DIFFS' ? FAINT : (basis >= 0 ? UP : DOWN) }}>
                  {lTab === 'DIFFS' ? `VS ${month?.code || ''}` : (basis >= 0 ? 'CONTANGO' : 'BACKWARDATION')}
                </span>
              </div>
              {lTab === 'DIFFS' ? (
                diffs.length ? diffs.map(d => (
                  <div key={d.port} className="flex items-baseline justify-between"
                    style={{ padding: '5px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <span style={{ fontFamily: SANS, fontSize: 10.5, color: BODY, width: 120 }}>{d.port}</span>
                    <span style={{ fontFamily: MONO, fontSize: 10, color: d.diff >= 0 ? UP : DOWN, width: 54,
                      textAlign: 'right' }}>
                      {d.diff >= 0 ? '+' : '−'}{fmtPx(Math.abs(d.diff), dec)}</span>
                    <span style={{ fontFamily: MONO, fontSize: 10, color: TXT, width: 62, textAlign: 'right' }}>
                      {fmtPx(cPx + d.diff, dec)}</span>
                    <span style={{ fontFamily: SANS, fontSize: 9, flex: 1, textAlign: 'right',
                      color: d.hot ? DOWN : FAINT, whiteSpace: 'nowrap', overflow: 'hidden',
                      textOverflow: 'ellipsis', paddingLeft: 8 }}>{d.note}</span>
                  </div>
                )) : (
                  <div style={{ fontFamily: SANS, fontSize: 10.5, color: FAINT, paddingTop: 10 }}>
                    No physical market quoted against this contract.
                  </div>
                )
              ) : (
                <market-chart ref={curveRef} data-role="curve"
                  style={{ display: 'block', width: '100%', height: '118px' }} />
              )}
            </div>

            <div>
              <div className="flex items-center" style={{ gap: 5, marginBottom: 7 }}>
                {[['DEPTH', 'ORDER DEPTH'], ['NEWS', 'SQUAWK']].map(([v, l]) => (
                  <button key={v} onClick={() => { sfx.click(); setRTab(v) }} style={chip(rTab === v, '4px 9px')}>{l}</button>
                ))}
                <span style={{ marginLeft: 'auto', fontFamily: MONO, fontSize: 8, color: FAINT }}>
                  {rTab === 'DEPTH' ? 'BID / ASK' : `${squawk.length} LIVE`}
                </span>
              </div>
              {rTab === 'DEPTH' ? depth.map((d, i) => (
                <div key={i} className="flex items-center" style={{ gap: 6, padding: '3px 0' }}>
                  <span style={{ fontFamily: MONO, fontSize: 9, color: DIM, width: 30, textAlign: 'right' }}>{d.bidSz}</span>
                  <span style={{ width: 46, height: 8, background: 'rgba(217,64,61,0.10)', position: 'relative' }}>
                    <span style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: `${d.bidW}%`,
                      background: 'rgba(217,64,61,0.5)' }} /></span>
                  <span style={{ fontFamily: MONO, fontSize: 10, color: DOWN_T, width: 62, textAlign: 'right' }}>
                    {fmtPx(d.bidPx, dec)}</span>
                  <span style={{ fontFamily: MONO, fontSize: 10, color: UP_T, width: 62 }}>
                    {fmtPx(d.askPx, dec)}</span>
                  <span style={{ width: 46, height: 8, background: 'rgba(95,169,107,0.10)', position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${d.askW}%`,
                      background: 'rgba(95,169,107,0.5)' }} /></span>
                  <span style={{ fontFamily: MONO, fontSize: 9, color: DIM, width: 30 }}>{d.askSz}</span>
                </div>
              )) : squawk.map((c, i) => (
                <div key={i} className="flex" style={{ gap: 8, padding: '5px 0',
                  borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <span style={{ fontFamily: MONO, fontSize: 8, color: FAINT, width: 34, flexShrink: 0, paddingTop: 1 }}>
                    {c.d}</span>
                  <span style={{ fontFamily: MONO, fontSize: 7.5, letterSpacing: '0.1em', flexShrink: 0,
                    color: c.tag === 'HIGH' ? DOWN : c.tag === 'MED' ? GOLD_B : FAINT, paddingTop: 1 }}>{c.tag}</span>
                  <span style={{ minWidth: 0 }}>
                    <span className="block" style={{ fontFamily: SANS, fontSize: 10, color: BODY, lineHeight: 1.35 }}>
                      {c.txt}</span>
                    <span className="block" style={{ fontFamily: MONO, fontSize: 7.5, color: FAINT, marginTop: 2 }}>
                      {c.src}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── TRADE TICKET ── */}
        <div className="relative overflow-y-auto" style={{ ...panel, padding: '12px 14px' }}>
          <div style={micro()}>CONTRACT MONTH</div>
          <div className="flex" style={{ gap: 4, marginTop: 7 }}>
            {months.slice(0, 6).map((m, i) => (
              <button key={m.code} onClick={() => { sfx.click(); setMIdx(i) }}
                style={{ ...chip(mIdx === i, '5px 0'), flex: 1 }}>{m.name}</button>
            ))}
          </div>

          <div className="flex" style={{ gap: 8, marginTop: 12 }}>
            <button onClick={() => { sfx.click(); setSide('sell') }} style={{ flex: 1, padding: '11px 0',
              cursor: 'pointer', fontFamily: MONO, fontSize: 11, fontWeight: 600, letterSpacing: '0.06em',
              border: `1px solid ${side === 'sell' ? DOWN : EDGE}`,
              background: side === 'sell' ? 'rgba(217,64,61,0.16)' : 'transparent',
              color: side === 'sell' ? DOWN_T : FAINT }}>
              SELL · {fmtPx(touch?.bid, dec)}
            </button>
            <button onClick={() => { sfx.click(); setSide('buy') }} style={{ flex: 1, padding: '11px 0',
              cursor: 'pointer', fontFamily: MONO, fontSize: 11, fontWeight: 600, letterSpacing: '0.06em',
              border: `1px solid ${side === 'buy' ? UP : EDGE}`,
              background: side === 'buy' ? 'rgba(95,169,107,0.16)' : 'transparent',
              color: side === 'buy' ? UP_T : FAINT }}>
              BUY · {fmtPx(touch?.ask, dec)}
            </button>
          </div>
          <div style={{ fontFamily: MONO, fontSize: 8.5, color: FAINT, marginTop: 6, textAlign: 'center',
            letterSpacing: '0.1em' }}>
            TICK {fmtPx(spec?.tick, dec)} = ${tickValue(spec).toFixed(2)} / LOT
          </div>

          {/* daily limit gauge */}
          {lim.has && (
            <div style={{ marginTop: 10 }}>
              <div className="flex justify-between" style={{ fontFamily: MONO, fontSize: 8,
                letterSpacing: '0.12em', color: lim.locked ? DOWN : GOLD_B }}>
                <span>DAILY LIMIT ± {fmtPx(CONTRACTS[sel].limit, dec)}</span>
                <span>{fmtPx(lim.dn, dec)} / {fmtPx(lim.up, dec)}</span>
              </div>
              <div style={{ height: 4, background: 'rgba(255,255,255,0.07)', marginTop: 5, position: 'relative' }}>
                <div style={{ position: 'absolute', left: `${lim.pct}%`, top: -3, width: 2, height: 10,
                  background: lim.locked ? DOWN : GOLD_B }} />
              </div>
            </div>
          )}

          {/* order type */}
          <div className="flex items-center" style={{ gap: 5, marginTop: 12 }}>
            {['MKT', 'LMT'].map(o => (
              <button key={o} onClick={() => { sfx.click(); setOrd(o) }} style={chip(ord === o)}>{o}</button>
            ))}
            {ord === 'LMT' && (
              <input value={lmt} onChange={e => setLmt(e.target.value)} placeholder={fmtPx(cPx, dec)}
                style={{ flex: 1, marginLeft: 4, background: '#0F0D0B', border: `1px solid ${EDGE2}`,
                  color: TXT, fontFamily: MONO, fontSize: 11, padding: '4px 8px', outline: 'none' }} />
            )}
          </div>

          {/* size */}
          <div className="flex items-center justify-between" style={{ marginTop: 12 }}>
            <span style={micro({ color: DIM })}>SIZE</span>
            <span style={{ fontFamily: MONO, fontSize: 8.5, color: FAINT }}>DESK CAP {capLots} LOT{capLots > 1 ? 'S' : ''}</span>
          </div>
          <div className="flex items-center" style={{ gap: 8, marginTop: 6 }}>
            <button onClick={() => { sfx.click(); setLots(Math.max(1, lots - 1)) }}
              style={{ width: 30, padding: '7px 0', ...chip(false), textAlign: 'center' }}>−</button>
            <span style={{ flex: 1, textAlign: 'center', fontFamily: MONO, fontSize: 14, color: TXT }}>
              {lots} {lots > 1 ? 'LOTS' : 'LOT'}</span>
            <button onClick={() => { sfx.click(); setLots(Math.min(capLots, lots + 1)) }}
              style={{ width: 30, padding: '7px 0', ...chip(false), textAlign: 'center' }}>+</button>
          </div>

          {/* economics */}
          <div style={{ marginTop: 12 }}>
            <Row label="CONTRACT" value={`${lots} × ${spec?.size || ''}`} />
            <Row label="NOTIONAL" value={money(ticket?.notional || 0)} />
            <Row label="INITIAL MARGIN" value={money(ticket?.margin || 0)} />
            <Row label="MARGIN AVAILABLE" value={money(ticket?.marginAvailable || 0)}
              color={(ticket?.marginAvailable ?? 0) < 0 ? DOWN : BODY} />
            <Row label="P&L PER TICK" value={`$${(ticket?.tickVal || 0).toFixed(2)}`} color={BODY} />
            <Row label="MTM TO SETTLEMENT"
              value={held.length
                ? (() => { const m = held.reduce((a, p) => a + (state.prices[sel] - settle) * (p.qty || 0) * (p.direction === 'short' ? -1 : 1), 0)
                  return `${m >= 0 ? '+' : '−'}${money(m)}` })()
                : '— NO POSITION'}
              color={held.length ? UP : FAINT} />
            <Row label="COMMISSION + CLEARING" value={money(ticket?.fees || 0)} color={BODY} />
          </div>

          {/* VaR */}
          <div style={{ marginTop: 10 }}>
            <div className="flex justify-between" style={{ fontFamily: MONO, fontSize: 8.5,
              letterSpacing: '0.12em', color: DIM }}>
              <span>1-DAY 95% VaR</span>
              <span style={{ color: ticket?.overVaR ? DOWN : BODY }}>
                {money(ticket?.varUsed || 0)} / {money(ticket?.varLimit || 0)}</span>
            </div>
            <div style={{ height: 4, background: 'rgba(255,255,255,0.07)', marginTop: 5 }}>
              <div style={{ height: 4, width: `${Math.min(100, ((ticket?.varUsed || 0) / (ticket?.varLimit || 1)) * 100)}%`,
                background: ticket?.overVaR ? DOWN : (ticket?.varUsed || 0) > (ticket?.varLimit || 1) * 0.7 ? GOLD_B : UP }} />
            </div>
            <div style={{ fontFamily: MONO, fontSize: 7.5, letterSpacing: '0.12em', marginTop: 5,
              color: ticket?.overVaR ? DOWN : FAINT }}>
              {ticket?.overVaR ? 'OVER DESK LIMIT — TICKET WILL BE REJECTED'
                : `1-DAY 95% VaR · ${(rank?.label || '').toUpperCase()} LIMIT`}
            </div>
          </div>

          {ticket?.mdBreach && !ticket.reject && (
            <div style={{ marginTop: 10, padding: '8px 10px', border: `1px solid ${DOWN}`,
              fontFamily: MONO, fontSize: 8.5, letterSpacing: '0.1em', lineHeight: 1.6, color: DOWN }}>
              MD LIMIT · {ticket.mdBreach.message} You can still send it, but it will be logged as a breach.
            </div>
          )}

          <button onClick={submit} disabled={!canSubmit} className="w-full"
            style={{ marginTop: 12, padding: '13px 0', cursor: canSubmit ? 'pointer' : 'default',
              border: canSubmit ? 'none' : `1px solid ${EDGE2}`,
              background: canSubmit ? `linear-gradient(90deg,${GOLD},${GOLD_B})` : 'transparent',
              color: canSubmit ? '#0B0A09' : FAINT, fontFamily: MONO, fontSize: 11, fontWeight: 600,
              letterSpacing: '0.08em' }}>
            {ctaLabel}
          </button>

          {/* your book */}
          <div style={{ ...micro({ marginTop: 14 }), borderTop: `1px solid ${EDGE2}`, paddingTop: 10 }}>
            YOUR BOOK
          </div>
          {held.length === 0 ? (
            <div style={{ fontFamily: SANS, fontSize: 10.5, color: FAINT, marginTop: 7 }}>
              Flat {cm.name}. {state.positions?.length || 0} of {getMandate(state).maxPositions || 1} book slot
              {(getMandate(state).maxPositions || 1) === 1 ? '' : 's'} in use.
            </div>
          ) : held.map(p => {
            const mark = state.prices[sel]
            const upnl = (mark - p.entryPrice) * (p.qty || 0) * (p.direction === 'short' ? -1 : 1)
            const ticks = spec ? (mark - p.entryPrice) / spec.tick * (p.direction === 'short' ? -1 : 1) : 0
            return (
              <div key={p.id} style={{ border: `1px solid ${EDGE2}`, borderLeft: `2px solid ${p.direction === 'short' ? DOWN : UP}`,
                padding: '9px 11px', marginTop: 8 }}>
                <div className="flex justify-between items-baseline">
                  <span style={{ fontFamily: MONO, fontSize: 10, color: p.direction === 'short' ? DOWN_T : UP_T }}>
                    {p.direction === 'short' ? 'SHORT' : 'LONG'} {p.lots ? `${p.lots} × ${p.contractCode}` : cm.symbol}
                  </span>
                  <span style={{ fontFamily: MONO, fontSize: 9, color: FAINT }}>@ {fmtPx(p.entryPrice, dec)}</span>
                </div>
                <div className="flex justify-between items-baseline" style={{ marginTop: 7 }}>
                  <span style={{ fontFamily: MONO, fontSize: 9, color: DIM }}>
                    {ticks >= 0 ? '+' : '−'}{Math.abs(ticks).toFixed(0)} TICKS</span>
                  <span style={{ fontFamily: SERIF, fontSize: 17, color: upnl >= 0 ? UP : DOWN }}>
                    {upnl >= 0 ? '+' : '−'}{money(upnl)}</span>
                </div>
                <button onClick={() => { sfx.click(); dispatch({ type: 'CLOSE_POSITION', id: p.id }) }}
                  className="w-full" style={{ marginTop: 9, padding: '7px 0', cursor: 'pointer',
                    background: 'transparent', border: `1px solid #6E5836`, color: GOLD_B,
                    fontFamily: MONO, fontSize: 9, letterSpacing: '0.16em' }}>
                  CLOSE POSITION
                </button>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── blotter ── */}
      <div className="flex items-center" style={{ ...panel, height: 52, marginTop: 12, padding: '0 14px', gap: 12 }}>
        <div className="flex" style={{ gap: 5 }}>
          {[['WORKING', `WORKING ORDERS · ${working.length}`], ['FILLS', `FILLS · ${fills.length}`]].map(([v, l]) => (
            <button key={v} onClick={() => { sfx.click(); setBlot(v) }} style={chip(blot === v, '5px 11px')}>{l}</button>
          ))}
        </div>
        <div className="flex-1 flex items-center overflow-x-auto" style={{ gap: 18 }}>
          {blot === 'WORKING' ? (
            working.length ? working.map(o => (
              <span key={o.id} className="flex items-center" style={{ gap: 8, whiteSpace: 'nowrap' }}>
                <span style={{ fontFamily: MONO, fontSize: 9, color: FAINT }}>{o.id}</span>
                <span style={{ fontFamily: MONO, fontSize: 10, color: o.side === 'BUY' ? UP : DOWN }}>{o.side}</span>
                <span style={{ fontFamily: MONO, fontSize: 10, color: TXT }}>{o.lots} {o.code}</span>
                <span style={{ fontFamily: MONO, fontSize: 10, color: BODY }}>@ {fmtPx(o.px, o.dec ?? 2)}</span>
                <button onClick={() => { sfx.click(); dispatch({ type: 'CANCEL_WORKING_ORDER', id: o.id }) }}
                  style={{ fontFamily: MONO, fontSize: 8, color: FAINT, background: 'none',
                    border: `1px solid ${EDGE2}`, padding: '2px 6px', cursor: 'pointer' }}>CANCEL</button>
              </span>
            )) : <span style={{ fontFamily: MONO, fontSize: 9.5, color: FAINT }}>NO WORKING ORDERS</span>
          ) : (
            fills.length ? fills.map((f, i) => (
              <span key={i} className="flex items-center" style={{ gap: 8, whiteSpace: 'nowrap' }}>
                <span style={{ fontFamily: MONO, fontSize: 10,
                  color: /long|buy/i.test(f.direction || '') ? UP : DOWN }}>
                  {/long|buy/i.test(f.direction || '') ? 'BUY' : 'SELL'}</span>
                <span style={{ fontFamily: MONO, fontSize: 10, color: TXT }}>
                  {COMMODITIES[f.commodityId]?.symbol || f.commodityId}</span>
                <span style={{ fontFamily: MONO, fontSize: 10, color: BODY }}>
                  @ {fmtPx(f.entryPrice || 0, 2)}</span>
                <span style={{ fontFamily: MONO, fontSize: 10, color: (f.pnl || 0) >= 0 ? UP : DOWN }}>
                  {(f.pnl || 0) >= 0 ? '+' : '−'}{money(f.pnl || 0)}</span>
              </span>
            )) : <span style={{ fontFamily: MONO, fontSize: 9.5, color: FAINT }}>NO FILLS YET</span>
          )}
        </div>
        <div className="flex items-center" style={{ gap: 20, flexShrink: 0 }}>
          <span>
            <span className="block" style={{ fontFamily: SANS, fontSize: 8, fontWeight: 700,
              letterSpacing: '0.14em', color: FAINT }}>DAY P&L</span>
            <span className="block" style={{ fontFamily: MONO, fontSize: 11,
              color: dayPnl >= 0 ? UP : DOWN }}>{dayPnl >= 0 ? '+' : '−'}{money(dayPnl)}</span>
          </span>
          <span>
            <span className="block" style={{ fontFamily: SANS, fontSize: 8, fontWeight: 700,
              letterSpacing: '0.14em', color: FAINT }}>MARGIN USED</span>
            <span className="block" style={{ fontFamily: MONO, fontSize: 11, color: TXT }}>
              {money(marginUsed(state))}</span>
          </span>
          {(state.positions || []).length > 0 && (
            <button onClick={() => { sfx.click(); (state.positions || []).forEach(p => dispatch({ type: 'CLOSE_POSITION', id: p.id })) }}
              style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '0.14em', color: DOWN_T,
                background: 'rgba(217,64,61,0.1)', border: `1px solid ${DOWN}`, padding: '7px 12px',
                cursor: 'pointer' }}>FLATTEN BOOK</button>
          )}
        </div>
      </div>
    </div>
  )
}
