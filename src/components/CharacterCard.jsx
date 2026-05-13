// Character card. Sidebar widget that shows who you are right now:
// name, rank, mood, ambient first-person thought, and a small SVG portrait
// whose expression reflects mood. Reads from the consequence log + energy
// + recent P&L via deriveMood.

import React, { useMemo, useEffect, useRef } from 'react'
import { useStore, currentPnL } from '../state/store.jsx'
import { deriveMood, pickThought } from '../engine/consequences.js'
import { evaluateRank } from '../engine/ranks.js'

const MOOD_TINT = {
  focused:    '#C8A84B',
  confident:  '#48BB78',
  anxious:    '#FC8181',
  exhausted:  '#6B7280',
  tired:      '#A0AEC0',
  determined: '#F6AD55'
}

const MOOD_LABEL = {
  focused: 'Focused',
  confident: 'Confident',
  anxious: 'Anxious',
  exhausted: 'Exhausted',
  tired: 'Tired',
  determined: 'Determined'
}

export default function CharacterCard() {
  const { state, dispatch } = useStore()
  const rank = evaluateRank(state.stats)
  const recentPnL = useMemo(() => {
    const window = (state.closedTrades || [])
      .filter(t => state.dayIndex - t.exitDay <= 7)
    return window.reduce((s, t) => s + t.pnl, 0)
  }, [state.closedTrades, state.dayIndex])

  const mood = useMemo(() => deriveMood({
    energy: state.energy,
    recentPnL,
    log: state.consequenceLog || [],
    currentDay: state.dayIndex
  }), [state.energy, recentPnL, state.consequenceLog, state.dayIndex])

  // Persist mood history (once per day per change)
  const lastRecordedDayRef = useRef(null)
  useEffect(() => {
    if (lastRecordedDayRef.current !== state.dayIndex && state.mood !== mood) {
      lastRecordedDayRef.current = state.dayIndex
      dispatch({ type: 'SET_MOOD', mood, day: state.dayIndex })
    }
  }, [mood, state.dayIndex])

  // Pick a thought that cycles roughly every ~60s while the card is mounted.
  const [thought, setThought] = React.useState(() => pickThought(mood))
  useEffect(() => {
    setThought(pickThought(mood))
    const id = setInterval(() => setThought(pickThought(mood)), 55_000)
    return () => clearInterval(id)
  }, [mood])

  const tint = MOOD_TINT[mood] || '#C8A84B'

  return (
    <div className="card p-4">
      <div className="flex items-start gap-3">
        <Portrait mood={mood} tint={tint} />
        <div className="flex-1 min-w-0">
          <div className="text-ui font-semibold truncate">{state.name || 'Analyst'}</div>
          <div className="text-micro text-text-secondary mono">{rank.label}</div>
          <div className="mt-2 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ background: tint, boxShadow: `0 0 6px ${tint}` }} />
            <span className="text-micro uppercase tracking-wider" style={{ color: tint }}>{MOOD_LABEL[mood]}</span>
          </div>
        </div>
      </div>
      <div className="mt-3 text-data italic leading-relaxed text-text-secondary border-l-2 pl-3" style={{ borderColor: tint }}>
        “{thought}”
      </div>
    </div>
  )
}

// Tiny inline SVG portrait — deliberately stylised. 5 expression states
// (focused/confident/anxious/exhausted/determined), tired shares exhausted's
// droopy eyes but keeps mouth neutral.
function Portrait({ mood, tint }) {
  // eyes + mouth paths differ per mood
  const eyes = {
    focused:    { ly: 34, ry: 34, lh: 2.2, rh: 2.2 },
    confident:  { ly: 34, ry: 34, lh: 2.2, rh: 2.2 },
    anxious:    { ly: 33, ry: 33, lh: 2.8, rh: 2.8 },
    exhausted:  { ly: 35, ry: 35, lh: 1.2, rh: 1.2 },
    tired:      { ly: 35, ry: 35, lh: 1.4, rh: 1.4 },
    determined: { ly: 34, ry: 34, lh: 2.0, rh: 2.0 }
  }[mood] || { ly: 34, ry: 34, lh: 2.2, rh: 2.2 }

  const mouth = {
    focused:    'M26 49 Q32 50 38 49',
    confident:  'M26 48 Q32 54 38 48',
    anxious:    'M26 51 Q32 46 38 51',
    exhausted:  'M26 51 L38 51',
    tired:      'M26 50 L38 50',
    determined: 'M26 50 L38 50'
  }[mood]

  const brow = {
    focused:    ['M22 29 L30 28', 'M34 28 L42 29'],
    confident:  ['M22 29 L30 29', 'M34 29 L42 29'],
    anxious:    ['M22 27 L30 30', 'M34 30 L42 27'],
    exhausted:  ['M22 30 L30 31', 'M34 31 L42 30'],
    tired:      ['M22 30 L30 30', 'M34 30 L42 30'],
    determined: ['M22 30 L30 28', 'M34 28 L42 30']
  }[mood]

  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-label={`portrait-${mood}`}>
      {/* backing halo */}
      <circle cx="32" cy="32" r="30" fill="#121829" stroke={tint} strokeWidth="1.5" opacity="0.9" />
      {/* shoulders */}
      <path d="M10 62 Q20 48 32 48 Q44 48 54 62 Z" fill="#1A2035" />
      {/* neck */}
      <rect x="28" y="40" width="8" height="8" fill="#3a2a1e" />
      {/* head */}
      <circle cx="32" cy="32" r="14" fill="#d9b38a" />
      {/* hair */}
      <path d="M18 30 Q18 16 32 16 Q46 16 46 30 L44 26 Q40 20 32 20 Q24 20 20 26 Z" fill="#2b1d12" />
      {/* brows */}
      <path d={brow[0]} stroke="#2b1d12" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d={brow[1]} stroke="#2b1d12" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      {/* eyes */}
      <ellipse cx="26" cy={eyes.ly} rx="2.2" ry={eyes.lh} fill="#0A0E1A" />
      <ellipse cx="38" cy={eyes.ry} rx="2.2" ry={eyes.rh} fill="#0A0E1A" />
      {/* mouth */}
      <path d={mouth} stroke="#6b3a2a" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </svg>
  )
}
