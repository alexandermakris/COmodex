// Tutorial gate. Introduces mechanics the first time they become relevant:
// - on career start: explain the daily loop
// - on first rank-up: explain leverage + max size expanding
// - on first open of World Map: explain fleet markers
// - on first compliance flag: explain the shadow that follows you
// Each tutorial fires at most once and is remembered in state.tutorialSeen.

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'

export const TUTORIALS = {
  firstDay: {
    title: 'Welcome to the desk',
    body:
`Every day follows the same rhythm: morning brief → a situation → any scheduled events → trading window → end-of-day.

The brief is procedural — it reads the same variables that drive prices, so listen. Your stats grow by trading with stated reasoning and closing well.`
  },
  firstPromotion: {
    title: 'Your size expands',
    body:
`Your rank controls max position size, max leverage, and how many positions you can hold at once.

More size means bigger swings — both ways. The MD notices the big wins and the career-defining losses. They do not notice paper-cuts.`
  },
  firstWorldMap: {
    title: 'Every cargo is a story',
    body:
`The dots on this map are real voyages, each with an origin, a destination, an ETA, and a status. When a chokepoint closes, half the fleet diverts — and your freight variable jumps.

Hover a ship for its cargo and contract counterparty.`
  },
  firstCompliance: {
    title: 'Compliance remembers',
    body:
`A compliance flag is permanent. It does not decay. It will surface in the morning brief weeks later, it will influence the MD's tone, and it will change which situations appear.

Most traders get one. The good ones only get one.`
  },
  firstRivalLead: {
    title: "You're not alone on the board",
    body:
`Three named rivals trade alongside you. Their returns are driven by the same world you are — momentum traders do well in trending tape, macro types do well when real rates move, contrarians feed on mean reversion.

Passing them up the board is a milestone in itself.`
  }
}

export default function TutorialGate({ id, children }) {
  const { state, dispatch } = useStore()
  const seen = !!state.tutorialSeen?.[id]
  const tut = TUTORIALS[id]
  if (!tut || seen) return children || null
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center px-4">
        <motion.div
          initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          className="card max-w-lg w-full p-6 border-gold/50" style={{ boxShadow: '0 0 30px rgba(238,183,101,0.15)' }}>
          <div className="text-text-secondary text-micro uppercase tracking-[0.25em]">Learn the ropes</div>
          <div className="text-h font-semibold mt-1">{tut.title}</div>
          <p className="mt-3 text-body whitespace-pre-line leading-relaxed text-text-primary">{tut.body}</p>
          <div className="flex justify-end mt-4">
            <button onClick={() => dispatch({ type: 'MARK_TUTORIAL_SEEN', id })} className="btn-primary">
              Got it
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
