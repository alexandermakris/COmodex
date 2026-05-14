import opecWeek from './opec-week.js'
import copperSqueeze from './copper-squeeze.js'
import volatilityWeek from './volatility-week.js'

export const SCENARIOS = [opecWeek, copperSqueeze, volatilityWeek]

export function scenarioById(id) {
  return SCENARIOS.find(s => s.id === id) || null
}

export const FORMAT_LABEL = {
  standard: 'Standard',
  'all-in': 'All-In',
  lms: 'Last Man Standing',
}

export const FORMAT_TAG_COLOR = {
  standard: 'text-emerald-300 border-emerald-400/40 bg-emerald-400/10',
  'all-in': 'text-amber-300 border-amber-400/40 bg-amber-400/10',
  lms: 'text-rose-300 border-rose-400/40 bg-rose-400/10',
}
