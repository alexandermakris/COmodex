// cohortPromotion.js — Career v2 Phase 4: cohort-relative promotion gate.
//
// Additive: doesn't replace evaluateRank() in ranks.js. Adds a second
// path to promotion that triggers when the player is top-of-cohort
// for enough consecutive quarters + min tenure met + a slot is open.
// Either path (old stat-threshold OR new cohort) can fire a promotion.
//
// Also computes the manage-out signal: bottom of cohort for too long
// triggers escalating MD interventions (the early-catch mechanic the
// bot simulation showed is missing under v1).

import { RANKS } from './ranks.js'
import { rankedCohort } from './careerCohort.js'
import { tenureMultiplier } from './relationships.js'

// Per-rank promotion config. Top N of cohort, min tenure, consecutive
// quarters, slot-opening rate. Steepens as you climb.
//
// Floor on min tenure is in game-days (~252 trading days per year).
// Retuned 2026-07-23 (remediation plan S1): the original floors made the
// first Trader promotion an ~18-engaged-hour grind. Front-loaded so the
// curve rewards early sessions and still stretches meaningfully by Partner.
export const COHORT_PROMOTION = {
  // Entry rank since the summer internship was retired — the tenure floor
  // and quarter count carry the old entry-rank pacing so a first promotion
  // still lands inside a first session (see test/promotionTruth.test.js).
  graduate:  { topN: 4, ofN: 6, minTenureDays:  24,  consecutiveQuarters: 1,  slotOpenPerYear: null },
  analyst:   { topN: 3, ofN: 6, minTenureDays: 130,  consecutiveQuarters: 3,  slotOpenPerYear: null },
  junior:    { topN: 2, ofN: 6, minTenureDays: 220,  consecutiveQuarters: 4,  slotOpenPerYear: 1.5 },   // slots from here up
  trader:    { topN: 2, ofN: 6, minTenureDays: 400,  consecutiveQuarters: 5,  slotOpenPerYear: 1.0 },
  senior:    { topN: 1, ofN: 4, minTenureDays: 650,  consecutiveQuarters: 6,  slotOpenPerYear: 0.7 },
  vp:        { topN: 1, ofN: 5, minTenureDays: 950,  consecutiveQuarters: 8,  slotOpenPerYear: 0.5 },
  partner:   null,                                                                                       // terminal
}

// Fraction of a rank's tenure floor that must be logged, on top of clearing
// every rank objective, before the objectives accelerant below guarantees
// the next review. Keeps "promotion review available" honest without
// letting a same-day objectives sweep skip tenure entirely.
const OBJECTIVES_TENURE_FRACTION = 0.5

// True once the player has cleared every objective for their CURRENT rank
// (state.rankObjectives, generated in store.jsx) and has logged at least
// half that rank's tenure floor. This is the single source of truth for
// both the real promotion gate (checkCohortPromotion) and the UI banner
// that announces it (promotionReviewGuaranteed) — so the two can never
// disagree.
function objectivesAccelerantReady(state) {
  const rankId = state.rank || 'graduate'
  const cfg = COHORT_PROMOTION[rankId]
  if (!cfg) return false
  const ro = state.rankObjectives
  if (!ro || ro.rank !== rankId || !ro.promotionUnlocked) return false
  const lastPromo = state.lastPromotionDay || 0
  const daysInRank = (state.dayIndex || 0) - lastPromo
  return daysInRank >= cfg.minTenureDays * OBJECTIVES_TENURE_FRACTION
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

// The rank's tenure floor as the gate actually applies it — the config floor
// moved by the player's standing with the MD (±20%). Exported because the
// CAREER target panel and the OFFICE checklist have to show this number, and
// reading cfg.minTenureDays raw (as they did) understated or overstated the
// real wait by up to 26 days.
export function minTenureFor(state) {
  const cfg = COHORT_PROMOTION[state.rank || 'graduate']
  if (!cfg) return null
  return Math.round(cfg.minTenureDays * tenureMultiplier(state))
}

// Returns { eligible, blockedBy, slotOpen, position, quartersInBand }.
// `eligible` true means the player should promote *now*.
export function checkCohortPromotion(state) {
  const rankId = state.rank || 'graduate'
  const cfg = COHORT_PROMOTION[rankId]
  if (!cfg) return { eligible: false, blockedBy: 'terminal_rank' }

  // Objectives accelerant (remediation S1) — clearing every rank objective
  // plus logging half the tenure floor guarantees the next review, skipping
  // cohort position, consecutive-quarters, and the slot-open roll entirely.
  // This is what makes "promotion review available" true.
  if (objectivesAccelerantReady(state)) {
    const lastPromo = state.lastPromotionDay || 0
    const daysInRank = (state.dayIndex || 0) - lastPromo
    return { eligible: true, daysInRank, reason: 'objectives' }
  }

  const cohort = state.careerCohort
  if (!cohort) return { eligible: false, blockedBy: 'no_cohort' }
  const ranked = rankedCohort(cohort)
  const me = ranked.find(r => r.isPlayer)
  if (!me) return { eligible: false, blockedBy: 'not_in_cohort' }
  const position = me.position
  const inBand = position <= cfg.topN
  if (!inBand) {
    return { eligible: false, blockedBy: 'cohort_position', position, requiredTopN: cfg.topN }
  }
  // Tenure check — uses lastPromotionDay if set, else daysPlayed.
  // Your standing with the MD moves this clock by up to ±20%: the desk head
  // decides who gets looked at early and who waits. It never skips the gate.
  const lastPromo = state.lastPromotionDay || 0
  const daysInRank = (state.dayIndex || 0) - lastPromo
  const minTenureDays = minTenureFor(state)
  if (daysInRank < minTenureDays) {
    return { eligible: false, blockedBy: 'tenure', position, daysInRank, minTenureDays }
  }
  // Consecutive quarters check
  const quartersInBand = state.cohortQuartersInBand || 0
  if (quartersInBand < cfg.consecutiveQuarters) {
    return { eligible: false, blockedBy: 'consecutive_quarters', position, quartersInBand, required: cfg.consecutiveQuarters }
  }
  // Slot check — only at junior+
  if (cfg.slotOpenPerYear != null) {
    // Roll once per quarter when checkCohortPromotion fires from a quarterly
    // review. Probability per check = slotOpenPerYear / 4.
    const slotOpen = state.cohortSlotOpen || false
    if (!slotOpen) {
      return { eligible: false, blockedBy: 'waiting_for_slot', position }
    }
  }
  return { eligible: true, position, daysInRank, quartersInBand }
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

// UI-facing twin of the objectives-accelerant check in checkCohortPromotion.
// The "promotion review available" banner (RankObjectivesPanel) must only
// show when a review really would promote the player — this is the single
// source of truth both places read, so they can't drift apart.
export function promotionReviewGuaranteed(state) {
  return objectivesAccelerantReady(state)
}

// The exact tenure-days threshold a rank's objectives accelerant requires.
// Exported so UI copy (the promotion path) can explain the requirement without
// hand-computing the 50% fraction independently of the gate.
export function objectivesAccelerantThreshold(rankId) {
  const cfg = COHORT_PROMOTION[rankId]
  if (!cfg) return null
  return Math.ceil(cfg.minTenureDays * OBJECTIVES_TENURE_FRACTION)
}

// Compute the next rank after the current one.
export function nextRankAfter(rankId) {
  const idx = RANKS.findIndex(r => r.id === rankId)
  return RANKS[idx + 1] || null
}

// UI-facing promotion progress. Replaces the old stat-threshold progress bar
// (which showed movement toward a gate that doesn't actually promote anyone)
// with the real blocker from checkCohortPromotion — cohort position, tenure,
// consecutive quarters, or an open slot. Returns { fraction, label, blockedBy }.
export function cohortProgress(state) {
  const rankId = state.rank || 'graduate'
  const cfg = COHORT_PROMOTION[rankId]
  if (!cfg) return { fraction: 1, label: 'Top rank', blockedBy: 'terminal_rank' }
  const check = checkCohortPromotion(state)
  if (check.eligible) return { fraction: 1, label: 'Eligible for promotion', blockedBy: null }
  switch (check.blockedBy) {
    case 'no_cohort':
    case 'not_in_cohort':
      return { fraction: 0, label: 'Building your cohort standing', blockedBy: check.blockedBy }
    case 'cohort_position':
      return { fraction: 0.25, label: `#${check.position} of cohort — need top ${cfg.topN}`, blockedBy: 'cohort_position' }
    case 'tenure': {
      // The gate already applied the MD multiplier and handed us the real
      // floor — use it rather than re-reading the raw config, which is what
      // made this countdown disagree with the gate blocking it.
      const floor = check.minTenureDays ?? cfg.minTenureDays
      const frac = Math.min(1, (check.daysInRank || 0) / floor)
      return { fraction: 0.3 + frac * 0.4, label: `${Math.max(0, floor - (check.daysInRank || 0))}d tenure remaining`, blockedBy: 'tenure' }
    }
    case 'consecutive_quarters': {
      const frac = Math.min(1, (check.quartersInBand || 0) / cfg.consecutiveQuarters)
      return { fraction: 0.5 + frac * 0.3, label: `${check.quartersInBand || 0}/${cfg.consecutiveQuarters} quarters in band`, blockedBy: 'consecutive_quarters' }
    }
    case 'waiting_for_slot':
      return { fraction: 0.9, label: 'Top of cohort — waiting for a seat to open', blockedBy: 'waiting_for_slot' }
    default:
      return { fraction: 0.1, label: 'Building your cohort position', blockedBy: check.blockedBy || 'unknown' }
  }
}
