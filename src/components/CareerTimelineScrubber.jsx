// CareerTimelineScrubber.jsx
// Career bible Feature 6 — The Career Timeline Scrubber.
//
// Horizontal scrubbable timeline that places every career milestone on
// a calendar axis. Hover (or tap on mobile) to preview that day's
// entry. Distinct from the existing vertical CareerTimeline.jsx which
// is a sidebar list — this is a full-width visual timeline.

import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'

const KIND_META = {
  promotion:  { dot: '#EEB765', label: 'PROMOTION', glyph: '↑' },
  big_win:    { dot: '#48BB78', label: 'WIN',       glyph: '★' },
  big_loss:   { dot: '#FC8181', label: 'LOSS',      glyph: '◇' },
  compliance: { dot: '#F6AD55', label: 'COMPLIANCE',glyph: '⚠' },
  city_move:  { dot: '#63B3ED', label: 'MOVE',      glyph: '⌖' },
  milestone:  { dot: '#A78BFA', label: 'MILESTONE', glyph: '◆' },
}

function formatDay(day) {
  if (!Number.isFinite(day)) return '—'
  return `Day ${day}`
}

export default function CareerTimelineScrubber() {
  const { state } = useStore()
  const [hovered, setHovered] = useState(null)

  const today = state.dayIndex || 0
  const startDay = useMemo(() => {
    const events = state.careerTimeline || []
    const earliest = events.reduce((m, e) => (e.day < m ? e.day : m), today)
    return Math.max(0, Math.min(earliest, today - 30))
  }, [state.careerTimeline, today])
  const span = Math.max(1, today - startDay)

  const events = useMemo(() => {
    return (state.careerTimeline || [])
      .filter(e => Number.isFinite(e.day))
      .sort((a, b) => a.day - b.day)
  }, [state.careerTimeline])

  if (events.length === 0) {
    return (
      <div
        className="rounded-2xl p-6"
        style={{
          background: '#071017',
          border: '1px solid #282D33',
        }}
      >
        <div className="text-[10px] mb-3" style={{ color: '#F2C778', letterSpacing: '0.32em', textTransform: 'uppercase', fontWeight: 700 }}>
          Career timeline
        </div>
        <div style={{ color: '#85858A', fontStyle: 'italic', fontFamily: "'Playfair Display', serif", fontSize: 14 }}>
          No milestones yet. Every trade is a line in the story to come.
        </div>
      </div>
    )
  }

  const hoveredEvent = hovered != null ? events[hovered] : null

  return (
    <div
      className="rounded-2xl p-6"
      style={{
        background: 'linear-gradient(165deg, #14110A 0%, #071017 100%)',
        border: '1px solid rgba(238,183,101,0.30)',
      }}
    >
      <div className="flex items-baseline justify-between mb-5">
        <div
          style={{
            color: '#F2C778',
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.32em',
            textTransform: 'uppercase',
          }}
        >
          Career timeline · scrub
        </div>
        <div className="text-[11px] tabular-nums" style={{ color: '#85858A', fontFamily: "'JetBrains Mono', monospace" }}>
          {events.length} moment{events.length === 1 ? '' : 's'} · day {startDay} → {today}
        </div>
      </div>

      {/* The track */}
      <div
        className="relative mb-3"
        style={{ height: 60 }}
        onMouseLeave={() => setHovered(null)}
      >
        {/* Backing line */}
        <div
          className="absolute left-0 right-0 rounded-full"
          style={{ top: 28, height: 2, background: 'linear-gradient(90deg, #181D22, #282D33, #181D22)' }}
        />
        {/* "You are here" marker at today */}
        <div
          className="absolute"
          style={{
            left: '100%',
            top: 18,
            transform: 'translateX(-50%)',
            color: '#EEB765',
            fontSize: 9,
            fontFamily: "'JetBrains Mono', monospace",
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
          }}
        >
          today
        </div>
        {/* Event dots */}
        {events.map((e, i) => {
          const meta = KIND_META[e.kind] || KIND_META.milestone
          const pct = ((e.day - startDay) / span) * 100
          const isHovered = hovered === i
          return (
            <motion.button
              key={i}
              onMouseEnter={() => setHovered(i)}
              onFocus={() => setHovered(i)}
              onClick={() => setHovered(hovered === i ? null : i)}
              className="absolute -translate-x-1/2"
              style={{
                left: `${Math.min(98, Math.max(2, pct))}%`,
                top: 18,
                width: 24,
                height: 24,
                borderRadius: 9999,
                background: `${meta.dot}24`,
                border: `2px solid ${meta.dot}`,
                color: meta.dot,
                fontSize: 11,
                lineHeight: '20px',
                textAlign: 'center',
                cursor: 'pointer',
                boxShadow: isHovered ? `0 0 0 4px ${meta.dot}33, 0 0 14px ${meta.dot}66` : 'none',
                transition: 'box-shadow 0.18s ease, transform 0.18s ease',
                transform: isHovered ? 'translateX(-50%) scale(1.15)' : 'translateX(-50%)',
              }}
              aria-label={`${meta.label} on day ${e.day}`}
            >
              {meta.glyph}
            </motion.button>
          )
        })}
      </div>

      {/* Hover preview */}
      <AnimatePresence mode="wait">
        {hoveredEvent ? (
          <motion.div
            key={hovered}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="rounded-xl px-4 py-3"
            style={{
              background: '#050B13',
              border: `1px solid ${(KIND_META[hoveredEvent.kind] || KIND_META.milestone).dot}55`,
            }}
          >
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                style={{
                  color: (KIND_META[hoveredEvent.kind] || KIND_META.milestone).dot,
                  background: `${(KIND_META[hoveredEvent.kind] || KIND_META.milestone).dot}1a`,
                  letterSpacing: '0.12em',
                }}
              >
                {(KIND_META[hoveredEvent.kind] || KIND_META.milestone).label}
              </span>
              <span
                className="text-[11px] tabular-nums"
                style={{ color: '#85858A', fontFamily: "'JetBrains Mono', monospace" }}
              >
                {formatDay(hoveredEvent.day)}
              </span>
            </div>
            <div
              style={{
                color: '#FCFBFA',
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 15,
                lineHeight: 1.4,
              }}
            >
              {hoveredEvent.text || hoveredEvent.tradeName || 'A career moment.'}
            </div>
          </motion.div>
        ) : (
          <div
            className="text-[12px] italic text-center py-2"
            style={{ color: '#85858A', fontFamily: "'Playfair Display', serif" }}
          >
            Hover or tap a marker to preview that day.
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
