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

  return { newPriceAlerts, newResearchNotes, newInsiderOffer }
}
