/**
 * leagueAwards.js — Season-end MVP awards for a league.
 *
 * Beyond the simple "highest equity" winner, the season closes with four
 * additional awards:
 *   - Sniper of the Season: best single closed trade P&L
 *   - Iron Stomach: largest survived drawdown, finished top half
 *   - Comeback: biggest worst-to-best mover across the season
 *   - Oracle: most accurate weekly forecast (uses state.weeklyForecasts if
 *     present; otherwise falls back to a conviction-vs-outcome heuristic
 *     from the local trade log)
 *
 * Other members' trade logs aren't visible — only the local player can
 * compete for awards that require trade-level data. Members can still
 * win Iron Stomach and Comeback from equity-only data.
 */

import { loadLeagueTradeLog, loadWeeklySnapshot } from './leagueDigest.js'

const SEASON_START_DAY_INDEX = 365

// ─── Has the season ended? ──────────────────────────────────────────────────

export function seasonEnded(state) {
  if (!state) return false
  const daysIn = (state.dayIndex || 0) - SEASON_START_DAY_INDEX
  return daysIn >= 365
}

// ─── Award computation ──────────────────────────────────────────────────────

export function computeSeasonAwards(league, options = {}) {
  if (!league || !league.members?.length) return null
  const selfName = options.selfName || null
  const selfState = options.selfState || null

  const standing = [...league.members].sort((a, b) => (b.equity || 0) - (a.equity || 0))
  const winner = standing[0]
  const half = Math.ceil(standing.length / 2)
  const topHalf = new Set(standing.slice(0, half).map(m => m.id))

  // ── Sniper: biggest single closed trade P&L (local only). Fall back to
  // member with highest equity gain if no trade log exists.
  let sniper = null
  if (selfState && Array.isArray(selfState.closedTrades) && selfState.closedTrades.length > 0) {
    const best = selfState.closedTrades.reduce((b, t) =>
      (t.pnl || 0) > ((b?.pnl) || -Infinity) ? t : b, null)
    if (best && best.pnl > 0) {
      sniper = {
        memberId: league.members.find(m => m.name === selfName)?.id || league.selfMemberId,
        name: selfName || 'You',
        amount: Math.round(best.pnl),
        detail: `${best.direction === 'short' ? 'Short' : 'Long'} ${best.commodityId || best.legA || 'a position'} for +$${Math.round(best.pnl).toLocaleString('en-US')}.`,
      }
    }
  }
  if (!sniper && winner) {
    // Equity-derived fallback: the biggest single weekly swing on file.
    const swing = biggestWeeklySwing(league)
    if (swing) {
      sniper = {
        memberId: swing.memberId,
        name: swing.name,
        amount: swing.amount,
        detail: `Biggest weekly equity gain on file: +$${swing.amount.toLocaleString('en-US')}.`,
      }
    }
  }

  // ── Iron Stomach: largest drawdown survived, must finish top half.
  // Reconstruct each member's equity arc from weekly snapshots.
  const ironStomach = computeIronStomach(league, topHalf)

  // ── Comeback: worst-to-best mover. Compares first half of season rank
  // vs. final rank.
  const comeback = computeComeback(league)

  // ── Oracle: forecast accuracy (local only).
  const oracle = computeOracle(league, selfName, selfState)

  return {
    winner: winner ? {
      memberId: winner.id,
      name: winner.name,
      equity: Math.round(winner.equity || 0),
      pnl: Math.round((winner.equity || 0) - 50000),
      pnlPct: ((winner.equity || 50000) - 50000) / 500,
    } : null,
    sniper,
    ironStomach,
    comeback,
    oracle,
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function loadAllSnapshots(leagueId) {
  try {
    return JSON.parse(localStorage.getItem('commodex_league_snapshots__' + leagueId) || '{}')
  } catch { return {} }
}

function biggestWeeklySwing(league) {
  const snapshots = loadAllSnapshots(league.id)
  const weekTs = Object.keys(snapshots).map(Number).sort((a, b) => a - b)
  if (weekTs.length === 0) return null
  let best = null
  for (let i = 0; i < weekTs.length - 1; i++) {
    const start = snapshots[weekTs[i]]
    const end = snapshots[weekTs[i + 1]]
    if (!start || !end) continue
    for (const memberId of Object.keys(start)) {
      const s = start[memberId]?.equity ?? 50000
      const e = end[memberId]?.equity ?? s
      const swing = e - s
      if (!best || swing > best.amount) {
        const name = end[memberId]?.name || start[memberId]?.name || 'Unknown'
        best = { memberId, name, amount: Math.round(swing) }
      }
    }
  }
  return best
}

function computeIronStomach(league, topHalfIds) {
  const snapshots = loadAllSnapshots(league.id)
  const weekTs = Object.keys(snapshots).map(Number).sort((a, b) => a - b)
  if (weekTs.length < 2) {
    // Fall back: top-half member with highest current equity vs initial cash
    const candidates = league.members
      .filter(m => topHalfIds.has(m.id))
      .map(m => {
        const drawdown = Math.max(0, 50000 - Math.min(m.equity || 50000, 50000))
        return { memberId: m.id, name: m.name, drawdown }
      })
      .sort((a, b) => b.drawdown - a.drawdown)
    const top = candidates[0]
    if (!top || top.drawdown < 1) return null
    return { ...top, detail: `Survived a $${top.drawdown.toLocaleString('en-US')} drawdown to finish top half.` }
  }
  // Per-member: max(peak - trough) where they recovered to top half
  const memberData = {}
  for (const ts of weekTs) {
    const snap = snapshots[ts]
    for (const mid of Object.keys(snap)) {
      if (!memberData[mid]) memberData[mid] = { name: snap[mid]?.name || 'Unknown', equities: [] }
      memberData[mid].equities.push(snap[mid]?.equity ?? 50000)
    }
  }
  let winner = null
  for (const mid of Object.keys(memberData)) {
    if (!topHalfIds.has(mid)) continue
    const eq = memberData[mid].equities
    let peak = eq[0]
    let maxDrawdown = 0
    for (const v of eq) {
      if (v > peak) peak = v
      const drawdown = peak - v
      if (drawdown > maxDrawdown) maxDrawdown = drawdown
    }
    if (!winner || maxDrawdown > winner.drawdown) {
      winner = { memberId: mid, name: memberData[mid].name, drawdown: Math.round(maxDrawdown) }
    }
  }
  if (!winner || winner.drawdown < 1) return null
  return {
    ...winner,
    detail: `Survived a $${winner.drawdown.toLocaleString('en-US')} drawdown to finish top half.`,
  }
}

function computeComeback(league) {
  const snapshots = loadAllSnapshots(league.id)
  const weekTs = Object.keys(snapshots).map(Number).sort((a, b) => a - b)
  if (weekTs.length < 4) return null
  // Compare positions at one-third mark vs final
  const earlyTs = weekTs[Math.floor(weekTs.length / 3)]
  const finalStanding = [...league.members].sort((a, b) => (b.equity || 0) - (a.equity || 0))
  const finalRank = {}
  finalStanding.forEach((m, i) => { finalRank[m.id] = i + 1 })

  const earlySnap = snapshots[earlyTs] || {}
  const earlyOrder = Object.keys(earlySnap)
    .map(mid => ({ mid, equity: earlySnap[mid]?.equity ?? 50000 }))
    .sort((a, b) => b.equity - a.equity)
  const earlyRank = {}
  earlyOrder.forEach((e, i) => { earlyRank[e.mid] = i + 1 })

  let best = null
  for (const m of league.members) {
    const er = earlyRank[m.id]
    const fr = finalRank[m.id]
    if (!er || !fr) continue
    const climb = er - fr  // positive = climbed
    if (!best || climb > best.climb) {
      best = { memberId: m.id, name: m.name, climb, earlyRank: er, finalRank: fr }
    }
  }
  if (!best || best.climb < 1) return null
  return {
    ...best,
    detail: `Climbed from #${best.earlyRank} to #${best.finalRank} across the season.`,
  }
}

function computeOracle(league, selfName, selfState) {
  // Prefer state.weeklyForecasts when present and scored.
  if (selfState && Array.isArray(selfState.weeklyForecasts) && selfState.weeklyForecasts.length > 0) {
    const scored = selfState.weeklyForecasts.filter(f => f.correct != null)
    if (scored.length > 0) {
      const correct = scored.filter(f => f.correct).length
      const acc = correct / scored.length
      const selfMember = league.members.find(m => m.name === selfName)
      return {
        memberId: selfMember?.id || league.selfMemberId,
        name: selfName || 'You',
        accuracy: acc,
        detail: `${correct}/${scored.length} weekly forecasts correct (${(acc * 100).toFixed(0)}%).`,
      }
    }
  }
  // Fallback: conviction-vs-outcome from the local trade log. A trade is
  // "right" if its P&L is positive. Use the top 10 by absolute P&L as
  // high-conviction calls.
  const tradeLog = loadLeagueTradeLog(league.id)
  const trades = tradeLog.map(e => e.trade || e).filter(t => Number.isFinite(t.pnl))
  if (trades.length < 3) return null
  const ranked = [...trades].sort((a, b) => Math.abs(b.pnl) - Math.abs(a.pnl))
  const top = ranked.slice(0, Math.min(10, ranked.length))
  const correct = top.filter(t => (t.pnl || 0) > 0).length
  const acc = top.length > 0 ? correct / top.length : 0
  const selfMember = league.members.find(m => m.name === selfName)
  return {
    memberId: selfMember?.id || league.selfMemberId,
    name: selfName || 'You',
    accuracy: acc,
    detail: `${correct}/${top.length} of your top-conviction trades hit (${(acc * 100).toFixed(0)}%).`,
  }
}
