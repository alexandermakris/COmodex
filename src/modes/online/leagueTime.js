// leagueTime.js
// Wall-clock market hours for online leagues. All clients compute the
// same tick from the same wall-clock moment — no server cron required.
//
// Default window: Europe/London, 09:00 – 18:00, weekdays only, 5-minute
// ticks. Each league can override via league.config.trading_window.

export const DEFAULT_TRADING_WINDOW = {
  timezone: 'Europe/London',
  open_hour: 9,
  close_hour: 18,
  weekdays_only: true,
  tick_minutes: 5,
}

// Normalize a league row's optional trading_window block into a complete
// config with all fields filled in from the default.
export function windowFor(league) {
  const w = league?.config?.trading_window || {}
  return {
    timezone:       w.timezone        || DEFAULT_TRADING_WINDOW.timezone,
    open_hour:      w.open_hour       ?? DEFAULT_TRADING_WINDOW.open_hour,
    close_hour:     w.close_hour      ?? DEFAULT_TRADING_WINDOW.close_hour,
    weekdays_only:  w.weekdays_only   ?? DEFAULT_TRADING_WINDOW.weekdays_only,
    tick_minutes:   w.tick_minutes    || DEFAULT_TRADING_WINDOW.tick_minutes,
  }
}

// ─── Timezone helpers ──────────────────────────────────────────────────────
// Intl.DateTimeFormat is the only standards-compliant way to get a
// localized hour/day-of-week in another timezone from a Date.

function partsInTz(date, timezone) {
  // Returns { year, month, day, hour, minute, second, dow }
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    weekday: 'short',
  })
  const parts = {}
  for (const { type, value } of fmt.formatToParts(date)) {
    parts[type] = value
  }
  const dowMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }
  return {
    year:   Number(parts.year),
    month:  Number(parts.month),
    day:    Number(parts.day),
    hour:   Number(parts.hour === '24' ? '0' : parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
    dow:    dowMap[parts.weekday] ?? new Date(date).getUTCDay(),
  }
}

// ─── Market open / closed ──────────────────────────────────────────────────

export function isMarketOpen(window, now = new Date()) {
  const p = partsInTz(now, window.timezone)
  if (window.weekdays_only && (p.dow === 0 || p.dow === 6)) return false
  // Open at hh:00 of open_hour, close at hh:00 of close_hour (exclusive).
  return p.hour >= window.open_hour && p.hour < window.close_hour
}

// Returns ms until the next open. 0 if currently open.
export function msUntilOpen(window, now = new Date()) {
  if (isMarketOpen(window, now)) return 0
  // Step forward in 30-minute chunks until we find an open moment, then
  // refine to the exact open boundary. Capped at 14 days lookahead.
  const STEP_MS = 30 * 60 * 1000
  const MAX_LOOKAHEAD_MS = 14 * 24 * 60 * 60 * 1000
  let cursor = now.getTime()
  const end = cursor + MAX_LOOKAHEAD_MS
  while (cursor < end) {
    cursor += STEP_MS
    if (isMarketOpen(window, new Date(cursor))) {
      // Refine: walk back in 1-minute steps to find the exact open boundary.
      let refine = cursor
      while (refine > now.getTime() && isMarketOpen(window, new Date(refine - 60_000))) {
        refine -= 60_000
      }
      return refine - now.getTime()
    }
  }
  return MAX_LOOKAHEAD_MS  // fallback
}

// Returns ms until close. 0 if currently closed.
export function msUntilClose(window, now = new Date()) {
  if (!isMarketOpen(window, now)) return 0
  const p = partsInTz(now, window.timezone)
  const minsLeftThisHour = 60 - p.minute
  const hoursLeftAfter = window.close_hour - p.hour - 1
  return (minsLeftThisHour + hoursLeftAfter * 60) * 60 * 1000 - p.second * 1000
}

// Returns ms until the next tick boundary (tick_minutes interval, anchored
// to the top of the hour). 0 if we're past close.
export function msUntilNextTick(window, now = new Date()) {
  if (!isMarketOpen(window, now)) return msUntilOpen(window, now)
  const p = partsInTz(now, window.timezone)
  const m = window.tick_minutes
  const minutesIntoCurrentTick = p.minute % m
  const minsToNext = m - minutesIntoCurrentTick
  return minsToNext * 60 * 1000 - p.second * 1000
}

// ─── Tick index — the engine's "advance day" replacement ──────────────────
// Every member of a league at the same wall-clock instant computes the
// same tickIndex. We use this as the integer "dayIndex" the store reducer
// advances to via STEP_MARKET.

// Count market-tick boundaries between two dates. Trading hours only.
// O(elapsed_days) — fine for league durations up to a few months.
export function ticksBetween(window, fromDate, toDate) {
  if (toDate <= fromDate) return 0
  const ticksPerDay = Math.floor(((window.close_hour - window.open_hour) * 60) / window.tick_minutes)
  let ticks = 0
  let cursor = new Date(fromDate)
  // Day-by-day walk.
  const oneDayMs = 24 * 60 * 60 * 1000
  while (cursor < toDate) {
    const cursorParts = partsInTz(cursor, window.timezone)
    const isTradingDay = !window.weekdays_only || (cursorParts.dow !== 0 && cursorParts.dow !== 6)
    if (isTradingDay) {
      const dayStart = atHourInTz(cursor, window.timezone, window.open_hour, 0)
      const dayEnd = atHourInTz(cursor, window.timezone, window.close_hour, 0)
      const effectiveEnd = toDate < dayEnd ? toDate : dayEnd
      if (effectiveEnd > dayStart) {
        const elapsedMs = Math.min(effectiveEnd.getTime(), toDate.getTime()) - Math.max(fromDate.getTime(), dayStart.getTime())
        if (elapsedMs > 0) {
          ticks += Math.floor(elapsedMs / (window.tick_minutes * 60 * 1000))
        }
      }
    }
    // Advance to next day's midnight (in the window's timezone).
    cursor = new Date(cursor.getTime() + oneDayMs)
  }
  return Math.max(0, ticks)
}

// Build a Date at the given hour/minute of the same calendar day as `ref`,
// in the given timezone. Approximate (no exact tz offset math) — good
// enough for "is now past 18:00 London" comparisons. The error is at
// most one DST transition / hour, which doesn't matter for our 5-min ticks.
function atHourInTz(ref, timezone, hour, minute) {
  const p = partsInTz(ref, timezone)
  // Construct a Date in UTC then shift by the tz offset for that moment.
  const utcGuess = Date.UTC(p.year, p.month - 1, p.day, hour, minute, 0)
  // Determine tz offset at utcGuess by comparing partsInTz to UTC parts.
  const offsetMin = tzOffsetMinutes(new Date(utcGuess), timezone)
  return new Date(utcGuess - offsetMin * 60 * 1000)
}

function tzOffsetMinutes(date, timezone) {
  // Difference between UTC wall time and the tz wall time at this instant.
  const utc = {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
  }
  const tz = partsInTz(date, timezone)
  const utcMs = Date.UTC(utc.year, utc.month - 1, utc.day, utc.hour, utc.minute)
  const tzMs = Date.UTC(tz.year, tz.month - 1, tz.day, tz.hour, tz.minute)
  return (tzMs - utcMs) / 60_000
}

// How many full real trading days have passed since league start.
// Used for the "Day 2 of 7" display. A trading day = one weekday's open
// session, counted regardless of whether the player traded.
export function tradingDaysSinceStart(window, startAt, now = new Date()) {
  if (now <= startAt) return 0
  let day = 0
  let cursor = new Date(startAt)
  const oneDayMs = 24 * 60 * 60 * 1000
  while (cursor < now) {
    const p = partsInTz(cursor, window.timezone)
    const isTradingDay = !window.weekdays_only || (p.dow !== 0 && p.dow !== 6)
    if (isTradingDay) day++
    cursor = new Date(cursor.getTime() + oneDayMs)
  }
  // Subtract 1 because the "first day" is day 0 in our index, not 1.
  return Math.max(0, day - 1)
}

// ─── Format helper ─────────────────────────────────────────────────────────

export function fmtCountdown(ms) {
  if (ms <= 0) return 'now'
  const totalSec = Math.floor(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`
  if (m > 0) return `${m}m ${s.toString().padStart(2, '0')}s`
  return `${s}s`
}
