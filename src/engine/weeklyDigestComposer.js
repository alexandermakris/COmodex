// weeklyDigestComposer.js
// Career bible Feature 9 — The Friday Cocktail.
//
// Pure function that pulls the last 7 days of state and composes a
// Spotify-Wrapped-style weekly digest. Consumed by FridayCocktail.jsx.

const HEADLINES = [
  'A Week of Two Halves',
  'A Quiet Build',
  'The Loud One',
  'Stack and Trim',
  'Friday Came Early',
  'A Week That Mattered',
  'Patience, Then Punch',
  'Five Days of Discipline',
  'A Week You\'ll File',
  'The Tape Moved You',
  'Slow Then Sharp',
  'A Strong Take',
]

function pickHeadline(seed) {
  return HEADLINES[(seed | 0) % HEADLINES.length]
}

function dollars(n) {
  if (!Number.isFinite(n)) return '$0'
  const abs = Math.abs(n)
  const sign = n >= 0 ? '+' : '−'
  if (abs >= 100_000) return `${sign}$${(abs / 1000).toFixed(0)}k`
  if (abs >= 1_000) return `${sign}$${(abs / 1000).toFixed(1)}k`
  return `${sign}$${abs.toFixed(0)}`
}

export function composeWeeklyDigest(state) {
  if (!state) return null
  const today = state.dayIndex || 0
  const weekStart = today - 7

  // Trades closed in the last 7 days
  const weekTrades = (state.closedTrades || []).filter(
    (t) => (t.exitDay || 0) > weekStart && (t.exitDay || 0) <= today,
  )

  // Best / worst trade
  let bestTrade = null
  let worstTrade = null
  for (const t of weekTrades) {
    if (!bestTrade || (t.pnl || 0) > (bestTrade.pnl || 0)) bestTrade = t
    if (!worstTrade || (t.pnl || 0) < (worstTrade.pnl || 0)) worstTrade = t
  }

  // Week's total P&L (sum of closes)
  const weekPnL = weekTrades.reduce((s, t) => s + (t.pnl || 0), 0)
  const tradeCount = weekTrades.length

  // Equity points over the week, if dailyPnLHistory exists
  const series = (state.dailyPnLHistory || []).filter((d) => d.day > weekStart && d.day <= today)
  let weekHigh = null
  let weekLow = null
  if (series.length > 0) {
    weekHigh = series.reduce((m, d) => (d.equity > (m?.equity ?? -Infinity) ? d : m), null)
    weekLow = series.reduce((m, d) => (d.equity < (m?.equity ?? Infinity) ? d : m), null)
  }

  // Theme — qualitative one-liner driven by P&L and trade count
  const theme = (() => {
    if (tradeCount === 0) return 'A week of sitting on hands. Sometimes the best trade is no trade.'
    if (weekPnL >= 10000) return 'You found a tape that worked and pressed it. Clean week.'
    if (weekPnL >= 2000) return 'A win, made in small steady steps. The week compounded for you.'
    if (weekPnL > -2000) return 'A flat week. The book held shape. Tomorrow is Saturday.'
    if (weekPnL > -10000) return 'A losing week. Manageable, but a week to write up.'
    return 'A rough one. Sleep on it. Mondays exist for a reason.'
  })()

  // MD take — short, in MD register
  const mdTake = (() => {
    if (weekPnL >= 10000) return 'Reasonable week. Don\'t get used to it.'
    if (weekPnL >= 2000) return 'Tidy. Keep it.'
    if (weekPnL > -2000) return 'A push. We move on.'
    if (weekPnL > -10000) return 'Costs of doing business. Don\'t carry it into Monday.'
    return 'My office. First thing.'
  })()

  // Desk take — peer voice
  const deskTake = (() => {
    if (tradeCount >= 8) return 'You were busy. The floor noticed.'
    if (tradeCount === 0) return 'Quiet all week. Not always a bad sign.'
    if (weekPnL >= 5000) return 'Two desks asked what setup you were trading.'
    if (weekPnL <= -5000) return 'A quiet week on the floor for you. The desk will let it pass.'
    return 'A steady five days. Nothing dramatic, nothing missed.'
  })()

  // Career v2 Batch B — cohort delta line for the Friday Cocktail.
  let cohortDelta = null
  try {
    const cohort = state.careerCohort
    if (cohort?.members?.length) {
      const me = cohort.members.find(m => m.isPlayer)
      const ranked = [...cohort.members].sort((a, b) => b.equity - a.equity)
      const position = ranked.findIndex(m => m.id === 'me') + 1
      const total = cohort.members.length
      cohortDelta = {
        position, total,
        ahead: ranked.slice(0, position - 1).map(m => m.name),
        chasing: ranked.slice(position).map(m => m.name),
        line: position === 1
          ? `Top of the rail. ${ranked[1]?.name || 'The next name'} ${ranked[1] ? `is ${((1 - (ranked[1].equity / me.equity)) * 100).toFixed(1)}% behind.` : 'is closest.'}`
          : position === total
            ? `Bottom of the cohort. ${ranked[position - 2]?.name || 'The trader above'} is the next seat to take.`
            : `#${position} of ${total}. ${ranked[position - 2]?.name || 'The trader above'} ahead by ${(((ranked[position - 2].equity / me.equity) - 1) * 100).toFixed(1)}%.`,
      }
    }
  } catch {}

  // Compose
  return {
    weekStart,
    weekEnd: today,
    headline: pickHeadline(today + (state.seed || 0)),
    theme,
    cohortDelta,
    weekPnL,
    weekPnLLabel: dollars(weekPnL),
    tradeCount,
    weekHigh,
    weekLow,
    bestTrade: bestTrade
      ? {
          commodityId: bestTrade.commodityId,
          direction: bestTrade.direction,
          pnl: bestTrade.pnl,
          pnlLabel: dollars(bestTrade.pnl),
          thesis: bestTrade.thesis ? bestTrade.thesis.slice(0, 140) : null,
        }
      : null,
    worstTrade: worstTrade
      ? {
          commodityId: worstTrade.commodityId,
          direction: worstTrade.direction,
          pnl: worstTrade.pnl,
          pnlLabel: dollars(worstTrade.pnl),
        }
      : null,
    series,
    mdTake,
    deskTake,
    playerName: state.name || 'Trader',
  }
}
