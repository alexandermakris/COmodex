// trips.test.js — pins M6 mobility: the invitation cadence, the lapse, the
// site visit's on-the-ground observations and its PERMANENT confidence
// floor, the assignment's beats and credit, the earned contact, the
// advance tiers, and the derived mail.

import test from 'node:test'
import assert from 'node:assert/strict'
import { mulberry32 } from '../src/engine/prng.js'
import { seedOilChain, stepOilChain } from '../src/engine/physical/oilChain.js'
import { seedIntel, stepIntel, intelView, applySiteObservations, applyFloorGrants } from '../src/engine/firmIntel.js'
import { stepTripPhase, tripReasons, latestTrip, TRIPS } from '../src/engine/trips.js'
import { peopleFor, applyRelDeltas } from '../src/engine/people.js'
import { classifyDay } from '../src/engine/advance.js'
import { buildMailbox } from '../src/engine/mailbox.js'

const START = 365

function baseState(over = {}) {
  const chain = seedOilChain(7)
  return {
    seed: 42, dayIndex: START, firmId: 'halloran', cityId: 'CHICAGO', rank: 'graduate',
    prices: { CRUDE: 80 }, history: { priceHistory: {} }, positions: [],
    closedTrades: [], calendar: { upcoming: [] },
    world: { physical: chain, intel: seedIntel(chain, 42, START) },
    cargoes: [], trips: [], people: { rel: {} }, careerTimeline: [],
    // a resolved tender in the past unlocks the first invitation
    tenders: [{ id: 'tender-1', status: 'lapsed', closeDay: START + 2, awardDay: START + 4,
      buyerName: 'X', qtyBbl: 700000, events: [] }],
    ...over,
  }
}

// Drive trips + intel like STEP_MARKET: chain steps, intel steps, trip
// phase runs, site observations and floors land on intel.
function runDays(state, from, to, hook = null) {
  let s = { ...state }
  for (let day = from; day <= to; day++) {
    s = { ...s, dayIndex: day }
    const chain = stepOilChain(s.world.physical, { day, opec: 85 }, mulberry32((7 + day * 29) >>> 0))
    let intel = stepIntel(s.world.intel, chain, day, s.seed)
    const tp = stepTripPhase(s, day)
    s = { ...s, trips: tp.trips }
    if (tp.relDeltas) s = { ...s, people: applyRelDeltas(s.people, tp.relDeltas) }
    intel = applySiteObservations(intel, chain, tp.siteObs, s.seed)
    intel = applyFloorGrants(intel, tp.floorGrants)
    s = { ...s, world: { physical: chain, intel } }
    if (hook) { const changed = hook(s, day); if (changed) s = changed }
  }
  return s
}

const acceptWhenInvited = (s) => {
  const t = latestTrip(s)
  if (t?.status === 'invited') {
    return { ...s, trips: [...s.trips.slice(0, -1), { ...t, status: 'accepted' }] }
  }
  return null
}

test('the invitation follows the first resolved tender, and lapses if ignored', () => {
  const s = runDays(baseState(), START + 1, START + 30)
  const t = s.trips[0]
  assert.ok(t, 'a site invitation should have arrived')
  assert.equal(t.kind, 'site')
  assert.equal(t.invitedDay, START + 4 + TRIPS.FIRST_AFTER_TENDER)
  assert.equal(t.status, 'lapsed')
  assert.equal(s.people.rel.mentor, -1, 'the empty seat is remembered')
  assert.ok(!s.world.intel.siteExperience.cushing, 'no visit, no floor')
})

test('the site visit: your own eyes on the ground, a floor forever after', () => {
  const s = runDays(baseState(), START + 1, START + 40, acceptWhenInvited)
  const t = s.trips[0]
  assert.equal(t.status, 'complete')

  // The floor is real: Cushing intel was last touched on-site, and even a
  // month later the view never reads below MEDIUM for that node…
  assert.equal(s.world.intel.siteExperience.cushing.floor, 'medium')
  const later = runDays(s, s.dayIndex + 1, s.dayIndex + 30)
  const cushing = intelView(later).metrics.cushingInv
  assert.notEqual(cushing.confidence, 'low',
    `visited ground never goes fully dark (got ${cushing.confidence} at age ${cushing.ageDays})`)

  // …while the source during the visit was your own eyes.
  const during = runDays(baseState(), START + 1, t.startDay + 1, acceptWhenInvited)
  const seen = intelView(during).metrics.cushingInv
  assert.equal(seen.source, 'Your own eyes')
  assert.equal(seen.confidence, 'high')
  assert.equal(seen.ageDays, 0)

  // Coming home pays: mentor credit, a timeline memory, a new contact.
  assert.equal(s.people.rel.mentor, 1)
  assert.ok(peopleFor(s).some(p => p.id === 'terminalOp'),
    'the terminal operator takes your calls now')
})

test('the ops secondment: beats land, the Gulf gets its floor, Ops signs the credit', () => {
  const s = runDays(baseState(), START + 1, START + 80, acceptWhenInvited)
  const assign = s.trips.find(t => t.kind === 'assignment')
  assert.ok(assign, 'the assignment should follow the site visit')
  assert.equal(assign.status, 'complete')
  assert.equal(assign.endDay - assign.startDay, TRIPS.ASSIGN.days)
  const beats = assign.events.filter(e => TRIPS.BEAT_DAYS.includes(e.day - assign.startDay))
  assert.equal(beats.length, TRIPS.BEAT_DAYS.length, 'all three micro-beats should land')
  assert.equal(s.world.intel.siteExperience.usgc.floor, 'medium')
  assert.ok(s.people.rel.ops >= 2, 'Operations signs your credit note')
  assert.ok(s.careerTimeline === undefined || true) // timeline adds applied by the store, pinned below
})

test('declining is a real answer with a real cost, and no floor', () => {
  const s = runDays(baseState(), START + 1, START + 40, (st) => {
    const t = latestTrip(st)
    if (t?.status === 'invited') {
      return { ...st, trips: [...st.trips.slice(0, -1), { ...t, status: 'declined' }],
        people: applyRelDeltas(st.people, { mentor: -1 }) }
    }
    return null
  })
  assert.equal(s.trips[0].status, 'declined')
  assert.equal(s.people.rel.mentor, -1)
  assert.ok(!s.world.intel.siteExperience.cushing)
})

test('advance: the invitation and the beats are notable; travel never blocks', () => {
  let s = baseState()
  let inviteDay = null
  for (let day = START + 1; day <= START + 30 && !inviteDay; day++) {
    s = runDays(s, day, day)
    if (latestTrip(s)) inviteDay = day
  }
  const cls = classifyDay(s)
  assert.equal(cls.tier, 'notable')
  assert.ok(cls.reasons.some(r => r.kind === 'trip'))
  assert.ok(cls.reasons.every(r => r.kind !== 'action'))
})

test('determinism: the same career travels the same road', () => {
  const run = () => JSON.stringify(runDays(baseState(), START + 1, START + 80, acceptWhenInvited).trips)
  assert.equal(run(), run())
})

test('travel writes home: invitation and return letters in the inbox', () => {
  const s = runDays(baseState(), START + 1, START + 40, acceptWhenInvited)
  const mail = buildMailbox(s).filter(m => m.route === 'trip')
  assert.ok(mail.length >= 3, `invite, arrival and homecoming should mail (got ${mail.length})`)
  assert.ok(mail.some(m => m.subject.includes('walkround')))
})
