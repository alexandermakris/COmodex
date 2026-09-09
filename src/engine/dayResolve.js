// dayResolve.js — the day's event queue as ONE pure source of truth (M7).
// Moved verbatim from store.jsx so the live Market Window can preview a day
// with exactly the pipeline the reducer then runs: same queue, same order,
// same per-event rng seeding. If the session and the sim ever disagree on a
// closing price, something here was forked — don't fork it.

import { SCHEDULED_EVENTS, SHOCK_EVENTS, EXTREME_EVENTS, SHOCK_DAILY_PROB, shockWeight, CITY_EVENTS } from './events.js'
import { mulberry32, clamp } from './prng.js'

export function scheduledEventsForToday(state) {
  const global = SCHEDULED_EVENTS.filter(ev => ev.fires(state))
  // F6: City-specific events
  const city = (CITY_EVENTS || []).filter(ev => {
    try { return ev.cities.includes(state.cityId) && ev.fires(state) } catch { return false }
  })
  return [...global, ...city]
}

// Seeded off (state.seed, state.dayIndex) so the same seed reproduces the
// same shock/extreme rolls — same-seed reproducibility matters for testing
// and for any future shared-seed multiplayer path that adopts this system.
export function rollShock(state) {
  const rng = mulberry32((state.seed + state.dayIndex * 71) >>> 0)
  if (rng() > SHOCK_DAILY_PROB) {
    // also try extreme
    return rollExtreme(state, rng)
  }
  // weighted pick across base events.
  const items = SHOCK_EVENTS.map(ev => {
    const baseW = shockWeight(ev, state)
    return { ev, w: baseW }
  })
  const total = items.reduce((s, x) => s + x.w, 0)
  let r = rng() * total
  for (const it of items) {
    r -= it.w
    if (r <= 0) return it.ev
  }
  return null
}

export function rollExtreme(state, rng) {
  const extremeRng = rng || mulberry32((state.seed + state.dayIndex * 113) >>> 0)
  for (const ex of EXTREME_EVENTS) {
    if (state.consumedShockIds.includes(ex.id)) continue
    const w = ex.weightFn(state)
    if (extremeRng() < w) return ex
  }
  return null
}

// The per-event rng App.resolveTodaysEvents uses — several events can
// resolve in one day and each needs an independent stream.
export function eventRngFor(state, ev) {
  const idHash = [...(ev.id || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 0)
  return mulberry32((state.seed + state.dayIndex * 71 + idHash) >>> 0)
}

// Apply one event result's market effects exactly as APPLY_EVENT does —
// used by the session preview only (the reducer keeps its own copy of this
// arithmetic; the numbers must match to the digit).
export function applyResultToMarket(state, result) {
  const variables = { ...state.variables }
  for (const k of Object.keys(result.varDelta || {})) {
    variables[k] = clamp((variables[k] || 0) + result.varDelta[k], -200, 999)
  }
  const prices = { ...state.prices }
  for (const k of Object.keys(result.priceImpact || {})) {
    prices[k] = +(prices[k] * (1 + result.priceImpact[k])).toFixed(4)
  }
  return { ...state, variables, prices }
}
