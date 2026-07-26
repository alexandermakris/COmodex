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
