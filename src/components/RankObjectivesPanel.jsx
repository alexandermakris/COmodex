import React from 'react'
import { useStore } from '../state/store.jsx'
import { nextRank } from '../engine/ranks.js'

export default function RankObjectivesPanel() {
  const { state } = useStore()

  if (!state.rankObjectives) return null

  const { rank, deadlineDay, objectives, promotionUnlocked } = state.rankObjectives
  const doneCount = objectives.filter(o => o.done).length
  const totalCount = objectives.length

  // Resolve next rank label from the rank id stored in rankObjectives
  // nextRank expects a stats object but we already know the target rank label;
  // look it up via the engine helper instead by passing a fake stats sentinel,
  // or simply derive the label by calling nextRank with current state.stats.
  // The panel's `rank` field IS the rank these objectives unlock for, so we
  // find its label directly from RANKS via the nextRank utility output, or
  // fall back to a capitalised version of the id.
  const nextRankData = nextRank(state.stats)
  const nextRankLabel = nextRankData?.label ?? (rank.charAt(0).toUpperCase() + rank.slice(1))

  const dayIndex = state.dayIndex ?? 0
  const daysLeft = deadlineDay - dayIndex
  const showDeadlineWarning = daysLeft < 14 && !promotionUnlocked

  return (
    <div className="card p-4 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-data font-semibold">
          Promotion Objectives — {nextRankLabel}
        </h2>
        <span className={`chip ${doneCount === totalCount ? 'text-profit' : 'text-text-secondary'}`}>
          {doneCount}/{totalCount} complete
        </span>
      </div>

      {/* Objectives list */}
      <div className="flex flex-col gap-3">
        {objectives.map(obj => {
          const progressPct = obj.type === 'no_breach'
            ? (obj.done ? 100 : 0)
            : Math.min(100, obj.target > 0 ? (obj.current / obj.target) * 100 : 0)

          return (
            <div key={obj.id} className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                {/* Checkbox indicator */}
                <span
                  className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold border ${
                    obj.done
                      ? 'bg-profit border-profit text-white'
                      : 'border-text-secondary text-text-secondary'
                  }`}
                >
                  {obj.done ? '✓' : ''}
                </span>
                {/* Objective text */}
                <span className={`text-micro flex-1 ${obj.done ? 'text-profit' : 'text-text-secondary'}`}>
                  {obj.text}
                </span>
                {/* Numeric label */}
                <span className="mono text-micro text-text-secondary flex-shrink-0">
                  {obj.done ? 'Done' : `${obj.current} / ${obj.target}`}
                </span>
              </div>

              {/* Progress bar */}
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    obj.done ? 'bg-profit' : 'bg-yellow-400'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>

      {/* Deadline warning */}
      {showDeadlineWarning && (
        <div className="flex items-center gap-2 px-3 py-2 rounded bg-yellow-500/10 border border-yellow-500/30">
          <span className="text-yellow-400 text-micro font-semibold">
            Promotion window closing in {daysLeft} day{daysLeft !== 1 ? 's' : ''}
          </span>
        </div>
      )}

      {/* All-done banner */}
      {promotionUnlocked && (
        <div className="flex items-center gap-2 px-3 py-2 rounded bg-profit/10 border border-profit/30">
          <span className="chip text-profit text-micro font-semibold">
            Objectives complete — promotion review available
          </span>
        </div>
      )}
    </div>
  )
}
