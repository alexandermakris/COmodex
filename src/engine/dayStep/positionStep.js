import { isModifierActive } from '../roguelite.js'
import { settleOption } from '../options.js'
import { consequenceForTradeClose } from '../consequences.js'
import { currentPnL } from '../pnl.js'

// Second phase of STEP_MARKET (S9 step 3 — see priceStep.js for context).
// Auto-manages open positions against today's stepped prices: stop-loss/
// take-profit auto-close, option expiry settlement, and maintenance-margin
// liquidation. Pure: takes today's state, prices, and dayIndex; returns the
// post-auto-management positions/cash/journal/closedTrades/consequenceLog.
export function stepPositionAutoManagementPhase(state, prices, dayIndex) {
  let postAutoPositions = [...state.positions]
  let postAutoCash = state.cash
  let postAutoJournal = [...state.journal]
  let postAutoClosed = [...state.closedTrades]
  let postAutoConsequences = [...(state.consequenceLog || [])]

  // F7: Auto-close positions that hit stop-loss or take-profit
  // Roguelite: Iron Stomach — stops are stripped at open, but also ignore
  // any stopLoss that predates the modifier (older saves, event-injected).
  const runStopsDisabled = isModifierActive(state, 'no_stop_loss')
  for (const pos of state.positions) {
    const posStopLoss = runStopsDisabled ? null : pos.stopLoss
    if (!posStopLoss && !pos.takeProfit) continue
    const curPrice = prices[pos.commodityId]
    const move = (curPrice - pos.entryPrice) / pos.entryPrice
    const pnlMove = move * (pos.direction === 'long' ? 1 : -1)
    const hitSL = posStopLoss   != null && pnlMove <= -posStopLoss
    const hitTP = pos.takeProfit != null && pnlMove >= pos.takeProfit
    if (hitSL || hitTP) {
      const pnl = pnlMove * pos.notional
      postAutoPositions = postAutoPositions.filter(p => p.id !== pos.id)
      postAutoCash += pnl
      postAutoJournal = [...postAutoJournal, {
        day: dayIndex,
        kind: 'auto_close',
        text: `Auto-closed ${pos.commodityId} ${pos.direction} via ${hitSL ? 'stop-loss' : 'take-profit'} @ ${curPrice.toFixed(2)} — P&L $${pnl.toFixed(2)}`
      }]
      postAutoClosed = [...postAutoClosed, {
        ...pos, exitPrice: curPrice, exitDay: dayIndex, pnl,
        autoClose: hitSL ? 'stop-loss' : 'take-profit',
        retrospective: null
      }]
      postAutoConsequences = [...postAutoConsequences, consequenceForTradeClose({ ...pos, pnl, id: pos.id }, dayIndex)]
    }
  }

  // F6: Options expiry — settle in-the-money or expire worthless
  for (const pos of state.positions) {
    if (pos.type !== 'option') continue
    if (dayIndex >= pos.expiryDay) {
      const exitPrice = prices[pos.commodityId]
      const settlement = settleOption(pos, exitPrice)
      const inMoney = settlement.payoff > 0
      const pnl = settlement.pnl
      const closedOpt = { ...pos, exitPrice, exitDay: dayIndex, pnl, autoClose: 'expiry' }
      postAutoPositions = postAutoPositions.filter(p => p.id !== pos.id)
      postAutoCash += settlement.payoff
      postAutoJournal = [...postAutoJournal, {
        day: dayIndex, kind: 'option_expiry',
        text: `Option expired ${inMoney ? 'IN-THE-MONEY' : 'worthless'}: ${pos.optionKind.toUpperCase()} ${pos.commodityId} @ ${pos.strike.toFixed(2)} — P&L $${pnl.toFixed(0)}`
      }]
      postAutoClosed = [...postAutoClosed, closedOpt]
    }
  }

  // F8: Maintenance margin — a margin call force-liquidates the largest
  // losing position(s) when marked-to-market equity falls below 15% of
  // gross notional exposure. Closing a position only converts unrealized
  // P&L to realized (equity is conserved) while removing its notional, so
  // liquidating losers deleverages the book back above the maintenance
  // line. Spreads/options are counted in gross exposure but are NOT
  // force-closed here: their settlement shapes (leg pairs; premium/expiry
  // with a leverage factor) don't fit this close-at-current-price path, so
  // force-closing them via this simple mechanism could misprice the exit.
  // Only standard long/short legs are liquidated.
  if (postAutoPositions.length > 0) {
    const MAINT_MARGIN = 0.15
    // Reuse currentPnL's per-type P&L math by marking a single position.
    const posPnl = (pos) => currentPnL({ prices, positions: [pos] })
    const grossOf = (list) => list.reduce((s, p) => s + Math.abs(p.notional || 0), 0)
    while (postAutoPositions.length > 0) {
      const gross = grossOf(postAutoPositions)
      if (gross <= 0) break
      const equityNow = postAutoCash + currentPnL({ prices, positions: postAutoPositions })
      if (equityNow >= MAINT_MARGIN * gross) break
      const liquidatable = postAutoPositions.filter(p => p.type !== 'spread' && p.type !== 'option')
      if (liquidatable.length === 0) break
      let worst = liquidatable[0]
      let worstPnl = posPnl(worst)
      for (const p of liquidatable) {
        const ppnl = posPnl(p)
        if (ppnl < worstPnl) { worstPnl = ppnl; worst = p }
      }
      const curPrice = prices[worst.commodityId]
      const pnl = worstPnl
      postAutoPositions = postAutoPositions.filter(p => p.id !== worst.id)
      postAutoCash += pnl
      postAutoJournal = [...postAutoJournal, {
        day: dayIndex,
        kind: 'auto_close',
        text: `Auto-closed ${worst.commodityId} ${worst.direction} via MARGIN CALL @ ${curPrice.toFixed(2)} — P&L $${pnl.toFixed(2)}`
      }]
      postAutoClosed = [...postAutoClosed, {
        ...worst, exitPrice: curPrice, exitDay: dayIndex, pnl,
        autoClose: 'margin_call',
        retrospective: null
      }]
      postAutoConsequences = [...postAutoConsequences, consequenceForTradeClose({ ...worst, pnl, id: worst.id }, dayIndex)]
    }
  }

  return { postAutoPositions, postAutoCash, postAutoJournal, postAutoClosed, postAutoConsequences }
}
