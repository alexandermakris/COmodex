// Career event engine — selects 0–1 narrative career events to fire each day.
// Uses weights, trigger conditions, recent-event deduplication, and market-move
// detection to pick the most contextually appropriate event.

import { CAREER_EVENTS } from '../data/careerEvents.js'
import { itemMatchesEra } from '../data/eras.js'

const RANK_ORDER = ['intern', 'graduate', 'analyst', 'analyst_ii', 'analyst_iii', 'junior', 'trader', 'senior', 'vp', 'partner']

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
 * Select 0 or 1 career events to fire today.
 *
 * @param {object} state  — game state
 * @returns {object|null} — a CAREER_EVENTS entry, or null
 */
export function selectDailyCareerEvent(state) {
  try {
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
 * Returns { statDeltas, cashDelta, energyDelta, note }.
 */
export function applyCareerEventChoice(choice) {
  const outcome = choice.outcome || {}
  const statDeltas = {}
  if (typeof outcome.knowledge === 'number') statDeltas.knowledge = outcome.knowledge
  if (typeof outcome.risk === 'number')      statDeltas.risk      = outcome.risk
  if (typeof outcome.decision === 'number')  statDeltas.decision  = outcome.decision
  const cashDelta   = typeof outcome.cash   === 'number' ? outcome.cash   : 0
  const energyDelta = typeof outcome.energy === 'number' ? outcome.energy : 0
  const note        = outcome.note || ''
  return { statDeltas, cashDelta, energyDelta, note }
}
