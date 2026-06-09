// CareerEventCard — BitLife-style narrative event card.
// Full-screen overlay that fires during the morning brief phase.
// Props:
//   event     — CAREER_EVENTS entry
//   onChoice  — fn(choiceIndex, outcome) — called when player picks an option
//   onDismiss — fn() — called after outcome note fades (card self-closes)

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CATEGORY_META, CHARACTER_AVATARS } from '../data/careerEvents.js'

export default function CareerEventCard({ event, onChoice, onDismiss }) {
  const [chosen, setChosen] = useState(null)   // index of the chosen option
  const [showOutcome, setShowOutcome] = useState(false)

  const meta = CATEGORY_META[event.category] || { label: event.category, color: '#9F7AEA' }

  // Characters referenced in this event
  const chars = (event.characters || []).map(id => CHARACTER_AVATARS[id]).filter(Boolean)

  function handleChoice(idx) {
    if (chosen !== null) return  // already chose
    setChosen(idx)
    setShowOutcome(true)
    onChoice(idx, event.choices[idx])
  }

  // Auto-dismiss after showing outcome note. Life events linger longer because
  // their notes are heavier and the choice should feel like it mattered.
  useEffect(() => {
    if (!showOutcome) return
    const dwell = event.category === 'LIFE' ? 3800 : 1800
    const t = setTimeout(() => {
      onDismiss()
    }, dwell)
    return () => clearTimeout(t)
  }, [showOutcome, event.category])

  const chosenOutcome = chosen !== null ? event.choices[chosen]?.outcome : null

  // Stat change display helpers
  function statLabel(key) {
    return key === 'knowledge' ? 'Knowledge'
         : key === 'risk'      ? 'Risk'
         : key === 'decision'  ? 'Decision'
         : key
  }
  const statKeys = chosenOutcome
    ? ['knowledge', 'risk', 'decision'].filter(k => typeof chosenOutcome[k] === 'number')
    : []

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 340, damping: 30 }}
        className="w-full max-w-md bg-[#FCF8EE] border border-[#D9CDAC] rounded-2xl shadow-2xl overflow-hidden"
      >
        {/* Category header strip */}
        <div
          className="px-5 pt-4 pb-2 flex items-center justify-between"
          style={{ borderBottom: `1px solid ${meta.color}22` }}
        >
          <div className="flex items-center gap-2">
            {/* Character avatars */}
            {chars.map(c => (
              <span
                key={c.label}
                title={c.label}
                className="text-base leading-none"
                style={{ filter: `drop-shadow(0 0 4px ${c.color})` }}
              >
                {c.emoji}
              </span>
            ))}
            <span
              className="text-[10px] font-semibold uppercase tracking-[0.15em]"
              style={{ color: meta.color }}
            >
              {meta.label}
            </span>
          </div>
          {chars.length > 0 && (
            <span className="text-[10px] text-[#718096]">
              {chars.map(c => c.label).join(', ')}
            </span>
          )}
        </div>

        {/* Event text */}
        <div className="px-5 pt-5 pb-4">
          <p className="font-serif text-[17px] leading-relaxed text-[#17271B]">
            {event.text}
          </p>
        </div>

        {/* Choices or outcome */}
        <div className="px-5 pb-6">
          <AnimatePresence mode="wait">
            {!showOutcome ? (
              <motion.div
                key="choices"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="space-y-2.5 mt-1"
              >
                {event.choices.map((choice, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleChoice(idx)}
                    className="w-full text-left px-4 py-3 rounded-xl border border-[#D9CDAC] text-[13px] text-[#2E3C30] leading-snug
                               hover:border-[#4A5568] hover:bg-[#EBE0C6] active:scale-[0.98] transition-all duration-150"
                  >
                    {choice.label}
                  </button>
                ))}
              </motion.div>
            ) : (
              <motion.div
                key="outcome"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-2 space-y-3"
              >
                {/* Chosen label, dimmed */}
                <div className="text-[11px] text-[#4A5568] italic">
                  {event.choices[chosen]?.label}
                </div>

                {/* Outcome note */}
                {chosenOutcome?.note && (
                  <p className="text-[14px] text-[#586A5B] leading-relaxed italic">
                    {chosenOutcome.note}
                  </p>
                )}

                {/* Stat changes */}
                {(statKeys.length > 0 || typeof chosenOutcome?.cash === 'number' || typeof chosenOutcome?.energy === 'number') && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {statKeys.map(k => (
                      <span
                        key={k}
                        className="text-[11px] font-medium px-2 py-0.5 rounded-full border"
                        style={{
                          color: chosenOutcome[k] > 0 ? '#2E9D5A' : '#BE3A2B',
                          borderColor: chosenOutcome[k] > 0 ? '#2E9D5A33' : '#BE3A2B33',
                          backgroundColor: chosenOutcome[k] > 0 ? '#2E9D5A10' : '#BE3A2B10',
                        }}
                      >
                        {chosenOutcome[k] > 0 ? '+' : ''}{chosenOutcome[k]} {statLabel(k)}
                      </span>
                    ))}
                    {typeof chosenOutcome?.cash === 'number' && chosenOutcome.cash !== 0 && (
                      <span
                        className="text-[11px] font-medium px-2 py-0.5 rounded-full border"
                        style={{
                          color: chosenOutcome.cash > 0 ? '#2E9D5A' : '#BE3A2B',
                          borderColor: chosenOutcome.cash > 0 ? '#2E9D5A33' : '#BE3A2B33',
                          backgroundColor: chosenOutcome.cash > 0 ? '#2E9D5A10' : '#BE3A2B10',
                        }}
                      >
                        {chosenOutcome.cash > 0 ? '+' : ''}${Math.abs(chosenOutcome.cash)}
                      </span>
                    )}
                    {typeof chosenOutcome?.energy === 'number' && chosenOutcome.energy !== 0 && (
                      <span
                        className="text-[11px] font-medium px-2 py-0.5 rounded-full border"
                        style={{
                          color: chosenOutcome.energy > 0 ? '#63B3ED' : '#BE3A2B',
                          borderColor: chosenOutcome.energy > 0 ? '#63B3ED33' : '#BE3A2B33',
                          backgroundColor: chosenOutcome.energy > 0 ? '#63B3ED10' : '#BE3A2B10',
                        }}
                      >
                        {chosenOutcome.energy > 0 ? '+' : ''}{chosenOutcome.energy} Energy
                      </span>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  )
}
