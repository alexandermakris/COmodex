import { rollNPCStory } from '../../data/npcStories.js'

// Ninth phase of STEP_MARKET (S9 step 3 — see priceStep.js/positionStep.js/
// worldStep.js/riskStep.js/careerFeaturesStep.js/dailyRhythmStep.js/
// dayCloseStep.js/weeklyTrackersStep.js for context). NPC story triggering
// (once per rank unlock) and macro regime transition detection. variables
// is read-only here — this phase sits between the commodity-arc and
// legacy-trade-offer mutators, so its position relative to them is
// load-bearing. Pure: takes today's state, the stepped variables, and
// dayIndex.
export function stepStoryPhase(state, { variables, dayIndex }) {
  // ---- Block 10: NPC story trigger (once per rank unlock) ----
  // completedNPCStories itself is owned by the ADVANCE_NPC_STORY reducer
  // case (store.jsx) — it's only read here, to keep rollNPCStory from
  // re-offering a story the player already resolved.
  let newActiveNPCStory = state.activeNPCStory
  const completedNPCStories = state.completedNPCStories || []
  try {
    if (!newActiveNPCStory || newActiveNPCStory.resolved) {
      const story = rollNPCStory({ ...state, completedNPCStories })
      if (story && state.daysPlayed > 5) {
        const firstChapter = story.chapters[0]
        newActiveNPCStory = {
          ...story,
          currentChapter: 0,
          totalChapters: story.chapters.length,
          chapter: firstChapter,
          resolved: false,
        }
      }
    }
  } catch {}

  // ---- Block 10: Regime transition detection ----
  // Derive current regime label from variables (simplified: equity_risk + geo + supply_shock)
  const regimeScore = ((variables.equity_risk ?? 50) - 50) + ((variables.geo ?? 5) - 5) * 2 + ((variables.supply_shock ?? 0))
  const newRegimeLabel = regimeScore > 15 ? 'Crisis / Bear Market'
    : regimeScore > 5  ? 'Risk-Off Market'
    : regimeScore < -15 ? 'Bull Run'
    : regimeScore < -5  ? 'Risk-On Market'
    : 'Neutral Market'
  let newPendingRegimeTransition = state.pendingRegimeTransition
  const lastLabel = state.lastRegimeLabel
  if (lastLabel && lastLabel !== newRegimeLabel && !newPendingRegimeTransition) {
    const goingUp = regimeScore < (state.lastRegimeScore ?? 0)
    const direction = goingUp ? 'up' : newRegimeLabel.includes('Neutral') ? 'lateral' : 'down'
    const HEADLINES = {
      'Bull Run': "Risk assets are surging — the desk is long and loud.",
      'Risk-On Market': "Sentiment has turned. Buyers are in control.",
      'Neutral Market': "The market has found its equilibrium. Tread carefully.",
      'Risk-Off Market': "The mood has shifted. Caution is taking over.",
      'Crisis / Bear Market': "The floor has dropped. This is the moment that defines careers.",
    }
    const IMPLICATIONS = {
      'Bull Run': "Momentum is your friend. Trend-following works here. Watch for crowded trades.",
      'Risk-On Market': "Add risk selectively. Industrial commodities tend to outperform.",
      'Neutral Market': "Mean reversion setups work well. Avoid big directional bets.",
      'Risk-Off Market': "Reduce exposure. Gold and defensive commodities are your friends.",
      'Crisis / Bear Market': "Capital preservation is the priority. Size down. Watch for reversals.",
    }
    newPendingRegimeTransition = {
      from: lastLabel, to: newRegimeLabel, direction,
      headline: HEADLINES[newRegimeLabel] ?? 'The market regime has shifted.',
      implication: IMPLICATIONS[newRegimeLabel] ?? 'Reassess your positioning.',
      dayIndex: dayIndex,
    }
  }
  const lastRegimeLabel = newRegimeLabel
  const lastRegimeScore = regimeScore

  return { newActiveNPCStory, newPendingRegimeTransition, lastRegimeLabel, lastRegimeScore }
}
