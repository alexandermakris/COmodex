// Time Travel — Drones Over Abqaiq (September 2019).
// A single-day supply shock: 5.7m bpd offline, Brent gaps 19% on the Sunday
// open, then round-trips back to flat in 30 days.

import { HISTORICAL_SCENARIOS } from '../../../data/historicalScenarios.js'

const source = HISTORICAL_SCENARIOS.find(s => s.id === 'aramco_strike_2019')

// Real event days were 1, 2, 5, 14 — compress to 5-day window.
const COMPRESSED_DAYS = [1, 2, 3, 5]

const timeTravelAramco = {
  id: 'time-travel-aramco',
  format: 'time-travel',
  title: 'Drones Over Abqaiq',
  tagline: 'September 14, 2019 — the largest supply shock in history',
  description:
    "It's Friday afternoon. Crude has been quiet. By Sunday open, 5% of world supply is offline and Brent gaps 19% — the largest single-day move since the Gulf War. The shock fades faster than it built. Position for the gap, then trade the fade.",
  focusCommodity: 'BRENT',
  durationDays: 5,
  startDateISO: '2026-05-14',
  seed: 0xC0DE_7003,
  simulatedEntrants: 142,
  prizeLabel: 'Top 5 share the weekly pool',
  midweekBeat: 'Sunday open — Brent +19%',
  historicalSourceId: 'aramco_strike_2019',
  historicalEvents: (source?.events || []).map((e, i) => ({
    day: COMPRESSED_DAYS[i] ?? Math.min(5, e.day),
    title: e.title,
    description: e.description,
    educational: e.educational,
    priceImpact: e.priceImpact,
    commodityId: 'BRENT',
  })),
}

export default timeTravelAramco
