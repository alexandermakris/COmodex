import { mulberry32 } from '../prng.js'
import { FIRMS } from '../../data/firms.js'
import { pickLegacyTrader, buildLegacyHeadhunterOffer } from '../legacyTraders.js'

// Fourth phase of STEP_MARKET (S9 step 3 — see priceStep.js/positionStep.js/
// worldStep.js for context). Book- and career-risk tracking for the day:
// the headhunter-offer roll (F5), crisis-mode drawdown detection (F1), and
// the low-equity firing-warning mechanic. Pure: takes today's state, the
// stepped prices, the post-auto-management positions/cash, and dayIndex.
export function stepRiskPhase(state, { prices, postAutoCash, postAutoPositions, dayIndex }) {
  // F5: Headhunter roll — ~1/60 chance per day, only for Analyst II+
  let newHeadhunterOffer = state.headhunterOffer
  if (!newHeadhunterOffer && !state.headhunterOffer) {
    const headhunterRoll = (mulberry32((state.seed + dayIndex * 31) >>> 0))()
    const eligible = ['analyst_ii', 'analyst_iii', 'vp', 'partner'].includes(state.rank)
    if (eligible && headhunterRoll < 0.016 && state.daysPlayed > 60) {
      // Pick a rival firm that isn't the player's current firm
      const allFirmIds = Object.keys(FIRMS).filter(id => id !== state.firmId)
      const targetFirmId = allFirmIds[Math.floor(headhunterRoll * 31) % allFirmIds.length]
      const targetFirm = FIRMS[targetFirmId]
      // Half the time, the offer invokes a legacy trader if one exists.
      const legacy = (headhunterRoll < 0.008)
        ? pickLegacyTrader(state.name, dayIndex * 13)
        : null
      if (legacy && targetFirm) {
        newHeadhunterOffer = buildLegacyHeadhunterOffer(legacy, { id: targetFirmId, name: targetFirm.name }, state.salary)
      } else {
        const salaryBump = 1.25 + headhunterRoll * 0.25  // 25-50% bump
        newHeadhunterOffer = {
          firmId: targetFirmId,
          newSalary: Math.round((state.salary ?? 40000) * salaryBump / 1000) * 1000,
          pitch: targetFirm
            ? `${targetFirm.name} has been watching your desk. They're offering you a seat with a meaningful step up.`
            : 'A rival firm has made an approach. The terms are attractive.'
        }
      }
    }
  }

  // F1: Crisis mode — track peak equity, detect 15% drawdown
  const currentEquity = postAutoCash + ((() => {
    let p = 0
    for (const pos of postAutoPositions) {
      if (pos.type === 'spread') {
        const curA = prices[pos.legA] ?? pos.entryPriceA
        const curB = prices[pos.legB] ?? pos.entryPriceB
        p += ((curA - pos.entryPriceA) / pos.entryPriceA) * pos.notional
        p -= ((curB - pos.entryPriceB) / pos.entryPriceB) * pos.notional
      } else if (pos.type === 'option') {
        // options P&L is 0 until expiry (premium already deducted)
      } else {
        const cur = prices[pos.commodityId]
        if (cur && pos.entryPrice) {
          const move = (cur - pos.entryPrice) / pos.entryPrice
          p += move * pos.notional * (pos.direction === 'long' ? 1 : -1)
        }
      }
    }
    return p
  })())
  const newPeakEquity = Math.max(state.peakEquity || state.initialCash, currentEquity)
  let newCrisisMode = state.crisisMode
  // Enter crisis if equity drops 15% below peak (and we're past the first month)
  if (!newCrisisMode && state.daysPlayed > 20 && state.peakEquity && currentEquity < state.peakEquity * 0.85) {
    newCrisisMode = {
      startDay: dayIndex,
      recoveryDeadline: dayIndex + 5,
      triggerEquity: currentEquity,
      peakEquity: state.peakEquity
    }
  }
  // Exit crisis if equity recovers to 90% of peak
  if (newCrisisMode && currentEquity >= state.peakEquity * 0.90) {
    newCrisisMode = null
  }

  // Track low-equity days for firing mechanic
  const currentEquityCheck = postAutoCash
  const lowThreshold = (state.initialCash || 50000) * 0.25
  let newLowEquityDays = state.lowEquityDays || 0
  let newPendingFiring = state.pendingFiring
  if (currentEquityCheck < lowThreshold) {
    newLowEquityDays = newLowEquityDays + 1
    if (newLowEquityDays >= 3 && !newPendingFiring) {
      newPendingFiring = {
        day: state.dayIndex + 1,
        reason: 'Your book has been below 25% of starting equity for 3 consecutive days. The MD has requested a meeting.',
        equityAtTrigger: currentEquityCheck,
      }
    }
  } else {
    newLowEquityDays = 0
    // Clear firing only if equity recovered meaningfully (above 50%)
    if (currentEquityCheck > (state.initialCash || 50000) * 0.5) {
      newPendingFiring = null
    }
  }

  return { newHeadhunterOffer, newPeakEquity, newCrisisMode, newLowEquityDays, newPendingFiring }
}
