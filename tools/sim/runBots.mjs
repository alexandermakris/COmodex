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

const HERE = dirname(fileURLToPath(import.meta.url))
const OUT  = resolve(HERE, 'results.json')

// ─── Simulation parameters ──────────────────────────────────────────────────

const SEED          = 1729       // shared across bots so they see the same market
const DAYS_TO_PLAY  = 60         // career-length per bot
const START_CASH    = 50_000
const MAX_POSITIONS = 4          // realistic intern desk cap
const TRADE_FEE_BPS = 5          // 5bp round-trip fee
const HOLD_HARD_CAP = 20         // force-close after this many days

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

function pctOpen(state) {
  return state.positions.length / MAX_POSITIONS
}

// 1) Aggressive — always max size, picks any commodity with momentum
const aggressiveBot = (ctx) => {
  const { state, history, day, rng } = ctx
  const acts = { closeIds: [], open: null }
  // Take profit at +5%, cut loss at -8%; force-close at hard cap.
  for (const p of state.positions) {
    const cur = ctx.todayPrices[p.commodityId]
    const ret = signedReturn(p, cur)
    if (ret >= 0.05 || ret <= -0.08 || (day - p.openedDay) >= HOLD_HARD_CAP) {
      acts.closeIds.push(p.id)
    }
  }
  if (state.positions.length - acts.closeIds.length < MAX_POSITIONS && state.cash > 5000) {
    const scored = POOL.map(id => ({ id, mom: recentReturn(history, id, 5) }))
      .filter(s => !state.positions.some(p => p.commodityId === s.id))
      .sort((a, b) => Math.abs(b.mom) - Math.abs(a.mom))
    const top = scored[0]
    if (top) {
      acts.open = {
        commodityId: top.id,
        direction: top.mom >= 0 ? 'long' : 'short',  // ride the trend, hard
        sizePct: 1.0,
      }
    }
  }
  return acts
}

// 2) Conservative — small size, wider stops, only enters when momentum is clean
const conservativeBot = (ctx) => {
  const { state, history, day } = ctx
  const acts = { closeIds: [], open: null }
  for (const p of state.positions) {
    const cur = ctx.todayPrices[p.commodityId]
    const ret = signedReturn(p, cur)
    if (ret >= 0.03 || ret <= -0.04 || (day - p.openedDay) >= 10) {
      acts.closeIds.push(p.id)
    }
  }
  if (state.positions.length - acts.closeIds.length < 2 && state.cash > 5000 && day % 3 === 0) {
    const scored = POOL.map(id => ({ id, mom: recentReturn(history, id, 10) }))
      .filter(s => !state.positions.some(p => p.commodityId === s.id))
      .filter(s => Math.abs(s.mom) > 0.02)
      .sort((a, b) => Math.abs(b.mom) - Math.abs(a.mom))
    const top = scored[0]
    if (top) {
      acts.open = {
        commodityId: top.id,
        direction: top.mom >= 0 ? 'long' : 'short',
        sizePct: 0.25,
      }
    }
  }
  return acts
}

// 3) Contrarian — fades the most-extended commodity
const contrarianBot = (ctx) => {
  const { state, history, day } = ctx
  const acts = { closeIds: [], open: null }
  for (const p of state.positions) {
    const cur = ctx.todayPrices[p.commodityId]
    const ret = signedReturn(p, cur)
    if (ret >= 0.04 || ret <= -0.06 || (day - p.openedDay) >= 12) {
      acts.closeIds.push(p.id)
    }
  }
  if (state.positions.length - acts.closeIds.length < 3 && state.cash > 5000 && day % 2 === 0) {
    const scored = POOL.map(id => ({ id, mom: recentReturn(history, id, 8) }))
      .filter(s => !state.positions.some(p => p.commodityId === s.id))
      .sort((a, b) => Math.abs(b.mom) - Math.abs(a.mom))
    const top = scored[0]
    if (top && Math.abs(top.mom) > 0.03) {
      acts.open = {
        commodityId: top.id,
        direction: top.mom >= 0 ? 'short' : 'long',   // fade
        sizePct: 0.5,
      }
    }
  }
  return acts
}

// 4) Trend-follower — slow-moving SMA crossover, larger size on stronger trends
const trendBot = (ctx) => {
  const { state, history, day } = ctx
  const acts = { closeIds: [], open: null }
  for (const p of state.positions) {
    const cur = ctx.todayPrices[p.commodityId]
    const ret = signedReturn(p, cur)
    if (ret >= 0.08 || ret <= -0.05 || (day - p.openedDay) >= 15) {
      acts.closeIds.push(p.id)
    }
  }
  if (state.positions.length - acts.closeIds.length < 3 && state.cash > 5000) {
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
      const size = Math.min(0.8, 0.3 + Math.abs(top.edge) * 6)
      acts.open = { commodityId: top.id, direction: top.edge >= 0 ? 'long' : 'short', sizePct: size }
    }
  }
  return acts
}

// 5) Random — coinflip everything. The control group.
const randomBot = (ctx) => {
  const { state, day, rng } = ctx
  const acts = { closeIds: [], open: null }
  for (const p of state.positions) {
    if (rng() < 0.18 || (day - p.openedDay) >= HOLD_HARD_CAP) acts.closeIds.push(p.id)
  }
  if (state.positions.length - acts.closeIds.length < MAX_POSITIONS && state.cash > 5000 && rng() < 0.55) {
    const open = POOL.filter(id => !state.positions.some(p => p.commodityId === id))
    if (open.length === 0) return acts
    const id = open[Math.floor(rng() * open.length)]
    acts.open = {
      commodityId: id,
      direction: rng() < 0.5 ? 'long' : 'short',
      sizePct: 0.2 + rng() * 0.6,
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

function openPosition(state, today, todayPrices, decision, idCounter) {
  const c = COMMODITIES[decision.commodityId]
  const notional = Math.max(2000, Math.min(state.cash * 0.95, state.cash * decision.sizePct))
  if (notional < 2000 || notional > state.cash) return state
  const fee = notional * (TRADE_FEE_BPS / 10000)
  const pos = {
    id: `t${idCounter}`,
    commodityId: decision.commodityId,
    direction: decision.direction,
    entryPrice: todayPrices[decision.commodityId],
    notional,
    openedDay: today,
  }
  return {
    ...state,
    // Lock up the notional in the position; only the fee is consumed.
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

// ─── Per-bot run ────────────────────────────────────────────────────────────

function runBot(bot, market) {
  const rng = mulberry32(0xBEEF ^ hash(bot.id))
  let state = { cash: START_CASH, positions: [] }
  let counter = 0
  const dayLog = []
  const trades = []
  // Build history slice on the fly to feed the bot — gets longer each day.
  const historyView = {}
  for (const id of POOL) historyView[id] = []
  // Start the bot on day 30 so it has 30 days of history to read at day 0.
  const offsetDay = 30
  for (const id of POOL) {
    historyView[id] = market.priceHistory[id].slice(0, offsetDay)
  }
  for (let dayOffset = 0; dayOffset < DAYS_TO_PLAY; dayOffset++) {
    const absoluteDay = offsetDay + dayOffset
    // Append today's market bar to the history view.
    for (const id of POOL) {
      historyView[id] = market.priceHistory[id].slice(0, absoluteDay + 1)
    }
    const todayPrices = {}
    for (const id of POOL) todayPrices[id] = market.priceHistory[id][absoluteDay].price
    // Bot decides.
    const ctx = {
      state,
      todayPrices,
      day: dayOffset,
      rng,
      history: historyView,
    }
    const acts = bot.decide(ctx) || {}
    // Apply closes first, then opens.
    for (const closeId of (acts.closeIds || [])) {
      state = closePosition(state, closeId, todayPrices, dayOffset, trades)
    }
    if (acts.open) {
      state = openPosition(state, dayOffset, todayPrices, acts.open, ++counter)
    }
    // Snapshot end-of-day equity.
    const eq = equityAt(state, todayPrices)
    dayLog.push({
      day: dayOffset,
      cash: +state.cash.toFixed(2),
      equity: +eq.toFixed(2),
      openPositions: state.positions.length,
    })
  }
  // Force-close any remaining positions at final price for cleanest accounting.
  const finalPrices = {}
  for (const id of POOL) finalPrices[id] = market.priceHistory[id][offsetDay + DAYS_TO_PLAY - 1].price
  while (state.positions.length > 0) {
    state = closePosition(state, state.positions[0].id, finalPrices, DAYS_TO_PLAY - 1, trades)
  }
  const finalEquity = state.cash
  return {
    botId: bot.id,
    botName: bot.name,
    colour: bot.colour,
    finalEquity: +finalEquity.toFixed(2),
    pnl: +(finalEquity - START_CASH).toFixed(2),
    pnlPct: +(((finalEquity - START_CASH) / START_CASH) * 100).toFixed(2),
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
console.log(`[sim] generated ${market.priceHistory.CRUDE.length} days · running ${BOTS.length} bots × ${DAYS_TO_PLAY} days…`)

const results = BOTS.map(bot => {
  console.log(`[sim] running ${bot.name}…`)
  return runBot(bot, market)
})

// Market metadata for the report.
const marketMeta = {
  seed: SEED,
  daysGenerated: market.priceHistory.CRUDE.length,
  daysPlayed: DAYS_TO_PLAY,
  startCash: START_CASH,
  pool: POOL,
  // Per-commodity start/end prices over the bot's window.
  windowPrices: Object.fromEntries(POOL.map(id => {
    const arr = market.priceHistory[id]
    const start = arr[30].price
    const end = arr[30 + DAYS_TO_PLAY - 1].price
    return [id, { start: +start.toFixed(4), end: +end.toFixed(4), ret: +((end - start) / start * 100).toFixed(2) }]
  })),
  // Pre-scripted historical events the bots may have lived through.
  eventMarkersInWindow: market.eventMarkers.filter(e => e.day >= 30 && e.day < 30 + DAYS_TO_PLAY),
}

writeFileSync(OUT, JSON.stringify({ marketMeta, results }, null, 2))
console.log(`[sim] wrote ${OUT}`)
console.log('[sim] final standings:')
results.slice().sort((a, b) => b.finalEquity - a.finalEquity).forEach((r, i) => {
  console.log(`  #${i + 1}  ${r.botName.padEnd(24)} £${r.finalEquity.toLocaleString()}  (${r.pnlPct >= 0 ? '+' : ''}${r.pnlPct}%)  ${r.tradeCount} trades, ${r.winCount}W/${r.lossCount}L, max DD ${r.maxDrawdownPct}%`)
})
