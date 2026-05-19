// leagueGameApi.js
// Supabase calls that fire from *inside* a live league (saving your
// trades, reading other members' equity, subscribing to realtime).
// Kept separate from leagueApi.js to make the dependency surface
// of each screen obvious.

import { supabase } from '../../lib/supabase.js'

// ─── Loads ─────────────────────────────────────────────────────────────────

// Fetch a single league + the caller's membership row in one trip.
// Returns { league, membership } or throws.
export async function loadLeagueWithMembership(leagueId) {
  const { data: leagueRow, error: leagueErr } = await supabase
    .from('leagues')
    .select('*')
    .eq('id', leagueId)
    .maybeSingle()
  if (leagueErr) throw new Error(leagueErr.message || 'Could not load league.')
  if (!leagueRow) throw new Error('League not found (or you’re not a member).')

  const userRes = await supabase.auth.getUser()
  const uid = userRes.data?.user?.id
  if (!uid) throw new Error('You need to be signed in.')

  const { data: memberRow, error: memErr } = await supabase
    .from('league_members')
    .select('*')
    .eq('league_id', leagueId)
    .eq('user_id', uid)
    .maybeSingle()
  if (memErr) throw new Error(memErr.message || 'Could not load membership.')
  if (!memberRow) throw new Error('You’re not a member of this league.')

  return { league: leagueRow, membership: memberRow }
}

// Members of a league, ordered by equity (highest first).
// For Inverse Week format, the caller can reverse client-side.
export async function listLeagueMembers(leagueId) {
  const { data, error } = await supabase
    .from('league_members')
    .select('user_id, display_name, equity, eliminated, finished, final_rank, joined_at')
    .eq('league_id', leagueId)
    .order('equity', { ascending: false })
  if (error) throw new Error(error.message || 'Could not load leaderboard.')
  return (data || []).map((m, i) => ({
    ...m,
    position: i + 1,
    equity: Number(m.equity),
  }))
}

// ─── Writes ────────────────────────────────────────────────────────────────

// Save the caller's per-league state + equity. Upsert against the
// (league_id, user_id) primary key. Called debounced from inside the
// trading desk after every reducer tick.
export async function saveMyLeagueState(leagueId, state, equity) {
  const userRes = await supabase.auth.getUser()
  const uid = userRes.data?.user?.id
  if (!uid) return  // not signed in — silently skip

  // Trim the saved state down to what the engine needs to resume. The full
  // store has many Career-flavored fields (mood, careerTimeline, rivals,
  // cohort, ambient) we don't need to persist for a league. Keep it lean
  // so the jsonb column stays reasonable.
  const trimmed = {
    cash:           state.cash,
    initialCash:    state.initialCash,
    seed:           state.seed,
    dayIndex:       state.dayIndex,
    prices:         state.prices,
    variables:      state.variables,
    positions:      state.positions,
    closedTrades:   (state.closedTrades || []).slice(-50),
    journal:        (state.journal || []).slice(-50),
    eventLog:       (state.eventLog || []).slice(-30),
    history:        state.history,
    isLeagueMode:   true,
    leagueId,
  }

  const { error } = await supabase
    .from('league_members')
    .update({
      state: trimmed,
      equity: Math.round(Number.isFinite(equity) ? equity : 50000),
    })
    .eq('league_id', leagueId)
    .eq('user_id', uid)

  if (error) {
    console.warn('[leagueGameApi] saveMyLeagueState failed:', error)
  }
}

// ─── Realtime ──────────────────────────────────────────────────────────────

// Subscribe to UPDATE events on league_members for this league. Returns the
// channel — call .unsubscribe() in your effect cleanup.
//
// Requires the league_members table to be in the supabase_realtime publication
// — see supabase/migrations/002_phase5_realtime.sql.
export function subscribeToLeagueMembers(leagueId, onChange) {
  const channel = supabase
    .channel(`league:${leagueId}:members`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'league_members',
        filter: `league_id=eq.${leagueId}`,
      },
      (payload) => {
        try { onChange(payload) } catch (e) { console.warn(e) }
      },
    )
    .subscribe()
  return channel
}
