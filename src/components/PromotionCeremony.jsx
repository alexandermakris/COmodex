import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { gold, surface, text as ink } from '../styles/tokens.js'

const MD_QUOTES = {
  analyst:  "Strong first quarter. The desk is starting to notice you. Don't get comfortable.",
  junior:   "Your book stopped losing money. That's the promotion, in full. Junior Trader — don't make me revisit it.",
  trader:   "Full book, full responsibility. The firm eats your losses now. Arrange not to have any.",
  senior:   "Your calls carry the desk's name on them from here. Price accordingly.",
  vp:       "VP. Most don't get here. The ones who do usually forget how. Don't.",
  partner:  "Partnership. Your name goes on the losses now too. Congratulations.",
}

const CITY_IDS = {
  LONDON:    true,
  GENEVA:    true,
  SINGAPORE: true,
  DUBAI:     true,
  HOUSTON:   true,
}

// CSS-only confetti particles
function Confetti() {
  const particles = Array.from({ length: 40 }, (_, i) => i)
  const colors = [gold.base, gold.warm, '#ffffff', gold.bright, gold.warm]

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
      {particles.map(i => {
        const color = colors[i % colors.length]
        const left = `${(i * 7.3 + 5) % 100}%`
        const delay = `${(i * 0.13) % 2}s`
        const duration = `${2.5 + (i % 4) * 0.5}s`
        const size = i % 3 === 0 ? 8 : i % 3 === 1 ? 5 : 6

        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left,
              top: '-10px',
              width: size,
              height: size,
              backgroundColor: color,
              borderRadius: i % 2 === 0 ? '50%' : '0',
              animationName: 'confettiFall',
              animationDuration: duration,
              animationDelay: delay,
              animationTimingFunction: 'linear',
              animationIterationCount: 'infinite',
              transform: `rotate(${i * 37}deg)`,
            }}
          />
        )
      })}
      <style>{`
        @keyframes confettiFall {
          0%   { transform: translateY(-10px) rotate(0deg); opacity: 1; }
          80%  { opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
      `}</style>
    </div>
  )
}

export default function PromotionCeremony({ promotion, onComplete }) {
  const [step, setStep] = useState(0)
  // steps: 0=applause, 1=md, 2=title, 3=city(optional), 4=done
  const hasCity = promotion?.cityId && CITY_IDS[promotion.cityId]
  const mdQuote = MD_QUOTES[promotion?.id] || "It's earned. Back to work."

  useEffect(() => {
    const timers = []
    timers.push(setTimeout(() => setStep(1), 2500))   // applause → md
    timers.push(setTimeout(() => setStep(2), 5500))   // md → title
    timers.push(setTimeout(() => setStep(3), 9500))   // title → city (or done)
    if (!hasCity) {
      timers.push(setTimeout(() => setStep(4), 12000))
    } else {
      timers.push(setTimeout(() => setStep(4), 12500))
    }
    return () => timers.forEach(clearTimeout)
  }, [hasCity])

  const handleSkip = () => {
    setStep(4)
    onComplete()
  }

  const handleContinue = () => {
    onComplete()
  }

  // step 4 = show continue button
  useEffect(() => {
    if (step === 4) {
      // auto-complete after a moment if they don't click
    }
  }, [step])

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden"
      style={{ backgroundColor: surface.deep }}
    >
      {/* Confetti on title step */}
      {step === 2 && <Confetti />}

      {/* Skip button */}
      {step >= 1 && step < 4 && (
        <button
          onClick={handleSkip}
          className="absolute top-4 right-4 text-[11px] text-[#85858A] hover:text-[#EEB765] transition-colors z-[101]"
        >
          Skip ceremony →
        </button>
      )}

      <AnimatePresence mode="wait">
        {/* Step 0: Desk applause */}
        {step === 0 && (
          <motion.div
            key="applause"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center px-8 max-w-xl"
          >
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.8 }}
              className="text-lg tracking-widest uppercase"
              style={{ color: ink.faint }}
            >
              The trading floor goes quiet...
            </motion.p>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.4, duration: 0.8 }}
              className="text-xl mt-4 tracking-wide"
              style={{ color: ink.hi }}
            >
              ...then erupts.
            </motion.p>
          </motion.div>
        )}

        {/* Step 1: MD reaction */}
        {step === 1 && (
          <motion.div
            key="md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center px-8 max-w-2xl"
          >
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="text-sm tracking-widest uppercase mb-4"
              style={{ color: ink.faint }}
            >
              Your Managing Director appears in the doorway:
            </motion.p>
            <motion.blockquote
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.8 }}
              className="text-xl italic leading-relaxed border-l-2 pl-6 text-left"
              style={{ color: ink.hi, borderColor: gold.base }}
            >
              "{mdQuote}"
            </motion.blockquote>
          </motion.div>
        )}

        {/* Step 2: New title */}
        {step === 2 && (
          <motion.div
            key="title"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="text-center px-8 max-w-2xl"
          >
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              className="text-sm tracking-widest uppercase mb-6"
              style={{ color: ink.faint }}
            >
              You are now a
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8, ease: 'easeOut' }}
              style={{
                background: `linear-gradient(135deg, ${gold.base} 0%, ${gold.warm} 50%, ${gold.base} 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
              className="text-5xl md:text-6xl font-bold tracking-tight uppercase"
            >
              {promotion?.label || promotion?.id}
            </motion.div>
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 1.0, duration: 0.6, ease: 'easeOut' }}
              className="h-px mt-6 mx-auto max-w-xs"
              style={{ backgroundColor: gold.base }}
            />
          </motion.div>
        )}

        {/* Step 3: City reveal */}
        {step === 3 && (
          <motion.div
            key="city"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7 }}
            className="text-center px-8 max-w-xl"
          >
            {hasCity ? (
              <>
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.6 }}
                  className="text-sm tracking-widest uppercase mb-4"
                  style={{ color: ink.faint }}
                >
                  Your next posting:
                </motion.p>
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5, duration: 0.7, ease: 'easeOut' }}
                  className="flex items-center justify-center gap-4"
                >
                  <span className="text-4xl font-bold tracking-wider" style={{ color: gold.base }}>
                    {promotion.cityId}
                  </span>
                </motion.div>
              </>
            ) : (
              /* No city transfer — show a congratulatory message instead */
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.6 }}
                className="text-lg italic"
                style={{ color: ink.muted }}
              >
                The desk is yours. It keeps score.
              </motion.p>
            )}
          </motion.div>
        )}

        {/* Step 4: Continue */}
        {step === 4 && (
          <motion.div
            key="continue"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center px-8 flex flex-col items-center gap-6"
          >
            <div
              style={{
                background: `linear-gradient(135deg, ${gold.base} 0%, ${gold.warm} 50%, ${gold.base} 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
              className="text-3xl font-bold tracking-wide"
            >
              {promotion?.label || promotion?.id}
            </div>
            <button
              onClick={handleContinue}
              className="btn-primary px-8 py-3 text-base"
            >
              Get to work →
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ambient gold glow */}
      <div
        className="fixed inset-0 pointer-events-none z-[-1]"
        style={{
          background: step === 2
            ? `radial-gradient(ellipse at center, ${gold.faint} 0%, transparent 70%)`
            : 'transparent',
          transition: 'background 1s ease',
        }}
      />
    </div>
  )
}
