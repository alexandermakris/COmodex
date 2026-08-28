// dayEvents.js — which world events fire on a given day, and how they resolve.
//
// Moved out of src/state/store.jsx (Milestone 1) so the day's event
// orchestration is engine-level and callable without React. store.jsx
// re-exports scheduledEventsForToday/rollShock from here for backward
// compatibility; DailyLoop.jsx and engine/advance.js both call these.
//
// Determinism: every roll below is seeded off (state.seed, state.dayIndex) —
// the same seed reproduces the same shocks, extremes and event outcomes. The
// salts (71 for shocks, 113 for extremes, 71 + idHash for outcomes) are the
// originals and must not be changed: altering them re-rolls every existing
// save's future.

import { mulberry32 } from './prng.js'
import {
  SCHEDULED_EVENTS,
  SHOCK_EVENTS,
  EXTREME_EVENTS,
  SHOCK_DAILY_PROB,
  shockWeight,
  CITY_EVENTS,
} from './events.js'
import { themeShockEvents } from './themeEvents.js'
import { themeCategoryMultiplier } from './leagueThemes.js'

// Decide which scheduled event(s) fire today.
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
  // weighted pick across base + theme-specific events.
  const themeId = state.leagueTheme
  const pool = themeId
    ? [...SHOCK_EVENTS, ...themeShockEvents(themeId)]
    : SHOCK_EVENTS
  const items = pool.map(ev => {
    const baseW = shockWeight(ev, state)
    const themeMul = themeId ? themeCategoryMultiplier(themeId, ev.category) : 1
    return { ev, w: baseW * themeMul }
  })
  const total = items.reduce((s, x) => s + x.w, 0)
  let r = rng() * total
  for (const it of items) {
    r -= it.w
    if (r <= 0) return it.ev
  }
  return null
}

function rollExtreme(state, rng) {
  const extremeRng = rng || mulberry32((state.seed + state.dayIndex * 113) >>> 0)
  for (const ex of EXTREME_EVENTS) {
    if (state.consumedShockIds.includes(ex.id)) continue
    const w = ex.weightFn(state)
    if (extremeRng() < w) return ex
  }
  return null
}

// The full set of world events firing on today's date: scheduled + city +
// at most one shock/extreme. Order matters — scheduled events resolve before
// the shock, exactly as the daily loop applied them.
export function eventsForDay(state) {
  const queue = scheduledEventsForToday(state)
  const shock = rollShock(state)
  if (shock) queue.push(shock)
  return queue
}

// Resolve one event against today's state. Returns the payload the reducer's
// APPLY_EVENT case expects, plus whether the event is once-only (extremes,
// which the caller must follow with CONSUME_EXTREME).
//
// The rng is salted by the event's own id — several events can resolve in one
// day and each needs an independent stream. Lifted verbatim from DailyLoop's
// onEventResolve so outcomes are unchanged.
export function resolveEvent(state, ev) {
  const idHash = [...(ev.id || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 0)
  const eventRng = mulberry32((state.seed + state.dayIndex * 71 + idHash) >>> 0)
  return {
    result: ev.apply(state, eventRng),
    source: ev.id,
    once: !!ev.once,
    title: ev.title || ev.headline?.(state) || ev.id,
    category: ev.category || null,
  }
}
