import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { isStreakAlive, AUTO_DETECTED_MISSION_IDS } from '../engine/missions.js'

export default function DailyMission() {
  const { state, dispatch } = useStore()
  const mission = state.currentMission
  if (!mission) return null
  const autoDetects = AUTO_DETECTED_MISSION_IDS.includes(mission.id)

  const streak = state.missionStreak || 0
  const best = state.bestMissionStreak || 0
  const alive = isStreakAlive(state, state.dayIndex)
  const streakDisplay = mission.completed
    ? streak
    : (alive ? streak : 0)

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className="card p-3 border-l-4 flex items-start justify-between gap-3 mb-3"
      style={{ borderColor: mission.completed ? '#48BB78' : '#C8A84B' }}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="text-micro uppercase tracking-wider" style={{ color: mission.completed ? '#48BB78' : '#C8A84B' }}>
            {mission.completed ? '✓ Mission complete' : "Today's Mission"}
          </div>
          <div className="text-micro text-text-secondary">+{mission.reward} Knowledge</div>
          {streakDisplay > 0 && (
            <div className="text-micro text-orange-400 font-semibold" title={`Best: ${best}`}>
              🔥 {streakDisplay}-day streak
            </div>
          )}
        </div>
        <div className="text-data font-semibold mt-0.5">{mission.title}</div>
        <div className="text-data text-text-secondary text-sm">{mission.description}</div>
      </div>
      {!mission.completed && !autoDetects && (
        <button
          onClick={() => {
            dispatch({ type: 'COMPLETE_MISSION' })
            dispatch({ type: 'UPDATE_STATS', stats: { knowledge: mission.reward } })
          }}
          className="btn text-micro flex-none self-center"
        >
          Mark done
        </button>
      )}
      {!mission.completed && autoDetects && (
        <div className="text-micro text-text-secondary flex-none self-center italic">
          Detects automatically
        </div>
      )}
    </motion.div>
  )
}
