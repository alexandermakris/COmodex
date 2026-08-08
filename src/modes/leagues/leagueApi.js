// leagueApi.js
// Single async wrapper around all Supabase reads/writes for Online
// Competitive Mode. The UI imports from here, never from supabase-js
// directly — so future schema changes only need to update this file.
//
// Backed by:
//   • Table `leagues` (RLS: public OR member can SELECT)
//   • Table `league_members` (RLS: same-league members can SELECT)
//   • RPC create_league_with_member  (atomic create + first member)
//   • RPC lookup_league_by_invite_code (bypass-RLS lookup before joining)
//   • RPC join_league_by_invite_code  (atomic join)
//
// See supabase/migrations/001_online_leagues.sql for the source of truth.

import { supabase } from '../../lib/supabase.js'
import { loadProfile } from '../../state/playerProfile.js'
import { DEFAULT_TRADING_WINDOW } from './leagueTime.js'

// ─── Helpers ───────────────────────────────────────────────────────────────

function randomInviteCode() {
  // 6 chars, alphanumeric, upper case. ~2 billion combinations — collisions
  // are vanishingly unlikely at our scale. The DB enforces uniqueness; if
  // we ever do collide, the insert errors and we retry.
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'  // skip I/L/O/0/1 for legibility
  let out = ''
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

function displayName() {
  const profile = loadProfile()
  return profile?.name || 'Trader'
}

// Convert a Supabase row + the user's membership into the shape the UI
// expects (matches the mockData entries). Keeps the components stable
// while we migrate from mock → real.
function shapeForUi(league, membership, memberCount) {
  return {
    id:            league.id,
    name:          league.name,
    invite_code:   league.invite_code,
    format:        league.format,
    duration_days: league.duration_days,
    members:       memberCount ?? 1,
    your_position: 1,                          // computed later in Phase 5
    your_equity:   Number(membership?.equity ?? 50000),
    leader_equity: Number(membership?.equity ?? 50000),
    privacy:       league.privacy,
    sponsor:       league.sponsor,
    status:        league.status || 'live',
    era:           league.config?.era_id || null,
    accent:        league.config?.accent || '#EEB765',
    day_in_league: dayInLeague(league),
  }
}

function dayInLeague(league) {
  const start = new Date(league.start_at).getTime()
  const now = Date.now()
  if (now < start) return 0
  const elapsedDays = Math.floor((now - start) / (1000 * 60 * 60 * 24))
  return Math.min(elapsedDays, league.duration_days)
}

// ─── Reads ─────────────────────────────────────────────────────────────────

// List leagues the current user is a member of, with their per-league
// membership row attached.
export async function listMyLeagues() {
  const { data, error } = await supabase
    .from('league_members')
    .select(`
      league_id,
      equity,
      eliminated,
      finished,
      final_rank,
      display_name,
      leagues:league_id (
        id, name, invite_code, format, duration_days, start_at, end_at,
        privacy, sponsor, config
      )
    `)
    .order('joined_at', { ascending: false })

  if (error) {
    console.warn('[leagueApi] listMyLeagues failed:', error)
    throw new Error(error.message || 'Could not load your leagues.')
  }

  // Fetch member counts in a second roundtrip — Supabase doesn't expose
  // efficient COUNT-in-join via the JS client. This is fine at our scale
  // (3-league cap means at most 3 ids per user).
  const leagueIds = (data || []).map(r => r.leagues?.id).filter(Boolean)
  let counts = {}
  if (leagueIds.length > 0) {
    const { data: countRows } = await supabase
      .from('league_members')
      .select('league_id')
      .in('league_id', leagueIds)
    counts = (countRows || []).reduce((acc, row) => {
      acc[row.league_id] = (acc[row.league_id] || 0) + 1
      return acc
    }, {})
  }

  return (data || [])
    .filter(r => r.leagues)
    .map(r => shapeForUi(r.leagues, r, counts[r.leagues.id] || 1))
}

// Look up a league by invite code BEFORE joining. Bypasses RLS via the
// SECURITY DEFINER RPC.
export async function lookupLeagueByCode(code) {
  if (!code || code.trim().length < 4) {
    throw new Error('That invite code doesn’t look right.')
  }
  const { data, error } = await supabase.rpc('lookup_league_by_invite_code', {
    p_code: code.trim().toUpperCase(),
  })
  if (error) {
    console.warn('[leagueApi] lookupLeagueByCode failed:', error)
    throw new Error(error.message || 'Lookup failed.')
  }
  // RPC returns a single jsonb object (or null) — see migration.
  if (!data) throw new Error('No league with that invite code.')
  return {
    id:            data.id,
    name:          data.name,
    invite_code:   code.trim().toUpperCase(),
    format:        data.format,
    duration_days: data.duration_days,
    status:        data.status || 'live',
    start_at:      data.start_at || null,
    members:       Number(data.member_count || 1),
    starting_cash: data.config?.starting_cash || 50000,
    era_id:        data.config?.era_id || null,
    sponsor:       data.sponsor,
    accent:        data.config?.accent || '#A78BFA',
    created_by_name: data.config?.created_by_name || 'A trader',
  }
}

// F5: friend-of-friend visibility. Returns the *other* public leagues
// a given member is in (excluding the calling league). Empty array if
// the query errors so the UI can render a no-op gracefully.
//
// v1: queries league_members rows for the user_id, joins to leagues
// to surface name + format. RLS already gates the leagues SELECT to
// leagues the *caller* can also see, which is exactly what we want —
// you'll only see other leagues if you're also a member of those.
// That's strictly more conservative than the bible's "public-discoverable"
// tier, which lands in a later batch with a privacy column.
export async function listOtherLeaguesForMember(userId, excludeLeagueId) {
  if (!userId) return []
  const { data, error } = await supabase
    .from('league_members')
    .select('league_id, leagues:league_id(id, name, format, duration_days)')
    .eq('user_id', userId)
    .neq('league_id', excludeLeagueId)
    .limit(8)
  if (error) {
    console.warn('[leagueApi] listOtherLeaguesForMember failed:', error)
    return []
  }
  return (data || [])
    .map(r => r.leagues)
    .filter(Boolean)
}

// Sponsored competitions live in `sponsored_templates`. Phase 3 seeds this
// table in Phase 6 — until then this returns []. The mock data in the UI
// stays the source of truth during the transition.
export async function listSponsored() {
  const { data, error } = await supabase
    .from('sponsored_templates')
    .select('*')
    .order('next_run_at', { ascending: true })

  if (error) {
    // Don't throw — empty list is acceptable, UI will fall back to mocks.
    console.warn('[leagueApi] listSponsored failed:', error)
    return []
  }
  return data || []
}

// ─── Writes ────────────────────────────────────────────────────────────────

// Create a league with the calling user as its first member. Atomic via
// the create_league_with_member RPC.
//
// config: the full config object the creator built in CreateLeague.jsx.
// We split out the fields that have first-class columns; the rest of the
// config rides along in the JSONB column.
export async function createLeague(config) {
  const inviteCode = config.invite_code?.trim().toUpperCase() || randomInviteCode()
  const now = new Date()
  // Host-chosen kickoff (CreateLeague passes an ISO string); default to +24h.
  // The league still sits in 'lobby' until the host starts it — this is the
  // scheduled/planned start that seeds the timeline and end_at.
  const startAt = config.start_at ? new Date(config.start_at) : new Date(now.getTime() + 24 * 60 * 60 * 1000)
  const endAt = new Date(startAt.getTime() + config.duration_days * 24 * 60 * 60 * 1000)
  const seed = Math.floor(Math.random() * 0xFFFFFFFF)

  // The full config rides along in the jsonb column.
  const fullConfig = {
    ...config,
    accent: config.accent || '#EEB765',
    created_by_name: displayName(),
    trading_window: config.trading_window || DEFAULT_TRADING_WINDOW,
  }

  const { data, error } = await supabase.rpc('create_league_with_member', {
    p_invite_code:   inviteCode,
    p_name:          (config.name || 'New league').trim(),
    p_config:        fullConfig,
    p_seed:          seed,
    p_format:        config.format || 'standard',
    p_duration_days: config.duration_days || 7,
    p_start_at:      startAt.toISOString(),
    p_end_at:        endAt.toISOString(),
    p_privacy:       config.privacy === 'public' ? 'public' : 'private',
    p_sponsor:       config.sponsor || null,
    p_display_name:  displayName(),
  })

  if (error) {
    // Special-case the unique-constraint collision on invite_code by
    // retrying once with a fresh code. Practically never fires.
    if (/duplicate.*invite_code/i.test(error.message || '')) {
      return createLeague({ ...config, invite_code: randomInviteCode() })
    }
    console.warn('[leagueApi] createLeague failed:', error)
    throw new Error(error.message || 'Could not create the league.')
  }

  // RPC returns the leagues row.
  return shapeForUi(data, { equity: 50000 }, 1)
}

// Start a league's season. Host-only (enforced in the start_league RPC).
// Flips the league from 'lobby' to 'live' and stamps start_at = now().
export async function startLeague(leagueId) {
  const { data, error } = await supabase.rpc('start_league', {
    p_league_id: leagueId,
  })
  if (error) {
    console.warn('[leagueApi] startLeague failed:', error)
    throw new Error(error.message || 'Could not start the league.')
  }
  return data
}

// Join a league by invite code. Atomic via join_league_by_invite_code RPC.
export async function joinLeagueByCode(code) {
  const { data, error } = await supabase.rpc('join_league_by_invite_code', {
    p_code:         code.trim().toUpperCase(),
    p_display_name: displayName(),
  })
  if (error) {
    console.warn('[leagueApi] joinLeagueByCode failed:', error)
    throw new Error(error.message || 'Could not join the league.')
  }
  return shapeForUi(data, { equity: 50000 }, null)
}
