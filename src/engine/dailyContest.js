// dailyContest.js — Online F22: Daily Featured Contest
//
// Same seeded contest for every player every day. Local-only v1 —
// the player plays it once, the result is saved, and the next day
// resets at local midnight. v2 adds a Supabase leaderboard.

import { mulberry32 } from './prng.js'

// Catalog of one-trade daily scenarios. Pick deterministically by date.
const SCENARIOS = [
  {
    id: 'crude_choice',
    title: 'Crude or Brent?',
    pitch: 'OPEC+ meets at 14:00. Pick the long, walk away with the spread.',
    commodities: ['CRUDE', 'BRENT'],
    duration_hours: 24,
    starting_cash: 5000,
  },
  {
    id: 'flight_to_gold',
    title: 'Flight to gold',
    pitch: 'Yields cratered overnight. Long the safe haven or short the spike?',
    commodities: ['GOLD', 'SILVER'],
    duration_hours: 24,
    starting_cash: 5000,
  },
  {
    id: 'softs_rotation',
    title: 'Softs rotation',
    pitch: 'Brazil frost. Cocoa, coffee, sugar — pick the one that moves.',
    commodities: ['COCOA', 'COFFEE', 'SUGAR'],
    duration_hours: 24,
    starting_cash: 5000,
  },
  {
    id: 'metals_squeeze',
    title: 'Metals squeeze',
    pitch: 'LME inventory at a 5-year low. Long copper, nickel, or zinc?',
    commodities: ['COPPER', 'NICKEL', 'ZINC'],
    duration_hours: 24,
    starting_cash: 5000,
  },
  {
    id: 'grains_weather',
    title: 'Grains weather',
    pitch: 'Heatwave in the corn belt. One pick — wheat, corn, or soybeans.',
    commodities: ['WHEAT', 'CORN', 'SOYBEANS'],
    duration_hours: 24,
    starting_cash: 5000,
  },
  {
    id: 'gas_winter',
    title: 'Gas winter trade',
    pitch: 'Cold snap incoming. Natgas spike or shoulder demand bust?',
    commodities: ['NATGAS', 'GASOLINE'],
    duration_hours: 24,
    starting_cash: 5000,
  },
  {
    id: 'pgm_pivot',
    title: 'PGM pivot',
    pitch: 'Auto-cat substitution news. Platinum, palladium, or stay flat?',
    commodities: ['PLATINUM', 'PALLADIUM'],
    duration_hours: 24,
    starting_cash: 5000,
  },
]

function todayKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Hash a date string to an integer in a stable way.
function dateSeed(key) {
  let h = 0
  for (let i = 0; i < key.length; i++) h = ((h << 5) - h + key.charCodeAt(i)) | 0
  return h >>> 0
}

// Today's contest is the same for everyone — picked deterministically
// from the catalog by date.
export function getTodayContest() {
  const key = todayKey()
  const seed = dateSeed(key)
  const rng = mulberry32(seed)
  const scenario = SCENARIOS[Math.floor(rng() * SCENARIOS.length)]
  return {
    ...scenario,
    date: key,
    seed,
  }
}

// ─── Result persistence ──────────────────────────────────────────────────
// We keep one record per day in localStorage. Reads are cheap; the UI
// uses this to decide "show contest" vs "show your result".

const RESULTS_KEY = 'commodex_daily_contest_results_v1'

export function readDailyResults() {
  try {
    const raw = localStorage.getItem(RESULTS_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch { return {} }
}

export function getTodayResult() {
  return readDailyResults()[todayKey()] || null
}

export function recordTodayResult(payload) {
  const all = readDailyResults()
  all[todayKey()] = { ...payload, finished_at: Date.now() }
  try { localStorage.setItem(RESULTS_KEY, JSON.stringify(all)) } catch {}
  return all[todayKey()]
}

// ─── Streak ──────────────────────────────────────────────────────────────
// Count consecutive days the player has finished the daily contest.
export function dailyContestStreak() {
  const all = readDailyResults()
  let streak = 0
  const d = new Date()
  while (true) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    if (!all[key]) break
    streak += 1
    d.setDate(d.getDate() - 1)
  }
  return streak
}
