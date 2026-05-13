import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { UNIVERSITIES } from '../data/cities.js'

const TICKERS = [
  { sym: 'CL',  price: 82.30,  change: -0.42 },
  { sym: 'NG',  price: 2.78,   change: +1.08 },
  { sym: 'XAU', price: 1923.50, change: +0.32 },
  { sym: 'HG',  price: 8410.00, change: -0.18 },
  { sym: 'ZW',  price: 582.25,  change: +0.55 }
]

const DIFFICULTIES = [
  {
    id: 'learning',
    icon: '📖',
    title: 'LEARNING MODE',
    tagline: "I'm new to trading — guide me.",
    desc: 'You get a guided 5-day tutorial. Events include plain-English explanations. The game doesn\'t penalise you for mistakes — focus on learning the mechanics.',
    recommended: 'Recommended if: you\'ve never traded before.',
    badge: null,
    badgeStyle: ''
  },
  {
    id: 'career',
    icon: '💼',
    title: 'CAREER MODE',
    tagline: 'I know the basics — let me play.',
    desc: 'Full career simulation with real consequences. Events, compliance, risk limits. The standard experience — no hand-holding, but no artificial difficulty.',
    recommended: 'Recommended for most players.',
    badge: null,
    badgeStyle: ''
  },
  {
    id: 'challenge',
    icon: '⚡',
    title: 'CHALLENGE MODE',
    tagline: 'I want to feel real pressure.',
    desc: '25% drawdown = career ended. No second chances. One mistake can end your run. For experienced players only.',
    recommended: '',
    badge: 'HARD',
    badgeStyle: 'text-amber-400 border-amber-500 bg-amber-950/40'
  }
]

export default function Onboarding({ onComplete, slot }) {
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [difficulty, setDifficulty] = useState('career')

  const begin = () => {
    onComplete({
      name: name.trim() || 'Analyst',
      university: UNIVERSITIES[0],
      identity: 'disciplined',
      negotiated: false,
      slot,
      seedId: 'baseline',
      negotiationBonus: 0,
      difficultyMode: difficulty,
    })
  }

  return (
    <div className="min-h-screen w-full bg-bg-primary text-text-primary flex flex-col">
      <AnimatePresence mode="wait">
        {step === 1 && (
          <StepSetup
            name={name}
            setName={setName}
            difficulty={difficulty}
            setDifficulty={setDifficulty}
            onNext={() => setStep(2)}
          />
        )}
        {step === 2 && (
          <StepCinematic name={name} onBegin={begin} />
        )}
      </AnimatePresence>
    </div>
  )
}

function StepSetup({ name, setName, difficulty, setDifficulty, onNext }) {
  const [shift, setShift] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setShift(s => (s + 1) % 1000), 60)
    return () => clearInterval(id)
  }, [])

  const canProceed = name.trim().length > 0

  return (
    <motion.div
      key="setup"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex flex-col min-h-screen"
    >
      {/* Ticker bar */}
      <div className="border-b border-border bg-bg-secondary/80 py-2 overflow-hidden">
        <div
          className="whitespace-nowrap mono text-data"
          style={{ transform: `translateX(${-shift * 1.2}px)` }}
        >
          {Array.from({ length: 6 }).flatMap((_, k) =>
            TICKERS.map(t => (
              <span key={`${k}-${t.sym}`} className="inline-block px-6">
                <span className="text-text-secondary mr-2">{t.sym}</span>
                <span className="text-text-primary">{t.price.toFixed(2)}</span>
                <span className={`ml-2 ${t.change >= 0 ? 'text-profit' : 'text-loss'}`}>
                  {t.change >= 0 ? '+' : ''}{t.change.toFixed(2)}%
                </span>
              </span>
            ))
          )}
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-2xl space-y-10">
          {/* Heading */}
          <div className="text-center space-y-2">
            <div className="text-micro uppercase tracking-[0.3em] text-gold mono">COmodex</div>
            <h1 className="text-H font-semibold tracking-tight">
              A career in commodity trading starts here.
            </h1>
          </div>

          {/* Name input */}
          <div className="space-y-2">
            <div className="text-data text-text-secondary text-center">What's your name?</div>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && canProceed && onNext()}
              placeholder="Enter your name"
              className="w-full max-w-sm mx-auto block bg-bg-secondary border border-border rounded-lg px-4 py-3 text-h text-center text-text-primary placeholder-text-secondary/40 focus:outline-none focus:border-gold transition-colors"
              autoFocus
            />
          </div>

          {/* Difficulty */}
          <div className="space-y-3">
            <div className="text-data text-text-secondary text-center">How do you want to play?</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {DIFFICULTIES.map(diff => (
                <DifficultyCard
                  key={diff.id}
                  def={diff}
                  selected={difficulty === diff.id}
                  onSelect={setDifficulty}
                />
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="flex justify-center">
            <button
              onClick={onNext}
              disabled={!canProceed}
              className="btn-primary px-10 py-3 text-ui disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Start your career →
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

function StepCinematic({ name, onBegin }) {
  return (
    <motion.div
      key="cinematic"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex items-center justify-center min-h-screen bg-[#0A0D12]"
    >
      <div className="text-center space-y-4 px-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-micro uppercase tracking-[0.4em] text-gold"
        >
          Goldman Commodity Desk · London
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0 }}
          className="text-cinema font-bold text-text-primary"
        >
          {name || 'Analyst'}
        </motion.div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.8 }}
          className="text-h text-text-secondary"
        >
          Summer Analyst · Day One
        </motion.div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.5 }}
          className="pt-4 border-t border-border/30"
        >
          <div className="text-data italic text-text-secondary">"The desk is waiting."</div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 3.2 }}
          className="pt-4 flex flex-col items-center gap-3"
        >
          <button onClick={onBegin} className="btn-primary px-8 py-3 text-ui">
            Begin →
          </button>
          <button
            onClick={onBegin}
            className="text-micro text-text-secondary hover:text-text-primary transition-colors"
          >
            Skip intro
          </button>
        </motion.div>
      </div>
    </motion.div>
  )
}

function DifficultyCard({ def, selected, onSelect }) {
  return (
    <button
      onClick={() => onSelect(def.id)}
      className={`w-full text-left p-4 rounded-xl border transition-all space-y-1.5 ${selected
        ? 'border-gold bg-bg-secondary shadow-[0_0_18px_rgba(200,168,75,0.25)]'
        : 'border-border bg-bg-card opacity-80 hover:opacity-100 hover:border-gold/30'}`}
    >
      <div className="flex items-center gap-2">
        <span className="text-2xl">{def.icon}</span>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <div className="text-ui font-semibold">{def.title}</div>
            {def.badge && (
              <span className={`text-micro font-bold px-1.5 py-0.5 rounded border mono ${def.badgeStyle}`}>
                {def.badge}
              </span>
            )}
          </div>
          <div className="text-micro text-gold italic">{def.tagline}</div>
        </div>
      </div>
      <div className="text-data text-text-secondary leading-relaxed hidden md:block">{def.desc}</div>
      {def.recommended && (
        <div className="text-micro text-text-secondary opacity-70 hidden md:block">{def.recommended}</div>
      )}
    </button>
  )
}
