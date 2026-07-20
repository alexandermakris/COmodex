// LegacyRival — named career rival NPC whose synthetic stats shadow the player
// Hidden until day 20. Seeded deterministically from the player's name.

import React from 'react'
import { useStore } from '../state/store.jsx'
import { evaluateRank, rankById } from '../engine/ranks.js'
import { fmtUSD } from '../utils/format.js'
import { CITY_ORDER } from '../data/cities.js'

const RIVAL_NAMES = [
  'Marcus Webb',
  'Elena Kovac',
  'James Okonkwo',
  'Sofia Reyes',
  'Theo Barker',
  'Priya Nair',
  'Lucas Brandt',
  'Amara Diallo',
]

const PERSONALITIES = ['aggressive', 'conservative', 'macro', 'technical']

const STAT_MAX = { ret: 110, risk: 80, decision: 80, knowledge: 600 }

const STAT_LABELS = {
  ret:       'Return',
  risk:      'Risk',
  decision:  'Decision',
  knowledge: 'Knowledge',
}

function nameHash(name) {
  return [...(name || 'rival')].reduce((a, c) => a * 31 + c.charCodeAt(0), 0)
}

export default function LegacyRival() {
  const { state } = useStore()

  const dayIndex = state.dayIndex ?? 0
  if (dayIndex < 20) return null

  // --- Rival identity (seeded from player name) ---
  const seed        = nameHash(state.name)
  const rivalName   = RIVAL_NAMES[Math.abs(seed) % 8]
  const rivalCityId = CITY_ORDER[Math.abs(seed >> 3) % CITY_ORDER.length]
  const personality = PERSONALITIES[Math.abs(seed) % 4]

  // --- Rival synthetic stats ---
  const dayFactor = dayIndex / 365

  const rivalStats = {
    ret:       Math.min(110, (Math.abs(seed) % 30)  + dayFactor * 18),
    risk:      Math.min(80,  (Math.abs(seed) % 20)  + dayFactor * 14),
    decision:  Math.min(80,  (Math.abs(seed) % 25)  + dayFactor * 12),
    knowledge: Math.min(600, (Math.abs(seed) % 40)  + dayFactor * 80),
  }

  const rivalRank   = evaluateRank(rivalStats)
  const rivalEquity = (Math.abs(seed) % 50_000) + dayFactor * 200_000

  // --- Player stats ---
  const playerStats = state.stats ?? { ret: 0, risk: 0, decision: 0, knowledge: 0 }
  const playerRank  = rankById(state.rank)
  const playerEquity = state.cash ?? 0

  // --- Render helpers ---
  const personalityColour = {
    aggressive:   'text-loss',
    conservative: 'text-profit',
    macro:        'text-gold',
    technical:    'text-blue-400',
  }[personality] ?? 'text-text-secondary'

  return (
    <div className="card p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-micro text-text-secondary uppercase tracking-wider mb-0.5">
            Career Rival
          </div>
          <div className="text-h font-semibold text-text-primary">{rivalName}</div>
        </div>
        <div className="text-right">
          <div className="text-micro text-text-secondary">{rivalCityId}</div>
          <div className={`text-micro font-semibold capitalize ${personalityColour}`}>
            {personality}
          </div>
        </div>
      </div>

      {/* Rank comparison */}
      <div className="flex gap-2 mb-4">
        <div className="flex-1 bg-bg-secondary border border-border rounded-lg p-2 text-center">
          <div className="text-micro text-text-secondary mb-0.5">You</div>
          <div className="text-data font-semibold text-gold">{playerRank.label}</div>
          <div className="mono text-micro text-text-secondary">{fmtUSD(playerEquity, { decimals: 0 })}</div>
        </div>
        <div className="flex items-center text-text-secondary text-micro px-1">vs</div>
        <div className="flex-1 bg-bg-secondary border border-border rounded-lg p-2 text-center">
          <div className="text-micro text-text-secondary mb-0.5">{rivalName.split(' ')[0]}</div>
          <div className="text-data font-semibold" style={{ color: '#63B3ED' }}>{rivalRank.label}</div>
          <div className="mono text-micro text-text-secondary">{fmtUSD(rivalEquity, { decimals: 0 })}</div>
        </div>
      </div>

      {/* Stat bars — You vs Rival side by side */}
      <div className="flex flex-col gap-3">
        {(['ret', 'risk', 'decision', 'knowledge']).map(k => {
          const playerVal = playerStats[k] ?? 0
          const rivalVal  = rivalStats[k]
          const maxVal    = STAT_MAX[k]
          const playerPct = Math.max(0, Math.min(100, (playerVal / maxVal) * 100))
          const rivalPct  = Math.max(0, Math.min(100, (rivalVal  / maxVal) * 100))
          const youLead   = playerVal >= rivalVal

          return (
            <div key={k}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-micro text-text-secondary uppercase tracking-wide">
                  {STAT_LABELS[k]}
                </span>
                <span className={`text-micro font-semibold ${youLead ? 'text-profit' : 'text-gold'}`}>
                  {youLead ? 'You lead' : 'Behind'}
                </span>
              </div>

              {/* Player bar (gold) */}
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-micro text-text-secondary w-5 text-right mono">
                  {Math.round(playerVal)}
                </span>
                <div className="flex-1 h-1.5 bg-bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gold"
                    style={{ width: playerPct + '%' }}
                  />
                </div>
                <span className="text-micro text-gold w-3">Y</span>
              </div>

              {/* Rival bar (blue) */}
              <div className="flex items-center gap-2">
                <span className="text-micro text-text-secondary w-5 text-right mono">
                  {Math.round(rivalVal)}
                </span>
                <div className="flex-1 h-1.5 bg-bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: rivalPct + '%', backgroundColor: '#63B3ED' }}
                  />
                </div>
                <span className="text-micro w-3" style={{ color: '#63B3ED' }}>R</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
