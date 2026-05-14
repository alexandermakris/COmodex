/**
 * leagueDigest.js — Friday-reveal weekly digest for a league.
 *
 * Trades a player makes during the week are appended to a per-league log
 * keyed by real timestamp. At Friday 5pm UK the digest screen unlocks, and
 * the week's biggest winner / loser / gutsiest position / per-member
 * headlines are rendered from real data.
 *
 * No backend — everything is localStorage. The hide-until-Friday mechanic
 * is enforced at render time by the consumer (LeagueReveal).
 *
 * Approximation: "Friday 5pm UK" is treated as Friday 17:00 UTC. The
 * BST/GMT one-hour drift across the year is ignored — society reveal
 * cadence is the point, not minute-accurate timezone math.
 */

import { getTheme } from './leagueThemes.js'

const WEEK_TRADES_PREFIX = 'commodex_league_week_trades__'
const WEEK_SNAPSHOTS_PREFIX = 'commodex_league_snapshots__'

// ─── Reveal time helpers ─────────────────────────────────────────────────────

// Most recent Friday 17:00 UTC at or before `now`. If `now` is Friday before
// 17:00, returns last Friday.
export function lastRevealTime(now = new Date()) {
  const result = new Date(now)
  result.setUTCHours(17, 0, 0, 0)
  const day = result.getUTCDay() // Sun=0..Sat=6
  // Walk back to the nearest Friday at-or-before 17:00 UTC.
  let daysBack = (day - 5 + 7) % 7
  if (day === 5 && now < result) daysBack = 7
  result.setUTCDate(result.getUTCDate() - daysBack)
  return result
}

export function nextRevealTime(now = new Date()) {
  const last = lastRevealTime(now)
  const next = new Date(last)
  next.setUTCDate(next.getUTCDate() + 7)
  return next
}

// ─── Trade-log persistence ───────────────────────────────────────────────────

export function appendLeagueTrade(leagueId, trade) {
  if (!leagueId || !trade) return
  const key = WEEK_TRADES_PREFIX + leagueId
  try {
    const existing = JSON.parse(localStorage.getItem(key) || '[]')
    existing.push({ trade, timestamp: Date.now() })
    const trimmed = existing.length > 500 ? existing.slice(-500) : existing
    localStorage.setItem(key, JSON.stringify(trimmed))
  } catch {}
}

export function loadLeagueTradeLog(leagueId) {
  if (!leagueId) return []
  try {
    return JSON.parse(localStorage.getItem(WEEK_TRADES_PREFIX + leagueId) || '[]')
  } catch { return [] }
}

// ─── Weekly snapshot persistence ─────────────────────────────────────────────

// Capture each member's current equity at the start of a week. Idempotent —
// only writes the slot if it doesn't exist yet.
export function captureWeeklySnapshot(league, weekStartTs) {
  if (!league?.id) return null
  const key = WEEK_SNAPSHOTS_PREFIX + league.id
  try {
    const existing = JSON.parse(localStorage.getItem(key) || '{}')
    const slot = String(weekStartTs)
    if (!existing[slot]) {
      const snapshot = {}
      for (const m of league.members || []) {
        snapshot[m.id] = { name: m.name, equity: m.equity, ts: Date.now() }
      }
      existing[slot] = snapshot
      localStorage.setItem(key, JSON.stringify(existing))
    }
    return existing[slot]
  } catch { return null }
}

export function loadWeeklySnapshot(leagueId, weekStartTs) {
  if (!leagueId) return null
  try {
    const all = JSON.parse(localStorage.getItem(WEEK_SNAPSHOTS_PREFIX + leagueId) || '{}')
    return all[String(weekStartTs)] || null
  } catch { return null }
}

// ─── Digest computation ──────────────────────────────────────────────────────

export function computeWeekDigest(league, options = {}) {
  if (!league) return null
  const now = options.now || new Date()
  const revealTs = options.revealTs || lastRevealTime(now).getTime()
  const weekStartTs = revealTs - 7 * 24 * 3600 * 1000
  const startSnapshot = loadWeeklySnapshot(league.id, weekStartTs) || {}
  const myName = options.selfName || null
  const myState = options.selfState || null

  const memberDigests = (league.members || []).map(m => {
    const startEquity = startSnapshot[m.id]?.equity ?? 50000
    const weekPnL = (m.equity || 0) - startEquity
    const weekPnLPct = startEquity > 0 ? (weekPnL / startEquity) * 100 : 0
    return {
      id: m.id,
      name: m.name,
      isMe: !!myName && m.name.toLowerCase() === myName.toLowerCase(),
      currentEquity: m.equity,
      startEquity,
      weekPnL,
      weekPnLPct,
      rankLabel: m.rankLabel,
    }
  })

  const sortedByPnL = [...memberDigests].sort((a, b) => b.weekPnL - a.weekPnL)
  const biggestWinner = sortedByPnL[0] || null
  const biggestLoser = sortedByPnL.length > 1
    ? sortedByPnL[sortedByPnL.length - 1]
    : null

  const gutsiest = computeGutsiest(myState, myName, memberDigests)

  const myTrades = loadLeagueTradeLog(league.id)
    .filter(e => e.timestamp >= weekStartTs && e.timestamp < revealTs)
  const myHeadline = buildLocalHeadline(myTrades)

  const memberHeadlines = memberDigests.map(m => ({
    ...m,
    headline: m.isMe && myHeadline ? myHeadline : buildEquityHeadline(m),
  }))

  const theme = getTheme(league.themeId || league.options?.themeId)
  return {
    weekStartTs,
    revealTs,
    league: {
      id: league.id,
      name: league.name,
      themeId: theme.id,
      themeName: theme.name,
      accent: theme.accent,
      glyph: theme.glyph,
    },
    biggestWinner,
    biggestLoser,
    gutsiest,
    members: memberHeadlines,
    myTradeCount: myTrades.length,
  }
}

function computeGutsiest(myState, myName, memberDigests) {
  // The local player is the only member whose open positions we can inspect.
  // For everyone else, we fall back to "wildest weekly equity swing" as a proxy.
  if (myState && Array.isArray(myState.positions) && myState.positions.length > 0) {
    const cash = Number(myState.cash) || 50000
    const positionValue = (myState.positions || []).reduce((s, p) => {
      const px = myState.prices?.[p.commodityId] ?? p.entryPrice ?? 0
      const qty = p.quantity ?? p.qty ?? 0
      return s + Math.abs(px * qty)
    }, 0)
    const equity = cash + positionValue
    const largestPos = myState.positions.reduce((max, p) => {
      const size = Math.abs(p.notional || (p.entryPrice * (p.quantity || p.qty || 0))) || 0
      return size > (max?.size || 0) ? { pos: p, size } : max
    }, null)
    if (largestPos && equity > 0) {
      const ratio = largestPos.size / equity
      return {
        name: myName || 'You',
        commodityId: largestPos.pos.commodityId
          || `${largestPos.pos.legA || ''}/${largestPos.pos.legB || ''}`,
        bookRatio: ratio,
        positionSize: largestPos.size,
        isProxy: false,
      }
    }
  }
  const wildest = [...memberDigests].sort(
    (a, b) => Math.abs(b.weekPnLPct) - Math.abs(a.weekPnLPct)
  )[0]
  if (wildest) {
    return {
      name: wildest.name,
      bookRatio: null,
      weekPnLPct: wildest.weekPnLPct,
      isProxy: true,
    }
  }
  return null
}

function buildLocalHeadline(weeklyTrades) {
  if (!weeklyTrades || weeklyTrades.length === 0) return null
  const sorted = [...weeklyTrades].sort(
    (a, b) => Math.abs(b.trade.pnl || 0) - Math.abs(a.trade.pnl || 0)
  )
  const top = sorted[0].trade
  const pnl = top.pnl || 0
  const symbol = top.commodityId || top.legA || 'a position'
  const dir = top.direction === 'short' || top.direction === 'sell' ? 'short' : 'long'
  const n = weeklyTrades.length
  if (pnl > 100) return `Took ${symbol} ${dir} for +$${Math.round(pnl).toLocaleString('en-US')} (${n} trade${n === 1 ? '' : 's'} this week).`
  if (pnl < -100) return `Caught -$${Math.abs(Math.round(pnl)).toLocaleString('en-US')} on ${symbol} (${n} trade${n === 1 ? '' : 's'} this week).`
  return `Closed ${n} trade${n === 1 ? '' : 's'} this week, near flat.`
}

function buildEquityHeadline(member) {
  const pct = member.weekPnLPct
  if (!Number.isFinite(pct)) return 'No score on record yet.'
  if (Math.abs(pct) < 0.3) return 'Quiet week — held the line.'
  if (pct > 5) return `Ran up +${pct.toFixed(1)}% — top week of the season.`
  if (pct > 2) return `Steadily compounded +${pct.toFixed(1)}%.`
  if (pct > 0) return `Eked out +${pct.toFixed(1)}%.`
  if (pct < -5) return `Took ${pct.toFixed(1)}% on the chin.`
  if (pct < -2) return `Gave back ${pct.toFixed(1)}%.`
  return `Slipped ${pct.toFixed(1)}%.`
}
