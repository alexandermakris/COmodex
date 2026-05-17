// Career event engine — selects 0–1 narrative career events to fire each day.
// Uses weights, trigger conditions, recent-event deduplication, and market-move
// detection to pick the most contextually appropriate event.

import { CAREER_EVENTS } from '../data/careerEvents.js'
import { CAREER_LIFE_EVENTS, isLifeEvent } from '../data/careerLifeEvents.js'
import { itemMatchesEra } from '../data/eras.js'

const RANK_ORDER = ['intern', 'graduate', 'analyst', 'analyst_ii', 'analyst_iii', 'junior', 'trader', 'senior', 'vp', 'partner']

// Life events are rare, big arcs. Targeted ~3–5 firings across a 700-day run.
// A 1.5% daily roll with a 35-day cooldown produces roughly that cadence
// without feeling like clockwork.
const LIFE_EVENT_DAILY_PROB = 0.015
const LIFE_EVENT_COOLDOWN_DAYS = 35

function rankIndex(rank) {
  const idx = RANK_ORDER.indexOf(rank)
  return idx >= 0 ? idx : 0
}

/**
 * Returns the absolute price move percentage for a commodity today.
 * Uses pricesAtDayStart snapshot vs current prices.
 */
function getCommodityMovePct(state, commodityId) {
  const prev = state.pricesAtDayStart?.[commodityId]
  const cur  = state.prices?.[commodityId]
  if (!prev || !cur || prev === 0) return 0
  return Math.abs(((cur - prev) / prev) * 100)
}

/**
 * Check whether an event's trigger conditions are met.
 * Returns a numeric score (higher = more appropriate) or 0 if the event shouldn't fire.
 */
function triggerScore(event, state, dayOfWeek) {
  const t = event.trigger || {}
  const playerRankIdx = rankIndex(state.rank || 'intern')

  // Rank gate — minRank
  if (t.minRank) {
    if (playerRankIdx < rankIndex(t.minRank)) return 0
  }
  // Rank gate — maxRank
  if (t.maxRank) {
    if (playerRankIdx > rankIndex(t.maxRank)) return 0
  }
  // Day-played gate
  if (t.minDay !== undefined && (state.daysPlayed || 0) < t.minDay) return 0

  // Day-of-week gate
  if (t.dayOfWeek !== undefined && dayOfWeek !== t.dayOfWeek) return 0

  // Market-move trigger — commodity + movePct
  if (t.commodity && t.movePct !== undefined) {
    const movePct = getCommodityMovePct(state, t.commodity)
    if (movePct < t.movePct) return 0
    // Score higher for bigger moves
    return 1.5 + (movePct - t.movePct) * 0.1
  }

  // Always trigger with weight
  if (t.always) {
    return t.weight || 0.3
  }

  return 0
}

/**
 * Seeded pseudo-random float in [0, 1).
 * Uses state.seed + dayIndex + event hash for determinism per day.
 */
function seededRng(seed, dayIndex, eventIdx) {
  // Simple LCG
  let s = ((seed ^ (dayIndex * 2654435761)) + eventIdx * 1013904223) >>> 0
  s = Math.imul(s ^ (s >>> 16), 0x45d9f3b) >>> 0
  s = Math.imul(s ^ (s >>> 16), 0x45d9f3b) >>> 0
  return (s >>> 0) / 4294967296
}

/**
 * Pick a life event for today, or null. Life events override regular events
 * when one fires.
 *
 *  - A forced trigger (wellbeing_low) fires deterministically once eligible.
 *  - Otherwise rolls LIFE_EVENT_DAILY_PROB against a 35-day cooldown gate.
 */
function selectLifeEvent(state) {
  const fired = state.firedLifeEventIds || []
  const lastDay = state.lastLifeEventDay || 0
  const today = state.dayIndex || 0
  const daysPlayed = state.daysPlayed || 0
  const wellbeing = state.wellbeing ?? 100
  const careerTrack = state.careerTrack || null

  const eligible = []
  let forced = null
  for (const ev of CAREER_LIFE_EVENTS) {
    if (fired.includes(ev.id)) continue
    if (ev.minDay !== undefined && daysPlayed < ev.minDay) continue
    if (ev.minRank && rankIndex(state.rank || 'intern') < rankIndex(ev.minRank)) continue
    if (!itemMatchesEra(ev, state.era)) continue
    if (ev.trackTags && careerTrack && !ev.trackTags.includes(careerTrack)) continue

    // Forced trigger — wellbeing crash forces the sabbatical card
    if (ev.trigger?.condition === 'wellbeing_low') {
      const thr = ev.trigger.threshold ?? 20
      if (wellbeing <= thr) { forced = ev; break }
      continue  // wellbeing-gated cards only fire when the gate trips
    }
    eligible.push(ev)
  }

  if (forced) return forced
  if (eligible.length === 0) return null

  // Cooldown: only after the first life event has fired
  if (lastDay > 0 && (today - lastDay) < LIFE_EVENT_COOLDOWN_DAYS) return null

  // Pity timer — DoD says at least one life event should fire within 100 days
  // of starting. If nothing has fired by day 80, force the next eligible event.
  if (fired.length === 0 && daysPlayed >= 80) {
    return eligible[0]
  }

  const roll = seededRng(state.seed || 1, today, 9001)
  if (roll > LIFE_EVENT_DAILY_PROB) return null

  // Pick one with another seeded roll so the cadence stays deterministic
  const pickRoll = seededRng(state.seed || 1, today, 9002)
  const idx = Math.floor(pickRoll * eligible.length)
  return eligible[Math.min(idx, eligible.length - 1)]
}

/**
 * Select 0 or 1 career events to fire today.
 *
 * @param {object} state  — game state
 * @returns {object|null} — a CAREER_EVENTS entry, or null
 */
export function selectDailyCareerEvent(state) {
  try {
    // Life events first — rare, override regular events when they fire
    const lifeEvent = selectLifeEvent(state)
    if (lifeEvent) return lifeEvent

    // Compute day-of-week (0=Mon … 4=Fri)
    // dayIndex 365 is the starting day; we treat 365 as Monday for simplicity
    const dayOfWeek = ((state.dayIndex || 0) + 4) % 5  // keeps it in 0–4 (Mon–Fri)

    // Don't fire on weekends (if weekends are modelled)
    // daysPlayed can be used as a rough check
    const recentIds = state.recentCareerEventIds || []

    // Build candidate list
    const candidates = []
    for (let i = 0; i < CAREER_EVENTS.length; i++) {
      const event = CAREER_EVENTS[i]

      // Skip recently seen events (last 10)
      if (recentIds.includes(event.id)) continue
      // Era gate: era-tagged events only fire in their era.
      if (!itemMatchesEra(event, state.era)) continue
      // Track gate: track-tagged events only fire when the player is on that track.
      if (event.trackTags && event.trackTags.length > 0) {
        if (!state.careerTrack || !event.trackTags.includes(state.careerTrack)) continue
      }

      const score = triggerScore(event, state, dayOfWeek)
      if (score <= 0) continue

      // Roll against the score as a probability
      const roll = seededRng(state.seed || 1, state.dayIndex || 0, i)
      if (roll > score) continue

      candidates.push({ event, score, roll })
    }

    if (candidates.length === 0) return null

    // Pick the highest-scoring candidate; tie-break by roll
    candidates.sort((a, b) => b.score - a.score || a.roll - b.roll)
    return candidates[0].event
  } catch (err) {
    console.error('[careerEventEngine] error selecting event:', err)
    return null
  }
}

/**
 * Apply a career event choice outcome to produce state deltas.
 * Returns flat deltas the reducer can apply directly.
 */
export function applyCareerEventChoice(choice) {
  const outcome = choice.outcome || {}
  const statDeltas = {}
  if (typeof outcome.knowledge === 'number') statDeltas.knowledge = outcome.knowledge
  if (typeof outcome.risk === 'number')      statDeltas.risk      = outcome.risk
  if (typeof outcome.decision === 'number')  statDeltas.decision  = outcome.decision
  const cashDelta      = typeof outcome.cash      === 'number' ? outcome.cash      : 0
  const energyDelta    = typeof outcome.energy    === 'number' ? outcome.energy    : 0
  const wellbeingDelta = typeof outcome.wellbeing === 'number' ? outcome.wellbeing : 0
  const careerSatDelta = typeof outcome.careerSat === 'number' ? outcome.careerSat : 0
  const reputationDelta = typeof outcome.reputation === 'number' ? outcome.reputation : 0
  const relationshipDeltas = outcome.relationshipDeltas && typeof outcome.relationshipDeltas === 'object'
    ? outcome.relationshipDeltas
    : null
  const triggerSabbatical = outcome.triggerSabbatical === true
  const forceFirmChange   = outcome.forceFirmChange === true
  const firmCollapse      = outcome.firmCollapse === true
  const note = outcome.note || ''
  return {
    statDeltas, cashDelta, energyDelta, wellbeingDelta, careerSatDelta,
    reputationDelta, relationshipDeltas, triggerSabbatical, forceFirmChange,
    firmCollapse, note
  }
}

export { isLifeEvent }
