// Weekly Challenges — three rotating objectives generated each Monday.
// Completing a challenge awards stat bonuses, scored in STEP_MARKET.

import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'

export default function WeeklyChallenges() {
  const { state } = useStore()
  const [open, setOpen] = useState(false)

  const curWeekIndex = Math.floor((state.dayIndex ?? 0) / 7)
  const challenges = (state.weeklyChallenges || []).filter(c => c.weekIndex === curWeekIndex)

  if (challenges.length === 0) return null

  const completedCount = challenges.filter(c => c.completed).length
  const completedThisWeek = (state.completedChallenges || []).filter(c => c.weekIndex === curWeekIndex - 1)

  return (
    <div className="card p-4">
      <button
        className="w-full flex items-center justify-between"
        onClick={() => setOpen(v => !v)}
      >
        <div>
          <div className="text-text-secondary text-micro uppercase tracking-wider">Weekly Challenges</div>
          <div className="text-data font-semibold mt-0.5">
            {completedCount}/{challenges.length} complete
          </div>
        </div>
        <div className="flex gap-1">
          {challenges.map((c, i) => (
            <div
              key={i}
              className="w-3 h-3 rounded-full border"
              style={{
                background: c.completed ? '#48BB78' : 'transparent',
                borderColor: c.completed ? '#48BB78' : '#A6A5A9'
              }}
            />
          ))}
        </div>
      </button>

      {open && (
        <div className="mt-3 space-y-2">
          {challenges.map((c, i) => (
            <div
              key={i}
              className="p-2 rounded border text-data"
              style={{
                borderColor: c.completed ? '#48BB784D' : '#565A60',
                background: c.completed ? '#48BB7810' : 'transparent'
              }}
            >
              <div className="flex items-start gap-2">
                <span className="mt-0.5 text-micro">
                  {c.completed ? '✓' : '○'}
                </span>
                <div className="flex-1">
                  <span className={c.completed ? 'text-profit' : 'text-text-primary'}>
                    {c.text}
                  </span>
                  <div className="text-micro text-text-secondary mt-0.5">
                    Reward: +{c.reward?.amount} {c.reward?.stat}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {completedThisWeek.length > 0 && (
            <div className="mt-2 pt-2 border-t border-border">
              <div className="text-micro text-text-secondary uppercase tracking-wider mb-1">Last week</div>
              {completedThisWeek.map((c, i) => (
                <div key={i} className="text-micro text-profit">
                  ✓ +{c.amount} {c.stat}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
