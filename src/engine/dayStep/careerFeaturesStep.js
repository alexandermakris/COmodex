import { rollPhasedEvent, phasedEventComplete } from '../phasedEvents.js'
import { mulberry32 } from '../prng.js'
import { COMMODITY_LIST } from '../commodities.js'

// Fifth phase of STEP_MARKET (S9 step 3 — see priceStep.js/positionStep.js/
// worldStep.js/riskStep.js for context). Three independent daily feature
// rolls, grouped together because none depends on the others or on the
// day's P&L: multi-day phased events (F2), Research Arm note resolution
// (career bible Feature 15), and the Junior Trader's own simple trading
// (F7, Partner rank only). Pure: takes today's state, prices, and dayIndex.
export function stepCareerFeaturesPhase(state, prices, dayIndex) {
  // F2: Multi-day phased events — roll for new event, complete old ones
  let newActivePhasedEvent = state.activePhasedEvent
  if (phasedEventComplete({ ...state, dayIndex })) {
    newActivePhasedEvent = null
  }
  if (!newActivePhasedEvent) {
    const rolled = rollPhasedEvent(state)
    if (rolled) {
      newActivePhasedEvent = { eventId: rolled.id, startDay: dayIndex }
    }
  }

  // Career bible Feature 15 — Research Arm. Resolve any pending notes
  // commissioned yesterday: pick directional call based on signals,
  // compute correctness based on overnight price move. Kept on a
  // separate state field (commissionedResearch) so it doesn't collide
  // with the existing block-9 researchNotes scoring system above.
  let newCommissionedResearch = state.commissionedResearch || []
  if (newCommissionedResearch.some(n => !n.resolved)) {
    newCommissionedResearch = newCommissionedResearch.map(n => {
      if (n.resolved) return n
      if (n.commissionedDay >= dayIndex) return n  // not yet due
      const oldPrice = n.priceAtCommission
      const newPrice = prices[n.commodityId]
      if (oldPrice == null || newPrice == null) {
        return { ...n, resolved: true, direction: 'neutral', actualMove: 0, correct: false }
      }
      const actualMove = (newPrice - oldPrice) / oldPrice
      // Analyst "call" is a noisy version of actual direction —
      // base accuracy ~60%, sometimes wrong. Use seed for determinism.
      const seed = (state.seed + n.commissionedDay * 31 + n.commodityId.length) >>> 0
      const noise = ((Math.imul(seed, 0x9e3779b1) >>> 0) / 0xFFFFFFFF) - 0.5
      const flip = noise > 0.20  // ~30% chance analyst flips the call
      const trueDir = actualMove > 0.005 ? 'long' : actualMove < -0.005 ? 'short' : 'neutral'
      const direction = flip
        ? (trueDir === 'long' ? 'short' : trueDir === 'short' ? 'long' : 'neutral')
        : trueDir
      const correct = direction === trueDir && trueDir !== 'neutral'
      return {
        ...n,
        resolved: true,
        direction,
        expectedDirection: direction,
        actualMove,
        correct,
        resolvedDay: dayIndex,
      }
    })
  }

  // F7: Junior trader step — make a simple trade each day (Partner rank only)
  let newJuniorTrader = state.juniorTrader
  if (state.rank === 'partner' && !newJuniorTrader && state.daysPlayed > 0) {
    // Initialise junior trader on first Partner day
    const names = ['Priya Mehta', 'Daniel Osei', 'Sofia Larsson', 'James O\'Brien', 'Yuki Tanaka']
    const jtName = names[(state.seed + dayIndex) % names.length]
    newJuniorTrader = {
      name: jtName,
      startDay: dayIndex,
      pnl: 0,
      trades: [],
      rating: 45,
      startCash: 50000
    }
  }
  if (newJuniorTrader && dayIndex % 3 === 0) {
    // Junior makes a trade every 3 days, biased by rating
    const jtRng = mulberry32((state.seed + dayIndex * 53) >>> 0)
    const jtR = jtRng()
    const commodities = COMMODITY_LIST.map(c => c.id)
    const jtCommodity = commodities[Math.floor(jtR * commodities.length)]
    const jtPrice = prices[jtCommodity] ?? 100
    const jtMove = (jtRng() - 0.50) * 0.08  // ±4% range
    const jtBias = (newJuniorTrader.rating - 50) / 500  // rating-based bias
    const jtFinalMove = jtMove + jtBias
    const jtPnl = jtFinalMove * 5000 * (jtRng() > 0.5 ? 1 : -1)
    newJuniorTrader = {
      ...newJuniorTrader,
      pnl: (newJuniorTrader.pnl || 0) + jtPnl,
      trades: [
        ...((newJuniorTrader.trades || []).slice(-20)),
        { day: dayIndex, commodityId: jtCommodity, direction: jtPnl > 0 ? 'long' : 'short', pnl: jtPnl }
      ]
    }
  }

  return { newActivePhasedEvent, newCommissionedResearch, newJuniorTrader }
}
