// mailbox.js — the career inbox.
//
// Mail is DERIVED from real career state, not stored copies: the contract
// letter comes from the actual firm and rank terms, promotion letters from
// the rank you actually reached, desk memos from the calendar and the
// trades you actually closed. Only the read-state persists on the save
// (state.mailRead, via MARK_MAIL_READ) — so old saves gain a working inbox
// retroactively, and nothing can drift out of sync with the career.

import { rankById, RANKS } from './ranks.js'
import { firmById } from '../data/firms.js'
import { personFor } from './people.js'
import { rankBookFloor } from './mandate.js'
import { calendarFor, upcomingScheduled } from '../state/calendar.js'
import { fmtUSD } from '../utils/format.js'
import { CITIES } from '../data/cities.js'

const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** All messages for the career, newest first: {id, day, from, subject, body, route?} */
export function buildMailbox(state) {
  const out = []
  const firm = firmById?.(state.firmId) || null
  const rank = rankById(state.rank)
  const startDay = 365   // careers begin after the generated year of history

  // The contract — waiting on day one.
  out.push({
    id: 'contract',
    day: startDay,
    from: `${firm?.name || 'COMMODEX'} · Human Capital`,
    subject: `Your contract — ${firm?.shortName || 'the desk'}`,
    body: `Welcome to the ${firm?.desk || firm?.shortName || 'Geneva'} desk.\n\n`
      + `Position: ${rankById('intern')?.label || 'Summer Intern'}\n`
      + `Base salary: ${fmtUSD(rankById('intern')?.salary || 22000)}\n`
      + `Trading book: ${fmtUSD(rankById('intern')?.bookSize || 10000)}\n\n`
      + `${firm?.culture || 'Show up early. Read everything. Respect the book.'}`,
  })

  // Promotion letters — one per rank actually climbed.
  const tier = RANKS.findIndex(r => r.id === state.rank)
  if (tier > 0) {
    out.push({
      id: `promotion-${state.rank}`,
      day: state.lastPromotionDay || state.dayIndex,
      from: 'Head of Desk',
      subject: `Promotion — ${rank?.label || state.rank}`,
      body: `Effective immediately you carry the desk as ${rank?.label}.\n\n`
        // What THIS player was actually granted: their salary, and the seat's book
        // for their firm (the table figure scaled by the firm's multiplier - the
        // same floor the promotion applied). It used to quote the raw table row,
        // which is not what any firm but the baseline one pays.
        + `Salary: ${fmtUSD(state.salary || rank?.salary || 0)}\nBook: ${fmtUSD(rankBookFloor(state.rank, state))}\n\n`
        + `${rank?.deskExpectations || ''}`,
      route: 'me',
    })
  }

  // M3 — Operations reports: answers to the player's own intel requests,
  // landing the morning after they were asked (derived from world.intel,
  // like every other mail — no stored copies, no separate timers).
  for (const report of state.world?.intel?.opsReports || []) {
    out.push({
      id: `intel-ops-${report.day}-${report.node}`,
      day: report.day,
      from: personFor(state, 'ops')?.name
        ? `Operations · ${personFor(state, 'ops').name}` : 'Operations',
      subject: `${report.nodeLabel} — field report`,
      body: `You asked for eyes on ${report.nodeLabel}.\n\n`
        + report.lines.map(l => `· ${l}`).join('\n')
        + `\n\nBest numbers we can stand behind today. Tank gauging is not an exact science.`,
      route: 'map',
    })
  }

  // M5 — the mentor's first letter: the supervised sleeve, in the mentor's
  // own voice. The graduate's book and delegated calls are real authority,
  // countersigned — and the quarterly review widens it.
  const mentor = personFor(state, 'mentor')
  if (mentor) {
    out.push({
      id: 'mentor-intro',
      day: startDay,
      from: `${mentor.name} · Senior Trader`,
      subject: 'Your book, my signature',
      body: `You carry a small book and the desk's errands from day one — that is not busywork, it is a sleeve of my risk with your name pencilled on it.\n\n`
        + `Trade it. Shepherd what Ops hands you. When a call gets delegated to you, make it — I countersign, which means I answer for you upstairs.\n\n`
        + `Show judgement and the reviews widen the sleeve. Sit on your hands and they will not.\n\n— ${mentor.name.split(' ')[0]}`,
    })
  }

  // M4 — the cargo's voyage beats, derived from the cargo's own log. Only
  // the events flagged as mail-worthy land in the inbox; the full log lives
  // on the cargo page.
  const opsName = personFor(state, 'ops')?.name
  for (const cargo of state.cargoes || []) {
    cargo.events.forEach((e, i) => {
      if (!e.mail) return
      out.push({
        id: `cargo-${cargo.id}-${e.day}-${i}`,
        day: e.day,
        from: opsName ? `Operations · ${opsName}` : 'Operations',
        subject: `${cargo.vessel} — ${cargo.origin} → ${cargo.destination}`,
        body: e.text,
        route: 'cargo',
      })
    })
  }

  // M5 — the tender's beats: the brief, the award, the lapse.
  for (const tender of state.tenders || []) {
    tender.events.forEach((e, i) => {
      if (!e.mail) return
      out.push({
        id: `tender-${tender.id}-${e.day}-${i}`,
        day: e.day,
        from: `${tender.buyerName} · Procurement`,
        subject: `Sealed tender — ${(tender.qtyBbl / 1000).toFixed(0)}k bbl CIF ${tender.destination}`,
        body: e.text,
        route: 'tender',
      })
    })
  }

  // M6 — travel: invitations, arrivals, and the letters home.
  for (const trip of state.trips || []) {
    trip.events.forEach((e, i) => {
      if (!e.mail) return
      out.push({
        id: `trip-${trip.id}-${e.day}-${i}`,
        day: e.day,
        from: trip.kind === 'site'
          ? `${personFor(state, 'mentor')?.name || 'Your mentor'} · Senior Trader`
          : `Operations · ${personFor(state, 'ops')?.name || ''}`.trim(),
        subject: `${trip.place} — ${trip.kind === 'site' ? 'the walkround' : 'ops secondment'}`,
        body: e.text,
        route: 'trip',
      })
    })
  }

  // Head of Desk memo — the next catalyst on the calendar.
  const next = (state.calendar?.upcoming || upcomingScheduled(state, 7) || [])[0]
  if (next?.title) {
    out.push({
      id: `catalyst-${state.dayIndex}-${next.title}`,
      day: state.dayIndex,
      from: 'Head of Desk',
      subject: `[${next.title}]`,
      body: `${next.title} ${next.daysAway <= 0 ? 'prints today' : next.daysAway === 1 ? 'prints tomorrow' : `is ${next.daysAway} days out`}. `
        + `Please review the latest snapshot before the desk positions.`,
      route: 'markets',
    })
  }

  // MD's note on the last closed trade.
  const last = state.closedTrades?.[state.closedTrades.length - 1]
  if (last) {
    const won = (last.pnl || 0) >= 0
    out.push({
      id: `md-${state.closedTrades.length}`,
      day: last.day || state.dayIndex,
      from: CITY_MD(state),
      subject: won ? 'Good close.' : 'About that last position.',
      body: won
        ? `${fmtUSD(Math.abs(last.pnl || 0))} on ${last.commodityId}. Clean read. The desk noticed.`
        : `${fmtUSD(Math.abs(last.pnl || 0))} against you on ${last.commodityId}. Wrong side happens — sloppy sizing doesn't. Tighten up.`,
      route: 'stats',
    })
  }

  // Friday — the weekly review is on the desk.
  const cal = calendarFor(state.dayIndex)
  if (cal.dayOfWeek === 5 && (state.daysPlayed || 0) > 0) {
    out.push({
      id: `weekly-${state.dayIndex}`,
      day: state.dayIndex,
      from: 'Head of Desk',
      subject: 'Weekly review — my office',
      body: `It's ${WEEKDAY[cal.dayOfWeek]}. The week's report is on my desk. Come by before the close.`,
      route: 'office',
    })
  }

  return out.sort((a, b) => b.day - a.day)
}

export function unreadMail(state) {
  const read = new Set(state.mailRead || [])
  return buildMailbox(state).filter(m => !read.has(m.id))
}

export function unreadCount(state) {
  return unreadMail(state).length
}

function CITY_MD(state) {
  return CITIES[state.cityId]?.md?.name || 'Managing Director'
}
