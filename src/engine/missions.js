// Daily mission pool. Wordle-style retention hook — one mission per day,
// deterministic per (career, day), cosmetic streak per consecutive completion.
//
// Missions come in two flavours:
//   - Process missions (use the intel panel, read the dossier, etc.) — these
//     require the player to mark them done manually.
//   - Action missions (catch a +3% move, close a profitable trade) — players
//     mark them done themselves for now; auto-detect comes in a later pass.

const RANK_MISSIONS = {
  analyst: [
    // ─── Process missions ────────────────────────────────────────────────
    { id: 'read_brief',     title: 'Brief First',        description: 'Read the morning brief fully before opening any position. Use "Break it down" for extra credit.', reward: 2 },
    { id: 'thesis_trade',   title: 'Write Your Thesis',  description: 'Open a position with a written reasoning note of at least 8 words.', reward: 3 },
    { id: 'use_intel',      title: 'Intel Morning',      description: 'Visit the Intel Dashboard before making any trade today.', reward: 2 },
    { id: 'set_stop',       title: 'Risk Discipline',    description: 'Set a stop-loss on every position you open today.', reward: 3 },
    { id: 'check_calendar', title: 'Calendar Check',     description: 'Open the Catalyst Calendar and identify the next scheduled event.', reward: 2 },
    { id: 'close_winner',   title: 'Take Profit',        description: 'Close a profitable position today — don\'t let a winner turn into a loser.', reward: 3 },
    { id: 'read_dossier',   title: 'Know Your Market',   description: 'Read the commodity dossier for whichever market you plan to trade today.', reward: 2 },
    // ─── Action missions ─────────────────────────────────────────────────
    { id: 'small_size',     title: 'Stay Small',         description: 'Keep every position under 5% of your book today. Building habits matters more than P&L.', reward: 2 },
    { id: 'one_and_done',   title: 'One and Done',       description: 'Place exactly one trade today. Sit on your hands the rest of the session.', reward: 3 },
    { id: 'cash_close',     title: 'Flat by Close',      description: 'End the day with no open positions. Cash is a position too.', reward: 2 },
    { id: 'read_news',      title: 'Read the Paper',     description: 'Open CommodTimes and read at least one article today.', reward: 2 },
  ],
  junior: [
    // ─── Process missions ────────────────────────────────────────────────
    { id: 'event_position', title: 'Event Play',         description: 'Position before a scheduled event with a written thesis about the expected outcome.', reward: 3 },
    { id: 'two_commodities',title: 'Diversify',          description: 'Hold positions in at least 2 different commodities simultaneously today.', reward: 3 },
    { id: 'use_research',   title: 'Research Day',       description: 'Use the Research panel at least once before trading.', reward: 2 },
    { id: 'review_week',    title: 'Week Review',        description: 'Open your Trade Archive and review your last 3 trades before opening anything new.', reward: 3 },
    { id: 'no_revenge',     title: 'No Revenge Trading', description: 'If your first trade of the day is a loss, do not open another position for the rest of the session.', reward: 4 },
    // ─── Action missions ─────────────────────────────────────────────────
    { id: 'catch_move',     title: 'Catch the Move',     description: 'Open a position in a commodity that moves +/- 2% or more by the close.', reward: 4 },
    { id: 'short_today',    title: 'Sell First',         description: 'Open a short position today. Trading is bidirectional.', reward: 3 },
    { id: 'energy_day',     title: 'Energy Focus',       description: 'Trade only energy commodities today. Specialise for a day.', reward: 3 },
    { id: 'metals_day',     title: 'Metals Focus',       description: 'Trade only metals today. Be a metals trader for a session.', reward: 3 },
    { id: 'softs_day',      title: 'Softs Focus',        description: 'Trade only soft commodities or grains today.', reward: 3 },
    { id: 'small_book',     title: 'Slim the Book',      description: 'Close at least one position even if it\'s small. Reduce risk.', reward: 2 },
  ],
  trader: [
    // ─── Process missions ────────────────────────────────────────────────
    { id: 'portfolio_check',title: 'Portfolio View',     description: 'Open the Heat Map and assess your total exposure before adding any new position.', reward: 2 },
    { id: 'correlate',      title: 'Correlation Play',   description: 'Use the Correlation Matrix to identify a pair trade or hedge opportunity.', reward: 4 },
    { id: 'thesis_grade',   title: 'Self-Assessment',    description: 'After the market closes, review whether today\'s price action matched your morning thesis.', reward: 3 },
    { id: 'size_down',      title: 'Position Sizing',    description: 'Keep all positions below 10% of your book today. Quality over quantity.', reward: 3 },
    // ─── Action missions ─────────────────────────────────────────────────
    { id: 'spread_trade',   title: 'Build a Spread',     description: 'Open a spread today — long one commodity, short another.', reward: 4 },
    { id: 'options_play',   title: 'Use Optionality',    description: 'Open an options position today. Convexity exists for a reason.', reward: 4 },
    { id: 'big_winner',     title: 'Hunt a Winner',      description: 'Close a position with at least +$5,000 P&L today.', reward: 5 },
    { id: 'hold_through',   title: 'Hold Through',       description: 'Hold a position through at least one scheduled event without closing.', reward: 4 },
    { id: 'thesis_a',       title: 'Top Grade',          description: 'Close a trade with thesis grade A — your call, your reason, your win.', reward: 5 },
    { id: 'day_plus_two',   title: '+2% Day',            description: 'Finish the day with portfolio equity at least 2% above where it opened.', reward: 4 },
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
  // Filter out missions completed in the last 7 days
  const recentDays = (state.completedMissions || []).filter(m => (state.dayIndex - m.day) < 7).map(m => m.id)
  const recentSet = new Set(recentDays)
  const available = missions.filter(m => !recentSet.has(m.id))
  const pool = available.length > 0 ? available : missions
  const idx = (state.dayIndex || 0) % pool.length
  return pool[idx]
}

// Streak math — consecutive days the player has completed their daily mission.
// Called when the player completes the mission. Returns the new streak count
// based on the last completion day and today.
export function computeNewStreak(prevStreak, lastCompletionDay, today) {
  if (lastCompletionDay == null) return 1
  if (today === lastCompletionDay) return prevStreak || 1 // already counted today
  if (today === lastCompletionDay + 1) return (prevStreak || 0) + 1
  return 1 // streak broken, start fresh
}

// Helper for UIs that show "your streak is alive" or "you missed yesterday".
// Returns true if the streak counter is still valid (today is at most one day
// past the last completion). Doesn't increment — just informs.
export function isStreakAlive(state, today) {
  const last = state.lastMissionDay
  if (last == null) return false
  return (today - last) <= 1
}
