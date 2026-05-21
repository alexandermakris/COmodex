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

// Per-rank promotion config. Top N of cohort, min tenure, consecutive
// quarters, slot-opening rate. Steepens as you climb.
//
// Floor on min tenure is in game-days (~252 trading days per year).
export const COHORT_PROMOTION = {
  intern:    { topN: 4, ofN: 5, minTenureDays:  60,  consecutiveQuarters: 1,  slotOpenPerYear: null },  // null = unlimited slots
  graduate:  { topN: 4, ofN: 6, minTenureDays: 252,  consecutiveQuarters: 2,  slotOpenPerYear: null },
  analyst:   { topN: 3, ofN: 6, minTenureDays: 378,  consecutiveQuarters: 3,  slotOpenPerYear: null },
  junior:    { topN: 2, ofN: 6, minTenureDays: 504,  consecutiveQuarters: 4,  slotOpenPerYear: 1.5 },   // slots from here up
  trader:    { topN: 2, ofN: 6, minTenureDays: 756,  consecutiveQuarters: 5,  slotOpenPerYear: 1.0 },
  senior:    { topN: 1, ofN: 4, minTenureDays: 1008, consecutiveQuarters: 6,  slotOpenPerYear: 0.7 },
  vp:        { topN: 1, ofN: 5, minTenureDays: 1260, consecutiveQuarters: 8,  slotOpenPerYear: 0.5 },
  partner:   null,                                                                                       // terminal
}

// Per-rank manage-out config. Bottom 20% for N consecutive quarters.
export const MANAGE_OUT = {
  intern:    { quartersAtBottom: null },   // interns aren't managed out
  graduate:  { quartersAtBottom: 5 },
  analyst:   { quartersAtBottom: 5 },
  junior:    { quartersAtBottom: 4 },
  trader:    { quartersAtBottom: 4 },
  senior:    { quartersAtBottom: 4 },
  vp:        { quartersAtBottom: 6 },      // partners are forgiving — slot scarcity does the work
  partner:   { quartersAtBottom: null },   // partner manage-out is the Scandal Arc
}

// Returns { eligible, blockedBy, slotOpen, position, quartersInBand }.
// `eligible` true means the player should promote *now*.
export function checkCohortPromotion(state) {
  const rankId = state.rank || 'intern'
  const cfg = COHORT_PROMOTION[rankId]
  if (!cfg) return { eligible: false, blockedBy: 'terminal_rank' }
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
  const lastPromo = state.lastPromotionDay || 0
  const daysInRank = (state.dayIndex || 0) - lastPromo
  if (daysInRank < cfg.minTenureDays) {
    return { eligible: false, blockedBy: 'tenure', position, daysInRank, minTenureDays: cfg.minTenureDays }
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
  const rankId = state.rank || 'intern'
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

// Compute the next rank after the current one.
export function nextRankAfter(rankId) {
  const idx = RANKS.findIndex(r => r.id === rankId)
  return RANKS[idx + 1] || null
}
