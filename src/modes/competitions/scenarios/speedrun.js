// Speedrun — first to $100k from $50k wins.
// No fixed end date. As soon as anyone (you or a simulated entrant) hits the
// target, the competition closes. Long durationDays acts as the hard cap.

const speedrun = {
  id: 'speedrun',
  format: 'speedrun',
  title: 'The Speedrun',
  tagline: 'First to double wins',
  description:
    'Race to $100k. No fixed end date — as soon as someone hits the target, the contest closes. Every day costs you. Real-time leaderboard refreshes with each session.',
  focusCommodity: null,
  durationDays: 30,
  startDateISO: '2026-05-06',
  seed: 0xC0DE_8003,
  simulatedEntrants: 188,
  prizeLabel: 'Winner-take-all weekly pool',
  midweekBeat: 'Leader board refreshes intraday',
  speedrunTargetEquity: 100_000,
}

export default speedrun
