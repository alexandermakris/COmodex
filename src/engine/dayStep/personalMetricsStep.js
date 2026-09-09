import { clamp } from '../prng.js'

// Chain-B satellite phase of STEP_MARKET (S9 step 3 — see priceStep.js/
// positionStep.js/worldStep.js/riskStep.js/careerFeaturesStep.js/
// dailyRhythmStep.js/dayCloseStep.js/weeklyTrackersStep.js/storyStep.js/
// socialStep.js/progressionStep.js/deskLifeStep.js/complianceStep.js/
// portfolioHealthStep.js for context). Reads `postAutoCash` POST the
// legacy-trade-offer mutation, per the extraction map's chain-B ordering —
// call site stays positioned after that block.
//
// Personal metrics soft evolution: each metric drifts toward its baseline;
// external factors push it around. Satisfaction, focus and wellbeing used to
// be driven by an energy score that ticked down as you played and back up
// overnight; energy is gone, so each now drifts against what the player
// actually did. `flags` is read-only here (flags.complianceWarning).
export function stepPersonalMetricsPhase(state, { flags, dailyPnlToday, postAutoCash }) {
  const prevSat    = state.careerSatisfaction ?? 50
  const prevFocus  = state.workFocus          ?? 60
  const prevSocial = state.socialCapital      ?? 50
  const prevWell   = state.wellbeing          ?? 60

  // Satisfaction: drifts to 50; higher energy = higher sat; compliance warnings drag it down
  const satBaseline = state.identity === 'ambitious' ? 55 : 50
  const satDrift  = (satBaseline - prevSat) * 0.018
  const satComp   = -(flags.complianceWarning || 0) * 0.4
  const careerSatisfaction = clamp(Math.round(prevSat + satDrift + satComp), 10, 95)

  // Focus: drifts to 60
  const focusDrift  = (60 - prevFocus) * 0.025
  const workFocus   = clamp(Math.round(prevFocus + focusDrift), 10, 95)

  // Social capital: drifts to 45 (rel builder baseline: 50); net char relationships push it
  const socialBaseline = state.identity === 'relationship' ? 55 : 45
  const netRel     = Object.values(state.characterRelationships || {}).reduce((s, v) => s + (v || 0), 0)
  const socialDrift = (socialBaseline - prevSocial) * 0.018
  const socialRel  = netRel * 0.08
  const socialCapital = clamp(Math.round(prevSocial + socialDrift + socialRel), 10, 95)

  // Wellbeing: drifts to 60; losing days erode it.
  const wellDrift  = (60 - prevWell) * 0.02
  // Losing trading days erode wellbeing, scaled by the day's drawdown. The
  // Mercenary archetype ("Cold Blooded") is detached — the loss-driven hit
  // lands at half strength. dailyPnlToday is the day's mark-to-market P&L.
  const lossPct    = dailyPnlToday < 0 ? (-dailyPnlToday / Math.max(1, postAutoCash)) : 0
  const wellLoss   = Math.min(8, lossPct * 60) * (state.runState?.archetypeId === 'mercenary' ? 0.5 : 1)
  const wellbeing  = clamp(Math.round(prevWell + wellDrift - wellLoss), 10, 95)

  return { careerSatisfaction, workFocus, socialCapital, wellbeing }
}
