import { mulberry32 } from '../prng.js'
import { currentPnL } from '../pnl.js'

// Seventeenth phase of STEP_MARKET (S9 step 3 — see priceStep.js for
// context, docs/design/STEP_MARKET_PHASE_MAP.md block 16). The chain-B
// pivot: the ONLY place in the day step that mutates the running cash
// total (postAutoCash += pnl on legacy-trade settlement). The phase takes
// postAutoCash in and returns the updated value — the reducer reassigns
// its own `let` with the result, and every post-mutation reader
// (challenge drawdown, client portfolios, annual report, personal
// metrics, the final cash: field) must stay positioned after this call.
export function stepLegacyTradePhase(state, { prices, postAutoCash, postAutoPositions, dayIndex }) {
  // ---- Block 10: Legacy trade offer (Partner rank, 5+ years) ----
  let newLegacyTradeOffer = state.legacyTradeOffer
  let newLegacyTradeResult = state.legacyTradeResult
  const careerYears = Math.floor((dayIndex - 365) / 365)
  if (!newLegacyTradeOffer && !newLegacyTradeResult && state.rank === 'partner' && careerYears >= 5 && state.daysPlayed > 10) {
    const legRng = mulberry32((state.seed + dayIndex * 317) >>> 0)()
    if (legRng < 0.005) {
      const LEGACY_TEMPLATES = [
        { commodity: 'GOLD', direction: 'long', tradeName: 'The Golden Summit', narrative: "The desk has been building toward this for two years. The macro is aligned, the positioning is clean, and the window is open. This is the trade that defines your book — and your name." },
        { commodity: 'CRUDE', direction: 'short', tradeName: 'The Black Swan Short', narrative: "Everyone is long. Everyone is wrong. You've seen the data, run the models, heard the whispers from Houston. The crowded trade is about to unwind — and you can be on the right side of it." },
        { commodity: 'COPPER', direction: 'long', tradeName: 'The Green Metal Play', narrative: "Fifteen years of under-investment, a decade of demand growth, and one commodity sitting at the crossroads of it all. This isn't a trade. It's a thesis that's been waiting for the right moment." },
      ]
      const t = LEGACY_TEMPLATES[Math.floor(legRng * 30) % LEGACY_TEMPLATES.length]
      newLegacyTradeOffer = { ...t, stake: 0.50, deadline: dayIndex + 7 }
    }
  }
  // Settle legacy trade if accepted (resolution happens next step)
  if (newLegacyTradeOffer?.accepted && !newLegacyTradeResult) {
    const commodity = newLegacyTradeOffer.commodity
    const entryPrice = newLegacyTradeOffer.entryPrice ?? prices[commodity]
    if (entryPrice) {
      const currentPrice = prices[commodity]
      const rawMove = (currentPrice - entryPrice) / entryPrice
      const move = newLegacyTradeOffer.direction === 'long' ? rawMove : -rawMove
      const equity = postAutoCash + currentPnL({ ...state, positions: postAutoPositions, prices })
      const pnl = move * equity * newLegacyTradeOffer.stake
      const won = pnl > 0
      const legacyScore = Math.round(Math.min(100, Math.max(10,
        50 + move * 200 + (state.stats?.decision ?? 0) * 0.2
      )))
      const EPITAPHS = {
        true: [
          "The trade that proved everything. It will be talked about at this firm for a generation.",
          "When the market moved, you were already there. That's not luck — that's a career built right.",
          "Some traders see the market. You read it. This was the moment that made the difference.",
        ],
        false: [
          "Even the greatest traders have a loss that shaped them. This was yours.",
          "The market humbled you. But you stood in front of it — and that, in itself, is something.",
          "Not every legacy trade goes your way. What matters is what you built before it, and what you build after.",
        ],
      }
      const epitaphList = EPITAPHS[won ? 'true' : 'false']
      const epitaph = epitaphList[Math.floor(Math.random() * epitaphList.length)]
      newLegacyTradeResult = { tradeName: newLegacyTradeOffer.tradeName, pnl, move, won, legacyScore, epitaph }
      newLegacyTradeOffer = null
      postAutoCash += pnl
    }
  }
  // Expire offer past deadline
  if (newLegacyTradeOffer && !newLegacyTradeOffer.accepted && dayIndex > newLegacyTradeOffer.deadline) {
    newLegacyTradeOffer = null
  }

  return { newLegacyTradeOffer, newLegacyTradeResult, postAutoCash }
}
