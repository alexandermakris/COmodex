// OnlineCompetitiveMode — the merger of Leagues + Competitions.
//
// Internal phases ('landing' is the default):
//   'landing'     → cards: Your leagues, Create, Join, Sponsored
//   'create'      → extensive + random league configurator
//   'join'        → invite code form
//   'sponsored'   → curated public contests with prizes
//   'league'      → enter a specific league's trading desk (Phase 3+)
//
// Phase 2 ships everything except 'league' — that wires in Phase 3 once
// Supabase tables exist.

import React, { useState } from 'react'
import LeaguesLanding from './LeaguesLanding.jsx'
import CreateLeague from './CreateLeague.jsx'
import JoinLeague from './JoinLeague.jsx'
import SponsoredCompetitions from './SponsoredCompetitions.jsx'
import { MOCK_YOUR_LEAGUES, MOCK_SPONSORED } from './mockData.js'

export default function OnlineCompetitiveMode({ onExit }) {
  const [phase, setPhase] = useState('landing')
  // In Phase 2, "your leagues" is the mock list. Phase 3 swaps for a
  // Supabase query keyed off the logged-in user.
  const [yourLeagues, setYourLeagues] = useState(MOCK_YOUR_LEAGUES)

  function handleLeagueCreated(league) {
    // Optimistic add — Phase 3 replaces with an insert + refetch.
    setYourLeagues(prev => [
      { ...league, your_position: 1, your_equity: 50000, day_in_league: 0, members: 1 },
      ...prev,
    ])
    setPhase('landing')
  }

  function handleLeagueJoined(league) {
    setYourLeagues(prev => [
      ...prev,
      { ...league, your_position: league.members || 2, your_equity: 50000, day_in_league: 0 },
    ])
    setPhase('landing')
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
      onExit={onExit}
      onCreate={() => setPhase('create')}
      onJoin={() => setPhase('join')}
      onSponsored={() => setPhase('sponsored')}
      onOpenLeague={(_league) => {
        // Phase 3: route to the league's trading desk.
        // For now, a no-op so the click doesn't dead-end.
        alert('League trading desk wires in Phase 3 (Supabase persistence).')
      }}
    />
  )
}
