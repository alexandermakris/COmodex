import { mulberry32 } from '../prng.js'
import { COMMODITY_LIST } from '../commodities.js'
import { pickLegacyTrader, buildLegacyColleagueIdea } from '../legacyTraders.js'

// Tenth phase of STEP_MARKET (S9 step 3 — see priceStep.js/positionStep.js/
// worldStep.js/riskStep.js/careerFeaturesStep.js/dailyRhythmStep.js/
// dayCloseStep.js/weeklyTrackersStep.js/storyStep.js for context). Three
// independent social/annual rolls: the year-end bonus (fires once per
// in-game year), the colleague trade-idea roll (which can pull from the
// legacy-trader roster), and the desk syndicate trade roll. _modIds is a
// pure derivation of state.runState — recomputed here rather than threaded
// in, per the extraction map. Pure: takes today's state, dayIndex, and
// yearNow/yearPrev from the daily-rhythm phase.
export function stepSocialPhase(state, { dayIndex, yearNow, yearPrev }) {
  const _modIds = state.runState?.modifierIds || []

  // ---- Year-end bonus ----
  let newYearEndBonus = state.yearEndBonus
  if (!newYearEndBonus && yearNow > yearPrev && state.daysPlayed > 60) {
    const retScore = state.stats?.ret ?? 0
    const mult = retScore >= 75 ? 2.0 : retScore >= 50 ? 1.5 : retScore >= 30 ? 1.2 : retScore >= 10 ? 0.9 : 0.5
    const grade = mult >= 2.0 ? 'Exceptional' : mult >= 1.5 ? 'Strong' : mult >= 1.0 ? 'Meets Expectations' : 'Below'
    const salary = state.salary || 22000
    const bonusAmount = Math.round(salary * mult / 1000) * 1000
    const MSG = {
      Exceptional: `An exceptional year. Your returns put you at the top of the desk. The bonus reflects that — and so does the MD's confidence. Don't make us regret it.`,
      Strong: `A strong year. You showed discipline and delivered. The desk is pleased. Come back next year with the same approach and we'll build something here.`,
      'Meets Expectations': `A solid year. You met the bar. The work was there, the process was clean. There's more upside if you push harder on conviction and sizing.`,
      Below: `Below where we needed to be. The bonus reflects that. I want to see a clear plan for next year — what changes, and why this year won't repeat.`,
    }
    newYearEndBonus = { yearNumber: yearNow, bonusAmount, multiplier: mult, grade, message: MSG[grade], salary }
  }

  // ---- Colleague trade idea ----
  let newColleagueIdea = state.colleagueIdea
  // Clear expired ideas
  if (newColleagueIdea && dayIndex > newColleagueIdea.day + 1) newColleagueIdea = null
  // Roll for new idea ~1/20 days
  if (!newColleagueIdea && state.daysPlayed > 10 && !_modIds.includes('solo_desk')) {
    const ideaRng = mulberry32((state.seed + dayIndex * 103) >>> 0)()
    // ~1 in 4 colleague ideas come from a legacy trader (when roster non-empty).
    if (ideaRng < 0.013) {
      const legacy = pickLegacyTrader(state.name, dayIndex)
      if (legacy) {
        newColleagueIdea = buildLegacyColleagueIdea(legacy, dayIndex,
          COMMODITY_LIST[Math.floor(ideaRng * 1000) % COMMODITY_LIST.length].id)
      }
    }
    if (!newColleagueIdea && ideaRng < 0.05) {
      const COLLEAGUES = ['Marcus Webb', 'Elena Kovac', 'James Okonkwo', 'Sofia Reyes', 'Priya Nair']
      const commodities = COMMODITY_LIST.map(c => c.id)
      const cm = commodities[Math.floor(ideaRng * 100) % commodities.length]
      const dir = ideaRng > 0.5 ? 'long' : 'short'
      const REASONS = [
        `I've been watching the technicals. There's a clear setup forming and volume is confirming.`,
        `Supply data out of the region looks soft. I think the market is underpricing the risk.`,
        `Seasonal pattern here is very consistent. We're right in the window.`,
        `Flow from the buy side has been one-way. Something is going on that isn't in the news yet.`,
        `The carry looks good and the trend is intact. Low conviction, but worth a position.`,
      ]
      newColleagueIdea = {
        charName: COLLEAGUES[Math.floor(ideaRng * 71) % COLLEAGUES.length],
        commodity: cm,
        direction: dir,
        reasoning: REASONS[Math.floor(ideaRng * 57) % REASONS.length],
        confidence: 45 + Math.floor(ideaRng * 45),
        sizePct: 5,
        day: dayIndex,
      }
    }
  }

  // ---- Desk syndicate trade ----
  let newSyndicateTrade = state.syndicateTrade
  // Clear expired syndicates
  if (newSyndicateTrade && dayIndex > newSyndicateTrade.deadline) newSyndicateTrade = null
  // Roll for new syndicate ~1/30 days, only at junior+ rank
  if (!newSyndicateTrade && !['intern', 'graduate', 'analyst'].includes(state.rank) && state.daysPlayed > 30) {
    const syndRng = mulberry32((state.seed + dayIndex * 157) >>> 0)()
    if (syndRng < 0.033) {
      const commodities = COMMODITY_LIST.map(c => c.id)
      const cm = commodities[Math.floor(syndRng * 91) % commodities.length]
      const dir = syndRng > 0.5 ? 'long' : 'short'
      const PROPOSERS = ['Elena Kovac', 'James Okonkwo', 'Marcus Webb', 'Theo Barker']
      const REASONS = [
        `We're seeing coordinated flow across three accounts. The desk wants exposure before it moves.`,
        `Intel from the Geneva desk is pointing one way. This is a high-conviction call.`,
        `The macro setup is clean. We're putting together a book position and want you in.`,
        `Positioning data shows the street is offside. We're fading the consensus here.`,
      ]
      newSyndicateTrade = {
        commodity: cm,
        direction: dir,
        proposedBy: PROPOSERS[Math.floor(syndRng * 61) % PROPOSERS.length],
        reasoning: REASONS[Math.floor(syndRng * 43) % REASONS.length],
        poolSize: 200000 + Math.floor(syndRng * 800000),
        yourContribution: 5,
        deadline: dayIndex + 3,
        joined: state.syndicateTrade?.joined ?? false,
      }
    }
  }

  return { newYearEndBonus, newColleagueIdea, newSyndicateTrade }
}
