// FirstTimeNameModal.jsx
// Part of the 90-Second First Trade flow (Career bible Feature 1).
//
// Triggers ONCE: after a brand-new player closes their FIRST trade. The
// player has been carrying a default name ("Trader") through that first
// trade — now the desk asks them for the real one. Framed as the desk's
// HR paperwork rather than as a character builder, so it feels like a
// micro-moment, not a screen.
//
// Save effects:
//   • updates state.name via SET_TRADER_NAME (carries firstTradeNamed)
//   • writes the name to the player profile (cross-mode identity)
//
// After submit: the modal disappears. The player is in their normal
// game flow. Day-3 upgrade screen (Era/Archetype/City) is a separate
// feature and not handled here.

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { updateProfile, hasProfile } from '../state/playerProfile.js'
import { sfx } from '../utils/sound.js'

// Don't fire while the player is mid-flow on another modal (promotion,
// retirement, etc.). The Game component already gates those — this just
// guards against a paranoid render order.
function shouldShow(state) {
  if (state.firstTradeNamed) return false                  // already named
  if ((state.closedTrades?.length || 0) === 0) return false // no trade yet
  if (state.daysPlayed > 5) return false                    // too late, give up
  if (hasProfile() && state.name && state.name !== 'Trader' && state.name !== 'Analyst') {
    return false                                             // they already have a real name from somewhere
  }
  return true
}

export default function FirstTimeNameModal() {
  const { state, dispatch } = useStore()
  const [name, setName] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [visible, setVisible] = useState(false)

  // 800ms delay after the first close so the trade-close flash gets to
  // play first — the modal interrupts the wrong moment if it's too fast.
  useEffect(() => {
    if (!shouldShow(state)) {
      setVisible(false)
      return
    }
    const id = setTimeout(() => { setVisible(true); sfx.modalSpring() }, 800)
    return () => clearTimeout(id)
  }, [state.closedTrades?.length, state.firstTradeNamed])

  function submit() {
    const clean = name.trim()
    if (clean.length < 2) return
    setConfirming(true)
    // Save the name in two places: the engine state (for the run) and the
    // cross-mode player profile (so Leagues/Competitions also see this name).
    dispatch({ type: 'SET_TRADER_NAME', name: clean })
    try {
      updateProfile({ name: clean })
    } catch (e) {
      console.warn('profile name save failed', e)
    }
    setTimeout(() => setVisible(false), 600)
  }

  function handleKey(e) {
    if (e.key === 'Enter' && name.trim().length >= 2 && !confirming) submit()
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-md flex items-center justify-center p-5"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 240, damping: 22 }}
            className="w-full max-w-md rounded-3xl p-8"
            style={{
              background: 'linear-gradient(165deg, #14110A 0%, #071017 100%)',
              border: '1px solid rgba(238,183,101,0.30)',
              boxShadow: '0 24px 60px -16px rgba(0,0,0,0.75), 0 0 0 1px rgba(238,183,101,0.10) inset',
            }}
          >
            {/* Eyebrow */}
            <div
              className="mb-3"
              style={{
                color: 'rgba(232,197,107,0.85)',
                fontSize: 11,
                letterSpacing: '0.32em',
                textTransform: 'uppercase',
                fontWeight: 500,
              }}
            >
              The desk · paperwork
            </div>

            {/* Hero copy — framed as the desk asking, not as a builder */}
            <h2
              className="mb-3"
              style={{
                color: '#EEB765',
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 28,
                lineHeight: 1.15,
                fontWeight: 500,
                letterSpacing: '-0.01em',
              }}
            >
              We need a name for the paperwork.
            </h2>
            <p
              style={{ color: '#D3D2D2', fontSize: 15, lineHeight: 1.55, marginBottom: 24 }}
            >
              Welcome to the desk. The MD wants to know what to call you.
            </p>

            {/* Input */}
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 30))}
              onKeyDown={handleKey}
              placeholder="Your name"
              autoFocus
              disabled={confirming}
              className="w-full px-5 py-4 rounded-xl text-center"
              style={{
                background: '#050B13',
                border: '1px solid #282D33',
                color: '#FCFBFA',
                fontSize: 22,
                fontFamily: "'Playfair Display', Georgia, serif",
                fontWeight: 500,
                outline: 'none',
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = 'rgba(238,183,101,0.60)')}
              onBlur={(e) => (e.currentTarget.style.borderColor = '#282D33')}
            />

            <div className="text-[11px] mt-2 text-center" style={{ color: '#85858A' }}>
              You can change this later from the profile screen.
            </div>

            {/* CTA */}
            <motion.button
              onClick={submit}
              disabled={name.trim().length < 2 || confirming}
              whileHover={name.trim().length >= 2 && !confirming ? { scale: 1.015 } : {}}
              whileTap={name.trim().length >= 2 && !confirming ? { scale: 0.97 } : {}}
              className="w-full mt-7 rounded-full font-semibold"
              style={{
                padding: '16px 24px',
                background:
                  name.trim().length >= 2 && !confirming
                    ? 'linear-gradient(to bottom, #F2C778, #EEB765)'
                    : '#181D22',
                color: name.trim().length >= 2 && !confirming ? '#050B13' : '#5F6165',
                fontSize: 16,
                letterSpacing: '0.01em',
                boxShadow:
                  name.trim().length >= 2 && !confirming
                    ? '0 12px 36px -8px rgba(238,183,101,0.42), 0 0 0 1px rgba(255,224,102,0.30) inset'
                    : 'none',
                border: 'none',
                cursor: name.trim().length >= 2 && !confirming ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s ease',
              }}
            >
              {confirming ? 'Welcome to the desk.' : 'File it →'}
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
