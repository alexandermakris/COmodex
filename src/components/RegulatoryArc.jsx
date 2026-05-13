// Regulatory Investigation Arc — triggered when compliance warnings reach 3+.
// A 5-day escalating event chain: initial notice → document request → interview → ruling → outcome.
// Player makes dialogue choices at each phase that affect the final outcome.

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { fmtUSD } from '../utils/format.js'

const PHASES = [
  {
    day: 0,
    title: 'Regulatory Notice Received',
    text: 'A letter arrives from the regulator. It is marked "Confidential — Addressee Only." The compliance team has been informed. An initial inquiry has been opened into your trading activities.',
    choices: [
      { label: 'Cooperate fully — prepare all records', outcome: 'cooperative', stat: { risk: +3 }, md: +1, log: 'FCA inquiry: full cooperation pledged' },
      { label: 'Seek legal counsel before responding', outcome: 'cautious', stat: { knowledge: +2 }, md: 0, log: 'FCA inquiry: legal counsel retained' },
      { label: 'Push back — challenge the notice', outcome: 'aggressive', stat: { risk: -3 }, md: -2, log: 'FCA inquiry: notice challenged' }
    ]
  },
  {
    day: 2,
    title: 'Document Request',
    text: 'The regulator has requested three months of trade records, communications, and position logs. The compliance team is working through the weekend. Your MD has been briefed.',
    choices: [
      { label: 'Provide everything — clean books are clean', outcome: 'transparent', stat: { risk: +2 }, md: +2, log: 'FCA inquiry: full document disclosure' },
      { label: 'Provide minimum required — nothing voluntary', outcome: 'minimal', stat: {}, md: -1, log: 'FCA inquiry: minimum disclosure provided' }
    ]
  },
  {
    day: 4,
    title: 'Regulator Interview',
    text: 'You are called in for a formal interview. The questions are precise and pointed. They already know a great deal. The tone is not hostile, but it is not friendly.',
    choices: [
      { label: 'Answer clearly and concisely — no elaboration', outcome: 'professional', stat: { decision: +2 }, md: +1, log: 'FCA interview: professional, measured responses' },
      { label: 'Explain the market context in full', outcome: 'explanatory', stat: { knowledge: +3 }, md: 0, log: 'FCA interview: full market context provided' }
    ]
  }
]

const OUTCOMES = {
  cleared: {
    title: 'Investigation Closed — No Further Action',
    text: 'The regulator has concluded its review. No evidence of wrongdoing was found. The case is closed. Your file will note the inquiry, but the outcome is clean.',
    colour: 'text-profit',
    cash: 0,
    stat: { risk: +5, decision: +3 },
    md: +3
  },
  warning: {
    title: 'Formal Warning Issued',
    text: 'The regulator found process deficiencies but no deliberate breach. A formal written warning has been issued. Compliance must sign off all trades above 20% notional for the next 90 days.',
    colour: 'text-gold',
    cash: -8000,
    stat: { risk: -5 },
    md: -2
  },
  fine: {
    title: 'Regulatory Fine — Substantial',
    text: 'A formal fine has been levied. The regulator found insufficient evidence for a full ban, but the breach was material. The fine comes from your account. The MD is not pleased.',
    colour: 'text-loss',
    cash: -25000,
    stat: { risk: -10, decision: -5 },
    md: -5
  }
}

export default function RegulatoryArc() {
  const { state, dispatch } = useStore()
  const arc = state.regulatoryArc
  if (!arc) return null

  const [localChoice, setLocalChoice] = useState(null)

  const currentPhase = PHASES.find(p => p.day === (state.dayIndex - arc.startDay))

  // Determine outcome based on accumulated choices
  const outcomeKey = (() => {
    const choices = arc.choices || []
    const score = choices.reduce((s, c) => {
      if (c === 'cooperative' || c === 'transparent' || c === 'professional') return s + 2
      if (c === 'explanatory') return s + 1
      if (c === 'aggressive') return s - 2
      return s
    }, 0)
    if (score >= 4) return 'cleared'
    if (score >= 1) return 'warning'
    return 'fine'
  })()

  const daysSinceStart = state.dayIndex - arc.startDay
  const showOutcome = daysSinceStart >= 5 && !arc.resolved

  const applyChoice = (choice) => {
    setLocalChoice(choice.label)
    dispatch({ type: 'REGULATORY_CHOICE', choice: choice.outcome, stat: choice.stat, md: choice.md, log: choice.log })
  }

  const resolveArc = () => {
    const outcome = OUTCOMES[outcomeKey]
    dispatch({ type: 'RESOLVE_REGULATORY_ARC', outcomeKey, cash: outcome.cash, stat: outcome.stat, md: outcome.md })
  }

  if (showOutcome) {
    const outcome = OUTCOMES[outcomeKey]
    return (
      <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center px-4">
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          className="card w-full max-w-lg p-8 space-y-5"
        >
          <div className="text-micro mono uppercase tracking-wider text-text-secondary">Regulatory Ruling</div>
          <div className={`text-h font-semibold ${outcome.colour}`}>{outcome.title}</div>
          <p className="text-body leading-relaxed text-text-secondary">{outcome.text}</p>
          <div className="grid grid-cols-3 gap-2 text-data">
            {outcome.cash !== 0 && (
              <div className="bg-bg-secondary rounded p-2 border border-border">
                <div className="text-micro text-text-secondary">Financial</div>
                <div className={`mono ${outcome.cash < 0 ? 'text-loss' : 'text-profit'}`}>{fmtUSD(outcome.cash, { sign: true, decimals: 0 })}</div>
              </div>
            )}
            {outcome.stat && Object.entries(outcome.stat).map(([k, v]) => (
              <div key={k} className="bg-bg-secondary rounded p-2 border border-border">
                <div className="text-micro text-text-secondary capitalize">{k}</div>
                <div className={`mono ${v > 0 ? 'text-profit' : 'text-loss'}`}>{v > 0 ? '+' : ''}{v}</div>
              </div>
            ))}
          </div>
          <button onClick={resolveArc} className="btn-primary w-full">Accept the ruling →</button>
        </motion.div>
      </div>
    )
  }

  if (!currentPhase) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center px-4">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="card w-full max-w-lg p-8 space-y-5 border-loss/30"
      >
        <div className="flex items-center justify-between">
          <div className="text-micro mono uppercase tracking-wider text-loss">Regulatory Investigation</div>
          <div className="text-micro text-text-secondary">Day {daysSinceStart + 1} / 5</div>
        </div>
        <div className="flex gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className={`h-1 flex-1 rounded-full ${i <= daysSinceStart ? 'bg-loss' : 'bg-bg-secondary'}`} />
          ))}
        </div>
        <div className="text-h font-semibold">{currentPhase.title}</div>
        <p className="text-body leading-relaxed text-text-secondary">{currentPhase.text}</p>
        {!localChoice ? (
          <div className="space-y-2">
            {currentPhase.choices.map((ch, i) => (
              <button
                key={i}
                onClick={() => applyChoice(ch)}
                className="w-full text-left p-3 rounded-lg border border-border bg-bg-secondary hover:border-gold transition-colors"
              >
                <div className="text-data text-text-primary">{ch.label}</div>
                {ch.stat && Object.entries(ch.stat).filter(([,v]) => v !== 0).map(([k, v]) => (
                  <span key={k} className={`text-micro mono mr-2 ${v > 0 ? 'text-profit' : 'text-loss'}`}>
                    {k} {v > 0 ? '+' : ''}{v}
                  </span>
                ))}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-data text-text-secondary italic">"{localChoice}"</div>
            <div className="text-micro text-text-secondary">The investigation continues. The next development will arrive in 2 days.</div>
            <button onClick={() => dispatch({ type: 'ADVANCE_REGULATORY_ARC' })} className="btn-primary w-full">
              Continue →
            </button>
          </div>
        )}
      </motion.div>
    </div>
  )
}
