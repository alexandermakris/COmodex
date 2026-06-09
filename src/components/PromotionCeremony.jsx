import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const MD_QUOTES = {
  analyst:  "Strong first quarter. The desk is starting to notice you. Don't get comfortable.",
  junior:   "You've learned to read the market. Now learn to read the room. Welcome to Junior Trader.",
  trader:   "This is where it gets real. Full book, full responsibility. Don't blow it.",
  senior:   "The firm is betting on you now. Every call you make reflects on the desk. Lead well.",
  vp:       "You made it to VP. Most don't. Remember what it was like to be an intern — it'll make you better.",
  partner:  "Welcome to the partnership. You've earned it. Now earn it again every single day.",
}

const CITY_EMOJIS = {
  LONDON:    '🇬🇧',
  GENEVA:    '🇨🇭',
  SINGAPORE: '🇸🇬',
  DUBAI:     '🇦🇪',
  HOUSTON:   '🇺🇸',
}

// CSS-only confetti particles
function Confetti() {
  const particles = Array.from({ length: 40 }, (_, i) => i)
  const colors = ['#A07D18', '#F6E27A', '#ffffff', '#FFD700', '#FFA500']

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
  const hasCity = promotion?.cityId && CITY_EMOJIS[promotion.cityId]
  const mdQuote = MD_QUOTES[promotion?.id] || "You've earned this. Keep going."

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
    <div className="fixed inset-0 bg-[#060A0F] z-[100] flex flex-col items-center justify-center overflow-hidden">
      {/* Confetti on title step */}
      {step === 2 && <Confetti />}

      {/* Skip button */}
      {step >= 1 && step < 4 && (
        <button
          onClick={handleSkip}
          className="absolute top-4 right-4 text-[11px] text-[#718096] hover:text-[#A07D18] transition-colors z-[101]"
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
              className="text-[#718096] text-lg tracking-widest uppercase"
            >
              The trading floor goes quiet...
            </motion.p>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.4, duration: 0.8 }}
              className="text-[#2E3C30] text-xl mt-4 tracking-wide"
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
              className="text-[#718096] text-sm tracking-widest uppercase mb-4"
            >
              Your Managing Director appears in the doorway:
            </motion.p>
            <motion.blockquote
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.8 }}
              className="text-[#2E3C30] text-xl italic leading-relaxed border-l-2 border-[#A07D18] pl-6 text-left"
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
              className="text-[#718096] text-sm tracking-widest uppercase mb-6"
            >
              You are now a
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8, ease: 'easeOut' }}
              style={{
                background: 'linear-gradient(135deg, #A07D18 0%, #F6E27A 50%, #A07D18 100%)',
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
              className="h-px bg-[#A07D18] mt-6 mx-auto max-w-xs"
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
                  className="text-[#718096] text-sm tracking-widest uppercase mb-4"
                >
                  Your next posting:
                </motion.p>
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5, duration: 0.7, ease: 'easeOut' }}
                  className="flex items-center justify-center gap-4"
                >
                  <span className="text-5xl">{CITY_EMOJIS[promotion.cityId]}</span>
                  <span className="text-4xl font-bold text-[#A07D18] tracking-wider">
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
                className="text-[#586A5B] text-lg italic"
              >
                The desk is yours. Make it count.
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
                background: 'linear-gradient(135deg, #A07D18 0%, #F6E27A 50%, #A07D18 100%)',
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
            ? 'radial-gradient(ellipse at center, rgba(200,168,75,0.08) 0%, transparent 70%)'
            : 'transparent',
          transition: 'background 1s ease',
        }}
      />
    </div>
  )
}
