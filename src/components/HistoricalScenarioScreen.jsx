// HistoricalScenarioScreen — full-page intro for historical scenario selection.
// Route: 'historical'. Informational / teaser screen for now.

import React, { useState } from 'react'
import { HISTORICAL_SCENARIOS } from '../data/historicalScenarios.js'

const DIFFICULTY_STYLE = {
  Medium: { badge: 'border-green-600 text-profit', dot: '#1F7A43' },
  Hard: { badge: 'border-yellow-500 text-yellow-400', dot: '#ECC94B' },
  Extreme: { badge: 'border-red-500 text-loss', dot: '#BE3A2B' }
}

export default function HistoricalScenarioScreen() {
  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-h font-bold text-text-primary">Historical Scenarios</h1>
        <p className="text-data text-text-secondary mt-1">
          Trade through real events. Learn from what actually happened.
        </p>
        <div className="mt-3 card px-4 py-3 border-l-2 text-micro text-text-secondary leading-relaxed"
          style={{ borderLeftColor: '#A07D18' }}>
          Each scenario uses real dates, real headlines, and real price moves. Your decisions are compared
          to what actually happened.
        </div>
      </div>

      {/* Scenario cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {HISTORICAL_SCENARIOS.map(scenario => (
          <ScenarioCard key={scenario.id} scenario={scenario} />
        ))}
      </div>
    </div>
  )
}

function ScenarioCard({ scenario }) {
  const [showOutcome, setShowOutcome] = useState(false)
  const diffStyle = DIFFICULTY_STYLE[scenario.difficulty] ?? DIFFICULTY_STYLE.Medium

  const handleStart = () => {
    alert(
      'Historical scenarios are launching soon. In the meantime, use the Market Scenario selection in the New Career screen for seeded market conditions.'
    )
  }

  return (
    <div className="card p-5 flex flex-col space-y-4">
      {/* Title + badges */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`chip border text-micro ${diffStyle.badge}`}>{scenario.difficulty}</span>
          <span className="chip border-border text-text-secondary text-micro">{scenario.commodity}</span>
        </div>
        <h2 className="text-data font-bold text-text-primary mt-1">{scenario.title}</h2>
        <p className="text-micro text-text-secondary">{scenario.subtitle}</p>
      </div>

      {/* Description */}
      <p className="text-micro text-text-secondary leading-relaxed flex-1">
        {scenario.description}
      </p>

      {/* Learning objectives */}
      <div>
        <div className="text-micro font-semibold text-text-primary mb-1">Learning objectives</div>
        <ul className="space-y-1">
          {scenario.learningObjectives.map((obj, i) => (
            <li key={i} className="text-micro text-text-secondary flex items-start gap-1.5">
              <span className="text-gold mt-0.5 shrink-0">›</span>
              {obj}
            </li>
          ))}
        </ul>
      </div>

      {/* Events count */}
      <div className="text-micro text-text-secondary">
        {scenario.events.length} key market events
      </div>

      {/* CTA */}
      <button onClick={handleStart} className="btn-primary w-full">
        Start Scenario →
      </button>

      {/* Expandable outcome */}
      <div>
        <button
          onClick={() => setShowOutcome(v => !v)}
          className="text-micro text-gold hover:text-text-primary transition-colors w-full text-left flex items-center gap-1"
        >
          <span>{showOutcome ? '▾' : '▸'}</span>
          What happened?
        </button>
        {showOutcome && (
          <div className="mt-2 text-micro text-text-secondary leading-relaxed italic border-l-2 pl-3"
            style={{ borderLeftColor: '#A07D18' }}>
            {scenario.outcome}
          </div>
        )}
      </div>
    </div>
  )
}
