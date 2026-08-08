// WhereWereYouCard.jsx
// Career bible Feature 8 — full-screen card that surfaces a scripted
// memorable moment from data/whereWereYouMoments.js when one fires.
//
// Mounted by DailyLoop; gated on state.pendingWhereWereYou (an id).
// Dismissing dispatches MARK_WHERE_WERE_YOU_SEEN which sets the per-
// moment flag so it never fires again for this save.

import React, { useEffect } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { WHERE_WERE_YOU_MOMENTS, flagFieldFor } from '../data/whereWereYouMoments.js'
import { sfx } from '../utils/sound.js'

export default function WhereWereYouCard() {
  const { state, dispatch } = useStore()
  const id = state.pendingWhereWereYou
  useEffect(() => { if (id) sfx.cinematic() }, [id])
  if (!id) return null
  const moment = WHERE_WERE_YOU_MOMENTS.find(m => m.id === id)
  if (!moment) return null

  function dismiss() {
    dispatch({
      type: 'MARK_WHERE_WERE_YOU_SEEN',
      flag: flagFieldFor(id),
    })
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="fixed inset-0 z-[88] flex flex-col items-center justify-center px-6"
      style={{
        background:
          `radial-gradient(ellipse at center, ${moment.accent}24 0%, #050B13 55%, #050810 100%)`,
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 0.9, scale: 1 }}
        transition={{ duration: 1.1, delay: 0.2 }}
        style={{
          fontSize: 'clamp(64px, 12vw, 120px)',
          color: moment.accent,
          textShadow: `0 0 80px ${moment.accent}88`,
          lineHeight: 1,
          marginBottom: 40,
        }}
      >
        {moment.glyph}
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.55, duration: 0.7 }}
        style={{
          color: moment.accent,
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: '0.36em',
          textTransform: 'uppercase',
          marginBottom: 24,
          textAlign: 'center',
        }}
      >
        {moment.eyebrow}
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.75, duration: 0.7 }}
        style={{
          fontFamily: "'Playfair Display', Georgia, serif",
          color: '#FCFBFA',
          fontSize: 'clamp(36px, 6vw, 64px)',
          lineHeight: 1.05,
          letterSpacing: '-0.02em',
          fontWeight: 500,
          textAlign: 'center',
          marginBottom: 28,
          maxWidth: 22 + 'ch',
        }}
      >
        {moment.headline}
      </motion.h1>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.1, duration: 0.7 }}
        style={{
          color: '#D3D2D2',
          fontFamily: "'Playfair Display', Georgia, serif",
          fontSize: 'clamp(16px, 1.8vw, 20px)',
          lineHeight: 1.55,
          fontStyle: 'italic',
          textAlign: 'center',
          maxWidth: 52 + 'ch',
          marginBottom: 48,
        }}
      >
        {moment.body}
      </motion.p>

      <motion.button
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.5, duration: 0.5 }}
        onClick={dismiss}
        style={{
          padding: '16px 36px',
          borderRadius: 9999,
          background: `linear-gradient(180deg, ${moment.accent}, ${moment.accent}DD)`,
          color: '#050B13',
          fontFamily: "'Playfair Display', Georgia, serif",
          fontSize: 16,
          fontWeight: 600,
          letterSpacing: '0.02em',
          border: 'none',
          boxShadow: `0 12px 40px -10px ${moment.accent}88`,
          cursor: 'pointer',
        }}
      >
        {moment.closeLabel || 'On.'}
      </motion.button>
    </motion.div>
  )
}
