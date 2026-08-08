// TimeControlBar — manual-only day control bar.
// No auto-advance, no speed chips. Just NEXT → to step through phases
// and a Jump shortcut on desktop. Sits above BottomNav on mobile.

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { CITIES } from '../data/cities.js'
import { rankById } from '../engine/ranks.js'
import { cohortProgress, nextRankAfter } from '../engine/cohortPromotion.js'
import { SCHEDULED_EVENTS } from '../engine/events.js'
import { calendarFor } from '../state/calendar.js'

export default function TimeControlBar({ onNext, onJump, canAdvance, blockReason }) {
  const { state } = useStore()
  const cal = state.calendar || calendarFor(state.dayIndex)
  const rank = rankById(state.rank)
  const prog = cohortProgress(state)
  const nx = nextRankAfter(state.rank)
  const cityName = CITIES[state.cityId]?.name || ''

  const [jumpOpen, setJumpOpen] = useState(false)
  const [warning, setWarning] = useState(null)

  const requestJump = (target) => {
    setJumpOpen(false)
    if (state.positions && state.positions.length > 0) setWarning(target)
    else doJump(target)
  }

  const doJump = (target) => {
    setWarning(null)
    let days = 0
    if (target === 'next_event') days = daysToNextEvent(state) || 3
    else if (target === 'next_monday') {
      const dow = cal.dayOfWeek
      days = ((8 - dow) % 7) || 7
    } else if (target === 'end_of_month') {
      days = Math.max(1, monthDaysLeft(cal))
    }
    onJump(days, { stopOnEvent: false })
  }

  const dayLabel = `${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][cal.dayOfWeek]} · ${cal.label}`

  return (
    <>
      {/* Mobile: bottom-16 (above BottomNav). Desktop: bottom-0 */}
      <div className="fixed bottom-16 lg:bottom-0 inset-x-0 z-30 bg-bg-secondary/95 backdrop-blur border-t border-border">
        <div className="px-3 py-2 flex items-center gap-3 max-w-[1600px] mx-auto">

          {/* NEXT → */}
          <button
            onClick={onNext}
            disabled={!canAdvance}
            className={`flex-shrink-0 px-4 py-2 rounded-lg border-2 border-gold text-gold font-semibold text-sm mono
              hover:bg-gold hover:text-bg-primary transition-all disabled:opacity-40
              ${canAdvance ? 'shadow-[0_0_10px_rgba(238,183,101,0.2)]' : ''}`}
          >
            NEXT →
          </button>

          {/* Centre: date + rank progress */}
          <div className="flex-1 min-w-0 text-center">
            <AnimatePresence mode="popLayout">
              <motion.div
                key={cal.abs}
                initial={{ y: 5, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -5, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="mono text-sm text-text-primary leading-tight truncate"
              >
                {dayLabel}
              </motion.div>
            </AnimatePresence>
            <div className="hidden sm:flex items-center justify-center gap-1.5 mt-0.5">
              <span className="text-[10px] text-text-secondary mono truncate max-w-[90px]">{cityName} · {rank.label}</span>
              <div className="w-16 h-1 rounded-full bg-bg-primary overflow-hidden flex-shrink-0" title={prog.label}>
                <div className="h-full bg-gold rounded-full transition-all" style={{ width: `${prog.fraction * 100}%` }} />
              </div>
              {nx && <span className="text-[10px] text-text-secondary mono">→ {nx.label}</span>}
            </div>
          </div>

          {/* Blocked hint */}
          {!canAdvance && (
            <span className="text-[10px] mono text-yellow-500 uppercase tracking-wider flex-shrink-0">
              {blockReason === 'decision' ? 'make your call' : 'paused'}
            </span>
          )}

          {/* Jump — desktop only */}
          <div className="relative hidden lg:block flex-shrink-0">
            <button
              onClick={() => setJumpOpen(v => !v)}
              className="px-3 py-1.5 rounded-md text-sm border border-border text-text-secondary hover:text-text-primary mono"
            >
              Jump ▾
            </button>
            {jumpOpen && (
              <div className="absolute bottom-full right-0 mb-2 bg-bg-primary border border-border rounded-lg overflow-hidden shadow-xl min-w-[200px]">
                <JumpOption label="Next Event"   subtitle={describeNextEvent(state)}                onClick={() => requestJump('next_event')} />
                <JumpOption label="Next Monday"  subtitle={`${((8 - cal.dayOfWeek) % 7) || 7} days`} onClick={() => requestJump('next_monday')} />
                <JumpOption label="End of Month" subtitle={`${monthDaysLeft(cal)} days`}             onClick={() => requestJump('end_of_month')} />
              </div>
            )}
          </div>

        </div>
      </div>

      {warning && (
        <JumpWarning target={warning} onCancel={() => setWarning(null)} onConfirm={() => doJump(warning)} />
      )}
    </>
  )
}

function JumpOption({ label, subtitle, onClick }) {
  return (
    <button onClick={onClick} className="w-full text-left px-3 py-2 hover:bg-bg-secondary border-b border-border last:border-b-0">
      <div className="text-sm text-text-primary">{label}</div>
      <div className="text-[10px] text-text-secondary mono">{subtitle}</div>
    </button>
  )
}

function JumpWarning({ target, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center px-4">
      <div className="card max-w-md w-full p-6 space-y-4">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Open positions</div>
        <div className="text-sm leading-relaxed text-text-primary">
          You have open positions. Time-skipping will run the market through every day without a reaction window. Your positions will be priced at market on arrival.
        </div>
        <div className="flex justify-between gap-2">
          <button onClick={onCancel} className="btn">Stay Here</button>
          <button onClick={onConfirm} className="btn-primary">Skip anyway</button>
        </div>
      </div>
    </div>
  )
}

// ── helpers ──────────────────────────────────────────────────────────────────

function monthDaysLeft(cal) {
  const MONTH_DAYS = [31,28,31,30,31,30,31,31,30,31,30,31]
  return MONTH_DAYS[cal.month] - cal.day + 1
}

function daysToNextEvent(state) {
  for (let i = 1; i <= 30; i++) {
    const cal = calendarFor(state.dayIndex + i)
    const fake = { calendar: cal, dayIndex: state.dayIndex + i }
    if (SCHEDULED_EVENTS.some(ev => ev.fires(fake))) return i
  }
  return null
}

function describeNextEvent(state) {
  for (let i = 1; i <= 30; i++) {
    const cal = calendarFor(state.dayIndex + i)
    const fake = { calendar: cal, dayIndex: state.dayIndex + i }
    const ev = SCHEDULED_EVENTS.find(e => e.fires(fake))
    if (ev) return `${ev.title} · ${i}d`
  }
  return 'No events soon'
}
