// LeagueGameView — the in-league trading desk.
//
// Architecture:
//   1. We load the league row + the caller's membership in one trip.
//   2. We build (or restore from membership.state) an engine state.
//   3. We wrap CompetitionDesk inside a StoreProvider so the existing
//      slider trade UI + chart hero + advance-day pill all work for free.
//   4. On every reducer tick, we debounce-save the trimmed state +
//      current equity back to league_members.
//   5. A LeagueLeaderboard renders alongside, reading from
//      `list_league_members` and listening to realtime UPDATEs.
//
// What we DON'T reuse from Competitions: the simulated-rival leaderboard.
// In leagues, every entrant is a real Supabase row.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { StoreProvider, useStore, totalEquity } from '../../state/store.jsx'
import CompetitionDesk from '../competitions/CompetitionDesk.jsx'
import { fmtUSD } from '../../utils/format.js'
import { FORMAT_LABEL } from '../competitions/scenarios/index.js'
// Phase 6-1 — surface the league's theme as a badge in the header.
import { getTheme } from '../../engine/leagueThemes.js'
import { buildCompetitionCareer, COMPETITION_START_DAY } from '../competitions/competitionState.js'
import {
  loadLeagueWithMembership,
  listLeagueMembers,
  saveMyLeagueState,
  subscribeToLeagueMembers,
} from './leagueGameApi.js'
import { useAuth } from '../../state/authContext.jsx'
import LeagueLeaderboard from './LeagueLeaderboard.jsx'
import LeagueLobby from './LeagueLobby.jsx'
// Phase 6-3 + 6-4 — MVP awards + Friday digest in one panel.
import LeagueWeeklyAwards from './LeagueWeeklyAwards.jsx'
import LeagueCaptainPick from './LeagueCaptainPick.jsx'
import LeagueChat from './LeagueChat.jsx'
import LeagueDraft from './LeagueDraft.jsx'
import LeagueMidSeasonTrade from './LeagueMidSeasonTrade.jsx'
import LeagueTransferWindow from './LeagueTransferWindow.jsx'
import LeagueMiniCup from './LeagueMiniCup.jsx'
import LiveModeIndicator from './LiveModeIndicator.jsx'
import SharedPortfolioInvite from './SharedPortfolioInvite.jsx'
// Phase 6-5 — end-of-league celebration screen.
import LeagueEndScreen from './LeagueEndScreen.jsx'
// Phase 6-2 — mid-season shock event firing. (getTheme already imported
// above for the P6-1 header badge — don't re-import.)
import { pickShockForLeague, isShockApplied, markShockApplied } from '../../engine/leagueShocks.js'
import BreakingNews from '../../components/BreakingNews.jsx'
import {
  windowFor,
  isMarketOpen,
  msUntilOpen,
  msUntilNextTick,
  ticksBetween,
  tradingDaysSinceStart,
  fmtCountdown,
} from './leagueTime.js'
import {
  gold, surface, text as ink, status as st, type as type_, cls,
} from '../../styles/tokens.js'

// ─── Format middleware ────────────────────────────────────────────────────
// Same shape as the one inside CompetitionGameView — duplicated rather than
// shared via a third file because both are short and the dependency
// direction (online → competitions) would be ugly the other way.

function buildLeagueFormatMiddleware(league) {
  const fmt = league.format
  if (fmt === 'all-in') {
    const tradeOpenActions = new Set(['OPEN_POSITION', 'OPEN_SPREAD', 'OPEN_OPTION'])
    return (action, state) => {
      if (!tradeOpenActions.has(action?.type)) return action
      const haveOpen = (state.positions || []).length > 0
      const haveClosed = (state.closedTrades || []).length > 0
      if (haveOpen || haveClosed) return false
      return action
    }
  }
  if (fmt === 'pairs-week') {
    return (action, state) => {
      if (action?.type === 'OPEN_OPTION') return false
      if (action?.type !== 'OPEN_POSITION') return action
      const dir = action.payload?.direction
      if (dir !== 'long' && dir !== 'short') return action
      let longs = 0, shorts = 0
      for (const p of (state.positions || [])) {
        if (p.type === 'spread' || p.type === 'option') continue
        if (p.direction === 'long') longs++
        else if (p.direction === 'short') shorts++
      }
      const nextLongs = longs + (dir === 'long' ? 1 : 0)
      const nextShorts = shorts + (dir === 'short' ? 1 : 0)
      if (Math.abs(nextLongs - nextShorts) > 1) return false
      return action
    }
  }
  return null
}

// ─── Adapt league shape → scenario shape ──────────────────────────────────
// CompetitionDesk and the format banners want a "scenario" object with the
// shape { id, title, format, durationDays, focusCommodity, speedrunTargetEquity }.
// Translate a league row into that shape so we can reuse the components verbatim.

function scenarioFromLeague(league) {
  return {
    id:                   league.id,
    title:                league.name,
    tagline:              league.config?.blurb || null,
    format:               league.format,
    durationDays:         league.duration_days,
    focusCommodity:       league.config?.commodities?.[0] || 'CRUDE',
    speedrunTargetEquity: league.config?.speedrun_target_equity || 100_000,
    seed:                 league.seed,
    historicalEvents:     league.config?.historical_events || [],
  }
}

// ─── Initial state factory ────────────────────────────────────────────────

function buildLeagueCareer(league, playerName) {
  // Reuse the competition-career factory by adapting the league into a
  // scenario-shape. We add an isLeagueMode flag so future code can tell
  // them apart.
  const scenario = scenarioFromLeague(league)
  // Override starting cash from league config if non-default.
  const startingCash = league.config?.starting_cash || 50_000
  const base = buildCompetitionCareer(scenario, playerName)
  return {
    ...base,
    cash: startingCash,
    initialCash: startingCash,
    bookSize: Math.max(base.bookSize || 0, startingCash),
    isLeagueMode: true,
    isCompetitionMode: false,
    leagueId: league.id,
    competitionScenarioId: null,
    seedLabel: league.name,
    seedNote: league.config?.blurb || null,
  }
}

// ─── Small format helpers ─────────────────────────────────────────────────

function pad2(n) { return String(n).padStart(2, '0') }

function shortTz(tz) {
  // 'Europe/London' → 'LON', 'America/New_York' → 'NYC', else last segment.
  const map = { 'Europe/London': 'LON', 'America/New_York': 'NYC', 'America/Chicago': 'CHI', 'Asia/Singapore': 'SGP' }
  if (map[tz]) return map[tz]
  const tail = tz.split('/').pop() || tz
  return tail.slice(0, 3).toUpperCase()
}

// ─── Header (glassy, sticky) ──────────────────────────────────────────────

function LeagueHeader({ league, onExit, dayInLeague }) {
  const { state } = useStore()
  const equity = totalEquity(state)
  const initial = state.initialCash || 50_000
  const pnl = equity - initial
  const inverse = league.format === 'inverse-week'
  const pnlGood = inverse ? pnl < 0 : pnl >= 0
  const pnlColor = pnlGood ? st.profit : st.loss

  return (
    <div
      className="sticky top-0 z-40"
      style={{
        background: `${surface.deep}E6`,
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        borderBottom: `1px solid ${surface.borderHi}`,
      }}
    >
      <div className="max-w-6xl mx-auto flex items-center justify-between px-4 sm:px-6 py-3.5 gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <motion.button
            onClick={onExit}
            whileHover={{ x: -2 }}
            transition={{ type: 'spring', stiffness: 360, damping: 22 }}
            className="text-sm font-medium flex items-center gap-1.5 shrink-0"
            style={{ color: ink.muted }}
            onMouseEnter={e => (e.currentTarget.style.color = gold.warm)}
            onMouseLeave={e => (e.currentTarget.style.color = ink.muted)}
            title="Exit league"
          >
            <span>←</span>
            <span className="hidden sm:inline">Online competitive</span>
          </motion.button>
          <div className="w-px h-6 shrink-0" style={{ background: surface.borderHi }} />
          <div className="min-w-0">
            <div
              className="truncate flex items-center gap-2.5"
              style={{
                color: ink.hi,
                fontFamily: type_.serif,
                fontSize: 'clamp(1rem, 2.4vw, 1.25rem)',
                fontWeight: 500,
                letterSpacing: '-0.01em',
                lineHeight: 1.1,
              }}
            >
              <span className="truncate">{league.name}</span>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0"
                style={{
                  color: gold.warm,
                  background: gold.faint,
                  border: `1px solid ${gold.edge}`,
                  letterSpacing: '0.04em',
                }}
              >
                {FORMAT_LABEL[league.format] || league.format}
              </span>
              {/* Phase 6-1 — theme badge */}
              {(() => {
                const t = getTheme(league.config?.theme_id)
                if (!t) return null
                return (
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0 inline-flex items-center gap-1"
                    style={{
                      color: t.accent,
                      background: `${t.accent}1a`,
                      border: `1px solid ${t.accent}55`,
                      letterSpacing: '0.04em',
                    }}
                    title={t.vibe}
                  >
                    <span>{t.glyph}</span>
                    <span>{t.name}</span>
                  </span>
                )
              })()}
              {league.invite_code && (
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0"
                  style={{
                    color: '#A78BFA',
                    background: 'rgba(167,139,250,0.10)',
                    border: '1px solid rgba(167,139,250,0.35)',
                    letterSpacing: '0.16em',
                    fontFamily: type_.mono,
                  }}
                  title="Invite code — share with friends to invite them"
                >
                  {league.invite_code}
                </span>
              )}
            </div>
            <div className="text-[12px] mt-0.5" style={{ color: ink.faint }}>
              Day {dayInLeague} of {league.duration_days}
            </div>
          </div>
        </div>

        <div className="hidden md:flex flex-col items-end shrink-0">
          <div className="text-[11px]" style={{ color: ink.faint }}>
            Equity
          </div>
          <div className="flex items-baseline gap-2 mt-0.5" style={{ fontFamily: type_.mono }}>
            <span style={{ color: ink.hi, fontSize: 18, fontWeight: 600 }}>
              {fmtUSD(equity, { decimals: 0 })}
            </span>
            <span style={{ color: pnlColor, fontSize: 13, fontWeight: 600 }}>
              {pnl >= 0 ? '+' : ''}{fmtUSD(pnl, { decimals: 0 })}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Inner (lives inside StoreProvider) ───────────────────────────────────

function LeagueGameInner({ league, membership, onExit }) {
  const { state, dispatch } = useStore()
  const saveTimerRef = useRef(null)
  // Optimistic-concurrency counter (migration 007). Seeded from the row we
  // loaded; bumped after every successful save and re-synced to the server's
  // value whenever a concurrent save (another tab/device) wins a conflict.
  const revisionRef = useRef(membership.revision ?? 0)
  // True while a debounced save is scheduled but hasn't fired yet — the
  // pagehide flush uses it to know whether there's unsaved work.
  const pendingSaveRef = useRef(false)
  // Latest state + equity snapshot, for the unload flush (its listener is
  // registered once and would otherwise close over a stale render).
  const latestSaveRef = useRef({ state, equity: totalEquity(state) })
  const [members, setMembers] = useState([])
  const [membersLoaded, setMembersLoaded] = useState(false)
  const [now, setNow] = useState(() => new Date())
  // Phase 6-2 — mid-season shock breaking-news banner
  const [shockBanner, setShockBanner] = useState(null)

  const scenario = useMemo(() => scenarioFromLeague(league), [league.id])
  const tradingWindow = useMemo(() => windowFor(league), [league.id])
  const startAt = useMemo(() => new Date(league.start_at), [league.start_at])

  // Tick the clock once per second for the countdown UI. Cheap.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  // Compute the target tick index — how many market ticks should have
  // happened since league start, given the current wall clock.
  const targetTicks = useMemo(
    () => ticksBetween(tradingWindow, startAt, now),
    [tradingWindow, startAt, now],
  )
  const currentTicks = Math.max(0, state.dayIndex - COMPETITION_START_DAY)

  // Catch the engine up to the target tick. Capped per render to avoid
  // freezing the UI if a user returns after a week — the engine has done
  // its STEP_MARKET work in the background but we batch it client-side.
  const CATCHUP_PER_PASS = 40
  useEffect(() => {
    if (targetTicks <= currentTicks) return
    const todo = Math.min(targetTicks - currentTicks, CATCHUP_PER_PASS)
    for (let i = 0; i < todo; i++) {
      dispatch({ type: 'STEP_MARKET' })
    }
  }, [targetTicks, currentTicks, dispatch])

  // Display day = real trading days since start, not internal tick count.
  const dayInLeague = useMemo(
    () => tradingDaysSinceStart(tradingWindow, startAt, now) + 1,
    [tradingWindow, startAt, now],
  )

  // Live market state for the desk panel.
  const liveMarket = useMemo(() => {
    const open = isMarketOpen(tradingWindow, now)
    const opensInMs = open ? 0 : msUntilOpen(tradingWindow, now)
    const tickInMs = open ? msUntilNextTick(tradingWindow, now) : 0
    return {
      isOpen: open,
      nextTickIn: fmtCountdown(tickInMs),
      opensIn: fmtCountdown(opensInMs),
      windowLabel: `${pad2(tradingWindow.open_hour)}:00–${pad2(tradingWindow.close_hour)}:00 ${shortTz(tradingWindow.timezone)}`,
      dayLabel: `Day ${Math.min(dayInLeague, league.duration_days)} / ${league.duration_days}`,
      marketClosedLabel: open ? null : `Market closed · opens in ${fmtCountdown(opensInMs)}`,
    }
  }, [tradingWindow, now, dayInLeague, league.duration_days])

  // Persist state + equity to Supabase, debounced. The save is an optimistic
  // compare-and-set against revisionRef: on success we adopt the new revision;
  // on a conflict (another tab/device saved first) we resync to the server's
  // revision so the NEXT save lands instead of silently clobbering.
  useEffect(() => {
    const equity = totalEquity(state)
    latestSaveRef.current = { state, equity }
    pendingSaveRef.current = true
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(async () => {
      pendingSaveRef.current = false
      const res = await saveMyLeagueState(league.id, state, equity, revisionRef.current)
      if (res?.ok) {
        revisionRef.current = res.revision
      } else if (res?.conflict) {
        revisionRef.current = res.revision
      }
    }, 600)
    return () => clearTimeout(saveTimerRef.current)
  }, [state, league.id])

  // Unload flush: a tab closing mid-debounce would otherwise drop the pending
  // save (the cleanup above clears the timer). pagehide is more reliable than
  // beforeunload, especially on mobile. Fire-and-forget — we can't await on
  // unload, and the compare-and-set means a stale write just loses a conflict
  // rather than clobbering a fresher one.
  useEffect(() => {
    const flush = () => {
      if (!pendingSaveRef.current) return
      pendingSaveRef.current = false
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      const { state: s, equity } = latestSaveRef.current
      saveMyLeagueState(league.id, s, equity, revisionRef.current)
    }
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [league.id])

  // Initial leaderboard load.
  const refreshMembers = useCallback(async () => {
    try {
      const rows = await listLeagueMembers(league.id)
      setMembers(rows)
      setMembersLoaded(true)
    } catch (e) {
      console.warn('refreshMembers failed', e)
    }
  }, [league.id])

  useEffect(() => { refreshMembers() }, [refreshMembers])

  // Phase 6-2 — Mid-season shock firing.
  // When dayInLeague crosses the league's midpoint and this player hasn't
  // had the shock applied yet (localStorage gate), pick the league's
  // deterministic shock + dispatch APPLY_EVENT + show a breaking-news
  // banner. All members get the same shock because seed → pick is stable.
  useEffect(() => {
    if (!league?.id || !league.duration_days) return
    const midpoint = Math.floor(league.duration_days / 2)
    if (dayInLeague < midpoint) return
    if (isShockApplied(league.id)) return
    const theme = getTheme(league.config?.theme_id)
    const shock = pickShockForLeague(league, theme?.eventBias)
    if (!shock) return
    dispatch({
      type: 'APPLY_EVENT',
      result: shock.result,
      source: `league-shock-${league.id}`,
    })
    markShockApplied(league.id)
    setShockBanner({
      title: shock.name,
      headline: shock.headline,
      body: shock.body,
      summary: shock.summary,
      category: 'major',
    })
  }, [dayInLeague, league.id, league.duration_days, league.config?.theme_id, dispatch])

  // Realtime: re-fetch on any change to league_members for this league.
  // (We could surgically merge the payload, but a re-list is fine for the
  // member counts we expect — leagues cap at <20 typical.)
  useEffect(() => {
    const channel = subscribeToLeagueMembers(league.id, () => {
      refreshMembers()
    })
    return () => { try { channel.unsubscribe() } catch {} }
  }, [league.id, refreshMembers])

  // Phase 6-5 — when the league has run past its duration, swap the
  // trading surface for the celebration screen. Players can still exit
  // back to the leagues list.
  if (dayInLeague >= league.duration_days) {
    return (
      <LeagueEndScreen
        league={league}
        members={members}
        meId={membership.user_id}
        onExit={onExit}
      />
    )
  }

  return (
    <div className={cls.page + ' relative'}>
      <LeagueHeader league={league} onExit={onExit} dayInLeague={dayInLeague} />

      {/* Phase 6-2 — mid-season shock breaking-news banner */}
      {shockBanner && (
        <BreakingNews
          event={shockBanner}
          onDismiss={() => setShockBanner(null)}
        />
      )}

      <div className="px-4 sm:px-6 py-5 sm:py-7 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5">
          {/* Left: trading desk */}
          <div>
            <CompetitionDesk
              scenario={scenario}
              dayInComp={dayInLeague}
              meta={{}}
              liveMarket={liveMarket}
            />
          </div>

          {/* Right: leaderboard rail */}
          <div className="flex flex-col gap-4">
            <LeagueLeaderboard
              members={members}
              loaded={membersLoaded}
              league={league}
              meId={membership.user_id}
            />
            {/* Online F10 — Captain Pick (opt-in via twists.captain) */}
            <LeagueCaptainPick league={league} />
            {/* Online F13 — Pre-Season Draft (opt-in via twists.draft) */}
            <LeagueDraft league={league} />
            {/* Online F14 — Mid-Season Trade (always available, 1 voucher) */}
            {membersLoaded && members.length > 1 && (
              <LeagueMidSeasonTrade league={league} members={members} meId={membership.user_id} />
            )}
            {/* Online F9 — Transfer Window (opt-in via twists.transfer_window) */}
            <LeagueTransferWindow league={league} />
            {/* Online F11 — Mid-Season Mini-Cup (auto for 15+ day leagues) */}
            {membersLoaded && <LeagueMiniCup league={league} members={members} />}
            {/* Online F16 — Live mode indicator (auto during shocks / final 30m) */}
            <LiveModeIndicator league={league} members={members} activeShock={null} />
            {/* Online F18 — Shared portfolio invite (opt-in via twists.pair_entries) */}
            {membersLoaded && members.length > 1 && (
              <SharedPortfolioInvite league={league} members={members} meId={membership.user_id} />
            )}
            {/* Phase 6-3/6-4 — MVPs panel (Friday digest morph) */}
            {membersLoaded && members.length > 0 && (
              <LeagueWeeklyAwards members={members} league={league} />
            )}
          </div>
        </div>
      </div>
      {/* Online F4 — League chat (always available, collapsed by default) */}
      <LeagueChat league={league} meId={membership.user_id} meName={membership.display_name} />
    </div>
  )
}

// ─── Root: load + wrap in StoreProvider ───────────────────────────────────

export default function LeagueGameView({ leagueId, onExit }) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [league, setLeague] = useState(null)
  const [membership, setMembership] = useState(null)
  // Bumped after the host starts the season so we re-fetch the now-live row.
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    loadLeagueWithMembership(leagueId)
      .then(({ league, membership }) => {
        if (cancelled) return
        setLeague(league)
        setMembership(membership)
      })
      .catch(e => {
        if (cancelled) return
        setError(e.message || 'Could not load league.')
      })
      .finally(() => {
        if (cancelled) return
        setLoading(false)
      })
    return () => { cancelled = true }
  }, [leagueId, user?.id, reloadKey])

  // Hooks must run unconditionally — compute initialState + middleware even
  // when league hasn't loaded yet. The values aren't used until we're
  // past the loading branch.
  const initialState = useMemo(() => {
    if (!league || !membership) return null
    if (membership.state && Object.keys(membership.state).length > 0) {
      return {
        ...buildLeagueCareer(league, membership.display_name),
        ...membership.state,
      }
    }
    return buildLeagueCareer(league, membership.display_name)
  }, [league, membership])

  const middleware = useMemo(
    () => (league ? buildLeagueFormatMiddleware(league) : null),
    [league],
  )

  if (loading) {
    return (
      <div className={cls.page + ' flex items-center justify-center'}>
        <motion.div
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.2, repeat: Infinity }}
          style={{ color: ink.muted, fontFamily: type_.serif, fontSize: 18 }}
        >
          Loading league…
        </motion.div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={cls.page + ' flex flex-col items-center justify-center px-6'}>
        <div
          className="max-w-md w-full rounded-2xl p-6"
          style={{
            background: surface.raised,
            border: '1px solid rgba(252,129,129,0.4)',
          }}
        >
          <div style={{ color: '#FC8181', fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>
            Could not open league
          </div>
          <div style={{ color: ink.body, fontSize: 14, lineHeight: 1.5, marginBottom: 16 }}>
            {error}
          </div>
          <button onClick={onExit} className={cls.ctaSecondary}>
            Back to leagues
          </button>
        </div>
      </div>
    )
  }

  if (!league || !membership || !initialState) return null

  // OSM model: a league in 'lobby' hasn't been started by its host yet, so
  // we never mount the trading engine (no ticking, no trading) — the lobby
  // screen holds until the host kicks off. Rows predating the status column
  // read as undefined → treated as 'live' so existing leagues keep working.
  if ((league.status || 'live') === 'lobby') {
    return (
      <LeagueLobby
        league={league}
        membership={membership}
        onExit={onExit}
        onStarted={() => setReloadKey(k => k + 1)}
      />
    )
  }

  return (
    <StoreProvider initial={initialState} middleware={middleware}>
      <LeagueGameInner league={league} membership={membership} onExit={onExit} />
    </StoreProvider>
  )
}
