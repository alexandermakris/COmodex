// CareerHub.jsx
// Second-level menu accessed from "Career Mode" on the main menu.
//   1. Solo Career (the deep day-by-day simulation, with save slots)
//   2. Leagues (OSM-style private leagues with friends — create or join from inside)
//
// Uses the same dark/gold COmodex aesthetic as the rest of the app.

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { listSlots, deleteSlot } from '../state/store.jsx'
import { fmtUSD } from '../utils/format.js'
import { loadLeagues } from '../engine/leagues.js'
import CharacterAvatar from './shared/CharacterAvatar.jsx'

function formatTimeAgo(timestamp) {
  const diff = Date.now() - timestamp
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor(diff / (1000 * 60 * 60))
  if (days > 1) return `${days} days ago`
  if (days === 1) return 'Yesterday'
  if (hours > 1) return `${hours} hours ago`
  return 'Today'
}

export default function CareerHub({
  profile,
  onBack,
  onNewCareer,     // (slotIndex) => void  — quick-start, sensible defaults
  onCustomCareer,  // (slotIndex) => void  — opens RunSetup for archetype/modifiers/city
  onLoadSlot,      // (slotIndex) => void
  onLeagues,       // () => void  — enters the season-long Leagues mode
}) {
  const slots = listSlots()
  const filledSlots = slots.filter(Boolean)
  const [showSlots, setShowSlots] = useState(false)
  const myLeagues = loadLeagues()

  // One-line summary shown on the My Career card before expanding
  const careerSummary = (() => {
    if (filledSlots.length === 0) return 'Start your long-form career'
    if (filledSlots.length === 1) {
      const s = filledSlots[0]
      return `${s.name} · ${s.cityId} · Day ${s.daysPlayed}`
    }
    return `${filledSlots.length} careers in progress`
  })()

  return (
    <div className="min-h-screen bg-bg-primary px-4 py-8 sm:px-6 sm:py-12">
      <div className="max-w-5xl mx-auto">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={onBack}
            className="text-[#A0AEC0] hover:text-[#C8A84B] text-sm flex items-center gap-1 group transition-colors"
          >
            <span className="group-hover:-translate-x-0.5 transition-transform inline-block">←</span>
            <span>Main menu</span>
          </button>
          {profile && (
            <div className="flex items-center gap-2 text-right">
              {profile.appearance ? (
                <CharacterAvatar appearance={profile.appearance} style={profile.style} size={36} />
              ) : (
                <div className="w-9 h-9 rounded-full bg-[#1A1F2E] border border-[#C8A84B]/30 flex items-center justify-center text-[10px] font-serif text-[#C8A84B]"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                  {(profile.name || '·').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="text-[11px] text-[#A0AEC0] hidden sm:block">{profile.name}</div>
            </div>
          )}
        </div>

        {/* Title */}
        <div className="text-center mb-12">
          <div className="text-[10px] tracking-[0.4em] text-[#C8A84B]/70 uppercase mb-1">COmodex</div>
          <h1
            className="font-serif text-[#F7FAFC]"
            style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(2rem, 5vw, 2.75rem)' }}
          >
            Career Mode
          </h1>
          <div className="text-[11px] text-[#8899AA] mt-2">Build a long-form career, alone or against others.</div>
        </div>

        {/* MY CAREER — one entry that expands to reveal the saves */}
        <section className="mb-10">
          <div className="text-[10px] tracking-[0.3em] text-[#8899AA] uppercase mb-3">Your career</div>

          <button
            onClick={() => setShowSlots(v => !v)}
            className={`w-full card p-5 text-left flex items-center gap-4 transition-colors ${
              showSlots ? 'border-[#C8A84B]/60' : 'hover:border-[#C8A84B]/40'
            }`}
          >
            {/* Avatar slot — your profile face on this card */}
            {profile?.appearance ? (
              <CharacterAvatar appearance={profile.appearance} style={profile.style} size={64} />
            ) : (
              <div className="w-16 h-16 rounded-full bg-[#1A1F2E] border border-[#C8A84B]/30 flex items-center justify-center text-base font-serif text-[#C8A84B]"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                {(profile?.name || '·').slice(0, 2).toUpperCase()}
              </div>
            )}

            <div className="flex-1 min-w-0">
              <div className="font-serif text-xl text-[#F7FAFC]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                My Career
              </div>
              <div className="text-[12px] text-text-secondary truncate">{careerSummary}</div>
            </div>

            <div className="text-[10px] text-[#C8A84B]/70 uppercase tracking-widest flex-shrink-0">
              {showSlots ? 'Hide ▴' : 'Open ▾'}
            </div>
          </button>

          {/* Slot grid — only revealed when My Career is clicked */}
          <AnimatePresence>
            {showSlots && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                  {slots.map((s, i) => (
                    <div key={i} className="card p-4 min-h-[160px] flex flex-col">
                      <div className="text-[10px] text-text-secondary uppercase tracking-wider">Save {i + 1}</div>
                      {s ? (
                        <>
                          <div className="text-h font-semibold mt-1 truncate">{s.name}</div>
                          <div className="text-[11px] text-text-secondary">{s.cityId} · {s.rank}</div>
                          <div className="text-[11px] mono">Day {s.daysPlayed}</div>
                          {s.lastPlayedTimestamp && (
                            <div className="text-[10px] text-[#718096] mt-1">
                              {formatTimeAgo(s.lastPlayedTimestamp)}
                            </div>
                          )}
                          <div className={`mono text-[11px] ${(s.pnl ?? 0) >= 0 ? 'text-profit' : 'text-loss'}`}>
                            {fmtUSD(s.pnl ?? 0, { sign: true, decimals: 0 })}
                          </div>
                          <div className="flex-1" />
                          <div className="flex gap-2 mt-3">
                            <button onClick={() => onLoadSlot(i)} className="btn-primary flex-1 text-[12px]">Resume</button>
                            <button
                              onClick={() => { if (confirm('Delete this save?')) { deleteSlot(i); window.location.reload() } }}
                              className="btn text-[12px]"
                            >×</button>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="text-[11px] text-text-secondary mt-2">Empty</div>
                          <div className="flex-1" />
                          <button onClick={() => onNewCareer(i)} className="btn-primary mt-3 text-[12px]">Start Career</button>
                          {onCustomCareer && (
                            <button
                              onClick={() => onCustomCareer(i)}
                              className="mt-1 text-[10px] text-[#8899AA] hover:text-[#C8A84B] transition-colors"
                            >
                              Customise run →
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* COMPETE — Leagues entry. Players create or join private leagues with their own market. */}
        <section>
          <div className="text-[10px] tracking-[0.3em] text-[#8899AA] uppercase mb-3">Compete</div>
          <button
            onClick={onLeagues}
            className="w-full card p-5 text-left flex flex-col gap-1 transition-colors hover:border-[#C8A84B]/50"
          >
            <div className="flex items-center justify-between">
              <div className="font-serif text-lg" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                Leagues
              </div>
              <div className="text-[10px] text-[#C8A84B]/60 uppercase tracking-widest">
                {myLeagues.length > 0
                  ? `${myLeagues.length} active`
                  : 'Create or join'}
              </div>
            </div>
            <div className="text-[11px] text-text-secondary leading-snug mt-1">
              Private leagues with your friends. Each league runs its own market and season — invite a roster and play it out.
            </div>
            <div className="text-[10px] text-[#C8A84B]/60 uppercase tracking-widest mt-2">
              {myLeagues.length > 0 ? 'Open Leagues →' : 'Get started →'}
            </div>
          </button>
        </section>
      </div>
    </div>
  )
}
