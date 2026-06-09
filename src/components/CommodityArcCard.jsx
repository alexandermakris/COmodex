import React from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'

export default function CommodityArcCard() {
  const { state, dispatch } = useStore()
  const arc = state.activeArc

  if (!arc || !arc.active) return null

  const commodColour = COMMODITIES[arc.commodity]?.colour ?? '#A07D18'
  const currentPhase = arc.phases[arc.currentPhase]

  return (
    <div
      className="card p-4"
      style={{ borderLeft: '3px solid ' + commodColour }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-h">📖 Story Arc — {arc.title}</span>
        <span
          className="chip text-micro"
          style={{ color: commodColour, borderColor: commodColour }}
        >
          {arc.commodity}
        </span>
      </div>

      {/* Episode indicator */}
      <div className="text-micro text-text-secondary mb-3">
        Episode {arc.currentPhase + 1} of {arc.totalPhases}
      </div>

      {/* Phase stepper */}
      <div className="flex items-center gap-2 mb-4">
        {arc.phases.map((phase, i) => {
          const isCompleted = phase.completed
          const isCurrent = i === arc.currentPhase

          if (isCompleted) {
            return (
              <div
                key={i}
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: '#A07D18' }}
                title={phase.title}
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
                title={phase.title}
              />
            )
          }

          return (
            <div
              key={i}
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: 'transparent', border: '2px solid #6B7280' }}
              title={phase.title}
            />
          )
        })}
      </div>

      {/* Current phase detail */}
      {currentPhase && (
        <div className="bg-bg-secondary border border-border rounded p-3 mb-3">
          <div className="text-h mb-1">{currentPhase.title}</div>
          {currentPhase.summary && (
            <div className="text-data text-text-secondary italic mb-2">
              {currentPhase.summary}
            </div>
          )}
          {currentPhase.varImpact && (
            <span className="text-micro mono text-gold">{currentPhase.varImpact}</span>
          )}
        </div>
      )}

      {/* Signal block */}
      {arc.signal && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-micro text-text-secondary">Implied signal:</span>
          <span
            className={`chip text-micro ${arc.signal === 'long' ? 'text-profit' : 'text-loss'}`}
          >
            {arc.signal.toUpperCase()}
          </span>
          {arc.signalRationale && (
            <span className="text-micro text-text-secondary">{arc.signalRationale}</span>
          )}
        </div>
      )}
    </div>
  )
}
