// CompetitionsMode — the top-level controller for Competitions, the single
// home for official COMMODEX contests.
//
// Phases: the landing (nine scenarios + house-featured contests), a single
// scenario run, and 'open' — the league-backed public contests with prizes
// that used to live inside Leagues. Leagues is now purely private/social,
// so this is the one place a player looks for official contests. Open
// contests stay league-backed under the hood, so joining one hands off to
// Leagues via onOpenLeague and lands on that league's desk.
//
// Joining records the entry into lifetime meta so badges and the menu chip
// stay in sync, then mounts CompetitionGameView.

import React, { useCallback, useEffect, useState } from 'react'
import CompetitionsLanding from './CompetitionsLanding.jsx'
import CompetitionGameView from './CompetitionGameView.jsx'
import SponsoredCompetitions from '../leagues/SponsoredCompetitions.jsx'
import { MOCK_SPONSORED } from '../leagues/mockData.js'
import { listSponsored } from '../leagues/leagueApi.js'
import { scenarioById } from './scenarios/index.js'
import {
  loadCompetitionMeta, saveCompetitionMeta, deleteCompetitionCareer,
} from './competitionState.js'
import { loadLifetimeMeta, saveLifetimeMeta, recordEntry } from './competitionMeta.js'
import { loadProfile } from '../../state/playerProfile.js'

// Map a sponsored_templates row into the shape <SponsoredCompetitions/>
// expects (matching MOCK_SPONSORED) — templates carry the scenario config
// plus a sponsor block, flattened here for the card UI.
function templateToCard(row) {
  const c = row.config || {}
  return {
    id: row.id,
    name: c.name,
    sponsor: row.sponsor,
    blurb: c.blurb,
    prize: c.prize,
    format: c.format,
    duration_days: c.duration_days,
    starts_in_days: 0,
    members_joined: 0,
    cap: c.cap || 200,
  }
}

export default function CompetitionsMode({ onExit, onOpenLeague, initialScenarioId = null }) {
  const [activeId, setActiveId] = useState(null)
  const [showOpen, setShowOpen] = useState(false)
  // Open contests: live templates when the table has rows, mocks otherwise.
  const [openContests, setOpenContests] = useState(MOCK_SPONSORED)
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

  useEffect(() => {
    let cancelled = false
    listSponsored().then(rows => {
      if (cancelled || !rows || rows.length === 0) return
      setOpenContests(rows.map(templateToCard))
    }).catch(() => { /* keep mocks */ })
    return () => { cancelled = true }
  }, [])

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

  if (showOpen) {
    return (
      <SponsoredCompetitions
        sponsored={openContests}
        onCancel={() => setShowOpen(false)}
        onJoin={(league) => { if (onOpenLeague && league?.id) onOpenLeague(league.id) }}
      />
    )
  }

  return (
    <CompetitionsLanding
      onJoin={join}
      onExit={onExit}
      openCount={openContests.length}
      onOpenContests={onOpenLeague ? () => setShowOpen(true) : undefined}
    />
  )
}
