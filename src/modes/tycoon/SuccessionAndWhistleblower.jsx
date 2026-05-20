// SuccessionAndWhistleblower.jsx — Tycoon T15 + T19
//
// T15 Succession Crisis: at firm age ≥ 10y, founder decides on a
// successor. 3 choices: promote internally, hire external, dissolve.
// T19 Whistleblower Arc: at random ~year 5+, a junior raises a
// concern. 3 choices: investigate, dismiss, escalate.
//
// Both arcs persist on state.successionArc / state.whistleblowerArc.

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st,
} from '../../styles/tokens.js'
import { sfx } from '../../utils/sound.js'

const YEAR_MS = 365 * 24 * 60 * 60 * 1000

function GenericArc({ open, onClose, title, eyebrow, body, options, onChoose, accent }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 overflow-y-auto" style={{ background: 'rgba(0,0,0,0.78)' }}>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-3xl w-full max-w-2xl my-8"
            style={{
              background: `linear-gradient(165deg, ${accent}1a 0%, ${surface.raised} 60%)`,
              border: `1px solid ${accent}88`,
            }}
          >
            <div className="px-7 py-7">
              <div style={{ color: accent, fontSize: 10, letterSpacing: '0.32em', textTransform: 'uppercase', fontFamily: type_.mono, marginBottom: 4 }}>
                {eyebrow}
              </div>
              <h2 style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 'clamp(1.6rem, 4vw, 2.1rem)', fontWeight: 500, marginBottom: 12 }}>
                {title}
              </h2>
              <p style={{ color: ink.body, fontFamily: type_.serif, fontSize: 15, lineHeight: 1.55, marginBottom: 18 }}>
                {body}
              </p>
              <div className="flex flex-col gap-2">
                {options.map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => onChoose(opt)}
                    className="text-left px-4 py-3 rounded-xl transition-colors"
                    style={{ background: surface.deep, border: `1px solid ${surface.borderHi}` }}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = accent)}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = surface.borderHi)}
                  >
                    <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 15 }}>{opt.label}</div>
                    <div className="text-[12px] mt-0.5" style={{ color: ink.body }}>{opt.blurb}</div>
                  </button>
                ))}
              </div>
              <div className="mt-4 text-center">
                <button onClick={onClose} className="text-[11px]" style={{ color: ink.faint, fontFamily: type_.mono, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  Not now
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export function SuccessionArc({ state, setState }) {
  const [open, setOpen] = useState(false)
  const ageYears = (Date.now() - (state.createdAt || Date.now())) / YEAR_MS

  useEffect(() => {
    if (state.successionArc?.completed) return
    if (ageYears >= 10 && !state.successionArc?.dismissed) {
      setOpen(true); sfx.cinematic()
    }
  }, [ageYears, state.successionArc])

  function choose(opt) {
    setState({ ...state, successionArc: { ...state.successionArc, choice: opt.id, completed: true } })
    setOpen(false); sfx.achievement()
  }
  function dismiss() {
    setState({ ...state, successionArc: { ...state.successionArc, dismissed: true } })
    setOpen(false)
  }

  return (
    <GenericArc
      open={open}
      onClose={dismiss}
      eyebrow="👑 Succession crisis"
      accent={gold.warm}
      title="The founder asks: who runs the firm next?"
      body="Ten years in. The original deck is full of grey hair. The board wants a succession plan in writing before the year-end letter goes out."
      options={[
        { id: 'internal', label: 'Promote internally', blurb: 'Pick a long-tenure trader. Cheap, continuity, slow transition.' },
        { id: 'external', label: 'Hire externally',    blurb: 'Bring in a CEO from outside. Premium hire, fresh eyes, retention risk.' },
        { id: 'dissolve', label: 'Wind down gracefully', blurb: 'Return capital over 18 months. The firm closes on a high note.' },
      ]}
      onChoose={choose}
    />
  )
}

export function WhistleblowerArc({ state, setState }) {
  const [open, setOpen] = useState(false)
  const ageYears = (Date.now() - (state.createdAt || Date.now())) / YEAR_MS

  useEffect(() => {
    if (state.whistleblowerArc?.completed || state.whistleblowerArc?.dismissed) return
    if (ageYears >= 5 && Math.random() < 0.4) {
      setTimeout(() => { setOpen(true); sfx.error() }, 5000)
    }
  }, [ageYears])

  function choose(opt) {
    setState({ ...state, whistleblowerArc: { ...state.whistleblowerArc, choice: opt.id, completed: true } })
    setOpen(false); sfx.modalSpring()
  }
  function dismiss() {
    setState({ ...state, whistleblowerArc: { ...state.whistleblowerArc, dismissed: true } })
    setOpen(false)
  }

  return (
    <GenericArc
      open={open}
      onClose={dismiss}
      eyebrow="⚠️ Whistleblower"
      accent={st.warn}
      title="A junior trader has raised a concern."
      body="One of your juniors has filed an internal report claiming a senior PM is misreporting position sizes to LPs. The compliance officer is asking what to do next."
      options={[
        { id: 'investigate', label: 'Open an internal investigation', blurb: 'Slow, costly, signals seriousness. Best for long-term trust.' },
        { id: 'dismiss',     label: 'Dismiss as misunderstanding',    blurb: 'Quick, cheap, risky if it surfaces externally later.' },
        { id: 'escalate',    label: 'Escalate to the regulator',      blurb: 'Maximum transparency. Maximum reputational cost.' },
      ]}
      onChoose={choose}
    />
  )
}
