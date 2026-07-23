// ScandalArc.jsx — Tycoon T7: The First Scandal Arc (Year 2 set piece)
//
// A 3-stage narrative arc that fires once when the firm crosses
// year 2 AND AUM > $5M. Stages: (1) Rumour surfaces, (2) Internal
// investigation, (3) Resolution + consequences. Player decisions at
// each stage shape the outcome.
//
// State stored on the firm (`scandalArc`). Listens for trigger; modal
// shows; player picks; arc advances.

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st,
} from '../../styles/tokens.js'
import { sfx } from '../../utils/sound.js'

const TWO_YEARS_MS = 730 * 24 * 60 * 60 * 1000

const STAGES = [
  {
    id: 'rumour',
    title: 'The rumour',
    body: 'A reporter from CommodTimes is asking around. Word is one of your traders has been front-running the LP letters — buying for personal account before the firm posts a position.',
    options: [
      { id: 'deny',     label: 'Stonewall the press',     blurb: 'Cold response. If it\'s real, it gets worse from here.' },
      { id: 'cooperate', label: 'Cooperate quietly',      blurb: 'Open the books to the journalist off the record. Best case: it stays quiet.' },
      { id: 'preempt',  label: 'Pre-empt with a letter',  blurb: 'Write the LPs first — get ahead of it. Risks signalling guilt.' },
    ],
  },
  {
    id: 'investigation',
    title: 'The investigation',
    body: 'Internal compliance has the trader\'s personal brokerage logs. The pattern is suggestive but not conclusive. The board wants a recommendation.',
    options: [
      { id: 'fire',     label: 'Fire the trader',        blurb: 'Public, decisive. May spook other talent. Removes the irritant.' },
      { id: 'suspend',  label: 'Suspend pending review', blurb: 'Buys time. Looks measured. Drags the story out.' },
      { id: 'clear',    label: 'Clear them publicly',    blurb: 'Defend the trader. Risks compounding the scandal if more emerges.' },
    ],
  },
  {
    id: 'resolution',
    title: 'The resolution',
    body: 'The story has run. LPs have read the letters. The board has had its meeting. What goes into the firm\'s annual report?',
    options: [
      { id: 'transparent', label: 'Full disclosure',      blurb: 'Detailed write-up in the 10-K. Restores trust if handled well.' },
      { id: 'minimal',     label: 'Minimal mention',      blurb: 'A footnote. Move on. Some LPs will notice.' },
      { id: 'silent',      label: 'Don\'t mention it',     blurb: 'Pretend it didn\'t happen. Risky if the regulator asks later.' },
    ],
  },
]

function eligibleForArc(state) {
  if (state.scandalArc?.completed) return false
  const ageMs = Date.now() - (state.createdAt || Date.now())
  const aum = (state.lps || []).reduce((s, l) => s + l.allocation, 0) + (state.retained || 0)
  return ageMs >= TWO_YEARS_MS && aum >= 5_000_000
}

export default function ScandalArc({ state, setState }) {
  const [open, setOpen] = useState(false)
  const stageIndex = state.scandalArc?.stageIndex ?? 0
  const stage = STAGES[stageIndex]

  useEffect(() => {
    if (eligibleForArc(state) && !state.scandalArc?.dismissed) {
      setOpen(true)
      sfx.cinematic()
    }
  }, [state.scandalArc?.stageIndex, state.lps?.length])

  function choose(choice) {
    const nextScandal = {
      ...(state.scandalArc || { stageIndex: 0, choices: [] }),
      choices: [...(state.scandalArc?.choices || []), { stage: stage.id, choice: choice.id }],
      stageIndex: stageIndex + 1,
      completed: stageIndex + 1 >= STAGES.length,
    }
    setState({ ...state, scandalArc: nextScandal })
    if (nextScandal.completed) {
      setOpen(false)
      sfx.achievement()
    }
  }

  function dismiss() {
    setState({ ...state, scandalArc: { ...(state.scandalArc || {}), dismissed: true } })
    setOpen(false)
  }

  if (!open || !stage) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 overflow-y-auto"
      style={{ background: 'rgba(0,0,0,0.78)' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl w-full max-w-2xl my-8"
        style={{
          background: `linear-gradient(165deg, ${st.warn}1a 0%, ${surface.raised} 60%)`,
          border: `1px solid ${st.warn}88`,
        }}
      >
        <div className="px-7 py-7">
          <div
            className="mb-2"
            style={{
              color: st.warn,
              fontSize: 10,
              letterSpacing: '0.32em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
          >
            ⚠️ Scandal arc · stage {stageIndex + 1} of {STAGES.length}
          </div>
          <h2
            className="mb-3"
            style={{
              color: ink.hi,
              fontFamily: type_.serif,
              fontSize: 'clamp(1.7rem, 4vw, 2.2rem)',
              fontWeight: 500,
              lineHeight: 1.1,
            }}
          >
            {stage.title}
          </h2>
          <p className="mb-6" style={{ color: ink.body, fontFamily: type_.serif, fontSize: 15, lineHeight: 1.55 }}>
            {stage.body}
          </p>
          <div className="flex flex-col gap-2">
            {stage.options.map(opt => (
              <button
                key={opt.id}
                onClick={() => choose(opt)}
                className="text-left px-4 py-3 rounded-xl transition-colors"
                style={{
                  background: surface.deep,
                  border: `1px solid ${surface.borderHi}`,
                }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = st.warn)}
                onMouseLeave={e => (e.currentTarget.style.borderColor = surface.borderHi)}
              >
                <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 15, fontWeight: 500 }}>
                  {opt.label}
                </div>
                <div className="text-[12px] mt-0.5" style={{ color: ink.body }}>
                  {opt.blurb}
                </div>
              </button>
            ))}
          </div>
          <div className="mt-4 text-center">
            <button
              onClick={dismiss}
              className="text-[11px]"
              style={{ color: ink.faint, fontFamily: type_.mono, letterSpacing: '0.1em', textTransform: 'uppercase' }}
            >
              Not now — remind me later
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
