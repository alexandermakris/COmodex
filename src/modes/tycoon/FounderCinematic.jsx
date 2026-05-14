// FounderCinematic — letterboxed scripted moment that fires at major
// AUM milestones (£1m, £10m, £100m, £1bn). Replaces the simple particle
// celebration at these weight-of-the-moment thresholds.
//
// All copy is original to COmodex.

import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import CharacterAvatar from '../../components/shared/CharacterAvatar.jsx'

// Triggered milestones and their scenes. Keys must match the milestone values
// used in OfficeView so we know which moment to play.
export const FOUNDER_CINEMATICS = {
  1_000_000: {
    title: 'A million.',
    setting: 'After hours · the floor',
    panels: [
      'The desk is quiet for the first time today.',
      'Your phone buzzes. The number rolls over.',
      "Someone says: 'Drink?'",
      "You don't answer for a moment.",
    ],
    closer: 'The first one. Quietly the hardest.',
  },
  10_000_000: {
    title: 'Ten.',
    setting: 'The trade press · industry feature',
    panels: [
      'A journalist asks for thirty minutes.',
      'They want to know about your style.',
      "You say something measured. They print something different.",
      "Your name is on a list now.",
    ],
    closer: 'The tier above started returning your emails.',
  },
  100_000_000: {
    title: 'A hundred.',
    setting: 'The boardroom · annual letter',
    panels: [
      'You write to your investors yourself.',
      "Two paragraphs. No graph.",
      'The line they remember is the third sentence.',
      'It will be quoted at every conference for the next year.',
    ],
    closer: 'Nine figures. People watch the way you walk now.',
  },
  1_000_000_000: {
    title: 'A billion.',
    setting: 'The roof · 11pm',
    panels: [
      'You go up alone. The city is below you.',
      "You think about the day you couldn't afford the suit.",
      'You think about who left. Who stayed.',
      "The number doesn't feel like the number.",
    ],
    closer: 'A billion in AUM. Everything from here is a different story.',
  },
}

export function isMajorMilestone(value) {
  return Object.prototype.hasOwnProperty.call(FOUNDER_CINEMATICS, value)
}

// Component renders one scene panel-by-panel with letterbox bars + holds.
export default function FounderCinematic({ milestone, founder, onDone }) {
  const scene = FOUNDER_CINEMATICS[milestone.value]
  const [step, setStep] = useState(0)

  // Auto-advance every 2.4 seconds; player can tap to advance early.
  useEffect(() => {
    if (!scene) return
    if (step >= scene.panels.length + 1) {
      const t = setTimeout(onDone, 2200)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setStep(s => s + 1), 2400)
    return () => clearTimeout(t)
  }, [step, scene, onDone])

  if (!scene) {
    // Defensive fallback — shouldn't be hit since OfficeView checks isMajorMilestone
    onDone?.()
    return null
  }

  const advance = () => {
    if (step >= scene.panels.length + 1) onDone?.()
    else setStep(s => s + 1)
  }

  const onCloser = step >= scene.panels.length

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      onClick={advance}
      className="fixed inset-0 z-[60] bg-[#0A0E1A] flex items-center justify-center px-6 cursor-pointer"
    >
      {/* Letterbox bars */}
      <motion.div
        initial={{ height: 0 }}
        animate={{ height: 64 }}
        transition={{ duration: 0.5 }}
        className="absolute top-0 left-0 right-0 bg-black"
      />
      <motion.div
        initial={{ height: 0 }}
        animate={{ height: 64 }}
        transition={{ duration: 0.5 }}
        className="absolute bottom-0 left-0 right-0 bg-black"
      />

      <div className="w-full max-w-xl text-center relative">
        {/* Setting label */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-[10px] tracking-[0.5em] text-[#C8A84B]/70 uppercase mb-4"
        >
          {scene.setting}
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.6 }}
          className="text-[#C8A84B] mb-8"
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 'clamp(2.5rem, 8vw, 4.5rem)',
            textShadow: '0 0 40px rgba(200,168,75,0.25)',
          }}
        >
          {scene.title}
        </motion.h1>

        {/* Founder avatar — small, anchoring the scene to the player's identity */}
        {founder && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 0.7, scale: 1 }}
            transition={{ delay: 1.0 }}
            className="flex justify-center mb-6"
          >
            {founder.appearance ? (
              <CharacterAvatar appearance={founder.appearance} style={founder.style} size={88} />
            ) : (
              <div className="w-20 h-20 rounded-full bg-[#1A1F2E] border border-[#C8A84B]/30 flex items-center justify-center text-lg font-serif text-[#C8A84B]"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                {(founder.name || '·').slice(0, 2).toUpperCase()}
              </div>
            )}
          </motion.div>
        )}

        {/* Panels — appear one at a time as step advances */}
        <div className="min-h-[160px] flex flex-col items-center justify-center gap-3 px-4">
          {scene.panels.slice(0, step + 1).map((p, i) => (
            <motion.p
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: i === step ? 1 : 0.4, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-[#E2E8F0] leading-relaxed italic"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 'clamp(1rem, 2.5vw, 1.25rem)',
              }}
            >
              "{p}"
            </motion.p>
          ))}
        </div>

        {/* Closer line — appears after all panels */}
        {onCloser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="mt-8"
          >
            <div className="text-[10px] tracking-[0.4em] text-[#C8A84B]/60 uppercase mb-2">
              The desk
            </div>
            <p
              className="text-[#C8A84B]"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 'clamp(1rem, 2.5vw, 1.3rem)',
                textShadow: '0 0 20px rgba(200,168,75,0.3)',
              }}
            >
              {scene.closer}
            </p>
            <div className="text-[10px] text-[#8899AA] mt-6 animate-pulse">
              tap to continue
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  )
}
