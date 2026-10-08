// mandate.js — what THIS player is currently allowed to do.
//
// The rank table (ranks.js) defines FLOORS: the minimum authority a seat
// carries. The mandate is the live copy for one career: the book the desk will
// let you run, how many positions you may hold, how large each may be, what
// leverage and instruments you have. It starts at the floor, can be widened
// above it (the quarterly review's WIDENED verdict already does this to the
// book), and a promotion may only ever RAISE it to the new rank's floor.
//
// Why this exists: only `bookSize` used to have a live counterpart. Every other
// limit was read straight off the immutable rank table, so nothing could grant
// a slot, widen leverage or open options except a rank change — and the one
// live number, the book, was re-derived from the table on promotion, which
// silently confiscated every quarterly widening the player had earned.
//
// One system, not two: the book lives INSIDE the mandate. There is no separate
// top-level bookSize any more.

import { rankById } from './ranks.js'
import { FIRMS } from '../data/firms.js'
import { bookSizeMultiplier } from './roguelite.js'

const isNum = (v) => typeof v === 'number' && Number.isFinite(v)

// Limits that depend only on the rank. Safe to enforce as a floor at any time:
// whatever a stored mandate says, a player never has less than their seat's
// table entitlement. (This is also how a rebalanced rank table reaches
// careers that were saved before the change.)
export function rankLimitFloor(rankId) {
  const r = rankById(rankId)
  return {
    maxPositions: r.maxPositions,
    maxSizePct: r.maxSizePct,
    maxLeverage: r.maxLeverage,
    optionsEnabled: !!r.options,
  }
}

// The book a rank grants on promotion: the table figure scaled by the firm's
// book multiplier and any run modifier (Tight Book). Applied at rank ENTRY only —
// the floor of a seat you already hold is whatever you earned, never re-derived.
export function rankBookFloor(rankId, state) {
  const r = rankById(rankId)
  const firm = FIRMS[state?.firmId]
  return Math.round((r.bookSize || 0) * (firm?.bookMult ?? 1) * bookSizeMultiplier(state || {}))
}

export function rankMandateFloor(rankId, state) {
  return { bookSize: rankBookFloor(rankId, state), ...rankLimitFloor(rankId) }
}

// Elementwise "whichever is more generous". Promotion never subtracts.
export function mergeMandate(a, b) {
  const pick = (k) => {
    const x = a?.[k], y = b?.[k]
    if (isNum(x) && isNum(y)) return Math.max(x, y)
    return isNum(x) ? x : y
  }
  return {
    bookSize: pick('bookSize'),
    maxPositions: pick('maxPositions'),
    maxSizePct: pick('maxSizePct'),
    maxLeverage: pick('maxLeverage'),
    optionsEnabled: !!(a?.optionsEnabled || b?.optionsEnabled),
  }
}

// The live mandate every limit check reads. The rank's table limits are applied
// as a floor on every read; the book is whatever the career holds, falling back
// to the rank's floor only for a state that predates the mandate entirely.
export function getMandate(state) {
  const live = state?.mandate
  const limits = rankLimitFloor(state?.rank)
  const bookSize = isNum(live?.bookSize) ? live.bookSize : rankBookFloor(state?.rank, state)
  return mergeMandate({ bookSize, ...limits }, live || {})
}

// Convenience for the many readers that only need the book.
export function bookSizeOf(state) {
  return getMandate(state).bookSize
}

// The next rank's entitlement applied to a player's current mandate: raise to
// the floor, keep anything earned above it.
export function promoteMandate(state, nextRankId) {
  return mergeMandate(getMandate(state), rankMandateFloor(nextRankId, state))
}
