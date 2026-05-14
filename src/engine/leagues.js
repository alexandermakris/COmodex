/**
 * leagues.js — League system core logic for COmodex Competition Mode.
 *
 * Architecture goals:
 *   - Zero backend dependency. Everything persists to localStorage.
 *   - Invite links carry the league config encoded in the URL — friends decode + join.
 *   - Score sharing happens via copy/paste of a verifiable signed string.
 *   - All persistence/sync goes through a LeagueAdapter so a real backend (e.g. Supabase)
 *     can be swapped in later without touching UI code.
 */

// ─── Storage keys ─────────────────────────────────────────────────────────────

const LEAGUES_KEY = 'commodex_leagues'
export const ACTIVE_LEAGUE_KEY = 'commodex_active_league_id'
export const LEAGUE_SCORE_PREFIX = 'commodex_league_score_'

/** Per-league career save isolation — OSM-style leagues each have their own market + saves. */
export const LEAGUE_CAREER_PREFIX = 'commodex_league_career__'

/** Returns the localStorage key for a given league's career save. */
export function leagueCareerKey(leagueId) {
  if (!leagueId) throw new Error('leagueCareerKey: leagueId is required')
  return `${LEAGUE_CAREER_PREFIX}${leagueId}`
}

// ─── ID + invite-code helpers ─────────────────────────────────────────────────

function uuid() {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  } catch {}
  // Fallback: RFC4122-ish v4 generator
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

// 8-char invite code, no ambiguous chars (no 0/O/1/I/L)
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
function generateInviteCode() {
  let out = ''
  for (let i = 0; i < 8; i++) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]
  }
  return out
}

// ─── Base64 URL-safe encoding for invite payloads ─────────────────────────────

export function base64UrlEncode(obj) {
  try {
    return btoa(unescape(encodeURIComponent(JSON.stringify(obj))))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
  } catch {
    return ''
  }
}

export function base64UrlDecode(str) {
  try {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/')
      .padEnd(Math.ceil(str.length / 4) * 4, '=')
    return JSON.parse(decodeURIComponent(escape(atob(padded))))
  } catch {
    return null
  }
}

// ─── Score signature (lightweight tamper-deterrent) ───────────────────────────

export function signScore(payload, leagueId) {
  let hash = 0
  const str = String(payload) + String(leagueId)
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0
  }
  return (hash >>> 0).toString(36)
}

// ─── League factory ───────────────────────────────────────────────────────────

const DEFAULT_OPTIONS = {
  maxPlayers: 25,
  scoreVisibility: 'full', // 'full' | 'equity-only' | 'rank-only'
  themeId: 'wildcard',
}

export function createLeague({ name, hostName, seasonYear, options }) {
  if (!name || !hostName) {
    throw new Error('League requires name and hostName')
  }
  const id = uuid()
  const inviteCode = generateInviteCode()
  const createdAt = Date.now()
  const year = Number.isFinite(seasonYear) ? Number(seasonYear) : new Date().getFullYear()
  const opts = { ...DEFAULT_OPTIONS, ...(options || {}) }

  const hostMember = {
    id: uuid(),
    name: hostName,
    isHost: true,
    joinedAt: createdAt,
    equity: 50_000,
    pnl: 0,
    pnlPct: 0,
    daysPlayed: 0,
    rankLabel: 'Intern',
    lastUpdated: createdAt,
  }

  return {
    id,
    inviteCode,
    name,
    hostName,
    hostMemberId: hostMember.id,
    seasonYear: year,
    themeId: opts.themeId,
    createdAt,
    options: opts,
    members: [hostMember],
    schemaVersion: 1,
  }
}

// ─── Invite URL helpers ───────────────────────────────────────────────────────

function inviteSliceFromLeague(league) {
  return {
    id: league.id,
    inviteCode: league.inviteCode,
    name: league.name,
    hostName: league.hostName,
    seasonYear: league.seasonYear,
    themeId: league.themeId || league.options?.themeId || 'wildcard',
    options: league.options,
    createdAt: league.createdAt,
  }
}

export function getInviteUrl(league) {
  const slice = inviteSliceFromLeague(league)
  const encoded = base64UrlEncode(slice)
  const origin = (typeof window !== 'undefined' && window.location)
    ? `${window.location.origin}${window.location.pathname}`
    : ''
  return `${origin}?join=${encoded}`
}

export function parseInviteUrl(input) {
  if (!input || typeof input !== 'string') return null
  const trimmed = input.trim()
  if (!trimmed) return null

  // Try as full URL first
  try {
    const url = new URL(trimmed)
    const joinParam = url.searchParams.get('join')
    if (joinParam) {
      const decoded = base64UrlDecode(joinParam)
      if (decoded && decoded.id && decoded.name) return normalizeInvite(decoded)
    }
  } catch {
    // not a URL — keep going
  }

  // Try as raw base64url payload
  if (/^[A-Za-z0-9_-]{20,}$/.test(trimmed)) {
    const decoded = base64UrlDecode(trimmed)
    if (decoded && decoded.id && decoded.name) return normalizeInvite(decoded)
  }

  // Try as 8-char invite code — match against locally known leagues
  if (/^[A-Z0-9]{8}$/i.test(trimmed)) {
    const code = trimmed.toUpperCase()
    const local = loadLeagues().find(l => l.inviteCode === code)
    if (local) return inviteSliceFromLeague(local)
  }

  return null
}

function normalizeInvite(raw) {
  const options = { ...DEFAULT_OPTIONS, ...(raw.options || {}) }
  return {
    id: raw.id,
    inviteCode: raw.inviteCode || '',
    name: raw.name,
    hostName: raw.hostName || 'Host',
    seasonYear: Number(raw.seasonYear) || new Date().getFullYear(),
    themeId: raw.themeId || options.themeId || 'wildcard',
    options,
    createdAt: raw.createdAt || Date.now(),
  }
}

// Build a full league object from an invite payload (when joining).
export function leagueFromInvite(invite, joinerName) {
  if (!invite || !invite.id) return null
  const memberId = uuid()
  return {
    id: invite.id,
    inviteCode: invite.inviteCode,
    name: invite.name,
    hostName: invite.hostName,
    hostMemberId: null, // host's local member id is not known on join
    seasonYear: invite.seasonYear,
    themeId: invite.themeId || invite.options?.themeId || 'wildcard',
    createdAt: invite.createdAt,
    options: invite.options,
    members: [{
      id: memberId,
      name: joinerName,
      isHost: false,
      joinedAt: Date.now(),
      equity: 50_000,
      pnl: 0,
      pnlPct: 0,
      daysPlayed: 0,
      rankLabel: 'Intern',
      lastUpdated: Date.now(),
    }],
    selfMemberId: memberId,
    schemaVersion: 1,
  }
}

// ─── localStorage persistence ─────────────────────────────────────────────────

export function loadLeagues() {
  try {
    const raw = localStorage.getItem(LEAGUES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveLeague(league) {
  if (!league || !league.id) return
  const all = loadLeagues()
  const idx = all.findIndex(l => l.id === league.id)
  if (idx >= 0) all[idx] = league
  else all.push(league)
  try {
    localStorage.setItem(LEAGUES_KEY, JSON.stringify(all))
  } catch (e) {
    console.warn('saveLeague failed', e)
  }
}

export function loadLeague(id) {
  return loadLeagues().find(l => l.id === id) || null
}

export function deleteLeague(id) {
  const all = loadLeagues().filter(l => l.id !== id)
  try {
    localStorage.setItem(LEAGUES_KEY, JSON.stringify(all))
  } catch {}
  // clear active if it was this one
  try {
    if (localStorage.getItem(ACTIVE_LEAGUE_KEY) === id) {
      localStorage.removeItem(ACTIVE_LEAGUE_KEY)
    }
  } catch {}
}

// ─── Active-league pointer ────────────────────────────────────────────────────

export function setActiveLeague(id) {
  try {
    if (id) localStorage.setItem(ACTIVE_LEAGUE_KEY, id)
    else localStorage.removeItem(ACTIVE_LEAGUE_KEY)
  } catch {}
}

export function getActiveLeague() {
  try {
    const id = localStorage.getItem(ACTIVE_LEAGUE_KEY)
    if (!id) return null
    return loadLeague(id)
  } catch {
    return null
  }
}

// ─── Score export / import ────────────────────────────────────────────────────

function buildScorePayload(state, league, playerName) {
  const equity = computeEquity(state)
  const initial = state.initialCash || 50_000
  const pnl = equity - initial
  const pnlPct = initial > 0 ? (pnl / initial) * 100 : 0
  const daysIn = Math.max(0, (state.dayIndex || 0) - 365)
  const rankLabel = state.rankLabel || state.rank || 'Trader'
  const sign = pnlPct >= 0 ? '+' : ''
  const player = playerName || state.name || 'Anon'
  return {
    player,
    day: daysIn,
    equity: Math.round(equity),
    pnlPct: `${sign}${pnlPct.toFixed(1)}%`,
    rank: rankLabel,
    daysPlayed: state.daysPlayed || daysIn,
    season: league.seasonYear,
    timestamp: Date.now(),
  }
}

function computeEquity(state) {
  // Lightweight equity calc — does not unwind positions, but state.cash + open value if precomputed
  if (typeof state.equity === 'number') return state.equity
  if (typeof state.cash === 'number') {
    let posValue = 0
    if (Array.isArray(state.positions)) {
      for (const p of state.positions) {
        const px = state.prices?.[p.commodityId] ?? p.entry ?? 0
        const qty = p.quantity ?? p.qty ?? 0
        posValue += px * qty
      }
    }
    return state.cash + posValue
  }
  return 50_000
}

export function exportScoreString(state, league, playerName) {
  if (!league || !league.id) return ''
  const p = buildScorePayload(state, league, playerName)
  const body = `COMODEX-LEAGUE:${league.inviteCode || league.id.slice(0, 6)}|player:${p.player}|day:${p.day}|equity:${p.equity}|pnl:${p.pnlPct}|rank:${p.rank}|days:${p.daysPlayed}|ts:${p.timestamp}`
  const sig = signScore(body, league.id)
  return `${body}|sig:${sig}`
}

export function importScoreString(str, league) {
  if (!str || !league) return { ok: false, error: 'Missing input' }
  const trimmed = String(str).trim()
  if (!trimmed.startsWith('COMODEX-LEAGUE:')) {
    return { ok: false, error: 'Not a COmodex score string' }
  }
  const parts = trimmed.split('|')
  const map = {}
  for (const part of parts) {
    const idx = part.indexOf(':')
    if (idx < 0) continue
    map[part.slice(0, idx)] = part.slice(idx + 1)
  }
  const sig = map.sig
  if (!sig) return { ok: false, error: 'Missing signature' }
  const body = trimmed.slice(0, trimmed.lastIndexOf('|sig:'))
  const expected = signScore(body, league.id)
  if (expected !== sig) return { ok: false, error: 'Invalid signature — wrong league or tampered' }

  const leagueIdent = (map['COMODEX-LEAGUE'] || '').trim()
  const expectedIdent = league.inviteCode || league.id.slice(0, 6)
  if (leagueIdent && expectedIdent && leagueIdent !== expectedIdent) {
    return { ok: false, error: 'Score is for a different league' }
  }

  const player = map.player || 'Anon'
  const equity = parseInt(map.equity, 10) || 0
  const day = parseInt(map.day, 10) || 0
  const daysPlayed = parseInt(map.days, 10) || day
  const pnl = equity - 50_000
  const pnlPct = (pnl / 50_000) * 100
  const ts = parseInt(map.ts, 10) || Date.now()

  const member = {
    id: uuid(),
    name: player,
    isHost: false,
    joinedAt: ts,
    equity,
    pnl,
    pnlPct,
    daysPlayed,
    rankLabel: map.rank || 'Trader',
    lastUpdated: ts,
    importedScore: true,
  }

  const existingIdx = league.members.findIndex(m => m.name.toLowerCase() === player.toLowerCase())
  let updatedMembers
  if (existingIdx >= 0) {
    updatedMembers = league.members.slice()
    updatedMembers[existingIdx] = { ...updatedMembers[existingIdx], ...member, id: updatedMembers[existingIdx].id }
  } else {
    updatedMembers = [...league.members, member]
  }
  const updated = { ...league, members: updatedMembers }
  saveLeague(updated)
  return { ok: true, league: updated, player }
}

// Update the local user's own member entry in a league with current state.
export function updateOwnScore(league, state, playerName) {
  if (!league || !league.id) return league
  const equity = computeEquity(state)
  const initial = state.initialCash || 50_000
  const pnl = equity - initial
  const pnlPct = initial > 0 ? (pnl / initial) * 100 : 0
  const daysIn = Math.max(0, (state.dayIndex || 0) - 365)
  const rankLabel = state.rankLabel || state.rank || 'Trader'

  const targetName = (playerName || state.name || '').trim()
  if (!targetName) return league
  const idx = league.members.findIndex(m =>
    m.id === league.selfMemberId ||
    m.name.toLowerCase() === targetName.toLowerCase()
  )
  const updatedMember = {
    name: targetName,
    equity: Math.round(equity),
    pnl: Math.round(pnl),
    pnlPct,
    daysPlayed: state.daysPlayed || daysIn,
    rankLabel,
    lastUpdated: Date.now(),
  }
  let members
  if (idx >= 0) {
    members = league.members.slice()
    members[idx] = { ...members[idx], ...updatedMember }
  } else {
    members = [...league.members, {
      id: uuid(),
      isHost: false,
      joinedAt: Date.now(),
      ...updatedMember,
    }]
  }
  const updated = { ...league, members }
  saveLeague(updated)
  return updated
}

// ─── Standings ────────────────────────────────────────────────────────────────

export function currentLeagueStanding(league, myState) {
  if (!league) return []
  const members = (league.members || []).slice()
  // Sort by equity desc, tiebreak on pnlPct, then daysPlayed asc
  members.sort((a, b) => {
    if (b.equity !== a.equity) return b.equity - a.equity
    if (b.pnlPct !== a.pnlPct) return b.pnlPct - a.pnlPct
    return (a.daysPlayed || 0) - (b.daysPlayed || 0)
  })
  return members.map((m, i) => ({ ...m, position: i + 1 }))
}

// ─── LeagueAdapter interface ──────────────────────────────────────────────────
// Local adapter is the default. Replace with a Supabase/Firestore impl later.

export const LocalLeagueAdapter = {
  async saveLeague(league) {
    saveLeague(league)
    return league
  },
  async loadLeague(id) {
    return loadLeague(id)
  },
  async listLeagues() {
    return loadLeagues()
  },
  async syncScores(league) {
    // Local: nothing to sync from a server. Just returns current league.
    return loadLeague(league.id) || league
  },
  async deleteLeague(id) {
    deleteLeague(id)
    return true
  },
}

// Default export for the active adapter — swap this binding to switch backends.
export let LeagueAdapter = LocalLeagueAdapter
export function setLeagueAdapter(adapter) {
  if (adapter && typeof adapter.saveLeague === 'function') {
    LeagueAdapter = adapter
  }
}

// ─── Time helpers ─────────────────────────────────────────────────────────────

export function relativeTime(ts) {
  if (!ts) return 'never'
  const diff = Date.now() - ts
  if (diff < 60_000) return 'just now'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`
  return `${Math.floor(diff / 86_400_000)}d ago`
}
