// Intern / Graduate cohort engine.
// Creates 9 AI peers who sit alongside the player on the programme.
// Each has a personality, skill level, and daily performance that
// drifts based on a seeded RNG. The leaderboard shows rank within
// the cohort — giving a sense of competition during the early career.

import { mulberry32, gaussian } from './prng.js'

const INTERN_NAMES = [
  { id: 'coh_1',  name: 'Sophie Laurent',    uni: 'HEC Paris',             style: 'diligent',    skill: 0.42 },
  { id: 'coh_2',  name: 'James Okoro',       uni: 'LSE',                   style: 'aggressive',  skill: 0.55 },
  { id: 'coh_3',  name: 'Mei Zhao',          uni: 'Tsinghua',              style: 'analytical',  skill: 0.60 },
  { id: 'coh_4',  name: 'Carlos Vega',       uni: 'IE Business School',    style: 'social',      skill: 0.38 },
  { id: 'coh_5',  name: 'Hannah Kim',        uni: 'Columbia',              style: 'diligent',    skill: 0.50 },
  { id: 'coh_6',  name: 'Liam Byrne',        uni: 'Trinity College Dublin',style: 'aggressive',  skill: 0.45 },
  { id: 'coh_7',  name: 'Aisha Patel',       uni: 'Imperial',              style: 'analytical',  skill: 0.52 },
  { id: 'coh_8',  name: 'Viktor Novak',      uni: 'Charles University',    style: 'social',      skill: 0.35 },
  { id: 'coh_9',  name: 'Olivia Chen',       uni: 'Wharton',               style: 'diligent',    skill: 0.58 }
]

export function initialiseCohort(seed) {
  const rng = mulberry32((seed + 777) >>> 0)
  return INTERN_NAMES.map(p => ({
    ...p,
    score: 50 + Math.floor(rng() * 20 - 10),   // performance score 0-100
    streak: 0,
    eliminated: false,
    note: null   // recent event flavour
  }))
}

// Step one day. Each peer's score drifts based on skill + noise.
// Called from STEP_MARKET in the reducer.
export function stepCohort(cohort, state) {
  if (!cohort || cohort.length === 0) return cohort
  return cohort.map((p, i) => {
    if (p.eliminated) return p
    const rng = mulberry32((state.seed + state.dayIndex * 41 + i * 73) >>> 0)
    const noise = gaussian(rng) * 3
    const bias = (p.skill - 0.5) * 1.2  // better skill = slow upward drift
    const delta = noise + bias
    const score = Math.max(0, Math.min(100, p.score + delta))
    const streak = delta > 0
      ? (p.streak > 0 ? p.streak + 1 : 1)
      : delta < 0 ? (p.streak < 0 ? p.streak - 1 : -1) : 0

    // Occasional flavour note (seeded, ~10% chance)
    let note = p.note
    if (rng() < 0.10) {
      note = pickNote(p, rng)
    }

    return { ...p, score, streak, note }
  })
}

function pickNote(peer, rng) {
  const pool = {
    diligent: [
      'Stayed late finishing a model.',
      'First one in, last one out.',
      'Asked three questions in the research meeting.',
      'Spotted a data error in the weekly pack.'
    ],
    aggressive: [
      'Pitched a trade idea to the MD unprompted.',
      'Got into a heated debate with a senior.',
      'Doubled down on a losing sim position.',
      'Volunteered for the hardest rotation.'
    ],
    analytical: [
      'Built an automated dashboard overnight.',
      'Corrected a formula in the desk model.',
      'Quietly published a research note.',
      'Found a correlation nobody else spotted.'
    ],
    social: [
      'Organised drinks with the whole cohort.',
      'Spent lunch networking with the sales team.',
      'Knows everyone on the floor by name already.',
      'Got invited to a client dinner through charm alone.'
    ]
  }
  const opts = pool[peer.style] || pool.diligent
  return opts[Math.floor(rng() * opts.length)]
}

// Build a sorted cohort leaderboard including the player.
export function cohortLeaderboard(state) {
  const cohort = state.cohort || []
  const you = {
    id: 'you',
    name: state.name || 'You',
    uni: state.university || '',
    score: playerCohortScore(state),
    streak: 0,
    isYou: true,
    eliminated: false
  }
  const all = [you, ...cohort.filter(p => !p.eliminated).map(p => ({ ...p, isYou: false }))]
  all.sort((a, b) => b.score - a.score)
  return all
}

// Derive a comparable score for the player from stats (0-100 range).
function playerCohortScore(state) {
  const s = state.stats || {}
  // Weighted combo of the four stats, clamped to 0-100
  const raw = (s.ret || 0) * 0.3 + (s.risk || 0) * 0.25 + (s.decision || 0) * 0.25 + (s.knowledge || 0) * 0.03
  return Math.max(0, Math.min(100, raw + 40))
}
