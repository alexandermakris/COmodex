// OfficePage.jsx — the OFFICE category hub (FIFA Office analog), locked
// per the approved architecture:
//
//   row 1  INBOX · FINANCES · DESK EXPECTATIONS (the hero — MD review)
//   row 2  COLLEAGUES · MENTOR⇄JUNIOR DESK · COMPLIANCE · OPPORTUNITIES
//
// Rules the page is strict about:
//   - DESK EXPECTATIONS shows exactly three things: kicker, big position,
//     verdict. Review pressure, nothing else.
//   - FINANCES is three numbers, not a mini Book screen.
//   - The apprenticeship tile morphs by rank: MENTOR (your senior) until
//     Senior Trader, then JUNIOR DESK (your analyst). Useful at every rank.
//   - OPPORTUNITIES is the applications home — muted until a real approach
//     exists (state.headhunterOffer), then gold edge + badge.

import React from 'react'
import { useStore, totalEquity } from '../../state/store.jsx'
import { RANKS, rankById, rankAtLeast } from '../../engine/ranks.js'
import { cohortProgress, COHORT_PROMOTION, minTenureFor } from '../../engine/cohortPromotion.js'
import { playerPosition, rankedCohort } from '../../engine/careerCohort.js'
import { unreadMail, buildMailbox } from '../../engine/mailbox.js'
import { complianceNotices } from '../../engine/compliance.js'
import { firmById } from '../../data/firms.js'
import { careerMarketRows } from '../../engine/careerMarket.js'
import { mdConfidence, objectivesAtRisk } from '../../engine/objectives.js'
import { SERIF, SANS, INK } from './CareerShell.jsx'
import { Tile, TileHead } from './DeskHub.jsx'
import { sfx } from '../../utils/sound.js'

const GREEN = '#5FA463'
const RED = '#D9403D'
const AMBER = '#D9A85C'

const fmt$ = (n) => `$${Math.abs(Math.round(n)).toLocaleString('en-US')}`

// Gold line icons for the door tiles, in the envelope's visual family.
function DoorIcon({ kind, dim }) {
  const s = { stroke: dim ? INK.faint : INK.gold, strokeWidth: 2, fill: 'none' }
  return (
    <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
      {kind === 'people' && <>
        <circle cx="16" cy="15" r="6" {...s} />
        <path d="M4 39c0-8 5.5-13 12-13s12 5 12 13" {...s} />
        <circle cx="33" cy="17" r="5" {...s} />
        <path d="M30 25c6.5 0 12 4.5 12 12" {...s} />
      </>}
      {kind === 'junior' && <>
        <circle cx="23" cy="13" r="6" {...s} />
        <path d="M9 41c0-9 6-14 14-14s14 5 14 14" {...s} />
        <path d="M23 27v8M19 31h8" {...s} />
      </>}
      {kind === 'mentor' && <>
        <circle cx="16" cy="14" r="6" {...s} />
        <path d="M4 40c0-8 5.5-13 12-13s12 5 12 13" {...s} />
        <path d="M33 8v12M27 14h12" {...s} />
        <path d="M31 30l4 4 7-8" {...s} />
      </>}
      {kind === 'lock' && <>
        <rect x="12" y="20" width="22" height="18" {...s} />
        <path d="M16 20v-5a7 7 0 0 1 14 0v5" {...s} />
      </>}
      {kind === 'shield' && <>
        <path d="M23 5l15 6v11c0 10-6.5 16.5-15 19-8.5-2.5-15-9-15-19V11z" {...s} />
        <path d="M16.5 22.5l5 5 8.5-9" {...s} />
      </>}
      {kind === 'case' && <>
        <rect x="7" y="16" width="32" height="22" {...s} />
        <path d="M17 16v-5h12v5M7 26h32" {...s} />
      </>}
    </svg>
  )
}

function DoorTile({ x, y, w, title, copy, live, liveColor, icon, onClick, locked, badge, accent }) {
  return (
    <Tile x={x} y={y} w={w} h={280} onClick={locked ? undefined : onClick}
      title={locked ? 'Locked for now' : title}>
      {accent && <div className="absolute inset-0 pointer-events-none"
        style={{ border: `1px solid ${INK.gold}`, boxShadow: 'inset 0 0 34px rgba(201,160,99,0.13)' }} />}
      <div style={{ padding: '26px 30px 0', opacity: locked ? 0.55 : 1 }}>
        <div style={{ fontFamily: SERIF, fontSize: 24, letterSpacing: '0.05em', color: INK.headline,
          lineHeight: 1.15 }}>
          {title}
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 16, lineHeight: '25px', color: INK.body,
          marginTop: 14, maxWidth: w - 60 }}>
          {copy}
        </div>
        {live && (
          <div style={{ fontFamily: SANS, fontSize: 12, fontWeight: 600, letterSpacing: '0.12em',
            color: liveColor || INK.dim, marginTop: 14 }}>
            {live}
          </div>
        )}
      </div>
      <span className="absolute" style={{ right: 24, bottom: 20, opacity: locked ? 0.5 : 0.9 }}>
        <DoorIcon kind={locked ? 'lock' : icon} dim={locked} />
      </span>
      {badge > 0 && (
        <span className="absolute flex items-center justify-center rounded-full"
          style={{ right: 20, top: 20, width: 24, height: 24, background: INK.badge,
            color: '#14110C', fontFamily: SANS, fontSize: 12.5, fontWeight: 700 }}>
          {badge}
        </span>
      )}
    </Tile>
  )
}

export default function OfficePage({ onNav }) {
  const { state } = useStore()
  const rank = rankById(state.rank)
  const tier = Math.max(0, RANKS.findIndex(r => r.id === state.rank))

  // INBOX
  const unread = unreadMail(state)
  const top = unread[0] || buildMailbox(state)[0]

  // FINANCES — three numbers, no more.
  const netPnl = totalEquity(state) - (state.initialCash || 0)
  const bookCap = (typeof state.bookSize === 'number' ? state.bookSize : rank?.bookSize) || 0
  const comp = rank?.salary || 0
  const bonus = state.yearEndBonus?.bonusAmount || 0

  // DESK EXPECTATIONS — position + verdict, nothing else.
  const pos = state.careerCohort ? playerPosition(state.careerCohort) : null
  const prog = cohortProgress(state)
  const topN = Number((prog.label || '').match(/top (\d+)/)?.[1]) || null
  const verdict = prog.blockedBy === null && prog.fraction === 1 && prog.label !== 'Top rank'
    ? { text: 'PROMOTION ELIGIBLE', color: INK.goldBright }
    : prog.blockedBy === 'cohort_position'
      ? { text: topN ? `NEED TOP ${topN}` : 'BELOW THE BAR', color: AMBER }
      // Top of the cohort with everything else served, waiting on a seat: the
      // gate IS blocking, so this can't read as a plain green ON TRACK.
      : prog.blockedBy === 'waiting_for_slot'
        ? { text: 'WAITING FOR A SEAT', color: AMBER }
      : (prog.blockedBy === 'no_cohort' || prog.blockedBy === 'not_in_cohort' || pos == null)
        ? { text: 'FIRST REVIEW AHEAD', color: INK.dim }
        : { text: 'ON TRACK', color: GREEN }

  // Latest objectives — the rank's real promotion requirements, live.
  const cfg = COHORT_PROMOTION[state.rank]
  const me = state.careerCohort ? rankedCohort(state.careerCohort).find(r => r.isPlayer) : null
  const daysInRank = (state.dayIndex || 0) - (state.lastPromotionDay || 0)
  // Same two corrections as the CAREER panel: quarters-in-band lives on the
  // career state (the cohort member's copy is never written), and the tenure
  // floor is the MD-adjusted one the gate actually applies.
  const qib = state.cohortQuartersInBand || 0
  const tenureFloor = minTenureFor(state) ?? cfg?.minTenureDays
  const objectives = !cfg ? [{ met: true, text: 'Top of the ladder. Keep the seat.' }] : [
    { met: pos != null && pos <= cfg.topN,
      text: `Finish top ${cfg.topN} of the desk cohort${pos != null && pos > cfg.topN ? ` — #${pos} now` : ''}` },
    { met: daysInRank >= tenureFloor,
      text: `Hold the seat ${tenureFloor} days — ${Math.min(daysInRank, tenureFloor)}/${tenureFloor}` },
    { met: qib >= cfg.consecutiveQuarters,
      text: `${cfg.consecutiveQuarters} consecutive quarter${cfg.consecutiveQuarters === 1 ? '' : 's'} in the band — ${Math.min(qib, cfg.consecutiveQuarters)}/${cfg.consecutiveQuarters}` },
    ...(cfg.slotOpenPerYear != null ? [{ met: !!state.cohortSlotOpen,
      text: state.cohortSlotOpen ? 'A seat is open at the next rank'
        : 'A seat has to open at the next rank' }] : []),
  ]

  // Doors
  const notices = complianceNotices(state)
  const actions = notices.filter(n => n.severity === 'action').length
  const offer = state.headhunterOffer
  const offerFirm = offer ? (firmById?.(offer.firmId)?.name || 'A rival desk') : null
  const openDesks = careerMarketRows(state).filter(r => !r.isHome && r.hiring.level === 2).length
  const liveApps = (state.applications || []).filter(a => !a.rejected)
  const appInterviews = liveApps.filter(a => a.stage >= 2).length
  const confidence = mdConfidence(state)
  const atRisk = objectivesAtRisk(state)
  const juniorUnlocked = rankAtLeast(state.rank, 'senior')
  const jt = state.juniorTrader

  const finRows = [
    { l: 'NET P&L', v: `${netPnl >= 0 ? '+' : '−'}${fmt$(netPnl)}`,
      arrow: netPnl >= 0 ? '▲' : '▼', c: netPnl >= 0 ? GREEN : RED },
    { l: 'BOOK LIMIT', v: fmt$(bookCap), c: '#EFEAE0' },
    { l: 'COMPENSATION', v: bonus ? `${fmt$(comp)} + ${fmt$(bonus)} bonus` : fmt$(comp), c: '#EFEAE0' },
  ]

  return (
    <>
      {/* ── INBOX ── */}
      <Tile x={62} y={228} w={380} h={384} onClick={() => onNav('office-inbox')} title="Open your inbox">
        <TileHead text="INBOX" />
        <div className="absolute" style={{ left: 0, right: 0, top: 104, textAlign: 'center' }}>
          <span className="relative inline-block">
            <svg width="86" height="63" viewBox="0 0 76 56" fill="none">
              <rect x="1.5" y="1.5" width="73" height="53" stroke={INK.gold} strokeWidth="2" />
              <path d="M2 3l36 30L74 3" stroke={INK.gold} strokeWidth="2" strokeLinejoin="round" />
            </svg>
            {unread.length > 0 && (
              <span className="absolute flex items-center justify-center rounded-full"
                style={{ right: -15, top: -13, width: 27, height: 27, background: INK.badge,
                  color: '#14110C', fontFamily: SANS, fontSize: 13.5, fontWeight: 700 }}>
                {Math.min(unread.length, 9)}
              </span>
            )}
          </span>
          <div style={{ fontFamily: SANS, fontSize: 13, letterSpacing: '0.1em', color: INK.dim,
            marginTop: 18 }}>
            {unread.length === 0 ? 'NO UNREAD LETTERS'
              : `${unread.length} UNREAD ${unread.length === 1 ? 'LETTER' : 'LETTERS'}`}
          </div>
        </div>
        {top && (
          <div className="absolute" style={{ left: 34, right: 34, top: 266, textAlign: 'center' }}>
            <div style={{ fontFamily: SERIF, fontSize: 18.5, color: '#D8D4CC' }}>{top.from}</div>
            <div style={{ fontFamily: SERIF, fontSize: 16, color: INK.body, marginTop: 8,
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {top.subject}
            </div>
          </div>
        )}
        <span className="absolute" style={{ left: 0, right: 0, bottom: 22, textAlign: 'center',
          fontFamily: SANS, fontSize: 11.5, fontWeight: 600, letterSpacing: '0.2em',
          color: INK.goldBright }}>
          OPEN INBOX →
        </span>
      </Tile>

      {/* ── FINANCES ── */}
      <Tile x={458} y={228} w={380} h={384} onClick={() => onNav('stats')} title="Your book and record">
        <TileHead text="FINANCES" />
        <div className="absolute" style={{ left: 34, right: 120, top: 104 }}>
          {finRows.map(r => (
            <div key={r.l} style={{ marginBottom: 30 }}>
              <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: '0.18em',
                color: INK.faint }}>{r.l}</div>
              <div style={{ fontFamily: SERIF, fontSize: r.v.length > 18 ? 20 : 27, color: r.c,
                marginTop: 6, whiteSpace: 'nowrap' }}>
                {r.v} {r.arrow && <span style={{ fontSize: 15 }}>{r.arrow}</span>}
              </div>
            </div>
          ))}
        </div>
        <span className="absolute flex items-center justify-center rounded-full"
          style={{ right: 26, top: 288, width: 64, height: 64, border: `1.5px solid ${INK.gold}`,
            opacity: 0.7 }}>
          <span style={{ fontFamily: SERIF, fontSize: 30, color: INK.gold }}>$</span>
        </span>
      </Tile>

      {/* ── DESK EXPECTATIONS — the wide hero ── */}
      <Tile x={854} y={228} w={762} h={384} onClick={() => onNav('objectives')}
        title="Your objectives this quarter">
        <TileHead text="DESK EXPECTATIONS" right={
          <span style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: '0.24em',
            color: atRisk > 0 ? AMBER : INK.gold }}>
            {atRisk > 0 ? `${atRisk} AT RISK` : `MD CONFIDENCE ${confidence}`}
          </span>} />
        <div className="absolute flex items-center" style={{ left: 34, top: 96, gap: 26 }}>
          <span className="flex items-center justify-center"
            style={{ width: 108, height: 108, border: `1px solid ${INK.gold}`,
              background: 'rgba(201,160,99,0.06)' }}>
            <span style={{ fontFamily: SERIF, fontSize: 56, color: INK.goldBright }}>
              {pos != null ? <><span style={{ fontSize: 28, verticalAlign: '8px', opacity: 0.8 }}>#</span>{pos}</> : '—'}
            </span>
          </span>
          <span style={{ fontFamily: SANS, fontSize: 21, fontWeight: 600, letterSpacing: '0.22em',
            color: verdict.color }}>
            {verdict.text}
          </span>
        </div>
        <div className="absolute" style={{ left: 34, right: 34, top: 236 }}>
          <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: '0.2em',
            color: INK.dim, borderBottom: `1px solid ${INK.rule}`, paddingBottom: 9 }}>
            LATEST OBJECTIVES
          </div>
          {objectives.map(o => (
            <div key={o.text} className="flex items-center" style={{ gap: 12, marginTop: 13 }}>
              {o.met ? (
                <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">
                  <circle cx="7.5" cy="7.5" r="6.75" stroke={GREEN} strokeWidth="1.5" fill="none" />
                  <path d="M4.4 7.8l2.1 2.1 4-4.6" stroke={GREEN} strokeWidth="1.5" fill="none" />
                </svg>
              ) : (
                <span className="rounded-full" style={{ width: 9, height: 9, margin: 3,
                  border: `1.5px solid ${INK.faint}` }} />
              )}
              <span style={{ fontFamily: SERIF, fontSize: 15.5, color: o.met ? INK.dim : '#D8D3C9' }}>
                {o.text}
              </span>
            </div>
          ))}
        </div>
      </Tile>

      {/* ── doors ── */}
      <DoorTile x={62} y={628} w={380} icon="people" onClick={() => onNav('city')}
        title="COLLEAGUES & THE STREET"
        copy="The people who remember you — and the city your desk sits in."
        live="THE CAST · THE MAP" liveColor={INK.gold} />
      {/* The apprenticeship slot: you are mentored until, at Senior Trader,
          you become the mentor. Same tile, both sides of the relationship. */}
      {juniorUnlocked ? (
        <DoorTile x={458} y={628} w={380} icon="junior"
          title="JUNIOR DESK"
          copy={jt ? `Mentor ${jt.name} on the desk.` : 'A junior seat opens beside you.'}
          live={jt ? `${(jt.pnl || 0) >= 0 ? '+' : '−'}${fmt$(jt.pnl || 0)} UNDER YOUR WING` : 'NO JUNIOR ASSIGNED YET'}
          liveColor={jt ? ((jt.pnl || 0) >= 0 ? GREEN : RED) : INK.faint} />
      ) : (
        <DoorTile x={458} y={628} w={380} icon="mentor"
          title="MENTOR"
          copy="Your senior keeps a chair by the screens — bring questions."
          live="WEEKLY FOCUS & COACHING"
          liveColor={INK.faint} />
      )}
      <DoorTile x={854} y={628} w={373} icon="shield" onClick={() => onNav('office-compliance')}
        title="COMPLIANCE" copy="Position limits, drawdown protocol, and the comms log."
        live={actions > 0 ? `${actions} ${actions === 1 ? 'ACTION' : 'ACTIONS'} REQUIRED`
          : notices.length > 0 ? `${notices.length} UNDER WATCH` : '0 ACTIONS REQUIRED'}
        liveColor={actions > 0 ? INK.goldBright : notices.length ? AMBER : INK.faint}
        badge={actions} />
      <DoorTile x={1243} y={628} w={373} icon="case" onClick={() => onNav('careers')}
        accent={!!offer || appInterviews > 0} badge={offer ? 1 : liveApps.length}
        title="OPPORTUNITIES"
        copy={offer ? `${offerFirm} — confidential approach.`
          : !rankAtLeast(state.rank, 'junior') ? 'Graduate seats, applications, and who is hiring.'
            : 'Applications, recruiter contact, external interest.'}
        live={offer ? 'HEAR THEM OUT →'
          : appInterviews > 0 ? `${appInterviews} INTERVIEW${appInterviews === 1 ? '' : 'S'} IN PROGRESS`
            : liveApps.length > 0 ? `${liveApps.length} APPLICATION${liveApps.length === 1 ? '' : 'S'} LIVE`
              : `${openDesks} DESK${openDesks === 1 ? '' : 'S'} HIRING NOW`}
        liveColor={offer || liveApps.length ? INK.goldBright : INK.faint} />
    </>
  )
}
