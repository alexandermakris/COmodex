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
import { MOCK_SPONSORED } from './mockData.js'
import { listMyLeagues } from './leagueApi.js'
import { useAuth } from '../../state/authContext.jsx'

export default function OnlineCompetitiveMode({ onExit }) {
  const { user } = useAuth()
  const [phase, setPhase] = useState('landing')
  const [activeLeagueId, setActiveLeagueId] = useState(null)
  const [yourLeagues, setYourLeagues] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)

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
      />
    )
  }
  if (phase === 'sponsored') {
    return (
      <SponsoredCompetitions
        sponsored={MOCK_SPONSORED}
        onCancel={() => setPhase('landing')}
        onJoin={handleLeagueJoined}
      />
    )
  }
  return (
    <LeaguesLanding
      yourLeagues={yourLeagues}
      sponsored={MOCK_SPONSORED}
      loading={loading}
      loadError={loadError}
      onRetry={refreshLeagues}
      onExit={onExit}
      onCreate={() => setPhase('create')}
      onJoin={() => setPhase('join')}
      onSponsored={() => setPhase('sponsored')}
      onOpenLeague={(league) => {
        setActiveLeagueId(league.id)
        setPhase('league')
      }}
    />
  )
}
