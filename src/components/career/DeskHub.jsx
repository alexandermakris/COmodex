// DeskHub.jsx — the DESK category hub, per the approved design
// (design/references/05_Desk_Hub.webp). The career landing screen.
//
// Every tile is live state:
//   ADVANCE            the trading week; advancing sims quiet days and
//                      STOPS at anything that matters (catalyst, Friday,
//                      annual review) by dropping into the day flow
//   INBOX              the newest unread letter (engine/mailbox.js)
//   DESK PERFORMANCE   the real cohort standings (careerCohort)
//   MARKET NEWS        the simulation's stories + tagged photo pool
//   MY BOOK            the book's vitals (positions, open P&L, risk) —
//                      doors to the full Book page

import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../../state/store.jsx'
import { calendarFor, eventsFiringOn } from '../../state/calendar.js'
import { classifyDay } from '../../engine/advance.js'
import { openPnL, riskUsage } from '../../engine/compliance.js'
import { cohortStandings } from '../../engine/careerCohort.js'
import { COHORT_PROMOTION, getPromotionStatus } from '../../engine/cohortPromotion.js'
import { cohortReviewLine } from './promotionView.js'
import { unreadMail, buildMailbox } from '../../engine/mailbox.js'
import { deskNews } from '../../engine/deskNews.js'
import { imageForTag } from '../../data/newsImages.js'
import { SERIF, SANS, INK, eraBaseYear } from './CareerShell.jsx'
import { sfx } from '../../utils/sound.js'
import { MONTHS } from '../../data/contracts.js'

export function Tile({ x, y, w, h, onClick, title, children }) {
  const [hov, setHov] = useState(false)
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick ? () => { sfx.click(); onClick() } : undefined} title={title}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      className="absolute text-left"
      style={{ left: x, top: y, width: w, height: h, background: INK.panel,
        border: `1px solid ${hov && onClick ? '#57492F' : INK.panelBorder}`,
        cursor: onClick ? 'pointer' : 'default', padding: 0, overflow: 'hidden' }}>
      {/* buttons vertically center flow content — pin the layout to the top */}
      <div className="absolute inset-0">{children}</div>
    </Tag>
  )
}

export function TileHead({ text, right, size = 30 }) {
  return (
    <div className="flex items-baseline justify-between" style={{ padding: '26px 34px 0' }}>
      <span style={{ fontFamily: SERIF, fontSize: size, letterSpacing: '0.06em', color: INK.headline,
        whiteSpace: 'nowrap' }}>
        {text}
      </span>
      {right}
    </div>
  )
}

const DOW3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function DeskHub({ onAdvance, onNav, advancing = false }) {
  const { state } = useStore()
  const [newsIdx, setNewsIdx] = useState(0)
  const [newsDragPx, setNewsDragPx] = useState(0)
  const newsDownX = useRef(null)
  const newsDrag = useRef(0)

  // The FIFA timeline: `viewDay` is the day the strip is showing; when the
  // sim moves ahead, the strip slides one column at a time to catch up —
  // fast through the middle of a long run, settling gently on the last day.
  const [viewDay, setViewDay] = useState(state.dayIndex || 0)
  const [sliding, setSliding] = useState(false)
  useEffect(() => {
    const target = state.dayIndex || 0
    if (viewDay > target) { setViewDay(target); setSliding(false); return undefined }
    if (sliding || viewDay >= target) return undefined
    const t = setTimeout(() => setSliding(true), 30)
    return () => clearTimeout(t)
  }, [viewDay, sliding, state.dayIndex])
  const remaining = Math.max(0, (state.dayIndex || 0) - viewDay)
  const stepMs = remaining > 3 ? 180 : remaining > 1 ? 340 : 580

  const unread = unreadMail(state)
  const top = unread[0] || buildMailbox(state)[0]
  // The live standings of the player's CURRENT cohort (real equity, this rank
  // and firm) - the same view the Career page and the promotion gate use.
  const cohort = cohortStandings(state)
  const promoCfg = COHORT_PROMOTION[state.rank] || null
  const promotion = getPromotionStatus(state)
  const positionCount = (state.positions || []).length
  const bookPnl = openPnL(state)
  const riskPct = riskUsage(state).pct
  const news = deskNews(state)

  // The slider turns itself every five seconds; a drag in progress pauses it.
  useEffect(() => {
    if (news.length < 2) return undefined
    const t = setTimeout(() => {
      if (newsDownX.current == null) setNewsIdx(i => (i + 1) % news.length)
    }, 5000)
    return () => clearTimeout(t)
  }, [newsIdx, news.length])

  // One click starts the Advance runner: days sim continuously and the week
  // strip slides until something relevant stops time (engine/advance.js).
  // The tier drives the tile's own label — 'notable' means today already
  // holds something worth seeing before it resolves.
  const cal = calendarFor(state.dayIndex)
  const dayTier = classifyDay(state).tier
  const catalystDay = dayTier === 'notable'
  const advance = () => onAdvance()

  // ── THE LIVE DESK (hardening) — what the career is carrying RIGHT NOW,
  // visible at rest. The slice's obligations used to live only behind stop
  // cards and side rooms; the one screen the player stares at said nothing.
  // Display-only chips (clicks fall through to ADVANCE): the cargo, the
  // tender clock, the travel seat, the review, the next print.
  const liveChips = (() => {
    const chips = []
    const c = (state.cargoes || [])[state.cargoes?.length - 1]
    if (c && c.status !== 'settled') {
      const label = {
        assigned: 'AWAITING LAYCAN', loading: 'LOADING',
        atSea: c.etaDay != null ? `AT SEA · ETA ${Math.max(0, c.etaDay - state.dayIndex)}D` : 'AT SEA',
        decisionPending: 'THE CALL IS YOURS', awaitingBerth: 'AT ANCHOR',
        discharging: 'DISCHARGING',
      }[c.status] || c.status.toUpperCase()
      chips.push({ text: `${c.vessel.toUpperCase()} — ${label}`, hot: c.status === 'decisionPending' })
    }
    const t = (state.tenders || [])[state.tenders?.length - 1]
    if (t && !['awarded', 'lapsed'].includes(t.status)) {
      chips.push({
        text: t.status === 'closed' ? `TENDER — AWARD ${Math.max(0, t.awardDay - state.dayIndex)}D`
          : t.playerBid != null ? `TENDER — BID IN · CLOSES ${Math.max(0, t.closeDay - state.dayIndex)}D`
          : `TENDER — CLOSES ${Math.max(0, t.closeDay - state.dayIndex)}D`,
        hot: t.status === 'open' && t.playerBid == null && state.dayIndex >= t.closeDay - 1,
      })
    }
    const trip = (state.trips || [])[state.trips?.length - 1]
    if (trip && ['invited', 'accepted', 'onSite'].includes(trip.status)) {
      chips.push({
        text: trip.status === 'invited' ? `SEAT HELD — ${trip.place.toUpperCase()} · LEAVES ${Math.max(0, trip.startDay - state.dayIndex)}D`
          : trip.status === 'accepted' ? `BAGS PACKED — ${trip.place.toUpperCase()}`
          : `ON THE GROUND — ${trip.place.toUpperCase()}`,
        hot: trip.status === 'invited' && state.dayIndex >= trip.startDay - 1,
      })
    }
    if (chips.length < 3) {
      const rel = (state.dayIndex - 365) % 365
      const nextQ = [91, 182, 273].find(o => o > rel)
      if (nextQ != null && nextQ - rel <= 21) chips.push({ text: `QUARTERLY CHECK-IN IN ${nextQ - rel}D`, hot: false })
    }
    return chips.slice(0, 3)
  })()

  return (
    <>
      {/* ── ADVANCE — one continuous timeline; advancing slides it left ── */}
      <Tile x={62} y={228} w={776} h={225} onClick={advance}
        title={state.annualReviewPending ? 'The annual review is waiting'
          : advancing ? 'Advancing — click to hold here' : 'Advance to the next stop'}>
        <style>{`@keyframes monthFade { from { opacity: 0; } to { opacity: 1; } }`}</style>
        {(() => {
          const currentAbs = sliding ? viewDay + 1 : viewDay
          const curCal = calendarFor(currentAbs)
          const month = MONTHS[curCal.month]
          const year = eraBaseYear(state) + curCal.year
          const COL = (776 - 68) / 5
          const first = viewDay - 1
          const cols = Array.from({ length: 8 }, (_, k) => first + k)
          return (
            <>
              <TileHead text="ADVANCE" right={
                <span key={`${month}-${year}`} style={{ fontFamily: SERIF, fontSize: 21,
                  letterSpacing: '0.08em', color: INK.headline,
                  animation: 'monthFade 280ms ease' }}>
                  {month} {year}
                </span>} />
              <div className="absolute overflow-hidden" style={{ left: 34, right: 34, top: 92, height: 112 }}>
                <div className="flex"
                  style={{ width: COL * cols.length,
                    transform: `translateX(${-COL * (1 + (sliding ? 1 : 0))}px)`,
                    transition: sliding
                      ? `transform ${stepMs}ms cubic-bezier(0.22, 1, 0.36, 1)` : 'none' }}
                  onTransitionEnd={(e) => {
                    // cell color transitions bubble here too — only the
                    // track's own transform slide commits a column
                    if (e.target !== e.currentTarget || e.propertyName !== 'transform') return
                    setViewDay(v => Math.min(v + 1, state.dayIndex || v + 1))
                    setSliding(false)
                  }}>
                  {cols.map(abs => {
                    const c = calendarFor(abs)
                    const isCur = abs === currentAbs
                    const wknd = c.dayOfWeek === 0 || c.dayOfWeek === 6
                    const ev = (eventsFiringOn(state, abs) || [])[0]
                    return (
                      <div key={abs} style={{ width: COL, flexShrink: 0, paddingRight: 18 }}>
                        <div style={{ fontFamily: SANS, fontSize: 15, color: INK.dim,
                          borderBottom: `1px solid ${INK.rule}`, paddingBottom: 9,
                          opacity: wknd ? 0.6 : 1, transition: 'opacity 420ms ease' }}>
                          {DOW3[c.dayOfWeek]}
                        </div>
                        <div style={{ fontFamily: SERIF, fontSize: 34, marginTop: 14,
                          color: isCur ? INK.goldBright : wknd ? INK.faint : '#CFCBC4',
                          transition: 'color 420ms ease' }}>
                          {c.day}
                          <div style={{ width: 44, height: 2, background: INK.gold, marginTop: 5,
                            opacity: isCur && !sliding ? 1 : 0,
                            transition: 'opacity 300ms ease 80ms' }} />
                        </div>
                        <div style={{ fontFamily: SANS, fontSize: 8.5, fontWeight: 700,
                          letterSpacing: '0.12em', marginTop: 3, whiteSpace: 'nowrap',
                          overflow: 'hidden', textOverflow: 'ellipsis',
                          color: ev ? INK.gold : isCur ? INK.dim : INK.faint,
                          opacity: ev ? 0.95 : isCur ? 1 : wknd ? 0.7 : 0,
                          transition: 'opacity 420ms ease' }}>
                          {ev ? ev.title.toUpperCase()
                            : isCur ? `${month} ${year}`
                            : wknd ? 'MARKET CLOSED' : '·'}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
              {liveChips.length > 0 && (
                <span className="absolute flex pointer-events-none" style={{ left: 34, bottom: 16, gap: 8 }}>
                  {liveChips.map(ch => (
                    <span key={ch.text} style={{ fontFamily: SANS, fontSize: 9, fontWeight: 700,
                      letterSpacing: '0.12em', padding: '4px 10px', whiteSpace: 'nowrap',
                      border: `1px solid ${ch.hot ? INK.gold : INK.panelBorder}`,
                      background: ch.hot ? 'rgba(201,160,99,0.1)' : 'rgba(255,255,255,0.015)',
                      color: ch.hot ? INK.goldBright : INK.body }}>
                      {ch.text}
                    </span>
                  ))}
                </span>
              )}
              <span className="absolute" style={{ right: 34, bottom: 18, fontFamily: SANS,
                fontSize: 11.5, fontWeight: 600, letterSpacing: '0.18em',
                color: (catalystDay || state.annualReviewPending) ? INK.goldBright : INK.dim }}>
                {state.annualReviewPending ? 'ANNUAL REVIEW — ENTER →'
                  : advancing ? 'ADVANCING — CLICK TO HOLD'
                  : sliding || remaining > 0 ? 'ADVANCING…'
                  : catalystDay ? 'CATALYST TODAY — ADVANCE →'
                  : (cal.dayOfWeek === 0 || cal.dayOfWeek === 6) ? 'ADVANCE THROUGH THE WEEKEND →'
                  : 'ADVANCE →'}
              </span>
            </>
          )
        })()}
      </Tile>

      {/* ── INBOX ── */}
      <Tile x={62} y={469} w={368} h={388} onClick={() => onNav('office-inbox')} title="Open your inbox">
        <TileHead text="INBOX" />
        <div className="absolute" style={{ left: 0, right: 0, top: 96, textAlign: 'center' }}>
          <span className="relative inline-block" style={{ opacity: unread.length ? 1 : 0.35 }}>
            <svg width="76" height="56" viewBox="0 0 76 56" fill="none">
              <rect x="1.5" y="1.5" width="73" height="53" stroke={INK.gold} strokeWidth="2" />
              <path d="M2 3l36 30L74 3" stroke={INK.gold} strokeWidth="2" strokeLinejoin="round" />
            </svg>
            {unread.length > 0 && (
              <span className="absolute flex items-center justify-center rounded-full"
                style={{ right: -14, top: -12, width: 26, height: 26, background: INK.badge,
                  color: '#14110C', fontFamily: SANS, fontSize: 13, fontWeight: 700 }}>
                {Math.min(unread.length, 9)}
              </span>
            )}
          </span>
        </div>
        {unread.length === 0 ? (
          <div className="absolute" style={{ left: 30, right: 30, top: 196, textAlign: 'center' }}>
            <div style={{ fontFamily: SERIF, fontSize: 21, color: '#D8D4CC' }}>Inbox clear</div>
            <div style={{ fontFamily: SANS, fontSize: 13.5, color: INK.dim, marginTop: 8 }}>
              No new messages
            </div>
          </div>
        ) : top && (
          <div className="absolute" style={{ left: 30, right: 30, top: 186, textAlign: 'center' }}>
            <div style={{ fontFamily: SERIF, fontSize: 19, color: '#D8D4CC' }}>{top.from}</div>
            <div style={{ fontFamily: SERIF, fontSize: 17, color: INK.body, marginTop: 12,
              lineHeight: '25px', maxHeight: 78, overflow: 'hidden' }}>
              {top.subject}<br />{top.body.split('\n')[0]}
            </div>
          </div>
        )}
        <span className="absolute" style={{ left: 0, right: 0, bottom: 22, textAlign: 'center',
          fontFamily: SANS, fontSize: 11.5, fontWeight: 600, letterSpacing: '0.2em', color: INK.goldBright }}>
          VIEW INBOX →
        </span>
      </Tile>

      {/* ── COHORT RANKING — your entry class, with the promotion cutline ── */}
      <Tile x={444} y={469} w={394} h={388} onClick={() => onNav('me')}
        title="Your class — full standings on CAREER">
        <TileHead text="COHORT RANKING" size={27} />
        <span className="absolute" style={{ right: 34, top: 82, fontFamily: SANS, fontSize: 11,
          fontWeight: 600, letterSpacing: '0.16em', color: INK.faint }}>SCORE</span>
        <div className="absolute" style={{ left: 34, right: 34, top: 104 }}>
          {(cohort.slice(0, 6)).map((m, i) => (
            <div key={m.name} className="flex items-center justify-between"
              style={{ height: 38, borderLeft: m.isPlayer ? `3px solid ${INK.gold}` : '3px solid transparent',
                paddingLeft: 14, background: m.isPlayer ? 'rgba(201,160,99,0.07)' : 'transparent',
                borderBottom: promoCfg && i + 1 === promoCfg.topN && i < cohort.length - 1
                  ? '1px dashed rgba(201,160,99,0.55)' : 'none' }}>
              <span style={{ fontFamily: SERIF, fontSize: 18,
                color: m.isPlayer ? INK.goldBright : INK.body }}>
                <span style={{ display: 'inline-block', width: 30, color: INK.faint }}>{m.position ?? i + 1}</span>
                {m.isPlayer ? 'You' : m.name}
              </span>
              <span style={{ fontFamily: SERIF, fontSize: 18, color: m.isPlayer ? INK.goldBright : '#CFCBC4' }}>
                {Math.round((m.score || 0) * 1000).toLocaleString('en-US')}
              </span>
            </div>
          ))}
          {!cohort.length && (
            <div style={{ fontFamily: SANS, fontSize: 13, color: INK.dim, paddingTop: 16 }}>
              Your class forms after the first week on the desk.
            </div>
          )}
        </div>
        {promoCfg && cohort.length > 0 && (
          <div className="absolute" style={{ left: 34, right: 34, bottom: 16,
            borderTop: `1px solid ${INK.rule}`, paddingTop: 10, fontFamily: SANS, fontSize: 10.5,
            fontWeight: 600, letterSpacing: '0.18em', color: INK.gold }}>
            TOP {promoCfg.topN} IN THE BAND{cohortReviewLine(promotion) ? ` · ${cohortReviewLine(promotion)}` : ''}
          </div>
        )}
      </Tile>

      {/* ── MARKET NEWS — a real slider: drag it, or let it turn itself ── */}
      <Tile x={852} y={228} w={764} h={388}
        title="Market news — open The Commod Times (drag for the next story)">
        <div className="absolute inset-0 overflow-hidden" style={{ cursor: 'grab', touchAction: 'pan-y' }}
          onPointerDown={(e) => {
            newsDownX.current = e.clientX
            newsDrag.current = 0
            setNewsDragPx(0)
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (newsDownX.current == null) return
            newsDrag.current = e.clientX - newsDownX.current
            setNewsDragPx(newsDrag.current)
          }}
          onPointerUp={() => {
            const dx = newsDrag.current || 0
            newsDownX.current = null
            newsDrag.current = 0
            setNewsDragPx(0)
            if (Math.abs(dx) > 60) {
              sfx.click()
              setNewsIdx(i => (i + (dx < 0 ? 1 : -1) + Math.max(1, news.length)) % Math.max(1, news.length))
            } else if (Math.abs(dx) < 8) {
              onNav('times')
            }
          }}>
          <div className="flex h-full"
            style={{ width: `${Math.max(1, news.length) * 100}%`,
              transform: `translateX(calc(${-newsIdx * (100 / Math.max(1, news.length))}% + ${newsDragPx}px))`,
              transition: newsDragPx === 0 ? 'transform 460ms cubic-bezier(0.22, 0.7, 0.25, 1)' : 'none' }}>
            {(news.length ? news : [null]).map((n, i) => {
              const slidePhoto = n ? imageForTag(n.tag, (state.dayIndex || 0) + i) : null
              return (
                <div key={i} className="relative h-full" style={{ width: `${100 / Math.max(1, news.length)}%` }}>
                  {slidePhoto ? (
                    <img src={slidePhoto} alt="" draggable="false" className="absolute inset-0 select-none"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div className="absolute inset-0"
                      style={{ background: 'radial-gradient(120% 100% at 20% 0%, #1C1712 0%, #0D0B09 70%)' }} />
                  )}
                  <div className="absolute" style={{ left: 0, right: 0, bottom: 0,
                    background: 'linear-gradient(180deg, transparent 0%, rgba(6,5,4,0.86) 42%, rgba(6,5,4,0.94) 100%)',
                    padding: '52px 36px 20px' }}>
                    <span style={{ display: 'inline-block', fontFamily: SANS, fontSize: 10.5, fontWeight: 700,
                      letterSpacing: '0.16em', color: '#14110C', background: INK.gold, padding: '4px 10px' }}>
                      MARKET NEWS
                    </span>
                    <div style={{ fontFamily: SERIF, fontSize: 30, letterSpacing: '0.03em', color: '#EDE6D8',
                      marginTop: 12, lineHeight: 1.15 }}>
                      {(n?.headline || 'The desk is quiet').toUpperCase()}
                    </div>
                    <div style={{ fontFamily: SANS, fontSize: 15, color: INK.body, marginTop: 8 }}>
                      {n?.sub || ''}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        <span className="absolute flex" style={{ right: 22, bottom: 18, gap: 8, zIndex: 2 }}>
          {news.map((_, i) => (
            <button key={i} onClick={(e) => { e.stopPropagation(); sfx.click(); setNewsIdx(i) }}
              className="rounded-full" style={{ width: 10, height: 10, padding: 0, border: 'none',
                cursor: 'pointer', background: i === newsIdx ? INK.gold : 'rgba(255,255,255,0.28)' }} />
          ))}
        </span>
      </Tile>

      {/* ── MY BOOK — the book's vitals; opens the full Book page ── */}
      <Tile x={852} y={632} w={764} h={225} onClick={() => onNav('stats')} title="Open your book">
        <TileHead text="MY BOOK" />
        <div className="absolute flex" style={{ left: 34, right: 34, top: 88, bottom: 24 }}>
          <div className="flex flex-col items-center justify-center" style={{ width: '38%' }}>
            <svg width="34" height="34" viewBox="0 0 46 46" aria-hidden="true"
              stroke={INK.gold} strokeWidth="2" fill="none">
              <rect x="7" y="16" width="32" height="22" />
              <path d="M17 16v-5h12v5M7 26h32" />
            </svg>
            <div style={{ fontFamily: SERIF, fontSize: 19, color: '#E8E3D9', marginTop: 10 }}>
              {positionCount === 0 ? 'No positions yet'
                : `${positionCount} position${positionCount === 1 ? '' : 's'} open`}
            </div>
            <div style={{ fontFamily: SANS, fontSize: 12.5, color: INK.dim, marginTop: 5,
              textAlign: 'center' }}>
              {positionCount === 0 ? 'Your first trade will create your book.'
                : 'Open the book to manage them.'}
            </div>
          </div>
          <div style={{ width: 1, background: INK.rule }} />
          <div className="flex flex-col items-center justify-center" style={{ width: '31%' }}>
            <div style={{ fontFamily: SANS, fontSize: 13, color: INK.body }}>Open P&L</div>
            <div style={{ fontFamily: SERIF, fontSize: 34, marginTop: 8,
              color: bookPnl > 0 ? '#5FA463' : bookPnl < 0 ? '#D9403D' : '#EFEAE0' }}>
              {bookPnl < 0 ? '−' : ''}${Math.abs(Math.round(bookPnl)).toLocaleString('en-US')}
            </div>
          </div>
          <div style={{ width: 1, background: INK.rule }} />
          <div className="flex flex-col items-center justify-center" style={{ width: '31%' }}>
            <div style={{ fontFamily: SANS, fontSize: 13, color: INK.body }}>Risk used</div>
            <div style={{ fontFamily: SERIF, fontSize: 34, marginTop: 8,
              color: riskPct >= 85 ? '#D9A85C' : '#EFEAE0' }}>
              {riskPct}%
            </div>
          </div>
        </div>
      </Tile>
    </>
  )
}
