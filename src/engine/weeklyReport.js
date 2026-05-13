// Weekly report generator. Produces the "Monday Brief" — a dense end-of-week
// summary document. Runs once per week and is persisted in state.weeklyReports
// so the player can scroll back through their whole career.
//
// Inputs: the current game state AT the Monday that triggers the report.
//   - state.history.priceHistory: past days of prices keyed by commodity
//   - state.history.variablesHistory: array of variable snapshots per day
//   - state.closedTrades, state.positions: player ledger
//   - state.rivals: AI leaderboard
//   - state.eventLog: list of events that fired, with {day, source, label}
//   - state.commodTimesLog: newspaper articles (the Digest section)
//   - state.calendar: for the Monday label
//
// Sections match the spec. Each section is a plain JSON structure the
// rendering component iterates over.

import { COMMODITIES } from './commodities.js'
import { SCHEDULED_EVENTS } from './events.js'
import { calendarFor } from '../state/calendar.js'
import { leaderboard, rivalReasoning } from './rivals.js'

// Week boundary: we consider the week just ENDED to be the 7 days prior to
// the triggering Monday (i.e. last Mon → last Sun OR simpler: dayIndex-7 ..
// dayIndex-1). The upcoming week is dayIndex .. dayIndex+6.
export function generateWeeklyReport(state) {
  const today = state.dayIndex
  const weekStart = today - 7
  const weekEnd = today - 1

  // ---- Section 1: glance ----
  const tradesThisWeek = (state.closedTrades || [])
    .filter(t => t.exitDay >= weekStart && t.exitDay <= weekEnd)
  const realised = tradesThisWeek.reduce((s, t) => s + t.pnl, 0)
  const wins = tradesThisWeek.filter(t => t.pnl > 0).length
  const winRate = tradesThisWeek.length ? wins / tradesThisWeek.length : 0
  // Best / worst single day: sum of closes per day
  const perDay = {}
  for (const t of tradesThisWeek) perDay[t.exitDay] = (perDay[t.exitDay] || 0) + t.pnl
  const dayValues = Object.entries(perDay).map(([d, v]) => ({ day: +d, pnl: v }))
  const bestDay  = dayValues.reduce((a, b) => (!a || b.pnl > a.pnl) ? b : a, null)
  const worstDay = dayValues.reduce((a, b) => (!a || b.pnl < a.pnl) ? b : a, null)
  // Equity curve (5 trading days Mon..Fri of the prior week). We don't track
  // equity history daily, so synth from closedTrades.pnl per day.
  const equityCurve = []
  for (let d = weekStart; d <= weekEnd; d++) {
    const cal = calendarFor(d)
    if (cal.dayOfWeek >= 1 && cal.dayOfWeek <= 5) {
      equityCurve.push({
        day: d,
        label: ['Mon','Tue','Wed','Thu','Fri'][cal.dayOfWeek - 1],
        pnl: perDay[d] || 0
      })
    }
  }
  // Portfolio value now vs last Monday
  const equityNow = state.cash + openPnL(state)
  // We don't snapshot historical equity — approximate by subtracting realised
  // this week from current cash (rough but directional)
  const lastMondayEquityEstimate = equityNow - realised

  // ---- Section 2: market review ----
  const review = Object.values(COMMODITIES).map(c => {
    const h = state.history.priceHistory[c.id] || []
    const sliceWindow = h.filter(p => p.day >= weekStart && p.day <= weekEnd)
    const open = sliceWindow[0]?.price ?? c.base
    const close = sliceWindow[sliceWindow.length - 1]?.price ?? c.base
    const prices = sliceWindow.map(p => p.price)
    const hi = prices.length ? Math.max(...prices) : close
    const lo = prices.length ? Math.min(...prices) : close
    const change = open ? (close - open) / open : 0
    return {
      id: c.id, name: c.name, symbol: c.symbol, colour: c.colour, unit: c.unit,
      open, close, change, hi, lo,
      commentary: commentaryFor(c.id, { open, close, change }, state, weekStart, weekEnd)
    }
  })

  // Variable dashboard
  const varHist = state.history.variablesHistory || []
  const varLastMon = varHist[Math.max(0, varHist.length - 8)] || varHist[0] || {}
  const varNow = state.variables
  const variableDashboard = Object.keys(varNow).map(k => ({
    key: k,
    now: varNow[k],
    prev: varLastMon[k] ?? varNow[k],
    delta: varNow[k] - (varLastMon[k] ?? varNow[k])
  }))

  // ---- Section 3: events ----
  const eventsThisWeek = (state.eventLog || [])
    .filter(e => e.day >= weekStart && e.day <= weekEnd)
    .map(e => {
      // post-mortem: if we can find a related trade window, estimate impact
      const related = tradesThisWeek.filter(t => t.openedDay <= e.day && t.exitDay >= e.day)
      const playerImpact = related.reduce((s, t) => {
        // Crude estimate: proportionate to pnl based on how close event day is to trade window
        const span = Math.max(1, t.exitDay - t.openedDay)
        const share = 1 / span
        return s + t.pnl * share
      }, 0)
      return {
        day: e.day,
        label: e.label,
        source: e.source,
        postmortem: eventPostmortem(e, state),
        playerImpact: Math.round(playerImpact)
      }
    })

  // ---- Section 4: your trades ----
  const trades = (state.closedTrades || [])
    .filter(t => (t.exitDay >= weekStart && t.exitDay <= weekEnd) ||
                 (t.openedDay >= weekStart && t.openedDay <= weekEnd))
    .map(t => ({
      day: t.exitDay,
      openedDay: t.openedDay,
      commodityId: t.commodityId,
      direction: t.direction,
      sizePct: t.sizePct,
      entryPrice: t.entryPrice,
      exitPrice: t.exitPrice,
      pnl: t.pnl,
      reasoning: t.reasoning,
      retrospectiveCorrect: !!(t.retrospective && t.retrospective.score >= 1.0)
    }))
  // Include still-open positions for context
  const openContext = (state.positions || []).map(p => ({
    commodityId: p.commodityId,
    direction: p.direction,
    sizePct: p.sizePct,
    entryPrice: p.entryPrice,
    currentPrice: state.prices[p.commodityId],
    unrealised: unrealisedPnL(p, state.prices[p.commodityId]),
    reasoning: p.reasoning,
    openedDay: p.openedDay,
    open: true
  }))
  const correctCount = trades.filter(t => t.retrospectiveCorrect).length
  const decisionQuality = trades.length ? correctCount / trades.length : null
  const coachingNote = coachingFor(trades, state)

  // ---- Section 5: rivals ----
  const lb = leaderboard(state)
  const yourRank = lb.findIndex(r => r.isYou) + 1
  // Rival notes derived from style + streak
  const rivalNotes = (state.rivals || []).map(r => ({
    id: r.id, name: r.name, firm: r.firm,
    weeklyPnL: weeklyRivalPnL(r, 7),
    note: rivalReasoning(r, state)
  }))

  // ---- Section 6: coming this week ----
  const upcoming = []
  for (let i = 0; i < 7; i++) {
    const absDay = today + i
    const cal = calendarFor(absDay)
    const fake = { calendar: cal, dayIndex: absDay }
    for (const ev of SCHEDULED_EVENTS) {
      if (ev.fires(fake)) {
        upcoming.push({
          day: absDay,
          title: ev.title,
          hint: upcomingHint(ev, state)
        })
      }
    }
  }

  // ---- Section 7: CommodTimes digest ----
  const recentArticles = (state.commodTimesLog || [])
    .filter(a => a.day >= weekStart && a.day <= weekEnd)
    .sort((a, b) => (b.importance || 1) - (a.importance || 1))
  const headlines = recentArticles.slice(0, 3)
  const featured = recentArticles[0] || null

  // ---- Section 8: MD note ----
  const mdNote = buildMDNote(state, { realised, winRate, tradesCount: tradesThisWeek.length, eventsThisWeek })

  return {
    id: `week-${today}`,
    triggeredDay: today,
    weekStart, weekEnd,
    label: calendarFor(today).label,
    glance: {
      realised,
      tradeCount: tradesThisWeek.length,
      winRate,
      bestDay, worstDay,
      equityNow,
      change: equityNow - lastMondayEquityEstimate,
      equityCurve
    },
    marketReview: review,
    variableDashboard,
    events: eventsThisWeek,
    trades, openContext,
    decisionQuality, correctCount, coachingNote,
    leaderboard: lb, yourRank, rivalNotes,
    upcoming,
    digest: { headlines, featured },
    mdNote,
    generatedAt: Date.now()
  }
}

// ----- helpers -----

function openPnL(state) {
  let total = 0
  for (const p of state.positions || []) {
    const cur = state.prices[p.commodityId]
    total += unrealisedPnL(p, cur)
  }
  return total
}

function unrealisedPnL(p, cur) {
  const move = (cur - p.entryPrice) / p.entryPrice
  return move * p.notional * (p.direction === 'long' ? 1 : -1)
}

function commentaryFor(id, { open, close, change }, state, weekStart, weekEnd) {
  const varHist = state.history.variablesHistory || []
  const vNow = state.variables
  // Find a dominant variable driver for this commodity
  const pickDriver = () => {
    if (id === 'CRUDE') return vNow.opec < 80 ? 'OPEC compliance softened to ' + vNow.opec.toFixed(0) + '%' : vNow.geo > 6 ? 'geopolitical premium stayed elevated' : null
    if (id === 'NATGAS') return vNow.hdd > 25 ? 'cold snap drove heating demand higher' : vNow.storage < -5 ? 'storage tightness dominated' : null
    if (id === 'GOLD') return vNow.realRate < 0.8 ? 'real yields softened' : vNow.geo > 6 ? 'safe-haven bid returned' : null
    if (id === 'COPPER') return vNow.pmi < 49 ? 'Chinese PMI slipped below expansion' : vNow.mineDisrupt > 6 ? 'mine disruption headlines built' : null
    if (id === 'WHEAT') return vNow.blackSea > 5 ? 'Black Sea shipping disruption worsened' : vNow.harvest < 95 ? 'harvest yields came in light' : null
    return null
  }
  const driver = pickDriver()
  const eventsHit = (state.eventLog || []).filter(e => e.day >= weekStart && e.day <= weekEnd)
  const relevant = eventsHit.find(e => e.label && e.label.toUpperCase().includes(id[0]))
  const trendWord = Math.abs(change) < 0.005 ? 'traded in a tight range' : change > 0 ? (change > 0.03 ? 'rallied strongly' : 'drifted higher') : (change < -0.03 ? 'sold off sharply' : 'drifted lower')
  const s1 = `${id[0] + id.slice(1).toLowerCase()} ${trendWord} this week, opening at ${open.toFixed(2)} and closing at ${close.toFixed(2)}.`
  const s2 = driver ? `The move was consistent with the fact that ${driver}.` : `Price action tracked variable flow with no single dominant catalyst.`
  const s3 = relevant ? `Mid-week the tape reacted to: ${relevant.label}` : `No scheduled shocks printed this week — the move was variable-driven, not event-driven.`
  return `${s1} ${s2} ${s3}`
}

function eventPostmortem(e, state) {
  if (!e.label) return ''
  // Very lightweight — templated
  return `${e.label} printed on day ${e.day}. Markets digested through session — check price history for full reaction path.`
}

function coachingFor(trades, state) {
  if (!trades.length) return 'No closed trades this week — the decision quality score will populate once you close positions. Consider that inaction is also a decision.'
  const bad = trades.filter(t => !t.retrospectiveCorrect)
  if (bad.length === 0) return 'Every stated thesis played out as expected this week. Keep grounding trades in specific variable moves.'
  const sample = bad[0]
  return `You cited a thesis on ${sample.commodityId} that didn't track the variables — review the Stats page for which readings actually moved, and lean into signals that materialised.`
}

function weeklyRivalPnL(rival, days = 7) {
  const series = rival.pnlSeries || []
  if (series.length < days + 1) return series[series.length - 1] || 0
  return series[series.length - 1] - series[series.length - 1 - days]
}

function upcomingHint(ev, state) {
  if (ev.id === 'opec_meeting') {
    if (state.variables.opec < 82) return 'Compliance data has been softening — the market is pricing a hold. History suggests this setup has surprised to the downside.'
    return 'Compliance is firm into the meeting. Expect consolidation unless the statement breaks new ground.'
  }
  if (ev.id === 'eia_weekly') return `Refinery utilisation at ${state.variables.refinery?.toFixed(0)}% — builds or draws around that baseline will move WTI.`
  if (ev.id === 'fomc') return `Real rates near ${state.variables.realRate?.toFixed(2)} — a hawkish surprise would pressure gold and USD longs.`
  if (ev.id === 'china_pmi') return `PMI at ${state.variables.pmi?.toFixed(1)} — a sub-50 print would re-price copper and industrials.`
  return 'Keep one eye on the variable dashboard for context leading into the print.'
}

function buildMDNote(state, ctx) {
  const md = getCityMD(state.cityId)
  const { realised, winRate, eventsThisWeek } = ctx
  if (eventsThisWeek.some(e => /war|shock|closure|collapse/i.test(e.label || ''))) {
    return `${md}: "None of us saw ${eventsThisWeek[0].label} coming. What matters now is how you respond."`
  }
  if (realised > 8000) return `${md}: "Solid week. The reasoning you wrote up held together. Keep that up."`
  if (realised < -8000) return `${md}: "The numbers were disappointing. I want to see more discipline on position sizing."`
  if (winRate >= 0.7 && ctx.tradesCount >= 2) return `${md}: "Hit-rate strong. Don't let it make you loose — size stays the same."`
  if (ctx.tradesCount === 0) return `${md}: "A quiet week on the book. Sometimes that's the right call. Sometimes it's a tell. Reflect."`
  return `${md}: "Nothing dramatic. The daily grind is the job. See you at the morning meeting."`
}

function getCityMD(cityId) {
  const MDS = { LONDON: 'R. Hartwell', GENEVA: 'M. Voss', SINGAPORE: 'L. Tan', DUBAI: 'F. Al-Rashid', HOUSTON: 'J. Pike' }
  return MDS[cityId] || 'The MD'
}
