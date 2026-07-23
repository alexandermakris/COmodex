// LpRedemptionDefense.jsx — Tycoon T16: LP Redemption Pressure
// Triggers when AUM falls > 10% in a quarter. Player gets 3 actions:
// counter-narrative letter, emergency capital call, or accept the
// redemption. Each has a different recovery curve.

import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st,
} from '../../styles/tokens.js'
import { sfx } from '../../utils/sound.js'

const PRESSURE_THRESHOLD = 0.10  // 10% drawdown triggers

export default function LpRedemptionDefense({ state, setState }) {
  const lastAumRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [resolved, setResolved] = useState(false)

  useEffect(() => {
    const aum = (state.lps || []).reduce((s, l) => s + l.allocation, 0) + (state.retained || 0)
    if (lastAumRef.current === null) {
      lastAumRef.current = aum
      return
    }
    const drawdown = (lastAumRef.current - aum) / Math.max(1, lastAumRef.current)
    if (drawdown > PRESSURE_THRESHOLD && !state.lpDefenseSeen) {
      setOpen(true); sfx.error()
    }
    lastAumRef.current = aum
  }, [state.lps, state.retained])

  function choose(opt) {
    setResolved(opt)
    setState({ ...state, lpDefenseSeen: true })
    setTimeout(() => setOpen(false), 1800)
    sfx.modalSpring()
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8" style={{ background: 'rgba(0,0,0,0.78)' }}>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-3xl w-full max-w-2xl"
            style={{ background: `linear-gradient(165deg, ${st.loss}1a 0%, ${surface.raised} 60%)`, border: `1px solid ${st.loss}88` }}
          >
            <div className="px-7 py-7">
              <div style={{ color: st.loss, fontSize: 10, letterSpacing: '0.32em', textTransform: 'uppercase', fontFamily: type_.mono, marginBottom: 4 }}>
                🛡️ Defend the book
              </div>
              <h2 style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 'clamp(1.6rem, 4vw, 2.1rem)', fontWeight: 500, marginBottom: 12 }}>
                Your LPs are calling.
              </h2>
              {resolved ? (
                <div style={{ color: ink.body, fontFamily: type_.serif, fontSize: 14 }}>
                  ✓ You chose <strong style={{ color: gold.warm }}>{resolved.label}</strong>. The board recorded the decision.
                </div>
              ) : (
                <>
                  <p style={{ color: ink.body, fontFamily: type_.serif, fontSize: 15, lineHeight: 1.55, marginBottom: 18 }}>
                    Performance has slipped. The phone has started ringing. You have one shot to defend the book before redemption notices arrive in writing.
                  </p>
                  <div className="flex flex-col gap-2">
                    {[
                      { id: 'letter',  label: 'Counter-narrative letter', blurb: 'Write to every LP within 48h with a thesis re-state. Lowest cost; works if your story holds up.' },
                      { id: 'capital', label: 'Emergency capital call',   blurb: 'Ask top LPs for follow-on. Signals confidence — backfires if they\'re already pissed.' },
                      { id: 'accept',  label: 'Accept partial redemption',blurb: 'Let the soft LPs leave; keep the patient ones. Resets the book smaller but cleaner.' },
                    ].map(opt => (
                      <button
                        key={opt.id}
                        onClick={() => choose(opt)}
                        className="text-left px-4 py-3 rounded-xl transition-colors"
                        style={{ background: surface.deep, border: `1px solid ${surface.borderHi}` }}
                        onMouseEnter={e => (e.currentTarget.style.borderColor = st.loss)}
                        onMouseLeave={e => (e.currentTarget.style.borderColor = surface.borderHi)}
                      >
                        <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 15 }}>{opt.label}</div>
                        <div className="text-[12px] mt-0.5" style={{ color: ink.body }}>{opt.blurb}</div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
