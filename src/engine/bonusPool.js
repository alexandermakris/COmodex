// bonusPool.js — Career v2 Phase 5: annual bonus pool.
//
// In real banking the bonus dwarfs the salary. v2 makes bonus the
// immediate annual feedback loop for cohort performance.
//
// Per-rank base bonus × per-rank-position cohort multiplier × firm
// performance multiplier. Paid out at the Annual Gala. Accumulates as
// personal wealth (separate from book equity — can't be traded).
//
// Partner rank uses carry (% of firm P&L) instead of a fixed base.

import { rankedCohort } from './careerCohort.js'

// Per-rank base bonus (annual £). Salary is in src/engine/ranks.js — bonus
// is roughly 2-4× salary at the lower ranks, growing steeper up the ladder.
export const RANK_BASE_BONUS = {
  intern:   2_000,
  graduate: 8_000,
  analyst:  20_000,
  junior:   60_000,
  trader:   180_000,
  senior:   400_000,
  vp:       900_000,
  partner:  null,            // partner uses carry %, not a fixed bonus
}

// Cohort-position multiplier on the base bonus. #1 takes a 1.5× share;
// bottom-of-cohort gets nothing. The distribution is real — top traders
// take meaningful multiples of the median.
export const COHORT_BONUS_MULT = [1.5, 1.2, 1.0, 0.7, 0.4, 0.0]

// Partner carry: % of firm-wide annual P&L distributed across the partners.
// 20% of firm P&L pool, split by partner cohort position (top partner takes more).
export const PARTNER_CARRY_PCT = 0.20

export function bonusForRank(rankId, cohortPosition, cohortSize, firmPerformanceMult = 1.0) {
  if (rankId === 'partner') return null
  const base = RANK_BASE_BONUS[rankId] || 0
  const pos = Math.max(1, Math.min(cohortSize, cohortPosition || cohortSize))
  // Linear-interpolated multiplier across positions
  const idx = Math.min(COHORT_BONUS_MULT.length - 1, pos - 1)
  const mult = COHORT_BONUS_MULT[idx]
  return Math.round(base * mult * firmPerformanceMult)
}

export function partnerCarryForYear(firmAnnualPnl, cohortPosition, cohortSize) {
  if (!firmAnnualPnl || firmAnnualPnl <= 0) return 0
  const pool = firmAnnualPnl * PARTNER_CARRY_PCT
  // Partners share — top partner takes 60%, others split the rest.
  if ((cohortPosition || 1) === 1) return Math.round(pool * 0.6)
  return Math.round(pool * 0.4 / Math.max(1, cohortSize - 1))
}

// Compute the bonus for the player at year-end. Pure function — returns
// payload the reducer can fold into state.
export function computeAnnualBonus(state) {
  const cohort = state.careerCohort
  if (!cohort) return { bonusPaid: 0, basis: 'no_cohort', cohortPosition: null }
  const ranked = rankedCohort(cohort)
  const me = ranked.find(r => r.isPlayer)
  const position = me?.position || ranked.length
  const cohortSize = ranked.length

  // Approximate firm performance: 1.0 base, scaled by mean cohort return.
  const meanRet = ranked.reduce((s, r) => s + r.return, 0) / Math.max(1, ranked.length)
  const firmPerfMult = Math.max(0.3, Math.min(2.0, 1 + meanRet * 4))

  let bonusPaid
  if (state.rank === 'partner') {
    // Partners get carry; approximate firm annual P&L from cumulative book delta.
    const approxFirmPnl = (state.equity || 0) * meanRet * cohortSize * 5  // heuristic firm-scale
    bonusPaid = partnerCarryForYear(approxFirmPnl, position, cohortSize)
  } else {
    bonusPaid = bonusForRank(state.rank || 'intern', position, cohortSize, firmPerfMult)
  }

  return {
    year: new Date().getFullYear(),
    rankId: state.rank || 'intern',
    cohortPosition: position,
    cohortSize,
    firmPerfMult: +firmPerfMult.toFixed(2),
    basis: state.rank === 'partner' ? 'partner_carry' : 'cohort_share',
    bonusPaid: bonusPaid || 0,
    paidOnDay: state.dayIndex || 0,
  }
}
