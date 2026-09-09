import { currentPnL } from '../pnl.js'

// Seventh phase of STEP_MARKET (S9 step 3 — see priceStep.js/positionStep.js/
// worldStep.js/riskStep.js/careerFeaturesStep.js/dailyRhythmStep.js for
// context). Daily P&L tracking for the calendar heatmap and the equity curve
// for scorecards/sparklines. dailyPnlToday is read again far downstream (a
// wellbeing/loss-percentage block) — it is returned here alongside the other
// two, all read-only after this point.
export function stepDayCloseAccountingPhase(state, { prices, postAutoCash, postAutoPositions, daysPlayed, dayIndex }) {
  // ---- Daily P&L tracking (for calendar heatmap) ----
  let dailyPnlToday = 0
  for (const p of postAutoPositions) {
    if (p.type === 'spread' || p.type === 'option') continue
    const startPrice = state.pricesAtDayStart?.[p.commodityId] || p.entryPrice
    const endPrice = prices[p.commodityId] || startPrice
    if (!p.entryPrice) continue
    const qty = (p.notional || 0) / p.entryPrice
    const sign = p.direction === 'long' ? 1 : -1
    dailyPnlToday += (endPrice - startPrice) * qty * sign
  }
  const dailyPnLHistory = [...(state.dailyPnLHistory || []), { dayIndex: dayIndex, pnl: dailyPnlToday }].slice(-365)

  // Equity curve for scorecards/sparklines (was declared and backfilled but
  // never populated — CompetitionGameView's equityCurve prop read this and
  // silently rendered empty since it was wired in).
  const dayEndEquity = postAutoCash + currentPnL({ ...state, positions: postAutoPositions, prices })
  const equityHistory = [...(state.equityHistory || []), { day: dayIndex, equity: dayEndEquity }].slice(-365)

  return { dailyPnlToday, dailyPnLHistory, equityHistory }
}
