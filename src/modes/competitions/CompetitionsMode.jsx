// CompetitionsMode — the top-level controller for Competitions.
//
// Two phases: the landing (nine scenarios + house-featured contests) and a
// single scenario run. Joining records the entry into lifetime meta so badges
// and the menu chip stay in sync, then mounts CompetitionGameView.

import React, { useCallback, useEffect, useState } from 'react'
import CompetitionsLanding from './CompetitionsLanding.jsx'
import CompetitionGameView from './CompetitionGameView.jsx'
import { scenarioById } from './scenarios/index.js'
import {
  loadCompetitionMeta, saveCompetitionMeta, deleteCompetitionCareer,
} from './competitionState.js'
import { loadLifetimeMeta, saveLifetimeMeta, recordEntry } from './competitionMeta.js'
import { loadProfile } from '../../state/playerProfile.js'

export default function CompetitionsMode({ onExit, initialScenarioId = null }) {
  const [activeId, setActiveId] = useState(null)
  // Bumped on join/replay to force a fresh CompetitionGameView mount.
  const [runKey, setRunKey] = useState(0)
  const playerName = loadProfile()?.name || 'You'

  const join = useCallback((scenarioId) => {
    const scenario = scenarioById(scenarioId)
    if (!scenario) return
    saveLifetimeMeta(recordEntry(loadLifetimeMeta(), scenario.id, scenario.format))
    const meta = loadCompetitionMeta(scenario.id)
    if (!meta.joinedAt) saveCompetitionMeta(scenario.id, { ...meta, joinedAt: Date.now() })
    setActiveId(scenario.id)
    setRunKey(k => k + 1)
  }, [])

  // Deep-link: a caller (e.g. the historical-scenarios screen) can open a
  // specific contest directly.
  useEffect(() => {
    if (initialScenarioId && scenarioById(initialScenarioId)) join(initialScenarioId)
  }, [initialScenarioId, join])

  const replay = useCallback(() => {
    if (!activeId) return
    deleteCompetitionCareer(activeId)
    setRunKey(k => k + 1)
  }, [activeId])

  if (activeId) {
    return (
      <CompetitionGameView
        key={runKey}
        scenario={scenarioById(activeId)}
        playerName={playerName}
        onExit={() => setActiveId(null)}
        onReplay={replay}
      />
    )
  }

  return <CompetitionsLanding onJoin={join} onExit={onExit} />
}
