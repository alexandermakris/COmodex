// MarketSession.jsx — the live Market Window (M7). The screen goes dark,
// the desk goes quiet, and for ninety seconds there is only the tape: the
// drift before the number, the print hitting, the market finding its level.
// One supervised commitment is allowed — the sleeve, live.
//
// The tape is engine/session.js's seeded bridge: its last tick IS the price
// the day closes at when this window ends and the world steps once.

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../../state/store.jsx'
import { previewDay, sessionPath, SESSION } from '../../engine/session.js'
import { getMandate } from '../../engine/mandate.js'
import { SERIF, SANS, INK, careerDate } from './CareerShell.jsx'
import { sfx } from '../../utils/sound.js'

const GREEN = '#5FA463'
const RED = '#D9403D'

export default function MarketSession({ onFinish }) {
  const { state, dispatch } = useStore()
  const { preview, path } = useMemo(() => {
    const p = previewDay(state)
    return { preview: p, path: p ? sessionPath(state, p) : [] }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [tick, setTick] = useState(0)
  const [committed, setCommitted] = useState(null) // { direction, entry }
  const posRef = useRef(null)

  const total = path.length
  const finished = tick >= total
  const pt = path[Math.min(tick, total - 1)] || { phase: 'pre', price: preview?.pre || 0 }
  const printIdx = SESSION.PRE_TICKS
  const printed = tick > printIdx
  const lockout = tick > printIdx + SESSION.LOCKOUT_AFTER
  const phase = finished ? 'closed' : pt.phase

  useEffect(() => {
    if (finished) return undefined
    const t = setTimeout(() => setTick(k => k + 1), tick === printIdx ? 1600 : SESSION.TICK_MS)
    return () => clearTimeout(t)
  }, [tick, finished, printIdx])

  // The freshly-opened session position, for the live P&L line. The guard
  // used to read `if (!committed || posRef.current)`, which is the exact
  // inverse of what it needs: the one case that has to run the lookup —
  // committed, nothing found yet — was the one case it skipped, so the real
  // position was never located and the P&L below always fell back to the
  // estimate. `rejected` is the safety net for the case the reducer refuses
  // the ticket outright (see `commit`): if no position has materialised by
  // the time the store has re-rendered, the window must stop claiming one.
  const [rejected, setRejected] = useState(false)
  useEffect(() => {
    if (!committed) { posRef.current = null; return }
    if (posRef.current) return
    const found = (state.positions || []).find(p =>
      p.commodityId === 'CRUDE' && p.openedDay === state.dayIndex)
    if (found) posRef.current = found
    else setRejected(true)
  }, [committed, state.positions, state.dayIndex])

  if (!preview) return null

  const mandate = getMandate(state)
  const sizePct = mandate.maxSizePct || 5
  const notionalEst = Math.round((state.cash || 50000) * sizePct / 100)

  // The reducer rejects a ticket outright when the book has no free slot
  // (store.jsx OPEN_POSITION). At graduate and analyst the book is ONE slot
  // and this stop fires precisely because crude is held — so the common case
  // was a silent no-op that the window then reported as a live position with
  // a running P&L. Read the same cap here and say so instead.
  const maxPositions = mandate.maxPositions ?? 1
  const heldCrude = (state.positions || []).find(p => p.commodityId === 'CRUDE')
  const bookFull = (state.positions || []).length >= maxPositions
  const canCommit = !bookFull && !lockout && !finished && !committed

  const commit = (direction) => {
    if (!canCommit) return
    sfx.click()
    const entry = pt.price
    dispatch({ type: 'OPEN_POSITION', payload: {
      commodityId: 'CRUDE', direction, sizePct, leverage: 1,
      entryPriceOverride: entry,
      reasoning: `Live EIA window — ${direction} into the ${printed ? 'reaction' : 'print'} at ${entry.toFixed(2)}. The sleeve, supervised.`,
    } })
    dispatch({ type: 'LOG_PLAY', entry: { t: 'session-trade', direction, phase: printed ? 'reaction' : 'pre' } })
    setCommitted({ direction, entry })
  }

  const livePos = posRef.current
  const pnl = committed && livePos
    ? (pt.price - (livePos.entryPrice || committed.entry)) * (livePos.qty || 0)
      * ((livePos.direction === 'short') ? -1 : 1)
    : committed
    ? (pt.price - committed.entry) * (notionalEst / committed.entry)
      * (committed.direction === 'short' ? -1 : 1)
    : 0

  const move = ((pt.price - preview.pre) / preview.pre) * 100
  const spark = path.slice(0, Math.min(tick + 1, total))
  const lo = Math.min(...path.map(p => p.price)), hi = Math.max(...path.map(p => p.price))
  const span = hi - lo || 1
  const W = 680, H = 150
  const sparkPts = spark.map((p, i) =>
    `${(i / (total - 1)) * W},${H - 8 - ((p.price - lo) / span) * (H - 16)}`).join(' ')

  return (
    <motion.div className="fixed inset-0 z-[96] flex flex-col items-center"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      style={{ background: 'radial-gradient(ellipse 90% 70% at 50% 30%, #14110D 0%, #0A0908 60%, #070605 100%)' }}>

      {/* ── header ── */}
      <div className="flex items-baseline justify-between" style={{ width: 900, marginTop: 64 }}>
        <span style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.3em',
          color: INK.gold }}>
          LIVE MARKET WINDOW · US EIA INVENTORIES
        </span>
        <span style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: '0.18em',
          color: INK.faint }}>
          {careerDate(state, state.dayIndex).toUpperCase()}
        </span>
      </div>
      <div style={{ width: 900, height: 1, background: INK.rule, marginTop: 14 }} />

      {/* ── phase line ── */}
      <div style={{ width: 900, marginTop: 18, fontFamily: SANS, fontSize: 10.5, fontWeight: 700,
        letterSpacing: '0.26em',
        color: phase === 'pre' ? INK.dim : phase === 'print' ? INK.goldBright
          : phase === 'reaction' ? '#D9A85C' : INK.gold }}>
        {phase === 'pre' ? `PRE-PRINT — THE NUMBER IN ${Math.max(1, printIdx - tick)} TICKS`
          : phase === 'print' ? 'THE PRINT'
          : phase === 'reaction' ? (lockout ? 'REPRICING — POSITIONING CLOSED' : 'REPRICING')
          : 'SESSION CLOSED'}
      </div>

      {/* ── the tape ── */}
      <div className="flex items-baseline" style={{ width: 900, gap: 26, marginTop: 12 }}>
        <span style={{ fontFamily: SERIF, fontSize: 26, color: INK.headline }}>WTI CRUDE</span>
        <span style={{ fontFamily: SERIF, fontSize: 76, lineHeight: 1,
          color: move >= 0 ? '#EFEAE0' : '#EAE0DC' }}>
          {pt.price.toFixed(2)}
        </span>
        <span style={{ fontFamily: SERIF, fontSize: 27, color: move >= 0 ? GREEN : RED }}>
          {move >= 0 ? '+' : '−'}{Math.abs(move).toFixed(2)}%
        </span>
      </div>
      <svg width={W} height={H} style={{ marginTop: 16, alignSelf: 'center' }}
        viewBox={`0 0 ${W} ${H}`} fill="none" aria-hidden="true">
        <line x1={(printIdx / (total - 1)) * W} y1="0" x2={(printIdx / (total - 1)) * W} y2={H}
          stroke={INK.rule} strokeDasharray="2 5" />
        <polyline points={sparkPts} stroke={move >= 0 ? GREEN : RED} strokeWidth="1.8"
          strokeLinejoin="round" />
      </svg>

      {/* ── the print band ── */}
      <div style={{ width: 900, height: 58, marginTop: 6 }}>
        {printed && preview.print && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="flex items-baseline justify-center" style={{ gap: 22, padding: '13px 0',
              borderTop: `1px solid ${INK.gold}`, borderBottom: `1px solid ${INK.rule}` }}>
            <span style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em',
              color: INK.gold }}>THE PRINT</span>
            <span style={{ fontFamily: SERIF, fontSize: 23, color: '#EFEAE0' }}>
              {preview.print.actual >= 0 ? '+' : ''}{preview.print.actual.toFixed(1)}m bbl
            </span>
            <span style={{ fontFamily: SANS, fontSize: 12, color: INK.dim }}>
              vs {preview.print.expected >= 0 ? '+' : ''}{preview.print.expected.toFixed(1)}m expected
            </span>
          </motion.div>
        )}
      </div>

      {/* ── the sleeve ── */}
      {!finished ? (
        <div className="flex items-center" style={{ gap: 16, marginTop: 26 }}>
          {!committed ? (
            <>
              {['long', 'short'].map(dir => (
                <button key={dir} onClick={() => commit(dir)} disabled={!canCommit}
                  style={{ fontFamily: SANS, fontSize: 12.5, fontWeight: 700,
                    letterSpacing: '0.22em', padding: '16px 34px',
                    cursor: canCommit ? 'pointer' : 'default', opacity: canCommit ? 1 : 0.4,
                    background: 'transparent',
                    border: `1px solid ${dir === 'long' ? GREEN : RED}`,
                    color: dir === 'long' ? GREEN : RED }}>
                  GO {dir.toUpperCase()} · ≈${Math.round(notionalEst / 1000)}K
                </button>
              ))}
              <span style={{ fontFamily: SANS, fontSize: 10.5, color: bookFull ? INK.gold : INK.faint,
                maxWidth: 240, lineHeight: '16px' }}>
                {bookFull
                  ? `Your book is full — ${heldCrude ? 'the crude position' : `${maxPositions} of ${maxPositions} slots`} is already carrying your risk into this print. Watch it land, then manage it at the desk.`
                  : 'One commitment per window. The sleeve is supervised — your mentor countersigns.'}
              </span>
            </>
          ) : rejected ? (
            <span style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: '0.14em',
              color: INK.gold, padding: '14px 30px', border: `1px solid ${INK.gold}`,
              background: 'rgba(201,160,99,0.07)' }}>
              THE DESK DID NOT TAKE THE TICKET — NO POSITION WAS OPENED
            </span>
          ) : (
            <div className="flex items-baseline" style={{ gap: 20, padding: '14px 30px',
              border: `1px solid ${INK.gold}`, background: 'rgba(201,160,99,0.07)' }}>
              <span style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.2em',
                color: committed.direction === 'long' ? GREEN : RED }}>
                {committed.direction.toUpperCase()} FROM {committed.entry.toFixed(2)}
              </span>
              <span style={{ fontFamily: SERIF, fontSize: 25, color: pnl >= 0 ? GREEN : RED }}>
                {pnl >= 0 ? '+' : '−'}${Math.abs(Math.round(pnl)).toLocaleString('en-US')}
              </span>
              <span style={{ fontFamily: SANS, fontSize: 10, letterSpacing: '0.14em',
                color: INK.dim }}>LIVE</span>
            </div>
          )}
        </div>
      ) : (
        /* ── the close ── */
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center" style={{ marginTop: 22 }}>
          <div className="flex items-baseline" style={{ gap: 30 }}>
            {[['CLOSED', pt.price.toFixed(2), '#EFEAE0'],
              ['ON THE DAY', `${move >= 0 ? '+' : '−'}${Math.abs(move).toFixed(2)}%`, move >= 0 ? GREEN : RED],
              ['YOUR WINDOW', committed
                ? `${pnl >= 0 ? '+' : '−'}$${Math.abs(Math.round(pnl)).toLocaleString('en-US')}`
                : 'FLAT', committed ? (pnl >= 0 ? GREEN : RED) : INK.dim],
            ].map(([l, v, c]) => (
              <span key={l} style={{ textAlign: 'center' }}>
                <span style={{ fontFamily: SANS, fontSize: 9.5, fontWeight: 700,
                  letterSpacing: '0.2em', color: INK.faint, display: 'block' }}>{l}</span>
                <span style={{ fontFamily: SERIF, fontSize: 30, color: c }}>{v}</span>
              </span>
            ))}
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 14.5, color: INK.dim, marginTop: 14 }}>
            {committed && !rejected
              ? 'The position rides into your book — the window is over, the risk is not.'
              : rejected
              ? 'The ticket was refused — your book was already full, so nothing new was opened.'
              : bookFull
              ? 'You carried your existing risk through the print. Manage it at the desk.'
              : 'You watched it through flat. That was a decision too, and the desk saw you make it.'}
          </div>
          <button onClick={() => { sfx.click(); onFinish() }}
            style={{ fontFamily: SANS, fontSize: 12, fontWeight: 700, letterSpacing: '0.24em',
              padding: '15px 34px', marginTop: 22, cursor: 'pointer',
              background: 'rgba(201,160,99,0.1)', border: `1px solid ${INK.gold}`,
              color: INK.goldBright }}>
            RETURN TO THE DESK →
          </button>
        </motion.div>
      )}
    </motion.div>
  )
}
