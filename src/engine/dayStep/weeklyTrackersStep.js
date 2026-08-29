import { mulberry32 } from '../prng.js'

// Eighth phase of STEP_MARKET (S9 step 3 — see priceStep.js/positionStep.js/
// worldStep.js/riskStep.js/careerFeaturesStep.js/dailyRhythmStep.js/
// dayCloseStep.js for context). Four independent weekly/periodic trackers:
// price alert checking, research note scoring (own private week-index pair,
// no coupling to the chain-A week indices), the quarterly review trigger,
// and the rare insider information offer roll. Pure: takes today's state,
// the stepped prices, and dayIndex.
export function stepWeeklyTrackersPhase(state, { prices, dayIndex }) {
  // ---- Block 9: Price alert checking ----
  const newPriceAlerts = (state.priceAlerts || []).map(alert => {
    if (alert.triggered) return alert
    const currentPrice = prices[alert.commodity]
    if (!currentPrice) return alert
    const hit = alert.direction === 'above' ? currentPrice >= alert.targetPrice : currentPrice <= alert.targetPrice
    return hit ? { ...alert, triggered: true, triggeredDay: dayIndex } : alert
  })

  // ---- Block 9: Research note scoring ----
  const rNoteWeekIndex = Math.floor(dayIndex / 7)
  const rNotePrevWeek = Math.floor(state.dayIndex / 7)
  let newResearchNotes = state.researchNotes || []
  if (rNoteWeekIndex > rNotePrevWeek) {
    newResearchNotes = newResearchNotes.map(n => {
      if (n.scoredDay || n.weekIndex !== rNotePrevWeek) return n
      const currentPrice = prices[n.commodity] ?? n.priceAtSubmit
      const moved = (currentPrice - n.priceAtSubmit) / n.priceAtSubmit
      // Research notes don't have explicit direction — infer from positive/negative wording is hard
      // Instead: score as 'informed' if price moved >1% either way (market moved = relevant note)
      const correct = Math.abs(moved) > 0.01
      return { ...n, scoredDay: dayIndex, correct, actual: +(moved * 100).toFixed(2) }
    })
  }

  // ---- Block 9: Quarterly review trigger (every 90 days) ----
  // Cadence fix (Milestone 2). lastQuarterlyReviewDay used to default to 0,
  // and careers start at dayIndex 365 — so `dayIndex - 0 >= 90` was true from
  // day one and the first "quarterly" review landed at 31 days played. It now
  // counts from the start of the career. The trigger also stamps the marker
  // itself (returned below), so a dismissal path that forgets to stamp cannot
  // make the review re-fire every single day until it is resolved.
  let newQuarterlyReview = state.quarterlyReview
  let newLastQuarterlyReviewDay = state.lastQuarterlyReviewDay
  const careerStart = state.careerStartDay ?? (dayIndex - (state.daysPlayed || 0))
  const lastQR = state.lastQuarterlyReviewDay ?? careerStart
  if (!newQuarterlyReview && (dayIndex - lastQR) >= 90 && state.daysPlayed > 30) {
    const ct = state.closedTrades || []
    const withThesis = ct.filter(t => t.thesis && t.thesis.length >= 10).length
    const thesisPct = ct.length > 0 ? Math.round(withThesis / ct.length * 100) : 0
    const holds = ct.map(t => (t.exitDay || state.dayIndex) - (t.openedDay || state.dayIndex)).filter(h => h > 0)
    const avgHoldDays = holds.length > 0 ? holds.reduce((s, h) => s + h, 0) / holds.length : 3
    const rankBenchmarks = { intern: 2, analyst: 3, analyst_ii: 4, analyst_iii: 5, junior: 3, trader: 4, senior: 5, vp: 6, partner: 7 }
    const holdBenchmark = rankBenchmarks[state.rank] || 3
    const wins = ct.filter(t => t.pnl > 0).length
    const winRate = ct.length > 0 ? wins / ct.length : 0.5
    const sharpePct = Math.round(Math.min(100, winRate * 100 * 1.2))
    newQuarterlyReview = {
      dayIndex: dayIndex,
      metrics: { sharpePct, thesisPct, avgHoldDays: +avgHoldDays.toFixed(1), holdBenchmark, pnlVsDesk: (winRate - 0.5) * 20 }
    }
    newLastQuarterlyReviewDay = dayIndex
  }

  // ---- Block 9: Insider information offer (rare, ~1/45 days, only if not already pending) ----
  let newInsiderOffer = state.insiderOfferPending
  if (!newInsiderOffer && state.daysPlayed > 20) {
    const insiderRng = mulberry32((state.seed + dayIndex * 97) >>> 0)()
    if (insiderRng < 0.022) {
      const commodities = ['CRUDE', 'NATGAS', 'GOLD', 'COPPER', 'WHEAT']
      const cm = commodities[Math.floor(insiderRng * 50) % commodities.length]
      const dir = insiderRng > 0.5 ? 'long' : 'short'
      newInsiderOffer = { commodity: cm, direction: dir, day: dayIndex }
    }
  }
  // Clear stale insider offer (24 hours = 1 day)
  if (newInsiderOffer && dayIndex > newInsiderOffer.day + 1) {
    newInsiderOffer = null
  }

  return { newPriceAlerts, newResearchNotes, newQuarterlyReview, newLastQuarterlyReviewDay, newInsiderOffer }
}
