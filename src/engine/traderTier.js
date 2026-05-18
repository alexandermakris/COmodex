// Trader Tier — a single lifetime cosmetic rank that aggregates the player's
// achievements across all four modes. Replaces the per-league/per-competition
// rank ladder that was dropped in P1, and gives Career retirements + Tycoon
// AUM peaks + League wins + Competition placements a single visible payoff.

const TIERS = [
  { id: 'cadet',   label: 'Cadet',   minPoints: 0,    accent: '#8899AA', tagline: 'Just signed in.' },
  { id: 'trader',  label: 'Trader',  minPoints: 50,   accent: '#94A3B8', tagline: 'You know your way around a brief.' },
  { id: 'senior',  label: 'Senior',  minPoints: 200,  accent: '#C8A84B', tagline: 'Seasoned. The MD remembers your name.' },
  { id: 'partner', label: 'Partner', minPoints: 500,  accent: '#E8C56B', tagline: 'You\'ve made the cycle work for you.' },
  { id: 'legend',  label: 'Legend',  minPoints: 1500, accent: '#FFE066', tagline: 'Society talks about you in the past tense, with respect.' },
]

export function getAllTiers() {
  return TIERS
}

// Resolve a tier definition from points.
export function tierFromPoints(points) {
  let current = TIERS[0]
  for (const t of TIERS) {
    if (points >= t.minPoints) current = t
  }
  return current
}

// Progress within the current tier (0 → 1). Used by the profile widget.
export function tierProgress(points) {
  const current = tierFromPoints(points)
  const idx = TIERS.findIndex(t => t.id === current.id)
  const next = TIERS[idx + 1]
  if (!next) return { current, next: null, pct: 1, pointsToNext: 0 }
  const span = next.minPoints - current.minPoints
  const into = Math.max(0, Math.min(span, points - current.minPoints))
  return { current, next, pct: into / span, pointsToNext: next.minPoints - points }
}

// ─── Points from each mode ────────────────────────────────────────────────

// Career — points from rank reached and retirement bonus per save slot.
// We read from localStorage directly to avoid importing from store.jsx (which
// would create a circular dependency).
const RANK_POINTS = {
  intern: 0, graduate: 5, analyst: 15, junior: 30,
  trader: 55, senior: 90, vp: 130, partner: 175,
}

function readCareerSlots() {
  const slots = []
  for (let i = 0; i < 3; i++) {
    try {
      const raw = localStorage.getItem(`commodex_career_slot_${i}`)
      if (raw) slots.push(JSON.parse(raw))
    } catch {}
  }
  return slots
}

export function careerPoints() {
  const slots = readCareerSlots()
  let pts = 0
  for (const c of slots) {
    pts += RANK_POINTS[c.rank] || 0
    if (c.retired) pts += 100
    if (c.bankrupt && (c.rank === 'senior' || c.rank === 'vp' || c.rank === 'partner')) {
      pts += 25  // pyrrhic — survived something hard
    }
  }
  return pts
}

// Tycoon — 1 point per $5m of AUM peak across all firms ever played.
function readTycoonFirm() {
  try {
    const raw = localStorage.getItem('commodex_firm_v1')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function tycoonPoints() {
  const firm = readTycoonFirm()
  if (!firm) return 0
  const peak = firm.peakAum || firm.aum || 0
  return Math.floor(peak / 5_000_000)
}

// Leagues — 50 points per league win, 20 per top-3 finish.
function readLeagues() {
  try {
    const raw = localStorage.getItem('commodex_leagues')
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function leaguePoints() {
  const leagues = readLeagues()
  let pts = 0
  for (const l of leagues) {
    if (l.endedAt && l.winner === l.selfMemberId) pts += 50
    else if (l.endedAt && l.podium?.includes?.(l.selfMemberId)) pts += 20
  }
  return pts
}

// Competitions — 30 points per win, 10 per top-10% finish.
function readCompetitionMeta() {
  try {
    const raw = localStorage.getItem('commodex_competition_meta_v1')
    return raw ? JSON.parse(raw) : { wins: 0, top10: 0, entered: 0 }
  } catch {
    return { wins: 0, top10: 0, entered: 0 }
  }
}

export function competitionPoints() {
  const meta = readCompetitionMeta()
  return (meta.wins || 0) * 30 + (meta.top10 || 0) * 10
}

// ─── Aggregate ────────────────────────────────────────────────────────────

export function totalPoints() {
  return careerPoints() + tycoonPoints() + leaguePoints() + competitionPoints()
}

// Convenience — the full picture for UI rendering.
export function getTraderTier() {
  const points = totalPoints()
  const progress = tierProgress(points)
  const breakdown = {
    career: careerPoints(),
    tycoon: tycoonPoints(),
    leagues: leaguePoints(),
    competitions: competitionPoints(),
  }
  return { points, ...progress, breakdown }
}
