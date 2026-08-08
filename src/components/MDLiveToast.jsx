// MDLiveToast.jsx
// Career bible Feature 3 (toast form) — the MD reacts in real time to
// every trade close with a one-line message in the bottom-right corner.
//
// Watches state.closedTrades; when a new trade lands, picks a reaction
// via engine/mdReactions.pickReaction() and shows a toast. Auto-dismisses
// after 6 seconds; click to dismiss earlier.
//
// Bible's persistent strip + click-to-expand into MDWeeklyConversation
// are deferred — this is the minimum-viable Live MD.

import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { pickReaction } from '../engine/mdReactions.js'
import { sfx } from '../utils/sound.js'

const BUCKET_TONE = {
  bigWin:    { accent: '#48BB78', glyph: '✓' },
  win:       { accent: '#68D391', glyph: '·' },
  breakEven: { accent: '#A6A5A9', glyph: '–' },
  loss:      { accent: '#FC8181', glyph: '·' },
  bigLoss:   { accent: '#FEB2B2', glyph: '!' },
}

export default function MDLiveToast() {
  const { state } = useStore()
  const lastSeenCountRef = useRef((state.closedTrades || []).length)
  const [active, setActive] = useState(null)  // { reaction, key }
  const keyRef = useRef(0)
  const dismissTimerRef = useRef(null)

  useEffect(() => {
    const count = (state.closedTrades || []).length
    if (count <= lastSeenCountRef.current) return
    lastSeenCountRef.current = count
    const last = state.closedTrades[count - 1]
    if (!last) return
    const reaction = pickReaction(state, last)
    if (!reaction) return
    keyRef.current += 1
    setActive({ reaction, key: keyRef.current })
    sfx.click()
    if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current)
    dismissTimerRef.current = setTimeout(() => setActive(null), 6000)
    return () => {
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current)
    }
  }, [state.closedTrades?.length])

  // Reset the tracking count when the player starts a fresh game (closedTrades
  // length jumps back to 0 or shrinks).
  useEffect(() => {
    const count = (state.closedTrades || []).length
    if (count < lastSeenCountRef.current) lastSeenCountRef.current = count
  }, [state.closedTrades?.length])

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 z-[60] pointer-events-none">
      <AnimatePresence>
        {active && (
          <motion.button
            key={active.key}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            onClick={() => setActive(null)}
            className="pointer-events-auto block text-left max-w-xs rounded-2xl px-4 py-3"
            style={{
              background: 'linear-gradient(160deg, #14110A 0%, #071017 100%)',
              border: `1px solid ${(BUCKET_TONE[active.reaction.bucket] || BUCKET_TONE.win).accent}55`,
              boxShadow: `0 14px 38px -14px ${(BUCKET_TONE[active.reaction.bucket] || BUCKET_TONE.win).accent}55, 0 1px 0 0 rgba(255,255,255,0.04) inset`,
            }}
          >
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold leading-none shrink-0"
                style={{
                  background: (BUCKET_TONE[active.reaction.bucket] || BUCKET_TONE.win).accent + '22',
                  color: (BUCKET_TONE[active.reaction.bucket] || BUCKET_TONE.win).accent,
                  border: `1px solid ${(BUCKET_TONE[active.reaction.bucket] || BUCKET_TONE.win).accent}66`,
                }}
              >
                {(BUCKET_TONE[active.reaction.bucket] || BUCKET_TONE.win).glyph}
              </span>
              <span
                style={{
                  color: '#EEB765',
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: '0.24em',
                  textTransform: 'uppercase',
                }}
              >
                {active.reaction.mdName} · MD
              </span>
            </div>
            <div
              style={{
                color: '#FCFBFA',
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 15,
                fontStyle: 'italic',
                lineHeight: 1.4,
              }}
            >
              “{active.reaction.text}”
            </div>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}
