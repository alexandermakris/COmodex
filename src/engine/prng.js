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

// Clamp
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

// Guard against NaN/Infinity leaking into state (e.g. from a division by a
// price that rolled to zero).
export const safeNum = (n, fallback = 0) => (isFinite(n) && !isNaN(n) ? n : fallback)
