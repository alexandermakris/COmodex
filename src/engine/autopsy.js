// Trade autopsy — the post-mortem a real trader runs after a loss.
//
// Pure logic, no React. Given a closed losing trade it reconstructs three
// things: what the trader believed (thesis + direction), what actually
// happened (price move, hold length) and "the tell" — the driver that was
// already moving against the position while it was on.

import { PRICE_COEFFS } from './commodities.js'
import { VARIABLES } from './variables.js'

// Loss deep enough to be worth dissecting: below zero AND at least this
// fraction of the player's equity. Tuneable.
export const AUTOPSY_LOSS_FRACTION = 0.04

export function shouldAutopsy(trade, equity) {
  if (!trade || typeof trade.pnl !== 'number') return false
  if (trade.pnl >= 0) return false
  const eq = typeof equity === 'number' ? equity : 0
  if (eq <= 0) return false
  return Math.abs(trade.pnl) >= AUTOPSY_LOSS_FRACTION * eq
}

// variablesHistory grows one snapshot per market step, in lockstep with the
// day index. The last entry is the current day, so we can index any past day
// by its distance from the present without needing per-entry day stamps.
function varsForDay(state, day) {
  const vh = state?.history?.variablesHistory
  if (!Array.isArray(vh) || vh.length === 0) return null
  const offset = (state.dayIndex ?? 0) - day
  const idx = vh.length - 1 - offset
  if (idx < 0 || idx >= vh.length) return null
  return vh[idx]
}

// The strongest-moving driver over the holding window, framed against the
// position. Only variables that (a) drive this commodity per PRICE_COEFFS and
// (b) are real keys in VARIABLES — no phantom references.
function computeTell(trade, state) {
  const coeffs = PRICE_COEFFS[trade.commodityId]
  if (!coeffs) return null

  const startVars = varsForDay(state, trade.openedDay) || trade.recordedVars || null
  const endVars = varsForDay(state, trade.exitDay) || state?.variables || null
  if (!startVars || !endVars) return null

  let best = null
  for (const key of Object.keys(coeffs)) {
    const spec = VARIABLES[key]
    if (!spec) continue
    const from = startVars[key]
    const to = endVars[key]
    if (typeof from !== 'number' || typeof to !== 'number') continue

    const range = (spec.max - spec.min) || 1
    const normChange = (to - from) / range
    if (normChange === 0) continue

    const coeff = coeffs[key]
    // Which way the variable's move pushed price: +1 up, -1 down.
    const pricePressure = Math.sign(coeff) * Math.sign(normChange)
    const helped =
      (trade.direction === 'long' && pricePressure > 0) ||
      (trade.direction === 'short' && pricePressure < 0)

    const magnitude = Math.abs(normChange)
    // Prefer the strongest driver that worked against the position; fall back
    // to the strongest mover overall.
    const rank = magnitude + (helped ? 0 : 1)
    if (!best || rank > best.rank) {
      best = { key, spec, from, to, normChange, coeff, helped, magnitude, rank }
    }
  }
  if (!best) return null

  const rising = best.normChange > 0
  const moveWord = best.helped
    ? (rising ? 'building' : 'easing')
    : (rising ? 'building' : 'fading')
  const verdict = best.helped ? 'was working in your favour' : 'was already working against you'

  const text =
    `${best.spec.label} was ${moveWord} while you were ${trade.direction} ${trade.commodityId} — it ${verdict}.`

  return {
    variable: best.key,
    label: best.spec.label,
    delta: best.to - best.from,
    normChange: best.normChange,
    helped: best.helped,
    text,
  }
}

export function buildAutopsy(trade, state) {
  const entryPrice = trade?.entryPrice ?? null
  const exitPrice = trade?.exitPrice ?? null
  const pctMove =
    entryPrice && exitPrice != null ? ((exitPrice - entryPrice) / entryPrice) * 100 : 0
  const daysHeld = Math.max(0, (trade?.exitDay ?? 0) - (trade?.openedDay ?? 0))

  return {
    believed: {
      thesis: trade?.thesis || null,
      reasoning: trade?.reasoning || null,
      direction: trade?.direction || null,
      commodityId: trade?.commodityId || null,
    },
    happened: {
      entryPrice,
      exitPrice,
      pctMove,
      daysHeld,
      pnl: trade?.pnl ?? 0,
    },
    tell: computeTell(trade, state),
  }
}
