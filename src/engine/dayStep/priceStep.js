import { stepMarket } from '../prices.js'
import { mulberry32, clamp, safeNum } from '../prng.js'
import { COMMODITY_LIST } from '../commodities.js'

// First phase of the reducer's STEP_MARKET case (S9 step 3 — extracted from
// src/state/store.jsx to make the 1,400-line function reviewable in pieces,
// one phase at a time, golden-master green after each). Pure: takes today's
// state and returns the stepped prices/variables/history plus the
// eventLog/pendingCascades/flags updates this phase owns. No mutation of the
// input state.
export function stepPricesPhase(state, varPatch = null) {
  const rng = mulberry32((state.seed + state.dayIndex * 17) >>> 0)
  const market = stepMarket(state, rng, varPatch)
  let variables = market.variables
  let prices = market.prices
  // Validate all prices from stepMarket to ensure no NaN/Infinity enters state
  for (const [id, p] of Object.entries(prices)) {
    prices[id] = safeNum(p, state.prices?.[id] || 100)
  }

  // Roguelite modifier hooks ------------------------------------------------
  const _modIds = state.runState?.modifierIds || []
  // Bear Market — small downward drift each step (~ -0.25%).
  if (_modIds.includes('bear_market')) {
    for (const id of Object.keys(prices)) {
      prices[id] = safeNum(prices[id] * 0.9975, prices[id])
    }
  }
  // Fast Markets — amplify deviation from previous price by 2x volatility.
  if (_modIds.includes('fast_markets')) {
    for (const id of Object.keys(prices)) {
      const prev = state.prices?.[id]
      if (typeof prev === 'number' && prev > 0) {
        const delta = prices[id] - prev
        prices[id] = safeNum(prev + delta * 2, prices[id])
      }
    }
  }

  const newEventLog = [...state.eventLog]
  const newPendingCascades = []
  for (const c of state.pendingCascades) {
    if (c.triggerDay === state.dayIndex + 1) {
      if (c.varDelta) {
        for (const k of Object.keys(c.varDelta)) variables[k] = clamp((variables[k] || 0) + c.varDelta[k], -200, 999)
      }
      if (c.priceImpact) {
        for (const k of Object.keys(c.priceImpact)) prices[k] = safeNum(+(prices[k] * (1 + c.priceImpact[k])).toFixed(4), prices[k] || 100)
      }
      if (c.log) newEventLog.push({ day: state.dayIndex + 1, source: 'cascade', label: c.log })
    } else {
      newPendingCascades.push(c)
    }
  }

  // Track geopolitical elevation flag
  const flags = { ...state.flags }
  flags.geoElevatedDays = variables.geo > 6 ? (flags.geoElevatedDays || 0) + 1 : 0

  return { dayIndex: market.dayIndex, prices, variables, newEventLog, newPendingCascades, flags }
}

// Writes today's close into the record. Split out of stepPricesPhase because
// the day is not finished when the price phase returns: the four late
// world-event phases (arcs, geopolitical crises, weather, economic surprises)
// still move prices in place. Appending inside the price phase recorded a
// pre-shock close, which made priorSettle return today's own pre-shock price
// and put the board's %-change and the grain limit bands a shock behind. The
// reducer now calls this after those phases, so history holds the price the
// day actually closed at.
export function appendHistoryPhase(state, { prices, variables, dayIndex }) {
  const priceHistory = { ...state.history.priceHistory }
  // Volume is seeded per (career, day, commodity). It used to be a bare
  // Math.random written straight INTO persisted history, which meant the same
  // seed replayed to a different tape — the volume bars under the chart were
  // the one part of a career that could never be reproduced, and they are
  // saved, so the divergence was permanent.
  const volRng = mulberry32((state.seed + dayIndex * 9176) >>> 0)
  for (const c of COMMODITY_LIST) {
    priceHistory[c.id] = [...priceHistory[c.id], { day: dayIndex, price: prices[c.id], volume: 600000 + Math.floor(volRng() * 1500000) }]
    if (priceHistory[c.id].length > 730) priceHistory[c.id] = priceHistory[c.id].slice(-730)
  }
  const variablesHistory = [...state.history.variablesHistory, variables]
  if (variablesHistory.length > 730) variablesHistory.splice(0, variablesHistory.length - 730)
  return { ...state.history, priceHistory, variablesHistory }
}
