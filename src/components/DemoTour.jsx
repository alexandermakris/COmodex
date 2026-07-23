import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { gold, surface, text } from '../styles/tokens.js'

// On-rails Career demo for booth/fair use (BACKLOG item 10). Reads the live
// store and walks a first-timer through one full loop: read the morning brief,
// open a trade, close it, end the day. Steps 1-3 auto-advance by detecting the
// matching state change, so the card never gets ahead of the player. A demo
// career sets demoMode (persistence disabled) — this overlay self-gates on it.

const STEPS = [
  {
    id: 'brief',
    title: 'Read the morning brief',
    body: 'Every day opens with a market brief — the news, the catalyst, and where your book sits. Skim it, then tap Next.',
    manual: true,
  },
  {
    id: 'open',
    title: 'Open your first trade',
    body: 'Pick a commodity, choose long or short, size it, and place the trade. Go long if you think price rises, short if you think it falls.',
  },
  {
    id: 'close',
    title: 'Close the position',
    body: 'Now close it to bank the profit or loss. Timing the exit is half the job.',
  },
  {
    id: 'endday',
    title: 'End the day',
    body: 'Advance to tomorrow. The market moves, events fire, and your P&L updates. Keep trading — a promotion is waiting.',
  },
]

export default function DemoTour({ onExit }) {
  const { state } = useStore()
  const [stepIndex, setStepIndex] = useState(0)
  const [skipped, setSkipped] = useState(false)

  // Baselines captured once so we detect *changes*, not absolute counts.
  const baseline = useRef({
    positions: (state.positions || []).length,
    closed: (state.closedTrades || []).length,
    days: state.daysPlayed || 0,
  })

  const step = STEPS[stepIndex]
  const done = stepIndex >= STEPS.length

  // Auto-advance the detection-driven steps.
  useEffect(() => {
    if (skipped || done || !step || step.manual) return
    const positions = (state.positions || []).length
    const closed = (state.closedTrades || []).length
    const days = state.daysPlayed || 0
    if (step.id === 'open' && positions > baseline.current.positions) {
      setStepIndex(i => i + 1)
    } else if (step.id === 'close' && closed > baseline.current.closed) {
      setStepIndex(i => i + 1)
    } else if (step.id === 'endday' && days > baseline.current.days) {
      setStepIndex(i => i + 1)
    }
  }, [state.positions?.length, state.closedTrades?.length, state.daysPlayed, stepIndex, skipped, done, step])

  if (!state.demoMode) return null

  return (
    <>
      {/* Persistent exit affordance — always visible while the demo runs. */}
      <button
        onClick={onExit}
        className="fixed top-3 right-3 z-[60] rounded-full px-3 py-1.5 text-[11px] font-mono tracking-wide"
        style={{
          background: surface.raised,
          border: `1px solid ${gold.edge}`,
          color: gold.base,
        }}
      >
        Exit demo
      </button>

      {/* Guided-tour hint card. Skipping hides only this, not the exit chip. */}
      <AnimatePresence>
        {!skipped && !done && step && (
          <>
            {/* Non-blocking vignette — clicks pass through so the player can
                actually operate the game underneath. */}
            <div className="fixed inset-0 z-[55] pointer-events-none"
              style={{ boxShadow: `inset 0 0 200px 40px ${gold.glow}` }} />
            <motion.div
              key={step.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.28 }}
              className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[60] w-[min(92vw,420px)] pointer-events-auto"
            >
              <div
                className="rounded-2xl p-4 shadow-2xl"
                style={{ background: surface.raisedHi, border: `1px solid ${gold.edge}` }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="text-[10px] font-mono uppercase tracking-[0.28em]"
                    style={{ color: gold.base }}
                  >
                    Guided tour · {stepIndex + 1}/{STEPS.length}
                  </span>
                  <button
                    onClick={() => setSkipped(true)}
                    className="text-[11px] font-mono"
                    style={{ color: text.faint }}
                  >
                    Skip tour
                  </button>
                </div>
                <div className="text-base font-semibold mb-1" style={{ color: text.hi }}>
                  {step.title}
                </div>
                <div className="text-[13px] leading-relaxed" style={{ color: text.body }}>
                  {step.body}
                </div>
                {step.manual && (
                  <button
                    onClick={() => setStepIndex(i => i + 1)}
                    className="mt-3 w-full rounded-full py-2 text-[13px] font-semibold"
                    style={{ background: gold.base, color: surface.deep }}
                  >
                    Next
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Completion card once the full loop is done. */}
      <AnimatePresence>
        {!skipped && done && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[60] w-[min(92vw,420px)] pointer-events-auto"
          >
            <div
              className="rounded-2xl p-4 shadow-2xl text-center"
              style={{ background: surface.raisedHi, border: `1px solid ${gold.edge}` }}
            >
              <div className="text-base font-semibold mb-1" style={{ color: gold.base }}>
                That's the loop.
              </div>
              <div className="text-[13px] leading-relaxed mb-3" style={{ color: text.body }}>
                Read, trade, close, advance. Keep going and you'll be promoted before long.
              </div>
              <button
                onClick={() => setSkipped(true)}
                className="w-full rounded-full py-2 text-[13px] font-semibold"
                style={{ background: gold.base, color: surface.deep }}
              >
                Got it
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
