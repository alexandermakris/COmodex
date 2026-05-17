// Time Travel — Lehman Week (September 2008).
// Real headlines from the post-Lehman crude unwind fire on the right days.
// Player trades through the financial-system seizure as it actually happened.

import { HISTORICAL_SCENARIOS } from '../../../data/historicalScenarios.js'

const source = HISTORICAL_SCENARIOS.find(s => s.id === 'lehman_week_2008')

// Compress the original event-day timeline (days 1..45 in real life) into the
// 7-day competition window. First event always lands on day 1, last on day 7.
const COMPRESSED_DAYS = [1, 2, 4, 6, 7]

const timeTravelLehman = {
  id: 'time-travel-lehman',
  format: 'time-travel',
  title: 'Lehman Week',
  tagline: 'September 15, 2008 — relive it',
  description:
    'Lehman has filed overnight. Credit markets are seizing. Crude peaked at $145 in July and the unwind is starting. Real headlines from the actual week fire on the actual days. The seven trades that defined a generation of commodity desks.',
  focusCommodity: 'CRUDE',
  durationDays: 7,
  startDateISO: '2026-05-10',
  seed: 0xC0DE_7001,
  simulatedEntrants: 168,
  prizeLabel: 'Top 5 share the weekly pool',
  midweekBeat: 'TARP first vote fails — Day 4',
  historicalSourceId: 'lehman_week_2008',
  historicalEvents: (source?.events || []).map((e, i) => ({
    day: COMPRESSED_DAYS[i] ?? Math.min(7, e.day),
    title: e.title,
    description: e.description,
    educational: e.educational,
    priceImpact: e.priceImpact,
    commodityId: 'CRUDE',
  })),
}

export default timeTravelLehman
