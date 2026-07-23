// Full career ladder: Summer Intern → Graduate → Analyst → Junior Trader →
// Trader → Senior Trader → VP / Desk Lead → Partner.
//
// Each rank defines: stat thresholds, trading unlocks, tenure windows (in
// game-days), salary bands, desk expectations, and retention minimums.
//
// `min` below is NOT a promotion gate — it's read only by evaluateRank(),
// which exists purely to caption NPC rivals (see LegacyRival.jsx) by their
// synthetic stats. The player's real promotion gate is cohort-relative and
// lives in engine/cohortPromotion.js (checkCohortPromotion). `deskExpectations`
// is flavor text describing what the rank culturally expects — it does not
// gate anything; don't phrase it as a numeric requirement (remediation S1 —
// the old copy here read as a second, contradictory promotion meter next to
// the real cohort checklist on ObjectivesPage).

export const RANKS = [
  {
    id: 'intern', label: 'Summer Intern', tier: 0,
    min: { ret: 0, risk: 0, decision: 0, knowledge: 0 },
    maxPositions: 1, maxSizePct: 5, maxLeverage: 1, options: false,
    salary: 22_000, bookSize: 10_000,
    tenure: { min: 3, max: 25 },  // ~1 month
    deskExpectations: 'Finish internship. Show curiosity and avoid major mistakes.',
    retentionObjective: 'Complete the month without compliance flags.'
  },
  {
    id: 'graduate', label: 'Graduate', tier: 1,
    min: { ret: 0, risk: 10, decision: 8, knowledge: 12 },
    maxPositions: 1, maxSizePct: 8, maxLeverage: 1, options: false,
    salary: 35_000, bookSize: 25_000,
    tenure: { min: 7, max: 400 },  // ~1-2 years
    deskExpectations: 'Prove you can hold a book without hand-holding. The desk is watching who finishes near the top.',
    retentionObjective: 'Stay above bottom tier. No severe compliance issues.'
  },
  {
    id: 'analyst', label: 'Analyst', tier: 2,
    min: { ret: 0, risk: 25, decision: 22, knowledge: 35 },
    maxPositions: 1, maxSizePct: 10, maxLeverage: 1, options: false,
    salary: 52_000, bookSize: 50_000,
    tenure: { min: 14, max: 800 },
    deskExpectations: 'Build real conviction — the reasoning behind the trade should matter as much as the P&L.',
    retentionObjective: 'Return ≥5. No catastrophic losses.'
  },
  {
    id: 'junior', label: 'Junior Trader', tier: 3,
    min: { ret: 15, risk: 40, decision: 38, knowledge: 55 },
    maxPositions: 2, maxSizePct: 20, maxLeverage: 1, options: false,
    salary: 78_000, bookSize: 150_000,
    tenure: { min: 30, max: 1000 },
    deskExpectations: 'Handle size. Handle pressure. Start acting like the seat is yours.',
    retentionObjective: 'Return ≥20. Maintain risk discipline.'
  },
  {
    id: 'trader', label: 'Trader', tier: 4,
    min: { ret: 30, risk: 60, decision: 55, knowledge: 80 },
    maxPositions: 3, maxSizePct: 30, maxLeverage: 1.5, options: false,
    salary: 120_000, bookSize: 500_000,
    tenure: { min: 60, max: 1200 },
    deskExpectations: 'Run your own book with real discipline — no more looking over your shoulder.',
    retentionObjective: 'Return ≥35. Consistent quarterly performance.'
  },
  {
    id: 'senior', label: 'Senior Trader', tier: 5,
    min: { ret: 50, risk: 85, decision: 80, knowledge: 110 },
    maxPositions: 4, maxSizePct: 40, maxLeverage: 2, options: true,
    salary: 200_000, bookSize: 2_000_000,
    tenure: { min: 90, max: 1400 },
    deskExpectations: 'Mentor the desk below you. Numbers alone do not make partner.',
    retentionObjective: 'Return ≥55. No large drawdowns.'
  },
  {
    id: 'vp', label: 'VP / Desk Lead', tier: 6,
    min: { ret: 75, risk: 110, decision: 105, knowledge: 140 },
    maxPositions: 5, maxSizePct: 50, maxLeverage: 5, options: true,
    salary: 350_000, bookSize: 5_000_000,
    tenure: { min: 120, max: 1600 },
    deskExpectations: 'Own the desk culture and its P&L. The firm is deciding if you are one of them.',
    retentionObjective: 'Return ≥80. Desk performance above benchmark.'
  },
  {
    id: 'partner', label: 'Partner', tier: 7,
    min: { ret: 110, risk: 140, decision: 135, knowledge: 180 },
    maxPositions: 6, maxSizePct: 60, maxLeverage: 5, options: true,
    salary: 750_000, bookSize: 20_000_000,
    tenure: { min: Infinity, max: Infinity },  // no cap
    deskExpectations: 'Legacy. You have arrived.',
    retentionObjective: 'Maintain firm standards.'
  }
]

export function evaluateRank(stats) {
  if (!stats) return RANKS[0]
  let current = RANKS[0]
  for (const r of RANKS) {
    if (
      (stats.ret ?? 0) >= r.min.ret &&
      (stats.risk ?? 0) >= r.min.risk &&
      (stats.decision ?? 0) >= r.min.decision &&
      (stats.knowledge ?? 0) >= r.min.knowledge
    ) current = r
  }
  return current
}


// Tenure status for the current rank.
// Returns { daysInRank, status: 'early'|'eligible'|'at_risk'|'safe' }
export function tenureStatus(state) {
  const rank = rankById(state?.rank)
  const promotedDay = state?.lastPromotionDay ?? 0
  const daysInRank = (state?.dayIndex ?? 0) - promotedDay
  const t = rank.tenure || { min: Infinity, max: Infinity }
  if (daysInRank < t.min) return { daysInRank, status: 'early', label: `${t.min - daysInRank}d until eligible` }
  if (daysInRank >= t.max) return { daysInRank, status: 'at_risk', label: 'At risk — tenure exceeded' }
  return { daysInRank, status: 'eligible', label: 'Eligible for promotion' }
}

// Rank by id lookup
export function rankById(id) {
  return RANKS.find(r => r.id === id) || RANKS[0]
}

// Prestige score — a holistic reputation number used to gate elite firm access.
// Derived from: rank tier (0-7), net MD relationship across cities, compliance
// record, decision quality, and notable career milestones.
export function playerPrestige(state) {
  if (!state) return 0
  const rank = rankById(state.rank || 'intern')
  const tier = rank.tier ?? 0

  // Net MD relationships across all cities (can be negative)
  const mdRel = Object.values(state.flags?.mdRel || {}).reduce((s, v) => s + (v || 0), 0)

  // Compliance bonus (max +3, penalised per warning)
  const compWarnings = state.flags?.complianceWarning || 0
  const compBonus = Math.max(-3, 3 - compWarnings)

  // Decision quality contribution
  const decBonus = Math.min(6, Math.floor((state.stats?.decision || 0) / 20))

  // Notable wins on career timeline
  const notableWins = (state.careerTimeline || []).filter(t => t.kind === 'big_win').length
  const winBonus = Math.min(4, notableWins)

  // Social capital contribution (if available)
  const socialBonus = Math.floor(((state.socialCapital ?? 50) - 50) / 20)

  return Math.max(0, Math.round(tier * 1.5 + mdRel * 0.25 + compBonus + decBonus + winBonus + socialBonus))
}
