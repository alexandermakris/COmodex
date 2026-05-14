// Rival traders engine. Three named AIs trade passively alongside you on a
// fixed ladder: their daily P&L is a mix of skill-weighted noise and a bias
// derived from the same variable web that drives prices, so a rival whose
// thesis matches the tape actually outperforms for a stretch. Over time,
// they'll drift up or down the leaderboard — which the UI visualises with
// arrows and a tooltip on *why* (their style preference vs current regime).

import { mulberry32, gaussian } from './prng.js'
import { getEra } from '../data/eras.js'

export const RIVALS = [
  {
    id: 'rachel',
    name: 'Rachel Nwosu',
    firm: 'Crestline Commodities',
    style: 'momentum',     // leans into prevailing trends
    skill: 0.55,
    personality: 'Momentum trader. Piles into moving markets. Tends to hold too long.',
    startCash: 60_000
  },
  {
    id: 'takeshi',
    name: 'Takeshi Moreau',
    firm: 'Helios Macro',
    style: 'macro',        // weights real rates + USD
    skill: 0.65,
    personality: 'Macro discretionary. Obsessed with real yields. Calls inflection points early — too early, usually.',
    startCash: 60_000
  },
  {
    id: 'priya',
    name: 'Priya Basu',
    firm: 'Waverley Capital',
    style: 'contrarian',   // fades sharp moves
    skill: 0.48,
    personality: 'Contrarian. Will fade anything that moved 2% yesterday. Profits when regimes turn.',
    startCash: 60_000
  }
]

// Initialise the rival ledger (attach to state once on career creation).
export function initialiseRivals(seed, eraId) {
  const era = getEra(eraId)
  const eraFirms = era?.rivalFirms || []
  return RIVALS.map((r, i) => ({
    ...r,
    firm: eraFirms[i] || r.firm,
    cash: r.startCash,
    pnlToday: 0,
    pnlSeries: [],  // last ~60 days of cumulative P&L vs start
    streak: 0,      // positive = up days, negative = down days
    lastNote: null
  }))
}

// Daily step. Called inside STEP_MARKET so it advances with the world clock.
// The rng is seeded per-day-per-rival so rivals are reproducible for a seed.
export function stepRivals(rivals, state, baseRng = Math.random) {
  const v = state.variables
  return rivals.map((r, i) => {
    const rng = mulberry32((state.seed + state.dayIndex * 31 + i * 97) >>> 0)
    // Bias from variable web — each style reacts differently.
    let bias = 0
    if (r.style === 'momentum') {
      // prior-day move influences today
      bias = recentMove(state, 'CRUDE') * 0.6 + recentMove(state, 'GOLD') * 0.2
    } else if (r.style === 'macro') {
      bias = (v.realRate - 1) * 0.004 - (v.usd - 102) * 0.0012 + (v.inflation - 2) * 0.002
    } else if (r.style === 'contrarian') {
      bias = -recentMove(state, 'COPPER') * 0.5 - recentMove(state, 'WHEAT') * 0.3
    }
    // Skill-weighted gaussian return
    const daily = (gaussian(rng) * 0.012 + bias) * (0.5 + r.skill)
    // Damp extremes
    const clipped = Math.max(-0.04, Math.min(0.04, daily))
    const pnl = clipped * r.cash
    const cash = r.cash + pnl
    const pnlSeries = [...r.pnlSeries, cash - r.startCash]
    if (pnlSeries.length > 90) pnlSeries.shift()
    const streak = pnl > 0
      ? (r.streak > 0 ? r.streak + 1 : 1)
      : pnl < 0 ? (r.streak < 0 ? r.streak - 1 : -1) : 0
    return { ...r, cash, pnlToday: pnl, pnlSeries, streak }
  })
}

function recentMove(state, commodityId) {
  const h = state.history?.priceHistory?.[commodityId]
  if (!h || h.length < 2) return 0
  const last = h[h.length - 1].price
  const prev = h[h.length - 2].price
  return (last - prev) / prev
}

// Leaderboard: you + rivals, sorted by total return.
export function leaderboard(state) {
  const you = {
    id: 'you',
    name: state.name || 'You',
    firm: 'Hartwell',
    total: (state.cash - state.initialCash),
    pct: (state.cash - state.initialCash) / state.initialCash,
    isYou: true
  }
  const rivals = (state.rivals || []).map(r => ({
    id: r.id, name: r.name, firm: r.firm,
    total: r.cash - r.startCash,
    pct: (r.cash - r.startCash) / r.startCash,
    style: r.style, streak: r.streak,
    isYou: false
  }))
  return [you, ...rivals].sort((a, b) => b.pct - a.pct)
}

// Why is rival X ahead/behind today? One-sentence explanation surfaced
// in the leaderboard tooltip.
export function rivalReasoning(rival, state) {
  const v = state.variables
  if (rival.style === 'momentum') {
    const crudeMove = recentMove(state, 'CRUDE')
    if (Math.abs(crudeMove) > 0.01) {
      return `Riding the ${crudeMove > 0 ? 'rally' : 'sell-off'} in crude.`
    }
    return 'Momentum is thin — holding a small book.'
  }
  if (rival.style === 'macro') {
    if (v.realRate < 0.8) return 'Positioned long duration — real rates are soft.'
    if (v.usd > 106) return 'Short EM exposure — USD grinding higher.'
    return 'Waiting for the next Fed print.'
  }
  if (rival.style === 'contrarian') {
    const c = recentMove(state, 'COPPER')
    if (c > 0.015) return 'Fading the copper pop. Classic Priya.'
    if (c < -0.015) return 'Bought the copper dip. High-conviction.'
    return 'Quiet book — nothing to fade.'
  }
  return ''
}
