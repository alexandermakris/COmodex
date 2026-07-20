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
import ExeterCupView from './ExeterCupView.jsx'
import { MOCK_SPONSORED } from './mockData.js'
import { listMyLeagues, listSponsored, createLeague } from './leagueApi.js'
import { useAuth } from '../../state/authContext.jsx'
import { ERAS } from '../../data/eras.js'

// Map a sponsored_templates row into the shape <SponsoredCompetitions/>
// expects (matching MOCK_SPONSORED). Phase 6-6 — templates carry the
// scenario config + sponsor block; the UI flattens that here.
//
// Also keeps the raw league-creation fields (commodities/era/modifiers/
// starting_cash) alongside the display fields — sponsoredJoinConfig()
// below needs them to actually create a league from this template.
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
    commodities: c.commodities,
    era_id: c.era,
    modifier_ids: c.modifiers,
    starting_cash: c.starting_cash,
  }
}

// Turn a sponsored card (mock or DB-backed) into a real league config for
// leagueApi.createLeague(). Sponsored templates don't always carry the
// full league-creation shape (the MOCK_SPONSORED fallback in particular
// only has display fields), so anything missing falls back to the same
// defaults CreateLeague.jsx ships with.
function sponsoredJoinConfig(item) {
  return {
    name: item.name,
    invite_code: '',
    format: item.format || 'standard',
    duration_days: item.duration_days || 7,
    commodities: item.commodities?.length ? item.commodities : ['CRUDE', 'BRENT', 'NATGAS', 'GOLD', 'COPPER'],
    era_id: ERAS.some(e => e.id === item.era_id) ? item.era_id : ERAS[0].id,
    modifier_ids: Array.isArray(item.modifier_ids) ? item.modifier_ids : [],
    scoring: 'equity',
    starting_cash: item.starting_cash || 50_000,
    // Sponsored competitions are curated public contests, not friend
    // groups — unlike the private-by-default CreateLeague flow.
    privacy: 'public',
    twists: { shocks: true, mvp: true, digest: false },
    theme_id: 'wildcard',
    blurb: item.blurb || '',
    sponsor: item.sponsor || null,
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
  const [sponsoredJoiningId, setSponsoredJoiningId] = useState(null)
  const [sponsoredJoinError, setSponsoredJoinError] = useState(null)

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

  // "Join for free" on a sponsored card used to just splice a client-side
  // object into local state — no membership row, nothing that survived a
  // refresh. This actually creates the league via the same RPC CreateLeague
  // uses, so the player gets a real, persisted, playable Supabase league.
  //
  // What's still a stub: every join spins up the joiner's own private league
  // instance from the template (privacy: 'public' so it's discoverable, but
  // not a shared room). Sponsored competitions have `cadence` / `next_run_at`
  // on sponsored_templates implying one shared live instance per run window
  // that many players join together with a shared leaderboard — that
  // materialization job doesn't exist yet. Building it is a backend task,
  // not a component fix; tracked as a follow-up rather than done here.
  async function handleSponsoredJoin(item) {
    setSponsoredJoiningId(item.id)
    setSponsoredJoinError(null)
    try {
      const created = await createLeague(sponsoredJoinConfig(item))
      setYourLeagues(prev => [created, ...prev])
      setPhase('landing')
    } catch (e) {
      setSponsoredJoinError({ id: item.id, message: e.message || 'Could not join this competition.' })
    } finally {
      setSponsoredJoiningId(null)
    }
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
        onJoin={handleSponsoredJoin}
        joiningId={sponsoredJoiningId}
        joinError={sponsoredJoinError}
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
    return <ExeterCupView onExit={() => setPhase('landing')} />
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
