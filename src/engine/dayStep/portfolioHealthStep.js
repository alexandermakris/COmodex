import { mulberry32 } from '../prng.js'
import { currentPnL } from '../pnl.js'

// Chain-B satellite phases of STEP_MARKET (S9 step 3 — see priceStep.js/
// positionStep.js/worldStep.js/riskStep.js/careerFeaturesStep.js/
// dailyRhythmStep.js/dayCloseStep.js/weeklyTrackersStep.js/storyStep.js/
// socialStep.js/progressionStep.js/deskLifeStep.js/complianceStep.js for
// context).

// Client portfolio live return update (Block 13). Pure: today's state,
// stepped prices, post-auto positions/cash, dayIndex.
export function stepClientPortfolioPhase(state, { prices, postAutoCash, postAutoPositions, dayIndex }) {
  // Compute equity once for all portfolio calculations
  const portfolioEquity = postAutoCash + currentPnL({ ...state, positions: postAutoPositions, prices })
  let newClientPortfolios = (state.clientPortfolios || []).map(p => {
    if (p.status !== 'active') return p
    const currentReturnPct = (portfolioEquity - p.startEquity) / Math.max(1, p.startEquity)
    const currentDrawdownPct = Math.max(0, (p.peakEquity || p.startEquity) - portfolioEquity) / Math.max(1, p.peakEquity || p.startEquity)
    const newPeak = Math.max(p.peakEquity || p.startEquity, portfolioEquity)
    let status = p.status
    if (currentDrawdownPct > p.maxDrawdownPct) status = 'breached'
    if (dayIndex > p.deadlineDay) status = currentReturnPct >= p.targetReturnPct ? 'met' : 'expired'
    return { ...p, currentReturnPct, currentDrawdownPct, peakEquity: newPeak, status }
  })
  // Roll for new client portfolio offer (~1/60 days at junior+)
  let newPendingClientPortfolio = state.pendingClientPortfolio
  const cpRankOk = ['junior','trader','senior','vp','partner'].includes(state.rank)
  if (!newPendingClientPortfolio && cpRankOk && newClientPortfolios.filter(p=>p.status==='active').length < 3) {
    const cpRng = mulberry32((state.seed + dayIndex * 443) >>> 0)()
    if (cpRng < 0.017) {
      const CLIENTS = [
        { id: `pension_${dayIndex}`, clientName: 'Meridian Pension Fund', type: 'conservative', targetReturnPct: 0.06, maxDrawdownPct: 0.04, allocation: 0.10 },
        { id: `family_${dayIndex}`,  clientName: 'Hargreaves Family Office', type: 'balanced',   targetReturnPct: 0.10, maxDrawdownPct: 0.08, allocation: 0.15 },
        { id: `macro_${dayIndex}`,   clientName: 'Apex Macro Fund', type: 'aggressive', targetReturnPct: 0.18, maxDrawdownPct: 0.15, allocation: 0.20 },
      ]
      const c = CLIENTS[Math.floor(cpRng * 30) % CLIENTS.length]
      newPendingClientPortfolio = { ...c, startDay: dayIndex, deadlineDay: dayIndex + 120, startEquity: portfolioEquity, peakEquity: portfolioEquity, currentReturnPct: 0, currentDrawdownPct: 0, status: 'active' }
    }
  }

  return { newClientPortfolios, newPendingClientPortfolio }
}
