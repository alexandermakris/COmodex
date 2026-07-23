// cohortAlumni.js — Career 50 #40 + #41: alumni pool + decade refresh.
//
// When a cohort member leaves your firm (managed out / transferred /
// promoted to another firm / retired), they enter the alumni pool.
// The pool is persistent across the player's career and feeds:
//   • Named rivals in Online leagues (visible badge "you worked with X")
//   • Bloomberg Moment mentions ("Your old desk-mate Sarah just made VP at Hartwell.")
//   • Decade-end refresh — when half the cohort refreshes, old
//     members go to alumni; new juniors arrive.

import { mulberry32 } from './prng.js'

// Record an alumnus when a cohort member exits.
export function recordAlumnus(state, member, reason, atDay) {
  const existing = state.cohortAlumni || []
  if (existing.some(a => a.id === member.id)) return state
  return {
    ...state,
    cohortAlumni: [
      ...existing,
      {
        id: member.id,
        name: member.name,
        personality: member.personality,
        reason,                          // 'managed_out' | 'transferred' | 'promoted_away' | 'retired'
        leftDay: atDay,
        finalEquity: member.equity,
        finalRank: state.rank,           // rank the player was at when they left
      },
    ],
  }
}

// Returns alumni for display.
export function listAlumni(state) {
  return state.cohortAlumni || []
}

// Decade-end refresh — at year 10 of the player's career, half the
// NPCs in the cohort are swapped for new juniors. Old ones become alumni.
const DECADE_DAYS = 252 * 10

export function shouldDecadeRefresh(state) {
  if (!state.careerCohort) return false
  const lastRefresh = state.lastCohortDecadeRefresh || 0
  const today = state.dayIndex || 0
  return today - lastRefresh >= DECADE_DAYS
}

export function performDecadeRefresh(state) {
  const cohort = state.careerCohort
  if (!cohort?.members) return state
  const today = state.dayIndex || 0
  const rng = mulberry32(today + 99)
  // Half the NPC cohort (3 of 5) refreshes.
  const others = cohort.members.filter(m => !m.isPlayer)
  const toReplace = others.slice(0, Math.ceil(others.length / 2))
  // Move replaced to alumni
  let nextState = { ...state }
  for (const m of toReplace) {
    nextState = recordAlumnus(nextState, m, 'retired', today)
  }
  // Build new cohort with fresh juniors (re-use the name pool)
  const newNames = ['Aria','Diego','Hana','Kofi','Mai','Nikolai','Pari','Ruth','Sami','Tara']
  const newMembers = toReplace.map((m, i) => ({
    id: `npc_refresh_${today}_${i}`,
    name: `${newNames[(today + i) % newNames.length]} ${pickLastName(rng)}`,
    isPlayer: false,
    personality: m.personality,    // same personality slot
    equity: cohort.members[0]?.startingEquity || 50000,
    startingEquity: cohort.members[0]?.startingEquity || 50000,
    quartersInBand: 0,
    bornAt: Date.now(),
  }))
  const keptOthers = others.slice(Math.ceil(others.length / 2))
  const player = cohort.members.find(m => m.isPlayer)
  const nextCohort = {
    ...cohort,
    members: [player, ...keptOthers, ...newMembers].filter(Boolean),
  }
  return {
    ...nextState,
    careerCohort: nextCohort,
    lastCohortDecadeRefresh: today,
    careerTimeline: [
      ...(nextState.careerTimeline || []),
      { day: today, kind: 'cohort_refresh', text: 'A new generation joins the cohort.' },
    ],
  }
}

function pickLastName(rng) {
  const lasts = ['Park','Vance','Chen','Patel','Iyer','Sato','Schmidt','Romano','Volkov','Adebayo']
  return lasts[Math.floor(rng() * lasts.length)]
}

// Triple Crown — Career 50 #46
export function hasTripleCrown(state) {
  // Career Partner check
  const isPartner = state.rank === 'partner' || state.retired
  // Online league win (read localStorage)
  let onlineWin = false
  try {
    const legacy = JSON.parse(localStorage.getItem('commodex_league_legacy_v1') || '[]')
    onlineWin = legacy.some(l => l.standings?.[0]?.user_id === state.userId)
  } catch {}
  // Competition win (competitions meta tracks lifetime wins)
  let competitionWin = false
  try {
    const meta = JSON.parse(localStorage.getItem('commodex_competition_meta_v1') || '{}')
    competitionWin = (meta.wins || 0) > 0
  } catch {}
  return { isPartner, onlineWin, competitionWin, allThree: isPartner && onlineWin && competitionWin }
}
