// promotionTruth.test.js — the promotion evaluator is the ONE source of truth.
//
// getPromotionStatus(state) decides whether a promotion is due. Everything the
// player is shown about promotion (the Career checklist, the Office verdict,
// the Desk countdown) is that same result, formatted. These tests pin that:
//
//   - the gate needs ALL of: cohort band, tenure, desk reviews in the band, and
//     (from Junior up) an open seat. Nothing short-circuits it.
//   - completing the rank objectives shortens the TENURE and the number of desk
//     REVIEWS required, and does nothing else.
//   - the tenure shown is the tenure enforced, MD modifier included.
//   - the player is ranked on real trading equity (cash + open P&L), not cash alone.
//   - for every state, the wording helpers agree with the evaluator, so no
//     screen can say READY while the engine says no, or the reverse.
//
// Pure engine tests: states are built by hand so each requirement can be
// toggled on its own. The store-driven lifecycle lives in promotionLadder.test.js.

import test from 'node:test'
import assert from 'node:assert/strict'
import { getPromotionStatus, COHORT_PROMOTION, nextRankAfter } from '../src/engine/cohortPromotion.js'
import { getPlayerEquity } from '../src/engine/pnl.js'
import { cohortStandings } from '../src/engine/careerCohort.js'
import { RANKS, RANK_IDS } from '../src/engine/ranks.js'
import {
  promotionChecklist, promotionHeadline, objectivesLine, cohortReviewLine,
} from '../src/components/career/promotionView.js'

const NPC_EQUITY = [60000, 58000, 56000, 54000, 52000]   // five peers, descending

function cohortFor({ rankId = 'analyst', firmId = 'sterling', quarters = 0, lastReviewDay = 900, npc = NPC_EQUITY } = {}) {
  return {
    rankId, firmId, seed: 1, createdDay: 800, lastReviewDay, reviewsHeld: 3, quarterlyScores: [],
    members: [
      { id: 'me', name: 'You', isPlayer: true, personality: 'unknown',
        equity: 50000, startingEquity: 50000, reviewsInBand: quarters },
      ...npc.map((e, i) => ({ id: `npc${i}`, name: `Peer ${i}`, isPlayer: false, personality: 'steady',
        equity: e, startingEquity: 50000, reviewsInBand: 0 })),
    ],
  }
}

// Defaults put an Analyst 200 days into the rank, 3rd of 6 (inside the top 3),
// with 3 desk reviews served: every requirement met. Tests then break one at a time.
function mk(over = {}) {
  const { cohort, ...rest } = over
  return {
    rank: 'analyst', firmId: 'sterling', cityId: 'LONDON',
    dayIndex: 1000, lastPromotionDay: 800,
    cash: 57000, positions: [], prices: {},          // player equity 57,000 -> 3rd of 6
    cohortSlotOpen: false, rankObjectives: null, flags: { mdRel: {} },
    careerCohort: cohortFor({ quarters: 3, ...(cohort || {}) }),
    ...rest,
  }
}

const objectivesDone = (rank, done = true) => ({
  version: 3, rank, startedDay: 800, promotionUnlocked: done,
  objectives: [{ id: 'x', text: 'x', type: 'thesis_count', target: 1, current: done ? 1 : 0, done }],
})

// The invariant that ties the engine to every screen.
function assertScreensAgree(status, label) {
  const rows = promotionChecklist(status)
  const head = promotionHeadline(status)
  assert.equal(rows.every(r => r.met), status.eligible, `${label}: checklist must be fully ticked exactly when eligible`)
  assert.equal(head.tone === 'ready', status.eligible, `${label}: headline says READY exactly when eligible`)
  assert.equal(status.blocker === null, status.eligible, `${label}: a blocker exists exactly when not eligible`)
  // The readiness count is the checklist count - no separate arithmetic.
  assert.equal(rows.filter(r => r.met).length, status.readiness.completed, `${label}: readiness counts the same requirements`)
  assert.equal(rows.length, status.readiness.total, `${label}: readiness total is the checklist length`)
}

test('every requirement met -> eligible, and nothing else is needed', () => {
  const s = getPromotionStatus(mk())
  assert.equal(s.eligible, true)
  assert.equal(s.blocker, null)
  assert.equal(s.nextRankId, 'junior')
  assert.deepEqual(s.readiness, { completed: 3, total: 3, fraction: 1 })
  assertScreensAgree(s, 'all met')
})

test('BLOCKERS: each requirement on its own blocks promotion and is named', () => {
  const cases = [
    ['cohort_band',      mk({ cash: 53000 }),                                'outside the top 3 of the cohort'],
    ['tenure',           mk({ dayIndex: 850 }),                              'only 50 days served'],
    ['reviews_in_band', mk({ cohort: { quarters: 1 } }),                    '1 of 3 quarters served'],
    ['waiting_for_slot', mk({ rank: 'junior', cohort: { rankId: 'junior', quarters: 4 }, dayIndex: 1100, cash: 59000 }), 'no seat open at Trader'],
    ['no_cohort',        mk({ careerCohort: null }),                         'no cohort yet'],
  ]
  for (const [blocker, state, why] of cases) {
    const s = getPromotionStatus(state)
    assert.equal(s.eligible, false, `${blocker}: ${why} must not be eligible`)
    assert.equal(s.blocker, blocker, `${blocker}: ${why}`)
    assertScreensAgree(s, blocker)
  }
})

test('BLOCKERS: the seat requirement only exists from Junior up, and opening it is what unlocks Junior', () => {
  // Graduate and Analyst have no seat gate: it is not a requirement and not on the checklist.
  for (const rankId of ['graduate', 'analyst']) {
    const s = getPromotionStatus(mk({ rank: rankId, cohort: { rankId } }))
    assert.equal(s.requirements.seat.required, false, `${rankId} has no seat gate`)
    assert.ok(!promotionChecklist(s).some(r => r.key === 'seat'), `${rankId}: no seat row`)
  }
  const junior = (open) => getPromotionStatus(mk({
    rank: 'junior', cohort: { rankId: 'junior', quarters: 4 }, dayIndex: 1100, cash: 59000, cohortSlotOpen: open,
  }))
  assert.equal(junior(false).blocker, 'waiting_for_slot')
  assert.equal(junior(false).requirements.seat.required, true)
  assert.ok(promotionChecklist(junior(false)).some(r => r.key === 'seat' && !r.met), 'the missing seat is on the checklist')
  assert.equal(junior(true).eligible, true, 'the seat opening is what makes it eligible')
  assertScreensAgree(junior(false), 'seat closed')
  assertScreensAgree(junior(true), 'seat open')
})

test('the headline names the real blocker - a closed seat can never read as ON TRACK', () => {
  const closed = getPromotionStatus(mk({ rank: 'junior', cohort: { rankId: 'junior', quarters: 4 }, dayIndex: 1100, cash: 59000 }))
  const head = promotionHeadline(closed)
  assert.equal(head.text, 'WAITING FOR DESK OPENING')
  assert.notEqual(head.tone, 'ready')
  assert.ok(!/track/i.test(head.text))
})

test('OBJECTIVES: complete objectives shorten the tenure and the desk reviews - and nothing else', () => {
  // 130 days served: short of the Analyst's 180-day floor, past the 120-day accelerated floor.
  const base = { dayIndex: 930 }
  const without = getPromotionStatus(mk({ ...base }))
  assert.equal(without.requirements.tenure.daysRequired, 180)
  assert.equal(without.requirements.tenure.complete, false)
  assert.equal(without.requirements.reviewsInBand.required, 3)
  assert.equal(without.blocker, 'tenure')

  const withObj = getPromotionStatus(mk({ ...base, rankObjectives: objectivesDone('analyst') }))
  assert.equal(withObj.requirements.tenure.daysRequired, 120, 'the tenure floor drops to the accelerated figure')
  assert.equal(withObj.requirements.tenure.accelerated, true)
  assert.equal(withObj.requirements.tenure.complete, true)
  assert.equal(withObj.requirements.reviewsInBand.required, 2, 'and so does the number of desk reviews')
  assert.equal(withObj.requirements.reviewsInBand.standardRequired, 3)
  assert.equal(withObj.eligible, true, 'with every OTHER requirement met, the shorter route is enough')
  assertScreensAgree(withObj, 'objectives + all else met')

  // The reviews are shortened, not skipped: one review is still not two.
  const oneReview = getPromotionStatus(mk({ ...base, cohort: { quarters: 1 }, rankObjectives: objectivesDone('analyst') }))
  assert.equal(oneReview.blocker, 'reviews_in_band')
})

test('OBJECTIVES: they can never bypass the cohort band, the quarters, or the seat', () => {
  const done = objectivesDone('analyst')
  const short = { dayIndex: 930, rankObjectives: done }           // tenure satisfied only via acceleration

  const outOfBand = getPromotionStatus(mk({ ...short, cash: 53000 }))
  assert.equal(outOfBand.eligible, false)
  assert.equal(outOfBand.blocker, 'cohort_band', 'objectives do not buy a place in the band')

  const noQuarters = getPromotionStatus(mk({ ...short, cohort: { quarters: 0 } }))
  assert.equal(noQuarters.eligible, false)
  assert.equal(noQuarters.blocker, 'reviews_in_band', 'objectives do not skip the review periods')

  const noSeat = getPromotionStatus(mk({
    ...short, rank: 'junior', cohort: { rankId: 'junior', quarters: 4 }, dayIndex: 1000, lastPromotionDay: 800,
    rankObjectives: objectivesDone('junior'), cash: 59000,
  }))
  assert.equal(noSeat.requirements.tenure.complete, true)
  assert.equal(noSeat.eligible, false)
  assert.equal(noSeat.blocker, 'waiting_for_slot', 'objectives do not conjure a seat')

  const noCohort = getPromotionStatus(mk({ ...short, careerCohort: null }))
  assert.equal(noCohort.eligible, false, 'objectives alone, with no cohort, promote nobody')
  assert.equal(noCohort.blocker, 'no_cohort')
})

test('OBJECTIVES: ones generated for a previous rank are not counted', () => {
  const stale = getPromotionStatus(mk({ dayIndex: 930, rankObjectives: objectivesDone('graduate') }))
  assert.equal(stale.requirements.tenure.accelerated, false)
  assert.equal(stale.requirements.tenure.daysRequired, 180)
  assert.equal(stale.requirements.reviewsInBand.required, 3)
  assert.equal(stale.objectives.complete, false)
})

test('TENURE: the number shown is the number enforced, MD standing included', () => {
  for (const [mdRel, expected] of [[0, 180], [10, 144], [-10, 216]]) {
    const flags = { mdRel: { LONDON: mdRel } }
    const just = (served) => getPromotionStatus(mk({ flags, dayIndex: 800 + served }))
    const s = just(0)
    assert.equal(s.requirements.tenure.daysRequired, expected, `MD standing ${mdRel}: required days`)
    assert.equal(s.requirements.tenure.standardDays, expected)
    assert.equal(just(expected - 1).requirements.tenure.complete, false, 'one day short is blocked')
    assert.equal(just(expected).requirements.tenure.complete, true, 'the displayed day is the day it opens')
    // And the wording a screen builds from it carries the same figure.
    assert.ok(promotionChecklist(s).find(r => r.key === 'tenure').text.includes(`${expected} days`))
  }
  // With objectives done the MD-adjusted accelerated floor is what applies.
  const fast = getPromotionStatus(mk({ flags: { mdRel: { LONDON: 10 } }, rankObjectives: objectivesDone('analyst') }))
  assert.equal(fast.requirements.tenure.daysRequired, 96)
  assert.equal(fast.requirements.tenure.standardDays, 144)
  assert.equal(fast.requirements.tenure.acceleratedDays, 96)
})

test('EQUITY: standing counts open P&L, not cash alone', () => {
  const flatCash = 50000
  const peers = [60000, 58000, 56000, 54000, 53000]
  const flat = mk({ cash: flatCash, cohort: { npc: peers } })
  // Long 50k notional from 100; price 107.008 -> +3,504 unrealised.
  const withBook = mk({
    cash: flatCash, cohort: { npc: peers },
    prices: { CRUDE: 107.008 },
    positions: [{ id: 'p', commodityId: 'CRUDE', direction: 'long', entryPrice: 100, notional: 50000, qty: 500 }],
  })
  assert.equal(getPlayerEquity(flat), 50000)
  assert.ok(Math.abs(getPlayerEquity(withBook) - 53504) < 0.01, 'equity = cash + open P&L')
  const posOf = (st) => cohortStandings(st).find(r => r.isPlayer).position
  assert.equal(posOf(flat), 6, 'flat cash alone is last')
  assert.equal(posOf(withBook), 5, 'the +$3,504 on the book moves the player past the 5th peer')
  assert.equal(getPromotionStatus(withBook).requirements.cohortBand.position, 5, 'the gate sees the same standing')
})

test('EQUITY: a malformed position cannot poison the ranking', () => {
  const broken = mk({ cash: 57000, positions: [{ id: 'p', commodityId: 'CRUDE', direction: 'long', entryPrice: 100 }], prices: { CRUDE: 120 } })
  assert.ok(Number.isFinite(getPlayerEquity(broken)))
  assert.doesNotThrow(() => getPromotionStatus(broken))
})

test('READINESS: it is the requirement count - it cannot stick at a fixed value', () => {
  const seen = new Set()
  for (const quarters of [0, 1, 2, 3]) {
    const s = getPromotionStatus(mk({ cohort: { quarters } }))
    seen.add(s.readiness.completed)
    assert.equal(s.readiness.fraction, s.readiness.completed / s.readiness.total)
  }
  assert.deepEqual([...seen].sort(), [2, 3], 'readiness moves when a requirement is met')
  const done = getPromotionStatus(mk())
  assert.equal(done.readiness.fraction, 1)
  assert.equal(done.eligible, true, 'full readiness IS eligibility - no gap between the meter and the gate')
})

test('STALE COHORT: a class from another rank or firm is never used to promote', () => {
  const graduateClass = mk({ cohort: { rankId: 'graduate' } })
  const s = getPromotionStatus(graduateClass)
  assert.equal(s.eligible, false)
  assert.equal(s.blocker, 'no_cohort')
  assert.deepEqual(cohortStandings(graduateClass), [], 'and the standings do not show it either')
  const otherFirm = getPromotionStatus(mk({ cohort: { firmId: 'someoneElse' } }))
  assert.equal(otherFirm.blocker, 'no_cohort')
})

test('NEXT REVIEW: counts to the cohort review, the clock that moves the counters', () => {
  const s = getPromotionStatus(mk({ dayIndex: 930, cohort: { lastReviewDay: 900 } }))
  assert.equal(s.nextReview.day, 960)
  assert.equal(s.nextReview.daysAway, 30)
  assert.equal(cohortReviewLine(s), 'NEXT DESK REVIEW IN 30 DAYS')
  assert.equal(cohortReviewLine(getPromotionStatus(mk({ careerCohort: null }))), null)
})

test('TERMINAL: the top rank has no promotion to be eligible for', () => {
  const s = getPromotionStatus(mk({ rank: 'partner' }))
  assert.equal(s.terminal, true)
  assert.equal(s.eligible, false)
  assert.equal(s.blocker, 'terminal_rank')
  assert.equal(promotionHeadline(s).text, 'TOP OF THE LADDER')
})

test('PURE: evaluating a state changes nothing in it', () => {
  const state = mk({ rankObjectives: objectivesDone('analyst') })
  const before = JSON.stringify(state)
  getPromotionStatus(state)
  getPromotionStatus(state)
  assert.equal(JSON.stringify(state), before)
})

test('OBJECTIVES line is an accelerator note, never a requirement row', () => {
  // Early in the rank both savings are still on the table, so both are promised...
  const s = getPromotionStatus(mk({ dayIndex: 900, cohort: { quarters: 1 }, rankObjectives: objectivesDone('analyst', false) }))
  assert.ok(!promotionChecklist(s).some(r => r.key === 'objectives'), 'not in the requirement checklist')
  const line = objectivesLine(s)
  assert.equal(line.met, false)
  assert.ok(/\d+ days?/.test(line.note), line.note)
  assert.ok(/desk review/.test(line.note))
  assert.ok(!/quarter/i.test(line.note))
  // ...but never a saving that has already been spent: with the tenure served and
  // the reviews sat there is nothing for the objectives to cut.
  const spent = objectivesLine(getPromotionStatus(mk({ rankObjectives: objectivesDone('analyst', false) })))
  assert.ok(!/\d+ days?|desk review/.test(spent.note), 'no advice about days that are already served')
  assert.ok(/Nothing left/.test(spent.note))
  assert.equal(objectivesLine(getPromotionStatus(mk())), null, 'nothing to show when the rank has none yet')
})

test('LADDER SHAPE: every non-terminal rank has a config, and every promotion changes what the player can do', () => {
  for (const id of RANK_IDS) {
    if (id === 'partner') { assert.equal(COHORT_PROMOTION[id], null); continue }
    assert.ok(COHORT_PROMOTION[id], `${id} has a promotion config`)
    assert.ok(nextRankAfter(id), `${id} has a next rank`)
  }
  // Graduate -> Analyst must be FELT at the terminal: a real new capability.
  const [grad, analyst] = [RANKS.find(r => r.id === 'graduate'), RANKS.find(r => r.id === 'analyst')]
  assert.equal(grad.maxPositions, 1)
  assert.equal(analyst.maxPositions, 2, 'the first promotion opens a second position slot')
  // And no promotion on the ladder is a no-op.
  for (let i = 1; i < RANKS.length; i++) {
    const a = RANKS[i - 1], b = RANKS[i]
    const gains = b.maxPositions > a.maxPositions || b.maxSizePct > a.maxSizePct
      || b.maxLeverage > a.maxLeverage || (b.options && !a.options) || b.bookSize > a.bookSize
    assert.ok(gains, `${a.id} -> ${b.id} must grant something`)
    assert.ok(b.maxPositions >= a.maxPositions, `${b.id} never has fewer slots than ${a.id}`)
  }
})
