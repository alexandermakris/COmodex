// DailyContestCard.jsx — Online F22: Daily Featured Contest UI
//
// Sits at the top of LeaguesLanding. Shows today's contest and either:
//  - Play CTA (not yet played today)
//  - Your result + streak (already played)
//
// The "play" flow is intentionally tiny: pick a commodity, pick long
// or short, commit. Result computed instantly against a seeded
// price-change drawn from the same daily RNG, so every player sees
// the same outcome for the same pick.

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st,
} from '../../styles/tokens.js'
import { COMMODITIES } from '../../engine/commodities.js'
import {
  getTodayContest, getTodayResult, recordTodayResult, dailyContestStreak,
} from '../../engine/dailyContest.js'
import { mulberry32 } from '../../engine/prng.js'
import { sfx } from '../../utils/sound.js'

// Per-commodity daily move drawn from the same seed every player sees.
function dailyMoves(contest) {
  const rng = mulberry32(contest.seed ^ 0xC0DEFACE)
  const out = {}
  contest.commodities.forEach(id => {
    // Normalized to ±8% — punchy enough to feel decisive in one trade.
    out[id] = ((rng() - 0.5) * 0.16)
  })
  return out
}

function PnlChip({ pnl, starting }) {
  const positive = pnl >= 0
  const color = positive ? st.profit : st.loss
  const pct = starting ? (pnl / starting) * 100 : 0
  return (
    <span
      className="px-2 py-0.5 rounded-full tabular-nums text-[12px]"
      style={{
        color,
        background: `${color}1a`,
        border: `1px solid ${color}55`,
        fontFamily: type_.mono,
      }}
    >
      {positive ? '+' : ''}{pct.toFixed(1)}%
    </span>
  )
}

function PlayPanel({ contest, onDone }) {
  const moves = useMemo(() => dailyMoves(contest), [contest])
  const [pick, setPick] = useState(null)
  const [direction, setDirection] = useState('long')

  function commit() {
    if (!pick) return
    const move = moves[pick]
    const signed = direction === 'long' ? move : -move
    const pnl = Math.round(contest.starting_cash * signed)
    const result = {
      scenario_id: contest.id,
      pick,
      direction,
      starting_cash: contest.starting_cash,
      pnl,
      final_equity: contest.starting_cash + pnl,
    }
    recordTodayResult(result)
    sfx.achievement()
    onDone(result)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {contest.commodities.map(id => {
          const c = COMMODITIES[id]
          if (!c) return null
          const active = pick === id
          return (
            <button
              key={id}
              onClick={() => setPick(id)}
              className="px-3 py-1.5 rounded-full text-[12px] transition-colors"
              style={{
                background: active ? gold.faint : surface.deep,
                color: active ? gold.warm : ink.body,
                border: `1px solid ${active ? gold.edge : surface.borderHi}`,
                fontFamily: type_.mono,
              }}
            >
              {c.name}
            </button>
          )
        })}
      </div>
      <div className="flex gap-1.5">
        {['long', 'short'].map(d => (
          <button
            key={d}
            onClick={() => setDirection(d)}
            className="flex-1 px-3 py-1.5 rounded-full text-[12px] transition-colors"
            style={{
              background: direction === d ? gold.faint : surface.deep,
              color: direction === d ? gold.warm : ink.body,
              border: `1px solid ${direction === d ? gold.edge : surface.borderHi}`,
              fontFamily: type_.mono,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
            }}
          >
            {d}
          </button>
        ))}
      </div>
      <button
        onClick={commit}
        disabled={!pick}
        className="px-4 py-3 rounded-xl text-[13px] font-medium transition-colors disabled:opacity-40"
        style={{
          background: gold.base,
          color: surface.deep,
          fontFamily: type_.mono,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
        }}
      >
        Commit · one trade only
      </button>
    </div>
  )
}

function ResultPanel({ contest, result }) {
  const c = COMMODITIES[result.pick]
  const streak = dailyContestStreak()
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline gap-2">
        <span style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 17 }}>
          {result.direction === 'long' ? 'Long' : 'Short'} {c?.name || result.pick}
        </span>
        <PnlChip pnl={result.pnl} starting={result.starting_cash} />
      </div>
      <div className="text-[12px]" style={{ color: ink.body }}>
        Final equity: <span style={{ color: ink.hi, fontFamily: type_.mono }}>${result.final_equity.toLocaleString()}</span>
      </div>
      <div className="text-[11px]" style={{ color: gold.warm, fontFamily: type_.mono }}>
        🔥 {streak}-day contest streak
      </div>
      <div className="text-[10px] italic" style={{ color: ink.ghost }}>
        Next contest unlocks at local midnight.
      </div>
    </div>
  )
}

export default function DailyContestCard() {
  const contest = useMemo(() => getTodayContest(), [])
  const [result, setResult] = useState(() => getTodayResult())

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl overflow-hidden mb-8"
      style={{
        background: `linear-gradient(165deg, ${gold.faint} 0%, ${surface.raised} 60%, ${surface.deep} 100%)`,
        border: `1px solid ${gold.edge}`,
        boxShadow: '0 16px 40px -20px rgba(238,183,101,0.30)',
      }}
    >
      <div
        className="px-6 py-3 flex items-baseline justify-between"
        style={{ borderBottom: `1px solid ${gold.edge}` }}
      >
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 14 }}>🌅</span>
          <span
            style={{
              color: gold.warm,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.28em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
          >
            Daily contest · {contest.date}
          </span>
        </div>
        <span className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
          Wordle for finance
        </span>
      </div>
      <div className="px-6 py-5">
        <h3
          className="mb-1"
          style={{
            color: ink.hi,
            fontFamily: type_.serif,
            fontSize: 'clamp(1.5rem, 4vw, 1.9rem)',
            fontWeight: 500,
            lineHeight: 1.15,
          }}
        >
          {contest.title}
        </h3>
        <p className="mb-4 max-w-xl" style={{ color: ink.body, fontSize: 14, lineHeight: 1.5 }}>
          {contest.pitch}
        </p>
        {result ? <ResultPanel contest={contest} result={result} /> : <PlayPanel contest={contest} onDone={setResult} />}
      </div>
    </motion.div>
  )
}
