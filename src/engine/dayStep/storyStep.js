// Ninth phase of STEP_MARKET (S9 step 3 — see priceStep.js/positionStep.js/
// worldStep.js/riskStep.js/careerFeaturesStep.js/dailyRhythmStep.js/
// dayCloseStep.js/weeklyTrackersStep.js for context). Macro regime
// transition detection. variables is read-only here — this phase sits
// between the commodity-arc and legacy-trade-offer mutators, so its
// position relative to them is load-bearing. Pure: takes today's state,
// the stepped variables, and dayIndex.
export function stepStoryPhase(state, { variables, dayIndex }) {
  // ---- Block 10: NPC story trigger removed (dead narrative subsystem) ----
  // newActiveNPCStory is now a pure pass-through; the field itself is
  // being retired from state ownership elsewhere.
  const newActiveNPCStory = state.activeNPCStory

  // ---- Block 10: Regime transition detection ----
  // Derive current regime label from variables (simplified: equity_risk + geo + supply_shock)
  const regimeScore = ((variables.equity_risk ?? 50) - 50) + ((variables.geo ?? 5) - 5) * 2 + ((variables.supply_shock ?? 0))
  const newRegimeLabel = regimeScore > 15 ? 'Crisis / Bear Market'
    : regimeScore > 5  ? 'Risk-Off Market'
    : regimeScore < -15 ? 'Bull Run'
    : regimeScore < -5  ? 'Risk-On Market'
    : 'Neutral Market'
  const lastRegimeLabel = newRegimeLabel
  const lastRegimeScore = regimeScore

  return { newActiveNPCStory, lastRegimeLabel, lastRegimeScore }
}
