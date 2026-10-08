// Full career ladder: Summer Intern → Graduate → Analyst → Junior Trader →
// Trader → Senior Trader → VP / Desk Lead → Partner.
//
// Each rank defines: stat thresholds, trading unlocks, tenure windows (in
// game-days), salary bands, desk expectations, and retention minimums.
//
// `min` below is NOT a promotion gate — it's read only by evaluateRank(),
// which exists purely to caption NPC rivals (see LegacyRival.jsx) by their
// synthetic stats. The player's real promotion gate is cohort-relative and
// lives in engine/cohortPromotion.js (getPromotionStatus). `deskExpectations`
// is flavor text describing what the rank culturally expects — it does not
// gate anything; don't phrase it as a numeric requirement (remediation S1 —
// the old copy here read as a second, contradictory promotion meter next to
// the real cohort checklist on the promotion path).

export const RANKS = [
  {
    id: 'graduate', label: 'Graduate', tier: 0,
    min: { ret: 0, risk: 0, decision: 0, knowledge: 0 },
    maxPositions: 1, maxSizePct: 8, maxLeverage: 1, options: false,
    salary: 35_000, bookSize: 25_000,
    tenure: { min: 7, max: 400 },  // ~1-2 years
    deskExpectations: 'The graduate programme. Learn the products, keep a clean record, and finish near the top of your intake.',
    retentionObjective: 'Complete the programme without compliance flags.'
  },
  {
    id: 'analyst', label: 'Analyst', tier: 1,
    min: { ret: 0, risk: 25, decision: 22, knowledge: 35 },
    // The first promotion has to be felt at the terminal. Graduate -> Analyst
    // used to change nothing the player could use (one slot either side, same
    // leverage, no options) - just a slightly larger size cap. A second slot is
    // the smallest change that is unmistakable, and it keeps every later rung
    // meaningful: Junior still adds size and a 3x book, Trader adds a slot and
    // leverage, Senior options, and so on up.
    maxPositions: 2, maxSizePct: 10, maxLeverage: 1, options: false,
    salary: 52_000, bookSize: 50_000,
    tenure: { min: 14, max: 800 },
    deskExpectations: 'Build real conviction — the reasoning behind the trade should matter as much as the P&L.',
    retentionObjective: 'Return ≥5. No catastrophic losses.'
  },
  {
    id: 'junior', label: 'Junior Trader', tier: 2,
    min: { ret: 15, risk: 40, decision: 38, knowledge: 55 },
    maxPositions: 2, maxSizePct: 20, maxLeverage: 1, options: false,
    salary: 78_000, bookSize: 150_000,
    tenure: { min: 30, max: 1000 },
    deskExpectations: 'Handle size. Handle pressure. Start acting like the seat is yours.',
    retentionObjective: 'Return ≥20. Maintain risk discipline.'
  },
  {
    id: 'trader', label: 'Trader', tier: 3,
    min: { ret: 30, risk: 60, decision: 55, knowledge: 80 },
    maxPositions: 3, maxSizePct: 30, maxLeverage: 1.5, options: false,
    salary: 120_000, bookSize: 500_000,
    tenure: { min: 60, max: 1200 },
    deskExpectations: 'Run your own book with real discipline — no more looking over your shoulder.',
    retentionObjective: 'Return ≥35. Consistent quarterly performance.'
  },
  {
    id: 'senior', label: 'Senior Trader', tier: 4,
    min: { ret: 50, risk: 85, decision: 80, knowledge: 110 },
    maxPositions: 4, maxSizePct: 40, maxLeverage: 2, options: true,
    salary: 200_000, bookSize: 2_000_000,
    tenure: { min: 90, max: 1400 },
    deskExpectations: 'Mentor the desk below you. Numbers alone do not make partner.',
    retentionObjective: 'Return ≥55. No large drawdowns.'
  },
  {
    id: 'vp', label: 'VP / Desk Lead', tier: 5,
    min: { ret: 75, risk: 110, decision: 105, knowledge: 140 },
    maxPositions: 5, maxSizePct: 50, maxLeverage: 5, options: true,
    salary: 350_000, bookSize: 5_000_000,
    tenure: { min: 120, max: 1600 },
    deskExpectations: 'Own the desk culture and its P&L. The firm is deciding if you are one of them.',
    retentionObjective: 'Return ≥80. Desk performance above benchmark.'
  },
  {
    id: 'partner', label: 'Partner', tier: 6,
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


// Rank by id lookup
// Ladder order by id — the single place that knows the sequence, so screens
// compare ranks by name instead of by a tier number that shifts when the
// ladder changes (it did: the summer-internship rank was removed).
export const RANK_IDS = ['graduate', 'analyst', 'junior', 'trader', 'senior', 'vp', 'partner']

/** Is `rankId` at or above `minId` on the ladder? */
export function rankAtLeast(rankId, minId) {
  return RANK_IDS.indexOf(rankId) >= RANK_IDS.indexOf(minId)
}

export function rankById(id) {
  return RANKS.find(r => r.id === id) || RANKS[0]
}
