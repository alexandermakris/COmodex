// quarter.js — the quarterly check-in (M7): the career's 13-week heartbeat,
// and the resolution of the graduate-authority arc. The mentor's letter said
// it on day one: show judgement and the reviews widen the sleeve. This is
// where that happens — progression as AUTHORITY, never points.
//
// Three check-ins a year (the fourth folds into the annual review). Each is
// an action-tier stop — the firm sitting you down is not optional — resolved
// through its own screen, where the quarter's real record (trades closed,
// cargoes shepherded, tenders priced, seats taken, what the cast now thinks)
// becomes a verdict: WIDENED (+25% book), HELD, or WATCHED. Deterministic
// from state; the reducer applies nothing until the player has sat it.

import { getMandate } from './mandate.js'

export const QUARTER = {
  OFFSETS: [91, 182, 273],   // relative to each career year; 364 is the annual's
  WIDEN_PCT: 0.25,
}

const CAREER_START = 365

// The most recent un-acknowledged quarter boundary, if any.
export function pendingQuarter(state) {
  const day = state.dayIndex
  if (state.annualReviewPending) return null
  const rel = day - CAREER_START
  if (rel <= 0) return null
  const yearBase = Math.floor(rel / 365) * 365
  let boundary = null
  for (const off of QUARTER.OFFSETS) {
    const b = CAREER_START + yearBase + off
    if (b <= day) boundary = b
  }
  // Also catch the tail of last year's Q3 if the year just rolled.
  if (boundary == null && yearBase >= 365) boundary = CAREER_START + yearBase - 365 + QUARTER.OFFSETS[2]
  if (boundary == null) return null
  if ((state.lastQuarterAck || 0) >= boundary) return null
  return boundary
}

// The quarter, told from the record. Everything is real state; nothing is a
// meter. Returns { grade, sleeveDelta, score, lines: [{label, value, good}] }.
export function quarterAssessment(state, boundary) {
  const from = boundary - 91
  const inQ = (d) => d != null && d >= from && d < boundary

  const closed = (state.closedTrades || []).filter(t => inQ(t.exitDay))
  const pnl = closed.reduce((a, t) => a + (t.pnl || 0), 0)

  const cargoes = (state.cargoes || []).filter(c => inQ(c.settledDay))
  const cargoOver = cargoes.reduce((a, c) => a + Math.max(0, c.result?.vsBudget || 0), 0)
  const dealMargin = cargoes.reduce((a, c) => a + (c.result?.dealMargin || 0), 0)

  const tenders = (state.tenders || []).filter(t => inQ(t.awardDay) && t.status === 'awarded')
  const tenderWins = tenders.filter(t => t.outcome?.won).length
  const tenderBids = tenders.filter(t => t.outcome?.playerBid != null).length

  const trips = (state.trips || []).filter(t => t.status === 'complete' && inQ(t.endDay))
  const seatsLeft = (state.trips || []).filter(t =>
    ['lapsed', 'declined'].includes(t.status) && inQ(t.startDay)).length

  const rel = state.people?.rel || {}
  const standing = (rel.mentor || 0) + (rel.ops || 0) + (rel.buyer || 0)

  let score = 0
  const lines = []
  const add = (label, value, good) => { lines.push({ label, value, good }); if (good) score++ }

  add('THE BOOK', closed.length
    ? `${closed.length} closed · ${pnl >= 0 ? '+' : '−'}$${Math.abs(Math.round(pnl)).toLocaleString('en-US')}`
    : 'No trades closed', closed.length > 0 && pnl >= 0)
  add('THE BARRELS', cargoes.length
    ? `${cargoes.length} settled · ${cargoOver > 0 ? `$${Math.round(cargoOver / 1000)}k over ops budgets` : 'inside ops budgets'}${dealMargin ? ` · deals ${dealMargin >= 0 ? '+' : '−'}$${Math.abs(Math.round(dealMargin / 1000))}k` : ''}`
    : 'No cargoes settled', cargoes.length > 0 && cargoOver === 0 && dealMargin >= 0)
  add('THE TENDERS', tenderBids
    ? `${tenderBids} priced · ${tenderWins} won`
    : 'No numbers on the board', tenderBids > 0)
  add('THE ROAD', trips.length
    ? `${trips.length} completed${seatsLeft ? ` · ${seatsLeft} seat${seatsLeft > 1 ? 's' : ''} left empty` : ''}`
    : seatsLeft ? `${seatsLeft} seat${seatsLeft > 1 ? 's' : ''} left empty` : 'No travel offered',
    trips.length > 0 && seatsLeft === 0)
  add('THE PEOPLE', standing > 0 ? `${standing} in credit`
    : standing < 0 ? `${-standing} in debt` : 'No history yet', standing > 0)

  const grade = score >= 4 ? 'WIDENED' : score >= 2 ? 'HELD' : 'WATCHED'
  const sleeveDelta = grade === 'WIDENED'
    ? Math.round((getMandate(state).bookSize || 25000) * QUARTER.WIDEN_PCT / 500) * 500
    : 0
  return { grade, score, sleeveDelta, lines }
}

// classifyDay's contribution: the check-in blocks Advance until sat.
export function quarterReasons(state) {
  const boundary = pendingQuarter(state)
  if (boundary == null) return { action: [], notable: [] }
  const q = QUARTER.OFFSETS.indexOf(((boundary - CAREER_START) % 365)) + 1
  return {
    action: [{
      kind: 'quarter', route: 'quarter', cta: 'SIT THE REVIEW →',
      label: `Quarterly check-in — Q${q || '?'}`,
      body: 'Thirteen weeks on the record. The desk head has the file open and a chair waiting. How wide your sleeve runs next quarter gets decided in that room.',
    }],
    notable: [],
  }
}
