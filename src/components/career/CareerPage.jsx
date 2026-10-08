// CareerPage.jsx — the CAREER category hub (FIFA Season analog), per the
// approved information architecture:
//
//   CALENDAR          the season's clocks, live — catalysts + review countdown
//   CAREER TARGET     what you are working toward next: chosen goal,
//                     readiness, missing requirements, matching openings.
//                     Pairs with OFFICE → OPPORTUNITIES (want vs can).
//   SPECIALISATION    your commodity identity, drawn from real closed trades
//   YOUR RECORD       career honours and records
//   COHORT STANDINGS  the full class table with the promotion cutline —
//                     the deep version of DESK's snapshot
//   CAREER PATH       rank now, rank next, days to review

import React from 'react'
import { useStore } from '../../state/store.jsx'
import { RANKS, rankById, rankAtLeast } from '../../engine/ranks.js'
import { cohortStandings } from '../../engine/careerCohort.js'
import { COHORT_PROMOTION, getPromotionStatus } from '../../engine/cohortPromotion.js'
import { promotionChecklist, objectivesLine, promotionHeadline, cohortReviewLine, seatNote } from './promotionView.js'
import { playerSpecialisation } from '../../engine/specialisation.js'
import { careerMarketRows } from '../../engine/careerMarket.js'
import { COMMODITIES, COMMODITY_GROUPS } from '../../engine/commodities.js'
import { getEra } from '../../data/eras.js'
import { calendarFor } from '../../state/calendar.js'
import { SERIF, SANS, INK, eraBaseYear } from './CareerShell.jsx'
import { Tile } from './DeskHub.jsx'
import { sfx } from '../../utils/sound.js'

const GREEN = '#5FA463'

function RowIcon({ kind }) {
  const s = { stroke: INK.gold, strokeWidth: 1.6, fill: 'none' }
  return (
    <svg width="19" height="19" viewBox="0 0 19 19" aria-hidden="true">
      {kind === 'cal' && <>
        <rect x="2" y="4" width="15" height="13" {...s} />
        <path d="M2 8h15M6 2v4M13 2v4" {...s} />
      </>}
      {kind === 'clock' && <>
        <circle cx="9.5" cy="9.5" r="7.5" {...s} />
        <path d="M9.5 5.5v4.5l3 2" {...s} />
      </>}
      {kind === 'doc' && <>
        <path d="M4 2h8l3 3v12H4z" {...s} />
        <path d="M7 9h5M7 12.5h5" {...s} />
      </>}
    </svg>
  )
}

function ReqMark({ met }) {
  return met ? (
    <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx="7.5" cy="7.5" r="6.75" stroke={GREEN} strokeWidth="1.5" fill="none" />
      <path d="M4.4 7.8l2.1 2.1 4-4.6" stroke={GREEN} strokeWidth="1.5" fill="none" />
    </svg>
  ) : (
    <span className="rounded-full" style={{ width: 9, height: 9, margin: 3, flexShrink: 0,
      border: `1.5px solid ${INK.faint}` }} />
  )
}

function LaurelGlyph() {
  const s = { stroke: INK.gold, strokeWidth: 1.4, fill: 'none' }
  return (
    <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
      <path d="M23 8v30M23 8l-3 4M23 8l3 4" {...s} />
      <path d="M16 40c-6-3-9-9-8-16M12 30c-3-1-5-4-5-8M14 22c-2 0-4-2-4-5" {...s} />
      <path d="M30 40c6-3 9-9 8-16M34 30c3-1 5-4 5-8M32 22c2 0 4-2 4-5" {...s} />
    </svg>
  )
}

function RecordStat({ label, value }) {
  return (
    <div>
      <div style={{ fontFamily: SERIF, fontSize: 27, color: INK.headline }}>{value}</div>
      <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 600, letterSpacing: '0.16em',
        color: INK.dim, marginTop: 4 }}>{label}</div>
    </div>
  )
}

const phrase = (d) => d <= 0 ? 'Today' : d === 1 ? 'Tomorrow' : `${d} days`

// The choosable targets, in cycle order.
const TARGET_KEYS = ['promotion', 'spec:energy', 'spec:metals', 'spec:grains',
  'spec:softs', 'spec:livestock', 'move']

export default function CareerPage({ onNav }) {
  const { state, dispatch } = useStore()
  const era = getEra(state.era)
  const cal = calendarFor(state.dayIndex)
  const year = eraBaseYear(state) + cal.year

  // The season's clocks — real catalysts plus the fixed rhythm.
  const upcoming = (state.calendar?.upcoming || []).slice(0, 2)
  const rows = upcoming.map(u => ({ icon: 'cal', text: `${u.title} — ${phrase(u.daysAway)}` }))
  if (rows.length < 2) {
    const toFriday = ((5 - cal.dayOfWeek) + 7) % 7 || 7
    rows.push({ icon: 'clock', text: `Weekly Review — ${phrase(toFriday)}` })
  }
  const toAnnual = 365 - ((state.dayIndex || 0) % 365)
  rows.push({ icon: 'doc', text: `Annual Review — ${toAnnual} days` })

  // The class, and the ladder.
  // This screen decides nothing about promotion. The standings are the live
  // view of the player's CURRENT cohort, and everything about whether and when
  // a promotion is due comes from the one canonical evaluator - it used to
  // rebuild its own checklist, with its own idea of tenure and quarters, which
  // is how it ended up showing a readiness figure the engine never agreed with.
  const cohort = cohortStandings(state)
  const promotion = getPromotionStatus(state)
  const qib = promotion.requirements?.reviewsInBand.current || 0   // a fact, read from the engine
  const rank = rankById(state.rank)
  const tier = Math.max(0, RANKS.findIndex(r => r.id === state.rank))
  const next = RANKS[tier + 1]
  const cfg = COHORT_PROMOTION[state.rank]

  // ── CAREER TARGET — chosen goal, real requirements ──
  const closed = state.closedTrades || []
  const spec = playerSpecialisation(state)
  const openDesks = careerMarketRows(state).filter(r => !r.isHome && r.hiring.level === 2).length
  const groupLabel = (g) => COMMODITY_GROUPS.find(x => x.id === g)?.label || g
  const groupMarkets = (g) => Object.values(COMMODITIES)
    .filter(c => c.group === g && state.prices?.[c.id] != null).length

  const targetKey = TARGET_KEYS.includes(state.careerTarget?.key)
    ? state.careerTarget.key : 'promotion'

  const buildTarget = (key) => {
    if (key === 'move') {
      const offer = state.headhunterOffer
      return {
        label: 'MOVE TRADING HOUSES',
        reqs: [
          { met: rankAtLeast(state.rank, 'junior'), text: 'Reach Junior Trader — desks poach from there up' },
          { met: qib >= 2, text: `2 desk reviews in the band — ${Math.min(qib, 2)}/2` },
          { met: !!offer, text: 'A confidential approach in hand' },
        ],
        match: offer ? '1 APPROACH ON THE TABLE — SEE OPPORTUNITIES'
          : `${openDesks} DESKS HIRING NOW — SEE OPPORTUNITIES`,
      }
    }
    if (key.startsWith('spec:')) {
      const g = key.slice(5)
      const label = groupLabel(g)
      const n = closed.filter(t => COMMODITIES[t.commodityId]?.group === g).length
      const hasEdge = !!spec && COMMODITIES[spec.commodityId]?.group === g
      return {
        label: `BECOME ${g === 'energy' ? 'AN' : 'A'} ${label.toUpperCase()} TRADER`,
        reqs: [
          { met: n >= 10, text: `10 closed trades in ${label.toLowerCase()} — ${Math.min(n, 10)}/10` },
          { met: hasEdge, text: `An edge in one ${label.toLowerCase()} market` },
          { met: rankAtLeast(state.rank, 'trader'), text: 'Reach Trader — specialists declare from there' },
        ],
        match: `${groupMarkets(g)} ${label.toUpperCase()} MARKETS ON THE BOARD`,
      }
    }
    // promotion (default)
    if (!next) return {
      label: 'HOLD THE PARTNERSHIP',
      reqs: [{ met: true, text: 'Top of the ladder. Keep the seat.' }],
      match: `ANNUAL REVIEW IN ${toAnnual} DAYS`,
    }
    // Everything below is the evaluator's answer, formatted. The checklist, the
    // tenure countdown (the MD-adjusted number the gate enforces), the seat
    // line and the readiness count are the same facts the reducer acts on.
    const standing = promotion.requirements?.cohortBand.position
    return {
      label: `MAKE ${next.label.toUpperCase()}`,
      reqs: promotionChecklist(promotion),
      objective: objectivesLine(promotion),
      seatNote: seatNote(promotion),
      readiness: promotion.readiness,
      headline: promotionHeadline(promotion),
      match: [
        standing != null ? `#${standing} OF ${cohort.length}` : null,
        cohortReviewLine(promotion),
      ].filter(Boolean).join(' · ') || 'YOUR COHORT FORMS AFTER THE FIRST REVIEW',
    }
  }
  const target = buildTarget(targetKey)
  // Requirements complete out of requirements that exist - a count, not a
  // percentage built from anything but the requirements themselves. (There is
  // no stored readiness figure and no hard-coded ceiling.) For the promotion
  // target the count comes straight from the evaluator.
  const readyDone = target.readiness ? target.readiness.completed : target.reqs.filter(r => r.met).length
  const readyTotal = target.readiness ? target.readiness.total : target.reqs.length
  const readiness = readyTotal ? readyDone / readyTotal : 1
  const cycleTarget = () => {
    const i = TARGET_KEYS.indexOf(targetKey)
    dispatch({ type: 'SET_CAREER_TARGET', target: { key: TARGET_KEYS[(i + 1) % TARGET_KEYS.length] } })
  }

  // ── SPECIALISATION — your trades draw your identity ──
  const byMarket = {}
  closed.forEach(t => {
    if (!t.commodityId || !COMMODITIES[t.commodityId]) return
    byMarket[t.commodityId] = (byMarket[t.commodityId] || 0) + 1
  })
  const topMarkets = Object.entries(byMarket).sort((a, b) => b[1] - a[1]).slice(0, 3)
  const maxCount = topMarkets[0]?.[1] || 1

  return (
    <>
      {/* ── CALENDAR ── */}
      <Tile x={62} y={228} w={709} h={227} onClick={() => onNav('calendar')}
        title="Open the desk calendar">
        <div className="flex items-baseline justify-between" style={{ padding: '24px 30px 0' }}>
          <span style={{ fontFamily: SERIF, fontSize: 30, letterSpacing: '0.06em',
            color: INK.headline }}>CALENDAR</span>
          <span style={{ fontFamily: SANS, fontSize: 11.5, fontWeight: 600, letterSpacing: '0.2em',
            color: INK.gold }}>
            {year} · {(era?.name || '').toUpperCase()}
          </span>
        </div>
        <div style={{ padding: '10px 30px 0', fontFamily: SERIF, fontSize: 16.5, color: INK.body }}>
          Your complete schedule and events
        </div>
        <div className="absolute" style={{ left: 30, top: 116 }}>
          {rows.slice(0, 3).map(r => (
            <div key={r.text} className="flex items-center" style={{ gap: 13, marginBottom: 12 }}>
              <RowIcon kind={r.icon} />
              <span style={{ fontFamily: SERIF, fontSize: 16.5, color: '#D8D3C9' }}>{r.text}</span>
            </div>
          ))}
        </div>
        <img src="/career/career/calendar_glyph.png" alt="" draggable="false"
          className="absolute select-none" style={{ right: 36, top: 78, width: 116, opacity: 0.95 }} />
      </Tile>

      {/* ── CAREER TARGET — what you are working toward next ── */}
      <Tile x={787} y={228} w={829} h={227}>
        <div style={{ padding: '20px 30px 0' }}>
          <div className="flex items-baseline justify-between">
            <span style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.24em',
              color: INK.gold }}>CAREER TARGET</span>
            <button onClick={() => { sfx.click(); cycleTarget() }}
              style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 600, letterSpacing: '0.16em',
                color: INK.dim, background: 'transparent', border: `1px solid ${INK.panelBorder}`,
                padding: '5px 12px', cursor: 'pointer' }}>
              CHANGE TARGET →
            </button>
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 31, letterSpacing: '0.04em',
            color: INK.headline, marginTop: 10 }}>
            {target.label}
          </div>
        </div>
        <div className="absolute" style={{ left: 30, bottom: 26, width: 330 }}>
          <div className="flex items-baseline justify-between" style={{ marginBottom: 7 }}>
            <span style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 600,
              letterSpacing: '0.18em', color: INK.faint }}>READINESS</span>
            <span style={{ fontFamily: SERIF, fontSize: 16,
              color: readiness === 1 ? GREEN : INK.goldBright }}>{readyDone} / {readyTotal}</span>
          </div>
          <div style={{ height: 4, background: 'rgba(255,255,255,0.08)' }}>
            <div style={{ height: 4, width: `${readiness * 100}%`,
              background: readiness === 1 ? GREEN : INK.gold }} />
          </div>
          <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 600, letterSpacing: '0.14em',
            color: INK.dim, marginTop: 10 }}>
            {target.match}
          </div>
        </div>
        <div className="absolute" style={{ left: 452, right: 30, top: 24 }}>
          <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 600, letterSpacing: '0.2em',
            color: INK.dim, borderBottom: `1px solid ${INK.rule}`, paddingBottom: 8 }}>
            REQUIREMENTS
          </div>
          {target.reqs.map(r => (
            <div key={r.key || r.text} className="flex items-center" style={{ gap: 11, marginTop: 11 }}>
              <ReqMark met={r.met} />
              <span style={{ fontFamily: SERIF, fontSize: 14.5,
                color: r.met ? INK.dim : '#D8D3C9' }}>{r.text}</span>
            </div>
          ))}
          {target.objective && (
            <div className="flex items-baseline" style={{ gap: 11, marginTop: 13 }}>
              <ReqMark met={target.objective.met} />
              <span style={{ fontFamily: SERIF, fontSize: 13, color: INK.dim }}>
                {target.objective.text}
                <span style={{ fontFamily: SANS, fontSize: 10.5, letterSpacing: '0.08em',
                  color: INK.faint, marginLeft: 8 }}>{target.objective.note}</span>
              </span>
            </div>
          )}

        </div>
      </Tile>

      {/* ── SPECIALISATION — the trader your trades say you are ── */}
      <Tile x={62} y={471} w={709} h={211}>
        <div style={{ padding: '22px 30px 0' }}>
          <span style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.24em',
            color: INK.gold }}>SPECIALISATION</span>
          <div style={{ fontFamily: SERIF, fontSize: 27, color: INK.headline, marginTop: 10,
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 330 }}>
            {spec ? `${COMMODITIES[spec.commodityId]?.name || spec.commodityId}` : 'GENERALIST'}
          </div>
          <div style={{ fontFamily: SANS, fontSize: 12, color: INK.dim, marginTop: 8,
            lineHeight: '19px', maxWidth: 320 }}>
            {spec
              ? `${spec.label} — ${spec.count} closed trades in the market.`
              : `${Math.min(closed.length, 8)} of 8 closed trades toward your first edge.`}
          </div>
        </div>
        <div className="absolute" style={{ left: 400, right: 30, top: 30 }}>
          <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 600, letterSpacing: '0.2em',
            color: INK.dim, borderBottom: `1px solid ${INK.rule}`, paddingBottom: 8 }}>
            MOST TRADED
          </div>
          {topMarkets.map(([id, n]) => (
            <div key={id} className="flex items-center" style={{ gap: 12, marginTop: 12 }}>
              <span style={{ fontFamily: SERIF, fontSize: 14.5, color: '#D8D3C9', width: 130,
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {COMMODITIES[id]?.name || id}
              </span>
              <span style={{ flex: 1, height: 4, background: 'rgba(255,255,255,0.08)' }}>
                <span className="block" style={{ height: 4, width: `${(n / maxCount) * 100}%`,
                  background: INK.gold }} />
              </span>
              <span style={{ fontFamily: SANS, fontSize: 12, color: INK.body, width: 24,
                textAlign: 'right' }}>{n}</span>
            </div>
          ))}
          {!topMarkets.length && (
            <div style={{ fontFamily: SANS, fontSize: 12.5, color: INK.dim, paddingTop: 14 }}>
              Your closed trades will draw your edge here.
            </div>
          )}
        </div>
      </Tile>

      {/* ── YOUR RECORD — career honours and records ── */}
      <Tile x={62} y={698} w={709} h={210}>
        <div className="flex items-center" style={{ padding: '26px 30px 0', gap: 18 }}>
          <LaurelGlyph />
          <div>
            <span style={{ fontFamily: SERIF, fontSize: 26, letterSpacing: '0.05em',
              color: INK.headline }}>YOUR RECORD</span>
            <div style={{ fontFamily: SERIF, fontSize: 15.5, color: INK.body, marginTop: 4 }}>
              In-depth statistics for your career
            </div>
          </div>
        </div>
        <div className="absolute flex" style={{ left: 30, right: 30, bottom: 26, gap: 56 }}>
          <RecordStat label="TRADES CLOSED" value={closed.length} />
          <RecordStat label="WIN RATE"
            value={closed.length ? `${Math.round(closed.filter(t => (t.pnl || 0) > 0).length / closed.length * 100)}%` : '—'} />
          <RecordStat label="BEST TRADE"
            value={closed.length ? `${Math.max(...closed.map(t => t.pnl || 0)) >= 0 ? '+' : '−'}$${Math.abs(Math.max(...closed.map(t => t.pnl || 0))).toLocaleString('en-US', { maximumFractionDigits: 0 })}` : '—'} />
          <RecordStat label="DAYS ON DESK" value={(state.dayIndex || 0) + 1} />
        </div>
      </Tile>

      {/* ── COHORT STANDINGS — the full class, with the promotion cutline ── */}
      <Tile x={787} y={471} w={402} h={437}>
        <div style={{ padding: '24px 30px 0', fontFamily: SERIF, fontSize: 28,
          letterSpacing: '0.06em', color: INK.headline }}>
          COHORT STANDINGS
        </div>
        <div className="absolute" style={{ left: 30, right: 30, top: 84 }}>
          <div className="relative" style={{ height: 26, borderBottom: `1px solid ${INK.rule}`,
            fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.16em',
            color: INK.gold }}>
            <span className="absolute" style={{ right: 96 }}>REV</span>
            <span className="absolute" style={{ right: 0 }}>SCORE</span>
          </div>
          {cohort.slice(0, 6).map((m, i) => (
            <div key={m.memberId} className="relative"
              style={{ height: 44,
                borderBottom: cfg && i + 1 === cfg.topN && i < cohort.length - 1
                  ? '1px dashed rgba(201,160,99,0.55)' : `1px solid ${INK.rule}`,
                border: m.isPlayer ? `1px solid ${INK.gold}` : undefined,
                background: m.isPlayer ? 'rgba(201,160,99,0.07)' : 'transparent',
                padding: m.isPlayer ? '0 10px' : 0, margin: m.isPlayer ? '0 -10px' : 0 }}>
              <span className="absolute" style={{ left: m.isPlayer ? 10 : 0, top: 11,
                fontFamily: SERIF, fontSize: 17, color: INK.faint, width: 30 }}>{m.position}</span>
              <span className="absolute" style={{ left: m.isPlayer ? 48 : 38, top: 11,
                fontFamily: SERIF, fontSize: 17.5,
                color: m.isPlayer ? INK.goldBright : INK.body }}>
                {m.isPlayer ? 'You' : (m.name || '').split(' ')[0]}
              </span>
              <span className="absolute" style={{ right: m.isPlayer ? 106 : 96, top: 11,
                fontFamily: SERIF, fontSize: 17, color: '#CFCBC4' }}>{m.reviewsInBand || 0}</span>
              <span className="absolute" style={{ right: m.isPlayer ? 10 : 0, top: 11,
                fontFamily: SERIF, fontSize: 17.5,
                color: m.isPlayer ? INK.goldBright : '#CFCBC4' }}>
                {Math.round((m.score || 0) * 1000).toLocaleString('en-US')}
              </span>
            </div>
          ))}
          {!cohort.length && (
            <div style={{ fontFamily: SANS, fontSize: 13, color: INK.dim, paddingTop: 18 }}>
              Your cohort forms after the first week on the desk.
            </div>
          )}
        </div>
        {cfg && cohort.length > 0 && (
          <div className="absolute" style={{ left: 30, right: 30, bottom: 18, fontFamily: SANS,
            fontSize: 10.5, fontWeight: 600, letterSpacing: '0.18em', color: INK.gold }}>
            ABOVE THE DASHED LINE AT REVIEW = IN THE PROMOTION BAND
          </div>
        )}
      </Tile>

      {/* ── CAREER PATH ── */}
      <Tile x={1205} y={471} w={411} h={437}>
        <div style={{ padding: '24px 30px 0', fontFamily: SERIF, fontSize: 28,
          letterSpacing: '0.06em', color: INK.headline }}>
          CAREER PATH
        </div>
        <div className="absolute" style={{ left: 30, right: 30, top: 104, height: 1,
          background: INK.rule }} />
        <div className="absolute" style={{ left: 0, right: 0, top: 148, textAlign: 'center' }}>
          <div style={{ fontFamily: SERIF, fontSize: 40, letterSpacing: '0.08em',
            color: INK.goldBright }}>
            {(rank?.label || 'Trader').toUpperCase()}
          </div>
          {next && (
            <div style={{ fontFamily: SANS, fontSize: 13, fontWeight: 600, letterSpacing: '0.22em',
              color: INK.gold, marginTop: 26 }}>
              NEXT: {next.label.toUpperCase()}
            </div>
          )}
          <div style={{ fontFamily: SERIF, fontSize: 17.5, color: INK.body, marginTop: 12 }}>
            {cohortReviewLine(promotion)?.toLowerCase().replace(/^./, c => c.toUpperCase()) || 'Your cohort is forming'}
          </div>
          {targetKey === 'promotion' && target.seatNote && (
            <div style={{ fontFamily: SANS, fontSize: 12, lineHeight: '17px', color: INK.dim,
              margin: '16px auto 0', maxWidth: 300 }}>
              {target.seatNote}
            </div>
          )}
        </div>
        <svg className="absolute" style={{ right: 34, bottom: 28, opacity: 0.85 }} width="86"
          height="74" viewBox="0 0 86 74" fill="none" aria-hidden="true">
          <path d="M23 42L43 26l20 16M23 56l20-16 20 16" stroke={INK.gold} strokeWidth="3" />
          <path d="M10 48c-3 8-2 16 3 22M76 48c3 8 2 16-3 22" stroke={INK.gold} strokeWidth="1.6" />
          <path d="M8 44l-5 2M9 52l-6 1M11 60l-6 2M78 44l5 2M77 52l6 1M75 60l6 2"
            stroke={INK.gold} strokeWidth="1.4" />
        </svg>
      </Tile>
    </>
  )
}
