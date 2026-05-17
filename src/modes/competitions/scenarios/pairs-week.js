// Pairs Week — every open must alternate direction.
// Forces relative-value thinking. After a long, your next open must be a
// short, and vice versa. Spreads count as a single trade. Closing is free.

const pairsWeek = {
  id: 'pairs-week',
  format: 'pairs-week',
  title: 'Pairs Week',
  tagline: 'Long X, short Y. Always.',
  description:
    'Every trade must be a pair: a long balanced by a short on a different commodity. Forces relative-value thinking — directional bets are off the table. Top 3 best individual pair trades scored separately from top 3 traders.',
  focusCommodity: null,
  durationDays: 7,
  startDateISO: '2026-05-09',
  seed: 0xC0DE_8002,
  simulatedEntrants: 112,
  prizeLabel: 'Top 3 traders + top 3 pairs share the pool',
  midweekBeat: 'Curve dislocation — Day 4',
}

export default pairsWeek
