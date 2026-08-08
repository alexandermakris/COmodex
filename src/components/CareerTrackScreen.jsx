// CareerTrackScreen.jsx — Full-screen blocking overlay shown when the player
// hits ~day 365 of a Career run. Lets them pick a track: Bank Trader,
// Hedge Fund, Trading House, or Prop Shop. Stubs are still selectable but
// show a "more depth coming" badge.
//
// Triggered when state.pendingCareerTrack is true and state.careerTrack is null.

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { CAREER_TRACKS } from '../data/careerTracks.js'

export default function CareerTrackScreen() {
  const { state, dispatch } = useStore()
  const [hovered, setHovered] = useState(null)
  const [confirming, setConfirming] = useState(null)

  if (!state.pendingCareerTrack) return null
  if (state.careerTrack) return null

  function commit(trackId) {
    dispatch({ type: 'CHOOSE_CAREER_TRACK', track: trackId })
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="card max-w-4xl w-full mx-auto p-7 space-y-5"
        style={{ boxShadow: '0 0 80px rgba(238,183,101,0.18)' }}
      >
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="text-micro uppercase tracking-[0.5em] text-gold">
            Two years in
          </div>
          <div
            className="font-serif"
            style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1.6rem, 4vw, 2.2rem)' }}
          >
            Pick your career.
          </div>
          <div className="text-data text-text-secondary max-w-xl mx-auto leading-relaxed">
            You've done the bank apprenticeship. The headhunters are calling now. Where do you go from here?
          </div>
        </div>

        {/* Track cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CAREER_TRACKS.map((t) => {
            const isHovered = hovered === t.id
            const isConfirming = confirming === t.id

            return (
              <button
                key={t.id}
                onClick={() => isConfirming ? commit(t.id) : setConfirming(t.id)}
                onMouseEnter={() => setHovered(t.id)}
                onMouseLeave={() => setHovered(null)}
                className="text-left rounded-xl border p-4 space-y-2.5 transition-all duration-200 bg-bg-secondary"
                style={{
                  borderColor: isHovered || isConfirming ? t.colour : 'var(--border, #2A3444)',
                  boxShadow: isHovered || isConfirming ? `0 0 20px ${t.colour}33` : 'none',
                }}
              >
                {/* Icon + label */}
                <div className="flex items-start gap-3">
                  <span className="text-cinema" style={{ fontSize: '1.6rem' }}>{t.icon}</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div
                        className="text-h font-semibold"
                        style={{ color: isHovered || isConfirming ? t.colour : undefined }}
                      >
                        {t.label}
                      </div>
                      {t.isStub && (
                        <span
                          className="text-[9px] font-semibold uppercase tracking-[0.15em] px-1.5 py-0.5 rounded"
                          style={{ color: '#85858A', border: '1px solid #282D33', backgroundColor: '#1A1F2E' }}
                        >
                          Preview
                        </span>
                      )}
                    </div>
                    <div className="text-micro italic text-text-secondary">{t.tagline}</div>
                  </div>
                </div>

                {/* Description */}
                <p className="text-data text-text-secondary leading-relaxed">{t.description}</p>

                {/* Pros */}
                <div className="space-y-0.5">
                  {t.pros.map((pro, i) => (
                    <div key={i} className="text-[12px] text-profit flex gap-1.5">
                      <span className="shrink-0">+</span>
                      <span className="text-text-primary">{pro}</span>
                    </div>
                  ))}
                </div>

                {/* Cons */}
                <div className="space-y-0.5">
                  {t.cons.map((con, i) => (
                    <div key={i} className="text-[12px] text-loss flex gap-1.5">
                      <span className="shrink-0">−</span>
                      <span className="text-text-secondary">{con}</span>
                    </div>
                  ))}
                </div>

                {/* CTA */}
                <div
                  className="text-center mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] py-1.5 rounded"
                  style={{
                    color: isConfirming ? '#0D1117' : t.colour,
                    backgroundColor: isConfirming ? t.colour : `${t.colour}11`,
                    border: `1px solid ${t.colour}55`,
                  }}
                >
                  {isConfirming ? 'Confirm — click again' : `Choose ${t.label}`}
                </div>
              </button>
            )
          })}
        </div>

        <div className="text-center text-micro text-text-secondary pt-1">
          This is a one-way door — your track shapes the rest of this Career.
        </div>
      </motion.div>
    </div>
  )
}
