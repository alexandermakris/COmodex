// strategies.mjs - the mechanical players the career balance harness uses.
//
// They are deliberately simple and fully deterministic. They are NOT meant to be
// good traders; they are fixed, repeatable yardsticks of play so that a change
// to the ladder shows up as a change in how far each yardstick gets. Every one
// collects every year-end bonus (so the harness also proves bonuses cannot move
// anyone up the ladder), and every trade is written with a thesis.

export const UNIVERSE = ['CRUDE', 'BRENT', 'NATGAS', 'GOLD', 'COPPER', 'WHEAT', 'CORN', 'COFFEE']
const THESIS = 'Momentum and positioning argue for continuation over the coming sessions.'

export const STRATEGIES = {
  idle:       { label: 'Idle: never trades, collects every bonus' },
  coin_flip:  { label: 'Coin-flip: random side, half size', kind: 'coin', size: 0.5, lev: 0.5 },
  buy_hold:   { label: 'Buy and hold crude: half size, 40-day holds', kind: 'hold', size: 0.5, lev: 0.5, maxAge: 40 },
  contrarian: { label: 'Contrarian: fades 20-day moves, half size', kind: 'contra', size: 0.5, lev: 0.5 },
  trend_half: { label: 'Trend follower, half size', kind: 'trend', size: 0.5, lev: 0.5 },
  trend_full: { label: 'Trend follower, full size', kind: 'trend', size: 1.0, lev: 1.0 },
}

/**
 * A player for one career. `step(state)` makes this day's decisions (collects a
 * bonus, closes old trades, opens a new one) and returns the new state; the
 * caller then plays the day. `deps` = { reducer, getMandate, mulberry32 }.
 */
export function createPlayer(name, seedNow, deps) {
  const cfg = STRATEGIES[name]
  const { reducer, getMandate, mulberry32 } = deps
  const hist = {}
  const rng = mulberry32(seedNow >>> 0)
  return {
    step(s) {
      for (const id of UNIVERSE) (hist[id] ||= []).push(s.prices[id])
      if (s.yearEndBonus) s = reducer(s, { type: 'COLLECT_YEAR_END_BONUS' })
      if (!cfg.kind || s.pendingPromotion) return s
      const mand = getMandate(s)
      const maxAge = cfg.maxAge || 15
      for (const p of s.positions) {
        const age = s.dayIndex - p.openedDay
        const h = hist[p.commodityId]
        const m = h.length > 20 ? h.at(-1) / h.at(-21) - 1 : 0
        const flipped = cfg.kind === 'trend' && ((p.direction === 'long' && m < -0.01) || (p.direction === 'short' && m > 0.01))
        if (age >= maxAge || flipped) s = reducer(s, { type: 'CLOSE_POSITION', id: p.id })
      }
      if (s.positions.length < mand.maxPositions && s.dayIndex % 3 === 0) {
        let best = null
        for (const id of UNIVERSE) {
          if (s.positions.some(p => p.commodityId === id)) continue
          const h = hist[id]
          if (h.length < 21) continue
          const m = h.at(-1) / h.at(-21) - 1
          if (cfg.kind === 'coin') { const r = rng(); if (!best || r > best.sc) best = { id, dir: rng() < 0.5 ? 'long' : 'short', sc: r } }
          else if (cfg.kind === 'hold') { if (id === 'CRUDE') best = { id, dir: 'long', sc: 1 } }
          else if (cfg.kind === 'contra') { if (!best || Math.abs(m) > best.sc) best = { id, dir: m >= 0 ? 'short' : 'long', sc: Math.abs(m) } }
          else if (!best || Math.abs(m) > best.sc) best = { id, dir: m >= 0 ? 'long' : 'short', sc: Math.abs(m) }
        }
        if (best && (cfg.kind === 'coin' || cfg.kind === 'hold' || best.sc > 0.02)) {
          s = reducer(s, { type: 'OPEN_POSITION', payload: {
            commodityId: best.id, direction: best.dir, sizePct: mand.maxSizePct * cfg.size,
            leverage: Math.max(1, mand.maxLeverage * cfg.lev), reasoning: THESIS, stopLoss: 0.06,
          } })
        }
      }
      return s
    },
  }
}
