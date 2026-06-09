import React from 'react'
import { useStore } from '../state/store.jsx'

export default function NPCStoryCard() {
  const { state, dispatch } = useStore()
  const story = state.activeNPCStory

  if (!story || story.resolved) return null

  const { npcName, npcRole, currentChapter, totalChapters, chapter } = story

  return (
    <div
      className="card p-4"
      style={{ borderLeft: '3px solid #A07D18' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <span className="text-h">👤 {npcName} — {npcRole}</span>
      </div>

      {/* Chapter indicator */}
      <div className="text-micro text-gold mb-3">
        Chapter {currentChapter + 1} of {totalChapters}
      </div>

      {/* Chapter title */}
      <div className="text-h mb-2">{chapter.title}</div>

      {/* Body */}
      <p className="text-data text-text-secondary leading-relaxed mb-4">
        {chapter.body}
      </p>

      {/* Choice buttons */}
      {chapter.choices && chapter.choices.length > 0 && (
        <div className="flex flex-col gap-2 mb-4">
          {chapter.choices.map((c) => (
            <button
              key={c.id}
              onClick={() => dispatch({ type: 'ADVANCE_NPC_STORY', choiceId: c.id })}
              className="btn w-full text-left text-micro"
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      {/* Progress dots */}
      <div className="flex items-center gap-2">
        {Array.from({ length: totalChapters }).map((_, i) => {
          const isCompleted = i < currentChapter
          const isCurrent = i === currentChapter

          if (isCompleted) {
            return (
              <div
                key={i}
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: '#A07D18' }}
              />
            )
          }

          if (isCurrent) {
            return (
              <div
                key={i}
                className="w-3 h-3 rounded-full animate-pulse"
                style={{
                  backgroundColor: 'transparent',
                  border: '2px solid #A07D18',
                  boxShadow: '0 0 6px #A07D1888',
                }}
              />
            )
          }

          return (
            <div
              key={i}
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: 'transparent', border: '2px solid #6B7280' }}
            />
          )
        })}
      </div>
    </div>
  )
}
