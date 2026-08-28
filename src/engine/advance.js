// advance.js — Career Mode's Advance verb (docs/design/CORE_LOOP.md, Milestone 1).
//
// Simulates N in-game days head-lessly and stops when instructed. This is the
// engine half of the loop the spec describes: the Hub presses Advance, the
// world moves, and the player is interrupted only when there is a reason.
//
// WHAT THIS FILE OWNS
//   The per-day sequence that DailyLoop.jsx used to drive through its six-phase
//   state machine: resolve today's world events → close the day (STEP_MARKET) →
//   open the next one (START_DAY). Plus the stop check and the digest record.
//
// WHAT IT DELIBERATELY DOES NOT OWN (later milestones, not built yet)
//   The interrupt ledger proper — tiers by personal salience, cooldowns, rate
//   limiting, proposer registration. STOP_RULES below is a provisional, honest
//   stand-in: it reads the blocking flags the game ALREADY sets, so Advance
//   cannot run past anything today's daily loop would have stopped on. It is
//   not the ledger and should be replaced by it, not extended into it.
//
// DIGEST IS A RECORD, NOT A SCREEN
//   advance() always returns a digest. Per CORE_LOOP §2.2 the UI decides
//   whether to surface it — `digest.notable` is a hint, never an instruction.
//   Producing the record is cheap; showing it unprompted would rebuild the
//   daily debrief loop this design exists to remove.
//
// THE REDUCER IS INJECTED
//   The day's transitions (START_DAY, APPLY_EVENT, STEP_MARKET) live in the
//   reducer, which lives in store.jsx, which imports React. engine/ may not
//   import React (CLAUDE.md), and re-implementing those transitions here would
//   be a rewrite of the simulation — exactly the risk this milestone exists to
//   avoid. So the caller passes the reducer in. store.jsx exports
//   advanceCareer(), a thin pre-bound wrapper, for app code.
//
// DETERMINISM
//   advance() adds no randomness of its own. Every roll it triggers is the
//   reducer's or dayEvents.js's, seeded off (state.seed, state.dayIndex).
//   Caveat, pre-existing and unchanged by this file: START_DAY itself calls
//   Math.random() in four places (cohort slot roll, gossip, lunch, night-out)
//   and priceStep.js uses it for trade volume, so a run is reproducible only
//   with Math.random stubbed. See test/advance.test.js.

import { eventsForDay, resolveEvent } from './dayEvents.js'
import { totalEquity } from './pnl.js'

// Named horizons in trading days. 'catalyst' is resolved dynamically.
export const HORIZON_DAYS = { day: 1, week: 5, month: 21 }

// Safety cap — one trading year. Guards against a runaway 'catalyst' search on
// a state whose calendar never produces a scheduled event.
export const MAX_ADVANCE_DAYS = 252

// How far a horizon reaches. Accepts a named horizon or a raw day count.
export function resolveHorizon(horizon) {
  if (typeof horizon === 'number' && isFinite(horizon)) {
    return { days: Math.max(1, Math.min(MAX_ADVANCE_DAYS, Math.floor(horizon))), kind: 'days' }
  }
  if (horizon === 'catalyst') return { days: MAX_ADVANCE_DAYS, kind: 'catalyst' }
  const days = HORIZON_DAYS[horizon]
  if (days) return { days, kind: horizon }
  return { days: HORIZON_DAYS.week, kind: 'week' }
}

// ---- Stop rules -------------------------------------------------------------
//
// Provisional (see header). Each rule reads state the game already maintains.
// `test(next, prev)` — prev is the state at the START of the simulated day, so
// a rule can fire on a transition rather than a level.
//
// TIER SEMANTICS IN MILESTONE 1 — deliberately mechanical, not editorial.
// Until the ledger exists there is no salience model to judge importance with,
// so the tiers mirror what the current UI already does, which is checkable:
//
// tier 2 — DailyLoop.jsx hard-blocks the desk on this today (an early `return
//          <Screen/>`), or it ends the run. Advance must never run past
//          something the interactive loop would have stopped on. Never mutable
//          by filters; CORE_LOOP invariant 6 depends on that.
// tier 1 — surfaces today as a panel, sidebar or overlay the player can walk
//          past. Relevant, legitimately ignorable, and mutable via
//          filters.mute — CORE_LOOP §2.3.
//
// When the ledger lands it should replace this table wholesale, and its tiers
// should express player-relative salience rather than which screen blocks.
export const STOP_RULES = [
  // ── tier 2 ──────────────────────────────────────────────────────────────
  { id: 'bankrupt',            tier: 2, test: s => !!s.bankrupt },
  { id: 'run_ended',           tier: 2, test: s => !!s.runEnded || !!s.runState?.runEnded },
  { id: 'retired',             tier: 2, test: s => !!s.retired || !!s.retirementRequested },
  { id: 'challenge_failed',    tier: 2, test: s => !!s.challengeFailed },
  { id: 'promotion',           tier: 2, test: s => !!s.pendingPromotion || !!s.promotionPending },
  { id: 'manage_out',          tier: 2, test: s => !!s.pendingManageOut },
  { id: 'firing_warning',      tier: 2, test: s => !!s.pendingFiring },
  { id: 'annual_review',       tier: 2, test: s => !!s.annualReviewPending },
  { id: 'quarterly_review',    tier: 2, test: s => !!s.quarterlyReview },
  { id: 'cohort_review',       tier: 2, test: s => !!s.pendingCohortReview },
  { id: 'career_track',        tier: 2, test: s => !!s.pendingCareerTrack && !s.careerTrack },
  { id: 'sabbatical',          tier: 2, test: s => !!s.sabbatical },
  { id: 'geopolitical_crisis', tier: 2, test: s => !!s.geopoliticalCrisis },
  { id: 'legacy_trade',        tier: 2, test: s => !!s.legacyTradeOffer || !!s.legacyTradeResult },
  { id: 'headhunter_offer',    tier: 2, test: s => !!s.headhunterOffer },
  { id: 'monthly_checkin',     tier: 2, test: s => !!s.monthlyCheckIn },
  { id: 'year_end_bonus',      tier: 2, test: s => !!s.yearEndBonus },
  { id: 'annual_report',       tier: 2, test: s => !!s.annualReport },
  { id: 'regime_transition',   tier: 2, test: s => !!s.pendingRegimeTransition },
  { id: 'gala',                tier: 2, test: s => !!s.pendingGala },
  { id: 'where_were_you',      tier: 2, test: s => !!s.pendingWhereWereYou },

  // ── tier 1 ──────────────────────────────────────────────────────────────
  // A position closing without the player asking is always worth surfacing —
  // stop-loss, take-profit, option expiry or a margin liquidation.
  { id: 'position_closed',   tier: 1, test: (s, p) => (s.closedTrades || []).length > (p.closedTrades || []).length },
  { id: 'crisis_mode',       tier: 1, test: (s, p) => !!s.crisisMode && !p.crisisMode },
  { id: 'insider_offer',     tier: 1, test: (s, p) => !!s.insiderOffer && !p.insiderOffer },
  { id: 'client_request',    tier: 1, test: (s, p) => !!s.clientRequest && !p.clientRequest },
  { id: 'career_arc',        tier: 1, test: (s, p) => !!s.pendingCareerArc && !p.pendingCareerArc },
  // Offers and requests surface as panels, not blockers — the player may walk
  // past them, and CORE_LOOP §2.3 says ignoring costs nothing artificial.
  { id: 'transfer_offer',    tier: 1, test: (s, p) => (s.pendingTransferOffers || []).length > (p.pendingTransferOffers || []).length },
  { id: 'client_portfolio',  tier: 1, test: (s, p) => !!s.pendingClientPortfolio && !p.pendingClientPortfolio },
  { id: 'partner_retirement',tier: 1, test: (s, p) => !!s.pendingPartnerRetirement && !p.pendingPartnerRetirement },
]

const RULES_BY_TIER = [...STOP_RULES].sort((a, b) => b.tier - a.tier)

// First stop the day produced, highest tier first. filters.mute silences
// tier-1 ids only; filters.minTier can raise the floor to 2 ("only stop me for
// things I cannot ignore"). Tier 2 always fires.
export function firstStop(next, prev, filters = {}) {
  const mute = new Set(filters.mute || [])
  const minTier = filters.minTier || 1
  for (const rule of RULES_BY_TIER) {
    if (rule.tier < minTier) continue
    if (rule.tier < 2 && mute.has(rule.id)) continue
    let hit = false
    try { hit = !!rule.test(next, prev) } catch { hit = false }
    if (hit) return { reason: rule.id, tier: rule.tier, day: next.dayIndex }
  }
  return null
}

// True when today is a scheduled-catalyst day. START_DAY stamps
// calendar.upcoming (from upcomingScheduled) with a daysAway per event, so
// daysAway === 0 means "it lands today".
function isCatalystDay(state) {
  const upcoming = state.calendar?.upcoming
  if (!Array.isArray(upcoming)) return false
  return upcoming.some(u => u.daysAway === 0)
}

// ---- Digest -----------------------------------------------------------------

function snapshot(state) {
  return {
    dayIndex: state.dayIndex,
    rank: state.rank,
    cash: state.cash,
    equity: totalEquity(state),
    prices: { ...state.prices },
    closedTrades: (state.closedTrades || []).length,
    headlines: (state.commodTimesLog || []).length,
  }
}

// Top movers over the window, largest absolute percentage first.
function movers(from, to, limit = 5) {
  const out = []
  for (const id of Object.keys(to)) {
    const a = from[id]
    const b = to[id]
    if (!isFinite(a) || !isFinite(b) || a === 0) continue
    out.push({ id, from: a, to: b, pct: ((b - a) / a) * 100 })
  }
  out.sort((x, y) => Math.abs(y.pct) - Math.abs(x.pct))
  return out.slice(0, limit)
}

// Whether the UI should consider surfacing a Digest at all (CORE_LOOP §2.2).
// A hint, not an instruction — a quiet week returns false and the Hub simply
// updates in place.
function isNotable(digest, stop) {
  if (stop && stop.tier >= 1) return true
  if (digest.rankFrom !== digest.rankTo) return true
  if (digest.closedTrades.length > 0) return true
  if (Math.abs(digest.pnlPct) >= 2) return true
  if (digest.movers.some(m => Math.abs(m.pct) >= 5)) return true
  return false
}

// ---- The verb ---------------------------------------------------------------

/**
 * Simulate forward until the horizon is reached or something stops us.
 *
 * @param {object} state    a career state (post-newCareer / post-migrateCareer)
 * @param {object} opts
 * @param {string|number} opts.horizon  'day' | 'week' | 'month' | 'catalyst' | N days
 * @param {object} opts.filters         { mute: string[], minTier: 1|2 }
 * @param {function} opts.reducer       REQUIRED — the store reducer (injected; see header)
 * @param {boolean} opts.resolveEvents  default true; false simulates the market
 *                                      without firing world events (tests)
 * @param {boolean} opts.ignoreStops    default false. Runs the full horizon with
 *                                      the stop check disabled. ENGINE/TEST USE
 *                                      ONLY — never wire this to a player-facing
 *                                      Advance: CORE_LOOP invariant 6 says
 *                                      nothing consequential happens invisibly.
 * @returns {{ state: object, digest: object, stop: object }}
 */
export function advance(state, opts = {}) {
  const { horizon = 'week', filters = {}, reducer, resolveEvents = true, ignoreStops = false } = opts
  if (typeof reducer !== 'function') {
    throw new Error('advance(): opts.reducer is required — pass the store reducer (or use advanceCareer from store.jsx)')
  }

  const { days: requestedDays, kind } = resolveHorizon(horizon)

  // A state arriving cold (fresh career, or loaded from a slot) may not have
  // had its day opened yet. Everything below assumes a live calendar.
  let next = state.calendar ? state : reducer(state, { type: 'START_DAY' })

  const start = snapshot(next)
  const events = []
  let daysSimulated = 0
  let stop = null

  for (let i = 0; i < requestedDays; i++) {
    // 'catalyst' lands the player ON the catalyst morning, before its events
    // resolve — never on day 0, or Advance would make no progress.
    if (kind === 'catalyst' && i > 0 && isCatalystDay(next)) {
      stop = { reason: 'catalyst', tier: 0, day: next.dayIndex }
      break
    }

    const dayStart = next

    if (resolveEvents) {
      let queue = []
      try { queue = eventsForDay(next) } catch { queue = [] }
      for (const ev of queue) {
        try {
          const { result, source, once, title, category } = resolveEvent(next, ev)
          next = reducer(next, { type: 'APPLY_EVENT', result, source })
          if (once) next = reducer(next, { type: 'CONSUME_EXTREME', id: ev.id })
          events.push({ day: dayStart.dayIndex, id: source, title, category, label: result?.log || null })
        } catch {
          // A single malformed event must never abort an advance.
        }
      }
    }

    // Close today, then open tomorrow. Same order as the loop this replaces.
    next = reducer(next, { type: 'STEP_MARKET' })
    next = reducer(next, { type: 'START_DAY' })
    daysSimulated += 1

    if (!ignoreStops) {
      stop = firstStop(next, dayStart, filters)
      if (stop) break
    }
  }

  if (!stop) stop = { reason: 'horizon', tier: 0, day: next.dayIndex }

  const end = snapshot(next)
  const digest = {
    horizon: kind,
    requestedDays,
    daysSimulated,
    fromDay: start.dayIndex,
    toDay: end.dayIndex,
    rankFrom: start.rank,
    rankTo: end.rank,
    startCash: start.cash,
    endCash: end.cash,
    startEquity: start.equity,
    endEquity: end.equity,
    pnl: end.equity - start.equity,
    pnlPct: start.equity ? ((end.equity - start.equity) / start.equity) * 100 : 0,
    movers: movers(start.prices, end.prices),
    events,
    closedTrades: (next.closedTrades || []).slice(start.closedTrades),
    headlines: (next.commodTimesLog || []).slice(start.headlines),
    stop,
  }
  digest.notable = isNotable(digest, stop)

  return { state: next, digest, stop }
}
