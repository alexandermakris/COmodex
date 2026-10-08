// Mark-to-market P&L and equity math, shared by the reducer (STEP_MARKET's
// position-management phases) and ~20 UI components. Moved out of
// state/store.jsx (S9 step 3) so pure engine/dayStep/*.js phase functions
// can use it without a state->engine->state circular import; store.jsx
// re-exports both names unchanged so no importer needed to change.

export function currentPnL(state) {
  let pnl = 0
  for (const p of state.positions) {
    if (p.type === 'spread') {
      // Spread: Long legA, Short legB — same notional per leg
      const curA = state.prices[p.legA]
      const curB = state.prices[p.legB]
      if (curA && p.entryPriceA) pnl += ((curA - p.entryPriceA) / p.entryPriceA) * p.notional
      if (curB && p.entryPriceB) pnl -= ((curB - p.entryPriceB) / p.entryPriceB) * p.notional
    } else if (p.type === 'option') {
      // Options: intrinsic value estimate (simplified mark-to-market)
      const cur = state.prices[p.commodityId]
      if (cur && p.entryPrice) {
        const sign = p.optionKind === 'call' ? 1 : -1
        const intrinsic = Math.max(0, (cur - p.strike) * sign)
        const markValue = intrinsic / p.entryPrice * p.notional * 5  // LEVERAGE_FACTOR = 5
        pnl += markValue - p.premium  // net of premium already paid
      }
    } else {
      const cur = state.prices[p.commodityId]
      if (cur && p.entryPrice) {
        const move = (cur - p.entryPrice) / p.entryPrice
        pnl += move * p.notional * (p.direction === 'long' ? 1 : -1)
      }
    }
  }
  return pnl
}

export function totalEquity(state) {
  // currentPnL marks options net of premium (trade-relative P&L), but cash
  // already paid the premium at open — adding the two would double-count it.
  // Add open premiums back so an option's equity contribution is its value.
  let openPremiums = 0
  for (const p of state.positions) {
    if (p.type === 'option') openPremiums += p.premium || 0
  }
  return state.cash + currentPnL(state) + openPremiums
}

// The one number the career competition ranks the player on: what the player
// would be worth if the book were marked right now — cash, plus the unrealised
// P&L of every open position, with option premiums counted once (totalEquity).
//
// Before this existed the cohort read `state.equity`, a field no reducer ever
// wrote, so it silently fell back to raw cash and a player sitting on a
// +$3,504 open book was ranked as having made nothing. Derived on demand and
// never persisted: it is cheap, and a stored copy is exactly how the last one
// drifted away from the book.
//
// A single malformed position (one missing `notional` in an old save) makes
// currentPnL return NaN, and a NaN here would poison the ranking the
// promotion gate reads — so a non-finite mark falls back to cash, which is
// what the phantom-field read did on every day anyway.
export function getPlayerEquity(state) {
  try {
    const eq = totalEquity(state)
    if (Number.isFinite(eq)) return eq
  } catch {}
  return Number.isFinite(state?.cash) ? state.cash : 0
}

// ─── Trading performance (what the career competition ranks) ───────────────
//
// Wealth is not skill. A year-end bonus is credited to cash, so ranking the
// player on getPlayerEquity let an idle player who simply collected bonuses
// out-"perform" the cohort and climb the ladder without trading.
//
// Every cash credit that is not the book's own economics goes through
// creditNonTradingCash(), which records it on `externalCash` (cumulative,
// lifetime). Promotion performance is then the player's equity with that
// ledger taken out:
//
//     tradingEquity = marked equity - externalCash
//
// It is a level, not a delta, so it is rank-scoped for free: a cohort stores
// the trading equity at the moment the player entered the rank as its
// baseline, and return is measured from there. What it contains is everything
// the book earns or pays - realised and unrealised P&L (options netted), open
// and close commissions, auto-closed stops - and nothing the desk hands over.
// Salary is never credited to cash at all, so it cannot appear here either.
export function getTradingEquity(state) {
  const external = Number.isFinite(state?.externalCash) ? state.externalCash : 0
  return getPlayerEquity(state) - external
}

/**
 * The ONLY way to credit cash that is not trading P&L (bonus, award, grant).
 * Returns the two fields to merge into state; the credit lands in cash for the
 * player to spend, and on the ledger so it never counts as performance.
 */
export function creditNonTradingCash(state, amount) {
  const a = Number(amount)
  if (!Number.isFinite(a) || a === 0) return {}
  return {
    cash: (state.cash || 0) + a,
    externalCash: (Number.isFinite(state.externalCash) ? state.externalCash : 0) + a,
  }
}
