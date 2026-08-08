// PartnerRetirementCinematic.jsx — Career v2 Batch C: a named partner
// at the player's firm announces retirement. The slot opens above the
// player. Full-screen ceremony moment.

import React, { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { FIRMS } from '../data/firms.js'
import { sfx } from '../utils/sound.js'

export default function PartnerRetirementCinematic() {
  const { state, dispatch } = useStore()
  const payload = state.pendingPartnerRetirement
  useEffect(() => { if (payload) sfx.cinematic() }, [!!payload])
  if (!payload) return null
  const firm = FIRMS[payload.firmId]
  const isVp = state.rank === 'vp'

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[85] flex items-center justify-center p-4"
        style={{ background: 'rgba(5,8,16,0.92)' }}
      >
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-3xl w-full max-w-2xl overflow-hidden"
          style={{
            background: 'linear-gradient(165deg, #14110A 0%, #071017 60%, #050810 100%)',
            border: '1px solid rgba(238,183,101,0.55)',
            boxShadow: '0 24px 60px -16px rgba(238,183,101,0.20)',
          }}
        >
          <div className="px-8 py-9 text-center">
            <div className="mb-3" style={{ color: '#F2C778', fontSize: 11, letterSpacing: '0.32em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
              Partner retirement · {firm?.shortName || 'the firm'}
            </div>
            <div style={{ fontSize: 38, marginBottom: 12 }}>👑</div>
            <h1 style={{ color: '#FCFBFA', fontFamily: 'Playfair Display, serif', fontSize: 'clamp(2rem, 5vw, 2.8rem)', fontWeight: 500, lineHeight: 1.05, letterSpacing: '-0.02em', marginBottom: 14 }}>
              {payload.partnerName} is stepping down.
            </h1>
            <p style={{ color: '#D3D2D2', fontFamily: 'Playfair Display, serif', fontSize: 15, lineHeight: 1.55, marginBottom: 22 }}>
              An institution leaves the desk. The partners convene in the boardroom. There is one chair to fill, and three names being discussed.
            </p>
            {isVp && (
              <div
                className="px-4 py-3 rounded-xl mb-5"
                style={{ background: 'rgba(238,183,101,0.10)', border: '1px solid rgba(238,183,101,0.45)' }}
              >
                <div style={{ color: '#F2C778', fontSize: 10, letterSpacing: '0.24em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace', marginBottom: 4 }}>
                  Slot above you
                </div>
                <div style={{ color: '#FCFBFA', fontFamily: 'Playfair Display, serif', fontSize: 14 }}>
                  A Partner seat at {firm?.shortName || 'the firm'} is open. Your name will be in the room.
                </div>
              </div>
            )}
            <button
              onClick={() => { dispatch({ type: 'DISMISS_PARTNER_RETIREMENT' }); sfx.click() }}
              className="px-5 py-2.5 rounded-full font-medium"
              style={{
                background: '#EEB765', color: '#050B13',
                fontFamily: 'JetBrains Mono, monospace', fontSize: 13,
                letterSpacing: '0.06em', textTransform: 'uppercase',
              }}
            >
              Acknowledge →
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
