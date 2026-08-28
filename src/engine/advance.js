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
// WHAT IT DOES NOT OWN
//   Whether a day is worth stopping for. That is engine/interrupts.js — the
//   ledger — which scores every proposal against this player's book, desk and
//   career, and applies cooldowns, density limits and the player's mute list.
//   advance() simulates and records; the ledger decides. (Milestone 1 shipped a
//   provisional STOP_RULES table here; Milestone 2 replaced it.)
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
//   Milestone 2 converted the career layer's bare Math.random() calls (cohort
//   slot roll, gossip, lunch, night-out, career arcs, NPC life events, social
//   events, rumours, trade volume) to seeded streams via prng.js careerRng, so
//   a career now replays from its seed. Residual non-determinism is cosmetic
//   only — Date.now()-based ids on chatter and positions, which nothing
//   branches on.

import { eventsForDay, resolveEvent } from './dayEvents.js'
import { evaluateDay, isCatalystToday } from './interrupts.js'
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

// ---- Stops -----------------------------------------------------------------
//
// One line of policy lives here and only here: the ledger decides, advance
// obeys. See engine/interrupts.js for tiers, salience and admission.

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
 * @param {number} opts.catalystThreshold  relevance a scheduled event needs to
 *                                      count as a catalyst for this player
 *                                      (interrupts.js nextCatalyst); default 0.35
 * @param {boolean} opts.ignoreStops    default false. Runs the full horizon with
 *                                      the stop check disabled. ENGINE/TEST USE
 *                                      ONLY — never wire this to a player-facing
 *                                      Advance: CORE_LOOP invariant 6 says
 *                                      nothing consequential happens invisibly.
 * @returns {{ state: object, digest: object, stop: object }}
 */
export function advance(state, opts = {}) {
  const { horizon = 'week', filters = {}, reducer, resolveEvents = true, ignoreStops = false,
          catalystThreshold } = opts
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
    // resolve — never on day 0, or Advance would make no progress. What counts
    // as a catalyst is player-relative (interrupts.js): a routine weekly print
    // qualifies only for someone actually exposed to what it moves.
    if (kind === 'catalyst' && i > 0 && isCatalystToday(next, { threshold: catalystThreshold })) {
      stop = { reason: 'catalyst', tier: 0, day: next.dayIndex }
      break
    }

    const dayStart = next
    const dayEvents = []

    if (resolveEvents) {
      let queue = []
      try { queue = eventsForDay(next) } catch { queue = [] }
      for (const ev of queue) {
        try {
          const { result, source, once, title, category } = resolveEvent(next, ev)
          next = reducer(next, { type: 'APPLY_EVENT', result, source })
          if (once) next = reducer(next, { type: 'CONSUME_EXTREME', id: ev.id })
          const record = { day: dayStart.dayIndex, id: source, title, category, label: result?.log || null }
          events.push(record)
          dayEvents.push(record)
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
      const verdict = evaluateDay(next, dayStart, { events: dayEvents, filters })
      if (verdict.stop) {
        // The ledger's memory (cooldowns, density) rides on the state so it
        // survives a save and cannot be reset by reloading mid-career.
        next = { ...next, interruptLedger: verdict.ledger }
        stop = verdict.stop
        break
      }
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
