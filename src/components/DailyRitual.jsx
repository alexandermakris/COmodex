// DailyRitual.jsx — Meta F6: The Daily Ritual
//
// New "today" entry screen. Shows the daily contest (already a real
// feature), the day's catalyst, the streak chip, and three quick
// CTAs to the modes. Replaces MainMenu as the default first screen
// (MainMenu remains accessible via "All modes").

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st, cls,
} from '../styles/tokens.js'
import { getStreak } from '../utils/dailyStreak.js'
import { getTodayContest, getTodayResult } from '../engine/dailyContest.js'

const CATALYSTS = [
  'OPEC+ statement at 14:00 — energy desks pre-positioned long.',
  'Fed minutes drop after market close — gold tape watched.',
  'Brazil weather forecast tail-risk — softs implied vol bid.',
  'LME inventory release at noon — copper tight, zinc not.',
  'Yields cratered overnight; flight-to-safety bid in metals.',
  'Geopolitical headline risk; energy + grains both bid.',
  'Earnings from a mega-cap miner; copper screens watched.',
]

function todaysCatalyst(seed) {
  return CATALYSTS[Math.abs(seed) % CATALYSTS.length]
}

export default function DailyRitual({ profile, onPlayContest, onAllModes, onProfile }) {
  const streak = useMemo(() => getStreak(), [])
  const contest = useMemo(() => getTodayContest(), [])
  const result = useMemo(() => getTodayResult(), [])
  const catalyst = useMemo(() => todaysCatalyst(contest.seed), [contest.seed])

  return (
    <div className={cls.page}>
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-10">
        <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <div
            className="mb-1"
            style={{
              color: gold.warm,
              fontSize: 11,
              letterSpacing: '0.32em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
          >
            {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </div>
          <h1 style={{ color: gold.base, fontFamily: type_.serif, fontSize: 'clamp(2.4rem, 6vw, 3.4rem)', fontWeight: 500, lineHeight: 1.05, letterSpacing: '-0.02em' }}>
            Today.
          </h1>
          {streak.current > 0 && (
            <div className="mt-3 flex items-center gap-2 text-[13px]" style={{ color: ink.body }}>
              <span>🔥</span>
              <span style={{ color: gold.warm, fontFamily: type_.mono, fontWeight: 600 }}>{streak.current}-day streak</span>
              <span style={{ color: ink.ghost }}>·</span>
              <span>Welcome back, {profile?.name || 'Trader'}.</span>
            </div>
          )}
        </motion.header>

        {/* Catalyst block */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="rounded-2xl px-6 py-5 mb-6"
          style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}
        >
          <div style={{ color: gold.warm, fontSize: 10, letterSpacing: '0.24em', textTransform: 'uppercase', fontFamily: type_.mono, marginBottom: 6 }}>
            Today's catalyst
          </div>
          <p style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 18, lineHeight: 1.4 }}>
            {catalyst}
          </p>
        </motion.div>

        {/* Daily contest CTA */}
        <motion.button
          onClick={onPlayContest}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          whileHover={{ y: -2 }}
          className="w-full text-left rounded-3xl px-6 py-5 mb-6"
          style={{
            background: `linear-gradient(165deg, ${gold.faint} 0%, ${surface.raised} 70%, ${surface.deep} 100%)`,
            border: `1px solid ${gold.edge}`,
            boxShadow: '0 16px 40px -20px rgba(200,168,75,0.30)',
          }}
        >
          <div className="flex items-baseline justify-between mb-2">
            <div style={{ color: gold.warm, fontSize: 10, letterSpacing: '0.24em', textTransform: 'uppercase', fontFamily: type_.mono }}>
              🌅 Daily contest
            </div>
            <div className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
              {result ? '✓ played' : 'Open'}
            </div>
          </div>
          <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 20, fontWeight: 500, marginBottom: 6 }}>
            {contest.title}
          </div>
          <div style={{ color: ink.body, fontSize: 13 }}>
            {result
              ? `You picked ${result.direction} ${result.pick}. ${result.pnl >= 0 ? '+' : ''}$${Math.abs(result.pnl).toLocaleString()}.`
              : contest.pitch}
          </div>
        </motion.button>

        {/* Quick mode tiles */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="grid grid-cols-2 gap-3"
        >
          <button onClick={onAllModes} className="text-left px-5 py-4 rounded-2xl transition-colors" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
            <div style={{ color: gold.warm, fontSize: 10, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: type_.mono }}>
              All modes
            </div>
            <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 16, marginTop: 4 }}>
              Open the menu
            </div>
          </button>
          <button onClick={onProfile} className="text-left px-5 py-4 rounded-2xl transition-colors" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
            <div style={{ color: gold.warm, fontSize: 10, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: type_.mono }}>
              Profile
            </div>
            <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 16, marginTop: 4 }}>
              {profile?.name || 'You'} →
            </div>
          </button>
        </motion.div>
      </div>
    </div>
  )
}
