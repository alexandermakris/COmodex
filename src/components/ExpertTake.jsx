import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { generateExpertTake } from '../engine/expertTake.js'

const BIAS_COLOUR = { long: '#1F7A43', short: '#BE3A2B', neutral: '#586A5B' }
const CONF_LABEL = { high: 'Strong', medium: 'Moderate', low: 'Tentative' }

export default function ExpertTake() {
  const { state } = useStore()
  const [open, setOpen] = useState(false)
  const takes = generateExpertTake(state)

  return (
    <div className="mt-3">
      <button
        onClick={() => setOpen(s => !s)}
        className="flex items-center gap-2 text-data text-text-secondary hover:text-gold transition-colors"
      >
        <span className="text-base">💡</span>
        <span>{open ? 'Hide' : 'Show'} expert positioning bias</span>
        <span className="text-micro">{open ? '▾' : '▸'}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-3 space-y-2">
              {takes.map((t, i) => (
                <div key={i} className="card p-3 border-l-2 flex items-start gap-3" style={{ borderColor: BIAS_COLOUR[t.bias] }}>
                  <div className="flex-none">
                    <div className="mono text-micro font-bold" style={{ color: BIAS_COLOUR[t.bias] }}>
                      {t.bias.toUpperCase()}
                    </div>
                    <div className="mono text-micro text-text-secondary">{t.symbol}</div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-data font-semibold">{t.commodity}
                      <span className="ml-2 text-micro text-text-secondary font-normal">{CONF_LABEL[t.confidence]} signal</span>
                    </div>
                    <div className="text-data text-text-secondary mt-0.5 leading-relaxed">{t.reasoning}</div>
                  </div>
                </div>
              ))}
              {takes.length === 0 && (
                <div className="card p-3 text-data text-text-secondary">No strong directional signals today. Mixed fundamentals — consider staying flat.</div>
              )}
              <div className="text-micro text-text-secondary opacity-60 italic px-1">
                This reflects how traders might read today's data — not a trade recommendation. Think critically before positioning.
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
