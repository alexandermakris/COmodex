// Volatility Week — Last Man Standing, 5 days, high vol across all commodities.
// Bottom 10% eliminated at the end of each day.

const volatilityWeek = {
  id: 'volatility-week',
  format: 'lms',
  title: 'Volatility Week',
  tagline: 'Survive the chop',
  description:
    'High volatility across the complex. At end of each day the bottom 10% of entrants are eliminated. Make it to the final day, then trade for the prize.',
  focusCommodity: null,
  durationDays: 5,
  startDateISO: '2026-05-11',
  seed: 0xC0DE_0003,
  simulatedEntrants: 200,
  eliminationPct: 0.10,
  prizeLabel: 'Survivors split the pool',
  midweekBeat: 'Vol spike — Day 3',
}

export default volatilityWeek
