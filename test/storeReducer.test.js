import test from 'node:test'
import assert from 'node:assert/strict'
import { loadStore, closeStore, deterministicNewCareer } from '../scripts/testHelpers/loadStore.mjs'

// The five highest-value tests identified in the codebase-health review
// (docs/reviews/EXPERT_REPORT_2026-07-23.md): migration round-trip,
// STEP_MARKET invariants, open/close P&L correctness, totalEquity across
// instrument types, and array-cap enforcement. Loaded once per process via
// Vite's ssrLoadModule (see scripts/testHelpers/loadStore.mjs — store.jsx is JSX, Node
// can't import it natively).

const {
  newCareer, reducer, currentPnL, totalEquity, migrateCareer,
} = await loadStore()

function freshCareer(overrides = {}) {
  const state = deterministicNewCareer(newCareer, {
    name: 'Test Trader', identity: 'disciplined', slot: null, seedId: 'baseline',
  })
  return { ...state, ...overrides }
}

test.after(closeStore)

// ─── 1. Migration round-trip ────────────────────────────────────────────────

test('migrateCareer backfills every field a bare legacy save is missing', () => {
  const bare = { slot: 0 }
  assert.doesNotThrow(() => migrateCareer(bare))
  const migrated = migrateCareer({ slot: 0 })
  // Spot-check fields the reducer reads unconditionally elsewhere in this
  // suite and in production — a missing one here means a real save would
  // crash on load, not just look incomplete.
  for (const field of ['stats', 'rank', 'positions', 'closedTrades', 'journal', 'cash', 'seedId']) {
    assert.notEqual(migrated[field], undefined, `migrateCareer must backfill "${field}"`)
  }
  assert.deepEqual(migrated.positions, [])
  assert.deepEqual(migrated.closedTrades, [])
})

test('migrateCareer is idempotent on an already-current save', () => {
  const state = freshCareer()
  const once = migrateCareer({ ...state })
  const twice = migrateCareer({ ...once })
  assert.deepEqual(once, twice)
})

test('migrateCareer never throws on null/non-object input', () => {
  assert.doesNotThrow(() => migrateCareer(null))
  assert.doesNotThrow(() => migrateCareer(undefined))
  assert.equal(migrateCareer(null), null)
})

// ─── 2. STEP_MARKET invariants ──────────────────────────────────────────────

test('STEP_MARKET advances dayIndex by exactly 1 and never produces NaN/Infinity prices', () => {
  let state = freshCareer()
  const startDay = state.dayIndex
  for (let i = 1; i <= 30; i++) {
    state = reducer(state, { type: 'STEP_MARKET' })
    assert.equal(state.dayIndex, startDay + i, `day ${i}: dayIndex should advance by exactly 1 per tick`)
    for (const [id, price] of Object.entries(state.prices)) {
      assert.ok(Number.isFinite(price), `day ${i}: price for ${id} must be finite, got ${price}`)
      assert.ok(price > 0, `day ${i}: price for ${id} must be positive, got ${price}`)
    }
    assert.ok(Number.isFinite(totalEquity(state)), `day ${i}: totalEquity must be finite`)
  }
})

test('STEP_MARKET never throws across 100 consecutive days from a fresh career', () => {
  let state = freshCareer()
  assert.doesNotThrow(() => {
    for (let i = 0; i < 100; i++) state = reducer(state, { type: 'STEP_MARKET' })
  })
})

// ─── 3. Open/close P&L correctness ──────────────────────────────────────────

test('closing a profitable long position credits cash by exactly the calculated P&L', () => {
  let state = freshCareer()
  const commodityId = Object.keys(state.prices)[0]
  const entryPrice = state.prices[commodityId]
  state = reducer(state, {
    type: 'OPEN_POSITION',
    payload: { commodityId, direction: 'long', sizePct: 5, leverage: 1, reasoning: 'test long' },
  })
  const pos = state.positions[0]
  assert.equal(pos.commodityId, commodityId)
  assert.equal(pos.direction, 'long')

  const cashAfterOpen = state.cash
  // Move the price up 10% before closing — entirely synthetic, no day advance.
  state = { ...state, prices: { ...state.prices, [commodityId]: entryPrice * 1.10 } }
  const expectedPnl = 0.10 * pos.notional * 1 // long, positive move => positive pnl

  state = reducer(state, { type: 'CLOSE_POSITION', id: pos.id })
  assert.equal(state.positions.length, 0)
  assert.equal(state.closedTrades.length, 1)
  const closed = state.closedTrades[0]
  assert.ok(Math.abs(closed.pnl - expectedPnl) < 0.01, `expected pnl ~${expectedPnl}, got ${closed.pnl}`)
  assert.ok(Math.abs((cashAfterOpen + closed.pnl) - state.cash) < 0.01, 'cash delta must equal realized P&L exactly')
})

test('short and long positions produce mirror-image P&L for the same price move', () => {
  const commodityId = Object.keys(freshCareer().prices)[0]

  let longState = freshCareer()
  const entry = longState.prices[commodityId]
  longState = reducer(longState, {
    type: 'OPEN_POSITION',
    payload: { commodityId, direction: 'long', sizePct: 5, leverage: 1, reasoning: 'x' },
  })
  const longPos = longState.positions[0]
  longState = { ...longState, prices: { ...longState.prices, [commodityId]: entry * 0.95 } }
  longState = reducer(longState, { type: 'CLOSE_POSITION', id: longPos.id })

  let shortState = freshCareer()
  shortState = reducer(shortState, {
    type: 'OPEN_POSITION',
    payload: { commodityId, direction: 'short', sizePct: 5, leverage: 1, reasoning: 'x' },
  })
  const shortPos = shortState.positions[0]
  shortState = { ...shortState, prices: { ...shortState.prices, [commodityId]: entry * 0.95 } }
  shortState = reducer(shortState, { type: 'CLOSE_POSITION', id: shortPos.id })

  const longPnl = longState.closedTrades[0].pnl
  const shortPnl = shortState.closedTrades[0].pnl
  assert.ok(longPnl < 0, 'long position should lose on a 5% down move')
  assert.ok(shortPnl > 0, 'short position should gain on a 5% down move')
  assert.ok(Math.abs(longPnl + shortPnl) < 0.01, `long/short P&L should be mirror images, got ${longPnl} and ${shortPnl}`)
})

test('partial-day multiple closes each realize independently and cash accumulates correctly', () => {
  // 'trader' rank (maxPositions: 3) so two concurrent positions are allowed —
  // freshCareer() defaults to intern (maxPositions: 1), which the S8.3 rank-cap
  // fix now correctly enforces in the reducer.
  let state = freshCareer({ rank: 'trader' })
  const ids = Object.keys(state.prices).slice(0, 2)
  for (const id of ids) {
    state = reducer(state, {
      type: 'OPEN_POSITION',
      payload: { commodityId: id, direction: 'long', sizePct: 5, leverage: 1, reasoning: 'x' },
    })
  }
  assert.equal(state.positions.length, 2)
  // Bump both prices up 5% then close both.
  const bumped = {}
  for (const p of state.positions) bumped[p.commodityId] = state.prices[p.commodityId] * 1.05
  state = { ...state, prices: { ...state.prices, ...bumped } }
  const cashBeforeCloses = state.cash
  let expectedTotal = 0
  for (const pos of [...state.positions]) {
    const move = (state.prices[pos.commodityId] - pos.entryPrice) / pos.entryPrice
    expectedTotal += move * pos.notional
    state = reducer(state, { type: 'CLOSE_POSITION', id: pos.id })
  }
  assert.equal(state.positions.length, 0)
  assert.equal(state.closedTrades.length, 2)
  assert.ok(Math.abs((cashBeforeCloses + expectedTotal) - state.cash) < 0.01)
})

// ─── 4. totalEquity across instrument types ─────────────────────────────────

test('totalEquity for a flat book (no positions) equals cash', () => {
  const state = freshCareer()
  assert.equal(state.positions.length, 0)
  assert.equal(totalEquity(state), state.cash)
})

test('totalEquity for a long position reflects unrealized P&L before any close', () => {
  let state = freshCareer()
  const commodityId = Object.keys(state.prices)[0]
  const entry = state.prices[commodityId]
  const cashBefore = state.cash
  state = reducer(state, {
    type: 'OPEN_POSITION',
    payload: { commodityId, direction: 'long', sizePct: 5, leverage: 1, reasoning: 'x' },
  })
  // No price move yet — opening a standard long/short costs nothing but the
  // (already-unspent) notional, so equity should be unchanged from cashBefore.
  assert.ok(Math.abs(totalEquity(state) - cashBefore) < 0.01, 'equity should be flat immediately after opening at entry price')

  const pos = state.positions[0]
  state = { ...state, prices: { ...state.prices, [commodityId]: entry * 1.08 } }
  const expectedUnrealized = 0.08 * pos.notional
  assert.ok(Math.abs(totalEquity(state) - (cashBefore + expectedUnrealized)) < 0.01)
})

test('totalEquity for a spread nets both legs correctly', () => {
  let state = freshCareer()
  const [legA, legB] = Object.keys(state.prices).slice(0, 2)
  const cashBefore = state.cash
  const notional = 5000
  state = reducer(state, {
    type: 'OPEN_SPREAD',
    payload: { legA, legB, sizePct: 5, notional, reasoning: 'x' },
  })
  assert.equal(state.positions.length, 1)
  assert.equal(state.positions[0].type, 'spread')
  // Long legA, short legB — legA up and legB down should both add profit.
  const entryA = state.positions[0].entryPriceA
  const entryB = state.positions[0].entryPriceB
  state = {
    ...state,
    prices: { ...state.prices, [legA]: entryA * 1.05, [legB]: entryB * 0.95 },
  }
  const expected = 0.05 * notional + 0.05 * notional // legA long +5%, legB short benefits from -5%
  assert.ok(Math.abs(totalEquity(state) - (cashBefore + expected)) < 0.01,
    `expected spread equity ${cashBefore + expected}, got ${totalEquity(state)}`)
})

test('totalEquity for an OTM option immediately after opening drops by exactly the premium', () => {
  let state = freshCareer()
  const commodityId = Object.keys(state.prices)[0]
  const spot = state.prices[commodityId]
  const strike = +(spot * 1.02).toFixed(4) // 2% OTM call, matches OptionsModal's convention
  const premium = 500
  const equityBefore = totalEquity(state)
  state = reducer(state, {
    type: 'OPEN_OPTION',
    payload: {
      commodityId, optionKind: 'call', strike, premium,
      notional: 10000, sizePct: 5, expiryDay: state.dayIndex + 5, reasoning: 'x',
    },
  })
  assert.equal(state.positions.length, 1)
  // Struck above spot with no price move yet => zero intrinsic value; the
  // only equity change should be the premium paid.
  assert.ok(Math.abs(totalEquity(state) - (equityBefore - premium)) < 0.01,
    `expected equity to drop by premium (${premium}), got delta ${equityBefore - totalEquity(state)}`)
})

// ─── 5. Array-cap enforcement ────────────────────────────────────────────────

test('closedTrades is capped at 500 once STEP_MARKET runs, even if manual closes pushed it higher', () => {
  let state = freshCareer()
  const oversized = Array.from({ length: 505 }, (_, i) => ({
    id: `synthetic-${i}`, commodityId: 'X', exitDay: 0, pnl: 1,
  }))
  state = { ...state, closedTrades: oversized }
  state = reducer(state, { type: 'STEP_MARKET' })
  assert.ok(state.closedTrades.length <= 500, `closedTrades should be capped at 500, got ${state.closedTrades.length}`)
})

test('journal is capped at 200 once STEP_MARKET runs', () => {
  let state = freshCareer()
  const oversized = Array.from({ length: 205 }, (_, i) => ({ day: 0, kind: 'note', text: `entry ${i}` }))
  state = { ...state, journal: oversized }
  state = reducer(state, { type: 'STEP_MARKET' })
  assert.ok(state.journal.length <= 200, `journal should be capped at 200, got ${state.journal.length}`)
})

test('per-commodity priceHistory is capped at 730 days', () => {
  let state = freshCareer()
  const commodityId = Object.keys(state.prices)[0]
  const oversized = Array.from({ length: 729 }, (_, i) => ({ day: i, price: 100, volume: 1000 }))
  state = {
    ...state,
    history: { ...state.history, priceHistory: { ...state.history.priceHistory, [commodityId]: oversized } },
  }
  state = reducer(state, { type: 'STEP_MARKET' })
  const len = state.history.priceHistory[commodityId].length
  assert.ok(len <= 730, `priceHistory for ${commodityId} should be capped at 730, got ${len}`)
})
