import opecWeek from './opec-week.js'
import copperSqueeze from './copper-squeeze.js'
import volatilityWeek from './volatility-week.js'
import timeTravelLehman from './time-travel-lehman.js'
import timeTravelNickel from './time-travel-nickel.js'
import timeTravelAramco from './time-travel-aramco.js'
import inverseWeek from './inverse-week.js'
import pairsWeek from './pairs-week.js'
import speedrun from './speedrun.js'

export const SCENARIOS = [
  opecWeek,
  copperSqueeze,
  volatilityWeek,
  timeTravelLehman,
  timeTravelNickel,
  timeTravelAramco,
  inverseWeek,
  pairsWeek,
  speedrun,
]

export function scenarioById(id) {
  return SCENARIOS.find(s => s.id === id) || null
}

export const FORMAT_LABEL = {
  standard: 'Standard',
  'all-in': 'All-In',
  lms: 'Last Man Standing',
  'time-travel': 'Time Travel',
  'inverse-week': 'Inverse Week',
  'pairs-week': 'Pairs Week',
  speedrun: 'Speedrun',
}

export const FORMAT_TAG_COLOR = {
  standard: 'text-emerald-300 border-emerald-400/40 bg-emerald-400/10',
  'all-in': 'text-amber-300 border-amber-400/40 bg-amber-400/10',
  lms: 'text-rose-300 border-rose-400/40 bg-rose-400/10',
  'time-travel': 'text-sky-300 border-sky-400/40 bg-sky-400/10',
  'inverse-week': 'text-fuchsia-300 border-fuchsia-400/40 bg-fuchsia-400/10',
  'pairs-week': 'text-indigo-300 border-indigo-400/40 bg-indigo-400/10',
  speedrun: 'text-lime-300 border-lime-400/40 bg-lime-400/10',
}
