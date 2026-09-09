// CareerTransition.jsx — a short full-screen cinematic beat between two
// stages of career onboarding (e.g. "profile complete -> recruitment begins",
// or "offer accepted -> welcome to the firm"). Modeled on PromotionCeremony's
// timed-sequence/skip pattern, simplified to a handful of text beats.

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const SERIF = "'Playfair Display', Georgia, serif"
const GOLD_BRIGHT = '#E4C078'
const INK = { ground: '#0A0908', txtBody: '#EDE8DE', txtFaint: '#8E8B86', edgeB: '#2E2921' }

const BEAT_MS = 1900

/** beats: [{ eyebrow?, headline, sub? }] */
export default function CareerTransition({ beats, onComplete }) {
  const [i, setI] = useState(0)

  useEffect(() => {
    if (i >= beats.length - 1) {
      const t = setTimeout(onComplete, BEAT_MS)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setI(n => n + 1), BEAT_MS)
    return () => clearTimeout(t)
  }, [i, beats.length, onComplete])

  const beat = beats[i]

  return (
    <div onClick={onComplete} className="fixed inset-0 z-[100] flex items-center justify-center cursor-pointer"
      style={{ background: INK.ground }}>
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} style={{ textAlign: 'center', maxWidth: 700 }}>
          {beat.eyebrow && (
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.32em', color: GOLD_BRIGHT, marginBottom: 18 }}>
              {beat.eyebrow}
            </div>
          )}
          <div style={{ fontFamily: SERIF, fontSize: 40, fontWeight: 600, color: INK.txtBody, lineHeight: 1.2 }}>
            {beat.headline}
          </div>
          {beat.sub && (
            <div style={{ fontSize: 14, color: INK.txtFaint, marginTop: 16, letterSpacing: '0.02em' }}>{beat.sub}</div>
          )}
        </motion.div>
      </AnimatePresence>
      <div style={{ position: 'absolute', bottom: 30, left: 0, right: 0, textAlign: 'center', fontSize: 10,
        letterSpacing: '0.2em', color: INK.edgeB }}>click to continue</div>
    </div>
  )
}
