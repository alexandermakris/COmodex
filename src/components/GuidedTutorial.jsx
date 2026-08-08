import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'

const tutorials = {
  0: {
    title: "Welcome to the trading floor.",
    steps: [
      "Every morning starts with the Brief — read it carefully. It tells you what moved overnight and why.",
      "The Brief mentions variables like OPEC compliance, geo risk, and PMI. These drive commodity prices.",
      "Your job today: read the brief, then open ONE position in Markets. Size it small — 5% of your book.",
      "After you've placed the trade, click 'Next Day' to advance. That's the core loop.",
    ],
    action: "Read the brief above, make your first trade, then advance the day.",
  },
  1: {
    title: "Day 2: Events happen. React fast.",
    steps: [
      "Shock events can fire any day — pipeline explosions, OPEC surprises, harvest failures.",
      "When an event card appears, you have 45 seconds to acknowledge it. Read the headline and think: is my position helped or hurt?",
      "You don't have to close — but events are your signal to check your stop-loss levels.",
      "Check your P&L in the top bar. It shows your open position mark-to-market.",
    ],
    action: "If you see an event card today, read it fully before acknowledging.",
  },
  2: {
    title: "Day 3: Research before you trade.",
    steps: [
      "Go to the Intel tab → Research Panel. You can spend 15 energy to get a directional hint on any variable.",
      "Research tells you things like: 'EIA storage draw expected this week' — that's a buy signal for crude.",
      "In real commodity trading, research is what separates traders from gamblers. Build the habit.",
      "Your energy resets each day. Use it for Research and trading — don't waste it.",
    ],
    action: "Before placing any trade today, do at least one Research action in Intel.",
  },
  3: {
    title: "Day 4: Manage your risk.",
    steps: [
      "Every position should have a stop-loss. In the trade modal, set it to 5-10% below your entry.",
      "A stop-loss automatically closes your position if it moves against you beyond your threshold. It's your safety net.",
      "Professional traders define their maximum loss BEFORE they enter a trade — not after.",
      "Check your Positions panel. If any positions don't have stops set, consider adding them via a new trade.",
    ],
    action: "Make sure every open position has a stop-loss defined.",
  },
  4: {
    title: "Day 5: Review and reflect.",
    steps: [
      "After 5 days you have real data. Go to Stats → Behaviour Analytics to see your trading patterns.",
      "Check your Trade Archive — every closed trade has a grade (A-D). What's your process quality?",
      "The game tracks compliance warnings, win rate, and decision quality — these affect your rank progression.",
      "You're ready to trade independently. The tutorial is done — but keep using Intel, Research, and writing reasoning for every trade.",
    ],
    action: "Review your Stats page and Trade Archive before advancing today.",
  },
}

export default function GuidedTutorial() {
  const { state, dispatch } = useStore()
  const tp = state.tutorialProgress || { day: 1, dismissed: false, completedDays: [] }
  const [collapsed, setCollapsed] = useState(false)

  // Only show for first 5 played days and if not dismissed
  if (tp.dismissed || state.daysPlayed > 5) return null

  const tutorialDay = Math.min(state.daysPlayed, 4)
  const tutorial = tutorials[tutorialDay]
  if (!tutorial) return null

  // Day label: 1-indexed for the UI
  const displayDay = tutorialDay + 1

  return (
    <AnimatePresence>
      <motion.div
        key="guided-tutorial"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="border-l-4 border-[#EEB765] bg-[#1A1F2E] rounded-lg overflow-hidden mb-3"
        style={{ boxShadow: '0 2px 16px rgba(238,183,101,0.08)' }}
      >
        {/* Header row */}
        <div
          className="flex items-center justify-between px-4 py-3 cursor-pointer select-none"
          onClick={() => setCollapsed(c => !c)}
        >
          <div className="flex items-center gap-3">
            <span className="text-micro mono uppercase tracking-widest text-[#EEB765] font-semibold">
              Day {displayDay} of 5 — Training
            </span>
            <span className="text-micro text-text-secondary hidden sm:inline">·</span>
            <span className="text-micro text-text-secondary hidden sm:inline">{tutorial.title}</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={e => { e.stopPropagation(); dispatch({ type: 'DISMISS_TUTORIAL' }) }}
              className="text-micro text-text-secondary hover:text-loss transition-colors underline"
            >
              Dismiss tutorial
            </button>
            <span className="text-text-secondary text-micro select-none">
              {collapsed ? '▸' : '▾'}
            </span>
          </div>
        </div>

        {/* Collapsible body */}
        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.div
              key="body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-4">
                {/* Title (visible on mobile where header subtitle is hidden) */}
                <div className="text-data font-semibold text-text-primary mb-3 sm:hidden">{tutorial.title}</div>

                {/* Steps */}
                <ol className="space-y-2 mb-4">
                  {tutorial.steps.map((step, i) => (
                    <li key={i} className="flex gap-3 text-micro text-text-secondary leading-relaxed">
                      <span className="mono text-[#EEB765] font-semibold shrink-0 w-4">{i + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>

                {/* Action line */}
                <div className="bg-[#EEB765]/10 border border-[#EEB765]/20 rounded px-3 py-2 mb-4">
                  <span className="text-micro font-semibold text-[#EEB765]">Today: </span>
                  <span className="text-micro text-text-primary">{tutorial.action}</span>
                </div>

                {/* CTA */}
                <div className="flex items-center justify-between">
                  <span className="text-micro text-text-secondary">
                    {state.daysPlayed < 5
                      ? `${5 - state.daysPlayed} training day${5 - state.daysPlayed !== 1 ? 's' : ''} remaining`
                      : 'Training complete after today'}
                  </span>
                  {/* "Got it" dismisses the tutorial. Previously it dispatched
                      ADVANCE_TUTORIAL_DAY, which updated tutorialProgress.day
                      but didn't change what this component displayed (the
                      display reads state.daysPlayed). Net effect: the card
                      stayed on screen, looking broken. Same action for both
                      day-buckets now — players can re-open by starting a
                      new career. */}
                  <button
                    onClick={() => dispatch({ type: 'DISMISS_TUTORIAL' })}
                    className="btn-primary text-micro"
                  >
                    {displayDay >= 5 ? 'Finish training' : 'Got it — dismiss'}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AnimatePresence>
  )
}
