// Intern / Graduate cohort leaderboard.
// Shows the player's rank among their programme peers.
// Compact mode shows top 5; full mode shows all with notes.

import React from 'react'
import { useStore } from '../state/store.jsx'
import { rankedCohort as rankedCareerCohort } from '../engine/careerCohort.js'

// Reads state.careerCohort — the live, daily-stepped standings that actually
// gate promotion (engine/cohortPromotion.js). The old engine/cohort.js /
// state.cohort pair looked similar but was frozen at day-1 forever; this
// widget silently showed stale rank for the life of a save.
export default function CohortLeaderboard({ compact = false }) {
  const { state } = useStore()
  const ranked = rankedCareerCohort(state.careerCohort)
  const topScore = ranked[0]?.score || 0.0001
  const rows = ranked.map(r => ({
    id: r.memberId, isYou: !!r.isPlayer, name: r.name,
    score: Math.max(2, Math.min(100, (r.score / topScore) * 100)),
  }))
  const isIntern = state.rank === 'intern'
  const isGrad = state.rank === 'graduate'
  if (!isIntern && !isGrad) return null  // only show during early career

  const display = compact ? rows.slice(0, 5) : rows
  const yourRank = rows.findIndex(r => r.isYou) + 1

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="text-text-secondary text-micro uppercase tracking-wider">
          {isIntern ? 'Intern Cohort' : 'Graduate Programme'}
        </div>
        <div className="text-micro text-text-secondary">
          #{yourRank} of {rows.length}
        </div>
      </div>
      <div className="space-y-1">
        {display.map((r, i) => {
          const globalIdx = rows.indexOf(r)
          return (
            <div key={r.id}
              className={`flex items-center gap-2 px-2 py-1.5 rounded transition-colors ${
                r.isYou ? 'bg-bg-primary border border-gold/40' : 'hover:bg-bg-primary'
              }`}
              title={r.note || r.uni || ''}>
              <div className="w-5 text-micro mono text-text-secondary text-right">
                {globalIdx + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className={`text-data truncate ${r.isYou ? 'text-gold font-medium' : ''}`}>
                  {r.name}
                </div>
                {!compact && (
                  <div className="text-micro text-text-secondary truncate">{r.uni}</div>
                )}
              </div>
              {r.streak !== undefined && r.streak !== 0 && (
                <div className={`text-micro mono ${r.streak > 0 ? 'text-profit' : 'text-loss'}`}>
                  {r.streak > 0 ? '▲' : '▼'}{Math.abs(r.streak)}
                </div>
              )}
              <div className="w-16">
                <div className="stat-bar h-1.5">
                  <div
                    className={`h-full rounded-full ${r.isYou ? 'bg-gold' : 'bg-text-secondary/40'}`}
                    style={{ width: `${Math.max(2, r.score)}%` }}
                  />
                </div>
              </div>
              <div className={`mono text-data w-8 text-right ${r.isYou ? 'text-gold' : 'text-text-secondary'}`}>
                {Math.round(r.score)}
              </div>
            </div>
          )
        })}
        {compact && rows.length > 5 && (
          <div className="text-micro text-text-secondary text-center pt-1">
            +{rows.length - 5} more
          </div>
        )}
      </div>
      {!compact && rows.length > 0 && (
        <div className="mt-3 pt-3 border-t border-border">
          <div className="text-micro text-text-secondary">
            {isIntern
              ? 'Top performers may receive a graduate offer. Bottom two risk elimination.'
              : 'Graduate rankings feed into your first rotation assignment.'}
          </div>
        </div>
      )}
    </div>
  )
}
