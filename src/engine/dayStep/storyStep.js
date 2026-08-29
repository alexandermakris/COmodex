import { rollNPCStory } from '../../data/npcStories.js'

// A regime label must hold this many consecutive days before it counts as a
// real transition, and two transitions cannot land closer than the gap.
const REGIME_DWELL_DAYS = 10
const REGIME_MIN_GAP_DAYS = 45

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
  // Hysteresis (Milestone 2). regimeScore is a threshold classifier over a
  // noisy mean-reverting variable, so without a dwell requirement the label
  // flips across a boundary almost daily — that produced 33 "regime changes" a
  // year and 59% of all Advance interrupts. A regime change now has to hold
  // for REGIME_DWELL_DAYS before it counts, and two of them cannot land inside
  // REGIME_MIN_GAP_DAYS. The classifier itself is untouched: this filters
  // transitions, it does not re-tune the market.
  let newPendingRegimeTransition = state.pendingRegimeTransition
  const lastLabel = state.lastRegimeLabel
  // Candidate label waiting to be confirmed, and the day the wait began.
  let regimeCandidate = state.regimeCandidate || null
  let lastRegimeTransitionDay = state.lastRegimeTransitionDay ?? null
  // The committed label only moves when a transition is confirmed — otherwise
  // a one-day excursion would silently become the new baseline.
  let committedLabel = lastLabel || newRegimeLabel
  let confirmed = false

  if (lastLabel && lastLabel !== newRegimeLabel) {
    if (!regimeCandidate || regimeCandidate.label !== newRegimeLabel) {
      regimeCandidate = { label: newRegimeLabel, since: dayIndex }
    }
    const heldDays = dayIndex - regimeCandidate.since
    const sinceLast = lastRegimeTransitionDay == null ? Infinity : dayIndex - lastRegimeTransitionDay
    confirmed = heldDays >= REGIME_DWELL_DAYS && sinceLast >= REGIME_MIN_GAP_DAYS
  } else {
    regimeCandidate = null
  }

  if (confirmed && !newPendingRegimeTransition) {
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
  if (confirmed) {
    committedLabel = newRegimeLabel
    lastRegimeTransitionDay = dayIndex
    regimeCandidate = null
  }
  const lastRegimeLabel = committedLabel
  const lastRegimeScore = regimeScore

  return {
    newActiveNPCStory, newPendingRegimeTransition, lastRegimeLabel, lastRegimeScore,
    regimeCandidate, lastRegimeTransitionDay,
  }
}
