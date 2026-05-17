/**
 * powerRankings.js — Sunday auto-commentary for a league.
 *
 * Generates a ~200-word FT-style Power Rankings post:
 *   - top 3 movers (by week P&L)
 *   - biggest blow-up
 *   - trade of the week (best single closed P&L from the local trade log)
 *   - role MVPs assigned from local trade pattern
 *   - one headline per member
 *
 * Voice: clipped, slightly sardonic, never corporate. The engine is
 * deterministic per (league, week) — the seed is the reveal timestamp so
 * regenerating the same week yields the same headlines.
 *
 * Only the local player's trade log is available (no backend), so
 * trade-of-the-week and role-MVP attribution prefer the local player when
 * they have data and fall back to equity-swing inference otherwise.
 */

import { loadWeeklySnapshot, loadLeagueTradeLog } from './leagueDigest.js'
import { COMMODITIES } from './commodities.js'

const POWER_RANKINGS_PREFIX = 'commodex_league_power_rankings__'

// ─── Reveal timing ──────────────────────────────────────────────────────────
// Sunday 19:00 UTC. We treat "Sunday 7pm UK" as 19:00 UTC for the same reason
// leagueDigest treats Friday 5pm UK as 17:00 UTC — society cadence, not minute
// accuracy across BST/GMT.

export function lastSundayPowerTime(now = new Date()) {
  const result = new Date(now)
  result.setUTCHours(19, 0, 0, 0)
  const day = result.getUTCDay() // Sun=0..Sat=6
  let daysBack = day === 0 ? 0 : day
  if (day === 0 && now < result) daysBack = 7
  result.setUTCDate(result.getUTCDate() - daysBack)
  return result
}

export function nextSundayPowerTime(now = new Date()) {
  const last = lastSundayPowerTime(now)
  const next = new Date(last)
  next.setUTCDate(next.getUTCDate() + 7)
  return next
}

// ─── Persistence ────────────────────────────────────────────────────────────

function key(leagueId) { return POWER_RANKINGS_PREFIX + leagueId }

export function loadPowerRankings(leagueId) {
  if (!leagueId) return {}
  try {
    return JSON.parse(localStorage.getItem(key(leagueId)) || '{}')
  } catch { return {} }
}

export function savePowerRanking(leagueId, weekTs, ranking) {
  if (!leagueId) return
  try {
    const all = loadPowerRankings(leagueId)
    all[String(weekTs)] = ranking
    localStorage.setItem(key(leagueId), JSON.stringify(all))
  } catch (e) {
    console.warn('savePowerRanking failed', e)
  }
}

// ─── Headline pools (varied so weeks don't all read the same) ───────────────

const TOP_MOVER_HEDS = [
  '{name} ran it up. {pct} on the week — top of the table.',
  'A clean {pct} for {name}. The desk is taking notice.',
  '{name} put the league on notice with a {pct} week.',
  '{name} finishes the week up {pct} — the gap is opening.',
]

const SECOND_HEDS = [
  '{name} stayed close, banking {pct} in support.',
  'Right behind, {name} grinds out {pct}.',
  '{name} added {pct} — solid, unflashy, dangerous.',
]

const THIRD_HEDS = [
  '{name} kept the pressure on with {pct}.',
  '{name} rounds out the top three: {pct} in the week.',
  '{name} held station, +{pct}.',
]

const BLOW_UP_HEDS = [
  '{name} caught the worst of it — {pct} on the week and a long conversation with the risk desk.',
  '{name}\'s book came apart: {pct}. Brave; the rest of the league is wondering if "brave" is the right word.',
  '{name} took {pct} on the chin. Recovery starts Monday.',
  '{name} blew up at {pct}. Some weeks the market just decides.',
]

const FLAT_BLURBS = [
  'Held the line — {pct} on the week.',
  'A quiet week. {pct} when the dust settled.',
  'Stayed near flat, finishing {pct}.',
]

const SARDONIC_BLURBS = [
  'A week to forget, dressed up as a learning experience: {pct}.',
  'Risk parameters tested; risk parameters held. {pct}.',
  'Eked out {pct} — or, depending on framing, only lost {pctAbs}.',
]

// ─── Role MVP definitions ───────────────────────────────────────────────────

const ROLE_DEFS = [
  { id: 'oil_guy', name: 'Oil Guy', test: (st) => st.energyShare > 0.5 && st.tradeCount >= 2 },
  { id: 'metals_nerd', name: 'Metals Nerd', test: (st) => st.metalsShare > 0.5 && st.tradeCount >= 2 },
  { id: 'macro_witch', name: 'Macro Witch', test: (st) => st.commodityDiversity >= 3 && st.tradeCount >= 4 },
  { id: 'contrarian', name: 'Contrarian', test: (st) => st.shortShare >= 0.6 && st.tradeCount >= 2 },
  { id: 'sniper', name: 'Sniper', test: (st) => st.tradeCount <= 3 && st.totalPnl > 0 && st.winRate >= 0.66 },
  { id: 'scalper', name: 'Scalper', test: (st) => st.tradeCount >= 6 },
]

const CATEGORY_OF_COMMODITY = {}
for (const c of Object.values(COMMODITIES || {})) {
  if (!c?.id) continue
  CATEGORY_OF_COMMODITY[c.id] = c.category || null
}
// Fallback explicit mapping in case COMMODITIES export shape changes
const ENERGY_FALLBACK = new Set(['CRUDE', 'NATGAS', 'GASOLINE', 'HEATING_OIL', 'BRENT', 'WTI'])
const METALS_FALLBACK = new Set(['GOLD', 'COPPER', 'SILVER', 'PLATINUM', 'PALLADIUM', 'IRON_ORE', 'ALUMINIUM', 'NICKEL'])

function categoryOf(commodityId) {
  if (CATEGORY_OF_COMMODITY[commodityId]) return CATEGORY_OF_COMMODITY[commodityId]
  if (ENERGY_FALLBACK.has(commodityId)) return 'energy'
  if (METALS_FALLBACK.has(commodityId)) return 'metals'
  return 'other'
}

// ─── Deterministic per-week RNG ─────────────────────────────────────────────

function seededRng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
}

function hashStr(str) {
  let h = 2166136261 >>> 0
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h >>> 0
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)]
}

function fmtPct(pct) {
  if (!Number.isFinite(pct)) return '—'
  const sign = pct >= 0 ? '+' : ''
  return `${sign}${pct.toFixed(1)}%`
}

function fmtPctAbs(pct) {
  return `${Math.abs(pct).toFixed(1)}%`
}

// ─── Local trade analysis ───────────────────────────────────────────────────

function analyseLocalTrades(trades) {
  const out = {
    tradeCount: trades.length,
    totalPnl: 0,
    wins: 0,
    losses: 0,
    energyShare: 0,
    metalsShare: 0,
    commodityDiversity: 0,
    shortShare: 0,
    bestTrade: null,
    worstTrade: null,
  }
  if (trades.length === 0) return out

  const commodityCounts = {}
  let energyTrades = 0
  let metalsTrades = 0
  let shortTrades = 0

  for (const entry of trades) {
    const trade = entry.trade || entry
    const pnl = trade.pnl || 0
    out.totalPnl += pnl
    if (pnl > 0) out.wins++
    else if (pnl < 0) out.losses++
    if (!out.bestTrade || pnl > (out.bestTrade.pnl || -Infinity)) out.bestTrade = trade
    if (!out.worstTrade || pnl < (out.worstTrade.pnl || Infinity)) out.worstTrade = trade

    const cid = trade.commodityId || trade.legA || ''
    if (cid) {
      commodityCounts[cid] = (commodityCounts[cid] || 0) + 1
      const cat = categoryOf(cid)
      if (cat === 'energy') energyTrades++
      if (cat === 'metals') metalsTrades++
    }
    if (trade.direction === 'short') shortTrades++
  }

  out.energyShare = energyTrades / trades.length
  out.metalsShare = metalsTrades / trades.length
  out.commodityDiversity = Object.keys(commodityCounts).length
  out.shortShare = shortTrades / trades.length
  out.winRate = (out.wins + out.losses) > 0 ? out.wins / (out.wins + out.losses) : 0
  return out
}

function detectRole(stats) {
  for (const def of ROLE_DEFS) {
    if (def.test(stats)) return def
  }
  return null
}

// ─── Headline per member ────────────────────────────────────────────────────

function headlineFor(member, rng) {
  const pct = member.weekPnLPct
  if (!Number.isFinite(pct)) return 'No score on the board this week.'
  if (Math.abs(pct) < 0.3) {
    return pick(rng, FLAT_BLURBS).replace('{pct}', fmtPct(pct))
  }
  if (pct < -1.5) {
    return pick(rng, SARDONIC_BLURBS)
      .replace('{pct}', fmtPct(pct))
      .replace('{pctAbs}', fmtPctAbs(pct))
  }
  if (pct > 3) return `Ran it up — ${fmtPct(pct)} on the week. Read whatever you want into that.`
  if (pct > 0) return `A workmanlike ${fmtPct(pct)} for ${member.name}.`
  return `Gave back ${fmtPctAbs(pct)} — the kind of week traders bury.`
}

// ─── Core generator ─────────────────────────────────────────────────────────

export function generatePowerRankings(league, options = {}) {
  if (!league) return null
  const now = options.now || new Date()
  const revealTs = options.revealTs || lastSundayPowerTime(now).getTime()
  const weekStartTs = revealTs - 7 * 24 * 3600 * 1000
  const selfName = options.selfName || null

  const startSnapshot = loadWeeklySnapshot(league.id, weekStartTs) || {}

  const memberDigests = (league.members || []).map(m => {
    const startEquity = startSnapshot[m.id]?.equity ?? m.equity ?? 50000
    const weekPnL = (m.equity || 0) - startEquity
    const weekPnLPct = startEquity > 0 ? (weekPnL / startEquity) * 100 : 0
    return {
      id: m.id,
      name: m.name,
      isMe: !!selfName && m.name.toLowerCase() === selfName.toLowerCase(),
      startEquity,
      currentEquity: m.equity,
      weekPnL,
      weekPnLPct,
    }
  })

  if (memberDigests.length === 0) return null

  const trades = loadLeagueTradeLog(league.id)
    .filter(e => e.timestamp >= weekStartTs && e.timestamp < revealTs)
  const localStats = analyseLocalTrades(trades)
  const localRole = detectRole(localStats)

  const sortedByPnL = [...memberDigests].sort((a, b) => b.weekPnL - a.weekPnL)
  const top3 = sortedByPnL.slice(0, 3)
  const blowUp = sortedByPnL.length > 0 ? sortedByPnL[sortedByPnL.length - 1] : null

  // Trade of the week: prefer the local player's best trade if it eclipses
  // every other member's full-week P&L.
  let tradeOfWeek = null
  if (localStats.bestTrade && Math.abs(localStats.bestTrade.pnl) > 0) {
    const best = localStats.bestTrade
    const dominates = memberDigests.every(m => m.isMe || Math.abs(m.weekPnL) <= Math.abs(best.pnl))
    if (dominates) {
      const dir = best.direction === 'short' ? 'short' : 'long'
      tradeOfWeek = {
        player: selfName || 'You',
        commodityId: best.commodityId || best.legA || 'a position',
        direction: dir,
        pnl: best.pnl,
        attributed: true,
      }
    }
  }
  if (!tradeOfWeek && top3[0]) {
    // Fall back to "the biggest equity swing of the week" — honest about the proxy.
    tradeOfWeek = {
      player: top3[0].name,
      commodityId: null,
      direction: null,
      pnl: top3[0].weekPnL,
      attributed: false,
    }
  }

  const rng = seededRng(hashStr(`${league.id}::${revealTs}`))

  const intro = pick(rng, [
    `Week ending ${formatDate(revealTs)}. Five days, one tape, ${league.members.length} books.`,
    `The week is done. Ranks shuffle, egos bruise, the league moves on.`,
    `Another week on the screens. Some made money, some made excuses.`,
  ])

  const topLine = top3[0]
    ? pick(rng, TOP_MOVER_HEDS).replace('{name}', top3[0].name).replace('{pct}', fmtPct(top3[0].weekPnLPct))
    : 'No one cleared the bar this week.'

  const secondLine = top3[1]
    ? pick(rng, SECOND_HEDS).replace('{name}', top3[1].name).replace('{pct}', fmtPct(top3[1].weekPnLPct))
    : ''

  const thirdLine = top3[2]
    ? pick(rng, THIRD_HEDS).replace('{name}', top3[2].name).replace('{pct}', fmtPctAbs(top3[2].weekPnLPct))
    : ''

  const blowUpLine = (blowUp && blowUp.weekPnLPct < -0.5 && blowUp !== top3[0])
    ? pick(rng, BLOW_UP_HEDS).replace('{name}', blowUp.name).replace('{pct}', fmtPct(blowUp.weekPnLPct))
    : ''

  let tradeLine = ''
  if (tradeOfWeek && tradeOfWeek.attributed) {
    const sym = tradeOfWeek.commodityId
    const dir = tradeOfWeek.direction
    const verb = tradeOfWeek.pnl >= 0 ? 'banked' : 'caught'
    const amount = `${tradeOfWeek.pnl >= 0 ? '+' : '−'}$${Math.abs(Math.round(tradeOfWeek.pnl)).toLocaleString('en-US')}`
    tradeLine = `Trade of the week: ${tradeOfWeek.player} ${verb} ${amount} ${dir}ing ${sym}.`
  } else if (tradeOfWeek) {
    tradeLine = `Trade of the week is implied — ${tradeOfWeek.player}'s book moved hardest, but only they know the trade.`
  }

  const roleLine = localRole
    ? `Role of the week — ${selfName || 'You'} is playing ${localRole.name} this season; ${localStats.tradeCount} trade${localStats.tradeCount === 1 ? '' : 's'} this week tell the story.`
    : (localStats.tradeCount === 0
        ? 'You did not place a trade this week. The market thanks you.'
        : `Your shape this week: ${localStats.tradeCount} trade${localStats.tradeCount === 1 ? '' : 's'}, ${(localStats.winRate * 100).toFixed(0)}% win rate. Role hasn't crystallised yet.`)

  const memberLines = memberDigests.map(m => ({
    id: m.id,
    name: m.name,
    isMe: m.isMe,
    weekPnL: m.weekPnL,
    weekPnLPct: m.weekPnLPct,
    headline: headlineFor(m, rng),
  }))

  const bodyParts = [intro, topLine, secondLine, thirdLine, blowUpLine, tradeLine, roleLine].filter(Boolean)
  const body = bodyParts.join(' ')

  const ranking = {
    weekStartTs,
    revealTs,
    body,
    intro,
    top3: top3.map(m => ({ id: m.id, name: m.name, weekPnLPct: m.weekPnLPct, weekPnL: m.weekPnL })),
    blowUp: blowUp ? { id: blowUp.id, name: blowUp.name, weekPnLPct: blowUp.weekPnLPct, weekPnL: blowUp.weekPnL } : null,
    tradeOfWeek,
    role: localRole ? { ...localRole, player: selfName || 'You', stats: localStats } : null,
    members: memberLines,
    league: {
      id: league.id,
      name: league.name,
      themeId: league.themeId || league.options?.themeId,
    },
  }

  savePowerRanking(league.id, revealTs, ranking)
  return ranking
}

function formatDate(ts) {
  return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
