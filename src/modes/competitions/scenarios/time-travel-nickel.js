// Time Travel — The Nickel Squeeze (March 2022).
// LME nickel doubles then doubles again in four days. Tsingshan's short
// implodes. The exchange halts trading and cancels Tuesday's trades.

import { HISTORICAL_SCENARIOS } from '../../../data/historicalScenarios.js'

const source = HISTORICAL_SCENARIOS.find(s => s.id === 'nickel_squeeze_2022')

// Real event days were 1, 2, 3, 10 — already tight. Spread them across 5 days.
const COMPRESSED_DAYS = [1, 2, 3, 5]

const timeTravelNickel = {
  id: 'time-travel-nickel',
  format: 'time-travel',
  title: 'The Nickel Squeeze',
  tagline: 'March 7, 2022 — the LME breaks',
  description:
    "Russian sanctions. A Chinese tycoon's secret short. In four days LME nickel will double, then double again — and the exchange will cancel trades for the first time in 36 years. Trade the week that broke a 144-year-old market.",
  focusCommodity: 'NICKEL',
  durationDays: 5,
  startDateISO: '2026-05-12',
  seed: 0xC0DE_7002,
  simulatedEntrants: 124,
  prizeLabel: 'Top 5 share the weekly pool',
  midweekBeat: 'Nickel breaks $100,000/t — Day 2',
  historicalSourceId: 'nickel_squeeze_2022',
  historicalEvents: (source?.events || []).map((e, i) => ({
    day: COMPRESSED_DAYS[i] ?? Math.min(5, e.day),
    title: e.title,
    description: e.description,
    educational: e.educational,
    priceImpact: e.priceImpact,
    commodityId: 'NICKEL',
  })),
}

export default timeTravelNickel
