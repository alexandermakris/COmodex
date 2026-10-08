// Eleventh phase of STEP_MARKET (S9 step 3 — see priceStep.js/positionStep.js/
// worldStep.js/riskStep.js/careerFeaturesStep.js/dailyRhythmStep.js/
// dayCloseStep.js/weeklyTrackersStep.js/storyStep.js/socialStep.js for
// context). Rank objectives generation/progress. Also reads
// state.mdBreachCount (the previous day's value), not the same-tick
// MD-limit-check output. Pure: takes today's state, dayIndex, and
// postAutoClosed from the position auto-management phase.
//
// Rank objectives measure work done AT THIS RANK. They are scored over the
// trades opened since the player took the seat (engine/rankScope.js), never
// over the whole career - scored over the whole career, every promotion arrived
// with each counter already past its new target and the next rank was
// pre-qualified on arrival.
//
// What completing them is worth: the tenure the seat requires drops by half
// (engine/cohortPromotion.js). It does NOT make anyone eligible - cohort
// position, quarters in the band and a free seat are still required, and
// getPromotionStatus is the only thing that says whether a promotion is due.
//
// There is deliberately no deadline on them. They used to carry a `deadlineDay`
// that was written and never read by anything; an unenforced deadline is a
// promise the game does not keep.

import { tradesAtCurrentRank, summariseTrades, rankEnteredDay } from '../rankScope.js'

// Bumped when the definitions below change, so a save holding the old set is
// regenerated instead of carrying objectives that can no longer be met.
export const OBJECTIVES_VERSION = 3

// Every objective here is one the game gives the player a way to complete.
// Junior's "open a spread position" and Senior's "hire a junior analyst" were
// removed: nothing in the game opens a spread or hires anyone, so they could
// never be completed and sat on those ranks as permanently unmet. They come
// back with the systems that make them possible.
// Objectives are MILESTONES: once one is reached it stays reached for the rest
// of the rank (see measure()). That is why each is written as something that
// can be reached, not something that can be sustained:
//   thesis_count  close N thesis-backed trades at this rank
//   win_rate      hit the win rate once at least N trades are closed (the
//                 sample floor stops one lucky first trade latching it)
//   hold_days     hold a position this long
//   clean_days    run this many consecutive days at the rank with no MD limit
//                 breach (it used to be "zero breaches in the last 7 days",
//                 which was true on day one and revoked by a single breach)
export const RANK_OBJECTIVES = {
  graduate: [{ id: 'thesis_trades', text: 'Close 5 thesis-backed trades', type: 'thesis_count', target: 5 }, { id: 'win_rate', text: 'Reach a 52% win rate over 5+ trades', type: 'win_rate', target: 52, minTrades: 5 }, { id: 'hold_days', text: 'Hold a position for 5+ days', type: 'hold_days', target: 5 }],
  analyst:  [{ id: 'thesis_trades', text: 'Close 8 thesis-backed trades', type: 'thesis_count', target: 8 }, { id: 'win_rate', text: 'Reach a 55% win rate over 8+ trades', type: 'win_rate', target: 55, minTrades: 8 }, { id: 'clean_days', text: 'Go 30 days without an MD limit breach', type: 'clean_days', target: 30 }],
  junior:   [{ id: 'thesis_trades', text: 'Close 10 thesis-backed trades', type: 'thesis_count', target: 10 }, { id: 'win_rate', text: 'Reach a 57% win rate over 10+ trades', type: 'win_rate', target: 57, minTrades: 10 }],
  trader:   [{ id: 'thesis_trades', text: 'Close 12 thesis-backed trades', type: 'thesis_count', target: 12 }, { id: 'win_rate', text: 'Reach a 58% win rate over 12+ trades', type: 'win_rate', target: 58, minTrades: 12 }, { id: 'clean_days', text: 'Go 60 days without an MD limit breach', type: 'clean_days', target: 60 }],
  senior:   [{ id: 'thesis_trades', text: 'Close 15 thesis-backed trades', type: 'thesis_count', target: 15 }, { id: 'win_rate', text: 'Reach a 60% win rate over 15+ trades', type: 'win_rate', target: 60, minTrades: 15 }],
  vp:       [{ id: 'thesis_trades', text: 'Close 20 thesis-backed trades', type: 'thesis_count', target: 20 }, { id: 'win_rate', text: 'Reach a 62% win rate over 20+ trades', type: 'win_rate', target: 62, minTrades: 20 }],
}

// Consecutive days at this rank with no MD limit breach. A breach resets the
// streak; the rank's own start is the earliest it can run from.
function cleanDays(state, dayIndex) {
  const entered = rankEnteredDay(state)
  const lastBreach = Number.isFinite(state.mdLastBreachDay) ? state.mdLastBreachDay : -Infinity
  const from = Math.max(entered, lastBreach)
  return Math.max(0, (dayIndex ?? state.dayIndex ?? 0) - from)
}

// Score one objective. `prev` is the same objective as last measured: a
// completed one is LATCHED - it keeps its completion day and stays done for
// the rest of the rank, whatever the live figure does afterwards (a later
// losing trade or a breach can lower the number but never un-earn the
// milestone). A fresh rank, a new objectives version or a career reset brings
// brand-new objectives with nothing latched.
function measure(o, rank, state, dayIndex, prev) {
  if (prev && prev.done) {
    return { ...o, current: Math.max(prev.current ?? 0, o.target ?? 0), done: true, completedDay: prev.completedDay ?? dayIndex }
  }
  let current = 0
  if (o.type === 'thesis_count') current = rank.thesisCount
  if (o.type === 'win_rate')     current = rank.winRatePct
  if (o.type === 'hold_days')    current = rank.holdDaysMax
  if (o.type === 'clean_days')   current = cleanDays(state, dayIndex)
  let done = current >= o.target
  if (o.type === 'win_rate' && rank.closed < (o.minTrades || 0)) done = false
  return { ...o, current, done, ...(done ? { completedDay: dayIndex } : {}) }
}

function score(state, closedTrades, fallbackDay) {
  return summariseTrades(tradesAtCurrentRank(state, closedTrades), fallbackDay)
}

// The objectives for the rank the player currently holds, scored against what
// they have done at it so far. Used both by the daily phase and by the
// promotion transition, so a new rank has its objectives from the first moment.
// Returns null for ranks with none (partner).
export function generateRankObjectives(state, closedTrades = state.closedTrades) {
  const defs = RANK_OBJECTIVES[state.rank]
  if (!defs) return null
  const rank = score(state, closedTrades, state.dayIndex)
  const objectives = defs.map(o => measure(o, rank, state, state.dayIndex))
  return {
    version: OBJECTIVES_VERSION,
    rank: state.rank,
    startedDay: state.lastPromotionDay ?? 0,   // the baseline: work before this day is another rank's
    objectives,
    promotionUnlocked: objectives.every(o => o.done),
  }
}

export function stepProgressionPhase(state, { dayIndex, postAutoClosed }) {
  // ---- Block 13: City arc trigger removed (dead narrative subsystem) ----
  // Both fields are now pure pass-throughs; they're being retired from
  // state ownership elsewhere.
  const newActiveCityArc = state.activeCityArc
  const newCompletedCityArcs = state.completedCityArcs || []

  let newRankObjectives = state.rankObjectives
  try {
    const stale = !newRankObjectives
      || newRankObjectives.rank !== state.rank
      || newRankObjectives.version !== OBJECTIVES_VERSION
    if (stale) {
      newRankObjectives = generateRankObjectives({ ...state, dayIndex }, postAutoClosed)
    } else {
      const rank = score(state, postAutoClosed, dayIndex)
      const objectives = newRankObjectives.objectives.map(o => measure(o, rank, state, dayIndex, o))
      newRankObjectives = {
        ...newRankObjectives, objectives, promotionUnlocked: objectives.every(o => o.done),
      }
    }
  } catch {}

  return { newActiveCityArc, newCompletedCityArcs, newRankObjectives }
}
