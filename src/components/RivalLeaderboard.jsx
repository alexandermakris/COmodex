// RivalLeaderboard — named rival trader leaderboard showing synthetic competitors
// from other firms. Visible from day 20 onward.

import React from 'react'
import { motion } from 'framer-motion'
import { useStore, totalEquity } from '../state/store.jsx'
import { evaluateRank } from '../engine/ranks.js'
import { fmtUSD, fmtPct } from '../utils/format.js'
import { mulberry32 } from '../engine/prng.js'

const NAMED_RIVALS = [
  { name: 'Alex Thornton',    firm: 'Sterling & Chase',   archetype: 'The Macro Cowboy',  seedOffset: 1 },
  { name: 'Yuki Tanaka',      firm: 'Meridian Capital',   archetype: 'The Quant',         seedOffset: 2 },
  { name: 'Fatima Al-Rashid', firm: 'Goldspire Partners', archetype: 'The Contrarian',    seedOffset: 3 },
  { name: 'Connor Walsh',     firm: 'Harrow & Fox',       archetype: 'The Floor Trader',  seedOffset: 4 },
  { name: 'Mei Lin Chen',     firm: 'Atlas Macro',        archetype: 'The Systematic',    seedOffset: 5 },
  { name: 'David Osei',       firm: 'Venture Desk',       archetype: 'The Risk Taker',    seedOffset: 6 },
  { name: 'Isabel Vargas',    firm: 'Crown Commodities',  archetype: 'The Specialist',    seedOffset: 7 },
  { name: 'Tom Hargreaves',   firm: 'Northern Capital',   archetype: 'The Old School',    seedOffset: 8 },
]

function rivalEquity(rival, seed, dayIndex) {
  const rng = mulberry32((seed + rival.seedOffset * 9999) >>> 0)
  const baseReturn = 0.05 + rng() * 0.25         // 5-30% annual return baseline
  const volatility = rng() * 0.15                // variance around baseline
  const dailyRng = mulberry32((seed + rival.seedOffset * 1337 + dayIndex) >>> 0)
  const dailyReturn = (baseReturn + (dailyRng() - 0.5) * volatility) / 365
  return 50000 * Math.pow(1 + dailyReturn, dayIndex - 365)
}

const POSITION_STYLES = {
  0: 'text-gold font-bold',      // 1st
  1: 'text-slate-300 font-semibold', // 2nd silver
  2: 'text-amber-600 font-semibold', // 3rd bronze
}

function positionLabel(rank) {
  if (rank === 1) return '1st'
  if (rank === 2) return '2nd'
  if (rank === 3) return '3rd'
  return `${rank}th`
}

export default function RivalLeaderboard() {
  const { state } = useStore()

  const dayIndex = state.dayIndex ?? 0
  if (dayIndex < 20) return null

  const seed = state.seed ?? 1

  // First 4 rivals are always active
  const activeRivals = NAMED_RIVALS.filter((_, i) => i < 4)

  // Player equity — safe
  let playerEquity = 50000
  try {
    playerEquity = totalEquity(state)
  } catch (_) {}

  const playerRankLabel = evaluateRank(state.stats || {}).label

  // Build leaderboard entries
  const rivalEntries = activeRivals.map(rival => ({
    isPlayer: false,
    name: rival.name,
    firm: rival.firm,
    archetype: rival.archetype,
    equity: rivalEquity(rival, seed, dayIndex),
  }))

  const playerEntry = {
    isPlayer: true,
    name: state.name || 'You',
    firm: playerRankLabel,
    archetype: null,
    equity: playerEquity,
  }

  const allEntries = [...rivalEntries, playerEntry]
    .sort((a, b) => b.equity - a.equity)

  const playerPosition = allEntries.findIndex(e => e.isPlayer) + 1 // 1-indexed

  return (
    <div className="card p-4 space-y-3">
      {/* Header */}
      <div>
        <div className="text-h font-semibold text-text-primary">Rival Desk Leaderboard</div>
        <div className="text-micro text-text-secondary mt-0.5">
          Career performance vs named competitors
        </div>
      </div>

      {/* Ranked list */}
      <div className="space-y-1">
        {allEntries.map((entry, idx) => {
          const position = idx + 1
          const posClass = POSITION_STYLES[idx] ?? 'text-text-secondary'
          const relPct = playerEquity > 0
            ? (entry.equity - playerEquity) / playerEquity
            : 0

          return (
            <motion.div
              key={entry.name}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.04 }}
              className={`flex items-center gap-3 px-2 py-2 rounded transition-colors ${
                entry.isPlayer
                  ? 'bg-bg-secondary border border-border'
                  : 'hover:bg-bg-secondary'
              }`}
            >
              {/* Position number */}
              <div className={`w-7 text-micro mono text-right shrink-0 ${posClass}`}>
                {positionLabel(position)}
              </div>

              {/* Name + firm + archetype */}
              <div className="flex-1 min-w-0">
                <div className={`text-data truncate ${entry.isPlayer ? 'text-gold' : 'text-text-primary'}`}>
                  {entry.name}
                  {entry.isPlayer && (
                    <span className="text-micro text-gold ml-1">(You)</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                  <span className="text-micro text-text-secondary truncate">{entry.firm}</span>
                  {entry.archetype && (
                    <span className="text-micro bg-bg-secondary border border-border px-1.5 py-0.5 rounded text-text-secondary shrink-0">
                      {entry.archetype}
                    </span>
                  )}
                </div>
              </div>

              {/* Equity + relative delta */}
              <div className="text-right shrink-0 space-y-0.5">
                <div className="mono text-data text-text-primary">
                  {fmtUSD(entry.equity, { decimals: 0 })}
                </div>
                {entry.isPlayer ? (
                  <div className="text-micro text-text-secondary mono">
                    #{playerPosition} of {allEntries.length}
                  </div>
                ) : relPct !== 0 ? (
                  <div className={`text-micro mono ${relPct > 0 ? 'text-loss' : 'text-profit'}`}>
                    {relPct > 0
                      ? `+${fmtPct(relPct, { sign: false, decimals: 1 })} above you`
                      : `${fmtPct(relPct, { sign: true, decimals: 1 })} below you`}
                  </div>
                ) : null}
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Footer */}
      <div className="pt-2 border-t border-border">
        <div className="text-micro text-text-secondary">
          Updates daily. Your relative standing shapes MD perception.
        </div>
      </div>
    </div>
  )
}
