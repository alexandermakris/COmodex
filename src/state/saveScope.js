// saveScope.js — which account's data the local save layer is looking at.
//
// Every game-progress key used to be device-global, so signing out left your
// careers behind for the next person to sign in on the same laptop, who could
// then see, play, overwrite or delete them. On the shared university machines
// this product is aimed at, that is the whole save layer leaking between
// students. Progress keys are now namespaced per account.
//
// Deliberately a tiny standalone module rather than a read of the auth
// context: state/store.jsx must never import authContext (the documented rule
// is that the AuthedApp render path does not depend on the Supabase session).
// So the auth layer PUSHES the scope in here and the persistence layer PULLS
// it back out — one direction each way, no cycle, and store.jsx still knows
// nothing about Supabase.
//
// Device preferences — sound, haptics, display settings — are deliberately
// NOT scoped. Those belong to the browser, not to whoever is signed into it.

const GUEST = 'guest'
let scope = GUEST
// Whether setSaveScope has run at all. Without this, the first call for a
// guest session would match the initial value, return early, and skip the
// legacy adoption below — hiding saves that were made before scoping.
let resolved = false

// The account-scoped keys under their original, pre-namespace names. This list
// is both how scoped names are derived and what the one-time adoption below
// looks for.
export const SCOPED_KEYS = [
  'commodex_index',
  'commodex_player_profile',
  'commodex_account_records',
  'commodex_meta_progression',
  'commodex_legacy_traders',
  'commodex_daily_streak_v1',
  'commodex_analytics_events_v1',
  'commodex_analytics_errors_v1',
]

// Key families with a variable tail (the ten career slots).
export const SCOPED_PREFIXES = ['commodex_save_']

// `commodex_index` -> `commodex_u<id>_index`. Called at use time, never
// hoisted into a module constant: the scope is only known once auth resolves,
// which is after every one of these modules has been imported.
export function scopedKey(base) {
  return `commodex_u${scope}_${String(base).replace(/^commodex_/, '')}`
}

export function getSaveScope() {
  return scope
}

// Set by the auth layer before the game tree renders. Returns the resolved
// scope. Ids are sanitised because they end up inside localStorage key names.
export function setSaveScope(next) {
  const id = String(next || GUEST).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) || GUEST
  if (resolved && id === scope) return scope
  resolved = true
  scope = id
  try { adoptLegacyKeys() } catch {}
  return scope
}

// One-time migration. The first account to open the game on this device after
// scoping shipped inherits the careers that were already saved here, so nobody
// loses progress to the upgrade. It MOVES each key rather than copying it —
// copying would let every later account adopt the same saves and reopen the
// exact leak this module exists to close. Moves one key at a time (write then
// immediately delete) so a large save never needs to exist twice at once.
export function adoptLegacyKeys() {
  if (typeof localStorage === 'undefined') return 0
  let moved = 0
  // Per-key rather than gated on one index probe: this account never
  // overwrites data it already has, but it will still inherit anything the
  // pre-scoping build left behind that it has no equivalent of. That makes
  // the migration idempotent and safe to run on every scope change, and it
  // recovers cleanly from a half-migrated store instead of orphaning the old
  // keys forever.
  const move = (from) => {
    const to = scopedKey(from)
    if (to === from) return
    const v = localStorage.getItem(from)
    if (v == null) return
    if (localStorage.getItem(to) != null) return   // mine wins; never clobber
    localStorage.setItem(to, v)
    localStorage.removeItem(from)                  // move, don't copy — a copy
    moved++                                        // would leak to every later
  }                                                // account that signs in
  for (const base of SCOPED_KEYS) move(base)
  // Snapshot the key list before mutating localStorage underneath the loop,
  // and skip anything already namespaced (`commodex_u…`).
  for (const k of Object.keys(localStorage)) {
    if (k.startsWith('commodex_u')) continue
    if (SCOPED_PREFIXES.some(p => k.startsWith(p))) move(k)
  }
  return moved
}

// Everything this account owns locally. Used by the "delete everything"
// control so it clears the signed-in account's data and not the device's.
export function scopedKeysInUse() {
  if (typeof localStorage === 'undefined') return []
  const mine = new Set(SCOPED_KEYS.map(scopedKey))
  const out = []
  for (const k of Object.keys(localStorage)) {
    if (mine.has(k)) { out.push(k); continue }
    if (SCOPED_PREFIXES.some(p => k.startsWith(scopedKey(p)))) out.push(k)
  }
  return out
}
