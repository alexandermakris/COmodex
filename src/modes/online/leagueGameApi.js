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

// How many days of price/variable history to persist. The live engine caps
// its in-memory history at 730 (store.jsx STEP_MARKET), but 730 days × every
// commodity is a >1MB jsonb blob per save. The charts, weekly report and
// trade autopsy only ever look back a few weeks, so a 120-day tail is ample
// for resume and keeps the saved row small.
const SAVED_HISTORY_DAYS = 120

// Trim state.history (shape: { priceHistory: {[commodity]: [{day,price,volume}]},
// variablesHistory: [...], eventMarkers: [...], finalVariables, finalPrices })
// down to its most-recent tail. The last entry of each array stays the current
// day, so autopsy's distance-from-present indexing into variablesHistory keeps
// resolving recent trades correctly.
function trimHistory(history) {
  if (!history || typeof history !== 'object') return history
  const priceHistory = {}
  const src = history.priceHistory || {}
  for (const key of Object.keys(src)) {
    priceHistory[key] = Array.isArray(src[key]) ? src[key].slice(-SAVED_HISTORY_DAYS) : src[key]
  }
  return {
    ...history,
    priceHistory,
    variablesHistory: Array.isArray(history.variablesHistory)
      ? history.variablesHistory.slice(-SAVED_HISTORY_DAYS)
      : history.variablesHistory,
    eventMarkers: Array.isArray(history.eventMarkers)
      ? history.eventMarkers.slice(-SAVED_HISTORY_DAYS)
      : history.eventMarkers,
  }
}

// Save the caller's per-league state + equity, guarded by an optimistic
// compare-and-set on `revision` (migration 007). The caller passes the
// revision it last knew; the UPDATE only lands if the DB row still holds that
// revision, and bumps it by one. When a concurrent save (another tab/device)
// already moved the row, zero rows update — we re-fetch the winning revision
// and hand it back so the caller can resync and let its NEXT save succeed.
//
// Returns one of:
//   { ok: true,  revision }                       — saved; adopt this revision
//   { ok: false, conflict: true, revision, state, equity } — someone else won
//   { ok: false, skipped: true }                  — not signed in
//   { ok: false, error }                          — a real DB/network error
//
// Called debounced from inside the trading desk after every reducer tick.
export async function saveMyLeagueState(leagueId, state, equity, expectedRevision = 0) {
  const userRes = await supabase.auth.getUser()
  const uid = userRes.data?.user?.id
  if (!uid) return { ok: false, skipped: true }  // not signed in — silently skip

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
    history:        trimHistory(state.history),
    isLeagueMode:   true,
    leagueId,
  }

  const roundedEquity = Math.round(Number.isFinite(equity) ? equity : 50000)

  // Compare-and-set: only write if revision still matches, and bump it.
  // .select() makes the client return the rows the UPDATE actually touched —
  // an empty array means the guard didn't match (someone else saved first).
  const { data, error } = await supabase
    .from('league_members')
    .update({
      state: trimmed,
      equity: roundedEquity,
      revision: expectedRevision + 1,
    })
    .eq('league_id', leagueId)
    .eq('user_id', uid)
    .eq('revision', expectedRevision)
    .select('revision')

  if (error) {
    console.warn('[leagueGameApi] saveMyLeagueState failed:', error)
    return { ok: false, error }
  }

  if (Array.isArray(data) && data.length > 0) {
    return { ok: true, revision: data[0].revision }
  }

  // Zero rows updated → revision mismatch. Re-fetch the current winning row so
  // the caller can resync its counter (and, if it wants, its state) and let
  // the next save land.
  const { data: fresh, error: fetchErr } = await supabase
    .from('league_members')
    .select('revision, state, equity')
    .eq('league_id', leagueId)
    .eq('user_id', uid)
    .maybeSingle()

  if (fetchErr || !fresh) {
    console.warn('[leagueGameApi] saveMyLeagueState conflict re-fetch failed:', fetchErr)
    return { ok: false, error: fetchErr || new Error('conflict, row not found') }
  }

  console.warn(
    `[leagueGameApi] saveMyLeagueState conflict — expected revision ${expectedRevision}, ` +
    `server is at ${fresh.revision}; resyncing.`,
  )
  return {
    ok: false,
    conflict: true,
    revision: fresh.revision,
    state: fresh.state,
    equity: fresh.equity,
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
