// BankruptcyScreen.jsx
// Career bible Feature 24 — Bankruptcy as story, not fail state.
//
// Was: a terminal screen with "survival mode (book reset to $1k)" + "new
// career" buttons. The book reset felt arbitrary and the new-career
// option felt like a failure tax.
//
// Now: bankruptcy opens a structured 30-day comeback arc. Player picks
// from three narrative paths (all dispatch START_COMEBACK_ARC; the
// reducer's target is a return to starting capital within 30 days):
//   - "Rebuild as junior" — $25k stake, same desk, same MD; the desk
//     remembers but the story continues
//   - "Leave the desk" — $10k stake, quieter book; the bankruptcy
//     follows you in the legacy ledger
//   - "Hostile takeover bid" — $50k from a backer; rebuild starting
//     capital inside the window or they pull
//
// Plus the original "give up" path which saves the legacy and starts fresh.

import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { saveLegacyTrader } from '../engine/legacyTraders.js'
import { sfx } from '../utils/sound.js'
import { surface, text as ink, status, type as type_ } from '../styles/tokens.js'

const PATHS = [
  {
    id: 'junior',
    eyebrow: 'Rebuild',
    title: 'Take the junior reset',
    body:
      'The MD offers a seat back, with a junior\'s book. $25k stake. Same desk, same colleagues, the room knows what happened. Walk back in. Re-earn it.',
    cta: 'Start the rebuild →',
    accent: status.profit,
  },
  {
    id: 'industry',
    eyebrow: 'Pivot',
    title: 'Leave the desk',
    body:
      'A quieter corner of the industry has an opening. $10k stake, smaller lines, fewer eyes. The bankruptcy follows you in the books — but not on the door.',
    cta: 'Take the smaller seat →',
    accent: ink.muted,
  },
  {
    id: 'takeover',
    eyebrow: 'Bet bigger',
    title: 'Take the backer\'s money',
    body:
      'A family-office contact will stake you $50k for a 30-day proof. Rebuild your starting capital inside the window or they pull. One window, no extensions.',
    cta: 'Make the call →',
    accent: status.loss,
  },
]

export default function BankruptcyScreen({ onContinue, onRestart }) {
  const { state, dispatch } = useStore()
  useEffect(() => { sfx.cinematic() }, [])
  const equity = state.equity || 0
  const startEquity = state.startingEquity || state.initialCash || 10000
  const loss = startEquity - equity
  const lossPct = ((loss / startEquity) * 100).toFixed(0)
  const [chose, setChose] = useState(null)

  function pickPath(pathId) {
    setChose(pathId)
    setTimeout(() => {
      dispatch({ type: 'START_COMEBACK_ARC', path: pathId })
      onContinue && onContinue()
    }, 700)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[100] overflow-y-auto"
      style={{
        background:
          `radial-gradient(ellipse at top, rgba(252,129,129,0.20) 0%, ${surface.deep} 50%, #050810 100%)`,
      }}
    >
      <div className="max-w-2xl mx-auto px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center mb-12"
        >
          <div
            style={{
              fontSize: 56,
              lineHeight: 1,
              color: status.loss,
              textShadow: '0 0 60px rgba(252,129,129,0.45)',
              marginBottom: 24,
            }}
          >
            ✕
          </div>
          <div
            style={{
              color: status.loss,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.36em',
              textTransform: 'uppercase',
              marginBottom: 12,
            }}
          >
            Margin call · day {state.dayIndex || 0}
          </div>
          <h1
            style={{
              color: ink.hi,
              fontFamily: type_.serif,
              fontSize: 'clamp(32px, 5vw, 48px)',
              lineHeight: 1.1,
              fontWeight: 500,
              letterSpacing: '-0.01em',
              marginBottom: 16,
            }}
          >
            Your book is wiped out.
          </h1>
          <div
            style={{
              color: ink.body,
              fontFamily: type_.serif,
              fontStyle: 'italic',
              fontSize: 17,
              lineHeight: 1.55,
              maxWidth: '52ch',
              margin: '0 auto',
            }}
          >
            {lossPct}% of your starting capital is gone. The risk desk has stepped in.
            Every trader gets one of these days. Few put it on a CV.
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.45, duration: 0.5 }}
          className="space-y-3 mb-8"
        >
          {PATHS.map((p, i) => {
            const picked = chose === p.id
            const dimmed = chose && !picked
            return (
              <motion.button
                key={p.id}
                onClick={() => pickPath(p.id)}
                disabled={!!chose}
                whileHover={!chose ? { y: -2 } : {}}
                whileTap={!chose ? { scale: 0.99 } : {}}
                className="w-full text-left rounded-2xl p-5 transition-all duration-300 block"
                style={{
                  background: picked
                    ? `linear-gradient(160deg, ${p.accent}22 0%, ${p.accent}08 100%)`
                    : 'rgba(13,18,32,0.85)',
                  border: `1px solid ${picked ? p.accent : p.accent + '40'}`,
                  opacity: dimmed ? 0.4 : 1,
                  cursor: chose ? 'default' : 'pointer',
                  boxShadow: picked ? `0 12px 40px -10px ${p.accent}55` : 'none',
                }}
              >
                <div
                  style={{
                    color: p.accent,
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: '0.24em',
                    textTransform: 'uppercase',
                    marginBottom: 8,
                  }}
                >
                  {p.eyebrow}
                </div>
                <div
                  style={{
                    color: ink.hi,
                    fontFamily: type_.serif,
                    fontSize: 22,
                    fontWeight: 500,
                    marginBottom: 8,
                  }}
                >
                  {p.title}
                </div>
                <p style={{ color: ink.body, fontSize: 14, lineHeight: 1.55 }}>{p.body}</p>
                <div
                  style={{
                    color: p.accent,
                    fontSize: 12,
                    fontWeight: 600,
                    marginTop: 12,
                  }}
                >
                  {p.cta}
                </div>
              </motion.button>
            )
          })}
        </motion.div>

        <div className="text-center">
          <button
            onClick={() => {
              saveLegacyTrader(state, 'bankruptcy')
              onRestart && onRestart()
            }}
            disabled={!!chose}
            className="text-[12px] underline"
            style={{ color: ink.faint, opacity: chose ? 0.3 : 0.8 }}
          >
            Or — close the book and start a new career
          </button>
        </div>
      </div>
    </motion.div>
  )
}
