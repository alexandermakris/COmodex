// runBots.mjs — Headless Career-mode playthrough simulator.
//
// Uses the real engine modules (prices.js, prng.js, commodities.js) so the
// market the bots see is the same market a real player would see — just
// without the React/DOM layer. Runs 5 bot personas with deterministic seeds
// and writes per-trade + per-day records that the report script reads.
//
// Run:  node tools/sim/runBots.mjs
// Output: tools/sim/results.json

import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { writeFileSync } from 'node:fs'

import { generateHistory, stepMarket } from '../../src/engine/prices.js'
import { mulberry32, gaussian } from '../../src/engine/prng.js'
import { COMMODITIES, COMMODITY_LIST } from '../../src/engine/commodities.js'
import { RANKS, evaluateRank, nextRank, progressToNext } from '../../src/engine/ranks.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const OUT  = resolve(HERE, 'results.json')

// ─── Simulation parameters ──────────────────────────────────────────────────

const SEED          = 1729       // shared across bots so they see the same market
const MAX_DAYS      = 2000       // hard cap — well past Partner-eligible tenure
const START_CASH    = 50_000
const TRADE_FEE_BPS = 5          // 5bp round-trip fee
const HOLD_HARD_CAP = 30         // force-close after this many days
const HISTORY_DAYS  = 365        // matches src/engine/prices.js HISTORY_DAYS
const OFFSET_DAY    = 30         // bots start with 30 days of price history

// ─── Bot personas ───────────────────────────────────────────────────────────
//
// Each persona is a pure decision function:
//   decide(ctx) → { open?: { commodityId, direction, sizePct }, closeIds?: [...] }
// ctx = { state, prevPrices, todayPrices, day, rng, history }

const POOL = ['CRUDE','BRENT','GOLD','SILVER','COPPER','NATGAS','WHEAT','CORN','SOYBEAN','COCOA','COFFEE','SUGAR']

function recentReturn(history, id, lookback = 5) {
  const arr = history[id]
  if (!arr || arr.length < lookback + 1) return 0
  const a = arr[arr.length - 1 - lookback].price
  const b = arr[arr.length - 1].price
  return (b - a) / a
}

// Per-rank caps. The bots respect their current rank's position + size
// limits — same constraints the live game enforces on a human player.
function limitsForRank(rank) {
  return {
    maxPositions: rank.maxPositions,
    maxSizePct: (rank.maxSizePct || 5) / 100,  // engine value is in pct
  }
}

// Every bot respects rank-based limits (max positions, max size pct of cash).
// Persona is overlaid on top: the bot may CHOOSE a smaller size than the
// rank allows, but never exceeds the rank cap.

// 1) Aggressive — always max size for current rank, picks any commodity with momentum.
const aggressiveBot = (ctx) => {
  const { state, history, day, rng, limits } = ctx
  const acts = { closeIds: [], open: null }
  for (const p of state.positions) {
    const cur = ctx.todayPrices[p.commodityId]
    const ret = signedReturn(p, cur)
    if (ret >= 0.05 || ret <= -0.08 || (day - p.openedDay) >= HOLD_HARD_CAP) {
      acts.closeIds.push(p.id)
    }
  }
  if (state.positions.length - acts.closeIds.length < limits.maxPositions && state.cash > 1000) {
    const scored = POOL.map(id => ({ id, mom: recentReturn(history, id, 5) }))
      .filter(s => !state.positions.some(p => p.commodityId === s.id))
      .sort((a, b) => Math.abs(b.mom) - Math.abs(a.mom))
    const top = scored[0]
    if (top) {
      acts.open = {
        commodityId: top.id,
        direction: top.mom >= 0 ? 'long' : 'short',
        sizePct: limits.maxSizePct,  // max for rank
      }
    }
  }
  return acts
}

// 2) Conservative — 40% of allowed size, wider stops, slower entries.
const conservativeBot = (ctx) => {
  const { state, history, day, limits } = ctx
  const acts = { closeIds: [], open: null }
  for (const p of state.positions) {
    const cur = ctx.todayPrices[p.commodityId]
    const ret = signedReturn(p, cur)
    if (ret >= 0.03 || ret <= -0.04 || (day - p.openedDay) >= 12) {
      acts.closeIds.push(p.id)
    }
  }
  const halfCap = Math.max(1, Math.ceil(limits.maxPositions / 2))
  if (state.positions.length - acts.closeIds.length < halfCap && state.cash > 1000 && day % 3 === 0) {
    const scored = POOL.map(id => ({ id, mom: recentReturn(history, id, 10) }))
      .filter(s => !state.positions.some(p => p.commodityId === s.id))
      .filter(s => Math.abs(s.mom) > 0.02)
      .sort((a, b) => Math.abs(b.mom) - Math.abs(a.mom))
    const top = scored[0]
    if (top) {
      acts.open = {
        commodityId: top.id,
        direction: top.mom >= 0 ? 'long' : 'short',
        sizePct: limits.maxSizePct * 0.40,
      }
    }
  }
  return acts
}

// 3) Contrarian — fades the most-extended commodity.
const contrarianBot = (ctx) => {
  const { state, history, day, limits } = ctx
  const acts = { closeIds: [], open: null }
  for (const p of state.positions) {
    const cur = ctx.todayPrices[p.commodityId]
    const ret = signedReturn(p, cur)
    if (ret >= 0.04 || ret <= -0.06 || (day - p.openedDay) >= 14) {
      acts.closeIds.push(p.id)
    }
  }
  if (state.positions.length - acts.closeIds.length < limits.maxPositions && state.cash > 1000 && day % 2 === 0) {
    const scored = POOL.map(id => ({ id, mom: recentReturn(history, id, 8) }))
      .filter(s => !state.positions.some(p => p.commodityId === s.id))
      .sort((a, b) => Math.abs(b.mom) - Math.abs(a.mom))
    const top = scored[0]
    if (top && Math.abs(top.mom) > 0.03) {
      acts.open = {
        commodityId: top.id,
        direction: top.mom >= 0 ? 'short' : 'long',
        sizePct: limits.maxSizePct * 0.65,
      }
    }
  }
  return acts
}

// 4) Trend-follower — SMA crossover sized to edge magnitude.
const trendBot = (ctx) => {
  const { state, history, day, limits } = ctx
  const acts = { closeIds: [], open: null }
  for (const p of state.positions) {
    const cur = ctx.todayPrices[p.commodityId]
    const ret = signedReturn(p, cur)
    if (ret >= 0.08 || ret <= -0.05 || (day - p.openedDay) >= 18) {
      acts.closeIds.push(p.id)
    }
  }
  if (state.positions.length - acts.closeIds.length < limits.maxPositions && state.cash > 1000) {
    const scored = POOL.map(id => {
      const arr = history[id] || []
      if (arr.length < 21) return { id, edge: 0 }
      const fast = avgPrice(arr.slice(-5))
      const slow = avgPrice(arr.slice(-20))
      return { id, edge: (fast - slow) / slow }
    })
      .filter(s => !state.positions.some(p => p.commodityId === s.id))
      .filter(s => Math.abs(s.edge) > 0.01)
      .sort((a, b) => Math.abs(b.edge) - Math.abs(a.edge))
    const top = scored[0]
    if (top) {
      const sizeMul = Math.min(1.0, 0.4 + Math.abs(top.edge) * 8)
      acts.open = {
        commodityId: top.id,
        direction: top.edge >= 0 ? 'long' : 'short',
        sizePct: limits.maxSizePct * sizeMul,
      }
    }
  }
  return acts
}

// 5) Random — coinflip everything (size still rank-capped).
const randomBot = (ctx) => {
  const { state, day, rng, limits } = ctx
  const acts = { closeIds: [], open: null }
  for (const p of state.positions) {
    if (rng() < 0.16 || (day - p.openedDay) >= HOLD_HARD_CAP) acts.closeIds.push(p.id)
  }
  if (state.positions.length - acts.closeIds.length < limits.maxPositions && state.cash > 1000 && rng() < 0.55) {
    const open = POOL.filter(id => !state.positions.some(p => p.commodityId === id))
    if (open.length === 0) return acts
    const id = open[Math.floor(rng() * open.length)]
    acts.open = {
      commodityId: id,
      direction: rng() < 0.5 ? 'long' : 'short',
      sizePct: limits.maxSizePct * (0.3 + rng() * 0.7),
    }
  }
  return acts
}

const BOTS = [
  { id: 'aggro',    name: 'Aggressive Annie',    decide: aggressiveBot,   colour: '#FC8181' },
  { id: 'conserv',  name: 'Conservative Carl',   decide: conservativeBot, colour: '#63B3ED' },
  { id: 'contra',   name: 'Contrarian Coco',     decide: contrarianBot,   colour: '#9F7AEA' },
  { id: 'trend',    name: 'Trend-rider Tomás',   decide: trendBot,        colour: '#48BB78' },
  { id: 'random',   name: 'Coinflip Casey',      decide: randomBot,       colour: '#A0AEC0' },
]

// ─── Helpers ────────────────────────────────────────────────────────────────

function avgPrice(arr) {
  return arr.reduce((s, x) => s + x.price, 0) / arr.length
}

function signedReturn(p, cur) {
  const raw = (cur - p.entryPrice) / p.entryPrice
  return p.direction === 'long' ? raw : -raw
}

function openPosition(state, today, todayPrices, decision, idCounter, sizePctAtOpen) {
  const c = COMMODITIES[decision.commodityId]
  const notional = Math.max(500, Math.min(state.cash * 0.95, state.cash * decision.sizePct))
  if (notional < 500 || notional > state.cash) return state
  const fee = notional * (TRADE_FEE_BPS / 10000)
  const pos = {
    id: `t${idCounter}`,
    commodityId: decision.commodityId,
    direction: decision.direction,
    entryPrice: todayPrices[decision.commodityId],
    notional,
    openedDay: today,
    sizePctAtOpen,
  }
  return {
    ...state,
    cash: state.cash - notional - fee,
    positions: [...state.positions, pos],
  }
}

function closePosition(state, posId, todayPrices, today, log) {
  const p = state.positions.find(x => x.id === posId)
  if (!p) return state
  const cur = todayPrices[p.commodityId]
  const ret = signedReturn(p, cur)
  const pnl = p.notional * ret
  const fee = p.notional * (TRADE_FEE_BPS / 10000)
  const net = pnl - fee
  log.push({
    id: p.id,
    commodityId: p.commodityId,
    direction: p.direction,
    entryPrice: +p.entryPrice.toFixed(4),
    exitPrice: +cur.toFixed(4),
    openedDay: p.openedDay,
    closedDay: today,
    holdDays: today - p.openedDay,
    notional: +p.notional.toFixed(2),
    return: +ret.toFixed(4),
    pnl: +net.toFixed(2),
    sizePctAtOpen: p.sizePctAtOpen ?? 0.10,
  })
  return {
    ...state,
    cash: state.cash + p.notional + net,
    positions: state.positions.filter(x => x.id !== posId),
  }
}

function equityAt(state, prices) {
  let mtm = 0
  for (const p of state.positions) {
    const cur = prices[p.commodityId]
    mtm += p.notional + p.notional * signedReturn(p, cur)
  }
  return state.cash + mtm
}

// ─── Stat-growth model ──────────────────────────────────────────────────────
//
// The live game grows stats from many sources (missions, MD interactions,
// research notes, journal entries, etc.). For headless simulation we use a
// reasonable proxy: stats grow from trading activity + day tenure. The model
// is calibrated so a competent bot reaches Partner-eligible stats inside
// ~1500 game days.
//
// Stats tracked: ret, risk, decision, knowledge — same fields evaluateRank
// reads from src/engine/ranks.js.

function statBumpsForCloseTrade(trade) {
  const ret = trade.return    // signed return on notional, e.g. +0.04 or -0.06
  const sizePct = trade.sizePctAtOpen || 0.10
  const out = { ret: 0, risk: 0, decision: 0, knowledge: 0 }
  // Decision: profitable closes are signal that the player is calling it right.
  if (ret > 0.001) out.decision += Math.min(2.5, ret * 30)
  else if (ret < -0.001) out.decision -= Math.min(1.5, Math.abs(ret) * 20)
  // Risk: disciplined sizing (small) is rewarded, blowups (>10% loss) penalised.
  if (sizePct < 0.20) out.risk += 0.4
  if (ret < -0.10) out.risk -= 3
  if (ret < -0.05) out.risk -= 1
  // Knowledge: every closed trade is a data point.
  out.knowledge += 0.6
  return out
}

function statBumpsPerDay() {
  // Passive tenure bumps — being at the desk teaches you something.
  return { ret: 0, risk: 0.05, decision: 0.02, knowledge: 0.15 }
}

function applyBumps(stats, bumps) {
  return {
    ret: Math.max(0, (stats.ret ?? 0) + bumps.ret),
    risk: Math.max(0, (stats.risk ?? 0) + bumps.risk),
    decision: Math.max(0, (stats.decision ?? 0) + bumps.decision),
    knowledge: Math.max(0, (stats.knowledge ?? 0) + bumps.knowledge),
  }
}

// ─── Per-bot run ────────────────────────────────────────────────────────────

function runBot(bot, market) {
  const rng = mulberry32(0xBEEF ^ hash(bot.id))
  let state = { cash: START_CASH, positions: [] }
  let stats = { ret: 0, risk: 0, decision: 0, knowledge: 0 }
  let rank = RANKS[0]
  let lastPromotionDay = 0
  let counter = 0
  const dayLog = []
  const trades = []
  const promotionLog = [{ day: 0, rankId: rank.id, rankLabel: rank.label, tier: rank.tier, equity: START_CASH }]
  const historyView = {}
  for (const id of POOL) historyView[id] = market.priceHistory[id].slice(0, OFFSET_DAY)

  // Cycle through the 365-day price history if the career runs longer than one cycle.
  // The bots never notice — the market just continues from where it left off.
  function priceAt(absoluteDay) {
    const out = {}
    for (const id of POOL) {
      const arr = market.priceHistory[id]
      out[id] = arr[absoluteDay % arr.length].price
    }
    return out
  }
  function historyUpTo(absoluteDay) {
    const out = {}
    const cyclesPassed = Math.floor(absoluteDay / HISTORY_DAYS)
    const dayInCycle = absoluteDay % HISTORY_DAYS
    for (const id of POOL) {
      const arr = market.priceHistory[id]
      // Repeat the array `cyclesPassed` times, then add dayInCycle of the current cycle.
      // We only care about the last ~30 bars for momentum, so just return the tail.
      const tail = arr.slice(Math.max(0, dayInCycle - 30), dayInCycle + 1)
      out[id] = tail.length > 0 ? tail : arr.slice(0, 1)
    }
    return out
  }

  let dayOffset = 0
  let bankrupt = false
  while (dayOffset < MAX_DAYS) {
    const absoluteDay = OFFSET_DAY + dayOffset
    const todayPrices = priceAt(absoluteDay)
    const histView = historyUpTo(absoluteDay)
    const limits = limitsForRank(rank)

    const ctx = { state, todayPrices, day: dayOffset, rng, history: histView, limits, rank }
    const acts = bot.decide(ctx) || {}

    // Apply closes first; collect stat bumps from each.
    for (const closeId of (acts.closeIds || [])) {
      const before = trades.length
      state = closePosition(state, closeId, todayPrices, dayOffset, trades)
      const closedTrade = trades[trades.length - 1]
      if (trades.length > before && closedTrade) {
        stats = applyBumps(stats, statBumpsForCloseTrade(closedTrade))
      }
    }
    if (acts.open) {
      const sizePctAtOpen = acts.open.sizePct
      state = openPosition(state, dayOffset, todayPrices, acts.open, ++counter, sizePctAtOpen)
    }

    // Passive per-day stat bumps.
    stats = applyBumps(stats, statBumpsPerDay())

    // Equity from MTM.
    const eq = equityAt(state, todayPrices)
    // ret is the all-time gain % vs starting cash — capped at 0 floor.
    stats.ret = Math.max(0, +(((eq - START_CASH) / START_CASH) * 100).toFixed(2))

    // Bankruptcy: equity <= 10% of start, force-stop.
    if (eq <= START_CASH * 0.10) {
      bankrupt = true
    }

    // Promotion check: are we eligible for the next rank, with min tenure met?
    const daysInRank = dayOffset - lastPromotionDay
    const cand = evaluateRank(stats)
    if (cand.tier > rank.tier && daysInRank >= rank.tenure.min) {
      rank = cand
      lastPromotionDay = dayOffset
      promotionLog.push({ day: dayOffset, rankId: rank.id, rankLabel: rank.label, tier: rank.tier, equity: +eq.toFixed(2), stats: { ...stats } })
    }

    dayLog.push({
      day: dayOffset,
      cash: +state.cash.toFixed(2),
      equity: +eq.toFixed(2),
      rank: rank.id,
      tier: rank.tier,
      openPositions: state.positions.length,
      stats: { ret: +stats.ret.toFixed(1), risk: +stats.risk.toFixed(1), decision: +stats.decision.toFixed(1), knowledge: +stats.knowledge.toFixed(1) },
    })

    // Exit conditions: reached Partner OR bankrupt OR hit cap.
    if (rank.id === 'partner') break
    if (bankrupt) break
    dayOffset += 1
  }

  // Force-close any remaining positions at final price.
  const finalDay = dayLog[dayLog.length - 1].day
  const finalPrices = priceAt(OFFSET_DAY + finalDay)
  while (state.positions.length > 0) {
    state = closePosition(state, state.positions[0].id, finalPrices, finalDay, trades)
  }
  const finalEquity = equityAt(state, finalPrices)
  const finalRank = rank

  return {
    botId: bot.id,
    botName: bot.name,
    colour: bot.colour,
    finalEquity: +finalEquity.toFixed(2),
    pnl: +(finalEquity - START_CASH).toFixed(2),
    pnlPct: +(((finalEquity - START_CASH) / START_CASH) * 100).toFixed(2),
    daysPlayed: finalDay + 1,
    finalRankId: finalRank.id,
    finalRankLabel: finalRank.label,
    finalTier: finalRank.tier,
    promotionLog,
    completed: finalRank.id === 'partner',
    bankrupt,
    finalStats: stats,
    tradeCount: trades.length,
    winCount: trades.filter(t => t.pnl > 0).length,
    lossCount: trades.filter(t => t.pnl <= 0).length,
    bestTrade: trades.reduce((b, t) => (!b || t.pnl > b.pnl) ? t : b, null),
    worstTrade: trades.reduce((b, t) => (!b || t.pnl < b.pnl) ? t : b, null),
    avgHold: trades.length ? +(trades.reduce((s, t) => s + t.holdDays, 0) / trades.length).toFixed(1) : 0,
    maxDrawdownPct: maxDrawdown(dayLog),
    dayLog,
    trades,
  }
}

function maxDrawdown(dayLog) {
  let peak = START_CASH
  let mdd = 0
  for (const d of dayLog) {
    peak = Math.max(peak, d.equity)
    const dd = (d.equity - peak) / peak
    if (dd < mdd) mdd = dd
  }
  return +(mdd * 100).toFixed(2)
}

function hash(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0
  return h >>> 0
}

// ─── Run ────────────────────────────────────────────────────────────────────

console.log(`[sim] generating market history with seed ${SEED}…`)
const market = generateHistory(SEED)
console.log(`[sim] generated ${market.priceHistory.CRUDE.length} days · running ${BOTS.length} bots × up to ${MAX_DAYS} days (until Partner or bankruptcy)…`)

const results = BOTS.map(bot => {
  console.log(`[sim] running ${bot.name}…`)
  return runBot(bot, market)
})

// Market metadata for the report.
const marketMeta = {
  seed: SEED,
  daysGenerated: market.priceHistory.CRUDE.length,
  maxDaysCap: MAX_DAYS,
  startCash: START_CASH,
  pool: POOL,
  windowPrices: Object.fromEntries(POOL.map(id => {
    const arr = market.priceHistory[id]
    return [id, { start: +arr[0].price.toFixed(4), end: +arr[arr.length - 1].price.toFixed(4) }]
  })),
  ranks: RANKS.map(r => ({
    id: r.id, label: r.label, tier: r.tier,
    min: r.min, tenure: r.tenure, maxPositions: r.maxPositions, maxSizePct: r.maxSizePct,
  })),
}

writeFileSync(OUT, JSON.stringify({ marketMeta, results }, null, 2))
console.log(`[sim] wrote ${OUT}`)
console.log('[sim] final standings:')
results.slice().sort((a, b) => b.finalTier - a.finalTier || b.finalEquity - a.finalEquity).forEach((r, i) => {
  const status = r.completed ? '🏆 PARTNER' : r.bankrupt ? '💀 bankrupt' : `stuck @ ${r.finalRankLabel}`
  console.log(`  #${i + 1}  ${r.botName.padEnd(24)} ${status.padEnd(22)} ${r.daysPlayed}d  £${r.finalEquity.toLocaleString()}  ${r.tradeCount} trades`)
})
