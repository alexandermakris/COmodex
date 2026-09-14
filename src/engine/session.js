// session.js — the live Market Window (M7). When the EIA print concerns
// your desk, you can PLAY it: a compressed intraday session — position in
// the quiet before the number, watch it hit, ride the repricing — or SIM
// straight through as always.
//
// The iron rule: PLAY and SIM are the same day. previewDay() dry-runs the
// exact pure pipeline the reducer will run (the event's own seeded apply,
// then the physical phase, then the price phase), so the session's closing
// price IS tomorrow's price to the fourth decimal. The intraday path is a
// seeded bridge pinned to that close — theatre in the middle, truth at both
// ends. Nothing here mutates state; the real day steps once, when the
// session ends.

import { scheduledEventsForToday, rollShock, eventRngFor, applyResultToMarket } from './dayResolve.js'
import { stepPhysicalPhase } from './dayStep/physicalStep.js'
import { stepPricesPhase } from './dayStep/priceStep.js'
import {
  stepCommodityArcPhase, stepGeopoliticalCrisisPhase, stepWeatherPhase, stepEconomicSurprisePhase,
} from './dayStep/worldEventsStep.js'
import { mulberry32, gaussian } from './prng.js'

export const SESSION = {
  PRE_TICKS: 18,        // positioning window before the print
  REACTION_TICKS: 24,   // repricing after it
  TICK_MS: 700,
  LOCKOUT_AFTER: 6,     // reaction ticks before positioning closes
}

// The whole day, computed without stepping it: what the print will say,
// what crude does on impact, and where the day truly closes. The queue,
// order and per-event rngs are dayResolve's — the same ones the reducer
// runs when the session ends.
export function previewDay(state) {
  const queue = [...scheduledEventsForToday(state)]
  const shock = rollShock(state)
  if (shock) queue.push(shock)

  // Each event's apply() reads the ORIGINAL day state (exactly as App's
  // resolve loop does); the results then land sequentially, exactly as the
  // reducer's APPLY_EVENT does.
  let after = state
  let print = null, log = null
  for (const ev of queue) {
    let result
    try { result = ev.apply(state, eventRngFor(state, ev)) } catch { continue }
    if (result?.intelPrint) { print = result.intelPrint; log = result.log }
    after = applyResultToMarket(after, result || {})
  }

  // Then the exact price phase STEP_MARKET runs — physical varPatch,
  // cascades, run-modifiers and all.
  const physical = stepPhysicalPhase(after)
  const { prices, variables, newEventLog, dayIndex } = stepPricesPhase(
    physical ? { ...after, world: physical.world } : after,
    physical?.varPatch)

  // ...and then the four late world-event phases, in the reducer's order and
  // with the reducer's arguments (`after` is the post-APPLY_EVENT state the
  // reducer holds when STEP_MARKET runs). Without these the tape's final tick
  // was not the close the store booked on any day an arc, crisis, weather
  // event or data release moved the price — roughly one EIA Wednesday a month.
  // They mutate the bag in place; every object in it is freshly minted by the
  // price phase, so nothing here touches live state. Mirrors the block in
  // store.jsx STEP_MARKET — keep both in the same order.
  const bag = { prices, variables, newEventLog, dayIndex }
  stepCommodityArcPhase(after, bag)
  stepGeopoliticalCrisisPhase(after, bag)
  stepWeatherPhase(after, bag)
  stepEconomicSurprisePhase(after, bag)

  return {
    print, log,
    pre: +(state.prices?.CRUDE ?? 0).toFixed(2),
    postPrint: +after.prices.CRUDE.toFixed(2),
    close: +prices.CRUDE.toFixed(4),
    closeAll: prices,
  }
}

// The tape: a seeded intraday path. Quiet wobble into the print, a gap on
// the number, then a noisy walk that lands EXACTLY on the day's close.
export function sessionPath(state, preview) {
  const rng = mulberry32((state.seed ^ (state.dayIndex * 131)) >>> 0)
  const pts = []
  let p = preview.pre
  for (let i = 0; i < SESSION.PRE_TICKS; i++) {
    p = preview.pre * (1 + gaussian(rng) * 0.0006)
    pts.push({ phase: 'pre', price: +p.toFixed(2) })
  }
  // the gap
  pts.push({ phase: 'print', price: +preview.postPrint.toFixed(2) })
  // the bridge to truth: linear drift + noise that dies into the close
  const n = SESSION.REACTION_TICKS
  for (let i = 1; i <= n; i++) {
    const t = i / n
    const drift = preview.postPrint + (preview.close - preview.postPrint) * t
    const noise = gaussian(rng) * Math.abs(preview.close - preview.pre + 0.4) * 0.18 * (1 - t)
    pts.push({ phase: 'reaction', price: +(i === n ? preview.close : drift + noise).toFixed(2) })
  }
  return pts
}

// Is this stop the playable print? (The stop card asks before offering PLAY.)
export function isEiaStop(reasons) {
  return (reasons || []).some(r => r.kind === 'catalyst' && r.eventId === 'eia_weekly')
}
