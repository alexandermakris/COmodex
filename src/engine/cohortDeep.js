// cohortDeep.js — Career 50 Tier 3: cohort polish.
//
// #3 Rivalry escalation — formal rivalry when two cohort members are
//    within 3% for 4+ consecutive quarters
// #4 Per-personality trade timing — handled in careerCohort.stepCohort
//    via personality.dailyBias already; this just exposes a getter
// #6 NPC life events — once per game-year per NPC, fire a life event
// #7 Cohort moves together — extends careerCohort.stepCohort with a
//    market-wide event component

import { mulberry32 } from './prng.js'

const LIFE_EVENT_BANK = [
  (name) => `${name} got engaged at the weekend.`,
  (name) => `${name} is on bereavement leave — dad passed.`,
  (name) => `${name} bought a house in Mayfair. The desk is jealous.`,
  (name) => `${name} returned from a 6-week sabbatical, fresh-eyed.`,
  (name) => `${name} is moving to Geneva — partner's job.`,
  (name) => `${name} ran a marathon over the weekend. Came in last.`,
  (name) => `${name} had a baby. Half the desk delivered cards.`,
  (name) => `${name} got a press mention in CommodTimes — quiet wow.`,
]

const RIVALRY_PROMPTS = [
  (a, b) => `The MD called it: '${a} vs ${b}' is the rivalry of the quarter. First to +10% takes a paid trip to Geneva.`,
  (a, b) => `${a} and ${b} have been within a percent of each other for four quarters straight. The desk is taking bets.`,
  (a, b) => `${a} just barely edged ${b} — for the third time this year. Something has to give.`,
]

const YEAR = 252

// Seeded per (career, game day, purpose). Both gates below used Math.random,
// which made rivalry arcs and NPC life events unreproducible from a seed.
function deepRng(state, salt) {
  return mulberry32((((state?.seed || 0) + (state?.dayIndex || 0) * 149 + salt * 6311) >>> 0))
}

// Check whether a cohort rivalry should fire.
export function shouldFireRivalryArc(state, rng = deepRng(state, 11)) {
  if (state.activeRivalryArc) return false
  const cohort = state.careerCohort
  if (!cohort?.members?.length) return false
  if ((cohort.lastReviewQuarter || 0) < 4) return false  // need 4 quarters of history
  // Find pair within 3% equity
  const me = cohort.members.find(m => m.isPlayer)
  if (!me) return false
  const others = cohort.members.filter(m => !m.isPlayer)
  const closest = others.reduce((best, o) => {
    const gap = Math.abs(o.equity - me.equity) / me.equity
    return (!best || gap < best.gap) ? { ...o, gap } : best
  }, null)
  if (!closest || closest.gap >= 0.03) return false
  // Probabilistic fire
  return rng() < 0.15
}

export function buildRivalryArc(state) {
  const me = state.careerCohort.members.find(m => m.isPlayer)
  const others = state.careerCohort.members.filter(m => !m.isPlayer)
  const closest = others.reduce((best, o) => {
    const gap = Math.abs(o.equity - me.equity) / me.equity
    return (!best || gap < best.gap) ? { ...o, gap } : best
  }, null)
  if (!closest) return null
  const rng = mulberry32((state.dayIndex || 0) + 7)
  const prompt = RIVALRY_PROMPTS[Math.floor(rng() * RIVALRY_PROMPTS.length)]
  return {
    id: `rivalry_${state.dayIndex}`,
    rivalId: closest.id,
    rivalName: closest.name,
    startedDay: state.dayIndex || 0,
    durationDays: 60,
    text: prompt(me.name?.split(' ')[0] || 'You', closest.name.split(' ')[0]),
  }
}

// NPC life events — once per year per NPC, fire something.
export function rollNpcLifeEvent(state, atDay, gateRng = deepRng(state, 12)) {
  const cohort = state.careerCohort
  if (!cohort?.members?.length) return null
  const others = cohort.members.filter(m => !m.isPlayer)
  if (others.length === 0) return null
  const lastFired = state.lastNpcLifeEvent || {}
  // Pick an NPC who hasn't had an event in the last year
  const candidate = others.find(o => (atDay - (lastFired[o.id] || 0)) >= YEAR)
  if (!candidate) return null
  if (gateRng() > 0.01) return null  // rare
  const rng = mulberry32(atDay + (candidate.id?.length || 0))
  const template = LIFE_EVENT_BANK[Math.floor(rng() * LIFE_EVENT_BANK.length)]
  return {
    id: `life_${atDay}_${candidate.id}`,
    npcId: candidate.id,
    npcName: candidate.name,
    text: template(candidate.name.split(' ')[0]),
    firedDay: atDay,
  }
}
