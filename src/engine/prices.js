// Price generator. Geometric Brownian motion with mean reversion,
// seasonal adjustment as a sine wave, and variable-driven drift from the coefficient matrix.

import { COMMODITIES, COMMODITY_LIST, PRICE_COEFFS } from './commodities.js'
import { VARIABLES, deviation, seedVariables, stepVariables } from './variables.js'
import { gaussian, mulberry32, clamp } from './prng.js'

export const HISTORY_DAYS = 365

// Cross-commodity co-movement via a factor model. Each day's shock is a mix of a
// single market-wide factor, one factor per complex/group, and a commodity-specific
// idiosyncratic draw. Betas are chosen so the composite stays a unit-variance normal
// (preserving the existing `c.vol` calibration) while correlating same-group members.
const FACTOR_GROUPS = ['energy', 'metals', 'grains', 'softs']
const BETA_MARKET = 0.15
const BETA_GROUP = 0.35
// Twin/near-fungible contracts must co-move like the same instrument. These override
// the generic group beta so realized correlation of the pair lands ~0.9.
const HIGH_BETA_IDS = { CRUDE: 0.94, BRENT: 0.94, WHEAT: 0.94, WHEAT_KS: 0.94, GOLD: 0.94, SILVER: 0.94 }

// Draw the shared factors for one day. Order is fixed (market, then groups in
// FACTOR_GROUPS order) so the rng stream stays deterministic.
function drawDailyFactors(rng) {
  const zMarket = gaussian(rng)
  const zGroup = {}
  for (const g of FACTOR_GROUPS) zGroup[g] = gaussian(rng)
  return { zMarket, zGroup }
}

// Combine the shared factors with a per-commodity idiosyncratic draw into a shock.
// The three weights (betaMarket, betaGroup, wIdio) form a unit vector, so the result
// has the same variance as a single standard normal — matching the old shock scale.
function factorShock(c, factors, rng) {
  const betaGroup = HIGH_BETA_IDS[c.id] ?? BETA_GROUP
  const idio = gaussian(rng)
  const wIdio = Math.sqrt(Math.max(0, 1 - BETA_MARKET * BETA_MARKET - betaGroup * betaGroup))
  const z = BETA_MARKET * factors.zMarket + betaGroup * factors.zGroup[c.group] + wIdio * idio
  return z * c.vol * 0.65
}

// Produce a compiled daily drift from current variables and current price vs base.
function driftForCommodity(id, price, vars) {
  const c = COMMODITIES[id]
  const coeffs = PRICE_COEFFS[id]
  let drift = c.trend // baseline trend

  // Mean reversion to base price (log)
  drift += -c.mr * Math.log(price / c.base) / 60

  // Variable impacts
  for (const key of Object.keys(coeffs)) {
    const d = deviation(vars, key)
    drift += coeffs[key] * d * 1.4  // boosted: variables matter more
  }

  // Global macro spillovers beyond coefficient matrix:
  if (vars.usd > 108) drift -= 0.003
  if (vars.freight > 120 && (id === 'WHEAT' || id === 'CRUDE' || id === 'COPPER')) {
    drift += 0.0006
  }
  return drift
}

function seasonal(id, dayIndex) {
  const c = COMMODITIES[id]
  if (!c.seasonal || !c.seasonal.amp) return 0
  const phase = c.seasonal.phase || 0
  // amplitude expressed as multiplicative factor around 1.0
  return c.seasonal.amp * Math.sin(((dayIndex + phase * 30) / 365) * Math.PI * 2) * 0.01
}

// Generate 365 days of price history + parallel variable history.
// Also applies a short list of pre-scripted historical spike events so the chart
// has meaningful visual moments that correspond to event markers.
export function generateHistory(seed) {
  const rng = mulberry32(seed)
  const variablesHistory = []
  const priceHistory = {}
  const eventMarkers = []
  COMMODITY_LIST.forEach(c => { priceHistory[c.id] = [] })

  let vars = seedVariables(rng)
  const prices = {}
  COMMODITY_LIST.forEach(c => { prices[c.id] = c.base })

  // Pre-scripted historical events at specific days
  const scripted = [
    { day: 60,  type: 'crude',  label: 'Refinery fire (Houston)', impact: { CRUDE: 0.04, NATGAS: 0.015 } },
    { day: 105, type: 'wheat',  label: 'Black Sea disruption',    impact: { WHEAT: 0.10 }, varEffect: { blackSea: +4 } },
    { day: 150, type: 'gold',   label: 'Safe-haven spike',        impact: { GOLD: 0.03 },  varEffect: { geo: +5, risk: -25 } },
    { day: 200, type: 'copper', label: 'Chile mine collapse',     impact: { COPPER: 0.06 },varEffect: { mineDisrupt: +12 } },
    { day: 250, type: 'natgas', label: 'Cold snap (US Midwest)',  impact: { NATGAS: 0.12 },varEffect: { hdd: +10 } },
    { day: 295, type: 'macro',  label: 'USD flash crash',         impact: { CRUDE: 0.025, GOLD: 0.02, COPPER: 0.02 }, varEffect: { usd: -5 } },
    { day: 330, type: 'crude',  label: 'OPEC surprise cut',       impact: { CRUDE: 0.05 },  varEffect: { opec: +8 } }
  ]

  for (let d = 0; d < HISTORY_DAYS; d++) {
    // Apply scripted variable shifts on the day they fire
    const fire = scripted.find(s => s.day === d)
    if (fire && fire.varEffect) {
      for (const k of Object.keys(fire.varEffect)) {
        vars = { ...vars, [k]: clamp((vars[k] || 0) + fire.varEffect[k], -200, 200) }
      }
      eventMarkers.push({ day: d, label: fire.label, type: fire.type })
    }
    vars = stepVariables(vars, rng, d)
    variablesHistory.push(vars)

    const factors = drawDailyFactors(rng)
    for (const c of COMMODITY_LIST) {
      const mu = driftForCommodity(c.id, prices[c.id], vars) + seasonal(c.id, d)
      const shock = factorShock(c, factors, rng)
      let next = prices[c.id] * Math.exp(mu + shock)
      // Scripted price impacts
      if (fire && fire.impact && fire.impact[c.id]) next *= (1 + fire.impact[c.id])
      // Volume: function of volatility and price
      const volume = Math.round(500000 + Math.abs(shock) * 60000000 / c.vol)
      next = Math.max(next, c.base * 0.4)
      next = Math.min(next, c.base * 2.5)
      prices[c.id] = next
      priceHistory[c.id].push({ day: d, price: +next.toFixed(4), volume })
    }
  }

  return { priceHistory, variablesHistory, eventMarkers, finalVariables: vars, finalPrices: prices }
}

// Advance the live market by one day. Used during gameplay.
//
// `varPatch` (optional, from the physical layer) is applied AFTER the
// variable walk: `set` keys are owned by the physical world and overwrite
// the walk outright; `add` keys are additive contributions (chokepoint risk
// premia) layered onto variables other systems still move. The walk itself
// is untouched so every rng draw lands exactly where it always has —
// non-patched variables behave identically with or without a patch.
export function stepMarket(state, rng, varPatch = null) {
  const dayIndex = state.dayIndex + 1
  let vars = stepVariables(state.variables, rng, dayIndex)
  if (varPatch) {
    vars = { ...vars }
    const bound = (k, v) => {
      const spec = VARIABLES[k]
      return spec ? clamp(v, spec.min, spec.max) : v
    }
    for (const [k, v] of Object.entries(varPatch.set || {})) vars[k] = bound(k, v)
    for (const [k, d] of Object.entries(varPatch.add || {})) vars[k] = bound(k, (vars[k] || 0) + d)
  }
  const nextPrices = {}
  const priceDeltas = {}
  const factors = drawDailyFactors(rng)
  for (const c of COMMODITY_LIST) {
    const prev = state.prices[c.id]
    const mu = driftForCommodity(c.id, prev, vars) + seasonal(c.id, dayIndex)
    const shock = factorShock(c, factors, rng)
    let next = prev * Math.exp(mu + shock)
    next = Math.max(next, c.base * 0.4)
    next = Math.min(next, c.base * 2.5)
    nextPrices[c.id] = +next.toFixed(4)
    priceDeltas[c.id] = (next - prev) / prev
  }
  return { dayIndex, prices: nextPrices, variables: vars, priceDeltas }
}
