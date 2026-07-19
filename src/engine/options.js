const OPTION_LEVERAGE = 5

export function optionPayoff(position, exitPrice) {
  const sign = position.optionKind === 'call' ? 1 : -1
  const intrinsic = Math.max(0, (exitPrice - position.strike) * sign)
  if (!position.entryPrice || !position.notional) return 0
  return (intrinsic / position.entryPrice) * position.notional * OPTION_LEVERAGE
}

// Premium is paid when an option is opened. Settlement returns only the value
// received at close/expiry; P&L remains available separately for reporting.
export function settleOption(position, exitPrice) {
  const payoff = Number.isFinite(exitPrice) ? optionPayoff(position, exitPrice) : 0
  return {
    payoff,
    pnl: payoff - (position.premium || 0),
  }
}
