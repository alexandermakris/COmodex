import test from 'node:test'
import assert from 'node:assert/strict'
import {
  COHORT_PROMOTION,
  checkCohortPromotion,
  promotionReviewGuaranteed,
  objectivesAccelerantThreshold,
} from '../src/engine/cohortPromotion.js'

// Remediation plan S1 — "make the promotion meter honest by making it real."
// checkCohortPromotion() and promotionReviewGuaranteed() must agree on the
// exact same accelerant condition: every rank objective cleared, plus at
// least half the rank's tenure floor logged. Below that, both must fall
// through to the normal cohort gate (or report not-eligible if no cohort
// data is present) — objectives alone must never fabricate a promotion.

function objectivesDone(rank) {
  return { rank, deadlineDay: 999, objectives: [{ id: 'x', done: true }], promotionUnlocked: true }
}

function objectivesIncomplete(rank) {
  return { rank, deadlineDay: 999, objectives: [{ id: 'x', done: false }], promotionUnlocked: false }
}

test('completed objectives plus sufficient tenure guarantees promotion', () => {
  const threshold = objectivesAccelerantThreshold('graduate')
  const state = {
    rank: 'graduate',
    dayIndex: threshold,
    lastPromotionDay: 0,
    rankObjectives: objectivesDone('graduate'),
    // Deliberately no careerCohort / cohortQuartersInBand / cohortSlotOpen —
    // proves the accelerant bypasses cohort position, consecutive quarters,
    // and the slot roll entirely rather than merely happening to pass them.
  }
  const result = checkCohortPromotion(state)
  assert.equal(result.eligible, true)
  assert.equal(result.reason, 'objectives')
  assert.equal(promotionReviewGuaranteed(state), true)
})

test('incomplete objectives do not allow promotion', () => {
  const threshold = objectivesAccelerantThreshold('graduate')
  const state = {
    rank: 'graduate',
    dayIndex: threshold + 10, // tenure satisfied, objectives are not
    lastPromotionDay: 0,
    rankObjectives: objectivesIncomplete('graduate'),
  }
  const result = checkCohortPromotion(state)
  assert.equal(result.eligible, false)
  // Falls through to the normal cohort gate, which reports no_cohort here
  // since none was supplied — confirms the accelerant did not fire.
  assert.equal(result.blockedBy, 'no_cohort')
  assert.equal(promotionReviewGuaranteed(state), false)
})

test('insufficient tenure does not allow promotion even with objectives complete', () => {
  const threshold = objectivesAccelerantThreshold('graduate')
  const state = {
    rank: 'graduate',
    dayIndex: threshold - 1, // one day short of the accelerant threshold
    lastPromotionDay: 0,
    rankObjectives: objectivesDone('graduate'),
  }
  const result = checkCohortPromotion(state)
  assert.equal(result.eligible, false)
  assert.equal(result.blockedBy, 'no_cohort')
  assert.equal(promotionReviewGuaranteed(state), false)
})

test('stale objectives from a previous rank do not carry over after a promotion', () => {
  const state = {
    rank: 'analyst',
    dayIndex: 1000,
    lastPromotionDay: 0,
    // Objectives generated while still a graduate — store.jsx regenerates
    // these the day rank changes, but the gate must not trust a mismatch.
    rankObjectives: objectivesDone('graduate'),
  }
  const result = checkCohortPromotion(state)
  assert.equal(result.eligible, false)
  assert.equal(result.blockedBy, 'no_cohort')
  assert.equal(promotionReviewGuaranteed(state), false)
})

test('a new player who completes graduate objectives can be promoted during the first session', () => {
  // ~45s of engaged time per game-day (per the expert report's own
  // estimate) — the graduate-programme tenure floor (24 days) resolves in
  // ~9 minutes at the accelerant threshold, well inside a first session,
  // and the review cadence in store.jsx fires quarterly reviews at day 60
  // regardless, so this state is reachable well before the first review.
  const threshold = objectivesAccelerantThreshold('graduate')
  assert.ok(threshold <= 15, 'graduate accelerant threshold must land inside one session')
  const state = {
    rank: 'graduate',
    dayIndex: threshold,
    lastPromotionDay: 0,
    rankObjectives: objectivesDone('graduate'),
  }
  assert.equal(checkCohortPromotion(state).eligible, true)
})

test('promotionReviewGuaranteed matches checkCohortPromotion exactly across ranks', () => {
  for (const rankId of Object.keys(COHORT_PROMOTION)) {
    const cfg = COHORT_PROMOTION[rankId]
    if (!cfg) continue // partner is terminal — no accelerant config
    const threshold = objectivesAccelerantThreshold(rankId)
    assert.equal(threshold, Math.ceil(cfg.minTenureDays * 0.5), `${rankId}: exported threshold must match the gate's own math`)
    const ready = {
      rank: rankId,
      dayIndex: threshold,
      lastPromotionDay: 0,
      rankObjectives: objectivesDone(rankId),
    }
    assert.equal(checkCohortPromotion(ready).eligible, true, `${rankId}: should be eligible`)
    assert.equal(promotionReviewGuaranteed(ready), true, `${rankId}: banner should agree`)

    const notReady = {
      rank: rankId,
      dayIndex: threshold - 1,
      lastPromotionDay: 0,
      rankObjectives: objectivesDone(rankId),
    }
    assert.equal(promotionReviewGuaranteed(notReady), false, `${rankId}: banner should not promise early`)
  }
})

test('existing (pre-migration) saves without rankObjectives remain compatible', () => {
  // migrateCareer backfills rankObjectives to null for saves predating the
  // feature (store.jsx ~4403). The gate must not throw and must fall back
  // to the normal cohort path.
  const state = {
    rank: 'graduate',
    dayIndex: 500,
    lastPromotionDay: 0,
    rankObjectives: null,
  }
  assert.doesNotThrow(() => checkCohortPromotion(state))
  const result = checkCohortPromotion(state)
  assert.equal(result.eligible, false)
  assert.equal(result.blockedBy, 'no_cohort')
  assert.equal(promotionReviewGuaranteed(state), false)
})

test('terminal rank (partner) is never eligible via the accelerant', () => {
  const state = {
    rank: 'partner',
    dayIndex: 5000,
    lastPromotionDay: 0,
    rankObjectives: objectivesDone('partner'),
  }
  const result = checkCohortPromotion(state)
  assert.equal(result.eligible, false)
  assert.equal(result.blockedBy, 'terminal_rank')
  assert.equal(promotionReviewGuaranteed(state), false)
})

test('objectivesAccelerantThreshold is half the tenure floor, rounded up, and null for terminal ranks', () => {
  for (const rankId of Object.keys(COHORT_PROMOTION)) {
    const cfg = COHORT_PROMOTION[rankId]
    if (!cfg) {
      assert.equal(objectivesAccelerantThreshold(rankId), null, `${rankId}: terminal rank has no threshold`)
      continue
    }
    assert.equal(objectivesAccelerantThreshold(rankId), Math.ceil(cfg.minTenureDays * 0.5))
  }
  assert.equal(objectivesAccelerantThreshold('not_a_real_rank'), null)
})

// ObjectivesPage.jsx must not present cohort position / consecutive-quarter /
// tenure / slot as still-blocking once the objectives path has fired — it
// derives that purely from checkCohortPromotion's own `reason` field
// (`cohortCheck.eligible && cohortCheck.reason === 'objectives'`), never by
// re-deriving eligibility. Pin the two states that decision switches on.
test('checkCohortPromotion reason distinguishes the objectives path from the cohort path', () => {
  const threshold = objectivesAccelerantThreshold('graduate')
  const viaObjectives = checkCohortPromotion({
    rank: 'graduate',
    dayIndex: threshold,
    lastPromotionDay: 0,
    rankObjectives: objectivesDone('graduate'),
  })
  assert.equal(viaObjectives.eligible, true)
  assert.equal(viaObjectives.reason, 'objectives')

  const viaCohort = checkCohortPromotion({
    rank: 'graduate',
    dayIndex: 999,
    lastPromotionDay: 0,
    rankObjectives: objectivesIncomplete('graduate'),
    cohortQuartersInBand: 1,
    cohortSlotOpen: true,
    careerCohort: {
      members: [
        { id: 'me', isPlayer: true, personality: 'steady', equity: 60000, startingEquity: 50000 },
        { id: 'a', personality: 'steady', equity: 55000, startingEquity: 50000 },
        { id: 'b', personality: 'steady', equity: 52000, startingEquity: 50000 },
        { id: 'c', personality: 'steady', equity: 48000, startingEquity: 50000 },
        { id: 'd', personality: 'steady', equity: 45000, startingEquity: 50000 },
      ],
    },
  })
  // Whatever the real cohort gate decides, it must never be tagged
  // 'objectives' — that tag is exclusive to the accelerant path.
  assert.notEqual(viaCohort.reason, 'objectives')
})
