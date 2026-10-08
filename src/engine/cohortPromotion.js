// cohortPromotion.js — the promotion ladder, and the ONE place that decides it.
//
// getPromotionStatus(state) is the single source of truth for whether the
// player is due a promotion. The reducer (START_DAY queues the ceremony,
// CONFIRM_PROMOTION re-checks before applying it) and every screen that shows
// progress (Career, Office, Desk) read this same result, so what the player is
// told and what the engine believes cannot diverge: the tick the evaluator
// says `eligible` is the tick the screens say READY.
//
// The ladder is cohort-relative, as ranks.js has always said. To be promoted a
// player must, all at once:
//
//   COHORT BAND   be inside the rank's promotion band (top N of the cohort)
//                 right now,
//   REVIEWS       have finished the required number of consecutive DESK
//                 REVIEWS (every COHORT_REVIEW_DAYS) inside that band,
//   TENURE        have served the rank's minimum time,
//   SEAT          and - from Junior up - have a seat open at the next rank.
//
// Rank objectives are milestones, not a fifth gate. Completing them (they latch
// for the rest of the rank) EARNS A SHORTER ROUTE: both the tenure and the
// number of desk reviews required fall to the rank's `accelerated` figures. It
// never removes the competitive process - the cohort band and the seat are
// unchanged - and the reviews still have to be sat, so it can never promote
// anyone on the spot. They used to do exactly that (a path that returned
// `eligible: true` while skipping the cohort, the reviews and the seat), and
// then, for a while, did nothing at all at the first three ranks because the
// review count dominated the tenure they shortened.

import { RANKS } from './ranks.js'
import { rankedCohort, liveCohort, playerReviewsInBand, nextCohortReviewDay, COHORT_REVIEW_DAYS } from './careerCohort.js'
import { tenureMultiplier } from './relationships.js'
import { rankEnteredDay } from './rankScope.js'

// Per-rank promotion config. Steepens as you climb.
//
//   topN                      promotion band: finish in the top N of the cohort
//   minTenureDays             days to serve at the rank (before the MD standing
//                             adjustment) ...
//   acceleratedTenureDays     ... and once the rank's objectives are done
//   consecutiveReviews        desk reviews in a row inside the band ...
//   acceleratedReviews        ... and once the rank's objectives are done
//   slotOpenPerYear           how many seats a year open at the next rank (the
//                             base chance per review; null = no seat gate)
//   seatGuaranteeAfter        bad-luck protection: after this many desk reviews
//                             at which the player was ready for everything
//                             except a seat and none opened, the next seat is
//                             certain (see seatChance)
//
// VP is the Partner gate and its band is the top TWO, not the top one. It was
// top-one of a class of six, held for 6 to 8 reviews in a row, against peers
// whose results compound for as long as the player stays: a class with one or
// two outlier rivals (some always draw them) could keep even a consistently
// excellent player a few places short for 4 to 5 years, purely on the luck of
// the draw, while the weak and the average were already shut out by the earlier
// ranks. Top-two keeps Partner prestigious (still a contest against the class,
// still 6 to 8 consecutive reviews with a positive return, still a seat), and
// the VP peer profile in careerCohort.js was softened in the same step so the
// outliers are strong rather than unreachable. Measured by `npm run
// audit:career-balance`: in eight ten-year careers a full-size trend follower
// now becomes Partner in four, where it was one; the half-size follower in two;
// idle and weak play still never get past the early ranks.
//
// A desk review is a COHORT_REVIEW_DAYS-day cycle, so the earliest a rank can
// be left is reviews x 60 days; tenure is set to agree with that at the early
// ranks (so "serve N days" is a number the player can actually act on) and to
// bind at the late ranks, where the review count alone would be too quick.
export const COHORT_PROMOTION = {
  graduate:  { topN: 4, ofN: 6, minTenureDays: 120, acceleratedTenureDays:  60, consecutiveReviews: 2, acceleratedReviews: 1, slotOpenPerYear: null, seatGuaranteeAfter: null },
  analyst:   { topN: 3, ofN: 6, minTenureDays: 180, acceleratedTenureDays: 120, consecutiveReviews: 3, acceleratedReviews: 2, slotOpenPerYear: null, seatGuaranteeAfter: null },
  junior:    { topN: 2, ofN: 6, minTenureDays: 240, acceleratedTenureDays: 180, consecutiveReviews: 4, acceleratedReviews: 3, slotOpenPerYear: 1.5,  seatGuaranteeAfter: 3 },   // seats from here up
  trader:    { topN: 2, ofN: 6, minTenureDays: 400, acceleratedTenureDays: 240, consecutiveReviews: 5, acceleratedReviews: 4, slotOpenPerYear: 1.0,  seatGuaranteeAfter: 4 },
  senior:    { topN: 1, ofN: 4, minTenureDays: 650, acceleratedTenureDays: 360, consecutiveReviews: 6, acceleratedReviews: 5, slotOpenPerYear: 0.7,  seatGuaranteeAfter: 5 },
  vp:        { topN: 2, ofN: 5, minTenureDays: 950, acceleratedTenureDays: 480, consecutiveReviews: 8, acceleratedReviews: 6, slotOpenPerYear: 0.5,  seatGuaranteeAfter: 6 },
  partner:   null,                                                                                       // terminal
}

// ── Seat scarcity ────────────────────────────────────────────────────────────
// A seat at the next rank opens with a base chance at each desk review (the
// rank's slotOpenPerYear spread over the year's reviews) and, once opened,
// stays open until it is used. On top of that:
//
//   BAD-LUCK PROTECTION  each desk review at which the player was ready for
//                        everything but the seat, and none opened, raises the
//                        chance by an equal step, reaching certainty after
//                        `seatGuaranteeAfter` such reviews. Scarcity still
//                        slows promotion; it can no longer do so indefinitely.
//   MERIT                a small edge for the strongest candidates: finishing
//                        first in the cohort, and having the rank's objectives
//                        done. Deliberately modest - it tilts the dice, it
//                        does not replace them.
export const SEAT_MERIT = { top: 0.05, objectives: 0.05 }

export function seatBaseChance(rankId) {
  const cfg = COHORT_PROMOTION[rankId]
  if (!cfg || cfg.slotOpenPerYear == null) return 1
  return Math.min(1, cfg.slotOpenPerYear * COHORT_REVIEW_DAYS / 365)
}

export function seatMeritFor({ position, objectivesComplete } = {}) {
  return (position === 1 ? SEAT_MERIT.top : 0) + (objectivesComplete ? SEAT_MERIT.objectives : 0)
}

/** Probability a seat opens at this review. `failures` = ready-but-no-seat reviews so far. */
export function seatChance(rankId, failures = 0, merit = 0) {
  const cfg = COHORT_PROMOTION[rankId]
  if (!cfg || cfg.slotOpenPerYear == null) return 1
  const g = cfg.seatGuaranteeAfter
  if (g != null && failures >= g) return 1
  const base = seatBaseChance(rankId)
  const step = g ? (1 - base) / g : 0
  return Math.min(1, base + failures * step + merit)
}

/** Longest a player can wait for a seat once ready for everything else, in desk reviews. */
export function maxSeatWaitReviews(rankId) {
  const cfg = COHORT_PROMOTION[rankId]
  return cfg && cfg.seatGuaranteeAfter != null ? cfg.seatGuaranteeAfter : 0
}

// Per-rank manage-out config. Bottom 20% for N consecutive quarters.
export const MANAGE_OUT = {
  graduate:  { quartersAtBottom: 5 },
  analyst:   { quartersAtBottom: 5 },
  junior:    { quartersAtBottom: 4 },
  trader:    { quartersAtBottom: 4 },
  senior:    { quartersAtBottom: 4 },
  vp:        { quartersAtBottom: 6 },      // partners are forgiving — slot scarcity does the work
  partner:   { quartersAtBottom: null },   // partner manage-out is the Scandal Arc
}

// Compute the next rank after the current one.
export function nextRankAfter(rankId) {
  const idx = RANKS.findIndex(r => r.id === rankId)
  return RANKS[idx + 1] || null
}

// Which requirement the player is waiting on, first-incomplete in this order.
// (They are all shown; this only names the one the headline should talk about.)
export const BLOCKER_ORDER = ['cohort_band', 'tenure', 'reviews_in_band', 'waiting_for_slot']

/**
 * The canonical promotion evaluator.
 *
 * {
 *   rankId, nextRankId, nextRankLabel, terminal,
 *   eligible,                       // promote now
 *   readyExceptSeat,                // everything but the seat is met (drives the seat roll)
 *   blocker,                        // null | 'terminal_rank' | 'no_cohort'
 *                                   //      | 'cohort_band' | 'tenure'
 *                                   //      | 'reviews_in_band' | 'waiting_for_slot'
 *   requirements: {
 *     cohortBand:    { complete, position, requiredPosition, cohortSize },
 *     tenure:        { complete, daysServed, daysRequired, daysRemaining,
 *                      standardDays, acceleratedDays, accelerated },
 *     reviewsInBand: { complete, current, required, standardRequired,
 *                      acceleratedRequired, accelerated, inBandNow },
 *     seat:          { required, complete, failedReviews, guaranteeAfter,
 *                      reviewsUntilGuaranteed, chance },
 *   },
 *   objectives: { complete, done, total, items, shortensTenureBy, shortensReviewsBy },
 *   readiness:  { completed, total, fraction },   // of the requirements above
 *   nextReview: { day, daysAway } | null,         // the desk review that moves the counters
 * }
 *
 * Pure: reads the state, changes nothing.
 */
export function getPromotionStatus(state) {
  const rankId = state?.rank || 'graduate'
  const cfg = COHORT_PROMOTION[rankId]
  const next = nextRankAfter(rankId)

  if (!cfg || !next) {
    return {
      rankId, nextRankId: null, nextRankLabel: null, terminal: true,
      eligible: false, readyExceptSeat: false, blocker: 'terminal_rank',
      requirements: null,
      objectives: { complete: false, done: 0, total: 0, items: [], shortensTenureBy: 0, shortensReviewsBy: 0 },
      readiness: { completed: 0, total: 0, fraction: 1 },
      nextReview: null,
    }
  }

  // The cohort as the competition sees it now (player marked to real TRADING
  // performance). Null when the stored one belongs to another rank or firm - a
  // stale class must never be used to promote anyone.
  const cohort = liveCohort(state)
  const ranked = cohort ? rankedCohort(cohort) : []
  const me = ranked.find(r => r.isPlayer) || null

  // Objectives: only the ones generated for the rank actually held. They latch,
  // so once complete this stays true for the rest of the rank.
  const ro = state?.rankObjectives?.rank === rankId ? state.rankObjectives : null
  const items = ro?.objectives || []
  const objectivesComplete = !!ro && items.length > 0 && !!ro.promotionUnlocked

  // Tenure: the MD-adjusted floor, shortened when the objectives are done. This
  // ONE number is both what the gate enforces and what every screen counts down to.
  const mult = tenureMultiplier(state)
  const daysServed = Math.max(0, (state.dayIndex || 0) - rankEnteredDay(state))
  const standardDays = Math.round(cfg.minTenureDays * mult)
  const acceleratedDays = Math.min(standardDays, Math.round(cfg.acceleratedTenureDays * mult))
  const daysRequired = objectivesComplete ? acceleratedDays : standardDays

  // Desk reviews in the band: the count is the stored, review-by-review figure;
  // being in the band is a LIVE condition too, so the requirement is only met
  // while the player is still in it (outside it, the next review resets the count).
  const position = me ? me.position : null
  // In the band = inside the top N AND ahead of where the rank began. The
  // positive-return half is a deliberate, non-obvious rule (see
  // holdCohortReview in careerCohort.js, which counts the same way): promotion
  // here is relative to the class, so without it a flat or losing player could
  // be "promoted" simply for losing less than their peers. NOTE: it is an
  // ABSOLUTE test. If COMMODEX ever models benchmark-relative or
  // regime-relative desk performance (a falling market where staying flat is
  // genuinely good work), this is the rule to revisit.
  const inBandNow = position != null && position <= cfg.topN && (me?.return ?? 0) > 0
  const reviewsCount = playerReviewsInBand(cohort)
  const reviewsRequired = objectivesComplete ? cfg.acceleratedReviews : cfg.consecutiveReviews

  const failedReviews = state.cohortSeatFailures || 0
  const seatRequired = cfg.slotOpenPerYear != null
  const requirements = {
    cohortBand: {
      complete: inBandNow,
      position, requiredPosition: cfg.topN, cohortSize: ranked.length,
    },
    tenure: {
      complete: daysServed >= daysRequired,
      daysServed, daysRequired, daysRemaining: Math.max(0, daysRequired - daysServed),
      standardDays, acceleratedDays, accelerated: objectivesComplete,
    },
    reviewsInBand: {
      complete: reviewsCount >= reviewsRequired && inBandNow,
      current: reviewsCount, required: reviewsRequired,
      standardRequired: cfg.consecutiveReviews, acceleratedRequired: cfg.acceleratedReviews,
      accelerated: objectivesComplete, inBandNow,
    },
    seat: {
      required: seatRequired,
      complete: !seatRequired || !!state.cohortSlotOpen,
      failedReviews,
      guaranteeAfter: cfg.seatGuaranteeAfter,
      reviewsUntilGuaranteed: seatRequired ? Math.max(0, cfg.seatGuaranteeAfter - failedReviews) : 0,
      chance: seatRequired ? seatChance(rankId, failedReviews, seatMeritFor({ position, objectivesComplete })) : 1,
    },
  }

  const core = [requirements.cohortBand, requirements.tenure, requirements.reviewsInBand]
  const list = seatRequired ? [...core, requirements.seat] : core
  const completed = list.filter(r => r.complete).length
  const eligible = !!cohort && completed === list.length
  const readyExceptSeat = !!cohort && core.every(r => r.complete)

  let blocker = null
  if (!cohort) blocker = 'no_cohort'
  else if (!eligible) {
    blocker = !requirements.cohortBand.complete ? 'cohort_band'
      : !requirements.tenure.complete ? 'tenure'
      : !requirements.reviewsInBand.complete ? 'reviews_in_band'
      : 'waiting_for_slot'
  }

  const reviewDay = cohort ? nextCohortReviewDay(state.careerCohort) : null
  return {
    rankId, nextRankId: next.id, nextRankLabel: next.label, terminal: false,
    eligible, readyExceptSeat, blocker, requirements,
    objectives: {
      complete: objectivesComplete,
      done: items.filter(o => o.done).length,
      total: items.length,
      items,
      shortensTenureBy: standardDays - acceleratedDays,
      shortensReviewsBy: cfg.consecutiveReviews - cfg.acceleratedReviews,
    },
    readiness: { completed, total: list.length, fraction: list.length ? completed / list.length : 1 },
    nextReview: reviewDay == null ? null
      : { day: reviewDay, daysAway: Math.max(0, reviewDay - (state.dayIndex || 0)) },
  }
}

// Returns { atRisk, severity: 'safe'|'talked'|'pip'|'fired', quartersAtBottom }
export function checkManageOut(state) {
  const rankId = state.rank || 'graduate'
  const cfg = MANAGE_OUT[rankId]
  if (!cfg || cfg.quartersAtBottom == null) return { atRisk: false, severity: 'safe' }
  const cohort = state.careerCohort
  if (!cohort) return { atRisk: false, severity: 'safe' }
  const ranked = rankedCohort(cohort)
  const me = ranked.find(r => r.isPlayer)
  if (!me) return { atRisk: false, severity: 'safe' }
  // Bottom 20% threshold
  const bottomThreshold = Math.ceil(ranked.length * 0.8)
  const isBottom = me.position >= bottomThreshold
  const cohortQuartersAtBottom = state.cohortQuartersAtBottom || 0
  if (!isBottom) return { atRisk: false, severity: 'safe', quartersAtBottom: 0 }
  if (cohortQuartersAtBottom >= cfg.quartersAtBottom + 2) return { atRisk: true, severity: 'fired', quartersAtBottom: cohortQuartersAtBottom }
  if (cohortQuartersAtBottom >= cfg.quartersAtBottom)     return { atRisk: true, severity: 'pip',   quartersAtBottom: cohortQuartersAtBottom }
  if (cohortQuartersAtBottom >= cfg.quartersAtBottom - 2) return { atRisk: true, severity: 'talked', quartersAtBottom: cohortQuartersAtBottom }
  return { atRisk: true, severity: 'safe', quartersAtBottom: cohortQuartersAtBottom }
}
