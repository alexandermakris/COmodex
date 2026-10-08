// promotionLadder.test.js — the whole ladder, driven through the real reducer.
//
// promotionTruth.test.js pins the evaluator with hand-built states. This file
// proves the rest of the system keeps its word, by playing a career: real
// OPEN/CLOSE_POSITION with written theses, real day steps (events, STEP_MARKET,
// START_DAY), real cohort reviews, real seat rolls, real CONFIRM_PROMOTION.
//
// One thing is stood in for, and only one: OUTPERFORMING THE COHORT. Beating
// seeded peers through market luck is not something a test can steer, so the
// harness credits the player's cash as if it were trading profit (a direct cash
// change that does NOT go on the non-trading ledger) whenever they would
// otherwise fall out of the promotion band near a review. A year-end bonus can
// no longer do this job - that is the point of the accounting fix, and it has
// its own tests in ladderEconomy.test.js.
// Everything the ladder measures that is NOT "did you out-trade the class" -
// objectives, tenure, review periods, the seat, the transition - runs for real.
// The thesis trades use a look-ahead on the same deterministic reducer so they
// win; that is the test choosing good trades, not the game fixing the result.

import test from 'node:test'
import assert from 'node:assert/strict'
import { loadStore, closeStore, deterministicNewCareer } from '../scripts/testHelpers/loadStore.mjs'
import { scheduledEventsForToday, rollShock, eventRngFor } from '../src/engine/dayResolve.js'
import { getPromotionStatus, COHORT_PROMOTION } from '../src/engine/cohortPromotion.js'
import { COHORT_REVIEW_DAYS, playerReviewsInBand, playerMember } from '../src/engine/careerCohort.js'
import { getMandate, promoteMandate, rankMandateFloor } from '../src/engine/mandate.js'
import { getTradingEquity } from '../src/engine/pnl.js'
import { tradesAtCurrentRank, summariseTrades } from '../src/engine/rankScope.js'
import { RANK_IDS, RANKS } from '../src/engine/ranks.js'
import { RANK_OBJECTIVES, OBJECTIVES_VERSION } from '../src/engine/dayStep/progressionStep.js'
import { priceTicket } from '../src/engine/terminal.js'
import {
  promotionChecklist, promotionHeadline,
} from '../src/components/career/promotionView.js'

const { newCareer, reducer, migrateCareer } = await loadStore()
test.after(closeStore)

const THESIS = 'Inventories should draw on refinery demand through the next print, supporting the barrel.'

function freshCareer(over = {}) {
  const s = deterministicNewCareer(newCareer, { name: 'Climber', identity: 'disciplined', slot: null, seedId: 'baseline' })
  return { ...s, ...over }
}

// One real game day, exactly as the Advance runner does it.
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

// Standing in for out-trading the class (see header): trading profit.
function outperform(st) {
  // Enough trading profit to finish ahead of the best of the class (and ahead of
  // where the player started) - however strong that class is at this rank.
  const best = Math.max(...st.careerCohort.members.filter(m => !m.isPlayer).map(m => m.equity))
  const start = playerMember(st.careerCohort).startingEquity
  const target = Math.max(best, start) * 1.05
  const gap = target - getTradingEquity(st)
  return gap > 0 ? { ...st, cash: st.cash + gap } : st
}

// A good trade, on the real machinery: look ahead on the deterministic reducer
// to pick the winning side, then open it with a written thesis.
function openWinner(st, hold) {
  const ahead = advance(st, hold)
  const dir = ahead.prices.CRUDE >= st.prices.CRUDE ? 'long' : 'short'
  const next = reducer(st, { type: 'OPEN_POSITION', payload: {
    commodityId: 'CRUDE', direction: dir, sizePct: 5, leverage: 1, reasoning: THESIS,
  } })
  return { state: next, opened: next.positions.length > st.positions.length ? next.positions.at(-1) : null }
}

// Play: keep a thesis-trade cycle going while objectives are open, and keep the
// player inside the band near each review. `until` decides when to stop.
function play(st, until, { maxDays = 9000, trade = true, keepInBand = true } = {}) {
  const HOLD = 6
  let held = null
  for (let d = 0; d < maxDays && !until(st); d++) {
    const status = getPromotionStatus(st)
    if (keepInBand && status.requirements && !status.requirements.cohortBand.complete
      && status.nextReview && status.nextReview.daysAway <= 2) st = outperform(st)
    if (trade && !held && !(st.rankObjectives?.promotionUnlocked) && st.positions.length < getMandate(st).maxPositions) {
      const r = openWinner(st, HOLD)
      st = r.state
      if (r.opened) held = { id: r.opened.id, day: st.dayIndex }
    }
    st = oneDay(st)
    if (held && st.dayIndex - held.day >= HOLD) {
      if (st.positions.some(p => p.id === held.id)) st = reducer(st, { type: 'CLOSE_POSITION', id: held.id })
      held = null
    }
  }
  return st
}

const confirm = (st) => reducer(st, { type: 'CONFIRM_PROMOTION', rank: st.pendingPromotion.id, rankLabel: st.pendingPromotion.label })

// ─── A. rank isolation ──────────────────────────────────────────────────────

test('A. RANK ISOLATION: the Graduate\'s work cannot pre-complete the Analyst\'s objectives', () => {
  let s = reducer(freshCareer(), { type: 'START_DAY' })

  // Do the Graduate programme's objectives for real.
  s = play(s, st => st.rankObjectives?.promotionUnlocked === true)
  assert.equal(s.rank, 'graduate')
  assert.equal(s.rankObjectives.rank, 'graduate')
  assert.equal(s.rankObjectives.promotionUnlocked, true, 'every Graduate objective is complete')
  const gradThesis = s.rankObjectives.objectives.find(o => o.type === 'thesis_count').current
  assert.ok(gradThesis >= 5)

  // A position still open as the promotion lands: it is Graduate work.
  const straddle = reducer(s, { type: 'OPEN_POSITION', payload: { commodityId: 'CRUDE', direction: 'long', sizePct: 3, leverage: 1, reasoning: THESIS } })
  assert.equal(straddle.positions.at(-1).openedAtRankId, 'graduate', 'positions are stamped with the rank they were opened at')
  const straddleId = straddle.positions.at(-1).id
  s = play(straddle, st => !!st.pendingPromotion, { trade: false })
  assert.ok(s.pendingPromotion, 'the ceremony arrives')
  s = confirm(s)

  // The new rank starts from nothing.
  assert.equal(s.rank, 'analyst')
  assert.equal(s.rankObjectives.rank, 'analyst')
  assert.equal(s.rankObjectives.promotionUnlocked, false)
  for (const o of s.rankObjectives.objectives) assert.equal(o.done, false, `analyst objective "${o.id}" starts unmet (zero work done - the clean streak starts at the new rank too)`)
  const analystThesis = (st) => st.rankObjectives.objectives.find(o => o.type === 'thesis_count').current
  assert.equal(analystThesis(s), 0)
  assert.equal(tradesAtCurrentRank(s).length, 0)

  // Closing the straddling trade at Analyst does not make it Analyst work...
  s = reducer(s, { type: 'CLOSE_POSITION', id: straddleId })
  const closed = s.closedTrades.at(-1)
  assert.equal(closed.openedAtRankId, 'graduate', 'the stamp survives onto the closed record')
  assert.equal(tradesAtCurrentRank(s).length, 0)
  s = reducer(s, { type: 'STEP_MARKET' })
  assert.equal(analystThesis(s), 0, 'a Graduate trade closed in the Analyst seat still counts for nothing')

  // ...and lifetime history is intact and separate from this rank's.
  const lifetime = summariseTrades(s.closedTrades)
  assert.ok(lifetime.closed >= gradThesis + 1, 'the lifetime ledger keeps every trade')
  assert.equal(summariseTrades(tradesAtCurrentRank(s)).closed, 0, 'while this rank\'s record is empty')

  // Real Analyst work counts, and only that.
  s = play(s, st => st.rankObjectives?.promotionUnlocked === true)
  assert.equal(s.rank, 'analyst')
  const scoped = analystThesis(s)
  assert.equal(scoped, summariseTrades(tradesAtCurrentRank(s)).thesisCount)
  assert.ok(scoped >= 8)
  assert.ok(scoped < summariseTrades(s.closedTrades).thesisCount, 'objectives count this rank\'s trades, not the lifetime total')
})

test('A. legacy trades with no stamp are placed by the day they were opened', () => {
  const s = { rank: 'analyst', lastPromotionDay: 500, closedTrades: [
    { openedDay: 480, exitDay: 520, pnl: 10, reasoning: THESIS },          // opened as a Graduate, closed after promotion
    { openedDay: 510, exitDay: 530, pnl: 10, reasoning: THESIS },          // opened in the seat
    { openedAtRankId: 'graduate', openedDay: 600, exitDay: 610, pnl: 1 },  // an explicit stamp wins over the day
  ] }
  assert.equal(tradesAtCurrentRank(s).length, 1)
  assert.equal(tradesAtCurrentRank(s)[0].openedDay, 510)
})

// ─── B/C (store level). the accelerant cannot short-circuit a real career ───

test('B. completing every objective early still leaves a real career waiting on the cohort process', () => {
  let s = reducer(freshCareer(), { type: 'START_DAY' })
  s = play(s, st => st.rankObjectives?.promotionUnlocked === true, { keepInBand: false })
  const status = getPromotionStatus(s)
  assert.equal(status.objectives.complete, true)
  assert.equal(status.requirements.tenure.accelerated, true)
  assert.ok(status.requirements.tenure.daysRequired < COHORT_PROMOTION.graduate.minTenureDays + 1)
  assert.equal(status.requirements.reviewsInBand.complete, false, 'no review has been held yet')
  assert.equal(status.eligible, false, 'objectives alone promote nobody')
  assert.equal(s.pendingPromotion, null)
  assert.equal(status.blocker === 'tenure' || status.blocker === 'cohort_band' || status.blocker === 'reviews_in_band', true)
})

// ─── E. quarters in band ────────────────────────────────────────────────────

test('E. DESK REVIEWS IN BAND: +1 in the band, back to 0 outside it, and 0 -> 1 again on re-entry - one field, one writer', () => {
  let s = reducer(freshCareer(), { type: 'START_DAY' })
  const startEq = playerMember(s.careerCohort).startingEquity
  assert.equal(s.careerCohort.reviewsHeld, 0)
  assert.equal(playerReviewsInBand(s.careerCohort), 0, 'a brand-new cohort has served no desk reviews (no day-one grant)')
  s = oneDay(s)
  assert.equal(s.careerCohort.reviewsHeld, 0, 'no review on the day after the cohort forms')

  const reviewed = (st) => st.careerCohort.reviewsHeld
  const toNextReview = (st) => { const n = reviewed(st) + 1; while (reviewed(st) < n) st = oneDay(st); return st }
  // Absolute levels, so each period starts from a known standing whatever the
  // last one did: well clear of every peer, or well below the worst of them.
  const top = (st) => ({ ...st, cash: startEq * 1.8 })
  const bottom = (st) => ({ ...st, cash: startEq * 0.3 })
  const need = COHORT_PROMOTION.graduate.consecutiveReviews     // 2

  s = toNextReview(top(s))
  assert.equal(playerReviewsInBand(s.careerCohort), 1, 'in the band at a review: 0 -> 1')
  assert.equal(s.cohortQuartersInBand, undefined, 'there is no second copy of the counter on the state')
  assert.equal(s.pendingPromotion, null, `one review is not ${need}: the Graduate is not yet due`)
  assert.equal(getPromotionStatus(s).requirements.reviewsInBand.complete, false)

  s = toNextReview(bottom(s))
  assert.equal(playerReviewsInBand(s.careerCohort), 0, 'out of the band at a review: back to 0 (consecutive)')
  assert.equal(getPromotionStatus(s).eligible, false)

  s = toNextReview(top(s))
  assert.equal(playerReviewsInBand(s.careerCohort), 1, 'back in: 0 -> 1 again')
  s = toNextReview(s)
  assert.equal(playerReviewsInBand(s.careerCohort), 2, 'and consecutive desk reviews accumulate')
  assert.ok(s.pendingPromotion, 'with the reviews, the tenure and the band, the Graduate is due the same tick')
  assert.equal(getPromotionStatus(s).eligible, true)

  // The standings table and the gate read the same number.
  const shown = s.careerCohort.members.find(m => m.isPlayer).reviewsInBand
  assert.equal(shown, getPromotionStatus(s).requirements.reviewsInBand.current)
})

// ─── F. cohort lifecycle ────────────────────────────────────────────────────

test('F. COHORT: rebuilt on promotion for the new rank, current firm and current scale', () => {
  let s = reducer(freshCareer(), { type: 'START_DAY' })
  const gradPeers = s.careerCohort.members.filter(m => !m.isPlayer).map(m => m.name).sort().join()
  s = play(s, st => !!st.pendingPromotion)
  s = outperform(s)                                            // a career that has grown well past day-one $50k
  const equityNow = getTradingEquity(s)
  s = confirm(s)

  const c = s.careerCohort
  assert.equal(c.rankId, 'analyst')
  assert.equal(c.firmId, s.firmId)
  assert.notEqual(c.members.filter(m => !m.isPlayer).map(m => m.name).sort().join(), gradPeers, 'a new peer group')
  assert.ok(c.members.every(m => m.reviewsInBand === 0), 'nobody has served a desk review in the new class')
  const me = playerMember(c)
  assert.equal(me.startingEquity, equityNow, `the class is formed at the player\'s current trading equity (${Math.round(me.startingEquity)}), not day-one $50k`)
  assert.ok(me.startingEquity > 50000)
  for (const m of c.members.filter(x => !x.isPlayer)) {
    assert.equal(m.equity, me.startingEquity, 'every peer starts level with the player: no free head start')
  }
  assert.equal(c.createdDay, s.dayIndex)
  assert.equal(c.lastReviewDay, s.dayIndex)
  assert.equal(getPromotionStatus(s).nextReview.daysAway, COHORT_REVIEW_DAYS)
  assert.equal(s.cohortSlotOpen, false)
  assert.equal(s.cohortQuartersAtBottom, 0)
  assert.ok(equityNow > 50000)

  // No review on day one of the new rank, and the competition stays live.
  const after = oneDay(s)
  assert.equal(after.careerCohort.reviewsHeld, 0)
  assert.equal(getPromotionStatus(after).requirements.reviewsInBand.current, 0)
})

test('F. COHORT: a cohort left over from another rank is rebuilt rather than used', () => {
  let s = reducer(freshCareer(), { type: 'START_DAY' })
  s = { ...s, rank: 'trader', lastPromotionDay: s.dayIndex - 500 }   // a save whose class is still the graduate one
  assert.equal(getPromotionStatus(s).blocker, 'no_cohort', 'the stale class promotes nobody')
  s = oneDay(s)
  assert.equal(s.careerCohort.rankId, 'trader', 'the next day forms the right class')
  assert.notEqual(getPromotionStatus(s).blocker, 'no_cohort')
})

// ─── G. real equity in the standings (store level) ──────────────────────────

test('G. the daily sync puts real equity - cash plus open P&L - into the stored cohort', () => {
  let s = reducer(freshCareer(), { type: 'START_DAY' })
  s = reducer(s, { type: 'OPEN_POSITION', payload: { commodityId: 'CRUDE', direction: 'long', sizePct: 8, leverage: 1, reasoning: THESIS } })
  const p = s.positions[0]
  s = { ...s, prices: { ...s.prices, CRUDE: p.entryPrice * 1.05 } }
  const unrealised = (1.05 - 1) * p.notional
  const synced = reducer(s, { type: 'START_DAY' })
  const eq = synced.careerCohort.members.find(m => m.isPlayer).equity
  assert.ok(Math.abs(eq - (s.cash + unrealised)) < 0.01, 'stored player equity = cash + open P&L')
  assert.ok(eq > s.cash, 'and is not just cash')
})

// ─── H. sleeve preservation ─────────────────────────────────────────────────

test('H. PROMOTION NEVER CONFISCATES EARNED AUTHORITY (the mandate merge, on the real table)', () => {
  const base = { firmId: 'hartwell', runState: {} }                       // hartwell: book multiplier 1.0
  const floorTrader = rankMandateFloor('trader', base).bookSize           // Junior -> Trader floor
  assert.equal(floorTrader, 500000)
  // Earned MORE than the next floor: it is kept.
  const earned = promoteMandate({ ...base, rank: 'junior', mandate: { bookSize: 650000, maxPositions: 2, maxSizePct: 20, maxLeverage: 1, optionsEnabled: false } }, 'trader')
  assert.equal(earned.bookSize, 650000)
  // Earned LESS than the next floor: raised to it.
  const raised = promoteMandate({ ...base, rank: 'junior', mandate: { bookSize: 400000, maxPositions: 2, maxSizePct: 20, maxLeverage: 1, optionsEnabled: false } }, 'trader')
  assert.equal(raised.bookSize, 500000)
  // The other limits take the new rank's floor, and nothing is ever lowered.
  assert.equal(raised.maxPositions, 3)
  assert.equal(raised.maxLeverage, 1.5)
  const wide = promoteMandate({ ...base, rank: 'junior', mandate: { bookSize: 400000, maxPositions: 9, maxSizePct: 20, maxLeverage: 1, optionsEnabled: true } }, 'trader')
  assert.equal(wide.maxPositions, 9, 'authority granted above the floor survives')
  assert.equal(wide.optionsEnabled, true)
})

test('H. through the real flow: a quarterly WIDENED survives the promotion', () => {
  let s = reducer(freshCareer(), { type: 'START_DAY' })
  s = play(s, st => !!st.pendingPromotion)
  const before = getMandate(s).bookSize
  s = reducer(s, { type: 'QUARTER_ACK', boundary: s.dayIndex, grade: 'WIDENED', sleeveDelta: 200000 })
  assert.equal(getMandate(s).bookSize, before + 200000, 'the review widens the live mandate')
  const floor = rankMandateFloor('analyst', s).bookSize
  s = confirm(s)
  assert.equal(s.rank, 'analyst')
  assert.equal(getMandate(s).bookSize, before + 200000, 'promotion keeps what the review gave')
  assert.ok(getMandate(s).bookSize > floor)
  assert.equal(s.bookSize, undefined, 'the book lives in the mandate; there is no second copy')
})

test('H. through the real flow: below the floor, promotion raises the book to it', () => {
  let s = reducer(freshCareer(), { type: 'START_DAY' })
  s = play(s, st => !!st.pendingPromotion)
  const floor = rankMandateFloor('analyst', s).bookSize
  assert.ok(getMandate(s).bookSize < floor, 'a fresh Graduate book is below the Analyst floor')
  s = confirm(s)
  assert.equal(getMandate(s).bookSize, floor)
})

// ─── I. the mandate is live ─────────────────────────────────────────────────

test('I. the first promotion is felt: Graduate has 1 slot, Analyst has 2, enforced by the reducer and shown by the ticket', () => {
  let s = reducer(freshCareer(), { type: 'START_DAY' })
  const open = (st, c = 'CRUDE') => reducer(st, { type: 'OPEN_POSITION', payload: { commodityId: c, direction: 'long', sizePct: 2, leverage: 1, reasoning: THESIS } })
  let g = open(s)
  assert.equal(g.positions.length, 1)
  assert.equal(open(g, 'GOLD').positions.length, 1, 'a Graduate cannot open a second position')
  assert.equal(priceTicket(g, 'CRUDE', 1, g.prices.CRUDE).slotsFull, true)

  s = play(s, st => !!st.pendingPromotion)
  s = confirm(s)
  assert.equal(getMandate(s).maxPositions, 2)
  let a = open(s)
  a = open(a, 'GOLD')
  assert.equal(a.positions.length, 2, 'an Analyst can')
  assert.equal(open(a, 'COPPER').positions.length, 2, 'but not a third')
  assert.equal(priceTicket(open(s), 'CRUDE', 1, s.prices.CRUDE).slotsFull, false, 'the ticket reads the same mandate')
  assert.equal(priceTicket(a, 'CRUDE', 1, a.prices.CRUDE).slotsFull, true)
})

test('I. the live mandate, not the rank table, is what the reducer and the ticket enforce', () => {
  let s = reducer(freshCareer(), { type: 'START_DAY' })      // a Graduate: the table says 1 slot
  s = { ...s, mandate: { ...getMandate(s), maxPositions: 3, maxSizePct: 12 } }   // authority granted above the floor
  const open = (st, c) => reducer(st, { type: 'OPEN_POSITION', payload: { commodityId: c, direction: 'long', sizePct: 12, leverage: 1, reasoning: THESIS } })
  let t = open(s, 'CRUDE'); t = open(t, 'GOLD'); t = open(t, 'COPPER')
  assert.equal(t.positions.length, 3, 'three slots on a one-slot seat, because the mandate says so')
  assert.equal(open(t, 'WHEAT').positions.length, 3)
  assert.ok(t.positions[0].sizePct <= 12 && t.positions[0].sizePct > 8, 'size is clamped to the live cap, not the table\'s 8%')
  // And the table is still a floor under a mandate that has been lowered by mistake.
  const floored = getMandate({ rank: 'trader', mandate: { bookSize: 1, maxPositions: 0, maxSizePct: 0, maxLeverage: 0, optionsEnabled: false } })
  assert.equal(floored.maxPositions, 3)
  assert.equal(floored.maxLeverage, 1.5)
})

// ─── the transition itself ──────────────────────────────────────────────────

test('CONFIRM_PROMOTION is refused unless the evaluator agrees - and never leaves a stuck ceremony', () => {
  const s = reducer(freshCareer(), { type: 'START_DAY' })
  const fake = { ...s, pendingPromotion: { id: 'analyst', label: 'Analyst', cityId: null, reason: 'cohort_gate' } }
  const refused = reducer(fake, { type: 'CONFIRM_PROMOTION', rank: 'analyst', rankLabel: 'Analyst' })
  assert.equal(refused.rank, 'graduate', 'not due, so not promoted')
  assert.equal(refused.pendingPromotion, null, 'and the ceremony is withdrawn instead of hanging')
  assert.equal(refused.lastPromotionDay, s.lastPromotionDay)

  // Exactly one rung: asking for a higher rank than the next is refused even when a promotion IS due.
  let due = play(s, st => !!st.pendingPromotion)
  const skip = reducer(due, { type: 'CONFIRM_PROMOTION', rank: 'junior', rankLabel: 'Junior Trader' })
  assert.equal(skip.rank, 'graduate', 'no skipping a rank')
  due = confirm(due)
  assert.equal(due.rank, 'analyst', 'one rung at a time')
})

test('CONFIRM_PROMOTION is one atomic transition that resets only what belongs to the rank left', () => {
  let s = reducer(freshCareer(), { type: 'START_DAY' })
  s = play(s, st => !!st.pendingPromotion)
  const prev = s
  s = confirm(s)
  assert.equal(s.rank, 'analyst')
  assert.equal(s.lastPromotionDay, prev.dayIndex)
  assert.deepEqual(s.rankHistory, [{ rankId: 'graduate', enteredDay: prev.lastPromotionDay, leftDay: prev.dayIndex }])
  assert.equal(s.pendingPromotion, null)
  assert.equal(s.cohortSlotOpen, false)
  assert.equal(s.cohortQuartersAtBottom, 0)
  assert.ok(s.careerTimeline.some(e => e.kind === 'promotion' && /Analyst/.test(e.text)), 'recorded in the career timeline')
  // Lifetime state is untouched.
  assert.equal(s.closedTrades.length, prev.closedTrades.length)
  assert.equal(s.cash, prev.cash)
  assert.deepEqual(s.stats, prev.stats)
  assert.equal(s.name, prev.name)
  // And the evaluator immediately describes the NEW seat, with nothing carried over.
  const st = getPromotionStatus(s)
  assert.equal(st.rankId, 'analyst')
  assert.equal(st.eligible, false)
  assert.equal(st.requirements.reviewsInBand.current, 0)
  assert.equal(st.requirements.tenure.daysServed, 0)
})

test('the scripted demo promotion still works and is the only way around the evaluator', () => {
  let s = reducer(freshCareer({ demoMode: true }), { type: 'START_DAY' })
  s = advance(s, 8)
  assert.equal(s.pendingPromotion?.reason, 'demo')
  s = confirm(s)
  assert.equal(s.rank, 'analyst')
})

// ─── J. the whole ladder ────────────────────────────────────────────────────

function climbLadder() {
  let s = reducer(freshCareer(), { type: 'START_DAY' })
  const log = []
  let prevMandate = getMandate(s)
  let guard = 0
  while (s.rank !== 'partner' && guard++ < 9000) {
    s = play(s, st => !!st.pendingPromotion || st.rank === 'partner', { maxDays: 1200 })
    if (!s.pendingPromotion) break
    const before = getPromotionStatus(s)
    const checklist = promotionChecklist(before), head = promotionHeadline(before)
    const from = s.rank
    s = confirm(s)
    const after = getPromotionStatus(s)
    log.push({
      from, to: s.rank, day: s.dayIndex,
      served: before.requirements.tenure.daysServed, required: before.requirements.tenure.daysRequired,
      quarters: before.requirements.reviewsInBand, seat: before.requirements.seat,
      eligible: before.eligible, screensReady: checklist.every(r => r.met) && head.tone === 'ready',
      // (the terminal rank has nothing left to qualify for, hence no requirements)
      after: { eligible: after.eligible, quarters: after.requirements ? after.requirements.reviewsInBand.current : 0,
        served: after.requirements ? after.requirements.tenure.daysServed : 0,
        objectivesDone: s.rankObjectives ? s.rankObjectives.objectives.filter(o => o.done).length : 0,
        cohortRank: s.careerCohort.rankId },
      mandate: getMandate(s), mandateMonotonic: Object.entries(getMandate(s)).every(([k, v]) => typeof v === 'boolean' ? (v || !prevMandate[k]) : v >= prevMandate[k]),
    })
    prevMandate = getMandate(s)
  }
  return { s, log }
}

test('J. THE FULL LADDER: Graduate -> Partner through real play, one rung at a time, nothing pre-qualified', () => {
  const { s, log } = climbLadder()
  assert.equal(s.rank, 'partner', 'the career reaches the top')
  assert.deepEqual(log.map(l => `${l.from}>${l.to}`), RANK_IDS.slice(0, -1).map((id, i) => `${id}>${RANK_IDS[i + 1]}`), 'exactly one rung each time, in order')

  for (const l of log) {
    const cfg = COHORT_PROMOTION[l.from]
    const label = `${l.from} -> ${l.to}`
    assert.equal(l.eligible, true, `${label}: the evaluator agreed at the moment of promotion`)
    assert.equal(l.screensReady, true, `${label}: and every screen's wording agreed (READY, checklist fully ticked)`)
    assert.ok(l.served >= l.required, `${label}: tenure served ${l.served} >= required ${l.required}`)
    assert.ok(l.served >= l.quarters.required * COHORT_REVIEW_DAYS, `${label}: ${l.quarters.required} desk review(s) actually elapsed`)
    assert.ok(l.quarters.current >= l.quarters.required, `${label}: desk reviews in band met`)
    if (cfg.slotOpenPerYear != null) assert.equal(l.seat.complete, true, `${label}: a seat was open`)
    // The new seat starts from zero.
    assert.equal(l.after.eligible, false, `${label}: the next rank is NOT pre-qualified on arrival`)
    assert.equal(l.after.quarters, 0)
    assert.equal(l.after.served, 0)
    assert.equal(l.after.objectivesDone, 0, `${label}: no objective of the new rank starts complete`)
    assert.equal(l.after.cohortRank, l.to, `${label}: the cohort is the new rank's`)
    assert.equal(l.mandateMonotonic, true, `${label}: the mandate never shrinks`)
    const floor = RANKS.find(r => r.id === l.to)
    assert.ok(l.mandate.maxPositions >= floor.maxPositions && l.mandate.maxSizePct >= floor.maxSizePct && l.mandate.maxLeverage >= floor.maxLeverage, `${label}: at least the new rank's floor`)
  }

  assert.equal(s.rankHistory.length, 6)
  s.rankHistory.forEach((h, i) => {
    assert.equal(h.rankId, RANK_IDS[i])
    if (i > 0) assert.equal(h.enteredDay, s.rankHistory[i - 1].leftDay, 'the stints join up with no gap')
  })
  assert.equal(s.rankHistory.at(-1).leftDay, s.lastPromotionDay)
})

test('J. the engine and the READY tick are the same tick, every single day of a career', () => {
  let s = reducer(freshCareer(), { type: 'START_DAY' })
  let held = null, promotions = 0
  for (let d = 0; d < 1500 && s.rank !== 'partner'; d++) {
    const status0 = getPromotionStatus(s)
    if (status0.requirements && !status0.requirements.cohortBand.complete && status0.nextReview?.daysAway <= 2) s = outperform(s)
    if (!held && !s.rankObjectives?.promotionUnlocked && s.positions.length < getMandate(s).maxPositions) {
      const r = openWinner(s, 6); s = r.state; if (r.opened) held = { id: r.opened.id, day: s.dayIndex }
    }
    s = oneDay(s)
    if (held && s.dayIndex - held.day >= 6) { if (s.positions.some(p => p.id === held.id)) s = reducer(s, { type: 'CLOSE_POSITION', id: held.id }); held = null }
    const status = getPromotionStatus(s)
    assert.equal(!!s.pendingPromotion, status.eligible, `day ${s.dayIndex}: a ceremony is queued exactly when the evaluator says eligible`)
    assert.equal(promotionHeadline(status).tone === 'ready', status.eligible, `day ${s.dayIndex}: the headline says READY exactly then`)
    if (s.pendingPromotion) { s = confirm(s); promotions++ }
  }
  assert.ok(promotions >= 4, `exercised ${promotions} promotions`)
})

test('J. the ladder replays identically from the same seed, whatever the clock and Math.random do', () => {
  const a = climbLadder().log.map(l => `${l.from}>${l.to}@${l.day}`)
  const realRandom = Math.random, realNow = Date.now
  let n = 7
  Math.random = () => ((n = (n * 9301 + 49297) % 233280) / 233280)
  Date.now = () => 2_000_000_000_000 + (n += 7919)
  let b
  try { b = climbLadder().log.map(l => `${l.from}>${l.to}@${l.day}`) } finally { Math.random = realRandom; Date.now = realNow }
  assert.deepEqual(b, a)
})

// ─── objectives definitions ─────────────────────────────────────────────────

test('OBJECTIVES: every rank objective is one the game lets the player complete, and none carries a dead deadline', () => {
  const achievable = new Set(['thesis_count', 'win_rate', 'hold_days', 'clean_days'])
  for (const [rankId, defs] of Object.entries(RANK_OBJECTIVES)) {
    for (const d of defs) assert.ok(achievable.has(d.type), `${rankId}: "${d.text}" (${d.type}) can be completed`)
  }
  const s = reducer(freshCareer(), { type: 'STEP_MARKET' })
  assert.equal(s.rankObjectives.version, OBJECTIVES_VERSION)
  assert.equal('deadlineDay' in s.rankObjectives, false, 'no unenforced deadline')
  assert.equal(s.rankObjectives.startedDay, s.lastPromotionDay, 'the baseline is the day the rank began')
})

// ─── migration ──────────────────────────────────────────────────────────────

function legacyAnalystSave() {
  let s = reducer(freshCareer(), { type: 'START_DAY' })
  s = play(s, st => !!st.pendingPromotion); s = confirm(s)
  s = advance(s, 5)
  const legacy = JSON.parse(JSON.stringify(s))
  // Shape it as a save written before this model existed.
  legacy.bookSize = 650000
  delete legacy.mandate
  delete legacy.rankHistory
  legacy.cohortQuartersInBand = 2
  delete legacy.careerCohort.lastReviewDay; delete legacy.careerCohort.createdDay; delete legacy.careerCohort.reviewsHeld
  legacy.careerCohort.lastReviewQuarter = 9
  legacy.rankObjectives = { rank: 'analyst', deadlineDay: legacy.dayIndex + 90, promotionUnlocked: true,
    objectives: [{ id: 'spread_trade', type: 'spread_count', target: 1, current: 0, done: false }] }
  legacy.pendingPromotion = { id: 'junior', label: 'Junior Trader', cityId: null, reason: 'objectives' }
  return legacy
}

test('MIGRATION: a pre-mandate save keeps every dollar of book authority it held', () => {
  const m = migrateCareer(legacyAnalystSave())
  assert.equal(m.mandate.bookSize, 650000, 'the current book is carried across exactly')
  assert.equal('bookSize' in m, false, 'and the old top-level copy is gone')
  assert.ok(m.mandate.maxPositions >= 2, 'the rebalanced table reaches the existing Analyst')
  assert.equal('cohortQuartersInBand' in m, false)
  assert.equal(playerReviewsInBand(m.careerCohort), 2, 'the gate\'s old counter moved onto the player\'s cohort entry')
  assert.equal('lastReviewQuarter' in m.careerCohort, false)
  assert.equal(typeof m.careerCohort.lastReviewDay, 'number')
  assert.ok(m.careerCohort.lastReviewDay <= m.dayIndex)
  assert.ok(m.careerCohort.lastReviewDay >= m.lastPromotionDay, 'a review clock that cannot fire the moment the save loads')
  assert.deepEqual(m.rankHistory, [])
  assert.equal(m.rankObjectives.version, OBJECTIVES_VERSION, 'objectives written under the old definitions are regenerated')
  assert.equal('deadlineDay' in m.rankObjectives, false)
  assert.ok(m.rankObjectives.objectives.every(o => o.type !== 'spread_count'))
  assert.equal(m.pendingPromotion, null, 'a ceremony the evaluator does not support is withdrawn on load')
})

test('MIGRATION: idempotent, and it never overwrites a valid value the save already holds', () => {
  const once = migrateCareer(legacyAnalystSave())
  const twice = migrateCareer(JSON.parse(JSON.stringify(once)))
  assert.deepEqual(twice, once)

  const grown = JSON.parse(JSON.stringify(once))
  grown.mandate = { bookSize: 777000, maxPositions: 5, maxSizePct: 25, maxLeverage: 2, optionsEnabled: true }
  const kept = migrateCareer(grown)
  assert.deepEqual(kept.mandate, grown.mandate, 'authority earned above the floor is preserved')
  // The floor still applies from below.
  const low = JSON.parse(JSON.stringify(once))
  low.mandate = { bookSize: 10, maxPositions: 1, maxSizePct: 1, maxLeverage: 0.1, optionsEnabled: false }
  const lifted = migrateCareer(low)
  assert.equal(lifted.mandate.bookSize, 10, 'the book itself is never rewritten by migration, even a small one')
  assert.equal(lifted.mandate.maxPositions, 2)
})

test('MIGRATION: a cohort from an earlier rank is rebuilt for the rank the save is at', () => {
  const save = legacyAnalystSave()
  save.rank = 'trader'                         // promoted under the old code; the class never followed
  const m = migrateCareer(save)
  assert.equal(m.careerCohort.rankId, 'trader')
  assert.equal(m.careerCohort.firmId, save.firmId)
  assert.equal(m.cohortSlotOpen, false)
})

test('MIGRATION: bare and partial saves still load', () => {
  assert.doesNotThrow(() => migrateCareer({ slot: 0 }))
  const m = migrateCareer({ slot: 0 })
  assert.equal(typeof m.mandate.bookSize, 'number')
  assert.deepEqual(m.rankHistory, [])
  assert.equal(migrateCareer(null), null)
})
