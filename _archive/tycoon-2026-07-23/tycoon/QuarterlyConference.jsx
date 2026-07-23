// QuarterlyConference.jsx — Tycoon T13: Quarterly Conferences
// Once-per-quarter networking modal. Player picks one of three
// contacts to spend the evening with; each contact unlocks a small
// firm bonus (LP intro, trader lead, or research access).

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_,
} from '../../styles/tokens.js'
import { sfx } from '../../utils/sound.js'

const QUARTER_MS = 90 * 24 * 60 * 60 * 1000
const KEY = (id) => `commodex_conference_seen_${id || 'default'}`

const ROSTER = [
  { id: 'lp_scout', name: 'Hannah Roth', role: 'LP Scout · Maple Capital', perk: 'Warm intro to a new $5M family-office LP next quarter.' },
  { id: 'headhunter', name: 'Idris Khan', role: 'Headhunter · Selby Partners', perk: 'Two off-market trader candidates added to your roster.' },
  { id: 'analyst', name: 'Juno Park', role: 'Independent analyst', perk: 'Bespoke 30-day research report on your top sector exposure.' },
]

export default function QuarterlyConference({ state }) {
  const [open, setOpen] = useState(false)
  const [choice, setChoice] = useState(null)

  useEffect(() => {
    let last = 0
    try { last = parseInt(localStorage.getItem(KEY(state.id)) || '0', 10) } catch {}
    if (Date.now() - last >= QUARTER_MS) {
      setTimeout(() => { setOpen(true); sfx.modalSpring() }, 3000)
    }
  }, [state.id])

  function commit(opt) {
    setChoice(opt)
    try { localStorage.setItem(KEY(state.id), String(Date.now())) } catch {}
    sfx.achievement()
    setTimeout(() => setOpen(false), 1500)
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
          style={{ background: 'rgba(0,0,0,0.78)' }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="rounded-3xl w-full max-w-2xl"
            style={{ background: surface.raised, border: `1px solid ${gold.edge}` }}
          >
            <div className="px-7 py-7">
              <div style={{ color: gold.warm, fontSize: 10, letterSpacing: '0.32em', textTransform: 'uppercase', fontFamily: type_.mono, marginBottom: 4 }}>
                🥂 Quarterly conference
              </div>
              <h2 style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 'clamp(1.7rem, 4vw, 2.2rem)', fontWeight: 500, marginBottom: 16 }}>
                Pick who you spend the evening with.
              </h2>
              {choice ? (
                <div className="text-[14px]" style={{ color: ink.hi, fontFamily: type_.serif }}>
                  ✓ You spent the evening with <strong style={{ color: gold.warm }}>{choice.name}</strong>. {choice.perk}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {ROSTER.map(opt => (
                    <button
                      key={opt.id}
                      onClick={() => commit(opt)}
                      className="text-left px-4 py-3 rounded-xl transition-colors"
                      style={{ background: surface.deep, border: `1px solid ${surface.borderHi}` }}
                      onMouseEnter={e => (e.currentTarget.style.borderColor = gold.edge)}
                      onMouseLeave={e => (e.currentTarget.style.borderColor = surface.borderHi)}
                    >
                      <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 15 }}>{opt.name}</div>
                      <div className="text-[11px] mt-0.5" style={{ color: gold.warm, fontFamily: type_.mono }}>{opt.role}</div>
                      <div className="text-[12px] mt-1" style={{ color: ink.body }}>{opt.perk}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
