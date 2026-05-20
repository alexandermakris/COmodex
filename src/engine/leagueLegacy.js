// leagueLegacy.js — Online F8: League Legacy / Hall of Fame
//
// Persists every finished league locally as an archived record. v1
// uses localStorage; v2 will mirror to Supabase so non-members can
// also load the page.

const KEY = 'commodex_league_legacy_v1'

export function readLegacy() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    return JSON.parse(raw) || []
  } catch { return [] }
}

function writeLegacy(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 50))) } catch {}
}

// Save a finished league. Idempotent — re-saving the same league_id
// overwrites the prior entry (final results may shift if a member's
// equity hasn't fully synced when the screen first renders).
export function archiveLeague({ league, members, meId, theme }) {
  const list = readLegacy()
  const idx = list.findIndex(l => l.league_id === league.id)
  const inverse = league.format === 'inverse-week'
  const sorted = [...(members || [])].sort((a, b) =>
    inverse ? a.equity - b.equity : b.equity - a.equity,
  ).map((m, i) => ({
    position: i + 1,
    user_id: m.user_id,
    display_name: m.display_name,
    equity: m.equity,
  }))
  const entry = {
    league_id: league.id,
    name: league.name,
    format: league.format,
    duration_days: league.duration_days,
    theme_id: league.config?.theme_id || null,
    theme_name: theme?.name || null,
    theme_accent: theme?.accent || null,
    starting_cash: league.config?.starting_cash || 50000,
    ended_at: Date.now(),
    me_id: meId,
    standings: sorted,
  }
  if (idx >= 0) list[idx] = entry
  else list.unshift(entry)
  writeLegacy(list)
  return entry
}

export function findLegacy(leagueId) {
  return readLegacy().find(l => l.league_id === leagueId) || null
}
