// ironRules.test.js — structural guards for the two rules the rest of the
// suite states but cannot see.
//
// Why static checks rather than behavioural ones:
//
//   (b) DETERMINISM. Every reducer-driven test stubs Math.random and Date.now
//       to constants for the whole run, which makes a "running it twice gives
//       the same result" assertion tautological — it cannot fail, and it never
//       noticed that the promotion-slot roll, the cohort's own seed (mixed
//       with the real-world date), rival P&L, fleet strike damage and the
//       volume written into persisted price history were all unseeded. A grep
//       is blunt, but unlike the stubbed run it actually fails when someone
//       reaches for the wall clock inside the simulation.
//
//   (c) BELIEF-ONLY / NO LEAK. The existing guards read three hardcoded
//       component files. Anything outside those three could read hidden
//       physical truth with the suite still green — and two components were in
//       fact printing the chain's true inventory number on every crude close.
//       This walks every component instead.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname
const SRC = join(ROOT, 'src')

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(js|jsx)$/.test(name)) out.push(p)
  }
  return out
}

// Comments and strings would produce false positives — including the comments
// in this very file — so strip them before matching.
function stripped(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')     // block comments
    .replace(/(^|[^:])\/\/.*$/gm, '$1')   // line comments (not URLs)
    .replace(/'(?:\\.|[^\\'])*'/g, "''")
    .replace(/"(?:\\.|[^\\"])*"/g, '""')
  // Template literals are deliberately NOT stripped: `${...}` holds real
  // executable code, and one of these did hide a live Math.random inside an
  // interpolation — stripping backticks made the guard miss it.
}

// ── (b) determinism ────────────────────────────────────────────────────────
//
// The simulation core: anything whose output belongs to a seeded career.
// Everything here must draw from engine/prng.js instead of the globals.
//
// The allowlist is deliberately small and each entry is a module that is
// SUPPOSED to be wall-clock driven — cross-run stores that live outside any
// one career, and are keyed to real time on purpose.
const DETERMINISM_ALLOWLIST = new Set([
  'src/engine/legacyTraders.js',    // cross-run roster in localStorage, real-time keyed
  'src/engine/metaProgression.js',  // cross-run meta store, real-time keyed
])

test('IRON RULE (b): the simulation core draws only from the seeded PRNG', () => {
  const offenders = []
  for (const file of walk(join(SRC, 'engine'))) {
    const rel = relative(ROOT, file)
    if (DETERMINISM_ALLOWLIST.has(rel)) continue
    const src = stripped(readFileSync(file, 'utf8'))
    // `rng = Math.random` as a DEFAULT parameter is allowed: it keeps a pure
    // helper usable standalone. What matters is that no sim path relies on it,
    // which the call-site check below covers.
    const withoutDefaults = src.replace(/=\s*Math\.random(?![\w(])/g, '= RNG_DEFAULT')
    for (const [i, line] of withoutDefaults.split('\n').entries()) {
      if (/\bMath\.random\s*\(/.test(line)) offenders.push(`${rel}:${i + 1}  Math.random()`)
      if (/\bDate\.now\s*\(/.test(line)) offenders.push(`${rel}:${i + 1}  Date.now()`)
    }
  }
  assert.deepEqual(offenders, [],
    `the seeded-PRNG rule is broken in:\n  ${offenders.join('\n  ')}\n` +
    'Use mulberry32 from engine/prng.js seeded on (state.seed, dayIndex, ...).')
})

test('IRON RULE (b): the reducer does not roll its own dice', () => {
  const src = stripped(readFileSync(join(SRC, 'state/store.jsx'), 'utf8'))
  const offenders = []
  for (const [i, line] of src.split('\n').entries()) {
    if (!/\bMath\.random\s*\(/.test(line)) continue
    // newCareer mints the career's id AND its seed from the clock. That is the
    // one legitimate use in the file, because it is what MAKES the seed every
    // other stream is derived from — a career has to start somewhere.
    if (/runId|crypto\.randomUUID|const seed =/.test(line)) continue
    offenders.push(`store.jsx:${i + 1}`)
  }
  assert.deepEqual(offenders, [],
    `STEP_MARKET / START_DAY / APPLY_EVENT must be reproducible; found Math.random at:\n  ${offenders.join('\n  ')}`)
})

// ── (c) belief-only ────────────────────────────────────────────────────────
//
// Player-facing UI reads the belief layer (worldView / firmIntel), never the
// hidden chain. Only the modules that OWN the truth may touch it.
const TRUTH_READERS_ALLOWED = new Set([
  // (intentionally empty: no component owns physical truth)
])

test('IRON RULE (c): no component reads hidden physical truth', () => {
  const offenders = []
  for (const file of walk(join(SRC, 'components'))) {
    const rel = relative(ROOT, file)
    if (TRUTH_READERS_ALLOWED.has(rel)) continue
    const src = stripped(readFileSync(file, 'utf8'))
    // Direct reads of the chain, and imports of the module that models it.
    if (/world\s*\.\s*physical|world\s*\[\s*''\s*\]/.test(src)) offenders.push(`${rel}  reads world.physical`)
    if (/from\s+''/.test(src) && /physical\/oilChain/.test(readFileSync(file, 'utf8'))) {
      offenders.push(`${rel}  imports physical/oilChain`)
    }
    // The chain-owned variables, printed raw. These are the belief layer's
    // subject: the Intel page sells them as an error-banded nowcast, so a
    // component that prints state.variables.eia directly is handing over the
    // true number — which is exactly what TradeCloseFlash and TradePostMortem
    // were doing on every crude close, days before the print.
    if (/\bvariables\s*(\?\.|\.)\s*(eia|refinery)\b/.test(src)
      || /\bv\s*(\?\.|\.)\s*(eia|refinery)\b/.test(src)) {
      offenders.push(`${rel}  prints chain-owned variables (eia/refinery) directly`)
    }
  }
  assert.deepEqual(offenders, [],
    `belief-only is broken in:\n  ${offenders.join('\n  ')}\n` +
    'Read worldView()/firmIntel output instead of the chain.')
})
