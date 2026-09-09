// relationships.js — the relationship that changes a number.
//
// Twelve relationships were tracked across the app and almost none of them
// did anything: a bar moved, and the game played identically. A relationship
// the player cannot feel is decoration, and decoration in a career sim reads
// as a stat screen pretending to be a story.
//
// One concrete, wired effect survives:
//
//   MD → promotion timing. Liked traders get looked at sooner.
//
// It reads relationship state the engine already maintains, so nothing new
// has to be tracked — what changed is that the number is now wired to
// something.

// Roles in data/characters.js. The desk's operations lead is the risk
// function in practice: they sign off limits and see the book before the MD.
export const RISK_ROLE = 'admin'
export const MENTOR_ROLE = 'mentor'

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

/** Net MD standing in the player's current city, roughly −10…+10. */
export function mdStanding(state) {
  return clamp(state?.flags?.mdRel?.[state?.cityId] ?? 0, -10, 10)
}

/** Relationship with the named role's character on the current desk, −10…+10. */
export function roleStanding(state, role, characters) {
  const list = characters?.[state?.cityId] || []
  const person = list.find(c => c.role === role)
  if (!person) return 0
  return clamp(state?.characterRelationships?.[person.id] ?? 0, -10, 10)
}

/**
 * MD → promotion timing. At the top of the scale the review comes ~20%
 * sooner; at the bottom it drags ~20% later. Never skips a gate, only moves
 * the clock — the cohort position still has to be earned.
 */
export function tenureMultiplier(state) {
  return 1 - (mdStanding(state) / 10) * 0.2
}

