// BullionCupView.jsx — Online F6: The Bullion Cup
//
// The annual society-wide knockout. v1 ships with a mocked 16-entrant
// bracket so the surface exists for the operator + first 50 players.
// v2 connects to a real `cup_brackets` table populated when the
// committee runs the Cup.

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st, cls,
} from '../../styles/tokens.js'

// 16 mocked entrants. v2 replaces with a Supabase query.
const ENTRANTS = [
  'Kayla', 'Marcus', 'Sarah', 'Tom', 'Eleni', 'Felix', 'Priya', 'Jay',
  'Mei', 'Lukas', 'Anya', 'Olu', 'Sofia', 'Ben', 'Aishwarya', 'Theo',
]

// Mock the bracket as the cup might look 4 weeks in: round of 16 done,
// quarter-finals ongoing.
const ROUNDS = [
  { name: 'Round of 16', completed: true,
    matches: [
      { a: 'Kayla',   b: 'Marcus',     winner: 'Kayla',   score: '+12.4% vs +8.1%' },
      { a: 'Sarah',   b: 'Tom',        winner: 'Sarah',   score: '+9.8% vs +9.0%' },
      { a: 'Eleni',   b: 'Felix',      winner: 'Eleni',   score: '+14.1% vs -2.3%' },
      { a: 'Priya',   b: 'Jay',        winner: 'Priya',   score: '+7.8% vs +6.2%' },
      { a: 'Mei',     b: 'Lukas',      winner: 'Mei',     score: '+11.2% vs +5.1%' },
      { a: 'Anya',    b: 'Olu',        winner: 'Olu',     score: '+4.0% vs +9.5%' },
      { a: 'Sofia',   b: 'Ben',        winner: 'Sofia',   score: '+6.6% vs +3.2%' },
      { a: 'Aishwarya', b: 'Theo',     winner: 'Aishwarya', score: '+8.9% vs +0.4%' },
    ],
  },
  { name: 'Quarter-finals', live: true,
    matches: [
      { a: 'Kayla',   b: 'Sarah',     live: true, score: 'Day 3 of 7 · Kayla +5.2%, Sarah +3.1%' },
      { a: 'Eleni',   b: 'Priya',     live: true, score: 'Day 3 of 7 · Eleni +4.4%, Priya +5.0%' },
      { a: 'Mei',     b: 'Olu',       live: true, score: 'Day 3 of 7 · Mei +2.1%, Olu +2.8%' },
      { a: 'Sofia',   b: 'Aishwarya', live: true, score: 'Day 3 of 7 · Sofia +1.0%, Aishwarya +1.2%' },
    ],
  },
  { name: 'Semi-finals', upcoming: true, matches: [{ tbd: true }, { tbd: true }] },
  { name: 'Final', upcoming: true, matches: [{ tbd: true }] },
]

function MatchPill({ m }) {
  if (m.tbd) {
    return (
      <div
        className="px-3 py-2 rounded-lg text-[12px] italic"
        style={{ background: surface.deep, border: `1px dashed ${surface.borderHi}`, color: ink.ghost }}
      >
        TBD
      </div>
    )
  }
  return (
    <div
      className="px-3 py-2 rounded-lg"
      style={{
        background: m.live ? `${st.warn}1a` : surface.deep,
        border: `1px solid ${m.live ? `${st.warn}55` : surface.border}`,
      }}
    >
      <div className="flex items-center justify-between">
        <span style={{ color: m.winner === m.a ? gold.warm : ink.body, fontSize: 13, fontFamily: type_.serif, fontWeight: m.winner === m.a ? 600 : 400 }}>
          {m.a}
        </span>
        <span style={{ color: ink.ghost, fontSize: 11 }}>vs</span>
        <span style={{ color: m.winner === m.b ? gold.warm : ink.body, fontSize: 13, fontFamily: type_.serif, fontWeight: m.winner === m.b ? 600 : 400 }}>
          {m.b}
        </span>
      </div>
      <div className="mt-1 text-[10px] tabular-nums" style={{ color: ink.faint, fontFamily: type_.mono }}>
        {m.score}
      </div>
    </div>
  )
}

const OPTIN_KEY = 'commodex_cup_optin_v1'

export default function BullionCupView({ onExit }) {
  const [optedIn, setOptedIn] = useState(() => {
    try { return localStorage.getItem(OPTIN_KEY) === '1' } catch { return false }
  })
  function toggle() {
    const next = !optedIn
    setOptedIn(next)
    try { localStorage.setItem(OPTIN_KEY, next ? '1' : '0') } catch {}
  }

  return (
    <div className={cls.page}>
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        <div className="flex items-center justify-between mb-8">
          <button onClick={onExit} className="text-[14px]" style={{ color: ink.muted }}>
            ← Online competitive
          </button>
          <div className={cls.ceremonialLabel}>COmodex</div>
        </div>

        <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <div
            className="mb-2"
            style={{
              color: gold.warm,
              fontSize: 11,
              letterSpacing: '0.32em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
          >
            🏆 The Bullion Cup · 2026
          </div>
          <h1
            style={{
              color: gold.base,
              fontFamily: type_.serif,
              fontSize: 'clamp(2.4rem, 6vw, 3.4rem)',
              fontWeight: 500,
              lineHeight: 1.05,
              letterSpacing: '-0.02em',
            }}
          >
            The year has a shape.
          </h1>
          <p className="max-w-2xl mt-3" style={{ color: ink.body, fontSize: 15, lineHeight: 1.55 }}>
            Society-wide knockout. February to May. 256 traders, 8 rounds, one champion on the trophy. Like Wimbledon for commodities. Like the Champions League for chemistry undergrads.
          </p>

          <button
            onClick={toggle}
            className="mt-5 px-5 py-2.5 rounded-full text-[12px] font-medium"
            style={{
              background: optedIn ? gold.faint : gold.base,
              color: optedIn ? gold.warm : surface.deep,
              border: `1px solid ${gold.edge}`,
              fontFamily: type_.mono,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            {optedIn ? '✓ Opted in' : 'Opt in for 2026'}
          </button>
        </motion.header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {ROUNDS.map(r => (
            <div
              key={r.name}
              className="rounded-2xl p-5"
              style={{
                background: surface.raised,
                border: `1px solid ${r.live ? `${st.warn}55` : surface.borderHi}`,
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  style={{
                    color: r.live ? st.warn : (r.completed ? ink.muted : ink.faint),
                    fontFamily: type_.mono,
                    fontSize: 11,
                    letterSpacing: '0.2em',
                    textTransform: 'uppercase',
                    fontWeight: 700,
                  }}
                >
                  {r.name}
                </div>
                {r.live && (
                  <span className="flex items-center gap-1 text-[10px]" style={{ color: st.warn, fontFamily: type_.mono }}>
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: st.warn }} />
                    LIVE
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-2">
                {r.matches.map((m, i) => <MatchPill key={i} m={m} />)}
              </div>
            </div>
          ))}
        </div>

        <div
          className="mt-10 text-[11px] italic text-center"
          style={{ color: ink.ghost, fontFamily: type_.serif }}
        >
          Mock bracket for v1. Real Cup launches when the committee schedules the 2026 draw.
        </div>
      </div>
    </div>
  )
}
