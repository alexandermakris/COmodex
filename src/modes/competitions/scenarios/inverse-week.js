// Inverse Week — P&L is scored negatively. Lowest equity wins.
// $0 floor: cash cannot go negative. The market behaves normally; only the
// scoreboard is flipped.

const inverseWeek = {
  id: 'inverse-week',
  format: 'inverse-week',
  title: 'Inverse Week',
  tagline: 'Profit is the enemy',
  description:
    'Everything is backwards. The lowest equity at week end wins. You can\'t go below $0, but every dollar you make pushes you down the leaderboard. Genuinely funny — and harder than it looks.',
  focusCommodity: null,
  durationDays: 7,
  startDateISO: '2026-05-08',
  seed: 0xC0DE_8001,
  simulatedEntrants: 156,
  prizeLabel: 'Top 5 share the weekly pool',
  midweekBeat: 'Mid-week vol spike — Day 4',
  inverseFloor: 0,
}

export default inverseWeek
