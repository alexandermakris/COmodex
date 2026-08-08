import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const COMMODITY_SYMBOLS = { CRUDE: 'CL', NATGAS: 'NG', GOLD: 'XAU', COPPER: 'HG', WHEAT: 'ZW' }

export default function DayTransition({ isVisible, date, dayIndex, prices, prevPrices, onComplete }) {
  const [showOpen, setShowOpen] = useState(false)

  useEffect(() => {
    if (!isVisible) {
      setShowOpen(false)
      return
    }
    // Show "MARKET OPEN" at 500ms, call onComplete at 850ms — a beat, not a wait.
    const t1 = setTimeout(() => setShowOpen(true), 500)
    const t2 = setTimeout(onComplete, 850)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [isVisible])

  const commodityEntries = Object.entries(COMMODITY_SYMBOLS)

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="day-transition"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[999] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center gap-6"
        >
          {/* MARKET CLOSE / MARKET OPEN label */}
          <AnimatePresence mode="wait">
            {!showOpen ? (
              <motion.div
                key="close-label"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ delay: 0.2, duration: 0.2 }}
                className="text-micro uppercase tracking-[0.4em] text-[#EEB765]"
              >
                Market Close
              </motion.div>
            ) : (
              <motion.div
                key="open-label"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="text-micro uppercase tracking-[0.4em] text-[#EEB765]"
              >
                Market Open
              </motion.div>
            )}
          </AnimatePresence>

          {/* Date */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.2 }}
            className="text-3xl font-semibold text-white"
          >
            {date}
          </motion.div>

          {/* Price indicators */}
          <motion.div
            className="flex flex-wrap items-center justify-center gap-6"
          >
            {commodityEntries.map(([commodityId, symbol], i) => {
              const cur = prices?.[commodityId]
              const prev = prevPrices?.[commodityId]
              const hasDelta = cur !== undefined && prev !== undefined
              const up = hasDelta ? cur > prev : null

              return (
                <motion.div
                  key={commodityId}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 + i * 0.04, duration: 0.15 }}
                  className="flex flex-col items-center gap-0.5"
                >
                  <span className="text-micro uppercase tracking-widest text-[#A6A5A9]">{symbol}</span>
                  <span className="mono text-data text-white">
                    {cur !== undefined ? cur.toFixed(2) : '—'}
                  </span>
                  {hasDelta && (
                    <span className={`text-micro font-semibold ${up ? 'text-[#48BB78]' : 'text-[#FC8181]'}`}>
                      {up ? '▲' : '▼'}
                    </span>
                  )}
                </motion.div>
              )
            })}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
