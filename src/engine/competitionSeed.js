// competitionSeed.js
// Deterministic seed helpers for Competition Mode.
// All players on the same calendar date get the same seed → identical simulation.

/**
 * Returns a deterministic numeric seed from a real calendar date.
 * Uses a fast hash so the season seed is a large, well-distributed uint32.
 */
export function seedForDate(date = new Date()) {
  const y = date.getFullYear()
  const m = date.getMonth() + 1
  const d = date.getDate()
  return (y * 10000 + m * 100 + d) * 2654435761 >>> 0
}

/**
 * Season = calendar year.
 * Day 0 of season = Jan 1 of that year.
 * Returns how many days have elapsed since Jan 1.
 */
export function competitionDayIndex(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 1) // Jan 1
  return Math.floor((date - start) / (1000 * 60 * 60 * 24))
}

/**
 * The maximum day index the player may reach in competition mode.
 * They cannot advance past today in real life.
 */
export function maxAllowedDay(date = new Date()) {
  return competitionDayIndex(date)
}

/**
 * Returns the year-keyed localStorage key for competition saves.
 */
export function competitionSaveKey(date = new Date()) {
  return `commodex_competition_${date.getFullYear()}`
}

/**
 * Returns the season label string, e.g. "SEASON 2025".
 */
export function seasonLabel(date = new Date()) {
  return `SEASON ${date.getFullYear()}`
}
