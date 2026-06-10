// SeasonLeaderboard — sidebar card showing a 90-day "season" leaderboard
// with seeded rival NPCs. Hides before day 365+90 to let the player settle in.

import React from 'react'
import { useStore } from '../state/store.jsx'
import { mulberry32 } from '../engine/prng.js'
import { fmtPct, pnlColour } from '../utils/format.js'

// ─── Constants ───────────────────────────────────────────────────────────────

const NAMES = ['A. Chen', 'M. Okafor', 'S. Petrov', 'L. Dubois', 'K. Nakamura', 'R. Al-Farsi']

// ─── Helpers ─────────────────────────────────────────────────────────────────

function buildRivals(seasonNumber, seasonDay, historySeed) {
  const seed = ((historySeed ?? 1) + seasonNumber * 997 + 123) >>> 0
  const rng = mulberry32(seed)
  return Array.from({ length: 4 }, (_, i) => {
    const base       = rng() * 0.3 - 0.1          // -10% to +20%
    const volatility = rng() * 0.05
    const returnPct  = base + Math.sin(seasonDay / 15 + i) * volatility
    return {
      name: NAMES[(seasonNumber * 4 + i) % NAMES.length],
      returnPct,
      isPlayer: false,
    }
  })
}

function rankLabel(n) {
  if (n === 1) return '1st'
  if (n === 2) return '2nd'
  if (n === 3) return '3rd'
  return `${n}th`
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function ProgressBar({ value, colour = '#C8A84B' }) {
  return (
    <div className="w-full h-1 rounded-full bg-bg-secondary overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{ width: `${Math.max(0, Math.min(100, value * 100))}%`, backgroundColor: colour }}
      />
    </div>
  )
}

function LeaderboardRow({ position, name, returnPct, isPlayer, isFirst }) {
  const posClass =
    position === 1 ? 'text-yellow-400 font-bold' :
    position === 2 ? 'text-slate-300 font-semibold' :
    position === 3 ? 'text-amber-600 font-semibold' :
    'text-text-secondary'

  const pctColour = returnPct >= 0 ? 'text-profit' : 'text-loss'

  return (
    <div
      className={`flex items-center gap-2 px-2 py-1.5 rounded transition-colors ${
        isPlayer
          ? 'bg-bg-secondary border border-border'
          : 'hover:bg-bg-secondary'
      }`}
    >
      {/* Rank */}
      <div className={`w-7 text-xs mono text-right shrink-0 ${posClass}`}>
        {rankLabel(position)}
      </div>

      {/* Name */}
      <div className="flex-1 min-w-0">
        <span
          className={`text-data truncate ${isPlayer ? 'font-semibold' : ''}`}
          style={isPlayer ? { color: '#C8A84B' } : {}}
        >
          {isPlayer ? 'You' : name}
        </span>
      </div>

      {/* Return % */}
      <div className={`mono text-xs shrink-0 ${pctColour}`}>
        {fmtPct(returnPct, { sign: true, decimals: 2 })}
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function SeasonLeaderboard() {
  const { state } = useStore()

  const dayIndex    = state.dayIndex         ?? 0
  const cash        = state.cash             ?? 0
  const initialCash = state.initialCash      ?? 50000
  const history     = state.history          ?? {}
  const rank        = state.rank             ?? 'intern'
  const dailyPnL    = state.dailyPnLHistory  ?? []

  // Only show after the player has had a full season to settle in
  if (dayIndex < 365 + 90) return null

  // ── Season maths ──
  // dayIndex starts at 365 per the store; season 0 = days 365-454, etc.
  const relDay       = dayIndex - 365                          // days since game start
  const seasonNumber = Math.floor(relDay / 90)
  const seasonDay    = relDay % 90
  const seasonProgress = seasonDay / 90
  const daysLeft     = 90 - seasonDay

  // ── Player season return ──
  const seasonPnL    = dailyPnL.slice(-seasonDay).reduce((s, d) => s + (d.pnl ?? 0), 0)
  const playerReturn = seasonPnL / Math.max(1, cash)

  // ── Build rival entries ──
  const historySeed = history.seed ?? state.seed ?? 1
  const rivals      = buildRivals(seasonNumber, seasonDay, historySeed)

  const playerEntry = {
    name: state.name ?? 'You',
    returnPct: playerReturn,
    isPlayer: true,
  }

  // ── Sort: highest return first ──
  const allEntries = [...rivals, playerEntry].sort((a, b) => b.returnPct - a.returnPct)
  const playerRank = allEntries.findIndex(e => e.isPlayer) + 1   // 1-indexed
  const playerFirst = playerRank === 1

  return (
    <div className="card p-4 space-y-3">
      {/* ── Header ── */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-sm font-semibold text-text-primary">
            Season {seasonNumber + 1}
          </div>
          <div className="text-[10px] text-text-secondary mt-0.5">
            90-day performance sprint
          </div>
        </div>
        <span className="chip text-[10px] mono px-2 py-0.5 rounded border border-border text-text-secondary bg-bg-secondary">
          Day {seasonDay}/90
        </span>
      </div>

      {/* ── Season progress bar ── */}
      <div className="space-y-1">
        <ProgressBar value={seasonProgress} colour="#C8A84B" />
        <div className="text-[10px] text-text-secondary mono">
          {daysLeft} day{daysLeft !== 1 ? 's' : ''} remaining
        </div>
      </div>

      {/* ── Leaderboard rows ── */}
      <div className="space-y-0.5">
        {allEntries.map((entry, idx) => (
          <LeaderboardRow
            key={entry.isPlayer ? '__player__' : entry.name}
            position={idx + 1}
            name={entry.name}
            returnPct={entry.returnPct}
            isPlayer={entry.isPlayer}
            isFirst={playerFirst && entry.isPlayer}
          />
        ))}
      </div>

      {/* ── Status chips ── */}
      <div className="flex flex-wrap gap-1.5">
        {playerFirst && (
          <span className="chip text-[11px] font-semibold px-2 py-0.5 rounded text-profit bg-profit/10 border border-profit/30">
            Leading the season
          </span>
        )}
        {daysLeft < 10 && (
          <span className="chip text-[11px] font-semibold px-2 py-0.5 rounded text-yellow-400 bg-yellow-400/10 border border-yellow-400/30">
            Season ending in {daysLeft} day{daysLeft !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* ── Footer ── */}
      <div className="pt-1 border-t border-border">
        <div className="text-[10px] text-text-secondary">
          Your rank: <span className="mono text-text-primary">{rankLabel(playerRank)}</span> of 5 this season
        </div>
      </div>
    </div>
  )
}
