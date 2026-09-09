// trips.js — mobility (M6): the firm sends you places, and being there
// changes what you know for good.
//
//   SITE VISIT (Cushing, 3 days)     an invitation, not an order. Accept and
//     your own eyes become the best source the desk has — and when you come
//     home, Cushing never fully goes dark again (a permanent confidence
//     floor in Firm Intel) and a terminal operator takes your calls.
//   OPS ASSIGNMENT (US Gulf, 2 weeks) the desk lends you to Operations.
//     Micro-beats punctuate the fortnight, the Gulf's numbers stay fresh
//     while you work them, and the credit lands with the people who decide
//     how wide your sleeve gets.
//
// Locked rules honored: travel is OFFERED by the firm (decline is legal and
// remembered); geography grants better OBSERVATION through firmIntel, never
// omniscience; every beat rides the one Advance/stop architecture; nothing
// here touches cash, stats or the journal, so the pinned economy sleeps.

import { peopleFor } from './people.js'
import { latestTender } from './tender.js'

export const TRIPS = {
  SITE: { node: 'cushing', place: 'Cushing, Oklahoma', days: 3, travelGap: 2 },
  ASSIGN: { node: 'usgc', place: 'US Gulf Coast', days: 14, travelGap: 3 },
  FIRST_AFTER_TENDER: 5,       // days after the first tender resolves
  ASSIGN_AFTER_SITE: 15,       // days after the site visit completes
  BEAT_DAYS: [4, 8, 12],       // assignment micro-beats (days on site)
}

const ASSIGN_BEATS = [
  'Tank gauging with the morning crew — the manifest says one number, the dip tape says another. Now you know which one the desk should believe.',
  'A day lost to a letter of credit: one comma wrong and a laden vessel waits. The bank does not care that the market is moving.',
  'Dock scheduling with two vessels on one berth window. Somebody sails late; you learn how that gets decided, and what it costs.',
]

export function activeTrip(state) {
  const t = state.trips?.[state.trips.length - 1]
  return t && !['complete', 'declined', 'lapsed'].includes(t.status) ? t : null
}

export function latestTrip(state) {
  return state.trips?.[state.trips.length - 1] || null
}

function invite(state, day, kind) {
  const spec = kind === 'site' ? TRIPS.SITE : TRIPS.ASSIGN
  const id = `trip-${(state.trips?.length || 0) + 1}`
  const mentor = peopleFor(state).find(p => p.id === 'mentor')
  const ops = peopleFor(state).find(p => p.id === 'ops')
  return {
    id, kind, node: spec.node, place: spec.place,
    status: 'invited',
    invitedDay: day,
    startDay: day + spec.travelGap,
    endDay: day + spec.travelGap + spec.days,
    events: [{ day, mail: true,
      text: kind === 'site'
        ? `${mentor?.name || 'Your mentor'} put your name down for the storage operators' walkround at ${spec.place} — ${spec.days} days at the tank farm, leaving in ${spec.travelGap}. "Screens lie politely. Tanks don't. Go look at the tanks." The seat lapses if you sit on it.`
        : `${ops?.name || 'Operations'} has asked for you: ${spec.days} days embedded with the ${spec.place} ops crew — gauging, docs, dock windows. It is not glamorous. It is how the desk learns who to trust with real barrels. Leaving in ${spec.travelGap}.`,
    }],
  }
}

// The day's travel life. Pure. Returns { trips, relDeltas, siteObs,
// floorGrants, timelineAdds } — the store applies each to its owner.
export function stepTripPhase(state, day) {
  const trips = state.trips || []
  const last = trips[trips.length - 1]
  const none = { trips, relDeltas: null, siteObs: null, floorGrants: null, timelineAdds: null }

  // Invitations follow proof: the site visit after your first tender
  // resolves, the assignment after the visit made you useful out there.
  const tender = latestTender(state)
  const due =
    (!last && tender && ['awarded', 'lapsed'].includes(tender.status)
      && day >= (tender.awardDay || tender.closeDay) + TRIPS.FIRST_AFTER_TENDER)
      ? 'site'
    : (last && last.kind === 'site' && last.status === 'complete'
      && day >= last.endDay + TRIPS.ASSIGN_AFTER_SITE
      && !trips.some(t => t.kind === 'assignment'))
      ? 'assignment'
    : null
  if (due) {
    return { ...none, trips: [...trips, invite({ ...state, trips }, day, due)].slice(-6) }
  }
  if (!last || ['complete', 'declined', 'lapsed'].includes(last.status)) return none

  let t = last
  let relDeltas = null, siteObs = null, floorGrants = null, timelineAdds = null
  const push = (text, mail = false) =>
    { t = { ...t, events: [...t.events, { day, text, mail }] } }

  // An unanswered invitation lapses when the transport leaves without you.
  if (t.status === 'invited' && day >= t.startDay) {
    t = { ...t, status: 'lapsed' }
    push('The seat left empty. Nobody said anything. That is not the same as nobody noticing.', true)
    relDeltas = { mentor: -1 }
  }

  if (t.status === 'accepted' && day >= t.startDay) {
    t = { ...t, status: 'onSite' }
    push(t.kind === 'site'
      ? `${t.place}. Steel as far as you can see — every ring holds half a million barrels and none of them care what the screen thinks. Three days of walking the farm with people who gauge it for a living.`
      : `${t.place}. Hard hat, dock pass, a desk that smells of diesel. Two weeks on the crew.`, true)
  }

  if (t.status === 'onSite') {
    // Your own eyes: the best observation the firm has, daily, while here.
    siteObs = [{ node: t.node, day }]
    if (t.kind === 'assignment') {
      const onDay = day - t.startDay
      const beatIdx = TRIPS.BEAT_DAYS.indexOf(onDay)
      if (beatIdx >= 0) push(ASSIGN_BEATS[beatIdx], true)
    }
    if (day >= t.endDay) {
      t = { ...t, status: 'complete' }
      floorGrants = [{ node: t.node, floor: 'medium', day, kind: t.kind }]
      if (t.kind === 'site') {
        relDeltas = { mentor: 1 }
        push(`Home. You can still smell the crude. ${t.place} is a place now, not a number — and Ray at the terminal said to call whenever the desk needs the real gauge. Some part of your intel never goes fully dark again.`, true)
        timelineAdds = [{ day, kind: 'travel', text: `Walked the tank farm at ${t.place} — three days on the ground.` }]
      } else {
        relDeltas = { ops: 2 }
        push(`Two weeks of barrels, documents and dock windows. Operations signs your credit note: "knows what a real cargo costs." The Gulf reads differently from your desk now — permanently.`, true)
        timelineAdds = [{ day, kind: 'travel', text: `Embedded two weeks with ${t.place} Operations.` }]
      }
    }
  }

  // A quiet on-site day changes nothing on the trip — but your eyes were
  // still on the ground, and that observation must not be swallowed.
  if (t === last) return { ...none, siteObs }
  return { trips: [...trips.slice(0, -1), t], relDeltas, siteObs, floorGrants, timelineAdds }
}

// classifyDay's mobility contribution — hardening rule: STATE CHANGE ≠
// PLAYER INTERRUPTION. Three stops per trip, maximum: the invitation (a
// decision with a deadline), the leaves-tomorrow reminder (only if still
// unanswered), and the homecoming (the consequence — floor, contact,
// credit). Arrivals and the assignment's daily texture write home through
// the inbox; travel never blocks Advance.
export function tripReasons(state) {
  const t = latestTrip(state)
  if (!t) return { action: [], notable: [] }
  const notable = []
  const day = state.dayIndex
  if (t.status === 'invited' && t.invitedDay === day) {
    notable.push({
      kind: 'trip', route: 'trip',
      label: `${t.place} — the firm is offering a seat`,
      hint: t.events[0]?.text,
    })
  } else if (t.status === 'invited' && day === t.startDay - 1) {
    notable.push({
      kind: 'trip', route: 'trip',
      label: `${t.place} — the seat leaves tomorrow`,
      hint: 'Accept it or send regrets; an empty chair gets remembered either way.',
    })
  } else if (t.status === 'complete' && t.endDay === day) {
    notable.push({
      kind: 'trip', route: 'trip',
      label: `Back from ${t.place}`,
      hint: t.events[t.events.length - 1]?.text,
    })
  }
  return { action: [], notable }
}
