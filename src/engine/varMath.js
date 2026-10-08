// varMath.js — the risk arithmetic the desk limit and the MD limits share.
//
// It lives in its own module so the terminal (which prices tickets) and the MD
// limits (which supervise them) are measured in the SAME units without
// importing each other.

import { getMandate } from './mandate.js'

/** 30-day realised volatility, annualised, from real price history. */
export function vol30(state, commodityId) {
  const h = (state.history?.priceHistory?.[commodityId] || []).map(p => p.price).slice(-31)
  if (h.length < 8) return 22
  const rets = h.slice(1).map((p, i) => Math.log(p / h[i]))
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length
  const sd = Math.sqrt(rets.reduce((a, r) => a + (r - mean) ** 2, 0) / rets.length)
  return Math.max(4, Math.min(120, sd * Math.sqrt(252) * 100))
}

/** 1-day 95% VaR in dollars: notional x vol / sqrt(252) x 1.65. */
export function dayVaR(notional, volPct) {
  return notional * (volPct / 100) / Math.sqrt(252) * 1.65
}

/**
 * The desk's hard VaR limit for one position: a tenth of the book the player's
 * mandate allows (the live book, so a quarterly widening gives real room).
 * This is the real gate on futures, where leverage is inherent.
 */
export function varLimitFor(state) {
  const book = getMandate(state).bookSize || 25000
  return Math.round(book * 0.10)
}
