// TradingFloor.jsx
// Career bible Feature 11 — Visual Trading Floor.
//
// Shows the 5 named characters from your city (colleague, desk_rival,
// mentor, client, admin) as desk tiles with a per-character status
// indicator and a status message that varies by:
//   - relationship score (state.characterRelationships)
//   - active situation cards / events
//   - day-of-week
//   - whether they're "in" (random per-day seeded by day + character id)
//
// Mounts in DailyLoop sidebar. Not a major game system — pure visual
// presence for the desk so it stops being a list of names in the brief.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { CHARACTERS } from '../data/characters.js'

// Per-role icon + color
const ROLE_META = {
  colleague:  { icon: '◯', label: 'Colleague',   accent: '#48BB78' },
  desk_rival: { icon: '◆', label: 'Desk Rival',  accent: '#FC8181' },
  mentor:     { icon: '★', label: 'Mentor',      accent: '#EEB765' },
  client:     { icon: '◈', label: 'Client',      accent: '#63B3ED' },
  admin:      { icon: '◐', label: 'Operations',  accent: '#A6A5A9' },
}

// Per-status presence styling
function statusFor(char, state, isIn) {
  if (!isIn) {
    return { label: 'Out', dot: '#5F6165', tint: 0.4 }
  }
  const rel = state.characterRelationships?.[char.id] ?? 0
  if (rel >= 6) return { label: 'Available', dot: '#48BB78', tint: 1 }
  if (rel >= 0) return { label: 'At desk', dot: '#EEB765', tint: 1 }
  return { label: 'Tense', dot: '#FC8181', tint: 0.85 }
}

// Per-character one-line status that varies day-to-day
function statusMessage(char, state, isIn, dayOfWeek) {
  if (!isIn) {
    // Per-role "out" reasons
    const OUT = {
      colleague:  ['On a research trip.', 'Working from the apartment today.', 'Conference until Wednesday.'],
      desk_rival: ['Off the desk — vague reason.', 'In Geneva, ostensibly.', 'Annual leave.'],
      mentor:    ['In an exec meeting all morning.', 'Off-floor with HR.', 'Out today — back tomorrow.'],
      client:    ['Travelling. Call goes through assistant.', 'Out of the office until Monday.', 'On the road.'],
      admin:     ['On leave for a few days.', 'In a senior meeting.', 'Back tomorrow.'],
    }
    const pool = OUT[char.role] || OUT.colleague
    return pool[(char.id.length + state.dayIndex) % pool.length]
  }

  const ROLE_LINES = {
    colleague: [
      'Reading the overnight tape carefully.',
      'On the phone to a sell-side analyst.',
      'Building a spreadsheet you should ask about.',
      'Quiet today — heads-down on a thesis.',
    ],
    desk_rival: [
      'Watching the open. Doesn\'t look up.',
      'Just put on a position. Won\'t say what.',
      'Asked about your book yesterday. Take the hint.',
      'In the zone — best to leave them.',
    ],
    mentor: [
      'Looking up from the screen as you arrive.',
      'Glances at your P&L without comment.',
      'On a call with the partners. Speaker phone half-muted.',
      'Drinking coffee. Reading the FT in print.',
    ],
    client: [
      'On hold for you on line two.',
      'Sent a memo overnight. Worth reading.',
      'Available for a call after lunch.',
      'Quiet today. Watch their order flow.',
    ],
    admin: [
      'Sorting out paperwork. Says hi.',
      'In a back-to-back morning, then free.',
      'Has a folder for you. Pick it up.',
      'Holding the floor together.',
    ],
  }
  const pool = ROLE_LINES[char.role] || ROLE_LINES.colleague
  // Friday = friendlier line
  const idx = dayOfWeek === 5
    ? Math.min(pool.length - 1, 1)
    : (char.id.length + state.dayIndex) % pool.length
  return pool[idx]
}

export default function TradingFloor() {
  const { state } = useStore()
  const cityChars = (CHARACTERS[state.cityId] || []).slice(0, 5)

  const enriched = useMemo(() => {
    const day = state.dayIndex || 0
    const dow = state.calendar?.dayOfWeek ?? day % 7
    return cityChars.map((char, i) => {
      // Seeded "in/out" — most are in most days. Each character has a
      // different cadence (every 9th, every 12th day they're out, etc).
      const cadence = 7 + (char.id.length % 5)
      const offset = char.id.charCodeAt(0) % cadence
      const isIn = ((day + offset) % cadence) !== 0
      const meta = ROLE_META[char.role] || ROLE_META.colleague
      const status = statusFor(char, state, isIn)
      const message = statusMessage(char, state, isIn, dow)
      return { char, meta, status, message, isIn }
    })
  }, [cityChars, state.dayIndex, state.characterRelationships, state.calendar?.dayOfWeek])

  if (cityChars.length === 0) return null

  return (
    <div
      className="rounded-2xl p-5"
      style={{
        background: 'linear-gradient(165deg, #14110A 0%, #071017 100%)',
        border: '1px solid rgba(238,183,101,0.22)',
      }}
    >
      <div className="flex items-baseline justify-between mb-4">
        <div
          style={{
            color: '#F2C778',
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.32em',
            textTransform: 'uppercase',
          }}
        >
          The trading floor
        </div>
        <div className="text-[11px]" style={{ color: '#85858A', fontFamily: "'JetBrains Mono', monospace" }}>
          {enriched.filter(e => e.isIn).length} / {enriched.length} in
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {enriched.map(({ char, meta, status, message, isIn }, i) => {
          const rel = state.characterRelationships?.[char.id] ?? 0
          return (
            <motion.div
              key={char.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: status.tint, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.04 }}
              className="rounded-xl px-3 py-2.5 transition-colors"
              style={{
                background: '#050B13',
                border: `1px solid ${meta.accent}33`,
              }}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <span
                  className="inline-flex items-center justify-center rounded-full text-[10px]"
                  style={{
                    width: 22,
                    height: 22,
                    background: `${meta.accent}1a`,
                    border: `1px solid ${meta.accent}66`,
                    color: meta.accent,
                  }}
                >
                  {meta.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <div
                    className="truncate"
                    style={{
                      color: '#FCFBFA',
                      fontFamily: "'Playfair Display', Georgia, serif",
                      fontSize: 14,
                      fontWeight: 500,
                      lineHeight: 1.1,
                    }}
                  >
                    {char.name}
                  </div>
                  <div
                    className="truncate text-[10px]"
                    style={{ color: '#85858A', fontFamily: "'JetBrains Mono', monospace", letterSpacing: '0.04em' }}
                  >
                    {meta.label}
                  </div>
                </div>
                <span
                  className="inline-block rounded-full shrink-0"
                  style={{
                    width: 7,
                    height: 7,
                    background: status.dot,
                    boxShadow: isIn ? `0 0 8px ${status.dot}` : 'none',
                  }}
                  title={status.label}
                />
              </div>
              <div
                className="text-[11px] leading-snug"
                style={{ color: '#A6A5A9', fontStyle: 'italic', fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                {message}
              </div>
              {rel !== 0 && (
                <div
                  className="text-[10px] mt-1 tabular-nums"
                  style={{
                    color: rel > 0 ? '#48BB78' : '#FC8181',
                    fontFamily: "'JetBrains Mono', monospace",
                  }}
                >
                  rel {rel > 0 ? '+' : ''}{rel}
                </div>
              )}
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
