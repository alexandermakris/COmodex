// CareerArcCinematic.jsx — Career 50 Tier 6: shared cinematic for all
// four narrative arcs (Scandal, Whistleblower, Recession, M&A).
// Reads state.pendingCareerArc and renders the payload.

import React, { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { sfx } from '../utils/sound.js'

export default function CareerArcCinematic() {
  const { state, dispatch } = useStore()
  const payload = state.pendingCareerArc
  useEffect(() => { if (payload) sfx.cinematic() }, [!!payload])
  if (!payload) return null

  function choose(opt) {
    dispatch({ type: 'RESOLVE_CAREER_ARC', arcId: payload.id, choice: opt.id, impact: opt.impact })
    sfx.modalSpring()
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[90] flex items-center justify-center p-4"
        style={{ background: 'rgba(5,8,16,0.92)' }}
      >
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-3xl w-full max-w-2xl overflow-hidden"
          style={{
            background: `linear-gradient(165deg, ${payload.accent}22 0%, #FCF8EE 60%, #F5EEDC 100%)`,
            border: `1px solid ${payload.accent}88`,
            boxShadow: '0 24px 60px -16px rgba(0,0,0,0.6)',
          }}
        >
          <div className="px-7 py-7">
            <div className="mb-2" style={{ color: payload.accent, fontSize: 10, letterSpacing: '0.32em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
              {payload.eyebrow}
            </div>
            <h2 style={{ color: '#17271B', fontFamily: 'Playfair Display, serif', fontSize: 'clamp(1.7rem, 4vw, 2.2rem)', fontWeight: 500, lineHeight: 1.1, marginBottom: 16 }}>
              {payload.title}
            </h2>
            <p style={{ color: '#2E3C30', fontFamily: 'Playfair Display, serif', fontSize: 15, lineHeight: 1.55, marginBottom: 22, whiteSpace: 'pre-line' }}>
              {payload.body}
            </p>
            <div className="flex flex-col gap-2">
              {payload.options.map(opt => (
                <button
                  key={opt.id}
                  onClick={() => choose(opt)}
                  className="text-left px-4 py-3 rounded-xl transition-colors"
                  style={{ background: 'rgba(13,18,32,0.6)', border: '1px solid rgba(45,55,72,0.6)' }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = payload.accent)}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(45,55,72,0.6)')}
                >
                  <div style={{ color: '#17271B', fontFamily: 'Playfair Display, serif', fontSize: 15, fontWeight: 500 }}>
                    {opt.label}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
