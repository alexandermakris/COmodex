// compliance.js — the desk's compliance ledger, DERIVED from real state.
//
// Nothing is stored: every notice is computed from what the book actually
// looks like right now, so the OFFICE tile can never drift out of sync
// with the game. Severity 'action' items count toward the tile's
// "N ACTIONS REQUIRED"; 'watch' items list on the page as monitoring.

import { rankById } from './ranks.js'
import { calendarFor } from '../state/calendar.js'

// Same risk recipe the Book uses (BookPortfolio): gross notional against
// the leveraged book cap.
// Unrealized P&L across the open book — the BookPortfolio recipe
// ((mark − entry) × qty × direction), spreads priced leg against leg.
export function openPnL(state) {
  return (state.positions || []).reduce((total, p) => {
    if (p.type === 'spread') {
      const curA = state.prices?.[p.legA], curB = state.prices?.[p.legB]
      const pnlA = curA && p.entryPriceA ? ((curA - p.entryPriceA) / p.entryPriceA) * p.notional : 0
      const pnlB = curB && p.entryPriceB ? ((curB - p.entryPriceB) / p.entryPriceB) * p.notional : 0
      return total + pnlA - pnlB
    }
    const mark = state.prices?.[p.commodityId] ?? p.entryPrice ?? 0
    const dir = p.direction === 'short' ? -1 : 1
    return total + (mark - (p.entryPrice || 0)) * (p.qty || 0) * dir
  }, 0)
}

export function riskUsage(state) {
  const rank = rankById(state.rank)
  // A futures position ties up margin, not notional — one wheat lot is $29k
  // of tonnage against $2,310 posted. Measuring that against the book as
  // gross notional would read 100%+ on a single legal lot, so contract
  // positions count their margin and legacy positions keep counting notional.
  const gross = (state.positions || []).reduce(
    (a, p) => a + (p.margin != null ? p.margin : (p.notional || 0)), 0)
  const bookCap = (typeof state.bookSize === 'number' ? state.bookSize : rank?.bookSize) || 0
  const maxAllow = bookCap * (rank?.maxLeverage || 1)
  return { gross, maxAllow, pct: maxAllow ? Math.round((gross / maxAllow) * 100) : 0 }
}

/** All current notices: [{id, severity: 'action'|'watch', title, detail}] */
export function complianceNotices(state) {
  const out = []
  const { pct } = riskUsage(state)

  if (state.crisisMode) {
    const dl = state.crisisMode.recoveryDeadline
    out.push({
      id: 'drawdown', severity: 'action',
      title: 'Drawdown protocol active',
      detail: dl != null
        ? `Risk has frozen the desk's patience. Recover the book by ${calendarFor(dl).label}.`
        : 'Risk has frozen the desk\'s patience. Recover the book.',
    })
  }

  if (pct >= 100) {
    out.push({
      id: 'risk-breach', severity: 'action',
      title: 'Gross exposure over limit',
      detail: `${pct}% of permitted risk deployed. Reduce positions before the close.`,
    })
  } else if (pct >= 85) {
    out.push({
      id: 'risk-watch', severity: 'watch',
      title: 'Approaching risk limit',
      detail: `${pct}% of permitted risk deployed. The desk is watching the next ticket.`,
    })
  }

  const tip = state.lastInsideTrackDay
  const daysSinceTip = tip == null ? Infinity : (state.dayIndex - tip)
  if (daysSinceTip <= 5) {
    out.push({
      id: 'comms-review', severity: 'watch',
      title: 'Communications review',
      detail: `A colleague tip was logged ${daysSinceTip === 0 ? 'today' : `${daysSinceTip} day${daysSinceTip === 1 ? '' : 's'} ago`}. `
        + 'Personal-account dealing rules apply to anything traded on it.',
    })
  }

  return out
}

export function complianceActionCount(state) {
  return complianceNotices(state).filter(n => n.severity === 'action').length
}
