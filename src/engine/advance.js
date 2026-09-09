// advance.js — the single definition of "does today need the player?"
//
// classifyDay(state) grades the CURRENT day (whose scheduled events have not
// yet resolved — the hub resolves them at the moment the day steps) into one
// of three tiers, and says why:
//
//   'quiet'    nothing here concerns this player — the Advance runner sims
//              straight through without stopping.
//   'notable'  worth the player's attention: a scheduled catalyst that
//              touches their desk or their book, or a large move in a
//              commodity they hold. The runner stops and presents it, but
//              the player is free to hold, look around, or continue.
//   'action'   the career itself is waiting on the player (annual review).
//              Advance is blocked until it is resolved through its own
//              screen — there is no generic "continue past it".
//
// Relevance is the whole point: EIA fires every Wednesday, but it only stops
// a player whose desk trades energy or whose book holds it. A softs trader
// sims through months of oil prints without a single forced click.

import { calendarFor, eventsFiringOn } from '../state/calendar.js'
import { deskPoolForFirm } from '../data/firms.js'
import { COMMODITIES } from './commodities.js'
import { cargoReasons } from './cargo.js'
import { tenderReasons } from './tender.js'
import { tripReasons } from './trips.js'
import { quarterReasons } from './quarter.js'

// Which market a scheduled catalyst actually trades through — the same
// mapping the MARKETS hub uses for its catalyst rows. Events not listed
// fall back to their `category`'s commodity groups below.
const EVENT_MARKETS = {
  opec_meeting: ['CRUDE', 'BRENT'], eia_weekly: ['CRUDE', 'BRENT'],
  gas_storage_weekly: ['NATGAS'], fed_decision: ['GOLD'], boe_decision: ['GOLD'],
  china_pmi: ['COPPER'], blacksea_harvest: ['WHEAT', 'WHEAT_KS'],
  sing_lng_auction: ['NATGAS'], asean_pmi: ['COPPER'],
  dubai_opec_rumour: ['CRUDE', 'BRENT'], dubai_sovereign_fund: ['GOLD'],
}

const CATEGORY_GROUPS = {
  energy: ['energy'], metals: ['metals'],
  ags: ['grains', 'softs', 'livestock'],
}

// A held-position day move bigger than ~2.5 daily standard deviations is
// news the player would want to be stopped for. factorShock scales daily
// moves by 0.65 × c.vol, so the threshold adapts per commodity.
const MOVE_SIGMAS = 2.5
function moveThreshold(id) {
  const c = COMMODITIES[id]
  return Math.max(0.02, MOVE_SIGMAS * 0.65 * (c?.vol || 0.02))
}

function heldMarkets(state) {
  const ids = new Set()
  for (const p of state.positions || []) {
    if (p.commodityId) ids.add(p.commodityId)
    if (p.legA) ids.add(p.legA)
    if (p.legB) ids.add(p.legB)
  }
  return ids
}

// Does this scheduled event interrupt this player? Hardening rule: STATE
// CHANGE ≠ PLAYER INTERRUPTION. A print you carry no risk into is a state
// change — it resolves silently and lands in the news. Stops require:
//   - HELD exposure in the event's market (material risk), or
//   - an extreme event (everyone stops for a war), or
//   - the EIA on a crude desk on the FIRST Wednesday of the month — the
//     slice's playable print keeps a light monthly rhythm even flat, so a
//     new graduate still discovers the window.
function eventConcerns(ev, heldIds, heldGroups, deskIds, cal) {
  if (ev.category === 'extreme') return true
  const direct = EVENT_MARKETS[ev.id]
  if (direct && direct.some(id => heldIds.has(id))) return true
  const groups = CATEGORY_GROUPS[ev.category]
  if (groups && groups.some(g => heldGroups.has(g))) return true
  if (ev.id === 'eia_weekly' && cal.day <= 7
    && (deskIds.has('CRUDE') || deskIds.has('BRENT'))) return true
  return false
}

// The day change recipe MarketsPage/BookPage already display — same source,
// same numbers, so a stop reason never disagrees with the screens.
function dayMove(state, id) {
  const price = state.prices?.[id]
  const h = (state.history?.priceHistory?.[id] || []).map(p => p.price)
  const prev = h[h.length - 2] ?? price
  if (price == null || !prev) return 0
  return (price - prev) / prev
}

export function classifyDay(state) {
  const reasons = []
  const cargo = cargoReasons(state)

  // ── action: the career is waiting on the player ──
  if (state.annualReviewPending) {
    reasons.push({ kind: 'annual-review', label: 'Annual Review', route: 'day' })
    return { tier: 'action', reasons }
  }
  if (cargo.action.length) {
    return { tier: 'action', reasons: cargo.action }
  }
  const tender = tenderReasons(state)
  if (tender.action.length) {
    return { tier: 'action', reasons: tender.action }
  }
  const quarter = quarterReasons(state)
  if (quarter.action.length) {
    return { tier: 'action', reasons: quarter.action }
  }

  // ── notable: catalysts the player carries RISK into ──
  const heldIds = heldMarkets(state)
  const heldGroups = new Set([...heldIds].map(id => COMMODITIES[id]?.group).filter(Boolean))
  const deskIds = new Set(deskPoolForFirm(state.firmId) || [])
  const calNow = calendarFor(state.dayIndex)

  for (const ev of eventsFiringOn(state, state.dayIndex) || []) {
    if (!eventConcerns(ev, heldIds, heldGroups, deskIds, calNow)) continue
    const cid = (EVENT_MARKETS[ev.id] || []).find(id => heldIds.has(id) || deskIds.has(id))
      || EVENT_MARKETS[ev.id]?.[0] || null
    reasons.push({
      kind: 'catalyst', label: ev.title, eventId: ev.id, commodityId: cid,
      hint: (() => { try { return ev.hint?.({ ...state, calendar: calendarFor(state.dayIndex) }) || null } catch { return null } })(),
    })
  }

  // ── notable: the book moved hard overnight ──
  for (const id of heldMarkets(state)) {
    const mv = dayMove(state, id)
    if (Math.abs(mv) >= moveThreshold(id)) {
      reasons.push({
        kind: 'book-move', commodityId: id, move: mv,
        label: `${COMMODITIES[id]?.name || id} ${mv > 0 ? '+' : '−'}${Math.abs(mv * 100).toFixed(1)}% against yesterday`,
      })
    }
  }

  // ── notable: the cargo, the tender or your travels hit a milestone ──
  reasons.push(...cargo.notable, ...tender.notable, ...tripReasons(state).notable)

  // ── notable: month-end — the desk marks its book (M7 rhythm) ──
  const cal = calendarFor(state.dayIndex)
  if (calendarFor(state.dayIndex + 1).month !== cal.month) {
    const monthly = (state.closedTrades || [])
      .filter(t => { const c = calendarFor(t.exitDay ?? -1); return t.exitDay != null && c.month === cal.month && c.year === cal.year })
      .reduce((a, t) => a + (t.pnl || 0), 0)
    reasons.push({
      kind: 'mark',
      label: `Month-end mark — ${['January','February','March','April','May','June','July','August','September','October','November','December'][cal.month]}`,
      hint: monthly
        ? `The month closes ${monthly >= 0 ? 'up' : 'down'} $${Math.abs(Math.round(monthly)).toLocaleString('en-US')} realised on your book.`
        : 'The month closes with nothing realised on your book. Flat is a position too.',
    })
  }

  return { tier: reasons.length ? 'notable' : 'quiet', reasons }
}
