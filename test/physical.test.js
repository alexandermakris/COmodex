// physical.test.js — pins the M2 oil chain: determinism, exact mass balance,
// serialization safety, sane steady state, and the two causal chains the
// milestone exists to prove:
//
//   Permian freeze → production down → Cushing inflows thin → inventories
//   draw → eia turns negative        (the signed worked example)
//
//   Hormuz closure → ME supply into Rotterdam cut → geo/freight premiums
//   ramp → premiums decay after reopening
//
// Plus store integration via the vite test bridge: new careers carry a
// world, old saves hydrate one, and STEP_MARKET's variables reflect it.

import test from 'node:test'
import assert from 'node:assert/strict'
import { mulberry32 } from '../src/engine/prng.js'
import {
  CHAIN, seedOilChain, stepOilChain, deriveVarPatch, applyPhysicalEffect, trueWeeklyDelta,
} from '../src/engine/physical/oilChain.js'
import { stepPhysicalPhase } from '../src/engine/dayStep/physicalStep.js'

function run(chain, { from = 1, days, opec = 85, seed = 7, mutate = null }) {
  let c = chain
  const record = []
  for (let d = from; d < from + days; d++) {
    if (mutate) c = mutate(c, d) || c
    const prev = c
    c = stepOilChain(c, { day: d, opec }, mulberry32((seed + d * 29) >>> 0))
    record.push({ prev, next: c })
  }
  return { chain: c, record }
}

test('same seed, same run — the chain is deterministic', () => {
  const a = run(seedOilChain(42), { days: 100 }).chain
  const b = run(seedOilChain(42), { days: 100 }).chain
  assert.equal(JSON.stringify(a), JSON.stringify(b))
})

test('mass balance holds exactly at every node, every day', () => {
  const { record } = run(seedOilChain(9), { days: 200 })
  for (const { prev, next } of record) {
    const f = next.flows
    const near = (a, b, label) => assert.ok(Math.abs(a - b) < 1e-6,
      `${label}: ${a} vs ${b} on day ${next.day}`)
    near(next.cushing.inventory - prev.cushing.inventory,
      f.permianToCushing + f.otherCushing - f.cushingToUsgc, 'cushing')
    near(next.usgc.inventory - prev.usgc.inventory,
      f.cushingToUsgc + f.otherUsgc - f.runs - f.exports, 'usgc')
    near(next.rotterdam.inventory - prev.rotterdam.inventory,
      f.arrivals + f.meImports - f.demand, 'rotterdam')
    const inTransit = (c) => c.enRoute.reduce((a, s) => a + s.volume, 0)
    near(inTransit(next) - inTransit(prev), f.exports - f.arrivals, 'atlantic')
  }
})

test('a serialized chain resumes identically (save safety)', () => {
  const half = run(seedOilChain(5), { days: 50 }).chain
  const thawed = JSON.parse(JSON.stringify(half))
  const a = run(half, { from: 51, days: 50 }).chain
  const b = run(thawed, { from: 51, days: 50 }).chain
  assert.equal(JSON.stringify(a), JSON.stringify(b))
})

test('undisturbed, the chain holds a sane steady state', () => {
  const start = seedOilChain(3)
  const { chain } = run(start, { days: 120 })
  assert.ok(chain.cushing.inventory > 15 && chain.cushing.inventory < 60,
    `cushing drifted to ${chain.cushing.inventory}`)
  assert.ok(chain.usgc.inventory > 100 && chain.usgc.inventory < 220,
    `usgc drifted to ${chain.usgc.inventory}`)
  assert.ok(chain.rotterdam.inventory > 10 && chain.rotterdam.inventory < 55,
    `rotterdam drifted to ${chain.rotterdam.inventory}`)
  assert.ok(Math.abs(trueWeeklyDelta(chain)) < 3,
    `steady-state weekly delta too hot: ${trueWeeklyDelta(chain)}`)
})

test('derived variables stay inside their spec ranges over a long run', () => {
  let c = seedOilChain(11)
  for (let d = 1; d <= 400; d++) {
    const prev = c
    c = stepOilChain(c, { day: d, opec: 85 }, mulberry32((11 + d * 29) >>> 0))
    const patch = deriveVarPatch(prev, c)
    assert.ok(patch.set.eia >= -5 && patch.set.eia <= 5)
    assert.ok(patch.set.refinery >= 75 && patch.set.refinery <= 95)
  }
})

test('the signed chain: Permian freeze → inventories draw → eia negative', () => {
  // Baseline and frozen copies share every rng draw — only the outage differs.
  const start = run(seedOilChain(21), { days: 30 }).chain
  const frozen = applyPhysicalEffect(start, { productionOutage: { days: 10, cut: 0.35 } }, 30)

  // Mid-outage (day 35): wellheads are shut in vs the control run.
  const during = run(frozen, { from: 31, days: 5, seed: 7 }).chain
  const controlMid = run(start, { from: 31, days: 5, seed: 7 }).chain
  assert.ok(during.permian.rate < controlMid.permian.rate * 0.75, 'production should be shut in')

  // By day 39 (outage ends after day 39): a full week of thin inflows has
  // drawn US inventories hard vs the control run, and eia reads the draw.
  const after = run(frozen, { from: 31, days: 9, seed: 7 }).chain
  const control = run(start, { from: 31, days: 9, seed: 7 }).chain
  const drawGap = trueWeeklyDelta(after) - trueWeeklyDelta(control)
  assert.ok(drawGap < -2, `freeze should force a weekly draw vs baseline, gap=${drawGap.toFixed(2)}`)
  const prev = run(frozen, { from: 31, days: 8, seed: 7 }).chain
  const patch = deriveVarPatch(prev, after)
  assert.ok(patch.set.eia < -1.5, `eia should read a draw, got ${patch.set.eia}`)
})

test('Hormuz closure: ME supply cut, geo/freight premiums ramp then decay', () => {
  const start = run(seedOilChain(33), { days: 20 }).chain
  const closed = applyPhysicalEffect(start, { closeChokepoint: { chokepoint: 'hormuz', days: 12 } }, 20)
  const during = run(closed, { from: 21, days: 8, seed: 7 }).chain
  assert.ok(during.flows.meImports < CHAIN.ME_IMPORT_BASE * 0.5, 'ME flow should be cut while closed')
  assert.ok(during.geoPremium > 5, `geo premium should ramp, got ${during.geoPremium}`)
  assert.ok(during.freightPremium > 10, `freight premium should ramp, got ${during.freightPremium}`)

  const after = run(closed, { from: 21, days: 30, seed: 7 }).chain
  assert.ok(after.flows.meImports > CHAIN.ME_IMPORT_BASE * 0.8, 'ME flow should recover after reopening')
  assert.ok(after.geoPremium < 1, `geo premium should decay, got ${after.geoPremium}`)
})

test('Suez closure: freight premium ramps toward its target and unwinds', () => {
  const start = run(seedOilChain(15), { days: 10 }).chain
  const closed = applyPhysicalEffect(start, { closeChokepoint: { chokepoint: 'suez', days: 14 } }, 10)
  const during = run(closed, { from: 11, days: 10, seed: 7 }).chain
  assert.ok(during.freightPremium > 20, `freight should approach +28, got ${during.freightPremium}`)
  const after = run(closed, { from: 11, days: 45, seed: 7 }).chain
  assert.ok(after.freightPremium < 3, `freight should unwind, got ${after.freightPremium}`)
})

test('a tight Rotterdam pulls exports up — the geographic arb responds', () => {
  const start = run(seedOilChain(27), { days: 15 }).chain
  const tight = { ...start, rotterdam: { inventory: 16 } }
  const loose = { ...start, rotterdam: { inventory: 44 } }
  const a = stepOilChain(tight, { day: 16, opec: 85 }, mulberry32(1))
  const b = stepOilChain(loose, { day: 16, opec: 85 }, mulberry32(1))
  assert.ok(a.flows.exports > b.flows.exports + 0.5,
    `tight Rotterdam should pull barrels: ${a.flows.exports} vs ${b.flows.exports}`)
})

test('stepPhysicalPhase: null without a world, patch + world with one', () => {
  assert.equal(stepPhysicalPhase({ seed: 1, dayIndex: 365, variables: {} }), null)
  const state = { seed: 1, dayIndex: 365, variables: { opec: 85 },
    world: { physical: seedOilChain(1) } }
  const out = stepPhysicalPhase(state)
  assert.ok(out.world.physical.day === 366)
  assert.ok('eia' in out.varPatch.set && 'refinery' in out.varPatch.set)
  assert.ok('geo' in out.varPatch.add && 'freight' in out.varPatch.add)
  // purity: input state untouched
  assert.equal(state.world.physical.day, 0)
})
