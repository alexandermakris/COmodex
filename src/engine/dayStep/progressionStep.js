import { rollCityArc } from '../../data/cityArcs.js'

// Eleventh phase of STEP_MARKET (S9 step 3 — see priceStep.js/positionStep.js/
// worldStep.js/riskStep.js/careerFeaturesStep.js/dailyRhythmStep.js/
// dayCloseStep.js/weeklyTrackersStep.js/storyStep.js/socialStep.js for
// context). City arc triggering (once per rank unlock) and rank objectives
// generation/progress. Coupled pair, kept in one phase in original order:
// rank objectives' progress-update branch reads this phase's own
// newCompletedCityArcs local, while its creation branch reads
// state.completedCityArcs directly — two different sources for the same
// concept, an existing quirk preserved as-is per the extraction map. Also
// reads state.mdBreachCount (the previous day's value), not the same-tick
// MD-limit-check output. Pure: takes today's state, dayIndex, and
// postAutoClosed from the position auto-management phase.
export function stepProgressionPhase(state, { dayIndex, postAutoClosed }) {
  // ---- Block 13: City arc trigger ----
  let newActiveCityArc = state.activeCityArc
  let newCompletedCityArcs = state.completedCityArcs || []
  try {
    if (!newActiveCityArc || newActiveCityArc.resolved) {
      const arcTemplate = rollCityArc({ ...state, completedCityArcs: newCompletedCityArcs })
      if (arcTemplate && state.daysPlayed > 10) {
        newActiveCityArc = {
          ...arcTemplate,
          currentChapter: 0,
          totalChapters: arcTemplate.chapters.length,
          chapter: arcTemplate.chapters[0],
          resolved: false,
        }
      }
    }
  } catch {}

  // ---- Block 13: Rank objectives generation ----
  let newRankObjectives = state.rankObjectives
  // Guard: only run every 7 days to avoid performance impact on each step
  if (newRankObjectives && newRankObjectives.rank !== state.rank) newRankObjectives = null
  try {
    if (!newRankObjectives && state.rank !== 'partner') {
      const RANK_OBJECTIVES = {
        intern:    [{ id: 'thesis_trades', text: 'Close 3 thesis-backed trades', type: 'thesis_count', target: 3 }, { id: 'win_rate', text: 'Achieve 50%+ win rate', type: 'win_rate', target: 50 }, { id: 'no_breach', text: 'Zero MD limit breaches', type: 'no_breach', target: 0 }],
        graduate:  [{ id: 'thesis_trades', text: 'Close 5 thesis-backed trades', type: 'thesis_count', target: 5 }, { id: 'win_rate', text: 'Achieve 52%+ win rate', type: 'win_rate', target: 52 }, { id: 'hold_days', text: 'Hold a position for 5+ days', type: 'hold_days', target: 5 }],
        analyst:   [{ id: 'thesis_trades', text: 'Close 8 thesis-backed trades', type: 'thesis_count', target: 8 }, { id: 'win_rate', text: 'Achieve 55%+ win rate', type: 'win_rate', target: 55 }, { id: 'no_breach', text: 'Zero MD limit breaches this period', type: 'no_breach', target: 0 }],
        junior:    [{ id: 'thesis_trades', text: 'Close 10 thesis-backed trades', type: 'thesis_count', target: 10 }, { id: 'win_rate', text: 'Achieve 57%+ win rate', type: 'win_rate', target: 57 }, { id: 'spread_trade', text: 'Open at least one spread position', type: 'spread_count', target: 1 }],
        trader:    [{ id: 'thesis_trades', text: 'Close 12 thesis-backed trades', type: 'thesis_count', target: 12 }, { id: 'win_rate', text: 'Achieve 58%+ win rate', type: 'win_rate', target: 58 }, { id: 'no_breach', text: 'Zero MD limit breaches this period', type: 'no_breach', target: 0 }],
        senior:    [{ id: 'thesis_trades', text: 'Close 15 thesis-backed trades', type: 'thesis_count', target: 15 }, { id: 'win_rate', text: 'Achieve 60%+ win rate', type: 'win_rate', target: 60 }, { id: 'hire_analyst', text: 'Hire a junior analyst', type: 'hire_analyst', target: 1 }],
        vp:        [{ id: 'thesis_trades', text: 'Close 20 thesis-backed trades', type: 'thesis_count', target: 20 }, { id: 'win_rate', text: 'Achieve 62%+ win rate', type: 'win_rate', target: 62 }, { id: 'city_arc', text: 'Complete a city story arc', type: 'city_arc', target: 1 }],
      }
      const objs = RANK_OBJECTIVES[state.rank]
      if (objs) {
        const ct = state.closedTrades || []
        const wins = ct.filter(t => t.pnl > 0).length
        const winRatePct = ct.length > 0 ? Math.round(wins / ct.length * 100) : 0
        const thesisCount = ct.filter(t => t.reasoning && t.reasoning.length >= 20).length
        const holdDaysMax = ct.reduce((m, t) => Math.max(m, (t.exitDay || state.dayIndex) - (t.openedDay || state.dayIndex)), 0)
        const spreadCount = ct.filter(t => t.type === 'spread').length
        newRankObjectives = {
          rank: state.rank,
          deadlineDay: state.dayIndex + 90,
          objectives: objs.map(o => {
            let current = 0
            if (o.type === 'thesis_count')  current = thesisCount
            if (o.type === 'win_rate')       current = winRatePct
            if (o.type === 'hold_days')      current = holdDaysMax
            if (o.type === 'spread_count')   current = spreadCount
            if (o.type === 'no_breach')      current = state.mdBreachCount || 0
            if (o.type === 'hire_analyst')   current = (state.juniorAnalysts || []).length
            if (o.type === 'city_arc')       current = (state.completedCityArcs || []).length
            const done = o.type === 'no_breach' ? current === 0 : current >= o.target
            return { ...o, current, done }
          }),
          promotionUnlocked: false,
        }
      }
    }
    // Update rank objectives progress each day
    if (newRankObjectives && newRankObjectives.rank === state.rank) {
      const ct = postAutoClosed
      const wins = ct.filter(t => t.pnl > 0).length
      const winRatePct = ct.length > 0 ? Math.round(wins / ct.length * 100) : 0
      const thesisCount = ct.filter(t => t.reasoning && t.reasoning.length >= 20).length
      const holdDaysMax = ct.reduce((m, t) => Math.max(m, (t.exitDay || dayIndex) - (t.openedDay || dayIndex)), 0)
      const spreadCount = ct.filter(t => t.type === 'spread').length
      const updatedObjs = newRankObjectives.objectives.map(o => {
        let current = o.current
        if (o.type === 'thesis_count')  current = thesisCount
        if (o.type === 'win_rate')       current = winRatePct
        if (o.type === 'hold_days')      current = holdDaysMax
        if (o.type === 'spread_count')   current = spreadCount
        if (o.type === 'no_breach')      current = state.mdBreachCount || 0
        if (o.type === 'hire_analyst')   current = (state.juniorAnalysts || []).length
        if (o.type === 'city_arc')       current = (newCompletedCityArcs || []).length
        const done = o.type === 'no_breach' ? current === 0 : current >= o.target
        return { ...o, current, done }
      })
      const promotionUnlocked = updatedObjs.every(o => o.done)
      newRankObjectives = { ...newRankObjectives, objectives: updatedObjs, promotionUnlocked }
    }
  } catch {}

  return { newActiveCityArc, newCompletedCityArcs, newRankObjectives }
}
