import test from 'node:test'
import assert from 'node:assert/strict'
import { loadStore, closeStore } from '../scripts/testHelpers/loadStore.mjs'
import { advance, resolveHorizon, HORIZON_DAYS, MAX_ADVANCE_DAYS } from '../src/engine/advance.js'
import { evaluateDay } from '../src/engine/interrupts.js'

// Milestone 1 (docs/design/CORE_LOOP.md): proves COmodex can simulate multiple
// days head-lessly, deterministically, and stop when instructed — before any
// Career Hub UI is built on top of it.
//
// The existing goldenMaster.test.js pins STEP_MARKET itself and must stay green
// alongside this file; together they say "advance() drives the simulation
// without altering it."
//
// Math.random is stubbed throughout: START_DAY calls it in four places (cohort
// slot roll, gossip, lunch, night-out) and priceStep.js uses it for trade
// volume, so a run is only reproducible with it pinned. That is pre-existing
// behaviour, not something advance() introduced — see the note in advance.js.

const { newCareer, reducer, totalEquity } = await loadStore()

test.after(closeStore)

function withFixedRandom(fn) {
  const origRandom = Math.random
  const origDateNow = Date.now
  Math.random = () => 0.42
  Date.now = () => 1_700_000_000_000
  try { return fn() } finally { Math.random = origRandom; Date.now = origDateNow }
}

function freshCareer(name = 'Advance Test') {
  return newCareer({ name, identity: 'disciplined', slot: null, seedId: 'baseline' })
}

// A career whose first day is already open and whose day-one blockers are
// cleared, so a test measures Advance rather than the opening ceremony.
//
// Careers start at dayIndex 365 and START_DAY fires a cohort quarterly review
// whenever floor(dayIndex/60) exceeds the last reviewed quarter — so quarter 6
// is due on the very first day of every new career. (That is pre-existing
// behaviour, not something advance() introduced; see the Milestone 1 report.)
// Dismissing it also mints transfer offers, which are themselves a tier-1
// stop, so clear those too. Next review lands at dayIndex 420.
function startedCareer(name = 'Advance Test') {
  let s = reducer(freshCareer(name), { type: 'START_DAY' })
  if (s.pendingCohortReview) s = reducer(s, { type: 'DISMISS_COHORT_REVIEW' })
  return { ...s, pendingTransferOffers: [] }
}

// Days available before the next scheduled cohort review interrupts.
const QUIET_WINDOW = 40

// ─── horizons ────────────────────────────────────────────────────────────────

test('resolveHorizon maps named horizons, raw day counts, and caps runaway input', () => {
  assert.deepEqual(resolveHorizon('day'), { days: 1, kind: 'day' })
  assert.deepEqual(resolveHorizon('week'), { days: HORIZON_DAYS.week, kind: 'week' })
  assert.deepEqual(resolveHorizon('month'), { days: HORIZON_DAYS.month, kind: 'month' })
  assert.equal(resolveHorizon('catalyst').kind, 'catalyst')
  assert.deepEqual(resolveHorizon(3), { days: 3, kind: 'days' })
  // Unknown horizon falls back to a week rather than throwing mid-career.
  assert.deepEqual(resolveHorizon('fortnight'), { days: HORIZON_DAYS.week, kind: 'week' })
  // Cap, and floor at one day.
  assert.equal(resolveHorizon(9999).days, MAX_ADVANCE_DAYS)
  assert.equal(resolveHorizon(0).days, 1)
})

test('advance refuses to run without an injected reducer', () => {
  const state = withFixedRandom(freshCareer)
  assert.throws(() => advance(state, { horizon: 'day' }), /reducer is required/)
})

// ─── the simulation runs, and moves time ─────────────────────────────────────

test('advance simulates a full week head-lessly and reports what it did', () => {
  const { result, before } = withFixedRandom(() => {
    const before = startedCareer()
    return { before, result: advance(before, { horizon: 'week', reducer, ignoreStops: true }) }
  })
  assert.equal(result.digest.daysSimulated, 5)
  assert.equal(result.state.dayIndex, before.dayIndex + 5)
  assert.equal(result.stop.reason, 'horizon')
  assert.equal(result.digest.fromDay, before.dayIndex)
  assert.equal(result.digest.toDay, result.state.dayIndex)
  assert.ok(Number.isFinite(result.digest.pnl))
  assert.ok(Array.isArray(result.digest.movers))
  assert.ok(result.digest.movers.length > 0, 'a week of trading must move some prices')
})

test('advance is deterministic — the same input twice gives the same result', () => {
  const a = withFixedRandom(() => advance(startedCareer(), { horizon: 'month', reducer, filters: { minTier: 2 } }))
  const b = withFixedRandom(() => advance(startedCareer(), { horizon: 'month', reducer, filters: { minTier: 2 } }))
  assert.equal(a.state.dayIndex, b.state.dayIndex)
  assert.equal(a.state.cash, b.state.cash)
  assert.deepEqual(a.state.prices, b.state.prices)
  assert.equal(a.digest.daysSimulated, b.digest.daysSimulated)
  assert.deepEqual(a.digest.events.map(e => e.id), b.digest.events.map(e => e.id))
})

test('advance composes — five single days equal one week', () => {
  const opts = { reducer, ignoreStops: true }
  const stepwise = withFixedRandom(() => {
    let s = startedCareer()
    let days = 0
    for (let i = 0; i < 5; i++) {
      const r = advance(s, { ...opts, horizon: 'day' })
      s = r.state
      days += r.digest.daysSimulated
      assert.equal(r.stop.reason, 'horizon', 'composition test needs a stop-free window')
    }
    return { s, days }
  })
  const oneShot = withFixedRandom(() => advance(startedCareer(), { ...opts, horizon: 'week' }))
  assert.equal(stepwise.days, oneShot.digest.daysSimulated)
  assert.equal(stepwise.s.dayIndex, oneShot.state.dayIndex)
  assert.equal(stepwise.s.cash, oneShot.state.cash)
  assert.deepEqual(stepwise.s.prices, oneShot.state.prices)
})

// ─── the market simulation is unchanged by advance ───────────────────────────

test('advance does not alter the market: with events off it matches a manual STEP_MARKET loop', () => {
  const DAYS = QUIET_WINDOW
  const manual = withFixedRandom(() => {
    let s = startedCareer()
    for (let i = 0; i < DAYS; i++) {
      s = reducer(s, { type: 'STEP_MARKET' })
      s = reducer(s, { type: 'START_DAY' })
    }
    return s
  })
  const advanced = withFixedRandom(() =>
    advance(startedCareer(), { horizon: DAYS, reducer, resolveEvents: false, ignoreStops: true })
  )
  assert.equal(advanced.digest.daysSimulated, DAYS)
  assert.equal(advanced.state.dayIndex, manual.dayIndex)
  assert.equal(advanced.state.cash, manual.cash)
  assert.deepEqual(advanced.state.prices, manual.prices)
  assert.deepEqual(advanced.state.variables, manual.variables)
  assert.equal(totalEquity(advanced.state), totalEquity(manual))
})

test('resolving world events changes outcomes — so the events really are firing', () => {
  const withEvents = withFixedRandom(() =>
    advance(startedCareer(), { horizon: 30, reducer, resolveEvents: true, filters: { minTier: 2 } })
  )
  const without = withFixedRandom(() =>
    advance(startedCareer(), { horizon: 30, reducer, resolveEvents: false, filters: { minTier: 2 } })
  )
  assert.ok(withEvents.digest.events.length > 0, 'a month must fire at least one scheduled event')
  assert.notDeepEqual(withEvents.state.prices, without.state.prices)
})

// ─── stopping ────────────────────────────────────────────────────────────────

test('a tier-2 blocker stops advance immediately and is never muted by filters', () => {
  const state = withFixedRandom(startedCareer)
  const blocked = { ...state, bankrupt: true }
  // Even asking to mute it and to raise the floor cannot suppress a tier 2.
  const { stop } = evaluateDay(blocked, state, { filters: { mute: ['bankrupt'], minTier: 2 } })
  assert.equal(stop.reason, 'bankrupt')
  assert.equal(stop.tier, 2)
})

test('tier-1 stops are mutable, tier-1 detection works on transitions', () => {
  const state = withFixedRandom(startedCareer)
  const prev = { ...state, closedTrades: [], positions: [] }
  // A stop-loss filling on a position worth a fifth of the book.
  const next = {
    ...prev,
    closedTrades: [{ id: 't1', pnl: -1200, notional: 10000, autoClose: 'stop-loss' }],
  }
  assert.equal(evaluateDay(next, prev, {}).stop.reason, 'position_closed')
  assert.equal(evaluateDay(next, prev, { filters: { mute: ['position_closed'] } }).stop, null)
  assert.equal(evaluateDay(next, prev, { filters: { minTier: 2 } }).stop, null)
})

test('advance halts mid-horizon when a blocker appears rather than running past it', () => {
  const result = withFixedRandom(() => {
    const state = startedCareer()
    // A reducer that plants a tier-2 blocker once the third day closes.
    let steps = 0
    const blockingReducer = (s, action) => {
      const out = reducer(s, action)
      if (action.type === 'STEP_MARKET') {
        steps += 1
        if (steps === 3) return { ...out, pendingManageOut: { severity: 'warning' } }
      }
      return out
    }
    return advance(state, { horizon: 'month', reducer: blockingReducer })
  })
  assert.equal(result.stop.reason, 'manage_out')
  assert.equal(result.stop.tier, 2)
  assert.equal(result.digest.daysSimulated, 3, 'must stop on the day the blocker appeared')
  assert.equal(result.digest.notable, true)
})

test('a state with no calendar is opened before simulating, not skipped', () => {
  const result = withFixedRandom(() => {
    const cold = { ...freshCareer(), calendar: null }
    return advance(cold, { horizon: 'day', reducer, filters: { minTier: 2 } })
  })
  assert.ok(result.state.calendar, 'advance must leave a live calendar behind')
  assert.equal(result.digest.daysSimulated, 1)
})

test("the 'catalyst' horizon is player-relative — a flat player runs to the career checkpoint", () => {
  const result = withFixedRandom(() =>
    advance(startedCareer(), { horizon: 'catalyst', reducer, ignoreStops: true })
  )
  assert.equal(result.stop.reason, 'catalyst')
  // Milestone 1 stopped after a single day, because EIA inventories every
  // Wednesday and gas storage every Thursday made "a catalyst" perpetually one
  // or two days out for everyone. A flat player is exposed to none of that, so
  // the horizon now runs to the next career checkpoint instead.
  assert.ok(result.digest.daysSimulated > 5, 'a routine weekly print must no longer end an advance for a flat player')
  assert.ok(result.digest.daysSimulated < MAX_ADVANCE_DAYS)
  assert.ok(result.state.calendar)
})

// ─── digest ──────────────────────────────────────────────────────────────────

test('a quiet stretch is not notable — the Hub updates in place, no digest screen', () => {
  const { digest } = withFixedRandom(() =>
    advance(startedCareer(), { horizon: 'day', reducer, resolveEvents: false, filters: { minTier: 2 } })
  )
  assert.equal(digest.stop.reason, 'horizon')
  assert.equal(digest.closedTrades.length, 0)
  assert.equal(digest.rankFrom, digest.rankTo)
  // One quiet day with no trades and no big move must not demand attention.
  assert.equal(digest.notable, Math.abs(digest.pnlPct) >= 2 || digest.movers.some(m => Math.abs(m.pct) >= 5))
})

test('digest records the events that fired, with day and source', () => {
  const { digest } = withFixedRandom(() =>
    advance(startedCareer(), { horizon: 'month', reducer, filters: { minTier: 2 } })
  )
  for (const e of digest.events) {
    assert.ok(typeof e.id === 'string' && e.id.length > 0)
    assert.ok(Number.isFinite(e.day))
    assert.ok(e.day >= digest.fromDay && e.day <= digest.toDay)
  }
})

test('advance never produces NaN or Infinity in prices, cash or equity', () => {
  const { state } = withFixedRandom(() =>
    advance(startedCareer(), { horizon: MAX_ADVANCE_DAYS, reducer, filters: { minTier: 2 } })
  )
  for (const [id, price] of Object.entries(state.prices)) {
    assert.ok(Number.isFinite(price), `${id} price must be finite`)
  }
  assert.ok(Number.isFinite(state.cash))
  assert.ok(Number.isFinite(totalEquity(state)))
})
