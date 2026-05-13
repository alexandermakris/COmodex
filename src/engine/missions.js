const RANK_MISSIONS = {
  analyst: [
    { id: 'read_brief',     title: 'Brief First',        description: 'Read the morning brief fully before opening any position. Use "Break it down" for extra credit.', reward: 2 },
    { id: 'thesis_trade',   title: 'Write Your Thesis',  description: 'Open a position with a written reasoning note of at least 8 words.', reward: 3 },
    { id: 'use_intel',      title: 'Intel Morning',      description: 'Visit the Intel Dashboard before making any trade today.', reward: 2 },
    { id: 'set_stop',       title: 'Risk Discipline',    description: 'Set a stop-loss on every position you open today.', reward: 3 },
    { id: 'check_calendar', title: 'Calendar Check',     description: 'Open the Catalyst Calendar and identify the next scheduled event.', reward: 2 },
    { id: 'close_winner',   title: 'Take Profit',        description: 'Close a profitable position today — don\'t let a winner turn into a loser.', reward: 3 },
    { id: 'read_dossier',   title: 'Know Your Market',   description: 'Read the commodity dossier for whichever market you plan to trade today.', reward: 2 },
  ],
  junior: [
    { id: 'event_position', title: 'Event Play',         description: 'Position before a scheduled event with a written thesis about the expected outcome.', reward: 3 },
    { id: 'two_commodities',title: 'Diversify',          description: 'Hold positions in at least 2 different commodities simultaneously today.', reward: 3 },
    { id: 'use_research',   title: 'Research Day',       description: 'Use the Research panel at least once before trading.', reward: 2 },
    { id: 'review_week',    title: 'Week Review',        description: 'Open your Trade Archive and review your last 3 trades before opening anything new.', reward: 3 },
    { id: 'no_revenge',     title: 'No Revenge Trading', description: 'If your first trade of the day is a loss, do not open another position for the rest of the session.', reward: 4 },
  ],
  trader: [
    { id: 'portfolio_check',title: 'Portfolio View',     description: 'Open the Heat Map and assess your total exposure before adding any new position.', reward: 2 },
    { id: 'correlate',      title: 'Correlation Play',   description: 'Use the Correlation Matrix to identify a pair trade or hedge opportunity.', reward: 4 },
    { id: 'thesis_grade',   title: 'Self-Assessment',    description: 'After the market closes, review whether today\'s price action matched your morning thesis.', reward: 3 },
    { id: 'size_down',      title: 'Position Sizing',    description: 'Keep all positions below 10% of your book today. Quality over quantity.', reward: 3 },
  ],
}

// Get missions for current rank (fall back to analyst)
function missionsForRank(rank) {
  return RANK_MISSIONS[rank] || RANK_MISSIONS.analyst
}

// Pick today's mission (rotates by day index, avoids recently completed)
export function pickDailyMission(state) {
  const rank = state.rank || 'analyst'
  const missions = missionsForRank(rank)
  const completed = new Set((state.completedMissions || []).map(m => m.id))
  // Filter out recently completed (last 7 days)
  const recentDays = (state.completedMissions || []).filter(m => (state.dayIndex - m.day) < 7).map(m => m.id)
  const recentSet = new Set(recentDays)
  const available = missions.filter(m => !recentSet.has(m.id))
  const pool = available.length > 0 ? available : missions
  const idx = (state.dayIndex || 0) % pool.length
  return pool[idx]
}
