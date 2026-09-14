// dayResolve.js — the day's event queue as ONE pure source of truth (M7).
// Moved verbatim from store.jsx so the live Market Window can preview a day
// with exactly the pipeline the reducer then runs: same queue, same order,
// same per-event rng seeding. If the session and the sim ever disagree on a
// closing price, something here was forked — don't fork it.

import { SCHEDULED_EVENTS, SHOCK_EVENTS, EXTREME_EVENTS, SHOCK_DAILY_PROB, shockWeight, CITY_EVENTS } from './events.js'
import { mulberry32, clamp } from './prng.js'
import { applyPhysicalEffect } from './physical/oilChain.js'
import { applyEiaPrint } from './firmIntel.js'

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

// Apply one event result's market effects. THE one copy: the reducer's
// APPLY_EVENT calls this and so does the session preview, so the two cannot
// disagree on a close — the rule in this file's header. It used to be a
// partial replica that carried only varDelta and priceImpact, which silently
// dropped the cascade schedule and the physical-chain effect; a chokepoint
// event (hormuz_seizure, suez_closure) then closed the strait for the reducer
// and not for the preview, and the Market Window mispriced the day by the
// whole varPatch — on precisely the most dramatic days in the game.
//
// Everything that can move a price lives here: the variable walk, the price
// impacts, the cascade schedule (stepPricesPhase fires any cascade whose
// triggerDay is dayIndex + 1 — i.e. today's own step), the physical effect
// that feeds the chain's varPatch, and the belief correction a public print
// carries. Deliberately NOT here, because none of it reaches a price: the
// event log, the CommodTimes article, and the fleet's chokepoint disruption —
// APPLY_EVENT keeps those, and they are the only things it still owns.
export function applyResultToMarket(state, result) {
  const variables = { ...state.variables }
  for (const k of Object.keys(result.varDelta || {})) {
    variables[k] = clamp((variables[k] || 0) + result.varDelta[k], -200, 999)
  }
  const prices = { ...state.prices }
  for (const k of Object.keys(result.priceImpact || {})) {
    prices[k] = +(prices[k] * (1 + result.priceImpact[k])).toFixed(4)
  }
  const pendingCascades = [...(state.pendingCascades || [])]
  if (result.cascade) {
    for (const c of result.cascade) pendingCascades.push({ triggerDay: state.dayIndex + c.offset, ...c })
  }
  // M2 — events that touch the physical world carry a physicalEffect; it
  // rides this one pipeline (never a separate system) and the market then
  // responds through the chain → variables → coefficients path.
  let world = state.world
  if (result.physicalEffect && world?.physical) {
    world = { ...world, physical: applyPhysicalEffect(world.physical, result.physicalEffect, state.dayIndex) }
  }
  // M3 — a public data print corrects the firm's beliefs (the EIA event
  // carries what it published; the gap vs the firm's estimate is kept for the
  // player to see). Reads the post-physicalEffect world, as it always has.
  if (result.intelPrint && world?.intel && world?.physical) {
    world = { ...world, intel: applyEiaPrint(world.intel, world.physical, result.intelPrint, state.seed) }
  }
  return { ...state, variables, prices, pendingCascades, world }
}
