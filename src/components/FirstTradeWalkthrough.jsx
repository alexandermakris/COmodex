import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'

const STEPS = [
  {
    title: 'Welcome to the trading floor.',
    body: "Before you do anything today, let's place your first trade. A trade is a bet on whether a commodity price will go up (long) or down (short). You risk a portion of your book — your total capital — on that bet.",
    button: 'Got it →',
  },
  {
    title: 'Pick your commodity.',
    body: "You trade five commodities: Crude Oil (CL), Natural Gas (NG), Gold (XAU), Copper (HG), and Wheat (ZW). Each is driven by different factors. For your first trade, crude oil is the most talked-about. Scroll down to the Markets section and click on Crude Oil.",
    button: 'OK →',
  },
  {
    title: 'Set your position.',
    body: "In the trade modal: Direction = Long (betting price rises) or Short (betting price falls). Size = what % of your book you're risking. Start with 5% — that's £500 of your £10,000. Stop-loss = your maximum loss. Set it to 7%. This means if crude falls 7% against you, the trade closes automatically.",
    button: 'Understood →',
  },
  {
    title: 'Write your reasoning.',
    body: "Before you confirm, write ONE sentence about why you're making this trade. Example: 'OPEC compliance is tight and geo risk is elevated — bullish crude.' This habit is what separates traders from gamblers. The journal records it and grades you on it.",
    button: 'Place my first trade →',
  },
]

export default function FirstTradeWalkthrough() {
  const { state, dispatch } = useStore()
  const [step, setStep] = useState(0)

  if (state.firstTradeDone || state.daysPlayed > 2) return null

  const dismiss = () => dispatch({ type: 'MARK_FIRST_TRADE_DONE' })

  const handleButton = () => {
    if (step < STEPS.length - 1) {
      setStep(s => s + 1)
    } else {
      dismiss()
    }
  }

  const current = STEPS[step]

  return (
    <div className="fixed inset-0 z-[80] bg-black/70 flex items-center justify-center p-4">
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.97 }}
          transition={{ duration: 0.22 }}
          className="card max-w-md w-full p-7 border border-[#EEB765]/40"
          style={{ boxShadow: '0 0 40px rgba(238,183,101,0.15)' }}
        >
          {/* Header row */}
          <div className="flex items-start justify-between gap-4 mb-1">
            <div className="text-micro uppercase tracking-widest text-[#EEB765] font-semibold">
              Step {step + 1} of {STEPS.length}
            </div>
            <button
              onClick={dismiss}
              className="text-micro text-text-secondary hover:text-text-primary flex-none leading-none"
              aria-label="Skip walkthrough"
            >
              Skip ✕
            </button>
          </div>

          {/* Title */}
          <div className="mt-3 text-h font-semibold leading-snug text-text-primary">
            {current.title}
          </div>

          {/* Body */}
          <p className="mt-3 text-body leading-relaxed text-text-secondary">
            {current.body}
          </p>

          {/* Progress dots */}
          <div className="flex gap-1.5 mt-6 mb-5">
            {STEPS.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                  i <= step ? 'bg-[#EEB765]' : 'bg-bg-secondary'
                }`}
              />
            ))}
          </div>

          {/* CTA button */}
          <div className="flex justify-end">
            <button onClick={handleButton} className="btn-primary">
              {current.button}
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
