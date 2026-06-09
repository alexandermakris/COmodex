// Rival leaderboard. Shows you + 3 AI rivals sorted by total return.
// Each row shows streak arrows and, on hover, an explanation of why.

import React from 'react'
import { useStore } from '../state/store.jsx'
import { leaderboard, rivalReasoning } from '../engine/rivals.js'
import { fmtUSD, fmtPct, pnlColour } from '../utils/format.js'

const PERSONALITY_LABELS = {
  trend_follower: { label: 'Trend',       colour: '#4299E1' },
  contrarian:     { label: 'Contrarian',  colour: '#9F7AEA' },
  event_driven:   { label: 'Event',       colour: '#F6AD55' },
  macro_focused:  { label: 'Macro',       colour: '#1F7A43' },
  fundamental:    { label: 'Fundamental', colour: '#BE3A2B' },
}

export default function Leaderboard({ compact = false }) {
  const { state } = useStore()
  let rows = []
  try { rows = leaderboard(state) } catch { rows = [] }
  if (!rows.length) {
    return (
      <div className="card p-4">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Desk Leaderboard</div>
        <div className="text-data text-text-secondary mt-2">Rivals not yet initialised. Advance one day.</div>
      </div>
    )
  }
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Desk Leaderboard</div>
        <div className="text-micro text-text-secondary">Day {state.daysPlayed}</div>
      </div>
      <div className="space-y-1">
        {rows.map((r, i) => {
          const rivalObj = !r.isYou ? state.rivals?.find(x => x.id === r.id) : null
          const reason = rivalObj ? rivalReasoning(rivalObj, state) : null
          const personalityStyle = rivalObj ? PERSONALITY_LABELS[rivalObj.personality] : null
          return (
            <div key={r.id}
              className={`flex items-center gap-2 px-2 py-1.5 rounded ${r.isYou ? 'bg-bg-primary border border-gold/40' : 'hover:bg-bg-primary'}`}
              title={reason || ''}>
              <div className="w-4 text-micro mono text-text-secondary">{i + 1}</div>
              <div className="flex-1 min-w-0">
                <div className={`text-data truncate flex items-center ${r.isYou ? 'text-gold font-medium' : ''}`}>
                  <span className="truncate">{r.name}</span>
                  {personalityStyle && (
                    <span
                      className="text-micro px-1.5 py-0.5 rounded ml-2 shrink-0"
                      style={{ backgroundColor: personalityStyle.colour + '20', color: personalityStyle.colour }}
                    >
                      {personalityStyle.label}
                    </span>
                  )}
                </div>
                {!compact && <div className="text-micro text-text-secondary truncate">{r.firm}</div>}
              </div>
              {r.streak !== undefined && r.streak !== 0 && (
                <div className={`text-micro mono ${r.streak > 0 ? 'text-profit' : 'text-loss'}`}>
                  {r.streak > 0 ? '▲' : '▼'}{Math.abs(r.streak)}
                </div>
              )}
              <div className="text-right">
                <div className={`mono text-data ${pnlColour(r.total)}`}>{fmtPct(r.pct)}</div>
                {!compact && <div className={`mono text-micro ${pnlColour(r.total)}`}>{fmtUSD(r.total, { sign: true, decimals: 0 })}</div>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
