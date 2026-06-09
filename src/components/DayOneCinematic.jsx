// DayOneCinematic.jsx
// Career bible Feature 2 — the prologue cinematic that opens day 1 of every
// Career save. Four to five slides, click-to-advance (or auto-advance after
// 7s), full-screen, gold serif over warm-dark. Frames the era + city + MD +
// the player's seat before the first brief lands.
//
// Lifecycle:
//   Mounted by DailyLoop when state.daysPlayed === 0 AND !state.cinematicSeen.
//   Once dismissed, MARK_CINEMATIC_SEEN sets the flag so it never re-fires
//   for this save. A future feature can add "rewatch from settings."
//
// Visual choices:
//   No photography (bible flagged this as a hard dependency). Typographic
//   slides — Playfair Display + per-era / per-city accent colour + a single
//   glyph (emoji or unicode) as visual anchor. Inspired by Mad Men title
//   cards and Disco Elysium's opening typography. Deliberately premium, not
//   "tutorial-y."

import React, { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { CITIES } from '../data/cities.js'
import { getEra } from '../data/eras.js'
import { buildSlides } from '../data/cinematicSlides.js'
import { sfx } from '../utils/sound.js'

const SLIDE_MS = 7000  // auto-advance after this. Click also advances.

export default function DayOneCinematic() {
  const { state, dispatch } = useStore()
  const [idx, setIdx] = useState(0)
  const [closing, setClosing] = useState(false)

  useEffect(() => { sfx.cinematic() }, [])

  const city = CITIES[state.cityId] || null
  const era = getEra(state.era) || null
  const slides = useMemo(() => buildSlides(state, city, era), [state.cityId, state.era])
  const slide = slides[idx]

  // Auto-advance — disabled while closing so the dismiss animation can play
  useEffect(() => {
    if (closing) return
    const t = setTimeout(() => {
      if (idx < slides.length - 1) setIdx(idx + 1)
      else dismiss()
    }, SLIDE_MS)
    return () => clearTimeout(t)
  }, [idx, closing, slides.length])

  function next() {
    if (closing) return
    if (idx < slides.length - 1) setIdx(idx + 1)
    else dismiss()
  }

  function dismiss() {
    if (closing) return
    setClosing(true)
    setTimeout(() => {
      dispatch({ type: 'MARK_CINEMATIC_SEEN' })
    }, 350)
  }

  if (!slide) return null

  const progress = (idx + 1) / slides.length

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: closing ? 0 : 1 }}
      transition={{ duration: 0.35 }}
      className="fixed inset-0 z-[95] flex flex-col items-stretch select-none cursor-pointer"
      style={{
        background:
          `radial-gradient(ellipse at center, ${slide.accent}18 0%, #F5EEDC 55%, #F5EEDC 100%)`,
      }}
      onClick={next}
    >
      {/* Top bar — film-style title-card frame */}
      <div
        className="px-6 pt-6 pb-3 flex items-center justify-between"
        style={{ borderBottom: `1px solid ${slide.accent}33` }}
      >
        <div
          className="flex items-center gap-2.5"
          style={{ color: slide.accent }}
        >
          <span style={{ fontSize: 18, lineHeight: 1 }}>{slide.glyph}</span>
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.36em',
              textTransform: 'uppercase',
            }}
          >
            COmodex · prologue
          </span>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); dismiss() }}
          className="text-[11px] transition-colors"
          style={{
            color: 'rgba(160,174,192,0.7)',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            fontFamily: "'JetBrains Mono', ui-monospace, monospace",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = '#A07D18')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(160,174,192,0.7)')}
        >
          Skip intro →
        </button>
      </div>

      {/* The slide itself — full-screen typographic moment */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 sm:px-12 text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.key}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-4xl"
          >
            {/* Glyph anchor */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 0.9, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.1 }}
              style={{
                fontSize: 'clamp(56px, 10vw, 96px)',
                lineHeight: 1,
                marginBottom: 32,
                color: slide.accent,
                textShadow: `0 0 64px ${slide.accent}66`,
              }}
            >
              {slide.glyph}
            </motion.div>

            {/* Eyebrow */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              style={{
                color: slide.accent,
                fontSize: 13,
                fontWeight: 600,
                letterSpacing: '0.36em',
                textTransform: 'uppercase',
                marginBottom: 24,
              }}
            >
              {slide.eyebrow}
            </motion.div>

            {/* Headline — Playfair, big, generous tracking */}
            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                color: '#17271B',
                fontSize: 'clamp(28px, 5vw, 52px)',
                lineHeight: 1.15,
                fontWeight: 500,
                letterSpacing: '-0.02em',
                marginBottom: 28,
                maxWidth: 28 + 'ch',
                marginLeft: 'auto',
                marginRight: 'auto',
              }}
            >
              {slide.headline}
            </motion.h1>

            {/* Sub — italic, muted */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.95, duration: 0.6 }}
              style={{
                color: 'rgba(203,213,224,0.75)',
                fontFamily: "'Playfair Display', Georgia, serif",
                fontStyle: 'italic',
                fontSize: 'clamp(15px, 1.8vw, 19px)',
                lineHeight: 1.5,
                maxWidth: 56 + 'ch',
                marginLeft: 'auto',
                marginRight: 'auto',
              }}
            >
              {slide.sub}
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom bar — slide counter + progress + click hint */}
      <div
        className="px-6 pb-6 pt-4 flex items-center justify-between"
        style={{ borderTop: `1px solid ${slide.accent}33` }}
      >
        <div className="flex items-center gap-2">
          {slides.map((_, i) => (
            <div
              key={i}
              className="h-[2px] rounded-full transition-all duration-500"
              style={{
                width: i === idx ? 36 : 16,
                background: i <= idx ? slide.accent : 'rgba(160,174,192,0.25)',
              }}
            />
          ))}
          <span
            className="ml-3"
            style={{
              color: 'rgba(160,174,192,0.55)',
              fontSize: 11,
              fontFamily: "'JetBrains Mono', ui-monospace, monospace",
              letterSpacing: '0.12em',
            }}
          >
            {String(idx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
          </span>
        </div>

        <motion.div
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 2, repeat: Infinity }}
          style={{
            color: slide.accent,
            fontSize: 11,
            fontFamily: "'JetBrains Mono', ui-monospace, monospace",
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
          }}
        >
          {idx < slides.length - 1 ? 'Tap to continue ▸' : 'Tap to begin ▸'}
        </motion.div>
      </div>
    </motion.div>
  )
}
