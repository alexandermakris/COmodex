// In-game calendar: starts at day 0 (Jan 1, year 0), advances by one day per loop iteration.

import { SCHEDULED_EVENTS } from '../engine/events.js'

const MONTH_DAYS = [31,28,31,30,31,30,31,31,30,31,30,31]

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

// Look up to 14 days forward for upcoming scheduled events.
export function upcomingScheduled(absoluteDay) {
  const out = []
  for (let i = 0; i < 14; i++) {
    const cal = calendarFor(absoluteDay + i)
    const fakeState = { calendar: cal }
    for (const ev of SCHEDULED_EVENTS) {
      if (ev.fires(fakeState)) {
        out.push({ id: ev.id, title: ev.title, daysAway: i, hint: ev.hint?.({ variables: {} }) || '' })
      }
    }
  }
  return out
}
