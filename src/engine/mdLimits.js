// mdLimits.js — MD (Managing Director) risk limit definitions and breach checks.
// Pure functions only — no React dependencies.

import { vol30, dayVaR, varLimitFor } from './varMath.js'

// The MD's supervision, and how it relates to the desk's hard limits.
//
// There are two layers and they must agree about what a position IS:
//
//   HARD LIMITS (the live mandate, engine/mandate.js, engine/varMath.js) - what
//     the reducer will let the player do at all: position slots, margin, the
//     desk VaR limit (a tenth of the live book per position), the percentage
//     size and leverage caps on slider orders. An order past one is refused.
//   MD LIMITS (this file) - what the desk head is comfortable with. They are
//     STRICTER than the hard limits on purpose: an order inside the hard limits
//     but past the MD's comfort is allowed, but it is a knowing breach - the
//     ticket says so before the order is sent, and the reducer only accepts it
//     with the player's acknowledgement.
//
// The MD's single-position limit is measured in the same units as the desk's -
// one-day 95% VaR - and is a fraction of it. (It used to be a separate per-rank
// table of NOTIONAL dollars written for the old percentage-sized system: $8,000
// for a Graduate, against contracts whose smallest lot is worth more than that,
// so every order the ticket allowed was an automatic breach, and notional means
// nothing for a leveraged contract anyway.) The portfolio VaR ceiling stays
// rank-keyed.
export const MD_SINGLE_VAR_FRACTION = 0.8

export const MD_LIMITS = {
  graduate:    { maxVaRPct: 7  },
  analyst:     { maxVaRPct: 8  },
  junior:      { maxVaRPct: 10 },
  trader:      { maxVaRPct: 18 },
  senior:      { maxVaRPct: 20 },
  vp:          { maxVaRPct: 25 },
  partner:     { maxVaRPct: 30 },
}

/** The portfolio VaR ceiling for a rank string (falls back to graduate). */
export function getLimits(rank) {
  return MD_LIMITS[rank] || MD_LIMITS.graduate
}

/** The limits the MD holds THIS player to right now, derived from the live mandate. */
export function mdLimitsFor(state) {
  return {
    maxPositionVaR: Math.round(varLimitFor(state) * MD_SINGLE_VAR_FRACTION),
    maxVaRPct: getLimits(state?.rank).maxVaRPct,
  }
}

/** The 1-day 95% VaR a single open position carries, in the desk's units. */
export function positionVaR(state, pos) {
  return dayVaR(pos?.notional || 0, vol30(state, pos?.commodityId))
}

/**
 * The largest notional the MD is comfortable with in one market - used to cap
 * slider-sized orders, which have no confirmation step to warn on.
 */
export function mdMaxNotional(state, commodityId) {
  const perUnit = dayVaR(1, vol30(state, commodityId))
  return perUnit > 0 ? mdLimitsFor(state).maxPositionVaR / perUnit : Infinity
}

/**
 * Checks whether the current state breaches any MD-approved limits.
 * Returns null if compliant, or a breach descriptor object:
 * { type: 'notional'|'var', value, limit, commodity?, message }
 *
 * Checks in order of severity:
 *  1. Single-position 1-day VaR vs what the MD approves
 *  2. Portfolio VaR (95%, simplified 2% per position) vs maxVaRPct of equity
 */
// Is the desk head's trading suspension in force today? dayStep/complianceStep
// issues one after two limit breaches inside a week — and for a long time
// nothing read it: no reducer blocked a trade, no screen showed it, so the MD
// could "suspend" a player who then kept trading unaffected. This is the one
// predicate the ticket and the reducer both consult.
export function mdSuspensionActive(state) {
  const s = state?.mdSuspension
  if (!s) return false
  const end = Number(s.endDay)
  if (!Number.isFinite(end)) return false
  return (state.dayIndex || 0) <= end
}

export function checkLimitBreach(state) {
  const limits = mdLimitsFor(state)

  // Compute current equity (cash + unrealised MTM across all positions)
  const equity = state.cash + (state.positions || []).reduce((sum, p) => {
    if (!p.entryPrice || !p.notional) return sum
    const cur  = (state.prices || {})[p.commodityId] || p.entryPrice
    const move = (cur - p.entryPrice) / p.entryPrice
    return sum + move * p.notional * (p.direction === 'long' ? 1 : -1)
  }, 0)

  // 1. Check each position's own risk against what the MD approves
  for (const pos of (state.positions || [])) {
    const v = positionVaR(state, pos)
    if (v > limits.maxPositionVaR) {
      return {
        type: 'notional',
        value: v,
        limit: limits.maxPositionVaR,
        commodity: pos.commodityId,
        message: `Position in ${pos.commodityId} carries $${Math.round(v).toLocaleString('en-US')} of 1-day VaR, over the $${limits.maxPositionVaR.toLocaleString('en-US')} your MD approves.`,
      }
    }
  }

  // 2. Check portfolio VaR (95% simplified: 2% daily move per position)
  const var95  = (state.positions || []).reduce((s, p) => s + (p.notional || 0) * 0.02, 0)
  const varPct = equity > 0 ? (var95 / equity * 100) : 0
  if (varPct > limits.maxVaRPct) {
    return {
      type: 'var',
      value: varPct,
      limit: limits.maxVaRPct,
      message: `Portfolio VaR (${varPct.toFixed(1)}%) exceeds your MD-approved limit of ${limits.maxVaRPct}%.`,
    }
  }

  return null
}

/**
 * Would sending this order put the player past an MD limit? Looks only at what
 * THIS order changes, so an old breach already on the book does not get blamed
 * on a new, unrelated ticket. Null when it would not.
 */
export function projectOrderBreach(state, { notional, varUsed }) {
  const limits = mdLimitsFor(state)
  if ((varUsed || 0) > limits.maxPositionVaR) {
    return {
      type: 'notional', value: varUsed, limit: limits.maxPositionVaR,
      message: `This order carries $${Math.round(varUsed).toLocaleString('en-US')} of 1-day VaR, over the $${limits.maxPositionVaR.toLocaleString('en-US')} your MD is comfortable with (the desk limit is $${varLimitFor(state).toLocaleString('en-US')}).`,
    }
  }
  const equity = state.cash + (state.positions || []).reduce((sum, p) => {
    if (!p.entryPrice || !p.notional) return sum
    const cur = (state.prices || {})[p.commodityId] || p.entryPrice
    return sum + ((cur - p.entryPrice) / p.entryPrice) * p.notional * (p.direction === 'long' ? 1 : -1)
  }, 0)
  const gross = (state.positions || []).reduce((s, p) => s + (p.notional || 0), 0)
  const pctBefore = equity > 0 ? (gross * 0.02 / equity * 100) : 0
  const pctAfter = equity > 0 ? ((gross + (notional || 0)) * 0.02 / equity * 100) : 0
  if (pctAfter > limits.maxVaRPct && pctAfter > pctBefore) {
    return {
      type: 'var', value: pctAfter, limit: limits.maxVaRPct,
      message: `With this order portfolio VaR would be ${pctAfter.toFixed(1)}%, over the ${limits.maxVaRPct}% your MD approves.`,
    }
  }
  return null
}
