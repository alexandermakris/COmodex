// mdLimits.js — MD (Managing Director) risk limit definitions and breach checks.
// Pure functions only — no React dependencies.

export const MD_LIMITS = {
  graduate:    { maxNotional: 8_000,   maxVaRPct: 7  },
  analyst:     { maxNotional: 10_000,  maxVaRPct: 8  },
  analyst_ii:  { maxNotional: 25_000,  maxVaRPct: 12 },
  analyst_iii: { maxNotional: 40_000,  maxVaRPct: 15 },
  junior:      { maxNotional: 20_000,  maxVaRPct: 10 },
  trader:      { maxNotional: 50_000,  maxVaRPct: 18 },
  senior:      { maxNotional: 75_000,  maxVaRPct: 20 },
  vp:          { maxNotional: 150_000, maxVaRPct: 25 },
  partner:     { maxNotional: 500_000, maxVaRPct: 30 },
}

/**
 * Returns the MD limits for the given rank string.
 * Falls back to graduate limits for unknown ranks.
 */
export function getLimits(rank) {
  return MD_LIMITS[rank] || MD_LIMITS.graduate
}

/**
 * Checks whether the current state breaches any MD-approved limits.
 * Returns null if compliant, or a breach descriptor object:
 * { type: 'notional'|'var', value, limit, commodity?, message }
 *
 * Checks in order of severity:
 *  1. Single-position notional vs maxNotional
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
  const limits = getLimits(state.rank)

  // Compute current equity (cash + unrealised MTM across all positions)
  const equity = state.cash + (state.positions || []).reduce((sum, p) => {
    if (!p.entryPrice || !p.notional) return sum
    const cur  = (state.prices || {})[p.commodityId] || p.entryPrice
    const move = (cur - p.entryPrice) / p.entryPrice
    return sum + move * p.notional * (p.direction === 'long' ? 1 : -1)
  }, 0)

  // 1. Check max single-position notional
  for (const pos of (state.positions || [])) {
    if ((pos.notional || 0) > limits.maxNotional) {
      return {
        type: 'notional',
        value: pos.notional,
        limit: limits.maxNotional,
        commodity: pos.commodityId,
        message: `Position in ${pos.commodityId} ($${pos.notional.toFixed(0)}) exceeds your MD-approved limit of $${limits.maxNotional.toFixed(0)}.`,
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
