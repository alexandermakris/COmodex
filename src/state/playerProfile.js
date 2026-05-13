// playerProfile.js
// Global player identity — set once at first game launch, used by every mode.
// The profile carries: name, pronouns, avatar (appearance + style), attributes,
// trader type, and backstory (origin city, background, dream).
//
// Each mode (Quick Life, Career Story, Career deep, Competition, Leagues)
// reads from this profile so the player has ONE identity across the whole app.
//
// Per-run overrides are still allowed — modes may let the player tweak the
// city, modifiers, etc. for a specific run without changing the global profile.

const KEY = 'commodex_player_profile'
const VERSION = 1

export function loadProfile() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    // Migration: if older profile shape lacks `version`, treat as legacy and clear
    if (!parsed.version) return null
    return parsed
  } catch {
    return null
  }
}

export function saveProfile(profile) {
  try {
    const next = {
      ...profile,
      version: VERSION,
      updatedAt: Date.now(),
      createdAt: profile.createdAt ?? Date.now(),
    }
    localStorage.setItem(KEY, JSON.stringify(next))
    return next
  } catch (e) {
    console.warn('playerProfile save failed', e)
    return profile
  }
}

export function hasProfile() {
  return loadProfile() !== null
}

export function updateProfile(patch) {
  const cur = loadProfile() || {}
  return saveProfile({ ...cur, ...patch })
}

export function clearProfile() {
  try { localStorage.removeItem(KEY) } catch {}
}

// Helper for legacy code paths that still expect just a name string
export function profileName() {
  return loadProfile()?.name || 'Trader'
}
