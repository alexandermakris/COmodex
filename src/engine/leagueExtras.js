// leagueExtras.js — Online F10/F17/F19/F20.
//
// Pure helpers for the league config flags introduced in Online Batch 1:
//
//   • Handicap (F19) — strength rating + starting-cash adjustment
//   • Blind league (F20) — what the leaderboard hides
//   • Captain Pick (F10) — 2x multiplier on the picked commodity's P&L
//
// Profile-Badge evaluation (F17) lives in a sibling module
// (`leagueBadges.js`) since the catalog is large.
//
// All exports are pure functions of (league, members, etc.) — no
// React, no Supabase. State persistence is the caller's problem.

const HISTORY_KEY = 'commodex_league_history_v1'

// Read the player's last N league finishes from localStorage.
// Each entry: { league_id, final_rank, member_count, ended_at }
export function readLeagueHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    return JSON.parse(raw) || []
  } catch { return [] }
}

export function recordLeagueFinish(entry) {
  try {
    const list = readLeagueHistory()
    list.unshift({ ...entry, ended_at: Date.now() })
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 25)))
  } catch {}
}

// ─── F19: Handicap ──────────────────────────────────────────────────────────
// Strength rating ∈ [0, 1]: 0 = always last, 1 = always first.
// Computed from the last 5 finishes, decayed by recency.
// New players (≤ 1 finish) get 0.5 (neutral).
export function computeStrengthRating(history = readLeagueHistory()) {
  const recent = history.slice(0, 5)
  if (recent.length < 2) return 0.5
  let weight = 0
  let sum = 0
  recent.forEach((entry, i) => {
    const decay = Math.pow(0.85, i)  // recent finishes weigh more
    const finalRank = entry.final_rank || 0
    const size = entry.member_count || 1
    if (finalRank < 1 || size < 2) return
    const placement = 1 - ((finalRank - 1) / (size - 1))  // 1st → 1.0, last → 0.0
    sum += placement * decay
    weight += decay
  })
  if (weight === 0) return 0.5
  return Math.max(0, Math.min(1, sum / weight))
}

// Given a member list and the league baseline, return per-member
// starting-cash adjustments. Strongest is -10%, weakest is +10%,
// middle scales linearly. Members need a `strength` field.
export function applyHandicap(members, baseline) {
  if (!members || members.length < 2) {
    return (members || []).map(m => ({ ...m, starting_cash: baseline }))
  }
  const sorted = [...members].sort((a, b) => (b.strength ?? 0.5) - (a.strength ?? 0.5))
  const n = sorted.length
  return sorted.map((m, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1)        // 0 = strongest, 1 = weakest
    const adj = 1 + (t - 0.5) * 0.20              // -10% to +10%
    return { ...m, starting_cash: Math.round(baseline * adj) }
  })
}

// ─── F20: Blind league ──────────────────────────────────────────────────────
// What the UI should hide for a member who isn't `me`.
export function blindHidesEquity(league) {
  return !!(league?.config?.blind || league?.blind)
}

// Sanitise the public leaderboard for a blind league. Hides equity
// for everyone except the calling user.
export function sanitiseForBlind(members, meId, league) {
  if (!blindHidesEquity(league)) return members
  return (members || []).map(m =>
    m.user_id === meId ? m : { ...m, equity: null, hidden: true }
  )
}

// ─── F10: Captain Pick ──────────────────────────────────────────────────────
// State shape on each member: captain_pick = { commodity_id, week_start_ts }
// Multiplier applied to net P&L on the captain commodity for the current week.
export const CAPTAIN_MULTIPLIER = 2

export function captainEnabled(league) {
  return !!(league?.config?.captain || league?.captain_enabled)
}

// Given a member's equity, base starting cash, and captain P&L,
// return the league-display equity with captain bonus applied.
// captainPnl is the *net* P&L on the captain commodity this week,
// computed by the caller from trade history.
export function applyCaptainBonus(equity, captainPnl) {
  if (!Number.isFinite(captainPnl) || captainPnl === 0) return equity
  return equity + captainPnl * (CAPTAIN_MULTIPLIER - 1)
}

// Pick the Monday boundary (UTC) for the league's current week. Used
// to gate captain picks: a pick made before market open isn't public
// yet; after market open it locks.
export function currentWeekStartUtc(now = new Date()) {
  const d = new Date(now)
  const dow = d.getUTCDay()                       // Sun=0, Mon=1
  const daysSinceMon = (dow + 6) % 7
  d.setUTCDate(d.getUTCDate() - daysSinceMon)
  d.setUTCHours(0, 0, 0, 0)
  return d.getTime()
}
