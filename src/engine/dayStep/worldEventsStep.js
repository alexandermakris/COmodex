import { mulberry32, clamp } from '../prng.js'
import { rollNewArc, advanceArc } from '../commodityArcs.js'
import { rollGeopoliticalCrisis } from '../geopoliticalEvents.js'
import { rollWeatherEvent } from '../weatherEvents.js'
import { getDueRelease, scoreRelease, buildSurpriseEvent } from '../economicSurprises.js'

// Four RED-mutator phases of STEP_MARKET (S9 step 3 — see priceStep.js for
// the pass-and-mutate contract these follow). Each receives the SAME
// prices/variables/newEventLog objects the reducer already holds and
// mutates them in place — prices[k] = ..., variables[k] = clamp(...),
// newEventLog.push(...) — exactly as the original inline code did. No
// spreading, no cloning, no reassigning the container bindings.

// ---- Block 10: Commodity arc progression ----
export function stepCommodityArcPhase(state, { prices, variables, newEventLog, dayIndex }) {
  const arcRng = mulberry32((state.seed + dayIndex * 241) >>> 0)
  let newActiveArc = state.activeArc
  let newCompletedArcs = state.completedArcs || []
  try {
    if (newActiveArc?.active) {
      const arcResult = advanceArc(newActiveArc, dayIndex)
      if (arcResult) {
        if (arcResult.varDelta) for (const [k, v] of Object.entries(arcResult.varDelta)) variables[k] = clamp((variables[k] || 0) + v, -200, 999)
        if (arcResult.priceImpact) for (const [k, v] of Object.entries(arcResult.priceImpact)) { if (prices[k] != null) prices[k] = +(prices[k] * (1 + v)).toFixed(4) }
        newActiveArc = arcResult.arc
        newEventLog.push({ day: dayIndex, source: 'arc', label: arcResult.log })
        if (arcResult.completed) newCompletedArcs = [...newCompletedArcs, arcResult.arcId]
      }
    } else {
      const rolled = rollNewArc(arcRng, { ...state, completedArcs: newCompletedArcs })
      if (rolled) newActiveArc = rolled
    }
  } catch {}

  return { newActiveArc, newCompletedArcs }
}

// ---- Block 12: Geopolitical crisis ----
export function stepGeopoliticalCrisisPhase(state, { prices, variables, newEventLog, dayIndex }) {
  const geoRng = mulberry32((state.seed + dayIndex * 331) >>> 0)
  let newGeopoliticalCrisis = state.geopoliticalCrisis
  let newCompletedGeopoliticalCrises = state.completedGeopoliticalCrises || []
  // Expire resolved crises (window expired or no longer pending)
  if (newGeopoliticalCrisis && dayIndex > newGeopoliticalCrisis.dayIndex + newGeopoliticalCrisis.windowDays) {
    newCompletedGeopoliticalCrises = [...newCompletedGeopoliticalCrises, newGeopoliticalCrisis.id]
    newGeopoliticalCrisis = null
  }
  // Roll for new crisis if none active
  if (!newGeopoliticalCrisis) {
    try {
      const rolledCrisis = rollGeopoliticalCrisis(geoRng, {
        ...state, completedGeopoliticalCrises: newCompletedGeopoliticalCrises, dayIndex: dayIndex
      })
      if (rolledCrisis) {
        newGeopoliticalCrisis = rolledCrisis
        // The crisis breaks the day it's rolled — shock the tape now so the
        // card price is the post-shock aftermath the player actually trades.
        if (typeof rolledCrisis.priceImpact === 'number') {
          if (prices[rolledCrisis.commodity] != null) {
            prices[rolledCrisis.commodity] = +(prices[rolledCrisis.commodity] * (1 + rolledCrisis.priceImpact)).toFixed(4)
          }
          if (rolledCrisis.secondaryComm && prices[rolledCrisis.secondaryComm] != null) {
            prices[rolledCrisis.secondaryComm] = +(prices[rolledCrisis.secondaryComm] * (1 + 0.4 * rolledCrisis.priceImpact)).toFixed(4)
          }
        }
        if (rolledCrisis.varDelta) {
          for (const [k, v] of Object.entries(rolledCrisis.varDelta)) variables[k] = clamp((variables[k] || 0) + v, -200, 999)
        }
        newEventLog.push({ day: dayIndex, source: 'geopolitical', label: rolledCrisis.headline })
      }
    } catch {}
  }

  return { newGeopoliticalCrisis, newCompletedGeopoliticalCrises }
}

// ---- Weather events ----
export function stepWeatherPhase(state, { prices, variables, newEventLog, dayIndex }) {
  let newLastWeatherEvent = state.lastWeatherEvent
  try {
    const weatherRng = mulberry32((state.seed + dayIndex * 211) >>> 0)
    const weatherEvent = rollWeatherEvent(weatherRng, dayIndex)
    if (weatherEvent) {
      if (weatherEvent.varDelta) {
        for (const [k, v] of Object.entries(weatherEvent.varDelta)) variables[k] = clamp((variables[k] || 0) + v, -200, 999)
      }
      if (weatherEvent.priceImpact) {
        for (const [k, v] of Object.entries(weatherEvent.priceImpact)) {
          if (prices[k] != null) prices[k] = +(prices[k] * (1 + v)).toFixed(4)
        }
      }
      newLastWeatherEvent = { ...weatherEvent, dayIndex: dayIndex }
      newEventLog.push({ day: dayIndex, source: 'weather', label: weatherEvent.title })
    }
  } catch {}

  return { newLastWeatherEvent }
}

// ---- Economic surprises ----
export function stepEconomicSurprisePhase(state, { prices, variables, newEventLog, dayIndex }) {
  let newLastEconomicSurprise = state.lastEconomicSurprise
  try {
    const surpriseRng = mulberry32((state.seed + dayIndex * 179) >>> 0)
    const dueRelease = getDueRelease(dayIndex, state.seed)
    if (dueRelease) {
      const scored = scoreRelease(dueRelease, surpriseRng)
      const surprise = buildSurpriseEvent(scored, dayIndex)
      if (surprise.varDelta) {
        for (const [k, v] of Object.entries(surprise.varDelta)) variables[k] = clamp((variables[k] || 0) + v, -200, 999)
      }
      if (surprise.priceImpact) {
        for (const [k, v] of Object.entries(surprise.priceImpact)) {
          if (prices[k] != null) prices[k] = +(prices[k] * (1 + v)).toFixed(4)
        }
      }
      newLastEconomicSurprise = { ...surprise, dayIndex: dayIndex }
      newEventLog.push({ day: dayIndex, source: 'data_release', label: surprise.title })
    }
  } catch {}

  return { newLastEconomicSurprise }
}
