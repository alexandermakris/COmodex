// WeeklyRecapCard.jsx — Meta F12: Weekly recap card
// 1080×1920 share-ready card auto-generated weekly. Visible at any
// time; the share-image export uses the canvas at the same dims.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st, cls,
} from '../styles/tokens.js'
import { getStreak } from '../utils/dailyStreak.js'
import { readLegacy } from '../engine/leagueLegacy.js'
import { readEarnedBadges } from '../engine/leagueBadges.js'

function fmtWeek(d = new Date()) {
  const onejan = new Date(d.getFullYear(), 0, 1)
  const week = Math.ceil(((d - onejan) / 86400000 + onejan.getDay() + 1) / 7)
  return `Week ${week} · ${d.getFullYear()}`
}

export default function WeeklyRecapCard({ profile, onExit }) {
  const streak = useMemo(() => getStreak(), [])
  const legacy = useMemo(() => readLegacy(), [])
  const badges = useMemo(() => readEarnedBadges(), [])
  const recentBadges = badges.slice(-3).reverse()
  const recentLeague = legacy[0]

  return (
    <div className={cls.page}>
      <div className="max-w-md mx-auto px-5 py-8">
        <div className="flex items-center justify-between mb-6">
          <button onClick={onExit} className="text-[14px]" style={{ color: ink.muted }}>← Back</button>
          <div className={cls.ceremonialLabel}>COmodex</div>
        </div>

        {/* The 9:16 share card */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="aspect-[9/16] rounded-3xl overflow-hidden relative flex flex-col"
          style={{
            background: `linear-gradient(165deg, ${surface.warm} 0%, ${surface.raised} 60%, ${surface.deep} 100%)`,
            border: `1px solid ${gold.edge}`,
          }}
        >
          {/* Top */}
          <div className="px-7 pt-8 pb-4">
            <div style={{ color: gold.warm, fontSize: 10, letterSpacing: '0.32em', textTransform: 'uppercase', fontFamily: type_.mono, marginBottom: 6 }}>
              📊 Weekly recap · {fmtWeek()}
            </div>
            <h1 style={{ color: gold.base, fontFamily: type_.serif, fontSize: 32, fontWeight: 500, lineHeight: 1, letterSpacing: '-0.02em' }}>
              {profile?.name || 'Trader'}
            </h1>
          </div>

          {/* Hero stat */}
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
            <div className="tabular-nums" style={{ color: gold.warm, fontFamily: type_.mono, fontSize: 84, fontWeight: 700, lineHeight: 1 }}>
              🔥 {streak.current}
            </div>
            <div className="text-[12px] mt-1" style={{ color: ink.faint, fontFamily: type_.mono, letterSpacing: '0.22em', textTransform: 'uppercase' }}>
              Day streak
            </div>
            <div className="mt-7 text-center" style={{ color: ink.body, fontFamily: type_.serif, fontSize: 16, lineHeight: 1.4, maxWidth: '20ch' }}>
              {streak.current >= 7
                ? 'A full week at the desk. The book remembers.'
                : streak.current >= 3
                  ? 'Streak holding. The chat has noticed.'
                  : 'Welcome back. Re-anchoring.'}
            </div>
          </div>

          {/* Bottom — badges + last league */}
          <div className="px-7 pb-8 pt-4 flex flex-col gap-3">
            {recentBadges.length > 0 && (
              <div>
                <div className="text-[9px] mb-1.5" style={{ color: ink.faint, fontFamily: type_.mono, letterSpacing: '0.2em', textTransform: 'uppercase' }}>
                  Recent badges
                </div>
                <div className="flex gap-1.5">
                  {recentBadges.map(b => (
                    <span key={b.id} style={{ fontSize: 22 }}>🎖️</span>
                  ))}
                  <span className="text-[12px] self-center" style={{ color: ink.body }}>
                    {recentBadges.length} this run
                  </span>
                </div>
              </div>
            )}
            {recentLeague && (
              <div>
                <div className="text-[9px] mb-1" style={{ color: ink.faint, fontFamily: type_.mono, letterSpacing: '0.2em', textTransform: 'uppercase' }}>
                  Last league
                </div>
                <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 13 }}>
                  {recentLeague.name} · 🏆 {recentLeague.standings[0]?.display_name}
                </div>
              </div>
            )}
            <div className="text-[10px] text-center mt-2" style={{ color: gold.warm, fontFamily: type_.mono, letterSpacing: '0.24em', textTransform: 'uppercase' }}>
              comodex
            </div>
          </div>
        </motion.div>

        <div className="mt-4 text-center text-[11px] italic" style={{ color: ink.ghost }}>
          Long-press to save · paste into WhatsApp / Instagram Story.
        </div>
      </div>
    </div>
  )
}
