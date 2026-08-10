// OnlineCompetitiveMode — Leagues: private/social multiplayer.
//
// Open/sponsored public contests deliberately do NOT live here any more.
// They are official COMMODEX contests and now live in Competitions, which
// is the single answer to "where are the official contests?". They remain
// league-backed under the hood, so joining one there hands off to this
// mode via `initialLeagueId` and lands on that league's desk.
//
// Internal phases ('landing' is the default):
//   'landing'     → cards: Your leagues, Create, Join
//   'create'      → extensive + random league configurator
//   'join'        → invite code form
//   'league'      → enter a specific league's trading desk (Phase 5)
//
// Phase 3 wires real Supabase persistence: createLeague + joinLeague +
// listMyLeagues are real DB calls.

import React, { useCallback, useEffect, useState } from 'react'
import LeaguesLanding from './LeaguesLanding.jsx'
import CreateLeague from './CreateLeague.jsx'
import JoinLeague from './JoinLeague.jsx'
import LeagueGameView from './LeagueGameView.jsx'
import LeagueLegacyView from './LeagueLegacyView.jsx'
import TopSocietiesView from './TopSocietiesView.jsx'
import BullionCupView from './BullionCupView.jsx'
import { listMyLeagues } from './leagueApi.js'
import { useAuth } from '../../state/authContext.jsx'

export default function OnlineCompetitiveMode({ onExit, initialPhase = 'landing', initialInviteCode = '', initialLeagueId = null }) {
  const { user } = useAuth()
  const [phase, setPhase] = useState(initialLeagueId ? 'league' : initialPhase)
  const [activeLeagueId, setActiveLeagueId] = useState(initialLeagueId)
  const [yourLeagues, setYourLeagues] = useState([])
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
      loading={loading}
      loadError={loadError}
      onRetry={refreshLeagues}
      onExit={onExit}
      onCreate={() => setPhase('create')}
      onJoin={() => setPhase('join')}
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
