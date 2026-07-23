// dailyStreak.js — Meta-3: the cross-mode "daily ritual" streak.
//
// One streak that survives across every mode. Pings on any mode open
// (Career, Leagues, Competitions), advances by 1 if the user shows up on a
// new calendar day, resets to 1 if they skip a day.
//
// Stored separately from playerProfile so a profile reset doesn't
// nuke streak history, and so the streak persists for the device even
// before the user has set up a named profile.

const KEY = 'commodex_daily_streak_v1'

function today() {
  // Local calendar day, not UTC — streaks feel wrong if they roll over
  // at midnight UTC for a player on the US west coast.
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function yesterday() {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function read() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function write(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch {}
  return state
}

// Read the current streak without advancing it. Use this for display.
export function getStreak() {
  const s = read()
  if (!s) return { current: 0, longest: 0, lastSeen: null, today: false }
  const t = today()
  // If they haven't shown up today, the streak may already be cold.
  // We don't reset on read — pingStreak() does that on mode entry.
  return {
    current: s.current || 0,
    longest: s.longest || 0,
    lastSeen: s.lastSeen || null,
    today: s.lastSeen === t,
  }
}

// Ping on any mode open. Returns { current, longest, today, advanced }
// where `advanced` is true only when the streak ticked up this call
// (so callers can fire a celebration animation/sound exactly once per day).
export function pingStreak() {
  const t = today()
  const y = yesterday()
  const s = read()

  if (!s) {
    const next = { current: 1, longest: 1, lastSeen: t }
    write(next)
    return { ...next, today: true, advanced: true }
  }

  if (s.lastSeen === t) {
    return { current: s.current, longest: s.longest, lastSeen: t, today: true, advanced: false }
  }

  const continued = s.lastSeen === y
  const current = continued ? s.current + 1 : 1
  const longest = Math.max(current, s.longest || 0)
  const next = { current, longest, lastSeen: t }
  write(next)
  return { ...next, today: true, advanced: true }
}

export function resetStreak() {
  try { localStorage.removeItem(KEY) } catch {}
}
