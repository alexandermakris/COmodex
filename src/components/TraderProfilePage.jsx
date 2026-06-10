// TraderProfilePage.jsx — Meta F5: Trader Profile page
// Full-page identity surface. Hero avatar + tier + DNA radar +
// lifetime stats + badge case + active leagues.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, cls, status as st,
} from '../styles/tokens.js'
import CharacterAvatar from './shared/CharacterAvatar.jsx'
import TraderTierBadge from './shared/TraderTierBadge.jsx'
import { computeProfile } from '../engine/traderDNA.js'
import { readEarnedBadges, BADGES, BADGE_INDEX } from '../engine/leagueBadges.js'
import { readLegacy } from '../engine/leagueLegacy.js'
import { getStreak } from '../utils/dailyStreak.js'

const AXES = [
  { key: 'aggressive', label: 'Aggressive' },
  { key: 'contrarian', label: 'Contrarian' },
  { key: 'macro',      label: 'Macro' },
  { key: 'patient',    label: 'Patient' },
]

function DnaRadar({ profile }) {
  if (!profile) {
    return (
      <div className="text-center py-8" style={{ color: ink.faint, fontStyle: 'italic' }}>
        Play 7 days to unlock your DNA.
      </div>
    )
  }
  const r = 80
  const cx = 110
  const cy = 110
  const pts = AXES.map((a, i) => {
    const angle = (i / AXES.length) * Math.PI * 2 - Math.PI / 2
    const v = profile.axes[a.key] ?? 0
    return {
      x: cx + Math.cos(angle) * r * v,
      y: cy + Math.sin(angle) * r * v,
      labelX: cx + Math.cos(angle) * (r + 18),
      labelY: cy + Math.sin(angle) * (r + 18),
      label: a.label,
    }
  })
  const poly = pts.map(p => `${p.x},${p.y}`).join(' ')
  return (
    <div className="flex flex-col items-center">
      <svg width={220} height={220} className="mb-4">
        {[0.33, 0.66, 1].map(s => (
          <circle key={s} cx={cx} cy={cy} r={r * s} fill="none" stroke={surface.borderHi} strokeOpacity="0.4" />
        ))}
        <polygon points={poly} fill={gold.faint} stroke={gold.base} strokeWidth={2} />
        {pts.map(p => (
          <g key={p.label}>
            <circle cx={p.x} cy={p.y} r={3} fill={gold.warm} />
            <text x={p.labelX} y={p.labelY} fill={ink.body} fontSize="11" fontFamily={type_.mono} textAnchor="middle" alignmentBaseline="middle">
              {p.label}
            </text>
          </g>
        ))}
      </svg>
      <div style={{ color: gold.warm, fontFamily: type_.serif, fontSize: 18 }}>
        {profile.archetype}
      </div>
      <div className="text-[10px] mt-1" style={{ color: ink.faint, fontFamily: type_.mono }}>
        {profile.n} trades observed
      </div>
    </div>
  )
}

export default function TraderProfilePage({ profile, onExit }) {
  const dna = useMemo(() => computeProfile(), [])
  const badges = useMemo(() => readEarnedBadges(), [])
  const legacy = useMemo(() => readLegacy(), [])
  const streak = useMemo(() => getStreak(), [])
  const earnedIds = new Set(badges.map(b => b.id))

  if (!profile) {
    return (
      <div className={cls.page}>
        <div className="max-w-2xl mx-auto px-5 py-10 text-center" style={{ color: ink.faint }}>
          Set up a profile from the main menu first.
          <div className="mt-4">
            <button onClick={onExit} className="px-4 py-2 rounded-full text-[12px]" style={{ background: surface.raised, color: gold.warm, border: `1px solid ${gold.edge}`, fontFamily: type_.mono }}>
              ← Back
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={cls.page}>
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        <div className="flex items-center justify-between mb-8">
          <button onClick={onExit} className="text-[14px]" style={{ color: ink.muted }}>← Menu</button>
          <div className={cls.ceremonialLabel}>COmodex</div>
        </div>

        {/* Hero */}
        <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-6 mb-10">
          {profile.appearance ? (
            <CharacterAvatar appearance={profile.appearance} style={profile.style} size={108} />
          ) : (
            <div
              className="w-[108px] h-[108px] rounded-full flex items-center justify-center"
              style={{ background: surface.raised, border: `1px solid ${gold.edge}`, color: gold.base, fontFamily: type_.serif, fontSize: 36 }}
            >
              {(profile.name || '·').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div style={{ color: gold.warm, fontFamily: type_.mono, fontSize: 11, letterSpacing: '0.28em', textTransform: 'uppercase', marginBottom: 4 }}>
              Trader profile
            </div>
            <h1 style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 'clamp(2.2rem, 5vw, 3rem)', fontWeight: 500, lineHeight: 1.05 }}>
              {profile.name || 'Trader'}
            </h1>
            <div className="mt-2 flex items-center gap-3 text-[12px]" style={{ color: ink.body }}>
              <span>{profile.traderType || 'Trader'}</span>
              <span style={{ color: ink.ghost }}>·</span>
              <span>OVR {profile.overallRating || '—'}</span>
              <span style={{ color: ink.ghost }}>·</span>
              <TraderTierBadge size="sm" showProgress={false} />
            </div>
          </div>
        </motion.header>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10">
          {[
            {
              label: 'Day streak',
              value: (
                <span className="inline-flex items-center gap-1.5">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2c1 3-2 4-2 7a2 2 0 0 0 4 0c2 2 3 4 3 6a5 5 0 0 1-10 0c0-4 3-6 5-13Z" />
                  </svg>
                  {streak.current}
                </span>
              ),
            },
            { label: 'Longest streak', value: streak.longest },
            { label: 'Badges earned', value: `${badges.length} / ${BADGES.length}` },
            { label: 'Leagues finished', value: legacy.length },
          ].map(s => (
            <div key={s.label} className="px-4 py-3 rounded-xl" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
              <div className="tabular-nums" style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 20, fontWeight: 700 }}>{s.value}</div>
              <div className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono, letterSpacing: '0.16em', textTransform: 'uppercase' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* DNA + Badges */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          <div className="rounded-2xl px-5 py-6" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
            <div className="flex items-center gap-2" style={{ color: gold.warm, fontSize: 11, letterSpacing: '0.24em', textTransform: 'uppercase', fontFamily: type_.mono, fontWeight: 700, marginBottom: 16 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 3c0 5 10 5 10 9s-10 4-10 9" />
                <path d="M17 3c0 5-10 5-10 9s10 4 10 9" />
                <path d="M8 7h8M8 17h8" />
              </svg>
              Trader DNA
            </div>
            <DnaRadar profile={dna} />
          </div>
          <div className="rounded-2xl px-5 py-6" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
            <div className="flex items-center gap-2" style={{ color: gold.warm, fontSize: 11, letterSpacing: '0.24em', textTransform: 'uppercase', fontFamily: type_.mono, fontWeight: 700, marginBottom: 16 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="9" r="5" />
                <path d="M9 13.5 7.5 21l4.5-2.7L16.5 21 15 13.5" />
              </svg>
              Badge case
            </div>
            <div className="grid grid-cols-5 gap-2">
              {BADGES.map(b => {
                const earned = earnedIds.has(b.id)
                return (
                  <div
                    key={b.id}
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-xl"
                    style={{
                      background: earned ? gold.faint : surface.deep,
                      border: `1px solid ${earned ? gold.edge : surface.border}`,
                      opacity: earned ? 1 : 0.35,
                      filter: earned ? 'none' : 'grayscale(1)',
                    }}
                    title={b.name + (earned ? '' : ' — locked')}
                  >
                    {b.icon}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Hall of Fame summary */}
        <div className="rounded-2xl px-5 py-5" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
          <div className="flex items-center gap-2" style={{ color: gold.warm, fontSize: 11, letterSpacing: '0.24em', textTransform: 'uppercase', fontFamily: type_.mono, fontWeight: 700, marginBottom: 12 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 4h12v3a6 6 0 0 1-12 0V4Z" />
              <path d="M6 5H3v1a3 3 0 0 0 3 3M18 5h3v1a3 3 0 0 1-3 3" />
              <path d="M9 20h6M10 16v4M14 16v4" />
            </svg>
            Hall of Fame
          </div>
          {legacy.length === 0 ? (
            <div className="text-[13px] italic" style={{ color: ink.faint }}>
              No leagues finished yet. Win one — it lives here forever.
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {legacy.slice(0, 5).map(l => (
                <div key={l.league_id} className="flex items-center gap-3 text-[13px]" style={{ color: ink.body }}>
                  <span style={{ color: gold.warm }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="14" r="6" />
                      <path d="M9 4 7 9M15 4l2 5" />
                    </svg>
                  </span>
                  <span style={{ color: ink.hi }}>{l.standings[0]?.display_name}</span>
                  <span style={{ color: ink.ghost }}>· {l.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
