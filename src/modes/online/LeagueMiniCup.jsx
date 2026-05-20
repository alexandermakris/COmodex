// LeagueMiniCup.jsx — Online F11: Mid-Season Mini-Cup
//
// Auto-activates for leagues ≥ 15 days at day 8. Top-4 (or top-8 for
// larger leagues) seeded into a knockout bracket that runs over the
// next ~7 days alongside the regular league.
//
// v1 renders the bracket from the current top-N. v2 freezes the
// bracket at activation and tracks per-bracket scores.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_,
} from '../../styles/tokens.js'

function shouldShow(league) {
  return (league?.duration_days || 0) >= 15
}

function bracketSize(memberCount) {
  if (memberCount >= 12) return 8
  if (memberCount >= 6) return 4
  return 0
}

export default function LeagueMiniCup({ league, members }) {
  if (!shouldShow(league)) return null
  const seeded = useMemo(() => {
    const inverse = league.format === 'inverse-week'
    const sorted = [...(members || [])].sort((a, b) =>
      inverse ? a.equity - b.equity : b.equity - a.equity,
    )
    const size = bracketSize(sorted.length)
    return sorted.slice(0, size)
  }, [members, league])

  if (seeded.length < 4) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{ background: surface.raised, border: `1px solid ${gold.edge}` }}
    >
      <div
        className="px-5 py-3 flex items-baseline justify-between"
        style={{ borderBottom: `1px solid ${surface.border}` }}
      >
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 14 }}>🥊</span>
          <span
            style={{
              color: gold.warm,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
          >
            Mid-season mini-cup
          </span>
        </div>
        <span className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
          Top {seeded.length}
        </span>
      </div>

      <div className="px-5 py-4">
        <div className="grid grid-cols-2 gap-2">
          {seeded.map((m, i) => (
            <div
              key={m.user_id}
              className="px-3 py-2 rounded-lg flex items-center justify-between"
              style={{ background: surface.deep, border: `1px solid ${surface.border}` }}
            >
              <span style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 13 }}>{m.display_name}</span>
              <span
                className="tabular-nums text-[10px]"
                style={{
                  color: i === 0 ? gold.warm : ink.faint,
                  fontFamily: type_.mono,
                  fontWeight: 700,
                }}
              >
                #{i + 1}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-3 text-[11px]" style={{ color: ink.body }}>
          One-week knockout starts at day 8. Winner takes the secondary trophy + a permanent badge.
        </div>
        <div className="mt-1 text-[10px] italic" style={{ color: ink.ghost }}>
          v1: shows the live seeding. Bracket lock + bracket-only scoring lands in a followup.
        </div>
      </div>
    </motion.div>
  )
}
