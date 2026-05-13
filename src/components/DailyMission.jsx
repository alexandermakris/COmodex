import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'

export default function DailyMission() {
  const { state, dispatch } = useStore()
  const mission = state.currentMission
  if (!mission) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className="card p-3 border-l-4 flex items-start justify-between gap-3 mb-3"
      style={{ borderColor: mission.completed ? '#48BB78' : '#C8A84B' }}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <div className="text-micro uppercase tracking-wider" style={{ color: mission.completed ? '#48BB78' : '#C8A84B' }}>
            {mission.completed ? '✓ Mission complete' : "Today's Mission"}
          </div>
          <div className="text-micro text-text-secondary">+{mission.reward} Knowledge</div>
        </div>
        <div className="text-data font-semibold mt-0.5">{mission.title}</div>
        <div className="text-data text-text-secondary text-sm">{mission.description}</div>
      </div>
      {!mission.completed && (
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
    </motion.div>
  )
}
