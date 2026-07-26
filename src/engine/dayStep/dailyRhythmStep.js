import { rollClientRequest } from '../../data/clientRequests.js'
import { currentPnL } from '../pnl.js'

// Sixth phase of STEP_MARKET (S9 step 3 — see priceStep.js/positionStep.js/
// worldStep.js/riskStep.js/careerFeaturesStep.js for context). Four
// independent daily/annual rhythm checks: the client-request roll (F6),
// the once-a-year performance review trigger (F9), energy regeneration and
// burnout/sabbatical tracking (F3), and the regulatory-investigation arc
// trigger (F5). Higher downstream fan-out than earlier phases (energy and
// daysPlayed in particular are read by many later blocks) but every
// returned name here is read-only downstream — none is reassigned outside
// this block, confirmed before extracting.
export function stepDailyRhythmPhase(state, { prices, postAutoCash, postAutoPositions, flags, dayIndex }) {
  // F6: Client request roll (~every 15 days)
  let newClientRequest = state.clientRequest
  if (!newClientRequest) {
    try {
      const rolled = rollClientRequest({ ...state, dayIndex })
      if (rolled) newClientRequest = rolled
    } catch {}
  }
  // Expire client request past deadline
  if (newClientRequest && dayIndex > newClientRequest.deadline) {
    newClientRequest = null
  }

  // F9: Annual performance review trigger — fires once per in-game year
  const yearNow  = Math.floor(dayIndex / 365)
  const yearPrev = Math.floor(state.dayIndex / 365)
  const annualReviewPending = state.annualReviewPending || null
  let newAnnualReview = annualReviewPending
  if (yearNow > yearPrev && state.daysPlayed > 30 && !annualReviewPending) {
    const equity = postAutoCash + currentPnL({ ...state, positions: postAutoPositions, prices })
    newAnnualReview = {
      yearNumber: yearNow,
      startEquity: state.initialCash,
      equity,
      ret: (equity - state.initialCash) / state.initialCash,
      stats: { ...state.stats },
      rank: state.rank,
      salary: state.salary
    }
  }

  // Energy regeneration overnight
  const energyRaw = Math.min(100, state.energy + 12)
  // F3: Burnout tracking — consecutive days below 20% energy
  const newLowEnergyDays = state.energy < 20 ? (state.lowEnergyDays || 0) + 1 : 0
  let newSabbatical = state.sabbatical
  const energy = newSabbatical ? 100 : energyRaw  // during sabbatical, energy is full
  if (!newSabbatical && newLowEnergyDays >= 5 && state.daysPlayed > 10) {
    newSabbatical = {
      startDay: dayIndex,
      wellbeingBonus: 8,
      focusBonus: 10
    }
  }
  // End sabbatical after 4 days
  if (newSabbatical && (dayIndex - newSabbatical.startDay) >= 4) {
    newSabbatical = { ...newSabbatical, ready: true }
  }

  // F5: Regulatory investigation arc — trigger if complianceWarning >= 3 and not already active
  let newRegulatoryArc = state.regulatoryArc
  if (!newRegulatoryArc && (flags.complianceWarning || 0) >= 3 && state.daysPlayed > 20) {
    newRegulatoryArc = { startDay: dayIndex, choices: [], resolved: false }
  }

  const daysPlayed = state.daysPlayed + 1

  return { newClientRequest, yearNow, yearPrev, annualReviewPending, newAnnualReview, energyRaw, newLowEnergyDays, newSabbatical, energy, newRegulatoryArc, daysPlayed }
}
