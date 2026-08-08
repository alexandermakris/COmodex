import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { ACHIEVEMENTS } from '../engine/achievements.js'

export default function AchievementPanel() {
  const { state } = useStore()
  const earned = new Set((state.achievements || []).map(a => a.id))
  const [filter, setFilter] = useState('all') // 'all' | 'earned' | 'locked'

  const displayed = ACHIEVEMENTS.filter(a => {
    if (filter === 'earned') return earned.has(a.id)
    if (filter === 'locked') return !earned.has(a.id)
    return true
  })

  const earnedCount = ACHIEVEMENTS.filter(a => earned.has(a.id)).length

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-6">
      <div>
        <div className="text-text-secondary text-micro uppercase tracking-wider">Career</div>
        <div className="text-h font-semibold mt-1">Achievements</div>
        <div className="text-data text-text-secondary mt-1">{earnedCount} of {ACHIEVEMENTS.length} earned</div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-bg-secondary rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${(earnedCount / ACHIEVEMENTS.length) * 100}%`, backgroundColor: '#EEB765' }}
        />
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {[['all', 'All'], ['earned', 'Earned'], ['locked', 'Locked']].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`btn text-micro ${filter === key ? 'border-gold text-gold' : ''}`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Achievement grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {displayed.map(a => {
          const isEarned = earned.has(a.id)
          const earnedData = (state.achievements || []).find(e => e.id === a.id)
          return (
            <motion.div
              key={a.id}
              layout
              className="card p-4 flex items-start gap-3"
              style={{ opacity: isEarned ? 1 : 0.45 }}
            >
              <div className="text-2xl flex-none" style={{ filter: isEarned ? 'none' : 'grayscale(1)' }}>
                {a.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-data font-semibold" style={{ color: isEarned ? '#EEB765' : 'inherit' }}>
                  {a.label}
                  {isEarned && <span className="ml-2 text-micro text-profit">✓</span>}
                </div>
                <div className="text-data text-text-secondary text-sm">{a.desc}</div>
                {isEarned && earnedData?.unlockedDay && (
                  <div className="text-micro text-text-secondary mt-1 opacity-60">Day {earnedData.unlockedDay}</div>
                )}
              </div>
            </motion.div>
          )
        })}
      </div>

      {displayed.length === 0 && (
        <div className="card p-8 text-center text-data text-text-secondary">
          {filter === 'earned' ? 'No achievements earned yet. Keep trading!' : 'All achievements unlocked — incredible career.'}
        </div>
      )}
    </div>
  )
}
