import { calendarFor } from '../../state/calendar.js'
import { currentPnL } from '../pnl.js'

// Seventh phase of STEP_MARKET (S9 step 3 — see priceStep.js/positionStep.js/
// worldStep.js/riskStep.js/careerFeaturesStep.js/dailyRhythmStep.js for
// context). Daily P&L tracking for the calendar heatmap, the equity curve
// for scorecards/sparklines, and the monthly check-in trigger. dailyPnlToday
// is read again far downstream (a wellbeing/loss-percentage block) — it is
// returned here alongside the other three, all read-only after this point.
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

  // ---- Monthly check-in — trigger on month boundary ----
  const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December']
  let newMonthlyCheckIn = state.monthlyCheckIn
  if (!newMonthlyCheckIn && daysPlayed > 28) {
    const prevCal = calendarFor(state.dayIndex)
    const nextCal = calendarFor(dayIndex)
    if (nextCal.month !== prevCal.month) {
      const last30 = (state.dailyPnLHistory || []).slice(-30)
      const monthPnl = last30.reduce((s, d) => s + (d.pnl || 0), 0)
      const equityBase = Math.max(1, postAutoCash)
      const monthReturn = monthPnl / equityBase
      const sentiment = monthReturn > 0.03 ? 'positive' : monthReturn < -0.03 ? 'negative' : 'neutral'
      const MSG = {
        positive: monthReturn > 0.10
          ? 'Strong month. The book performed and the risk was managed. I want to see you carry that discipline forward — a good month can breed complacency. Well done.'
          : 'A decent month. Numbers are where they should be. Keep the process clean and don\'t start chasing performance. One month at a time.',
        neutral: 'A flat month is a missed month. I\'m not concerned yet, but I want to see sharper decision-making. What setups did you pass on? What are you watching going into next month?',
        negative: monthReturn < -0.08
          ? 'The month was difficult. I\'m watching the book closely. I need to see a clear recovery plan — not just hope that the market turns. Come see me.'
          : 'Below where we need to be. I\'m not pulling the book, but I want daily visibility on your P&L going forward. Let\'s talk about what went wrong.'
      }
      newMonthlyCheckIn = {
        message: MSG[sentiment],
        sentiment,
        monthLabel: `${MONTH_NAMES[prevCal.month]} Year ${prevCal.year + 1}`,
        monthReturn,
        dayIndex: dayIndex
      }
    }
  }

  return { dailyPnlToday, dailyPnLHistory, equityHistory, newMonthlyCheckIn }
}
