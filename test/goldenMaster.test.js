import test from 'node:test'
import assert from 'node:assert/strict'
import { loadStore, closeStore } from '../scripts/testHelpers/loadStore.mjs'

// Golden master (remediation plan S9, step 1): pins today's reducer behavior
// across a realistic 200-day run with a handful of trades, so a future
// refactor (e.g. extracting STEP_MARKET's phases into pure engine/dayStep/*.js
// functions) has a concrete regression signal instead of "the game still
// feels right." This is deliberately NOT a full-state snapshot — journal/
// gossip/narrative text and position ids are excluded on purpose (see
// scripts/testHelpers/loadStore.mjs's header for why full determinism of those requires
// stubbing Math.random for the whole run, which this test does, but locking
// their exact TEXT to a fixture would make the test brittle against harmless
// flavor-copy tweaks). Only economically meaningful, numeric fields are
// pinned: day/rank progression, cash, equity, trade outcomes, specific
// commodity prices, and core stats.
//
// If this test fails after an intentional gameplay change (not a refactor),
// regenerate the fixture by running the scripted sequence below and updating
// EXPECTED — do not loosen the tolerances to make it pass silently.
//
// Repinned when the summer-internship rank was retired and careers began on
// the graduate programme: the scripted run now starts one rung higher, so
// rank-derived sizing (maxSizePct 5 -> 8, bookSize 10k -> 25k) scales the
// same two scripted trades' P&L by ~1.67x. Prices, day count, stats risk /
// knowledge and journal length are unchanged, which is what confirms only
// the entry rank moved.

const { newCareer, reducer, totalEquity } = await loadStore()

test.after(closeStore)

function runScriptedCareer() {
  const origRandom = Math.random
  const origDateNow = Date.now
  Math.random = () => 0.42
  Date.now = () => 1_700_000_000_000
  try {
    let state = newCareer({ name: 'Golden Master', identity: 'disciplined', slot: null, seedId: 'baseline' })
    const ids = Object.keys(state.prices)
    const commodityA = ids[0]
    const commodityB = ids[3]

    for (let day = 1; day <= 200; day++) {
      state = reducer(state, { type: 'STEP_MARKET' })
      if (day === 5) {
        state = reducer(state, {
          type: 'OPEN_POSITION',
          payload: { commodityId: commodityA, direction: 'long', sizePct: 5, leverage: 1, reasoning: 'golden master trade A open, reasoning padded to earn the bonus tier here' },
        })
      }
      if (day === 20 && state.positions.length > 0) {
        state = reducer(state, { type: 'CLOSE_POSITION', id: state.positions[0].id })
      }
      if (day === 50) {
        state = reducer(state, {
          type: 'OPEN_POSITION',
          payload: { commodityId: commodityB, direction: 'short', sizePct: 8, leverage: 1, reasoning: 'golden master trade B open, reasoning padded to earn the bonus tier here' },
        })
      }
      if (day === 90 && state.positions.length > 0) {
        state = reducer(state, { type: 'CLOSE_POSITION', id: state.positions[0].id })
      }
    }
    return { state, commodityA, commodityB }
  } finally {
    Math.random = origRandom
    Date.now = origDateNow
  }
}

const EXPECTED = {
  dayIndex: 565,
  rank: 'graduate',
  cash: 47588.80,
  totalEquity: 47588.80,
  positionsCount: 0,
  closedTradesCount: 2,
  closedTradesPnlSum: -2411.20,
  priceA: 149.9517,
  priceB: 54.1256,
  statsRet: -4.82,
  // Re-pinned when energy was deleted (P0.4). The weekly "keep energy above
  // 40%" challenge paid +1 risk and was the only field this moved — cash,
  // equity, prices, ranks and trade outcomes are all unchanged, which is the
  // signal that removing energy did not disturb the economy.
  //
  // Re-pinned for M2 (the physical oil chain): the crude-group variables
  // eia/refinery are now derived from the chain and geo/freight carry its
  // chokepoint premiums, so commodity A (crude-complex) walked a different
  // path — priceA, the trade-A P&L and the cash/ret it feeds all moved.
  // priceB is UNCHANGED, which is the proof that non-patched variables and
  // every rng stream landed exactly where they always did.
  statsRisk: 17.5,
  statsKnowledge: 13,
  journalLength: 4,
}

test('golden master: 200-day scripted career matches the pinned baseline', () => {
  const { state, commodityA, commodityB } = runScriptedCareer()
  const snapshot = {
    dayIndex: state.dayIndex,
    rank: state.rank,
    cash: Math.round(state.cash * 100) / 100,
    totalEquity: Math.round(totalEquity(state) * 100) / 100,
    positionsCount: state.positions.length,
    closedTradesCount: state.closedTrades.length,
    closedTradesPnlSum: Math.round(state.closedTrades.reduce((s, t) => s + t.pnl, 0) * 100) / 100,
    priceA: Math.round(state.prices[commodityA] * 10000) / 10000,
    priceB: Math.round(state.prices[commodityB] * 10000) / 10000,
    statsRet: Math.round(state.stats.ret * 100) / 100,
    statsRisk: Math.round(state.stats.risk * 100) / 100,
    statsKnowledge: state.stats.knowledge,
    journalLength: state.journal.length,
  }
  assert.deepEqual(snapshot, EXPECTED)
})

test('golden master run never produces NaN/Infinity anywhere in prices or equity', () => {
  const { state } = runScriptedCareer()
  for (const [id, price] of Object.entries(state.prices)) {
    assert.ok(Number.isFinite(price), `${id} price must be finite`)
  }
  assert.ok(Number.isFinite(totalEquity(state)))
  assert.ok(Number.isFinite(state.cash))
})

test('golden master run is itself deterministic — running it twice gives identical results', () => {
  const a = runScriptedCareer().state
  const b = runScriptedCareer().state
  assert.equal(a.dayIndex, b.dayIndex)
  assert.equal(a.cash, b.cash)
  assert.deepEqual(a.prices, b.prices)
  assert.equal(a.closedTrades.length, b.closedTrades.length)
})
