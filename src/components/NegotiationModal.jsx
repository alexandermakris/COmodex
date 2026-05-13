// Salary Negotiation Dialogue — replaces the single "Negotiate" button.
// A 3-turn dialogue tree where player argues their case, the MD counters,
// and the outcome depends on stat context passed in.
// Used at onboarding and at any salary review moment.

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

// outcomes: { bonus: number (extra starting cash), label: string }
const DIALOGUES = [
  {
    id: 'open',
    md: "The internship is a fixed package. Everyone gets the same terms. It's simpler that way.",
    choices: [
      { label: '"The market rate for someone with my background is higher."', next: 'market_rate', mdReply: '"Market rate. You have been on the market for two months. What rate is that, exactly?"' },
      { label: '"I have a competing offer I need to weigh this against."', next: 'competing', mdReply: '"A competing offer. From whom? Anyone I know?"' },
      { label: '"I want to start with the right foundation — both sides."', next: 'foundation', mdReply: '"Both sides. I can respect that. What would the right foundation look like?"' }
    ]
  },
  {
    market_rate: {
      choices: [
        { label: '"It doesn\'t matter. I can work within your structure if the trajectory is clear."', outcome: { bonus: 1500, label: '+£1,500 · Trajectory commitment noted' } },
        { label: '"I am comfortable walking if the terms don\'t move."', outcome: { bonus: 2500, label: '+£2,500 · Called the bluff. It worked.' } }
      ]
    },
    competing: {
      choices: [
        { label: '"A buy-side house. Early stage. Less prestige, more equity."', outcome: { bonus: 2000, label: '+£2,000 · Competing offer acknowledged' } },
        { label: '"I would rather not name them. But the terms are materially better."', outcome: { bonus: 1000, label: '+£1,000 · Vague, but noted' } }
      ]
    },
    foundation: {
      choices: [
        { label: '"An extra two thousand at the start. It signals mutual commitment."', outcome: { bonus: 2000, label: '+£2,000 · Elegant ask, clean result' } },
        { label: '"Access to the senior desk one week early. I learn faster in the room."', outcome: { bonus: 0, label: '+0 cash, but noted in your file — early desk access arranged' } }
      ]
    }
  }
]

export default function NegotiationModal({ onComplete, onCancel }) {
  const [turn, setTurn] = useState(0)
  const [branch, setBranch] = useState(null)
  const [mdLine, setMdLine] = useState(null)
  const [outcome, setOutcome] = useState(null)

  const firstTurn = DIALOGUES[0]
  const secondTurn = branch ? DIALOGUES[1][branch] : null

  const chooseFirst = (choice) => {
    setBranch(choice.next)
    setMdLine(choice.mdReply)
    setTurn(1)
  }

  const chooseSecond = (choice) => {
    setOutcome(choice.outcome)
    setTurn(2)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center px-4">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="card w-full max-w-lg p-8 space-y-5"
      >
        <div className="text-micro mono uppercase tracking-wider text-gold">Negotiation</div>

        <AnimatePresence mode="wait">
          {turn === 0 && (
            <motion.div key="t0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              {/* MD opening */}
              <div className="bg-bg-secondary border border-border rounded-lg p-4">
                <div className="text-micro text-text-secondary mb-1">R. Hartwell</div>
                <div className="text-data text-text-primary italic">"{firstTurn.md}"</div>
              </div>
              <div className="text-micro text-text-secondary">Your response:</div>
              <div className="space-y-2">
                {firstTurn.choices.map((ch, i) => (
                  <button key={i} onClick={() => chooseFirst(ch)}
                    className="w-full text-left p-3 rounded-lg border border-border bg-bg-secondary hover:border-gold transition-colors text-data text-text-primary">
                    {ch.label}
                  </button>
                ))}
              </div>
              <button onClick={onCancel} className="text-micro text-text-secondary underline">
                Never mind — accept the standard terms
              </button>
            </motion.div>
          )}

          {turn === 1 && secondTurn && (
            <motion.div key="t1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="bg-bg-secondary border border-border rounded-lg p-4">
                <div className="text-micro text-text-secondary mb-1">R. Hartwell</div>
                <div className="text-data text-text-primary italic">"{mdLine}"</div>
              </div>
              <div className="text-micro text-text-secondary">Push further:</div>
              <div className="space-y-2">
                {secondTurn.choices.map((ch, i) => (
                  <button key={i} onClick={() => chooseSecond(ch)}
                    className="w-full text-left p-3 rounded-lg border border-border bg-bg-secondary hover:border-gold transition-colors text-data text-text-primary">
                    {ch.label}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {turn === 2 && outcome && (
            <motion.div key="t2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 text-center">
              <div className="text-cinema text-gold">✓</div>
              <div className="text-h font-semibold">Negotiation complete.</div>
              <div className="p-4 rounded-lg bg-bg-secondary border border-gold/30">
                <div className="text-micro text-gold uppercase tracking-wider mono">{outcome.label}</div>
              </div>
              <div className="text-data text-text-secondary">Hartwell nods once and closes the conversation. The deal is done.</div>
              <button onClick={() => onComplete(outcome)} className="btn-primary px-8">
                Accept the offer →
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
