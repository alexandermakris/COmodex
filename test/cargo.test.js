// cargo.test.js — pins the M4 physical obligation: the deterministic voyage
// lifecycle, demurrage that genuinely runs, the three priced calls at the
// anchorage, Ops taking the call when the player sits on it, the Advance
// integration (action blocks, milestones notable), the recurring cadence,
// and the derived mail.

import test from 'node:test'
import assert from 'node:assert/strict'
import { stepCargoPhase } from '../src/engine/dayStep/cargoStep.js'
import { decideCargo, activeCargo, decisionOptions, CARGO } from '../src/engine/cargo.js'
import { classifyDay } from '../src/engine/advance.js'
import { buildMailbox } from '../src/engine/mailbox.js'

const START = 365

function baseState(over = {}) {
  return {
    seed: 42, dayIndex: START, firmId: 'halloran', cityId: 'CHICAGO', rank: 'graduate',
    prices: { CRUDE: 80 }, history: { priceHistory: {} }, positions: [],
    closedTrades: [], calendar: { upcoming: [] },
    world: { physical: { freightPremium: 0 } },
    cargoes: [], careerTimeline: [],
    ...over,
  }
}

// Drive the cargo phase day by day, with an optional per-day hook (to make
// the delegated call, exactly as the reducer would).
function runDays(state, from, to, hook = null) {
  let cargoes = state.cargoes
  for (let day = from; day <= to; day++) {
    cargoes = stepCargoPhase({ ...state, cargoes, dayIndex: day }, day).cargoes
    if (hook) {
      const changed = hook(cargoes, day)
      if (changed) cargoes = changed
    }
  }
  return cargoes
}

test('the first nomination lands a few days in, and the voyage runs its arc', () => {
  const s = baseState()
  const cargoes = runDays(s, START + 1, START + 40, (cs, day) => {
    const c = cs[cs.length - 1]
    if (c?.status === 'decisionPending' && !c.decision) {
      return [...cs.slice(0, -1), decideCargo(c, 'wait', day)]
    }
    return null
  })
  const c = cargoes[0]
  assert.ok(c, 'a cargo should have been nominated')
  assert.equal(c.status, 'settled')
  assert.ok(c.berthDay >= c.laycanStart)
  assert.ok(c.sailedDay > c.berthDay)
  assert.ok(c.arrivedDay >= c.sailedDay + CARGO.TRANSIT_DAYS)
  assert.ok(c.settledDay > c.arrivedDay)
  assert.equal(c.decision.chosen, 'wait')
  assert.ok(c.demurrageDays >= c.queueActual - 1, 'the wait must cost demurrage days')
  assert.ok(c.costs.demurrage === c.demurrageDays * CARGO.DEMURRAGE_PER_DAY)
  assert.ok(c.result && typeof c.result.vsBudget === 'number')
  assert.ok(c.loadedPrice === 80)
})

test('same seed, same voyage — the cargo is deterministic', () => {
  const run = () => runDays(baseState(), START + 1, START + 25)
  assert.equal(JSON.stringify(run()), JSON.stringify(run()))
})

test('lightering stops the clock at a fixed price', () => {
  const s = baseState()
  const cargoes = runDays(s, START + 1, START + 40, (cs, day) => {
    const c = cs[cs.length - 1]
    if (c?.status === 'decisionPending' && !c.decision) {
      return [...cs.slice(0, -1), decideCargo(c, 'lighter', day)]
    }
    return null
  })
  const c = cargoes[0]
  assert.equal(c.status, 'settled')
  assert.equal(c.costs.lightering, CARGO.LIGHTERING_COST)
  assert.equal(c.decision.chosen, 'lighter')
  // Deciding the day of arrival means no demurrage ever accrued.
  assert.equal(c.costs.demurrage, 0)
})

test('selling at anchor books the discount', () => {
  const s = baseState()
  const cargoes = runDays(s, START + 1, START + 40, (cs, day) => {
    const c = cs[cs.length - 1]
    if (c?.status === 'decisionPending' && !c.decision) {
      return [...cs.slice(0, -1), decideCargo(c, 'discount', day)]
    }
    return null
  })
  const c = cargoes[0]
  assert.equal(c.costs.discount, Math.round(CARGO.DISCOUNT_PER_BBL * c.qtyBbl))
})

test('sit on the call and Ops makes it for you — demurrage running all the while', () => {
  const cargoes = runDays(baseState(), START + 1, START + 45)  // no hook: never decide
  const c = cargoes[0]
  assert.equal(c.status, 'settled')
  assert.equal(c.decision.chosen, 'wait')
  assert.equal(c.decision.byOps, true)
  assert.ok(c.costs.demurrage >= (CARGO.DECISION_GRACE_DAYS - 1) * CARGO.DEMURRAGE_PER_DAY,
    'the indecision itself must have cost demurrage')
})

// Walk forward until the cargo reaches a status (returns {cargoes, day}).
function runUntil(status, maxDay = START + 40) {
  const s = baseState()
  let cargoes = s.cargoes
  for (let day = START + 1; day <= maxDay; day++) {
    cargoes = stepCargoPhase({ ...s, cargoes, dayIndex: day }, day).cargoes
    if (cargoes[cargoes.length - 1]?.status === status) return { cargoes, day }
  }
  assert.fail(`cargo never reached ${status} by day ${maxDay}`)
}

test('the anchorage call blocks Advance; milestones are notable; settled is quiet', () => {
  const s = baseState()
  const { cargoes, day: pendingDay } = runUntil('decisionPending')
  const c = cargoes[cargoes.length - 1]
  assert.equal(c.status, 'decisionPending')
  const pending = classifyDay({ ...s, cargoes, dayIndex: pendingDay })
  assert.equal(pending.tier, 'action')
  assert.equal(pending.reasons[0].kind, 'cargo-decision')
  assert.equal(pending.reasons[0].route, 'cargo')
  assert.ok(pending.reasons[0].cta)

  // Hardening: sailing is a state change, not an interruption — it mails
  // home and the runner keeps going.
  const sailDay = c.sailedDay
  const atSail = runDays(baseState(), START + 1, sailDay)
  const cls = classifyDay({ ...s, cargoes: atSail, dayIndex: sailDay })
  assert.ok(!cls.reasons.some(r => r.kind === 'cargo'), 'sailing must not interrupt')

  // The settle IS the interruption — the consequence, once.
  const done = runDays(baseState(), START + 1, START + 45)
  const settleDay = done[0].settledDay
  const atSettle = runDays(baseState(), START + 1, settleDay)
  const settleCls = classifyDay({ ...s, cargoes: atSettle, dayIndex: settleDay })
  assert.ok(settleCls.reasons.some(r => r.kind === 'cargo' && r.label.includes('settled')))

  // And a long-settled cargo asks nothing of the player.
  const quiet = classifyDay({ ...s, cargoes: done, dayIndex: START + 45 })
  assert.ok(!quiet.reasons.some(r => r.kind?.startsWith('cargo')))
})

test('the obligation recurs: a fresh nomination lands after the settle gap', () => {
  const cargoes = runDays(baseState(), START + 1, START + 45 + CARGO.NEXT_CARGO_GAP + 40)
  assert.ok(cargoes.length >= 2, 'a second cargo should have been nominated')
  assert.equal(cargoes[0].status, 'settled')
})

test('decision options are priced from the voyage itself', () => {
  const { cargoes } = runUntil('decisionPending')
  const c = activeCargo({ cargoes })
  const opts = decisionOptions(c)
  assert.equal(opts.length, 3)
  assert.ok(opts.every(o => o.cost.includes('$') && o.body.length > 20))
})

test('voyage beats surface as derived Operations mail', () => {
  const s = baseState()
  const { cargoes, day } = runUntil('decisionPending')
  const mail = buildMailbox({ ...s, cargoes, dayIndex: day })
    .filter(m => m.from.startsWith('Operations') && m.route === 'cargo')
  assert.ok(mail.length >= 3, `nomination, sailing and arrival should all have mailed (got ${mail.length})`)
  assert.ok(mail.some(m => m.body.includes('delegated')))
})
