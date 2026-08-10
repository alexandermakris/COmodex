// In-game calendar: starts at day 0 (Jan 1, year 0), advances by one day per loop iteration.

import { SCHEDULED_EVENTS, CITY_EVENTS } from '../engine/events.js'

const MONTH_DAYS = [31,28,31,30,31,30,31,31,30,31,30,31]

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function calendarFor(absoluteDay) {
  let d = absoluteDay
  let year = 0
  while (d >= 365) { d -= 365; year += 1 }
  let month = 0
  while (d >= MONTH_DAYS[month]) { d -= MONTH_DAYS[month]; month += 1 }
  return {
    year, month, day: d + 1,
    dayOfWeek: ((absoluteDay % 7) + 1) % 7, // 0..6 (0 sun, 1 mon...)
    abs: absoluteDay,
    label: `${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][month]} ${d+1}, Yr ${year+1}`
  }
}

export function isWeekend(cal) {
  return cal.dayOfWeek === 0 || cal.dayOfWeek === 6
}

// Every SCHEDULED_EVENTS/CITY_EVENTS `fires()` predicate reads only
// `s.calendar` and `s.cityId` — so a full, correctly-advanced calendar
// (not just a patched `day` field) is what any day-probe needs. Every
// per-screen "next event" / "does X fire on day N" query should route
// through here rather than hand-rolling a day-shift, which is easy to
// get wrong (patching `day` alone leaves `dayOfWeek` frozen at today's
// value, silently breaking every weekday-gated event).
function probeState(state, absoluteDay) {
  return { ...state, calendar: calendarFor(absoluteDay) }
}

export function eventsFiringOn(state, absoluteDay) {
  const probe = probeState(state, absoluteDay)
  const out = []
  for (const ev of SCHEDULED_EVENTS) { try { if (ev.fires(probe)) out.push(ev) } catch {} }
  for (const ev of CITY_EVENTS) { try { if (ev.fires(probe)) out.push(ev) } catch {} }
  return out
}

// Look forward `days` days (starting today, i=0) for upcoming scheduled
// events — precomputed once per day advance into state.calendar.upcoming;
// screens should read that field rather than re-deriving it per render.
export function upcomingScheduled(state, days = 14) {
  const out = []
  for (let i = 0; i < days; i++) {
    const events = eventsFiringOn(state, state.dayIndex + i)
    for (const ev of events) {
      out.push({ id: ev.id, title: ev.title, daysAway: i, hint: ev.hint?.(probeState(state, state.dayIndex + i)) || '' })
    }
  }
  return out
}
