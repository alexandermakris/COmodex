// intel.test.js — pins the M3 belief layer: truth/belief separation, seeded
// determinism, source behavior (Operations vs Broker), latency through the
// normal day step, the EIA print correction, and the no-leak rule that the
// Intel UI may never read physical truth directly.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mulberry32 } from '../src/engine/prng.js'
import { seedOilChain, stepOilChain } from '../src/engine/physical/oilChain.js'
import {
  INTEL_METRICS, INTEL_NODES, intelProfileForFirm,
  observe, seedIntel, stepIntel, askOperations, callBroker, applyEiaPrint, intelView,
} from '../src/engine/firmIntel.js'
import { buildMailbox } from '../src/engine/mailbox.js'

const profile = intelProfileForFirm()

function chainAt(day, seed = 7) {
  let c = seedOilChain(seed)
  for (let d = 1; d <= day; d++) c = stepOilChain(c, { day: d, opec: 85 }, mulberry32((seed + d * 29) >>> 0))
  return c
}

test('observation is deterministic and never exact truth', () => {
  const chain = chainAt(30)
  const a = observe(chain, 'cushingInv', 30, 42, 'ops', profile)
  const b = observe(chain, 'cushingInv', 30, 42, 'ops', profile)
  assert.deepEqual(a, b)
  assert.notEqual(a.estimate, chain.cushing.inventory, 'even Operations carries residual error')
  assert.equal(a.quality, 'high')
})

test('the broker and Operations genuinely behave differently', () => {
  const chain = chainAt(30)
  const ops = observe(chain, 'cushingInv', 30, 42, 'ops', profile)
  const broker = observe(chain, 'cushingInv', 30, 42, 'broker', profile)
  assert.notEqual(ops.estimate, broker.estimate)
  assert.equal(broker.quality, 'medium')
  // The broker's error includes a systematic lean the size of the bias term —
  // across many seeds their average miss must be materially worse than ops'.
  let opsErr = 0, brokerErr = 0
  for (let s = 1; s <= 40; s++) {
    opsErr += Math.abs(observe(chain, 'cushingInv', 30, s, 'ops', profile).estimate - chain.cushing.inventory)
    brokerErr += Math.abs(observe(chain, 'cushingInv', 30, s, 'broker', profile).estimate - chain.cushing.inventory)
  }
  assert.ok(brokerErr > opsErr * 1.3, `broker should miss worse on average: ${brokerErr.toFixed(1)} vs ${opsErr.toFixed(1)}`)
})

test('ASK OPERATIONS is queued, single-flight, and lands the next day via the step', () => {
  const chain = chainAt(50)
  let intel = seedIntel(chain, 9, 50)
  intel = askOperations(intel, 'usgc', 50)
  assert.deepEqual(intel.pendingOps, { node: 'usgc', day: 50 })
  // second request while one is in flight: ignored
  const again = askOperations(intel, 'cushing', 50)
  assert.equal(again.pendingOps.node, 'usgc')
  // same-day step does NOT resolve it (latency is real)…
  intel = stepIntel(intel, chain, 50, 9)
  assert.ok(intel.pendingOps, 'must not resolve the day it was asked')
  // …the next morning does: beliefs refresh from Operations, a report lands.
  const next = stepOilChain(chain, { day: 51, opec: 85 }, mulberry32((7 + 51 * 29) >>> 0))
  intel = stepIntel(intel, next, 51, 9)
  assert.equal(intel.pendingOps, null)
  assert.equal(intel.opsReports.length, 1)
  assert.equal(intel.opsReports[0].node, 'usgc')
  for (const key of INTEL_NODES.usgc.metrics) {
    assert.equal(intel.beliefs[key].source, 'Operations')
    assert.equal(intel.beliefs[key].observedDay, 51)
  }
})

test('CALL BROKER is instant but seeded per day — repeat calls change nothing', () => {
  const chain = chainAt(50)
  let intel = seedIntel(chain, 9, 50)
  const once = callBroker(intel, chain, 'cushing', 50, 9)
  const twice = callBroker(once, chain, 'cushing', 50, 9)
  assert.equal(once.beliefs.cushingInv.source, 'Broker desk')
  assert.deepEqual(once.beliefs.cushingInv, twice.beliefs.cushingInv)
})

test('the EIA print corrects belief and remembers what the desk believed', () => {
  const chain = chainAt(60)
  let intel = seedIntel(chain, 9, 60)
  intel = stepIntel(intel, chain, 60, 9)  // desk nowcast on the board
  const priorCall = intel.beliefs.weeklyDelta.estimate
  intel = applyEiaPrint(intel, chain, { day: 60, actual: -4.3, expected: 0.9 }, 9)
  assert.equal(intel.beliefs.weeklyDelta.estimate, -4.3)
  assert.equal(intel.beliefs.weeklyDelta.source, 'EIA print')
  assert.equal(intel.lastPrint.firmEstimate, priorCall)
  assert.equal(intel.lastPrint.actual, -4.3)
  // The public print refreshes the US storage picture too.
  assert.equal(intel.beliefs.cushingInv.source, 'EIA print')
  assert.equal(intel.beliefs.cushingInv.observedDay, 60)
})

test('confidence rots with staleness in the view', () => {
  const chain = chainAt(80)
  const intel = seedIntel(chain, 9, 60)
  intel.beliefs.cushingInv = { estimate: 33, quality: 'high', observedDay: 60, source: 'Operations' }
  const state = (day) => ({ dayIndex: day, world: { physical: chain, intel } })
  assert.equal(intelView(state(62)).metrics.cushingInv.confidence, 'high')
  assert.equal(intelView(state(69)).metrics.cushingInv.confidence, 'medium')
  assert.equal(intelView(state(76)).metrics.cushingInv.confidence, 'low')
  // …and the displayed range widens as confidence falls.
  const fresh = intelView(state(62)).metrics.cushingInv
  const stale = intelView(state(76)).metrics.cushingInv
  assert.ok(stale.hi - stale.lo > fresh.hi - fresh.lo)
})

test('intelView exposes ranges and public facts, never raw beliefs of truth', () => {
  const chain = chainAt(40)
  const intel = seedIntel(chain, 9, 40)
  const view = intelView({ dayIndex: 40, world: { physical: chain, intel } })
  for (const key of Object.keys(INTEL_METRICS)) {
    const m = view.metrics[key]
    assert.ok(m.lo < m.hi, `${key} must be a range`)
    assert.ok(m.source && m.confidence && m.ageDays >= 0)
  }
  assert.ok('hormuz' in view.public && 'suez' in view.public)
  assert.ok(view.public.freightIndex >= 100 - 1)
  assert.equal(intelView({ dayIndex: 40 }), null)
})

test('NO LEAK: the Intel page never touches physical truth or the chain module', () => {
  const src = readFileSync(new URL('../src/components/career/IntelPage.jsx', import.meta.url), 'utf8')
  assert.ok(!src.includes('world.physical'), 'IntelPage must not read world.physical')
  assert.ok(!src.includes('physical/oilChain'), 'IntelPage must not import the chain')
  assert.ok(src.includes('intelView'), 'IntelPage must read through intelView')
})

test('Operations reports surface as derived inbox mail', () => {
  const chain = chainAt(50)
  let intel = seedIntel(chain, 9, 50)
  intel = askOperations(intel, 'cushing', 50)
  intel = stepIntel(intel, chainAt(51), 51, 9)
  const state = {
    dayIndex: 51, firmId: 'sterling', rank: 'graduate', cityId: 'LONDON',
    closedTrades: [], calendar: { upcoming: [] },
    world: { physical: chain, intel },
  }
  const mail = buildMailbox(state).find(m => m.id === 'intel-ops-51-cushing')
  assert.ok(mail, 'ops report mail should exist')
  assert.ok(mail.from.startsWith('Operations'), 'ops mail is signed by Operations (named since M5)')
  assert.ok(mail.body.includes('Inventory'))
  assert.equal(mail.route, 'map')
})
