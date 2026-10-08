// rankScope.js — which part of a career belongs to the rank being served.
//
// A career has two different kinds of record and they must never be confused:
//
//   LIFETIME      every trade ever closed: total P&L, lifetime win rate, the
//                 ledger, achievements. Never reset by anything.
//   CURRENT RANK  what has been done in THIS seat: the trades opened since the
//                 promotion, this rank's win rate, the objectives, tenure, the
//                 cohort. Starts from zero on every promotion.
//
// Rank objectives used to be scored over the lifetime record, so every
// promotion arrived with each counter already past its new, higher target and
// the next rank was pre-qualified before the player had done anything in it.
//
// A trade belongs to the rank it was OPENED at (`openedAtRankId`, stamped by
// OPEN_POSITION and carried onto the closed trade). A position opened as a
// Graduate and closed as an Analyst is Graduate work. Trades from before the
// stamp existed are placed by the day they were opened: current-rank iff
// opened on/after the day the current rank began.

export function rankEnteredDay(state) {
  return state?.lastPromotionDay ?? 0
}

export function tradeBelongsToRank(trade, rankId, enteredDay) {
  if (!trade) return false
  if (trade.openedAtRankId != null) return trade.openedAtRankId === rankId
  return (trade.openedDay ?? trade.exitDay ?? 0) >= enteredDay
}

// Closed trades done at the rank the player currently holds.
export function tradesAtCurrentRank(state, closedTrades = state?.closedTrades) {
  const rankId = state?.rank || 'graduate'
  const entered = rankEnteredDay(state)
  return (closedTrades || []).filter(t => tradeBelongsToRank(t, rankId, entered))
}

// The same summary for any set of trades - hand it the whole ledger for
// lifetime figures, or tradesAtCurrentRank() for this rank's.
export function summariseTrades(trades, fallbackDay = 0) {
  const list = trades || []
  const wins = list.filter(t => t.pnl > 0).length
  return {
    closed: list.length,
    wins,
    winRatePct: list.length ? Math.round((wins / list.length) * 100) : 0,
    thesisCount: list.filter(t => t.reasoning && t.reasoning.length >= 20).length,
    holdDaysMax: list.reduce(
      (m, t) => Math.max(m, (t.exitDay || fallbackDay) - (t.openedDay || fallbackDay)), 0),
    realisedPnl: list.reduce((a, t) => a + (t.pnl || 0), 0),
  }
}
