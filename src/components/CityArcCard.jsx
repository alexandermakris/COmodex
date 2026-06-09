// CityArcCard.jsx
// Sidebar card for the active city-specific story arc.
// Shows chapter narrative, progress dots, and player choice buttons.

import React from 'react'
import { useStore } from '../state/store.jsx'

const ARC_BORDER_COLOUR = '#A07D18'

function ChapterDots({ current, total }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => {
        const isCompleted = i < current
        const isCurrent = i === current

        if (isCompleted) {
          return (
            <div
              key={i}
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: ARC_BORDER_COLOUR }}
            />
          )
        }

        if (isCurrent) {
          return (
            <div
              key={i}
              className="w-2 h-2 rounded-full animate-pulse"
              style={{
                backgroundColor: 'transparent',
                border: `2px solid ${ARC_BORDER_COLOUR}`,
                boxShadow: `0 0 5px ${ARC_BORDER_COLOUR}88`,
              }}
            />
          )
        }

        return (
          <div
            key={i}
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: 'transparent', border: '2px solid #4B5563' }}
          />
        )
      })}
    </div>
  )
}

export default function CityArcCard() {
  const { state, dispatch } = useStore()
  const arc = state.activeCityArc

  if (!arc || arc.resolved) return null

  const chapter = arc.chapter
  const chapterNumber = arc.currentChapter + 1
  const totalChapters = arc.totalChapters

  const handleChoice = (choiceId) => {
    dispatch({ type: 'ADVANCE_CITY_ARC', choiceId })
  }

  return (
    <div
      className="card p-4 space-y-3"
      style={{ borderLeft: `3px solid ${ARC_BORDER_COLOUR}` }}
    >
      {/* Header: arc title + chapter progress */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div
            className="text-micro mono uppercase tracking-wider mb-1"
            style={{ color: ARC_BORDER_COLOUR }}
          >
            {arc.cityId} — City Arc
          </div>
          <div className="text-h font-semibold truncate">{arc.title}</div>
        </div>

        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
          <span className="text-micro text-text-secondary mono">
            Ch {chapterNumber}/{totalChapters}
          </span>
          <ChapterDots current={arc.currentChapter} total={totalChapters} />
        </div>
      </div>

      {/* Chapter content */}
      {chapter && (
        <div className="bg-bg-secondary border border-border rounded-lg p-3 space-y-2">
          <div className="text-data font-semibold">{chapter.title}</div>
          <p
            className="text-data text-text-secondary italic leading-relaxed"
            style={{
              display: '-webkit-box',
              WebkitLineClamp: 4,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {chapter.body}
          </p>
        </div>
      )}

      {/* Choices */}
      {chapter && chapter.choices && chapter.choices.length > 0 && (
        <div className="space-y-2">
          {chapter.choices.map((choice) => {
            const isPositive = choice.outcome === 'positive'
            const isNegative = choice.outcome === 'negative'

            return (
              <button
                key={choice.id}
                className="btn w-full text-left text-micro leading-snug"
                style={
                  isPositive
                    ? { borderColor: '#1F7A4344', color: 'inherit' }
                    : isNegative
                    ? { borderColor: '#BE3A2B44', color: 'inherit' }
                    : {}
                }
                onClick={() => handleChoice(choice.id)}
              >
                <span>{choice.label}</span>
                {choice.statDelta && Object.entries(choice.statDelta).length > 0 && (
                  <span className="ml-2 flex-shrink-0">
                    {Object.entries(choice.statDelta).map(([k, v]) => (
                      <span
                        key={k}
                        className={`mono text-micro mr-1 ${v > 0 ? 'text-profit' : v < 0 ? 'text-loss' : 'text-text-secondary'}`}
                      >
                        {k} {v > 0 ? '+' : ''}{v}
                      </span>
                    ))}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
