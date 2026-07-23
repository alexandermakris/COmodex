// OnlineCompetitiveMode — the merger of Leagues + Competitions.
//
// Internal phases ('landing' is the default):
//   'landing'     → cards: Your leagues, Create, Join, Sponsored
//   'create'      → extensive + random league configurator
//   'join'        → invite code form
//   'sponsored'   → curated public contests with prizes
//   'league'      → enter a specific league's trading desk (Phase 5)
//
// Phase 3 wires real Supabase persistence: createLeague + joinLeague +
// listMyLeagues are real DB calls. Sponsored stays on mock until Phase 6.

import React, { useCallback, useEffect, useState } from 'react'
import LeaguesLanding from './LeaguesLanding.jsx'
import CreateLeague from './CreateLeague.jsx'
import JoinLeague from './JoinLeague.jsx'
import SponsoredCompetitions from './SponsoredCompetitions.jsx'
import LeagueGameView from './LeagueGameView.jsx'
import LeagueLegacyView from './LeagueLegacyView.jsx'
import TopSocietiesView from './TopSocietiesView.jsx'
import BullionCupView from './BullionCupView.jsx'
import { MOCK_SPONSORED } from './mockData.js'
import { listMyLeagues, listSponsored } from './leagueApi.js'
import { useAuth } from '../../state/authContext.jsx'

// Map a sponsored_templates row into the shape <SponsoredCompetitions/>
// expects (matching MOCK_SPONSORED). Phase 6-6 — templates carry the
// scenario config + sponsor block; the UI flattens that here.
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

export default function OnlineCompetitiveMode({ onExit, initialPhase = 'landing', initialInviteCode = '' }) {
  const { user } = useAuth()
  const [phase, setPhase] = useState(initialPhase)
  const [activeLeagueId, setActiveLeagueId] = useState(null)
  const [yourLeagues, setYourLeagues] = useState([])
  const [sponsored, setSponsored] = useState(MOCK_SPONSORED)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    if (initialPhase === 'join') setPhase('join')
  }, [initialPhase])

  // Fetch leagues whenever we return to the landing phase or the user changes.
  const refreshLeagues = useCallback(async () => {
    if (!user) {
      setYourLeagues([])
      setLoading(false)
      return
    }
    setLoading(true)
    setLoadError(null)
    try {
      const leagues = await listMyLeagues()
      setYourLeagues(leagues)
    } catch (e) {
      console.warn('refreshLeagues failed', e)
      setLoadError(e.message || 'Could not load your leagues.')
      setYourLeagues([])
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (phase === 'landing') refreshLeagues()
  }, [phase, refreshLeagues])

  // Featured competitions: try DB first, fall back to mocks if the table
  // is empty (pre-migration) or the query errors. One-shot per session.
  useEffect(() => {
    let cancelled = false
    listSponsored().then(rows => {
      if (cancelled || !rows || rows.length === 0) return
      setSponsored(rows.map(templateToCard))
    })
    return () => { cancelled = true }
  }, [])

  function handleLeagueCreated(league) {
    // Optimistic add — the next refresh confirms it from the DB.
    setYourLeagues(prev => [league, ...prev])
    setPhase('landing')
  }

  function handleLeagueJoined(league) {
    setYourLeagues(prev => [...prev, league])
    setPhase('landing')
  }

  if (phase === 'league' && activeLeagueId) {
    return (
      <LeagueGameView
        leagueId={activeLeagueId}
        onExit={() => {
          setActiveLeagueId(null)
          setPhase('landing')
        }}
      />
    )
  }
  if (phase === 'create') {
    return (
      <CreateLeague
        onCancel={() => setPhase('landing')}
        onCreate={handleLeagueCreated}
      />
    )
  }
  if (phase === 'join') {
    return (
      <JoinLeague
        onCancel={() => setPhase('landing')}
        onJoin={handleLeagueJoined}
        initialCode={initialInviteCode}
      />
    )
  }
  if (phase === 'sponsored') {
    return (
      <SponsoredCompetitions
        sponsored={sponsored}
        onCancel={() => setPhase('landing')}
        onJoin={handleLeagueJoined}
      />
    )
  }
  if (phase === 'legacy') {
    return <LeagueLegacyView onExit={() => setPhase('landing')} />
  }
  if (phase === 'societies') {
    return <TopSocietiesView onExit={() => setPhase('landing')} />
  }
  if (phase === 'cup') {
    return <BullionCupView onExit={() => setPhase('landing')} />
  }
  return (
    <LeaguesLanding
      yourLeagues={yourLeagues}
      sponsored={sponsored}
      loading={loading}
      loadError={loadError}
      onRetry={refreshLeagues}
      onExit={onExit}
      onCreate={() => setPhase('create')}
      onJoin={() => setPhase('join')}
      onSponsored={() => setPhase('sponsored')}
      onLegacy={() => setPhase('legacy')}
      onSocieties={() => setPhase('societies')}
      onCup={() => setPhase('cup')}
      onOpenLeague={(league) => {
        setActiveLeagueId(league.id)
        setPhase('league')
      }}
    />
  )
}
