// terminal.js — the maths behind the trading terminal.
//
// The realism lives here: a contract ticker with a real month code, a touch
// built from the tick, a depth ladder that can only sit on tick boundaries,
// settlement-based marking, daily price limits that genuinely stop trading,
// and a 1-day 95% VaR measured against the rank's desk limit.
//
// Everything reads live state — prices, price history, the event log, the
// book — so the terminal never disagrees with the rest of the game.

import { COMMODITIES, EXCHANGES } from './commodities.js'
import { CONTRACTS, MONTH_CODE, MONTHS, SESSIONS, DIFFERENTIALS, SOURCES, tickValue, notionalFor } from '../data/contracts.js'
import { calendarFor } from '../state/calendar.js'
import { mulberry32 } from './prng.js'
import { mdSuspensionActive, projectOrderBreach } from './mdLimits.js'
import { getMandate } from './mandate.js'
import { vol30, dayVaR, varLimitFor } from './varMath.js'

const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)

export const fmtPx = (v, dec) => v == null ? '—'
  : v >= 1000 ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })
    : v.toFixed(dec)
export const money = (v) => `$${Math.round(Math.abs(v)).toLocaleString('en-US')}`

/** Round a price onto a legal tick boundary — off-tick prices can't exist. */
export const onTick = (px, tick) => Math.round(px / tick) * tick

// ── contract months ────────────────────────────────────────────────────────
/**
 * The listed months from today forward, with real expiries. A contract is a
 * month, not a date range: MAY wheat in 2027 is ZWK7.
 */
// Commission + clearing, per side, per lot — the two line items the ticket
// has always shown. Exported so the reducer debits exactly the number the
// player was quoted rather than keeping its own copy of the rate.
export const FEE_COMMISSION_PER_LOT = 2.4
export const FEE_CLEARING_PER_LOT = 1.1
export function ticketFees(lots) {
  const n = Number(lots)
  if (!Number.isFinite(n) || n <= 0) return 0
  return +(n * (FEE_COMMISSION_PER_LOT + FEE_CLEARING_PER_LOT)).toFixed(2)
}

export function listedMonths(state, commodityId, count = 6) {
  const spec = CONTRACTS[commodityId]
  if (!spec) return []
  const cal = calendarFor(state.dayIndex || 0)
  const baseYear = 2026 + cal.year
  const out = []
  let m = cal.month, y = baseYear
  // Start from the month after this one — the front month is the next listed.
  for (let step = 0; step < 36 && out.length < count; step++) {
    m += 1
    if (m > 11) { m = 0; y += 1 }
    const name = MONTHS[m]
    if (!spec.months.includes(name)) continue
    // Grain and metal contracts expire mid-month; energy at month end.
    const expiryDay = spec.cents ? 14 : 25
    const daysOut = (y - baseYear) * 365 + (m - cal.month) * 30 + (expiryDay - cal.day)
    out.push({
      name, year: y,
      code: `${COMMODITIES[commodityId]?.symbol || ''}${MONTH_CODE[name]}${String(y).slice(-1)}`,
      expiry: `${name} ${expiryDay}`,
      roll: Math.max(0, daysOut),
    })
  }
  return out
}

// ── the touch, the ladder, the session ─────────────────────────────────────
/**
 * Bid/ask around the last trade. The touch is one tick wide: ask is the last
 * print, bid one tick below it.
 */
export function touchFor(state, commodityId, contractPx) {
  const spec = CONTRACTS[commodityId]
  if (!spec) return null
  const px = onTick(contractPx, spec.tick)
  const r = mulberry32((hash(commodityId) + (state.dayIndex || 0) * 977) >>> 0)
  return {
    bid: px - spec.tick,
    ask: px,
    bidSize: Math.round(18 + r() * 60),
    askSize: Math.round(18 + r() * 60),
    spreadTicks: 1,
  }
}

/** Five levels each side, stepping by the real tick. */
export function depthLadder(state, commodityId, touch, levels = 5) {
  const spec = CONTRACTS[commodityId]
  if (!spec || !touch) return []
  const r = mulberry32((hash(commodityId + 'depth') + (state.dayIndex || 0) * 31) >>> 0)
  return Array.from({ length: levels }, (_, i) => {
    const bs = Math.round(40 + r() * 420), as = Math.round(40 + r() * 420)
    return {
      bidPx: touch.bid - spec.tick * i, askPx: touch.ask + spec.tick * i,
      bidSz: bs, askSz: as,
      bidW: Math.round(bs / 460 * 100), askW: Math.round(as / 460 * 100),
    }
  })
}

export function sessionFor(commodityId) {
  return SESSIONS[EXCHANGES[commodityId]] || SESSIONS.CBOT
}

// ── settlement and daily limits ────────────────────────────────────────────
/** Futures mark to daily settlement, not to the last print. */
export function priorSettle(state, commodityId) {
  const h = state.history?.priceHistory?.[commodityId] || []
  const px = state.prices?.[commodityId]
  const prev = h.length ? h[h.length - 1].price : null
  if (prev != null && prev !== px) return prev
  return h.length > 1 ? h[h.length - 2].price : (px ?? 0)
}

/**
 * Daily price limits — grains only. At the limit the market is locked: no
 * offers if limit bid, no bids if limit offered, and no trade is possible.
 */
export function limitState(state, commodityId, price) {
  const spec = CONTRACTS[commodityId]
  const settle = priorSettle(state, commodityId)
  if (!spec || spec.limit == null) {
    return { has: false, settle, up: null, dn: null, locked: false, limitBid: false }
  }
  const up = settle + spec.limit, dn = settle - spec.limit
  const limitBid = price >= up - spec.tick
  const limitOffered = price <= dn + spec.tick
  return {
    has: true, settle, up, dn,
    locked: limitBid || limitOffered,
    limitBid,
    pct: Math.max(2, Math.min(98, ((price - dn) / (up - dn)) * 100)),
  }
}

// ── risk ───────────────────────────────────────────────────────────────────
// The risk arithmetic is shared with the MD limits (engine/varMath.js).
export { vol30, dayVaR, varLimitFor }

/** Margin already posted against open contract positions. */
export function marginUsed(state) {
  return (state.positions || []).reduce((a, p) => a + (p.margin || 0), 0)
}

// ── the board ──────────────────────────────────────────────────────────────
export function boardRows(state) {
  return Object.keys(CONTRACTS)
    .filter(id => COMMODITIES[id] && state.prices?.[id] != null)
    .map(id => {
      const c = COMMODITIES[id]
      const px = state.prices[id]
      const settle = priorSettle(state, id)
      return {
        id, name: c.name, sym: c.symbol, exch: EXCHANGES[id] || '—',
        sector: (c.group || '').toUpperCase(),
        px, dec: CONTRACTS[id].dec,
        chg: settle ? ((px - settle) / settle) * 100 : 0,
      }
    })
}

// ── the futures curve ──────────────────────────────────────────────────────
/**
 * Carry across the listed months. Storage-heavy markets sit in contango,
 * tight ones in backwardation — driven by the market's own inventory
 * variable rather than a coin flip.
 */
export function curveFor(state, commodityId, months) {
  const px = state.prices?.[commodityId]
  if (px == null || !months.length) return []
  const v = state.variables || {}
  const c = COMMODITIES[commodityId]
  // Tight supply → backwardation. Read the variable that actually governs it.
  let tightness = 0
  if (c?.group === 'energy') tightness = ((v.geo ?? 2) - 2) * 0.004 - ((v.storage ?? 0) / 100) * 0.02
  else if (c?.group === 'grains') tightness = ((v.blackSea ?? 1.5) - 1.5) * 0.004 + (95 - (v.harvest ?? 95)) * 0.0008
  else if (c?.group === 'metals') tightness = ((v.mineDisrupt ?? 3) - 3) * 0.002 + ((v.pmi ?? 50) - 50) * 0.001
  const slope = 0.004 - tightness       // positive = contango
  return months.map((m, i) => ({ label: m.name, value: px * (1 + slope * i) }))
}

/** The contract's own price: the front month plus carry to that month. */
export function contractPrice(state, commodityId, monthIdx, curve) {
  const px = state.prices?.[commodityId] ?? 0
  if (!curve.length || monthIdx <= 0) return px
  return curve[Math.min(monthIdx, curve.length - 1)].value
}

// ── candles from real history ──────────────────────────────────────────────
const TF_DAYS = { '1W': 7, '1M': 22, '3M': 66, '1Y': 252 }

/**
 * OHLC from the daily price series. The engine stores one price per day, so
 * the open is the prior close and the wick is drawn from that day's own
 * volatility — deterministic per day, never re-rolled between renders.
 */
export function candlesFor(state, commodityId, tf) {
  const h = (state.history?.priceHistory?.[commodityId] || [])
  const px = state.prices?.[commodityId]
  const series = h.map(p => ({ day: p.day, price: p.price }))
  if (px != null && (!series.length || series[series.length - 1].price !== px)) {
    series.push({ day: state.dayIndex || 0, price: px })
  }
  const want = TF_DAYS[tf] || 66
  const slice = series.slice(-want)
  if (slice.length < 2) return []
  const spread = 0.004
  return slice.map((p, i) => {
    const o = i ? slice[i - 1].price : p.price * (1 - spread / 2)
    const c = p.price
    const r = mulberry32((hash(commodityId) + (p.day || i) * 7919) >>> 0)
    const wick = Math.abs(c - o) * 0.6 + c * spread * r()
    return {
      o, c,
      h: Math.max(o, c) + wick,
      l: Math.min(o, c) - wick,
      v: 180 + r() * 820,
    }
  })
}

export function chartLabels(state, tf, n) {
  const sets = { '1W': ['MON', 'TUE', 'WED', 'THU', 'FRI'], '1M': ['W1', 'W2', 'W3', 'W4'],
    '3M': ['M1', 'M2', 'M3'], '1Y': ['Q1', 'Q2', 'Q3', 'Q4'] }
  const s = sets[tf] || sets['3M']
  return s.map((txt, i) => ({ txt, i: Math.round((i + 0.5) / s.length * (n - 1)) }))
}

// ── physical differentials, moved by the real world ────────────────────────
/**
 * Paper ± differential by origin. When the events engine fires a disruption
 * that touches an origin, that differential widens and says why — the same
 * event that stops vessels on the globe screen.
 */
export function differentialsFor(state, commodityId) {
  const rows = DIFFERENTIALS[commodityId]
  if (!rows) return []
  const day = state.dayIndex || 0
  const recent = (state.eventLog || []).filter(e => day - e.day <= 12)
  return rows.map(row => {
    const live = row.event ? recent.find(e => e.source === row.event) : null
    const r = mulberry32((hash(commodityId + row.port) + Math.floor(day / 3)) >>> 0)
    const drift = (r() - 0.45) * Math.abs(row.base || 1) * 0.18
    const shock = live ? Math.abs(row.base || 1) * 0.55 + Math.abs(row.base || 1) * 0.2 : 0
    return {
      port: row.port,
      diff: row.base + drift + shock,
      trend: drift + shock,
      note: live ? live.label : row.note,
      hot: !!live,
    }
  })
}

// ── the squawk ─────────────────────────────────────────────────────────────
/** Sector news from the real event log, each item stamped with a source. */
export function squawkFor(state, sector) {
  const day = state.dayIndex || 0
  const bySector = { ENERGY: ['CRUDE', 'BRENT', 'NATGAS'], METALS: ['GOLD', 'COPPER', 'SILVER'],
    GRAINS: ['WHEAT', 'CORN', 'SOYBEAN'], SOFTS: ['COFFEE', 'SUGAR', 'COCOA'] }
  return [...(state.eventLog || [])].reverse().slice(0, 8).map((e, i) => {
    const cal = calendarFor(e.day)
    const age = day - e.day
    return {
      d: `${['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][cal.month]} ${cal.day}`,
      tag: age <= 1 ? 'HIGH' : age <= 4 ? 'MED' : 'LOW',
      txt: e.label,
      src: SOURCES[hash(e.source || e.label) % SOURCES.length],
    }
  }).slice(0, 6)
}

// ── the ticket ─────────────────────────────────────────────────────────────
/**
 * Everything the ticket needs to be honest: notional from contract size,
 * margin as fixed dollars per lot, VaR against the desk limit, and the
 * reasons an order would be rejected.
 */
export function priceTicket(state, commodityId, lots, price) {
  const spec = CONTRACTS[commodityId]
  if (!spec) return null
  const notional = notionalFor(spec, lots, price)
  const margin = lots * spec.im
  const vol = vol30(state, commodityId)
  const varUsed = dayVaR(notional, vol)
  const varLimit = varLimitFor(state)
  const used = marginUsed(state)
  const available = (state.cash || 0) - used
  const mandate = getMandate(state)
  const slotsFull = (state.positions?.length || 0) >= (mandate.maxPositions || 1)
  const suspended = mdSuspensionActive(state)
  const lim = limitState(state, commodityId, price)
  // Futures are sized in lots and gated by margin and the desk VaR limit, not by
  // the percentage-of-equity size and leverage caps (a leverage selector would
  // be fiction on a contract). What is past the MD's comfort but inside those
  // hard limits is allowed - knowingly (see engine/mdLimits.js).
  const mdBreach = projectOrderBreach(state, { notional, varUsed })
  return {
    spec, notional, margin, vol, varUsed, varLimit,
    tickVal: tickValue(spec) * lots,
    marginAvailable: available - margin,
    fees: ticketFees(lots),
    overVaR: varUsed > varLimit,
    overMargin: margin > available,
    mdBreach,
    slotsFull,
    locked: lim.locked,
    suspended,
    // Suspension is checked first: while the desk head has you stood down,
    // nothing else about the ticket matters.
    reject: suspended ? 'SUSPENDED BY THE DESK — NO NEW RISK'
      : lim.locked ? (lim.limitBid ? 'LIMIT BID — NO OFFERS' : 'LIMIT OFFERED — NO BIDS')
      : slotsFull ? 'POSITION LIMIT REACHED'
        : margin > available ? 'INSUFFICIENT MARGIN'
          : varUsed > varLimit ? 'OVER DESK VaR LIMIT'
            : null,
  }
}

/**
 * The reducer's own check of a futures order - it does NOT take the client's
 * word for the notional, the margin or the price. It re-prices the order from
 * the contract spec and the live market and applies every limit the ticket
 * shows, so what the screen refuses and what the engine refuses are the same
 * thing. `acknowledged` is the player's explicit "send it anyway" for an order
 * that is allowed but past the MD's comfort.
 *
 * Returns { ok, reason, ticket }.
 */
export function checkContractOrder(state, commodityId, lots, price, { acknowledged = false, ignore = [] } = {}) {
  const spec = CONTRACTS[commodityId]
  if (!spec) return { ok: false, reason: 'UNKNOWN CONTRACT', ticket: null }
  if (!Number.isInteger(lots) || lots < 1 || lots > 100) return { ok: false, reason: 'INVALID SIZE', ticket: null }
  const spot = state.prices?.[commodityId]
  // A contract month trades near spot (carry, not a different market): a price
  // wildly off it is a modified client, not a market.
  if (!Number.isFinite(price) || !(price > 0) || (spot && Math.abs(price / spot - 1) > 0.25)) {
    return { ok: false, reason: 'PRICE OFF THE MARKET', ticket: null }
  }
  const ticket = priceTicket(state, commodityId, lots, price)
  const reasons = {
    suspended: ticket.suspended, locked: ticket.locked, slots: ticket.slotsFull, margin: ticket.overMargin,
    var: ticket.overVaR,
  }
  const hit = Object.keys(reasons).find(k => reasons[k] && !ignore.includes(k))
  if (hit) return { ok: false, reason: ticket.reject || hit.toUpperCase(), ticket }
  if (ticket.mdBreach && !acknowledged) {
    return { ok: false, reason: 'MD LIMIT - ACKNOWLEDGEMENT REQUIRED', ticket }
  }
  return { ok: true, reason: null, ticket }
}

/** The largest lot count this rank can actually clear on margin and VaR. */
export function maxLots(state, commodityId, price) {
  const spec = CONTRACTS[commodityId]
  if (!spec) return 1
  let n = 1
  for (let i = 1; i <= 20; i++) {
    const t = priceTicket(state, commodityId, i, price)
    if (t.overMargin || t.overVaR) break
    n = i
  }
  return n
}

// ── resting orders ─────────────────────────────────────────────────────────
/**
 * Work the book overnight: a resting limit order fills when the new session's
 * price trades through it — a bid fills at or below its price, an offer at or
 * above. Returns the surviving orders plus any positions they became, using
 * the same contract maths the ticket used, so a filled order and a clicked
 * order produce identical positions.
 *
 * Orders that would breach the position limit or the posted margin stay
 * working rather than filling — the desk does not let a resting order put you
 * over your limits while you sleep.
 */
export function fillWorkingOrders(state, prices, dayIndex) {
  const orders = state.workingOrders || []
  if (!orders.length) return { workingOrders: orders, filled: [] }
  const maxPos = getMandate(state).maxPositions || 1
  let posted = marginUsed(state)
  let count = (state.positions || []).length
  const filled = []
  const remaining = []

  for (const o of orders) {
    const spec = CONTRACTS[o.commodityId]
    const px = prices?.[o.commodityId]
    if (!spec || px == null) { remaining.push(o); continue }
    const through = o.side === 'BUY' ? px <= o.px : px >= o.px
    const margin = o.lots * spec.im
    // Judged against the book AS IT STANDS after the orders already filled
    // tonight, with the same rules the ticket and the reducer apply. (A limit
    // lock is the exchange's concern, not the desk's, so it is not re-judged
    // at the resting price.)
    const asBook = {
      ...state, prices: { ...state.prices, ...prices },
      positions: [...(state.positions || []), ...filled],
    }
    const verdict = through
      ? checkContractOrder(asBook, o.commodityId, o.lots, o.px, { acknowledged: !!o.acknowledgeMdBreach, ignore: ['locked'] })
      : { ok: false }
    if (!through || !verdict.ok || count >= maxPos || margin > (state.cash || 0) - posted) {
      remaining.push(o)
      continue
    }
    const notional = notionalFor(spec, o.lots, o.px)
    filled.push({
      id: `pos-${dayIndex}-${o.id}`,
      commodityId: o.commodityId,
      direction: o.side === 'BUY' ? 'long' : 'short',
      sizePct: 0, leverage: 1,
      entryPrice: o.px,
      qty: notional / o.px,
      notional,
      lots: o.lots, contractCode: o.code, contractMonth: o.month ?? null,
      margin, tickVal: tickValue(spec),
      reasoning: `Resting ${o.type} ${o.side.toLowerCase()} of ${o.lots} ${o.code} filled at ${fmtPx(o.px, spec.dec)}.`,
      openedDay: dayIndex,
      recordedVars: { ...state.variables },
      stopLoss: null, takeProfit: null, thesis: null,
    })
    posted += margin
    count += 1
  }
  return { workingOrders: remaining, filled }
}
