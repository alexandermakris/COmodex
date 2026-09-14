// careerCohort.js — Career v2 Phase 2: the named NPC cohort.
//
// Sibling of the existing `cohort.js` (which handles the intern-leaderboard
// surface). This module handles the v2 rank-cohort — 5 NPC peers at the
// player's firm at the player's rank, used for cohort-relative promotion.
//
// NPC personalities mirror the 5 bot personas from tools/sim/runBots.mjs:
//   • steady        — small size, wider stops (Conservative Carl)
//   • cowboy        — max size, momentum (Aggressive Annie)
//   • contrarian    — fades the most-extended (Contrarian Coco)
//   • trend         — SMA crossover (Trend-rider Tomás)
//   • erratic       — random (Coinflip Casey)

import { mulberry32 } from './prng.js'

const PERSONALITIES = ['steady', 'cowboy', 'contrarian', 'trend', 'erratic']

export const PERSONALITY_META = {
  steady:     { label: 'Steady',     dailyVol: 0.005, dailyBias: +0.0005, ddImpliedRatio: 0.3 },
  cowboy:     { label: 'Cowboy',     dailyVol: 0.022, dailyBias: +0.0008, ddImpliedRatio: 1.5 },
  contrarian: { label: 'Contrarian', dailyVol: 0.018, dailyBias: -0.0002, ddImpliedRatio: 1.1 },
  trend:      { label: 'Trend',      dailyVol: 0.012, dailyBias: +0.0009, ddImpliedRatio: 0.7 },
  erratic:    { label: 'Erratic',    dailyVol: 0.020, dailyBias: 0,       ddImpliedRatio: 1.0 },
}

const COHORT_FIRST_NAMES = [
  'Sarah', 'Marcus', 'Eleni', 'Priya', 'Tom', 'Jay', 'Mei', 'Lukas',
  'Anya', 'Olu', 'Sofia', 'Ben', 'Aishwarya', 'Theo', 'Kayla', 'Naomi',
  'Felix', 'Bilal', 'Chiara', 'Daniel', 'Esther', 'Ines', 'Yuki', 'Quan',
  'Rachel', 'Hannah', 'Idris', 'Juno', 'Ada', 'Will',
]
const COHORT_LAST_NAMES = [
  'Park', 'Vance', 'Dimitriou', 'Basu', 'Chen', 'Patel', 'Sato', 'Schmidt',
  'Volkov', 'Adebayo', 'Romano', 'Garcia', 'Iyer', 'Whitcombe', 'Hartwell',
  'Roth', 'Khan', 'Yusuf', 'Saeed', 'Caldwell', 'Quinn', 'Denmark',
]

function pick(arr, rng) { return arr[Math.floor(rng() * arr.length)] }
function stringHash(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0
  return h >>> 0
}

function generateName(rng, taken) {
  for (let i = 0; i < 50; i++) {
    const name = `${pick(COHORT_FIRST_NAMES, rng)} ${pick(COHORT_LAST_NAMES, rng)}`
    if (!taken.has(name)) { taken.add(name); return name }
  }
  return `Trader #${Math.floor(rng() * 9999)}`
}

// ─── Public API ────────────────────────────────────────────────────────────

// Initialise cohort for a (firm, rank) pair. Deterministic from save slot + firm + rank.
export function initialiseCohort({ firmId, rankId, saveSlot, playerName, playerStartEquity }) {
  const seed = stringHash(`${saveSlot || 'default'}:${firmId}:${rankId}`)
  const rng = mulberry32(seed)
  const members = []
  const taken = new Set()

  members.push({
    id: 'me',
    name: playerName || 'You',
    isPlayer: true,
    personality: 'unknown',
    equity: playerStartEquity,
    startingEquity: playerStartEquity,
    quartersInBand: 0,
  })

  while (members.length < 6) {
    const name = generateName(rng, taken)
    members.push({
      id: `npc_${stringHash(name)}`,
      name,
      isPlayer: false,
      personality: PERSONALITIES[(members.length - 1) % PERSONALITIES.length],
      equity: playerStartEquity * (0.9 + rng() * 0.2),
      startingEquity: playerStartEquity,
      quartersInBand: Math.floor(rng() * 3),
    })
  }

  return {
    firmId, rankId, seed,
    members,
    quarterlyScores: [],
    lastReviewQuarter: 0,
  }
}

// Step the cohort forward N days. NPC equity drifts based on personality
// + (optional) market-correlated component. Clamps to a sensible band so
// the cohort doesn't run away over thousands of days.
export function stepCohort(cohort, daysElapsed = 1, dailyMarketReturn = 0, dayIndex = 0) {
  if (!cohort?.members) return cohort
  // Seeded on the GAME day, not the wall clock. This used to mix in
  // `Date.now() / 86400000` — the real-world day number — with two
  // consequences: the cohort evolved differently depending on which calendar
  // day you happened to play (so no career was replayable), and because that
  // term is constant across a sitting, every game-day advanced in one session
  // replayed the identical noise sequence, pushing every NPC the same way
  // every day instead of drifting them independently.
  const rngSeed = (cohort.seed + dayIndex * 1013) >>> 0
  const rng = mulberry32(rngSeed)
  const nextMembers = cohort.members.map(m => {
    if (m.isPlayer) return m  // player equity tracked elsewhere
    const p = PERSONALITY_META[m.personality] || PERSONALITY_META.steady
    let totalReturn = 0
    for (let d = 0; d < daysElapsed; d++) {
      const noise = (rng() - 0.5) * p.dailyVol * 2
      const marketCorr = dailyMarketReturn * (0.4 + rng() * 0.4)
      totalReturn += p.dailyBias + noise + marketCorr
    }
    const nextEq = m.equity * (1 + totalReturn)
    const clamped = Math.max(m.startingEquity * 0.4, Math.min(m.startingEquity * 5, nextEq))
    return { ...m, equity: clamped }
  })
  return { ...cohort, members: nextMembers }
}

// Update the player's slot in the cohort with current equity.
export function syncPlayerEquity(cohort, playerEquity) {
  if (!cohort?.members) return cohort
  return {
    ...cohort,
    members: cohort.members.map(m => m.isPlayer ? { ...m, equity: playerEquity } : m),
  }
}

// Sortino-style this-quarter scoring. Honest about the bot-sim finding:
// raw return lets max-size always win, so we divide by implied downside.
export function computeQuarterlyScores(cohort) {
  if (!cohort?.members) return []
  return cohort.members.map(m => {
    const startEq = m.startingEquity || 50000
    const ret = (m.equity - startEq) / startEq
    const p = PERSONALITY_META[m.personality] || PERSONALITY_META.steady
    const approxDd = (p.ddImpliedRatio / 10) * Math.abs(ret)
    const score = ret / Math.max(0.01, 1 + approxDd)
    return {
      memberId: m.id,
      name: m.name,
      isPlayer: !!m.isPlayer,
      personality: m.personality,
      score: +score.toFixed(4),
      return: +ret.toFixed(4),
      approxDrawdown: +approxDd.toFixed(4),
      equity: +m.equity.toFixed(2),
      quartersInBand: m.quartersInBand || 0,
    }
  })
}

export function rankMembers(scores) {
  return [...scores].sort((a, b) => b.score - a.score).map((s, i) => ({ ...s, position: i + 1 }))
}

// Convenience: returns current ranked cohort with the player's position.
export function rankedCohort(cohort) {
  return rankMembers(computeQuarterlyScores(cohort))
}

export function playerPosition(cohort) {
  return rankedCohort(cohort).find(r => r.memberId === 'me')?.position || null
}

// Convenience — generate a fresh cohort from current game state. The caller
// passes the player's real equity: `state.equity` was a phantom field nothing
// ever wrote, so this silently fell back to raw cash and seeded the whole
// cohort — and every NPC's clamp band, which is startingEquity-relative —
// off a number that ignored the player's open book.
export function freshCohort(state, playerEquity) {
  return initialiseCohort({
    firmId: state.firmId || 'sterling',
    rankId: state.rank || 'graduate',
    saveSlot: state.slot != null ? String(state.slot) : 'default',
    playerName: state.name || 'Trader',
    playerStartEquity: playerEquity ?? state.cash ?? 50000,
  })
}
