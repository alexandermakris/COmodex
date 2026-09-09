import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fillWorkingOrders, priceTicket, limitState, dayVaR, varLimitFor, onTick, depthLadder, touchFor,
} from '../src/engine/terminal.js'
import { CONTRACTS, tickValue, notionalFor } from '../src/data/contracts.js'

// The trading terminal encodes real futures rules. These pin the ones that
// are easy to get subtly wrong and impossible to notice by eye.

const base = () => ({
  rank: 'graduate', cash: 50000, dayIndex: 400, positions: [], variables: {},
  prices: { WHEAT: 1417, CRUDE: 82 },
  history: { priceHistory: { WHEAT: [], CRUDE: [] } },
  workingOrders: [],
})

test('notional comes from contract size, never from the tick multiplier', () => {
  const spec = CONTRACTS.WHEAT
  // 1 lot of wheat = 5,000 bu quoted in cents: 5,000 × 1417 ÷ 100.
  assert.equal(Math.round(notionalFor(spec, 1, 1417)), 70850)
  // The classic error is deriving notional from the multiplier, which would
  // make margin exceed notional. Margin must stay a fraction of the contract.
  assert.ok(spec.im < notionalFor(spec, 1, 1417),
    'initial margin must be far below notional')
})

test('tick value is derived from the spec, matching the real CBOT wheat tick', () => {
  // 5,000 bu × ¼ cent ÷ 100 = $12.50 a tick.
  assert.equal(tickValue(CONTRACTS.WHEAT), 12.5)
  assert.equal(tickValue(CONTRACTS.CRUDE), 10)      // 1,000 bbl × $0.01
  assert.equal(tickValue(CONTRACTS.GOLD), 10)       // 100 oz × $0.10
})

test('margin is fixed dollars per lot, scaling linearly and never as a percentage', () => {
  const s = base()
  const one = priceTicket(s, 'WHEAT', 1, 1417)
  const three = priceTicket(s, 'WHEAT', 3, 1417)
  assert.equal(one.margin, CONTRACTS.WHEAT.im)
  assert.equal(three.margin, CONTRACTS.WHEAT.im * 3)
  // Tripling the lots triples notional too — margin is not a % of notional,
  // so the ratio between them is a constant, not a rate.
  assert.ok(Math.abs(three.notional / one.notional - 3) < 1e-9)
})

test('VaR is 1-day 95% and the desk limit is 10% of the book', () => {
  const s = base()
  const notional = 70850
  assert.ok(Math.abs(dayVaR(notional, 13.5) - (notional * 0.135 / Math.sqrt(252) * 1.65)) < 1e-6)
  // A graduate's book is 25,000, so the desk's VaR limit is 2,500.
  assert.equal(varLimitFor(s), 2500)
})

test('an oversized order is rejected, not silently clamped', () => {
  const s = base()
  assert.equal(priceTicket(s, 'WHEAT', 1, 1417).reject, null)
  // 10 lots: the margin is still affordable ($23,100 of $50,000), so VaR is
  // the binding constraint — this is the case the desk limit exists for.
  const onVaR = priceTicket(s, 'WHEAT', 10, 1417)
  assert.ok(!onVaR.overMargin, 'margin must not be the binding constraint here')
  assert.equal(onVaR.reject, 'OVER DESK VaR LIMIT')
  // Far larger and you cannot post the margin at all; that blocker is reported
  // first because it is the more fundamental one.
  assert.equal(priceTicket(s, 'WHEAT', 40, 1417).reject, 'INSUFFICIENT MARGIN')
})

test('daily price limits lock grain markets and leave energy untouched', () => {
  const s = base()
  const settle = 1417
  s.history.priceHistory.WHEAT = [{ day: 398, price: settle }, { day: 399, price: settle }]
  const lim = CONTRACTS.WHEAT.limit
  assert.equal(limitState(s, 'WHEAT', settle).locked, false)
  const up = limitState(s, 'WHEAT', settle + lim)
  assert.equal(up.locked, true)
  assert.equal(up.limitBid, true, 'at limit up the market is bid with no offers')
  const dn = limitState(s, 'WHEAT', settle - lim)
  assert.equal(dn.locked, true)
  assert.equal(dn.limitBid, false, 'at limit down the market is offered with no bids')
  // Energy has no daily limit at all.
  assert.equal(limitState(s, 'CRUDE', 82).has, false)
})

test('a locked market refuses the ticket outright', () => {
  const s = base()
  s.history.priceHistory.WHEAT = [{ day: 398, price: 1417 }, { day: 399, price: 1417 }]
  const at = 1417 + CONTRACTS.WHEAT.limit
  assert.equal(priceTicket(s, 'WHEAT', 1, at).reject, 'LIMIT BID — NO OFFERS')
})

test('the depth ladder can only sit on real tick boundaries', () => {
  const s = base()
  const touch = touchFor(s, 'WHEAT', 1417.25)
  const tick = CONTRACTS.WHEAT.tick
  assert.equal(touch.ask - touch.bid, tick, 'the touch is one tick wide')
  for (const level of depthLadder(s, 'WHEAT', touch)) {
    for (const px of [level.bidPx, level.askPx]) {
      assert.ok(Math.abs(px - onTick(px, tick)) < 1e-9, `${px} is off-tick`)
    }
  }
})

test('resting orders fill only when the session trades through them', () => {
  const s = base()
  s.workingOrders = [{ id: 'W-1', side: 'BUY', lots: 1, commodityId: 'WHEAT', code: 'ZWH7', px: 1400, type: 'LMT' }]
  assert.equal(fillWorkingOrders(s, { WHEAT: 1417 }, 401).filled.length, 0, 'no cross, no fill')

  const crossed = fillWorkingOrders(s, { WHEAT: 1395 }, 401)
  assert.equal(crossed.filled.length, 1)
  assert.equal(crossed.workingOrders.length, 0)
  const f = crossed.filled[0]
  assert.equal(f.direction, 'long')
  // A filled order must produce exactly the position a clicked order would:
  // qty × entry is the notional, which is what keeps P&L honest downstream.
  assert.ok(Math.abs(f.qty * f.entryPrice - f.notional) < 1e-6)
  assert.equal(f.margin, CONTRACTS.WHEAT.im)

  const sell = fillWorkingOrders(
    { ...s, workingOrders: [{ ...s.workingOrders[0], side: 'SELL', px: 1450 }] },
    { WHEAT: 1460 }, 401)
  assert.equal(sell.filled[0].direction, 'short')
})

test('a resting order will not breach the position limit or the margin while you sleep', () => {
  const s = base()
  s.workingOrders = [{ id: 'W-1', side: 'BUY', lots: 1, commodityId: 'WHEAT', code: 'ZWH7', px: 1400, type: 'LMT' }]
  const full = fillWorkingOrders({ ...s, positions: [{ id: 'x', margin: 2310 }] }, { WHEAT: 1395 }, 401)
  assert.equal(full.filled.length, 0)
  assert.equal(full.workingOrders.length, 1, 'it stays working rather than being cancelled')

  const broke = fillWorkingOrders({ ...s, cash: 1000 }, { WHEAT: 1395 }, 401)
  assert.equal(broke.filled.length, 0)
  assert.equal(broke.workingOrders.length, 1)
})
