// advance.test.js — pins the tier classifier that drives the Advance runner
// (M1 of the career-slice plan). The rules under test:
//
//   - Friday is no longer a forced stop (the old mustPlayToday stopped every
//     week; the runner must be able to cover weeks without forced clicks).
//   - A scheduled catalyst stops ONLY a player it concerns: desk coverage or
//     a held position. EIA fires every Wednesday — a grains desk with no
//     energy book sims straight through it.
//   - A large day move in a HELD commodity is a notable stop.
//   - A pending annual review is 'action': it blocks Advance outright.
//   - classifyDay is pure — it never mutates the state it grades.
//
// States are hand-built minimal fixtures: classifyDay reads only dayIndex,
// firmId, cityId, positions, prices, history.priceHistory and
// annualReviewPending, so no store/newCareer bootstrap is needed.

import test from 'node:test'
import assert from 'node:assert/strict'
import { classifyDay } from '../src/engine/advance.js'

// Day picking (calendarFor: dayOfWeek = ((abs % 7) + 1) % 7):
//   abs 368 → Jan 4, Friday, no scheduled event fires
//   abs 366 → Jan 2, Wednesday → eia_weekly fires (energy)
const FRIDAY_QUIET = 368
const EIA_WEDNESDAY = 366

// vitora: Houston energy firm (focus includes CRUDE); halloran: pure grains
// (CORN/SOYBEAN/WHEAT_KS — no energy coverage, unlike alphaGrain whose desk
// pool includes CRUDE).
function baseState(over = {}) {
  return {
    dayIndex: FRIDAY_QUIET, firmId: 'halloran', cityId: 'CHICAGO',
    positions: [], prices: {}, history: { priceHistory: {} },
    annualReviewPending: false, ...over,
  }
}

test('a quiet Friday is quiet — the weekly forced stop is gone', () => {
  const cls = classifyDay(baseState())
  assert.equal(cls.tier, 'quiet')
  assert.equal(cls.reasons.length, 0)
})

test('EIA Wednesday does not stop a grains desk with no energy book', () => {
  const cls = classifyDay(baseState({ dayIndex: EIA_WEDNESDAY }))
  assert.equal(cls.tier, 'quiet')
})

test('the FIRST EIA Wednesday of the month stops a flat energy desk (the monthly rhythm)', () => {
  // day 366 = Jan 2 — a Wednesday inside the first week.
  const cls = classifyDay(baseState({ dayIndex: EIA_WEDNESDAY, firmId: 'vitora', cityId: 'HOUSTON' }))
  assert.equal(cls.tier, 'notable')
  const r = cls.reasons.find(r => r.kind === 'catalyst')
  assert.ok(r, 'expected a catalyst reason')
  assert.equal(r.eventId, 'eia_weekly')
  assert.ok(['CRUDE', 'BRENT'].includes(r.commodityId))
})

test('HARDENING: a later Wednesday with a flat book is quiet, even on an energy desk', () => {
  // day 373 = Jan 9 — a Wednesday past the first week; no positions held.
  const cls = classifyDay(baseState({ dayIndex: EIA_WEDNESDAY + 7, firmId: 'vitora', cityId: 'HOUSTON' }))
  assert.ok(!cls.reasons.some(r => r.eventId === 'eia_weekly'),
    'a print you carry no risk into is a state change, not an interruption')
})

test('EIA Wednesday stops a grains desk that HOLDS crude', () => {
  const cls = classifyDay(baseState({
    dayIndex: EIA_WEDNESDAY,
    positions: [{ commodityId: 'CRUDE', qty: 1 }],
  }))
  assert.equal(cls.tier, 'notable')
  assert.equal(cls.reasons[0].eventId, 'eia_weekly')
})

test('a spread leg counts as exposure for catalyst relevance', () => {
  const cls = classifyDay(baseState({
    dayIndex: EIA_WEDNESDAY,
    positions: [{ legA: 'CRUDE', legB: 'BRENT', qty: 1 }],
  }))
  assert.equal(cls.tier, 'notable')
})

test('a large day move in a held commodity is notable; unheld is not', () => {
  const history = { priceHistory: { WHEAT: [
    { day: 1, price: 100 }, { day: 2, price: 100 }, { day: 3, price: 108 },
  ] } }
  const prices = { WHEAT: 108 }
  const held = classifyDay(baseState({
    positions: [{ commodityId: 'WHEAT', qty: 1 }], prices, history,
  }))
  assert.equal(held.tier, 'notable')
  const r = held.reasons.find(r => r.kind === 'book-move')
  assert.ok(r && r.commodityId === 'WHEAT')
  assert.ok(Math.abs(r.move - 0.08) < 1e-9)

  const unheld = classifyDay(baseState({ prices, history }))
  assert.equal(unheld.tier, 'quiet')
})

test('a small day move in a held commodity stays quiet', () => {
  const cls = classifyDay(baseState({
    positions: [{ commodityId: 'WHEAT', qty: 1 }],
    prices: { WHEAT: 100.4 },
    history: { priceHistory: { WHEAT: [
      { day: 1, price: 100 }, { day: 2, price: 100 }, { day: 3, price: 100.4 },
    ] } },
  }))
  assert.equal(cls.tier, 'quiet')
})

test('a pending annual review is action, and outranks everything else', () => {
  const cls = classifyDay(baseState({
    dayIndex: EIA_WEDNESDAY, firmId: 'vitora', annualReviewPending: true,
  }))
  assert.equal(cls.tier, 'action')
  assert.equal(cls.reasons.length, 1)
  assert.equal(cls.reasons[0].kind, 'annual-review')
  assert.equal(cls.reasons[0].route, 'day')
})

test('classifyDay never mutates the state it grades', () => {
  const s = baseState({
    dayIndex: EIA_WEDNESDAY, firmId: 'vitora',
    positions: [{ commodityId: 'CRUDE', qty: 1 }],
    prices: { CRUDE: 80 },
    history: { priceHistory: { CRUDE: [{ day: 1, price: 79 }, { day: 2, price: 80 }] } },
  })
  const before = JSON.stringify(s)
  classifyDay(s)
  assert.equal(JSON.stringify(s), before)
})
