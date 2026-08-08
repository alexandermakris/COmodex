import React from 'react'
import { motion } from 'framer-motion'

function generateMissedEvents(daysMissed, state) {
  const commodityMoves = ['CRUDE', 'GOLD', 'NATGAS', 'COPPER', 'WHEAT']
  const events = []
  const count = Math.min(daysMissed, 4)

  const templates = [
    (c) => `${c} fell ${(Math.random() * 3 + 1).toFixed(1)}% after unexpected inventory build`,
    (c) => `${c} spiked to a ${Math.floor(Math.random() * 3) + 2}-week high on supply concerns`,
    (c) => `${c} volatility spiked ahead of scheduled report`,
    (c) => `${c} edged ${(Math.random() * 2 + 0.5).toFixed(1)}% ${Math.random() > 0.5 ? 'higher' : 'lower'} on macro data`,
    () => 'Federal Reserve comments moved precious metals markets broadly',
    () => 'USD strengthened, pressuring commodity prices across the board',
    () => 'OPEC+ signalled output policy unchanged — markets digested cautiously',
    () => 'Geopolitical tensions briefly spiked energy markets before easing',
  ]

  // Use a stable seed derived from daysMissed to avoid re-renders flickering
  for (let i = 0; i < count; i++) {
    const commodity = commodityMoves[i % commodityMoves.length]
    const templateIndex = (i + daysMissed) % templates.length
    const template = templates[templateIndex]
    events.push(template(commodity))
  }
  return events
}

function formatCurrency(n) {
  const abs = Math.abs(n)
  const sign = n >= 0 ? '+' : '-'
  return `${sign}£${abs.toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
}

export default function WhileYouWereAway({ daysMissed, state, onDismiss }) {
  const events = generateMissedEvents(daysMissed, state)

  const openPositions = state?.positions?.filter(p => !p.closed) || []
  const openPnl = openPositions.reduce((sum, p) => sum + (p.unrealisedPnl || p.pnl || 0), 0)

  // "What do I need to know" — top priorities
  const priorities = []
  if (openPositions.length > 0) {
    priorities.push(`Review your ${openPositions.length} open position${openPositions.length > 1 ? 's' : ''} — markets moved while you were away`)
  }
  if (state?.pendingPromotion || state?.promotionPending) {
    priorities.push('A promotion may be waiting — check your objectives')
  }
  if (!priorities.length) {
    priorities.push('Check today\'s market brief and look for new opportunities')
  }
  if (priorities.length < 2) {
    priorities.push('Review the morning brief for any high-conviction setups')
  }

  const dayWord = daysMissed === 1 ? 'day' : 'days'

  return (
    <div className="min-h-screen bg-[#0D1117] flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="w-full max-w-md"
      >
        {/* Header */}
        <div className="mb-8 text-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="text-[#7C8085] text-xs tracking-widest uppercase mb-2"
          >
            Welcome back
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.5 }}
            className="text-2xl font-bold text-[#E6E4E2]"
          >
            You were gone {daysMissed} {dayWord}.
          </motion.h1>
        </div>

        {/* What you missed */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="card p-4 mb-4"
        >
          <div className="text-xs text-[#7C8085] uppercase tracking-widest font-semibold mb-3">
            Here's what you missed:
          </div>
          <ul className="space-y-2">
            {events.map((event, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + i * 0.1, duration: 0.4 }}
                className="flex items-start gap-2 text-sm text-[#A6A5A9]"
              >
                <span className="text-[#EEB765] mt-0.5 shrink-0">•</span>
                <span>{event}</span>
              </motion.li>
            ))}
          </ul>
        </motion.div>

        {/* Open positions status */}
        {openPositions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75, duration: 0.5 }}
            className="card p-4 mb-4"
          >
            <div className="text-xs text-[#7C8085] uppercase tracking-widest font-semibold mb-2">
              Your positions
            </div>
            {openPositions.slice(0, 3).map((pos, i) => {
              const posName = (pos.commodity || pos.name || 'Position').replace(/_/g, ' ')
              const dir = pos.direction === 'short' ? 'Short' : 'Long'
              const posPnl = pos.unrealisedPnl || pos.pnl || 0
              return (
                <div key={i} className="flex justify-between items-center py-1.5 border-b border-[#1a2030] last:border-0">
                  <span className="text-sm text-[#E6E4E2]">
                    {posName} <span className="text-[#7C8085] text-xs">({dir})</span>
                  </span>
                  <span className={`text-sm font-mono font-semibold ${posPnl >= 0 ? 'text-[#68D391]' : 'text-[#FC8181]'}`}>
                    {formatCurrency(posPnl)}
                  </span>
                </div>
              )
            })}
            {openPositions.length > 3 && (
              <div className="text-xs text-[#7C8085] mt-1">
                +{openPositions.length - 3} more positions
              </div>
            )}
            <div className="text-xs text-[#A6A5A9] mt-3 italic">
              The market waits for no one — but your positions were held.
            </div>
          </motion.div>
        )}

        {/* No open positions reassurance */}
        {openPositions.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75, duration: 0.5 }}
            className="card p-4 mb-4"
          >
            <div className="text-sm text-[#A6A5A9] italic">
              No open positions — the market waits for no one, but you're flat and ready.
            </div>
          </motion.div>
        )}

        {/* What to check */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 0.5 }}
          className="card p-4 mb-6"
        >
          <div className="text-xs text-[#7C8085] uppercase tracking-widest font-semibold mb-3">
            What do I need to know?
          </div>
          <ul className="space-y-2">
            {priorities.map((p, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-[#E6E4E2]">
                <span className="text-[#EEB765] font-bold shrink-0">{i + 1}.</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.05, duration: 0.5 }}
          className="text-center"
        >
          <button
            onClick={onDismiss}
            className="btn-primary w-full py-3 text-base"
          >
            Get back to your desk →
          </button>
        </motion.div>
      </motion.div>
    </div>
  )
}
