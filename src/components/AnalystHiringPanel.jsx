import React from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITY_LIST } from '../engine/commodities.js'

const SENIOR_RANKS = ['senior', 'vp', 'partner']

const TASK_LABELS = {
  research: 'Research',
  model: 'Model',
  monitor: 'Monitor',
}

export default function AnalystHiringPanel() {
  const { state, dispatch } = useStore()

  if (!SENIOR_RANKS.includes(state.rank)) return null

  const analysts = state.juniorAnalysts ?? []
  const canHire = analysts.length < 2

  function handleHire() {
    dispatch({ type: 'HIRE_ANALYST' })
  }

  function handleAssign(analystId, taskType) {
    dispatch({
      type: 'ASSIGN_ANALYST_TASK',
      analystId,
      taskType,
      commodity: COMMODITY_LIST[0].id,
    })
  }

  function handleCollect(analystId) {
    dispatch({ type: 'COLLECT_ANALYST_INSIGHT', analystId })
  }

  return (
    <div className="card p-4 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-data font-semibold">Analyst Team</h2>
        <span className="chip text-text-secondary">{analysts.length} analyst{analysts.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Empty state */}
      {analysts.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <p className="text-micro text-text-secondary">Hire your first analyst</p>
          <button className="btn btn-primary text-micro" onClick={handleHire}>
            Hire Analyst →
          </button>
        </div>
      )}

      {/* Analyst list */}
      {analysts.map(analyst => {
        const task = analyst.currentTask ?? null
        const isIdle = !task
        const isCompleted = task?.completed === true

        // Progress for active (incomplete) task
        const taskDuration = task ? task.completesDay - task.assignedDay : 1
        const taskElapsed = task ? Math.max(0, (state.dayIndex ?? 0) - task.assignedDay) : 0
        const taskPct = task ? Math.min(100, taskDuration > 0 ? (taskElapsed / taskDuration) * 100 : 100) : 0

        return (
          <div key={analyst.id} className="flex flex-col gap-2 border-t border-white/10 pt-3">
            {/* Name + skill bar */}
            <div className="flex items-center gap-3">
              <span className="text-micro font-semibold text-data flex-1">{analyst.name}</span>
              <div className="flex items-center gap-2">
                <span className="text-micro text-text-secondary mono">{analyst.skill}</span>
                <div className="w-10 h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-yellow-400"
                    style={{ width: `${analyst.skill}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Active task */}
            {task && !isCompleted && (
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="text-micro text-text-secondary">
                    {TASK_LABELS[task.type] ?? task.type} — {task.commodity}
                  </span>
                  <span className="mono text-micro text-text-secondary">
                    Completes Day {task.completesDay}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-yellow-400 transition-all duration-300"
                    style={{ width: `${taskPct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Completed task — collect insight */}
            {isCompleted && (
              <button
                className="btn btn-primary text-micro self-start"
                onClick={() => handleCollect(analyst.id)}
              >
                Ready — collect insight
              </button>
            )}

            {/* Idle — assign task */}
            {isIdle && (
              <div className="flex gap-2">
                {(['research', 'model', 'monitor']).map(taskType => (
                  <button
                    key={taskType}
                    className="btn text-micro"
                    onClick={() => handleAssign(analyst.id, taskType)}
                  >
                    {TASK_LABELS[taskType]}
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      })}

      {/* Hire button (if under cap and at least one analyst exists) */}
      {analysts.length > 0 && canHire && (
        <div className="border-t border-white/10 pt-3">
          <button className="btn btn-primary text-micro" onClick={handleHire}>
            Hire Analyst →
          </button>
        </div>
      )}
    </div>
  )
}
