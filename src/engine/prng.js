// Deterministic pseudo-random number generator (mulberry32).
// Same seed -> identical sequence. The world feels real because it's consistent.

export function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Box-Muller: normal distribution from two uniforms
export function gaussian(rng) {
  let u = 0, v = 0
  while (u === 0) u = rng()
  while (v === 0) v = rng()
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v)
}

export function uniform(rng, min, max) {
  return min + (max - min) * rng()
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)]
}

export function weightedPick(rng, items, weightFn) {
  const total = items.reduce((s, x) => s + weightFn(x), 0)
  let r = rng() * total
  for (const x of items) {
    r -= weightFn(x)
    if (r <= 0) return x
  }
  return items[items.length - 1]
}

// Clamp
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

// Guard against NaN/Infinity leaking into state (e.g. from a division by a
// price that rolled to zero).
export const safeNum = (n, fallback = 0) => (isFinite(n) && !isNaN(n) ? n : fallback)

// Deterministic stream for a career-layer roll on a given day.
//
// The market has always been seeded; the career layer around it used bare
// Math.random(), so a career could not be reproduced from its seed (Milestone 1
// finding). Every Advance-relevant roll now draws from here instead.
//
// `salt` separates independent streams on the same day — use a distinct prime
// per call site so two systems rolling on the same day do not correlate.
// Changing an existing salt re-rolls that system's future for every save in
// existence, so pick a new one rather than reusing.
export function careerRng(state, salt) {
  const seed = (state?.seed ?? 0)
  const day = (state?.dayIndex ?? 0)
  return mulberry32((seed + day * salt) >>> 0)
}
