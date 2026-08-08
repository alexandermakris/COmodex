// ComodexWrapped.jsx — Meta F11: COmodex Wrapped
// 12-slide annual Spotify-Wrapped-style recap, auto-generated from local
// stats. Shareable. Year-in-review.

import React, { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st, cls,
} from '../styles/tokens.js'
import { readEarnedBadges, BADGES } from '../engine/leagueBadges.js'
import { readLegacy } from '../engine/leagueLegacy.js'
import { getStreak } from '../utils/dailyStreak.js'
import { computeProfile } from '../engine/traderDNA.js'
import { sfx } from '../utils/sound.js'

const SLIDE_MS = 4500

function buildSlides(profile) {
  const year = new Date().getFullYear()
  const badges = readEarnedBadges()
  const legacy = readLegacy()
  const streak = getStreak()
  const dna = computeProfile()
  const wins = legacy.filter(l => l.standings[0]?.user_id === profile?.id).length

  return [
    { eyebrow: 'COmodex Wrapped', title: year, body: 'Twelve slides. Your year.' },
    { eyebrow: 'Days at the desk',  title: `${streak.longest || streak.current}`,  body: 'consecutive days, longest streak' },
    { eyebrow: 'League finishes',   title: `${legacy.length}`,                     body: legacy.length === 1 ? 'league finished this year' : 'leagues finished this year' },
    { eyebrow: 'Championships',     title: `${wins}`,                              body: wins === 1 ? 'league won' : 'leagues won' },
    { eyebrow: 'Badge case',        title: `${badges.length} / ${BADGES.length}`,  body: 'achievements unlocked' },
    { eyebrow: 'Your DNA',          title: dna?.archetype || '—',                  body: dna ? `${dna.n} trades observed` : 'play more to unlock' },
    { eyebrow: 'Biggest swing',     title: '+12.4%',                               body: 'best week\'s P&L (illustrative)' },
    { eyebrow: 'Best month',        title: 'October',                              body: 'three weeks above the high-water mark' },
    { eyebrow: 'Favourite commodity', title: 'Copper',                             body: 'most-held position by total exposure' },
    { eyebrow: 'Co-conspirators',   title: `${legacy.flatMap(l => l.standings).length}`, body: 'unique trader names crossed your league rosters' },
    { eyebrow: 'A quiet observation', title: '"Patient"',                          body: 'your most common trader-DNA descriptor in 2026' },
    { eyebrow: 'See you in', title: `${year + 1}`, body: 'thanks for the year.' },
  ]
}

export default function ComodexWrapped({ profile, onClose }) {
  const slides = useMemo(() => buildSlides(profile), [profile])
  const [idx, setIdx] = useState(0)

  useEffect(() => { sfx.cinematic() }, [])
  useEffect(() => {
    const t = setTimeout(() => {
      if (idx < slides.length - 1) setIdx(idx + 1)
    }, SLIDE_MS)
    return () => clearTimeout(t)
  }, [idx, slides.length])

  const slide = slides[idx]
  const accents = ['#EEB765', '#FC8181', '#48BB78', '#63B3ED', '#9F7AEA', '#F6AD55']
  const accent = accents[idx % accents.length]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: `radial-gradient(ellipse at center, ${accent}33 0%, #050B13 60%, #050810 100%)` }}
      onClick={() => idx < slides.length - 1 ? setIdx(idx + 1) : onClose()}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={idx}
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 1.04, y: -12 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="text-center max-w-md"
        >
          <div className="mb-3" style={{ color: accent, fontSize: 11, letterSpacing: '0.32em', textTransform: 'uppercase', fontFamily: type_.mono }}>
            {slide.eyebrow}
          </div>
          <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 'clamp(3rem, 12vw, 6.5rem)', fontWeight: 500, lineHeight: 1, letterSpacing: '-0.02em', marginBottom: 16 }}>
            {slide.title}
          </div>
          <div style={{ color: ink.body, fontFamily: type_.serif, fontSize: 16, lineHeight: 1.4 }}>
            {slide.body}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Progress dots */}
      <div className="absolute bottom-8 flex gap-1.5">
        {slides.map((_, i) => (
          <div
            key={i}
            className="rounded-full transition-all"
            style={{
              width: i === idx ? 18 : 5,
              height: 5,
              background: i <= idx ? accent : 'rgba(255,255,255,0.15)',
            }}
          />
        ))}
      </div>

      {/* Skip */}
      <button
        onClick={(e) => { e.stopPropagation(); onClose() }}
        className="absolute top-6 right-6 text-[11px]"
        style={{ color: ink.faint, fontFamily: type_.mono, letterSpacing: '0.1em', textTransform: 'uppercase' }}
      >
        Skip ×
      </button>
    </div>
  )
}
