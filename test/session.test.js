// session.test.js — pins M7: the Market Window's iron rule (PLAY and SIM
// are the same day — the preview's close equals the reducer's close to the
// digit), the seeded tape pinned to that close, the quarterly check-in's
// verdict-from-the-record and its sleeve grant, the month-end mark, and the
// narrowed recruitment door.

import test from 'node:test'
import assert from 'node:assert/strict'
import { loadStore, closeStore } from '../scripts/testHelpers/loadStore.mjs'
import { previewDay, sessionPath, SESSION } from '../src/engine/session.js'
import { scheduledEventsForToday, rollShock, eventRngFor } from '../src/engine/dayResolve.js'
import { pendingQuarter, quarterAssessment, quarterReasons, QUARTER } from '../src/engine/quarter.js'
import { classifyDay } from '../src/engine/advance.js'
import { sliceGraduateFirms, deskPoolForFirm } from '../src/data/firms.js'
import { calendarFor } from '../src/state/calendar.js'
import { getMandate } from '../src/engine/mandate.js'

const { newCareer, reducer } = await loadStore()
test.after(closeStore)

// A deterministic real career, stepped to a given day via the REAL reducer.
function careerAt(days) {
  const origRandom = Math.random, origDateNow = Date.now
  Math.random = () => 0.42; Date.now = () => 1_700_000_000_000
  try {
    let state = newCareer({ name: 'Window', identity: 'disciplined', slot: null, seedId: 'baseline' })
    for (let i = 0; i < days; i++) {
      // the reducer's day: resolve events exactly as App does, then step
      state = reducer(state, { type: 'MARK_EVENTS_RESOLVED' })
      state = reducer(state, { type: 'STEP_MARKET' })
      state = reducer(state, { type: 'START_DAY' })
    }
    return state
  } finally { Math.random = origRandom; Date.now = origDateNow }
}

// Walk a real career to its next EIA Wednesday (dayOfWeek 3).
function careerAtWednesday() {
  let days = 1
  let s = careerAt(days)
  while (calendarFor(s.dayIndex).dayOfWeek !== 3 && days < 12) { days++; s = careerAt(days) }
  assert.equal(calendarFor(s.dayIndex).dayOfWeek, 3, 'should land on a Wednesday')
  return s
}

test('THE IRON RULE: the preview close equals the reducer close, to the digit', () => {
  const s = careerAtWednesday()
  const preview = previewDay(s)
  assert.ok(preview && preview.print, 'Wednesday must carry a print')

  // Now run the REAL pipeline on the same state: apply the day's events via
  // APPLY_EVENT exactly as App.resolveTodaysEvents does, then STEP_MARKET.
  let real = s
  const queue = [...scheduledEventsForToday(s)]
  const shock = rollShock(s)
  if (shock) queue.push(shock)
  for (const ev of queue) {
    const result = ev.apply(s, eventRngFor(s, ev))
    real = reducer(real, { type: 'APPLY_EVENT', result, source: ev.id })
  }
  real = reducer(real, { type: 'STEP_MARKET' })
  assert.equal(+real.prices.CRUDE.toFixed(4), preview.close,
    `PLAY and SIM must land on the same close (${real.prices.CRUDE} vs ${preview.close})`)
})

test('the tape is seeded, phased, and lands exactly on the close', () => {
  const s = careerAtWednesday()
  const preview = previewDay(s)
  const a = sessionPath(s, preview), b = sessionPath(s, preview)
  assert.equal(JSON.stringify(a), JSON.stringify(b))
  assert.equal(a.length, SESSION.PRE_TICKS + 1 + SESSION.REACTION_TICKS)
  assert.equal(a[SESSION.PRE_TICKS].phase, 'print')
  assert.equal(a[SESSION.PRE_TICKS].price, +preview.postPrint.toFixed(2))
  assert.equal(a[a.length - 1].price, +preview.close.toFixed(2))
})

test('the quarterly check-in: due at the boundaries, judged from the record', () => {
  const base = careerAt(2)
  const q1 = { ...base, dayIndex: 365 + QUARTER.OFFSETS[0] }
  assert.equal(pendingQuarter(q1), 365 + QUARTER.OFFSETS[0])
  assert.equal(classifyDay(q1).tier, 'action')
  assert.equal(classifyDay(q1).reasons[0].kind, 'quarter')

  // Acked → clear. Annual pending → the annual owns the moment.
  assert.equal(pendingQuarter({ ...q1, lastQuarterAck: q1.dayIndex }), null)
  assert.equal(pendingQuarter({ ...q1, annualReviewPending: true }), null)
  // No 4th-quarter card: day 364 of the career year belongs to the annual.
  assert.equal(pendingQuarter({ ...base, dayIndex: 365 + 300, lastQuarterAck: 365 + 273 }), null)

  const a = quarterAssessment(q1, 365 + QUARTER.OFFSETS[0])
  assert.ok(['WIDENED', 'HELD', 'WATCHED'].includes(a.grade))
  assert.equal(a.lines.length, 5)
  assert.deepEqual(a, quarterAssessment(q1, 365 + QUARTER.OFFSETS[0]))
})

test('sitting the review applies the verdict: the sleeve widens once', () => {
  const s = { ...careerAt(2), dayIndex: 365 + 91 }
  const before = getMandate(s).bookSize   // the sleeve lives in the live mandate
  const acked = reducer(s, { type: 'QUARTER_ACK', boundary: 365 + 91, grade: 'WIDENED', sleeveDelta: 6500 })
  assert.equal(getMandate(acked).bookSize, before + 6500)
  assert.equal(acked.lastQuarterAck, 365 + 91)
  assert.ok(acked.careerTimeline.at(-1).text.includes('sleeve widened'))
  // Re-acking the same boundary changes nothing.
  assert.equal(reducer(acked, { type: 'QUARTER_ACK', boundary: 365 + 91, grade: 'WIDENED', sleeveDelta: 6500 }), acked)
})

test('month-end is a notable mark on the last day of the month', () => {
  const base = careerAt(2)
  // dayIndex 395 → Jan 31 (365 = Jan 1). The next day is February.
  const eom = { ...base, dayIndex: 395, positions: [], annualReviewPending: false }
  const cls = classifyDay(eom)
  assert.ok(cls.reasons.some(r => r.kind === 'mark' && r.label.includes('January')),
    `expected a January mark, got ${JSON.stringify(cls.reasons.map(r => r.kind))}`)
})

test('the recruitment door narrows to desks the slice can honestly serve', () => {
  const firms = sliceGraduateFirms()
  assert.ok(firms.length >= 10, `enough breadth to feel like a choice (${firms.length})`)
  for (const f of firms) {
    assert.ok(deskPoolForFirm(f.id).some(id => ['CRUDE', 'BRENT'].includes(id)),
      `${f.id} must trade crude`)
  }
})

test('the playtest log appends and caps', () => {
  let s = careerAt(1)
  s = reducer(s, { type: 'LOG_PLAY', entry: { t: 'stop', tier: 'notable' } })
  assert.equal(s.playLog.at(-1).t, 'stop')
  for (let i = 0; i < 520; i++) s = reducer(s, { type: 'LOG_PLAY', entry: { t: 'x' } })
  assert.equal(s.playLog.length, 500)
})
