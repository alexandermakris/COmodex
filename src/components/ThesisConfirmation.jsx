// ThesisConfirmation.jsx — shown when a trade closes with a thesis written.
// Profit: "THESIS CONFIRMED" — celebrates the call and reinforces the learning.
// Loss:   "THESIS CHALLENGED" — teaches without punishing.
// Props: { trade, onDismiss }

import React from 'react'
import { motion } from 'framer-motion'

// ── thesis explanation generators ────────────────────────────────────────────

const PROFIT_EXPLANATIONS = {
  CRUDE: {
    long:  'Supply concerns translated directly into price action. Your read on the market fundamentals was accurate.',
    short: 'Demand weakness played out as you expected. Oversupply pressure drove the move in your favour.',
  },
  NATGAS: {
    long:  'Storage draws and seasonal demand delivered the squeeze you positioned for. The thesis held.',
    short: 'Mild temperatures and surplus supply validated your bearish read on the winter outlook.',
  },
  GOLD: {
    long:  'Safe-haven demand drove gold higher as you anticipated. The macro environment played perfectly into your thesis.',
    short: 'Risk appetite returned to markets, pressuring gold exactly as your thesis anticipated.',
  },
  WHEAT: {
    long:  'Crop concerns and export demand tightened supply. Your read on the fundamentals paid off.',
    short: 'Bumper harvest expectations weighed on prices — your thesis identified the right supply signal.',
  },
  COPPER: {
    long:  'Industrial demand from China and supply constraints drove the move. Your macro thesis proved correct.',
    short: 'Growth fears and inventory builds pressured copper as you anticipated.',
  },
}

const LOSS_EXPLANATIONS = {
  CRUDE: {
    long:  'Despite supply concerns, demand destruction and OPEC flexibility absorbed the bullish catalyst. Markets priced in more than the fundamentals supported.',
    short: 'Unexpected supply disruptions countered the bearish thesis. Geopolitical risk re-priced the market.',
  },
  NATGAS: {
    long:  'Warmer-than-expected weather and storage builds capped the upside. The seasonal trade did not materialise.',
    short: 'A colder snap and stronger industrial demand pushed against the bearish thesis. Timing was the enemy.',
  },
  GOLD: {
    long:  'Dollar strength and rising real yields weighed on gold despite the macro uncertainty you identified. The risk-off move did not follow through.',
    short: 'Inflation concerns and central bank buying provided unexpected support. The safe-haven bid held.',
  },
  WHEAT: {
    long:  'Competing export offers and improved crop estimates resolved the supply scare. Prices corrected.',
    short: 'Drought concerns emerged after you positioned. Production risk was repriced higher than your thesis allowed for.',
  },
  COPPER: {
    long:  'Stimulus disappointment and inventory re-builds weighed on copper. The demand recovery took longer than priced.',
    short: 'A surprise demand surge from infrastructure spending ran against the bearish thesis.',
  },
}

const GENERIC_PROFIT = 'The market moved in your direction. Your thesis identified the right catalyst at the right time.'
const GENERIC_LOSS   = 'The market moved against your thesis. An unexpected factor changed the balance — note it for next time.'

function getExplanation(commodity, direction, isProfit) {
  const map   = isProfit ? PROFIT_EXPLANATIONS : LOSS_EXPLANATIONS
  const sym   = (commodity || '').toUpperCase()
  const dir   = (direction || '').toLowerCase()
  const entry = map[sym]
  if (entry) return entry[dir] || (isProfit ? GENERIC_PROFIT : GENERIC_LOSS)
  return isProfit ? GENERIC_PROFIT : GENERIC_LOSS
}

function getLearningMoment(isProfit, commodity, direction) {
  if (isProfit) {
    const lines = [
      'When your thesis aligns with price action, size matters. Consider whether you were positioned well enough.',
      `${commodity} responded to the fundamental you identified. Build that pattern into your playbook.`,
      'A confirmed thesis is not luck — it is process. Repeat the research discipline that got you here.',
      'Note what triggered the move. The same catalyst will appear again in a different commodity.',
    ]
    return lines[Math.floor(Math.random() * lines.length)]
  } else {
    const lines = [
      'Even correct macro reads can be early. Time the thesis, not just the direction.',
      'Consider what you missed. One variable shifted the outcome — find it in the price history.',
      'A losing trade with a reasoned thesis is still a higher-quality decision than a random one.',
      'Risk management protected you from a worse outcome. Review your stop placement.',
    ]
    return lines[Math.floor(Math.random() * lines.length)]
  }
}

// ── outcome metrics ───────────────────────────────────────────────────────────

function buildOutcomeText(trade) {
  const { commodity, direction, pnl, entryPrice, exitPrice, openedDay, exitDay } = trade
  const days    = exitDay && openedDay ? exitDay - openedDay : null
  const pctMove = entryPrice && exitPrice
    ? ((exitPrice - entryPrice) / entryPrice) * 100
    : null

  const sign    = pnl >= 0 ? '+' : ''
  const dirWord = direction === 'long' ? 'rose' : 'fell'

  let text = commodity ? `${commodity}` : 'The market'

  if (pctMove !== null) {
    text += ` ${dirWord} ${pctMove >= 0 ? '+' : ''}${pctMove.toFixed(1)}%`
  }

  if (days) text += ` over ${days} day${days !== 1 ? 's' : ''}`
  text += `. Your ${direction} position captured ${sign}£${Math.round(Math.abs(pnl)).toLocaleString()}.`

  return text
}

// ── main component ────────────────────────────────────────────────────────────

export default function ThesisConfirmation({ trade, onDismiss }) {
  if (!trade?.thesis) return null

  const isProfit = trade.pnl > 0

  const explanation   = getExplanation(trade.commodity, trade.direction, isProfit)
  const learningMoment = getLearningMoment(isProfit, trade.commodity, trade.direction)
  const outcomeText   = buildOutcomeText(trade)

  // Colour palette
  const borderColour   = isProfit ? 'border-[#A07D18]/50' : 'border-[#BE3A2B]/30'
  const headerColour   = isProfit ? 'text-[#2E9D5A]'       : 'text-[#F6AD55]'
  const headerBg       = isProfit ? 'bg-[#2E9D5A]/10'      : 'bg-[#F6AD55]/10'
  const headerBorder   = isProfit ? 'border-[#2E9D5A]/30'  : 'border-[#F6AD55]/30'
  const badgeText      = isProfit ? '✓ THESIS CONFIRMED'   : '⚡ THESIS CHALLENGED'
  const btnLabel       = isProfit ? 'Nice call →'          : 'Noted. Move on →'

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center px-4"
      onClick={onDismiss}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className={`w-full max-w-md bg-[#FCF8EE] rounded-xl border ${borderColour} shadow-2xl overflow-hidden`}
        onClick={e => e.stopPropagation()}
      >
        {/* Header badge */}
        <div className={`${headerBg} border-b ${headerBorder} px-6 py-4 flex items-center gap-3`}>
          <div>
            <div className={`text-micro uppercase tracking-widest font-semibold ${headerColour}`}>
              {badgeText}
            </div>
            <div className="text-data text-[#2E3C30] font-semibold mt-0.5">
              {trade.commodity} — {trade.direction}
            </div>
          </div>
          <div className={`ml-auto mono text-h font-bold ${isProfit ? 'text-[#2E9D5A]' : 'text-[#BE3A2B]'}`}>
            {trade.pnl >= 0 ? '+' : ''}£{Math.round(Math.abs(trade.pnl)).toLocaleString()}
          </div>
        </div>

        <div className="px-6 py-5 space-y-4">

          {/* Player's thesis */}
          <div className="rounded-lg border-l-2 border-[#A07D18]/60 pl-3 py-1">
            <div className="text-micro text-[#A07D18] uppercase tracking-wider mb-1">Your thesis</div>
            <p className="text-data text-text-secondary italic leading-relaxed">
              "{trade.thesis}"
            </p>
          </div>

          {/* Outcome */}
          <div>
            <div className="text-micro text-text-secondary uppercase tracking-wider mb-1">What happened</div>
            <p className="text-data text-[#2E3C30] leading-snug">{outcomeText}</p>
          </div>

          {/* Why it worked / what went against */}
          <div>
            <div className="text-micro text-text-secondary uppercase tracking-wider mb-1">
              {isProfit ? 'Why it worked' : 'What went against you'}
            </div>
            <p className="text-data text-text-secondary leading-snug">{explanation}</p>
          </div>

          {/* Learning moment */}
          <div className={`rounded-lg p-3 border ${isProfit ? 'border-[#A07D18]/20 bg-[#A07D18]/5' : 'border-border bg-bg-secondary'}`}>
            <div className={`text-micro uppercase tracking-wider mb-1 ${isProfit ? 'text-[#A07D18]' : 'text-text-secondary'}`}>
              Learning moment
            </div>
            <p className="text-data text-[#2E3C30] leading-snug">{learningMoment}</p>
          </div>

        </div>

        {/* CTA */}
        <div className="px-6 pb-6">
          <button
            onClick={onDismiss}
            className={`w-full py-3 rounded-lg font-semibold text-data tracking-wide transition-colors ${
              isProfit
                ? 'bg-[#A07D18] text-[#FCF8EE] hover:bg-[#D4B85A]'
                : 'bg-bg-secondary border border-border text-[#2E3C30] hover:bg-[#EBE0C6]'
            }`}
          >
            {btnLabel}
          </button>
        </div>
      </motion.div>
    </div>
  )
}
