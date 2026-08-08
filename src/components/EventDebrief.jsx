import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'

const DEBRIEF_DATA = {
  OPEC_MEETING: {
    what: 'OPEC+ meets to set production quotas for member nations.',
    lesson: 'OPEC compliance above 85% typically supports oil prices. Below 78%, markets worry about oversupply. Always check compliance before OPEC weeks.',
    traderTip: 'Real traders position before the meeting, not after the headline.'
  },
  EIA_REPORT: {
    what: 'The U.S. Energy Information Administration releases weekly crude and product inventory data.',
    lesson: 'A draw (inventories falling) is bullish. A build is bearish. The market reacts most to the surprise vs. consensus expectation.',
    traderTip: 'Check the consensus estimate before the report. A 2mb draw is bearish if consensus expected a 4mb draw.'
  },
  FED_MEETING: {
    what: 'The Federal Reserve sets U.S. interest rates, which affects the USD and real interest rates.',
    lesson: 'Rate hikes strengthen USD — which typically pressures commodity prices (they\'re USD-denominated). Rate cuts do the opposite.',
    traderTip: 'Gold is the most rate-sensitive commodity. When the Fed surprises, gold moves fastest.'
  },
  PMI_RELEASE: {
    what: 'The Purchasing Managers\' Index surveys factory managers on new orders, output, and employment.',
    lesson: 'PMI above 50 = expansion = more industrial demand = bullish copper and energy. Below 50 = contraction.',
    traderTip: 'China\'s PMI matters more than the U.S. for metals. Watch both.'
  },
  GEOPOLITICAL: {
    what: 'A geopolitical event disrupts supply chains, trade routes, or production in a commodity-producing region.',
    lesson: 'Geopolitical spikes are often short-lived. The first move is emotional; the sustained move requires a fundamental change in supply.',
    traderTip: 'Buy the rumour, sell the fact. Geopolitical risk premiums fade quickly once the acute threat passes.'
  }
}

function getDebrief(event) {
  const id = (event?.id || event?.type || '').toUpperCase()
  for (const [key, data] of Object.entries(DEBRIEF_DATA)) {
    if (id.includes(key)) return data
  }
  return null
}

export default function EventDebrief({ event }) {
  const { state } = useStore()
  const [dismissed, setDismissed] = useState(false)
  const debrief = getDebrief(event)
  if (!debrief || dismissed) return null

  // Impact: look at price change implied by the event
  const priceMove = event?.priceImpact || event?.impact || null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        className="card p-4 border-l-4 mt-3 space-y-3"
        style={{ borderColor: '#EEB765' }}
      >
        <div className="flex items-start justify-between">
          <div className="text-micro uppercase tracking-wider text-gold">Market Debrief</div>
          <button onClick={() => setDismissed(true)} className="text-micro text-text-secondary hover:text-text-primary">✕</button>
        </div>

        <div className="space-y-2 text-data">
          <div>
            <span className="text-text-secondary font-semibold">What happened: </span>
            <span className="text-text-secondary">{debrief.what}</span>
          </div>
          <div>
            <span className="text-text-secondary font-semibold">Key lesson: </span>
            <span className="text-text-secondary">{debrief.lesson}</span>
          </div>
          <div className="p-2 bg-bg-secondary rounded border border-gold/20">
            <span className="text-gold font-semibold">Trader insight: </span>
            <span className="text-text-secondary">{debrief.traderTip}</span>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
