// CinematicNewsFlash — full-screen briefly-held flash that fires when a
// MAJOR news event arrives (very high or very low multiplier). Plays once
// per event id to introduce it dramatically, then steps aside so the
// regular news ticker takes over for the reaction window.
//
// Auto-dismisses after ~1.4s. Tap-to-skip earlier.

import React, { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function CinematicNewsFlash({ flash, onDismiss }) {
  useEffect(() => {
    if (!flash) return
    const t = setTimeout(onDismiss, 1500)
    return () => clearTimeout(t)
  }, [flash, onDismiss])

  if (!flash) return null

  const isBullish = flash.tone === 'good'
  const colour = isBullish ? '#48BB78' : '#FC8181'
  const tone = isBullish ? 'BREAKING' : 'WARNING'
  const arrow = isBullish ? '▲' : '▼'

  return (
    <AnimatePresence>
      <motion.div
        key={flash.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={onDismiss}
        className="fixed inset-0 z-[55] flex items-center justify-center px-6 cursor-pointer pointer-events-auto"
        style={{
          background:
            `radial-gradient(ellipse at center, ${colour}33 0%, rgba(0,0,0,0.85) 70%)`,
          backdropFilter: 'blur(2px)',
        }}
      >
        {/* Letterbox */}
        <motion.div
          initial={{ height: 0 }}
          animate={{ height: 56 }}
          transition={{ duration: 0.35 }}
          className="absolute top-0 left-0 right-0 bg-black"
        />
        <motion.div
          initial={{ height: 0 }}
          animate={{ height: 56 }}
          transition={{ duration: 0.35 }}
          className="absolute bottom-0 left-0 right-0 bg-black"
        />

        <div className="text-center max-w-2xl">
          {/* Tone badge */}
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.4 }}
            className="text-[11px] font-bold uppercase tracking-[0.5em] mb-3"
            style={{ color: colour, textShadow: `0 0 12px ${colour}` }}
          >
            ⚡ {tone} ⚡
          </motion.div>

          {/* Big arrow */}
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3, type: 'spring', stiffness: 220, damping: 18 }}
            className="text-6xl sm:text-8xl font-bold mb-2"
            style={{
              color: colour,
              fontFamily: "'Playfair Display', Georgia, serif",
              textShadow: `0 0 32px ${colour}`,
            }}
          >
            {arrow}
          </motion.div>

          {/* Commodity */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45 }}
            className="text-[10px] tracking-[0.5em] text-[#C8A84B]/70 uppercase mb-2"
          >
            {flash.commodity === '*' ? 'Cross-asset' : flash.commodity}
          </motion.div>

          {/* Headline */}
          <motion.h2
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.5 }}
            className="text-[#F7FAFC] mb-4"
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: 'clamp(1.25rem, 4vw, 2rem)',
              textShadow: '0 0 16px rgba(0,0,0,0.7)',
            }}
          >
            {flash.headline}
          </motion.h2>

          {/* Multiplier */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.7, type: 'spring', stiffness: 280, damping: 20 }}
            className="font-mono text-2xl sm:text-3xl"
            style={{ color: colour, textShadow: `0 0 20px ${colour}` }}
          >
            ×{flash.multiplier.toFixed(2)}
          </motion.div>

          {/* Side cues — radiating shockwave rings */}
          <Shockwave colour={colour} />
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

function Shockwave({ colour }) {
  return (
    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
      {[0, 0.25, 0.5].map((delay, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0.7, scale: 0 }}
          animate={{ opacity: 0, scale: 4 }}
          transition={{ duration: 1.4, delay, ease: 'easeOut' }}
          className="absolute rounded-full"
          style={{
            width: 80,
            height: 80,
            border: `2px solid ${colour}`,
            boxShadow: `0 0 20px ${colour}`,
          }}
        />
      ))}
    </div>
  )
}
