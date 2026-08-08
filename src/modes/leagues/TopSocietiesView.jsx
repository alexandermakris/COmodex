// TopSocietiesView.jsx — Online F23: Top Society Leaderboard
//
// Inter-society competition. v1 ships with a seeded board (six UK
// university societies) until real cross-society aggregation lands.
// Even with mock numbers the screen creates the narrative: "your society is
// 2nd — beating Cambridge by 40 points, chasing LSE by 80".
//
// v2: replace SEED with a Supabase RPC that aggregates each member's
// daily-contest finishes + league-finish points by society_id.

import React from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st, cls,
} from '../../styles/tokens.js'

const SEED = [
  { id: 'lse',       name: 'LSE Investments',           short: 'LSE',       points: 8240, members: 142, accent: '#F2C778' },
  { id: 'yours',     name: 'Your Trading Society',      short: 'Yours',     points: 8160, members: 88,  accent: '#EEB765', you: true },
  { id: 'cambridge', name: 'Cambridge Finance',         short: 'Cambridge', points: 8120, members: 96,  accent: '#A6A5A9' },
  { id: 'imperial',  name: 'Imperial Quant Fund',       short: 'Imperial',  points: 7980, members: 71,  accent: '#63B3ED' },
  { id: 'oxford',    name: 'Oxford Investment Society', short: 'Oxford',    points: 7820, members: 102, accent: '#A78BFA' },
  { id: 'warwick',   name: 'Warwick Trading Society',   short: 'Warwick',   points: 7610, members: 65,  accent: '#48BB78' },
  { id: 'bristol',   name: 'Bristol Finance Society',   short: 'Bristol',   points: 7480, members: 58,  accent: '#FC8181' },
  { id: 'durham',    name: 'Durham Markets Society',    short: 'Durham',    points: 7220, members: 49,  accent: '#F6AD55' },
]

function fmtPoints(n) {
  return n.toLocaleString('en-US')
}

function Row({ entry, position }) {
  const isYou = entry.you
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: position * 0.04 }}
      className="flex items-center gap-4 px-5 py-4"
      style={{
        background: isYou ? `${entry.accent}1a` : surface.raised,
        border: `1px solid ${isYou ? entry.accent : surface.borderHi}`,
        borderLeft: isYou ? `4px solid ${entry.accent}` : `1px solid ${surface.borderHi}`,
        borderRadius: 14,
      }}
    >
      <div
        className="w-10 text-right tabular-nums"
        style={{
          color: position <= 3 ? gold.warm : ink.faint,
          fontFamily: type_.mono,
          fontSize: position === 1 ? 22 : 17,
          fontWeight: 700,
        }}
      >
        {position}
      </div>
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
        style={{
          background: entry.accent,
          color: '#fff',
          fontFamily: type_.mono,
          fontWeight: 700,
          fontSize: 13,
        }}
      >
        {entry.short.slice(0, 3).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div
          className="truncate"
          style={{
            color: ink.hi,
            fontFamily: type_.serif,
            fontSize: 16,
            fontWeight: 500,
          }}
        >
          {entry.name}
        </div>
        <div className="text-[12px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
          {entry.members} members
          {isYou && (
            <span
              className="ml-2 px-1.5 py-0.5 rounded-full"
              style={{
                color: entry.accent,
                background: `${entry.accent}22`,
                border: `1px solid ${entry.accent}55`,
                fontSize: 9,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
              }}
            >
              You
            </span>
          )}
        </div>
      </div>
      <div className="text-right">
        <div
          className="tabular-nums"
          style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 17, fontWeight: 700 }}
        >
          {fmtPoints(entry.points)}
        </div>
        <div className="text-[10px]" style={{ color: ink.ghost, fontFamily: type_.mono }}>
          pts · term
        </div>
      </div>
    </motion.div>
  )
}

export default function TopSocietiesView({ onExit }) {
  const sorted = [...SEED].sort((a, b) => b.points - a.points)
  const you = sorted.findIndex(s => s.you) + 1
  const ahead = sorted.find((s, i) => s.you && i > 0) ? sorted[you - 2] : null
  const behind = sorted[you] || null

  return (
    <div className={cls.page}>
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        <div className="flex items-center justify-between mb-8">
          <button onClick={onExit} className="text-[14px]" style={{ color: ink.muted }}>
            ← Online competitive
          </button>
          <div className={cls.ceremonialLabel}>COmodex</div>
        </div>

        <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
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
            🏛️ Top Societies · Spring term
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
            Your society vs everyone.
          </h1>
          <p className="max-w-xl mt-3" style={{ color: ink.body, fontSize: 15, lineHeight: 1.55 }}>
            Every league win, every daily contest finish, every Cup placement — pooled by society. The varsity match nobody asked for and everyone needs.
          </p>
          {ahead && (
            <div className="mt-4 text-[12px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
              You're #{you} — chasing {ahead.short} by {fmtPoints(ahead.points - sorted[you - 1].points)} pts
              {behind && <> · holding off {behind.short} by {fmtPoints(sorted[you - 1].points - behind.points)} pts</>}
            </div>
          )}
        </motion.header>

        <div className="flex flex-col gap-2">
          {sorted.map((entry, i) => <Row key={entry.id} entry={entry} position={i + 1} />)}
        </div>

        <div
          className="mt-8 text-[11px] italic text-center"
          style={{ color: ink.ghost, fontFamily: type_.serif }}
        >
          Mock data for the v1 surface. Points become live when the first three societies are onboarded.
        </div>
      </div>
    </div>
  )
}
