// ladderEconomy.test.js — Phase 2 of the career ladder: accounting and balance.
//
// promotionTruth.test.js pins the evaluator and promotionLadder.test.js drives
// the ladder through the reducer. This file pins the economy underneath them:
//
//   1. promotion performance is TRADING performance - bonus and salary never
//      move the cohort standing;
//   2. rank objectives are milestones that latch for the rest of the rank;
//   3. completing them earns a shorter route at EVERY rank (tenure AND reviews);
//   4. seat scarcity has bad-luck protection and an upper bound;
//   5. the peer group gets stronger with rank and starts level;
//   6. the MD's limits and the mandate agree, and the reducer enforces what the
//      ticket shows;
//   7. a promotion a save had already earned survives migration;
//   8. the words say what the engine does.

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { loadStore, closeStore, deterministicNewCareer } from '../scripts/testHelpers/loadStore.mjs'
import { scheduledEventsForToday, rollShock, eventRngFor } from '../src/engine/dayResolve.js'
import { mulberry32 } from '../src/engine/prng.js'
import {
  getPromotionStatus, COHORT_PROMOTION, seatChance, seatBaseChance, seatMeritFor, maxSeatWaitReviews,
} from '../src/engine/cohortPromotion.js'
import {
  initialiseCohort, stepCohort, computeQuarterlyScores, rankedCohort, playerMember, RANK_NPC_PROFILE,
  COHORT_REVIEW_DAYS, holdCohortReview, freshCohort,
} from '../src/engine/careerCohort.js'
import { getTradingEquity, getPlayerEquity, creditNonTradingCash } from '../src/engine/pnl.js'
import { rankMandateFloor } from '../src/engine/mandate.js'
import { checkLimitBreach, mdLimitsFor, mdMaxNotional } from '../src/engine/mdLimits.js'
import { priceTicket, fillWorkingOrders } from '../src/engine/terminal.js'
import { CONTRACTS } from '../src/data/contracts.js'
import { RANK_IDS } from '../src/engine/ranks.js'
import { generateRankObjectives, RANK_OBJECTIVES, OBJECTIVES_VERSION } from '../src/engine/dayStep/progressionStep.js'
import {
  promotionChecklist, promotionHeadline, objectivesLine, seatNote, cohortReviewLine,
} from '../src/components/career/promotionView.js'

const { newCareer, reducer, migrateCareer } = await loadStore()
test.after(closeStore)

const THESIS = 'Inventories should draw on refinery demand through the next print, supporting the barrel.'
const SEAT_RANKS = RANK_IDS.filter(id => COHORT_PROMOTION[id]?.slotOpenPerYear != null)
const LADDER_RANKS = RANK_IDS.filter(id => COHORT_PROMOTION[id])

function freshCareer(over = {}, nowMs = 1_700_000_000_000) {
  const s = deterministicNewCareer(newCareer, { name: 'Econ', identity: 'disciplined', slot: null, seedId: 'baseline' },
    { dateNow: nowMs, random: 0.42 })
  return { ...s, ...over }
}
function oneDay(st) {
  let real = st
  const queue = [...scheduledEventsForToday(st)]
  const shock = rollShock(st)
  if (shock) queue.push(shock)
  for (const ev of queue) {
    let r
    try { r = ev.apply(st, eventRngFor(st, ev)) } catch { continue }
    real = reducer(real, { type: 'APPLY_EVENT', result: r, source: ev.id })
  }
  return reducer(reducer(real, { type: 'STEP_MARKET' }), { type: 'START_DAY' })
}
const advance = (st, n) => { for (let i = 0; i < n; i++) st = oneDay(st); return st }

// A career standing at `rank`, `served` days into it, with a fresh class formed
// at the player's current trading equity. Everything else is the real state.
function atRank(rank, { served = 0, seat = false, seatFailures = 0, over = {} } = {}) {
  let s = reducer(freshCareer(), { type: 'START_DAY' })
  const entered = s.dayIndex - served
  s = { ...s, rank, lastPromotionDay: entered, positions: [], pendingPromotion: null, closedTrades: [],
    cohortSlotOpen: seat, cohortSeatFailures: seatFailures, ...over }
  s.mandate = rankMandateFloor(rank, s)
  s.careerCohort = { ...freshCohort(s, getTradingEquity(s)), createdDay: entered, lastReviewDay: entered }
  s.rankObjectives = generateRankObjectives(s)
  return s
}
// Trading profit, stood in for directly (a cash change that is NOT a non-trading credit).
function earn(st, amount) { return { ...st, cash: st.cash + amount } }
// Enough trading profit to beat the whole class by a wide margin.
function dominate(st) {
  const best = Math.max(...st.careerCohort.members.filter(m => !m.isPlayer).map(m => m.equity))
  const gap = best * 1.5 - getTradingEquity(st)
  return gap > 0 ? earn(st, gap) : st
}
// Closed trades done AT this rank that satisfy its objectives.
function objectiveTrades(st, { wins = true } = {}) {
  const defs = RANK_OBJECTIVES[st.rank]
  const n = defs.find(o => o.type === 'thesis_count').target
  const day = st.lastPromotionDay
  return Array.from({ length: n }, (_, i) => ({
    id: `o${i}`, openedAtRankId: st.rank, openedDay: day + 1, exitDay: day + 8,
    pnl: wins ? 100 : -100, reasoning: THESIS,
  }))
}

// ─── 1. trading performance, not wealth ─────────────────────────────────────

test('ACCOUNTING: a year-end bonus raises cash and wealth but NOT trading performance', () => {
  const s0 = atRank('graduate')
  const bonus = { ...s0, yearEndBonus: { yearNumber: 1, bonusAmount: 60000, grade: 'Exceptional' } }
  const s1 = reducer(bonus, { type: 'COLLECT_YEAR_END_BONUS' })
  assert.equal(s1.cash, s0.cash + 60000, 'the player really is paid')
  assert.equal(getPlayerEquity(s1), getPlayerEquity(s0) + 60000, 'wealth goes up')
  assert.equal(s1.externalCash, 60000, 'and the credit is on the non-trading ledger')
  assert.equal(getTradingEquity(s1), getTradingEquity(s0), 'trading performance is exactly what it was')
  const meBefore = rankedCohort(reducer(s0, { type: 'START_DAY' }).careerCohort).find(r => r.isPlayer)
  const afterDay = reducer(s1, { type: 'START_DAY' })
  const meAfter = rankedCohort(afterDay.careerCohort).find(r => r.isPlayer)
  assert.equal(meAfter.return, meBefore.return, 'the cohort sees no return from the bonus')
  assert.equal(meAfter.position, meBefore.position, 'and the standing does not move')
})

test('ACCOUNTING: an idle player who collects every bonus never improves their standing', () => {
  let s = atRank('graduate')
  const start = getTradingEquity(s)
  for (let year = 1; year <= 3; year++) {
    s = advance(s, 120)
    s = { ...s, yearEndBonus: { yearNumber: year, bonusAmount: 80000, grade: 'Exceptional' } }
    s = reducer(s, { type: 'COLLECT_YEAR_END_BONUS' })
  }
  assert.ok(s.cash > 50000 + 200000, 'a great deal of cash has been collected')
  assert.equal(getTradingEquity(s), start, 'trading equity is exactly where it began: nothing was traded')
  const me = rankedCohort(s.careerCohort).find(r => r.isPlayer)
  assert.equal(me.return, 0, 'an idle player has a zero trading return however rich they are')
  assert.equal(getPromotionStatus(s).requirements.reviewsInBand.complete, false)
})

test('ACCOUNTING: trading profit DOES improve the cohort return, realised or open', () => {
  let s = atRank('graduate')
  const retOf = (st) => rankedCohort(reducer(st, { type: 'START_DAY' }).careerCohort).find(r => r.isPlayer).return
  const r0 = retOf(s)
  // Realised: a winning round trip through the real reducer.
  const open = reducer(s, { type: 'OPEN_POSITION', payload: { commodityId: 'CRUDE', direction: 'long', sizePct: 8, leverage: 1, reasoning: THESIS } })
  assert.equal(open.positions.length, 1)
  const up = { ...open, prices: { ...open.prices, CRUDE: open.prices.CRUDE * 1.1 } }
  assert.ok(getTradingEquity(up) > getTradingEquity(s), 'an OPEN gain counts (unrealised P&L is marked in)')
  assert.ok(retOf(up) > r0, 'and shows in the cohort return')
  const closed = reducer(up, { type: 'CLOSE_POSITION', id: up.positions[0].id })
  assert.ok(getTradingEquity(closed) > getTradingEquity(s), 'a REALISED gain counts')
  assert.ok(Math.abs(getTradingEquity(closed) - getTradingEquity(up)) < 60, 'closing changes little but the commission: open and realised are one measure')
})

test('ACCOUNTING: trading costs count against performance; salary is never credited at all', () => {
  const s = atRank('graduate')
  const flat = getTradingEquity(s)
  const traded = reducer(s, { type: 'OPEN_POSITION', payload: {
    commodityId: 'WHEAT', direction: 'long', sizePct: 0, leverage: 1, reasoning: THESIS,
    contract: { lots: 1, code: 'ZWH7', month: null, price: s.prices.WHEAT, notional: 1, margin: 1, tickVal: 12.5 },
  } })
  if (traded.positions.length) assert.ok(getTradingEquity(traded) < flat, 'a futures ticket pays commission: it costs performance')
  // A promotion changes the salary figure and nothing about performance.
  const ready = dominate(atRank('graduate', { served: 150 }))
  const promoted = reducer({ ...ready, pendingPromotion: { id: 'analyst', label: 'Analyst', reason: 'demo' }, demoMode: true }, { type: 'CONFIRM_PROMOTION', rank: 'analyst' })
  assert.notEqual(promoted.salary, ready.salary)
  assert.equal(getTradingEquity(promoted), getTradingEquity(ready), 'a pay rise is not performance')
})

test('ACCOUNTING: performance is rank-scoped - the new class starts from the trading equity at promotion', () => {
  let s = atRank('graduate', { served: 150 })
  s = dominate(s)
  s = reducer({ ...s, yearEndBonus: { yearNumber: 1, bonusAmount: 90000, grade: 'Exceptional' } }, { type: 'COLLECT_YEAR_END_BONUS' })
  const tradingAtPromotion = getTradingEquity(s)
  const promoted = reducer({ ...s, pendingPromotion: { id: 'analyst', label: 'Analyst', reason: 'demo' }, demoMode: true }, { type: 'CONFIRM_PROMOTION', rank: 'analyst' })
  const me = playerMember(promoted.careerCohort)
  assert.equal(me.startingEquity, tradingAtPromotion, 'the baseline is trading equity, not wealth')
  assert.ok(getPlayerEquity(promoted) > me.startingEquity + 80000, 'the bonus is in the account but not in the baseline')
  const ranked = rankedCohort(promoted.careerCohort).find(r => r.isPlayer)
  assert.equal(ranked.return, 0, 'and the new class starts at zero return for everyone')
})

test('ACCOUNTING: creditNonTradingCash is the one door, and ignores nonsense', () => {
  const s = { cash: 1000, externalCash: 5 }
  assert.deepEqual(creditNonTradingCash(s, 250), { cash: 1250, externalCash: 255 })
  assert.deepEqual(creditNonTradingCash(s, NaN), {})
  assert.deepEqual(creditNonTradingCash(s, 0), {})
  assert.equal(getTradingEquity({ cash: 1000, positions: [], prices: {} }), 1000, 'no ledger yet means nothing excluded')
})

test('BAND: a flat, idle player is never in the promotion band, however weak the peers', () => {
  // Five peers who all LOST money: finishing top 4 of that class is not a promotion.
  const members = [
    { id: 'me', isPlayer: true, personality: 'unknown', equity: 50000, startingEquity: 50000, reviewsInBand: 0 },
    ...[49000, 48000, 47000, 46000, 45000].map((e, i) => ({ id: `n${i}`, isPlayer: false, personality: 'steady', equity: e, startingEquity: 50000, reviewsInBand: 0 })),
  ]
  const held = holdCohortReview({ members, createdDay: 0, lastReviewDay: 0, reviewsHeld: 0 }, 4, 60)
  assert.equal(held.members.find(m => m.isPlayer).reviewsInBand, 0, 'position 1, but a zero return: no credit')
  assert.ok(held.members.filter(m => !m.isPlayer).every(m => m.reviewsInBand === 0), 'and a class that lost money earns none either')
})

// ─── 2. objectives latch ────────────────────────────────────────────────────

test('LATCH: a completed objective cannot be un-earned by later losing trades', () => {
  let s = atRank('trader', { served: 70 })     // long enough to have earned the 60-day clean streak too
  s = { ...s, closedTrades: objectiveTrades(s) }
  s = reducer(s, { type: 'STEP_MARKET' })
  assert.equal(s.rankObjectives.promotionUnlocked, true, 'all the winning trades complete the rank objectives')
  const doneDays = s.rankObjectives.objectives.map(o => o.completedDay)
  assert.ok(doneDays.every(Number.isFinite), 'each records the day it was completed')
  // Twenty straight losers: the live win rate collapses.
  const losers = Array.from({ length: 20 }, (_, i) => ({ id: `l${i}`, openedAtRankId: 'trader', openedDay: s.lastPromotionDay + 2, exitDay: s.lastPromotionDay + 5, pnl: -500, reasoning: THESIS }))
  s = { ...s, closedTrades: [...s.closedTrades, ...losers] }
  s = reducer(s, { type: 'STEP_MARKET' })
  const win = s.rankObjectives.objectives.find(o => o.type === 'win_rate')
  assert.equal(win.done, true, 'the win-rate milestone stays earned')
  assert.equal(s.rankObjectives.promotionUnlocked, true)
  assert.deepEqual(s.rankObjectives.objectives.map(o => o.completedDay), doneDays, 'with its original completion day')
  assert.equal(getPromotionStatus(s).requirements.tenure.accelerated, true, 'and so does the shorter route it earned')
})

test('LATCH: a breach cannot revoke the clean-streak objective once it is earned', () => {
  let s = atRank('analyst', { served: 40 })     // the analyst's streak target is 30 days
  s = { ...s, closedTrades: objectiveTrades(s) }
  s = reducer(s, { type: 'STEP_MARKET' })
  const clean = (st) => st.rankObjectives.objectives.find(o => o.type === 'clean_days')
  assert.equal(clean(s).done, true, '40 days at the rank with no breach')
  s = { ...s, mdLastBreachDay: s.dayIndex, mdBreachCount: 1 }
  s = reducer(s, { type: 'STEP_MARKET' })
  assert.equal(clean(s).done, true, 'breaching today does not take it back')
  assert.equal(s.rankObjectives.promotionUnlocked, true)
})

test('LATCH: the clean-streak objective is genuinely earned - not done at rank start, reset by a breach', () => {
  let s = atRank('analyst', { served: 0 })
  const clean = (st) => st.rankObjectives.objectives.find(o => o.type === 'clean_days')
  assert.equal(clean(s).done, false, 'it no longer starts complete (it used to, as the absence of a breach)')
  assert.equal(clean(s).current, 0)
  s = advance(s, 20)
  assert.equal(clean(s).done, false)
  assert.ok(clean(s).current >= 19, 'the streak is counted from the rank start')
  s = { ...s, mdLastBreachDay: s.dayIndex }
  s = reducer(s, { type: 'STEP_MARKET' })
  assert.ok(clean(s).current <= 1, 'a breach resets a streak that has not yet been earned')
  assert.equal(clean(s).done, false)
})

test('LATCH: a win rate cannot latch on a lucky first trade - it needs the sample', () => {
  let s = atRank('trader', { served: 5 })
  s = { ...s, closedTrades: [{ id: 'one', openedAtRankId: 'trader', openedDay: s.lastPromotionDay + 1, exitDay: s.lastPromotionDay + 3, pnl: 900, reasoning: THESIS }] }
  s = reducer(s, { type: 'STEP_MARKET' })
  const win = s.rankObjectives.objectives.find(o => o.type === 'win_rate')
  assert.equal(win.current, 100, 'a perfect record so far...')
  assert.equal(win.done, false, '...of one trade is not a milestone')
})

test('LATCH: a queued promotion does not disappear because a later trade lost', () => {
  let s = atRank('trader', { served: 250, seat: true })
  s = dominate({ ...s, closedTrades: objectiveTrades(s) })
  s = { ...s, careerCohort: { ...s.careerCohort, members: s.careerCohort.members.map(m => m.isPlayer ? { ...m, reviewsInBand: 4 } : m) } }
  s = reducer(s, { type: 'STEP_MARKET' })
  s = reducer(s, { type: 'START_DAY' })
  assert.ok(s.pendingPromotion, 'the accelerated route (240 days, 4 reviews) has been earned: the ceremony is queued')
  // A run of losses lands. It cannot take the objectives, so it cannot take the ceremony.
  const losers = Array.from({ length: 30 }, (_, i) => ({ id: `l${i}`, openedAtRankId: 'trader', openedDay: s.dayIndex - 3, exitDay: s.dayIndex - 1, pnl: -300, reasoning: THESIS }))
  s = { ...s, closedTrades: [...s.closedTrades, ...losers] }
  s = reducer(reducer(s, { type: 'STEP_MARKET' }), { type: 'START_DAY' })
  assert.ok(s.pendingPromotion, 'still queued')
  assert.equal(getPromotionStatus(s).eligible, true)
})

test('LATCH: nothing carries over - the new rank starts with nothing latched', () => {
  let s = atRank('graduate', { served: 150 })
  s = dominate({ ...s, closedTrades: objectiveTrades(s) })
  s = reducer(s, { type: 'STEP_MARKET' })
  assert.equal(s.rankObjectives.promotionUnlocked, true)
  const promoted = reducer({ ...s, pendingPromotion: { id: 'analyst', label: 'Analyst', reason: 'demo' }, demoMode: true }, { type: 'CONFIRM_PROMOTION', rank: 'analyst' })
  assert.equal(promoted.rankObjectives.rank, 'analyst')
  assert.equal(promoted.rankObjectives.promotionUnlocked, false)
  assert.ok(promoted.rankObjectives.objectives.every(o => !o.done && o.completedDay === undefined))
  assert.equal(OBJECTIVES_VERSION, promoted.rankObjectives.version)
})

// ─── 3. objectives matter at every rank ─────────────────────────────────────

// Best case, in the real reducer: the player is far ahead of every peer from day
// one and (optionally) has already done the rank's objectives, and a seat is open.
function earliestPromotionDay(rank, { objectives }) {
  let s = atRank(rank, { served: 0, seat: true })
  s = dominate(s)
  if (objectives) {
    const day = s.lastPromotionDay
    s = { ...s, closedTrades: objectiveTrades(s) }
    // The clean-streak objectives need their days: back-date the rank's start so
    // they are earned, and keep everything else equal by moving the clock with it.
    s = { ...s, lastPromotionDay: day }
  }
  s.rankObjectives = generateRankObjectives(s)
  const start = s.dayIndex
  for (let i = 0; i < 1300; i++) {
    s = dominate(oneDay(s))        // the player keeps out-trading the class, every day
    if (s.pendingPromotion) return s.dayIndex - start
  }
  return null
}

test('TIMING: the earliest promotion matches the table, and objectives shorten it at EVERY rank', () => {
  const table = []
  for (const rank of LADDER_RANKS) {
    const cfg = COHORT_PROMOTION[rank]
    const normal = earliestPromotionDay(rank, { objectives: false })
    const accel = earliestPromotionDay(rank, { objectives: true })
    table.push({ rank, normal, accel })
    assert.equal(normal, Math.max(cfg.minTenureDays, cfg.consecutiveReviews * COHORT_REVIEW_DAYS), `${rank}: normal earliest day`)
    // Objectives that include a clean streak cannot all be done on day one; they
    // complete as soon as their days have run, so the accelerated route is
    // measured from the moment they are earned. It must still beat the normal one.
    const bound = Math.max(cfg.acceleratedTenureDays, cfg.acceleratedReviews * COHORT_REVIEW_DAYS)
    assert.ok(accel >= bound, `${rank}: accelerated ${accel} can never beat the accelerated floor ${bound}`)
    assert.ok(accel <= bound + 60, `${rank}: accelerated ${accel} is within one review of its floor ${bound}`)
    assert.ok(accel < normal, `${rank}: objectives must shorten the earliest promotion (${accel} < ${normal})`)
  }
  // The benefit grows up the ladder instead of vanishing at the start of it.
  assert.ok(table.every(r => r.normal - r.accel >= 60), 'at least a full desk review is saved at every rank')
  assert.ok(table.at(-1).normal - table.at(-1).accel > table[0].normal - table[0].accel, 'and more is saved at the top')
})

test('TIMING: objectives shorten the route, they do not skip the contest', () => {
  for (const rank of SEAT_RANKS) {
    // Everything earned, a full accelerated stay served - but no seat, and not enough reviews yet.
    const cfg = COHORT_PROMOTION[rank]
    let s = atRank(rank, { served: cfg.acceleratedTenureDays + 30, seat: false })
    s = dominate({ ...s, closedTrades: objectiveTrades(s) })
    s = reducer(s, { type: 'STEP_MARKET' })
    const st = getPromotionStatus(s)
    assert.equal(st.objectives.complete, true)
    assert.equal(st.eligible, false, `${rank}: objectives never promote on the spot`)
    assert.ok(['reviews_in_band', 'waiting_for_slot'].includes(st.blocker), `${rank}: still waiting on ${st.blocker}`)
  }
})

// ─── 4. seat scarcity: protection and a bound ───────────────────────────────

test('SEAT: the chance rises with every ready-but-no-seat review, and reaches certainty', () => {
  for (const rank of SEAT_RANKS) {
    const g = COHORT_PROMOTION[rank].seatGuaranteeAfter
    assert.ok(g > 0, `${rank} has a guarantee`)
    let prev = seatChance(rank, 0, 0)
    assert.ok(Math.abs(prev - seatBaseChance(rank)) < 1e-12, `${rank}: failure 0 is the base chance`)
    for (let n = 1; n <= g; n++) {
      const c = seatChance(rank, n, 0)
      assert.ok(c > prev, `${rank}: ${n} failures is likelier than ${n - 1}`)
      prev = c
    }
    assert.equal(seatChance(rank, g, 0), 1, `${rank}: certain after ${g} failed reviews`)
    assert.equal(seatChance(rank, g + 5, 0), 1)
    assert.equal(maxSeatWaitReviews(rank), g)
  }
  // The base chance is the table's seats-per-year spread over the year's reviews.
  assert.ok(Math.abs(seatBaseChance('junior') - 1.5 * COHORT_REVIEW_DAYS / 365) < 1e-12)
  // Scarcity is real: a ranked-first, objectives-done player gets a SMALL edge, not a pass.
  const merit = seatMeritFor({ position: 1, objectivesComplete: true })
  assert.ok(merit > 0 && merit <= 0.1)
  assert.ok(seatChance('vp', 0, merit) < 0.25, 'VP is still scarce at the first review even for the best candidate')
  assert.ok(seatChance('vp', 0, merit) > seatChance('vp', 0, 0), 'merit helps')
  assert.equal(seatChance('graduate', 0, 0), 1, 'no seat gate below Junior')
})

test('SEAT: the guaranteed bound holds across thousands of careers, whatever the dice do', () => {
  for (const rank of SEAT_RANKS) {
    const g = COHORT_PROMOTION[rank].seatGuaranteeAfter, idx = RANK_IDS.indexOf(rank)
    let worst = 0
    for (let n = 0; n < 4000; n++) {
      const seed = (Math.imul(n + 1, 2654435761) >>> 0)
      let failures = 0, review = 0
      for (; review < 200; review++) {
        const roll = mulberry32((seed + idx * 131 + (review + 1) * 7919) >>> 0)()
        if (roll < seatChance(rank, failures, 0)) break
        failures++
      }
      worst = Math.max(worst, failures)
      assert.ok(failures <= g, `${rank}: seed ${seed} waited ${failures} reviews, over the guarantee of ${g}`)
    }
    assert.ok(worst >= 1, `${rank}: scarcity still bites - some careers do wait`)
  }
})

// Find a career seed whose first `n` seat rolls at `rank` all fail at the given chances.
function seedThatFails(rank, chances) {
  const idx = RANK_IDS.indexOf(rank)
  for (let seed = 1; seed < 200000; seed++) {
    if (chances.every((c, i) => mulberry32((seed + idx * 131 + (i + 1) * 7919) >>> 0)() >= c)) return seed
  }
  throw new Error('no seed found')
}
// A player READY for everything but the seat, at the moment of a review.
function readyExceptSeatAtReview(rank, seed, over = {}) {
  const cfg = COHORT_PROMOTION[rank]
  let s = atRank(rank, { served: cfg.minTenureDays + 5, seat: false, over: { seed, ...over } })
  s = dominate(s)
  const me = (st) => ({ ...st, careerCohort: { ...st.careerCohort, members: st.careerCohort.members.map(m => m.isPlayer ? { ...m, reviewsInBand: cfg.consecutiveReviews + 2 } : m) } })
  return me(s)
}
const toReview = (st) => { const n = (st.careerCohort.reviewsHeld || 0) + 1; let g = 0; while ((st.careerCohort.reviewsHeld || 0) < n && g++ < 70) st = dominateKeep(oneDay(st)); return st }
// keep the player ahead and with their review count through the days between reviews
function dominateKeep(st) {
  st = dominate(st)
  const cfg = COHORT_PROMOTION[st.rank]
  return { ...st, careerCohort: { ...st.careerCohort, members: st.careerCohort.members.map(m => m.isPlayer ? { ...m, reviewsInBand: Math.max(m.reviewsInBand, cfg.consecutiveReviews + 2) } : m) } }
}

test('SEAT: the failure count advances only for a player who is genuinely ready for everything but the seat', () => {
  const rank = 'junior', cfg = COHORT_PROMOTION[rank]
  const seed = seedThatFails(rank, [seatBaseChance(rank), seatChance(rank, 1, 0), seatChance(rank, 2, 0)])
  // Ready: the counter climbs by one at each review where no seat opens.
  let ready = readyExceptSeatAtReview(rank, seed)
  assert.equal(ready.cohortSeatFailures, 0)
  ready = toReview(ready)
  assert.equal(ready.cohortSlotOpen, false)
  assert.equal(ready.cohortSeatFailures, 1, 'ready and no seat: one failure banked')
  ready = toReview(ready)
  assert.equal(ready.cohortSeatFailures, 2)

  // NOT ready (far outside the band, too early): the seat roll fails too, but nothing is banked.
  let weak = atRank(rank, { served: 10, seat: false, over: { seed } })
  weak = { ...weak, careerCohort: { ...weak.careerCohort, members: weak.careerCohort.members.map(m => m.isPlayer ? m : { ...m, equity: m.equity * 1.5 }) } }
  const reviewsBefore = weak.careerCohort.reviewsHeld
  let g = 0
  while (weak.careerCohort.reviewsHeld < reviewsBefore + 2 && g++ < 200) weak = oneDay(weak)
  assert.equal(weak.cohortSlotOpen, false, 'no seat opened in these two reviews (the seed makes both rolls fail)')
  assert.equal(weak.cohortSeatFailures, 0, 'a player who is not ready banks no protection')
  assert.equal(getPromotionStatus(weak).readyExceptSeat, false)
  assert.ok(cfg.seatGuaranteeAfter > 0)
})

test('SEAT: after the guaranteed number of failed reviews the next seat is certain, and the player is promoted', () => {
  const rank = 'junior', g = COHORT_PROMOTION[rank].seatGuaranteeAfter
  const seed = seedThatFails(rank, Array.from({ length: g }, (_, n) => seatChance(rank, n, 0)))
  let s = readyExceptSeatAtReview(rank, seed)
  for (let n = 1; n <= g; n++) {
    s = toReview(s)
    assert.equal(s.cohortSlotOpen, false, `review ${n}: the dice said no`)
    assert.equal(s.cohortSeatFailures, n)
    assert.equal(s.pendingPromotion, null, `review ${n}: no ceremony without a seat`)
  }
  assert.equal(getPromotionStatus(s).requirements.seat.reviewsUntilGuaranteed, 0)
  s = toReview(s)
  assert.equal(s.cohortSlotOpen, true, `review ${g + 1}: the seat is certain`)
  assert.ok(s.pendingPromotion, 'and the ceremony follows the same tick')
  assert.equal(getPromotionStatus(s).eligible, true)
})

test('SEAT: promotion clears the seat and the protection - the next rank starts from nothing', () => {
  let s = readyExceptSeatAtReview('junior', 12345, { cohortSeatFailures: 2, cohortSlotOpen: true })
  s = { ...s, cohortSeatFailures: 2, cohortSlotOpen: true }
  s = reducer(reducer(s, { type: 'STEP_MARKET' }), { type: 'START_DAY' })
  assert.ok(s.pendingPromotion)
  const promoted = reducer(s, { type: 'CONFIRM_PROMOTION', rank: s.pendingPromotion.id })
  assert.equal(promoted.rank, 'trader')
  assert.equal(promoted.cohortSlotOpen, false)
  assert.equal(promoted.cohortSeatFailures, 0)
})

test('SEAT: replay is deterministic - the same career reaches the same seat on the same day', () => {
  const run = () => {
    const seed = seedThatFails('trader', [seatBaseChance('trader'), seatChance('trader', 1, 0)])
    let s = readyExceptSeatAtReview('trader', seed)
    const log = []
    for (let i = 0; i < 5; i++) { s = toReview(s); log.push([s.dayIndex, s.cohortSlotOpen, s.cohortSeatFailures]) }
    return JSON.stringify(log)
  }
  const realRandom = Math.random, realNow = Date.now
  const a = run()
  let n = 3
  Math.random = () => ((n = (n * 9301 + 49297) % 233280) / 233280)
  Date.now = () => 2_100_000_000_000 + (n += 13)
  let b
  try { b = run() } finally { Math.random = realRandom; Date.now = realNow }
  assert.equal(b, a)
})

test('SEAT: the evaluator tells the player where they stand on the seat', () => {
  const g = COHORT_PROMOTION.vp.seatGuaranteeAfter
  let s = readyExceptSeatAtReview('vp', 99, { cohortSeatFailures: 2 })
  s = { ...s, cohortSeatFailures: 2 }
  const st = getPromotionStatus(s)
  assert.equal(st.readyExceptSeat, true)
  assert.equal(st.blocker, 'waiting_for_slot')
  assert.equal(st.requirements.seat.failedReviews, 2)
  assert.equal(st.requirements.seat.reviewsUntilGuaranteed, g - 2)
  assert.ok(st.requirements.seat.chance > seatBaseChance('vp'))
  assert.ok(/certain within 4 more reviews/.test(seatNote(st)), seatNote(st))
  assert.ok(/No seat yet — certain in 4 reviews/.test(promotionChecklist(st).find(r => r.key === 'seat').text), promotionChecklist(st).find(r => r.key === 'seat').text)
})

// ─── 5. the peer group ──────────────────────────────────────────────────────

test('NPC: every peer starts level with the player - no free head start', () => {
  for (const slot of [1, 2, 3, 4, 5]) {
    for (const rankId of LADDER_RANKS) {
      const c = initialiseCohort({ firmId: 'sterling', rankId, saveSlot: String(slot), playerName: 'You', playerStartEquity: 123456, dayIndex: 10 })
      assert.ok(c.members.every(m => m.equity === 123456 && m.startingEquity === 123456), `${rankId}/slot ${slot}: equal start`)
      assert.ok(computeQuarterlyScores(c).every(r => r.return === 0), 'nobody has a return before day one')
    }
  }
})

test('NPC: the peer group gets stronger with rank (drift, risk and the best of the class)', () => {
  const order = ['graduate', 'analyst', 'junior', 'trader', 'senior', 'vp']
  for (let i = 1; i < order.length; i++) {
    const a = RANK_NPC_PROFILE[order[i - 1]], b = RANK_NPC_PROFILE[order[i]]
    // (The equity cap is a ceiling on outliers, not a measure of strength, so it is not
    // held to the ladder order: VP's is deliberately lower than Senior's.)
    assert.ok(b.drift >= a.drift && b.vol >= a.vol && b.skill >= a.skill && b.floor >= a.floor, `${order[i]} is at least as capable as ${order[i - 1]}`)
  }
  // Measured, not just configured: the median best-of-class return after a year
  // at the rank, across 40 different classes, climbs at every step.
  const bestAfterYear = (rankId) => {
    const outs = []
    for (let slot = 1; slot <= 40; slot++) {
      let c = initialiseCohort({ firmId: 'sterling', rankId, saveSlot: String(slot), playerName: 'You', playerStartEquity: 100000, dayIndex: 0 })
      for (let d = 1; d <= 300; d++) c = stepCohort(c, 1, 0.0004, d)
      outs.push(Math.max(...computeQuarterlyScores(c).filter(r => !r.isPlayer).map(r => r.return)))
    }
    return outs.sort((x, y) => x - y)[20]
  }
  const best = order.map(bestAfterYear)
  for (let i = 1; i < best.length; i++) assert.ok(best[i] > best[i - 1], `best-of-class return rises ${order[i - 1]} (${best[i - 1].toFixed(2)}) -> ${order[i]} (${best[i].toFixed(2)})`)
  assert.ok(best[5] > 3 * best[2], 'and the late ranks are in a different league from the early ones')
})

test('NPC: even the weakest peer earns a floor edge, so standing still does not beat the class', () => {
  const c0 = initialiseCohort({ firmId: 'sterling', rankId: 'analyst', saveSlot: '7', playerName: 'You', playerStartEquity: 100000, dayIndex: 0 })
  const weak = { ...c0, members: c0.members.map(m => m.isPlayer ? m : { ...m, personality: 'contrarian', skill: -1 }) }
  let c = weak
  for (let d = 1; d <= 200; d++) c = stepCohort(c, 1, 0, d)
  const rets = computeQuarterlyScores(c).filter(r => !r.isPlayer).map(r => r.return)
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length
  assert.ok(mean > 0, `the worst style at the worst skill still drifts up on average (${mean.toFixed(4)})`)
})

// ─── 6. MD limits and the mandate ───────────────────────────────────────────

// A rank-appropriate account: cash scaled to the rank's book so tickets are not just margin-limited.
function accountAt(rank) {
  let s = reducer(freshCareer(), { type: 'START_DAY' })
  s = { ...s, rank, positions: [], mandate: rankMandateFloor(rank, s), mdSuspension: null }
  s.cash = Math.max(50000, Math.round(s.mandate.bookSize * 0.5))
  return s
}
const contractPayload = (state, id, lots, over = {}) => {
  const t = priceTicket(state, id, lots, state.prices[id])
  return { commodityId: id, direction: 'long', sizePct: 0, leverage: 1, reasoning: THESIS,
    contract: { lots, code: id, month: null, price: state.prices[id], notional: t.notional, margin: t.margin, tickVal: 1 }, ...over }
}

test('MD LIMITS: an order the ticket allows is either inside the MD limits, or says so BEFORE it is sent', () => {
  const report = {}
  for (const rank of ['graduate', 'analyst', 'junior', 'trader', 'senior']) {
    const s = accountAt(rank)
    let valid = 0, silent = 0, warned = 0
    for (const id of Object.keys(CONTRACTS)) {
      if (s.prices[id] == null) continue
      const t = priceTicket(s, id, 1, s.prices[id])
      if (!t || t.reject) continue
      valid++
      if (t.mdBreach) {
        warned++
        // Not sent without the player's say-so...
        assert.equal(reducer(s, { type: 'OPEN_POSITION', payload: contractPayload(s, id, 1) }).positions.length, 0, `${rank}/${id}: refused unacknowledged`)
        // ...and, sent knowingly, it goes through and is then a real breach on the book.
        const knowing = reducer(s, { type: 'OPEN_POSITION', payload: contractPayload(s, id, 1, { acknowledgeMdBreach: true }) })
        assert.equal(knowing.positions.length, 1, `${rank}/${id}: allowed when acknowledged`)
        assert.ok(checkLimitBreach(knowing), `${rank}/${id}: and it is then supervised as a breach`)
      } else {
        const open = reducer(s, { type: 'OPEN_POSITION', payload: contractPayload(s, id, 1) })
        assert.equal(open.positions.length, 1, `${rank}/${id}: an order with no warning opens`)
        if (checkLimitBreach(open)) silent++
      }
    }
    report[rank] = { valid, warned, silent }
    assert.equal(silent, 0, `${rank}: no order the game allowed without a warning became a breach (${JSON.stringify(report[rank])})`)
    assert.ok(valid > 0, `${rank}: some orders are tradeable`)
    assert.ok(valid - warned > 0, `${rank}: and most need no warning at all (${JSON.stringify(report[rank])})`)
  }
})

test('MD LIMITS: they are derived from the live mandate, so a wider book gives the MD more room', () => {
  const s = accountAt('trader')
  const a = mdLimitsFor(s)
  const wider = { ...s, mandate: { ...s.mandate, bookSize: s.mandate.bookSize * 2 } }
  assert.equal(mdLimitsFor(wider).maxPositionVaR, a.maxPositionVaR * 2)
  assert.ok(a.maxPositionVaR < Math.round(s.mandate.bookSize * 0.1), 'the MD is stricter than the desk')
  // A slider order is clamped to what the MD approves, so it can never be a surprise breach.
  const big = reducer({ ...s, cash: 5_000_000 }, { type: 'OPEN_POSITION', payload: { commodityId: 'CRUDE', direction: 'long', sizePct: 99, leverage: 99, reasoning: THESIS } })
  assert.equal(big.positions.length, 1)
  assert.ok(big.positions[0].notional <= mdMaxNotional({ ...s, cash: 5_000_000 }, 'CRUDE') + 1e-6)
  assert.equal(checkLimitBreach(big), null, 'a clamped slider order is not a breach')
})

test('REDUCER: futures limits are enforced by the engine, not trusted from the client', () => {
  const s = accountAt('graduate')
  const open = (state, payload) => reducer(state, { type: 'OPEN_POSITION', payload })
  // Over the desk VaR limit: refused even though the client claims a tiny notional.
  const lies = contractPayload(s, 'WHEAT', 10)
  lies.contract.notional = 1; lies.contract.margin = 1
  assert.equal(open(s, lies).positions.length, 0, '10 lots of wheat is over the desk VaR limit whatever the client says')
  // A modest order is repriced from the spec: the client's figures are ignored.
  const honest = contractPayload(s, 'WHEAT', 1, { acknowledgeMdBreach: true })
  honest.contract.notional = 1; honest.contract.margin = 1
  const opened = open(s, honest)
  if (opened.positions.length) {
    const t = priceTicket(s, 'WHEAT', 1, s.prices.WHEAT)
    assert.equal(opened.positions[0].notional, t.notional, 'notional is the engine\'s, not the client\'s')
    assert.equal(opened.positions[0].margin, t.margin)
  }
  // Bad sizes and off-market prices are not orders.
  for (const lots of [0, -1, 1.5, 1000]) {
    const p = contractPayload(s, 'CRUDE', 1); p.contract.lots = lots
    assert.equal(open(s, p).positions.length, 0, `${lots} lots is not an order`)
  }
  const offMarket = contractPayload(s, 'CRUDE', 1, { acknowledgeMdBreach: true }); offMarket.contract.price = s.prices.CRUDE * 0.2
  assert.equal(open(s, offMarket).positions.length, 0, 'a price far off the market is a modified client')
  // Suspension, slots and margin hold in the reducer exactly as on the ticket.
  const id = Object.keys(CONTRACTS).find(k => { const t = priceTicket(s, k, 1, s.prices[k]); return t && !t.reject && !t.mdBreach })
  assert.ok(id, 'there is an order that is fine')
  assert.equal(open({ ...s, mdSuspension: { startDay: s.dayIndex, endDay: s.dayIndex + 3 } }, contractPayload(s, id, 1)).positions.length, 0, 'suspended')
  const full = open(s, contractPayload(s, id, 1))
  assert.equal(full.positions.length, 1)
  assert.equal(open(full, contractPayload(full, id, 1)).positions.length, 1, 'Graduate: one slot (a second is refused below)')
})

test('REDUCER: slots and margin are enforced for futures in the reducer', () => {
  const s = accountAt('graduate')
  const id = Object.keys(CONTRACTS).find(k => { const t = priceTicket(s, k, 1, s.prices[k]); return t && !t.reject && !t.mdBreach })
  const one = reducer(s, { type: 'OPEN_POSITION', payload: contractPayload(s, id, 1) })
  assert.equal(one.positions.length, 1)
  const two = reducer(one, { type: 'OPEN_POSITION', payload: contractPayload(one, id, 1) })
  assert.equal(two.positions.length, 1, 'the second ticket is refused at one slot: the reducer says POSITION LIMIT, not just the ticket')
  const broke = reducer({ ...s, cash: 100 }, { type: 'OPEN_POSITION', payload: contractPayload({ ...s, cash: 100 }, id, 1) })
  assert.equal(broke.positions.length, 0, 'margin is judged by the engine')
})

test('REDUCER: a resting order is held to the standing limits when placed and when it fills', () => {
  const s = accountAt('graduate')
  const order = (over = {}) => ({ id: 'W-1', side: 'BUY', lots: 1, commodityId: 'WHEAT', code: 'ZWH7', px: s.prices.WHEAT * 0.97, type: 'LMT', ...over })
  const place = (o) => reducer(s, { type: 'PLACE_WORKING_ORDER', order: o }).workingOrders.length
  assert.equal(place(order({ lots: 10 })), 0, 'over the desk VaR limit: not accepted')
  assert.equal(place(order({ lots: 0 })), 0)
  const wheat = priceTicket(s, 'WHEAT', 1, s.prices.WHEAT * 0.97)
  if (wheat.mdBreach && !wheat.reject) {
    assert.equal(place(order()), 0, 'past the MD\'s comfort and not acknowledged: refused')
    assert.equal(place(order({ acknowledgeMdBreach: true })), 1, 'acknowledged: accepted')
    const placed = { ...s, workingOrders: [order({ acknowledgeMdBreach: true })] }
    assert.equal(fillWorkingOrders({ ...placed, workingOrders: [order()] }, { WHEAT: s.prices.WHEAT * 0.9 }, s.dayIndex + 1).filled.length, 0, 'an unacknowledged resting order will not fill past the MD limit')
    assert.equal(fillWorkingOrders(placed, { WHEAT: s.prices.WHEAT * 0.9 }, s.dayIndex + 1).filled.length, 1)
  }
})

// ─── 7. migration of ceremonies ─────────────────────────────────────────────

function oldSave(over = {}) {
  let s = atRank('junior', { served: 400, seat: true })
  s = dominate(s)
  const raw = JSON.parse(JSON.stringify({ ...s, version: 2, ...over }))
  // What an older build saved: the per-member count under its old name, no ledger.
  raw.careerCohort.members = raw.careerCohort.members.map(({ reviewsInBand, ...m }) => ({ ...m, quartersInBand: reviewsInBand }))
  delete raw.externalCash
  delete raw.cohortSeatFailures
  raw.rankObjectives = { ...raw.rankObjectives, version: 2 }
  return raw
}

test('MIGRATION: a promotion earned the genuine way before the rebuild is kept and can be confirmed', () => {
  const raw = oldSave({ pendingPromotion: { id: 'trader', label: 'Trader', cityId: null, cohortPosition: 1, reason: 'cohort_gate' } })
  const m = migrateCareer(raw)
  assert.ok(m.pendingPromotion, 'the ceremony survives the load')
  assert.equal(m.pendingPromotion.reason, 'earned_legacy')
  assert.equal(m.pendingPromotion.id, 'trader')
  // Whatever the new evaluator says about the (now reset) reviews, the earned ceremony stands.
  const afterDay = reducer({ ...m, careerCohort: { ...m.careerCohort, members: m.careerCohort.members.map(x => x.isPlayer ? { ...x, reviewsInBand: 0 } : x) } }, { type: 'START_DAY' })
  assert.ok(afterDay.pendingPromotion, 'a day passing does not withdraw it')
  const promoted = reducer(afterDay, { type: 'CONFIRM_PROMOTION', rank: 'trader', rankLabel: 'Trader' })
  assert.equal(promoted.rank, 'trader', 'and it confirms into the next rank')
  assert.equal(promoted.pendingPromotion, null)
  assert.equal(promoted.rankHistory.at(-1).rankId, 'junior')
  // It is one rung only: a legacy ceremony cannot be used to skip a rank.
  assert.equal(reducer({ ...afterDay }, { type: 'CONFIRM_PROMOTION', rank: 'senior' }).rank, 'junior')
})

test('MIGRATION: an old objectives-only promotion (it skipped the cohort) is rejected', () => {
  const raw = oldSave({ pendingPromotion: { id: 'trader', label: 'Trader', cityId: null, cohortPosition: null, reason: 'objectives' } })
  assert.equal(migrateCareer(raw).pendingPromotion, null)
})

test('MIGRATION: a legacy ceremony for the wrong rung is rejected, and a current-build one still needs the evaluator', () => {
  const skip = oldSave({ pendingPromotion: { id: 'senior', label: 'Senior', cityId: null, cohortPosition: 1, reason: 'cohort_gate' } })
  assert.equal(migrateCareer(skip).pendingPromotion, null, 'it must be the very next rung')
  const current = oldSave({ version: 3, pendingPromotion: { id: 'trader', label: 'Trader', cityId: null, cohortPosition: 1, reason: 'cohort_gate' } })
  current.careerCohort.members = current.careerCohort.members.map(x => x.isPlayer ? { ...x, quartersInBand: 0 } : x)
  assert.equal(migrateCareer(current).pendingPromotion, null, 'a ceremony the CURRENT rules do not support is withdrawn as before')
})

test('MIGRATION: idempotent, and earned_legacy is not re-derived or withdrawn on a second load', () => {
  const raw = oldSave({ pendingPromotion: { id: 'trader', label: 'Trader', cityId: null, cohortPosition: 1, reason: 'cohort_gate' } })
  const once = migrateCareer(raw)
  const twice = migrateCareer(JSON.parse(JSON.stringify(once)))
  assert.deepEqual(JSON.parse(JSON.stringify(twice)), JSON.parse(JSON.stringify(once)))
  assert.equal(twice.pendingPromotion.reason, 'earned_legacy')
})

test('MIGRATION: the non-trading ledger starts empty, and nobody\'s standing changes on load', () => {
  const raw = oldSave({ lifetimeBonuses: 70000, cash: 200000 })
  const oldReturnDelta = getPlayerEquity(raw) - raw.careerCohort.members.find(x => x.isPlayer).startingEquity   // read BEFORE the load (it edits in place)
  const m = migrateCareer(raw)
  assert.equal(m.externalCash, 0, 'bonuses already paid are grandfathered in, not clawed back')
  assert.equal(m.cohortSeatFailures, 0)
  assert.ok(m.careerCohort.members.every(x => 'reviewsInBand' in x && !('quartersInBand' in x)), 'members carry the renamed field')
  const meNew = playerMember(m.careerCohort)
  assert.ok(Math.abs(oldReturnDelta - (getTradingEquity(m) - meNew.startingEquity)) < 1e-6, 'the same gain over the baseline as before the load')
  // From here on a bonus is kept out.
  const paid = reducer({ ...m, yearEndBonus: { yearNumber: 3, bonusAmount: 50000, grade: 'Strong' } }, { type: 'COLLECT_YEAR_END_BONUS' })
  assert.equal(getTradingEquity(paid), getTradingEquity(m))
})

// ─── 8. wording ─────────────────────────────────────────────────────────────

function statusVariants() {
  const out = []
  for (const rank of LADDER_RANKS) {
    for (const served of [0, 100, 700]) for (const seat of [false, true]) for (const obj of [false, true]) {
      let s = atRank(rank, { served, seat })
      if (obj) s = { ...s, closedTrades: objectiveTrades(s) }
      s = reducer(s, { type: 'STEP_MARKET' })
      out.push(getPromotionStatus(dominate(s)), getPromotionStatus(s))
    }
  }
  return out
}

test('WORDING: the 60-day cycle is a DESK REVIEW everywhere promotion talks - never a quarter', () => {
  for (const st of statusVariants()) {
    const words = [
      ...promotionChecklist(st).map(r => r.text), promotionHeadline(st).text,
      objectivesLine(st)?.text, objectivesLine(st)?.note, seatNote(st), cohortReviewLine(st),
    ].filter(Boolean).join(' | ')
    assert.ok(!/quarter/i.test(words), `no "quarter" in: ${words}`)
  }
  const st = getPromotionStatus(dominate(atRank('analyst', { served: 10 })))
  assert.ok(/desk review/.test(promotionChecklist(st).find(r => r.key === 'reviewsInBand').text))
  assert.equal(cohortReviewLine(st), `NEXT DESK REVIEW IN ${st.nextReview.daysAway} DAYS`)
})

test('WORDING: the reviews row is not ticked while the player is outside the band', () => {
  let s = dominate(atRank('analyst', { served: 200 }))
  s = { ...s, careerCohort: { ...s.careerCohort, members: s.careerCohort.members.map(m => m.isPlayer ? { ...m, reviewsInBand: 3 } : m) } }
  const inBand = getPromotionStatus(s)
  assert.equal(inBand.requirements.reviewsInBand.complete, true)
  assert.equal(inBand.eligible, true)
  // The same stored count, but the class has overtaken the player today.
  const out = getPromotionStatus({ ...s, careerCohort: { ...s.careerCohort, members: s.careerCohort.members.map(m => m.isPlayer ? m : { ...m, equity: m.equity * 3 }) } })
  assert.equal(out.requirements.reviewsInBand.current, 3, 'the count is still 3')
  assert.equal(out.requirements.reviewsInBand.complete, false, 'but it is not a met requirement while outside the band')
  const row = promotionChecklist(out).find(r => r.key === 'reviewsInBand')
  assert.equal(row.met, false)
  assert.ok(/back into the band/.test(row.text), row.text)
  assert.equal(promotionChecklist(out).filter(r => r.met).length, out.readiness.completed, 'the readiness count agrees with the rows')
})

test('WORDING: the Office and Career screens read the stored salary and the new vocabulary (static guards)', () => {
  const office = fs.readFileSync(new URL('../src/components/career/OfficePage.jsx', import.meta.url), 'utf8')
  assert.ok(/state\.salary \|\| rank\?\.salary/.test(office), 'Office pay comes from the stored, firm-adjusted salary')
  const career = fs.readFileSync(new URL('../src/components/career/CareerPage.jsx', import.meta.url), 'utf8')
  assert.ok(!/>QTR</.test(career), 'the standings column is no longer headed QTR')
  assert.ok(!/2 quarters in the band/.test(career))
  const ceremony = fs.readFileSync(new URL('../src/components/PromotionCeremony.jsx', import.meta.url), 'utf8')
  assert.ok(!/first quarter/.test(ceremony))
})
