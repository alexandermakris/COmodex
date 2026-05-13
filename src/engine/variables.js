// The variable web. Each variable has a range, mean, mean-reversion speed and daily vol.
// Variables update as mean-reverting random walks. Their movement drives commodity prices
// via the coefficient matrix in commodities.js, and they can trigger inter-variable effects.

import { clamp, gaussian } from './prng.js'

export const VARIABLES = {
  // Global
  usd:        { label: 'USD Strength Index',        min: 90,  max: 115, mean: 100, mr: 0.04, vol: 0.6,  group: 'Global' },
  risk:       { label: 'Global Risk Sentiment',     min: -100,max: 100, mean: 0,   mr: 0.06, vol: 4.0,  group: 'Global' },
  freight:    { label: 'Freight Cost Index',        min: 80,  max: 160, mean: 100, mr: 0.05, vol: 1.8,  group: 'Global' },

  // Crude
  opec:       { label: 'OPEC Compliance (%)',       min: 60,  max: 100, mean: 85,  mr: 0.04, vol: 0.9,  group: 'Crude' },
  eia:        { label: 'EIA Inventory Δ (m bbl)',   min: -5,  max: 5,   mean: 0,   mr: 0.10, vol: 1.2,  group: 'Crude' },
  refinery:   { label: 'Refinery Utilisation (%)',  min: 75,  max: 95,  mean: 87,  mr: 0.05, vol: 1.0,  group: 'Crude' },
  geo:        { label: 'Geopolitical Risk Premium', min: 0,   max: 15,  mean: 2,   mr: 0.07, vol: 0.6,  group: 'Crude' },

  // NatGas
  storage:    { label: 'Storage vs 5Y Avg (%)',     min: -30, max: 30,  mean: 0,   mr: 0.04, vol: 1.2,  group: 'NatGas' },
  hdd:        { label: 'Heating Degree Days',       min: 0,   max: 40,  mean: 18,  mr: 0.12, vol: 3.0,  group: 'NatGas' },
  lng:        { label: 'LNG Export Utilisation (%)',min: 70,  max: 100, mean: 88,  mr: 0.05, vol: 0.8,  group: 'NatGas' },
  indDemand:  { label: 'Industrial Gas Demand',     min: 80,  max: 120, mean: 100, mr: 0.05, vol: 1.2,  group: 'NatGas' },

  // Gold
  realRate:   { label: 'Real Rate Differential (%)',min: -2,  max: 4,   mean: 1.2, mr: 0.03, vol: 0.08, group: 'Gold' },
  cbBuying:   { label: 'CB Gold Buying (t/yr)',     min: 0,   max: 800, mean: 400, mr: 0.04, vol: 15,   group: 'Gold' },
  inflation:  { label: 'Inflation Expectations (%)',min: 1,   max: 4,   mean: 2.3, mr: 0.03, vol: 0.05, group: 'Gold' },

  // Copper
  pmi:        { label: 'Chinese Manufacturing PMI', min: 45,  max: 55,  mean: 50,  mr: 0.04, vol: 0.3,  group: 'Copper' },
  infra:      { label: 'Global Infra Spending',     min: 80,  max: 120, mean: 100, mr: 0.04, vol: 1.0,  group: 'Copper' },
  mineDisrupt:{ label: 'Mining Disruption Index',   min: 0,   max: 20,  mean: 3,   mr: 0.08, vol: 0.8,  group: 'Copper' },
  ev:         { label: 'EV Adoption Index',         min: 0,   max: 100, mean: 45,  mr: 0.02, vol: 0.3,  group: 'Copper' },

  // Wheat
  blackSea:   { label: 'Black Sea Disruption',      min: 0,   max: 10,  mean: 1.5, mr: 0.07, vol: 0.5,  group: 'Wheat' },
  harvest:    { label: 'Global Harvest Yield',      min: 70,  max: 110, mean: 95,  mr: 0.04, vol: 1.5,  group: 'Wheat' },
  foodAlert:  { label: 'Food Security Alert',       min: 0,   max: 5,   mean: 1,   mr: 0.06, vol: 0.3,  group: 'Wheat' }
}

export const VARIABLE_KEYS = Object.keys(VARIABLES)

export function seedVariables(rng) {
  const v = {}
  for (const k of VARIABLE_KEYS) {
    const spec = VARIABLES[k]
    // Start close to mean with some noise
    v[k] = clamp(spec.mean + gaussian(rng) * spec.vol, spec.min, spec.max)
  }
  return v
}

// Advance all variables by one day (in place on a new object).
export function stepVariables(vars, rng, dayIndex) {
  const next = { ...vars }
  for (const k of VARIABLE_KEYS) {
    const spec = VARIABLES[k]
    const dev = (vars[k] - spec.mean)
    const rev = -spec.mr * dev
    const shock = gaussian(rng) * spec.vol
    next[k] = clamp(vars[k] + rev + shock, spec.min, spec.max)
  }

  // Seasonal influences
  const season = Math.sin((dayIndex / 365) * Math.PI * 2)
  next.hdd = clamp(18 + season * 15 + (next.hdd - 18) * 0.3, 0, 40)
  const harvestSeason = Math.sin(((dayIndex - 180) / 365) * Math.PI * 2) // negative yield boost around day 180 (jul)
  next.harvest = clamp(next.harvest - harvestSeason * 2, 70, 110)

  // Interconnections
  // Geopolitical risk spike -> gold/usd up, risk down, freight up
  if (next.geo > 8) {
    next.usd = clamp(next.usd + 0.3, 90, 115)
    next.risk = clamp(next.risk - 3, -100, 100)
    next.freight = clamp(next.freight + 0.4, 80, 160)
  }
  // China PMI < 48 -> copper bearish channel (handled as variable drag), risk down
  if (next.pmi < 48) {
    next.risk = clamp(next.risk - 1.5, -100, 100)
    next.lng = clamp(next.lng - 0.3, 70, 100)
  }
  // Black Sea disruption spills into freight + food alert + gas
  if (next.blackSea > 6) {
    next.freight = clamp(next.freight + 0.8, 80, 160)
    next.foodAlert = clamp(next.foodAlert + 0.2, 0, 5)
  }
  // Strong USD (>108) applies headwind via direct price term (handled elsewhere)
  // High freight (>120) spills via direct term
  return next
}

// Return a z-score-like deviation for price coefficient application.
export function deviation(vars, key) {
  const spec = VARIABLES[key]
  return (vars[key] - spec.mean) / Math.max(0.0001, (spec.max - spec.min) / 4)
}
