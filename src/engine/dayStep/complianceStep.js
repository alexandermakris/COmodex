import { checkLimitBreach } from '../mdLimits.js'

// Chain-B satellite phases of STEP_MARKET (S9 step 3 — see priceStep.js/
// positionStep.js/worldStep.js/riskStep.js/careerFeaturesStep.js/
// dailyRhythmStep.js/dayCloseStep.js/weeklyTrackersStep.js/storyStep.js/
// socialStep.js/progressionStep.js/deskLifeStep.js for context). Both read
// `postAutoCash` PRE the legacy-trade-offer mutation, per the extraction map's
// chain-B ordering — call sites stay positioned before that block.

// MD limit check (Block 4). Pure: today's state, stepped prices, post-auto
// positions/cash, and dayIndex.
export function stepMdLimitPhase(state, { prices, postAutoPositions, postAutoCash, dayIndex }) {
  const partialStateForLimits = { ...state, prices, positions: postAutoPositions, cash: postAutoCash }
  const breach = (() => { try { return checkLimitBreach(partialStateForLimits) } catch { return null } })()
  let newMdLimitBreach = state.mdLimitBreach
  let newMdSuspension = state.mdSuspension
  let newMdBreachCount = state.mdBreachCount || 0
  let newMdLastBreachDay = state.mdLastBreachDay
  // Reset breach count if more than 7 days since last breach
  if (newMdLastBreachDay && dayIndex - newMdLastBreachDay > 7) {
    newMdBreachCount = 0
  }
  if (breach) {
    newMdBreachCount = newMdBreachCount + 1
    newMdLastBreachDay = dayIndex
    newMdLimitBreach = { ...breach, breachDay: dayIndex, breachCount: newMdBreachCount }
    // 2 breaches in a week → 1-day suspension
    if (newMdBreachCount >= 2 && !newMdSuspension) {
      newMdSuspension = { startDay: dayIndex, endDay: dayIndex + 1 }
    }
  } else {
    newMdLimitBreach = null
    // End suspension if past endDay
    if (newMdSuspension && dayIndex > newMdSuspension.endDay) {
      newMdSuspension = null
    }
  }

  return { newMdLimitBreach, newMdSuspension, newMdBreachCount, newMdLastBreachDay }
}

// Founded firm — update age. Pure: today's state and post-auto cash.
export function stepFoundedFirmPhase(state, postAutoCash) {
  let newFoundedFirm = state.foundedFirm
  if (newFoundedFirm) {
    const firmReturn = (postAutoCash - state.initialCash) / Math.max(1, state.initialCash)
    newFoundedFirm = { ...newFoundedFirm, ageDays: (newFoundedFirm.ageDays || 0) + 1, returnPct: firmReturn }
  }

  return { newFoundedFirm }
}
