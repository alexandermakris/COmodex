import test from 'node:test'
import assert from 'node:assert/strict'
import { settleOption } from '../src/engine/options.js'

const call = { optionKind: 'call', strike: 100, entryPrice: 100, notional: 10_000, premium: 1_000 }
const put = { optionKind: 'put', strike: 100, entryPrice: 100, notional: 10_000, premium: 1_000 }

test('worthless calls and puts have no settlement cash flow after premium payment', () => {
  assert.deepEqual(settleOption(call, 90), { payoff: 0, pnl: -1_000 })
  assert.deepEqual(settleOption(put, 110), { payoff: 0, pnl: -1_000 })
})

test('in-the-money calls settle their payoff once', () => {
  assert.deepEqual(settleOption(call, 110), { payoff: 5_000, pnl: 4_000 })
})

test('in-the-money puts settle their payoff once', () => {
  assert.deepEqual(settleOption(put, 90), { payoff: 5_000, pnl: 4_000 })
})
