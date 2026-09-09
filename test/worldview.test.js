// worldview.test.js — pins the W1 world layer: the globe's data feed comes
// from belief + public fact only, confidence maps to ring visuals, chain
// disruptions surface as public news, and neither the WorldView nor the
// shared intel components can touch physical truth.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mulberry32 } from '../src/engine/prng.js'
import { seedOilChain, stepOilChain, applyPhysicalEffect } from '../src/engine/physical/oilChain.js'
import { seedIntel, worldView, WORLD_GEO } from '../src/engine/firmIntel.js'

function stateAt(day, seed = 7, mutateChain = null) {
  let chain = seedOilChain(seed)
  for (let d = 1; d <= day; d++) chain = stepOilChain(chain, { day: d, opec: 85 }, mulberry32((seed + d * 29) >>> 0))
  if (mutateChain) chain = mutateChain(chain)
  return { dayIndex: day, world: { physical: chain, intel: seedIntel(chain, seed, day) } }
}

test('worldView: every chain location carries a confidence ring, geography is fixed', () => {
  const view = worldView(stateAt(40))
  for (const portId of Object.keys(WORLD_GEO.portToNode)) {
    const ring = view.rings[portId]
    assert.ok(ring && ring.frac > 0 && ring.frac <= 1 && ring.color, `${portId} needs a ring`)
  }
  assert.equal(WORLD_GEO.extraPorts.length, 2)          // Permian + Cushing inland
  assert.equal(WORLD_GEO.pipelineRoutes.length, 2)      // the two pipeline legs
  assert.equal(worldView({ dayIndex: 40 }), null)       // no world, no view
})

test('ring size follows effective confidence — fresher intel, fuller ring', () => {
  const s = stateAt(60)
  s.world.intel.beliefs.cushingInv = { estimate: 33, quality: 'high', observedDay: 60, source: 'Operations' }
  const fresh = worldView({ ...s, dayIndex: 60 }).rings.cushing
  const stale = worldView({ ...s, dayIndex: 76 }).rings.cushing
  assert.ok(fresh.frac > stale.frac, `ring should shrink with staleness: ${fresh.frac} vs ${stale.frac}`)
})

test('chokepoint closures surface as disruptions (public news, not a leak)', () => {
  const open = worldView(stateAt(30))
  assert.deepEqual(open.disruptions, [])
  const closed = worldView(stateAt(30, 7,
    c => applyPhysicalEffect(c, { closeChokepoint: { chokepoint: 'hormuz', days: 10 } }, 29)))
  assert.deepEqual(closed.disruptions, ['hormuz'])
})

test('NO LEAK: world view + shared intel components never touch physical truth', () => {
  for (const file of ['WorldView.jsx', 'IntelShared.jsx']) {
    const src = readFileSync(new URL(`../src/components/career/${file}`, import.meta.url), 'utf8')
    assert.ok(!src.includes('world.physical'), `${file} must not read world.physical`)
    assert.ok(!src.includes('physical/oilChain'), `${file} must not import the chain`)
  }
  const world = readFileSync(new URL('../src/components/career/WorldView.jsx', import.meta.url), 'utf8')
  assert.ok(world.includes('worldView'), 'WorldView must read through worldView()')
  // The dead metrics stay dead: the restored globe is never fed them.
  for (const fake of ['congestion', 'rivalCounts', 'routePnl']) {
    assert.ok(!world.includes(fake), `WorldView must not resurrect ${fake}`)
  }
})
