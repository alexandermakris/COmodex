import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { StoreProvider, useStore, newCareer, newCareerWithSeed, loadSlot, persist, listSlots } from './state/store.jsx'
import { hasProfile, loadProfile, saveProfile } from './state/playerProfile.js'
import { pingStreak } from './utils/dailyStreak.js'
import { installErrorReporter, track } from './utils/analytics.js'

// Meta F20 — wire global error reporter once.
installErrorReporter()
import { useAuth } from './state/authContext.jsx'
import { CITIES, CITY_ORDER } from './data/cities.js'
import { eventsFiringOn } from './state/calendar.js'
import { evaluateAchievements } from './engine/achievements.js'
import { maybeProduceSocietyArticle } from './engine/societyPage.js'
// Career bible Feature 8 — scripted "where were you when" moments.
import { pickWhereWereYouMoment } from './data/whereWereYouMoments.js'
import { pickHighlightTrade } from './components/TradeReplay.jsx'
import LoadingScreen from './components/LoadingScreen.jsx'
import PWAUpdateBanner from './components/PWAUpdateBanner.jsx'
import TradeCloseFlash from './components/TradeCloseFlash.jsx'
import BottomNav from './components/BottomNav.jsx'
import TopBar from './components/TopBar.jsx'

// Lazy-loaded route components — split into separate chunks for faster initial load
const MainMenu = lazy(() => import('./components/MainMenu.jsx'))
const Onboarding = lazy(() => import('./components/Onboarding.jsx'))
// LeaguesMode + CompetitionsMode were deleted in Online Phase 6-8 cleanup.
// Their functionality now lives in src/modes/leagues/OnlineCompetitiveMode.jsx.
const RunSetup = lazy(() => import('./components/RunSetup.jsx'))
const RunSummary = lazy(() => import('./components/RunSummary.jsx'))
// Online Competitive Mode — hosts both Leagues and Competitions.
const OnlineCompetitiveMode = lazy(() => import('./modes/leagues/OnlineCompetitiveMode.jsx'))
// Competitions — open short-form themed contests. Top-level mode (BACKLOG 7).
const CompetitionsMode = lazy(() => import('./modes/competitions/CompetitionsMode.jsx'))
const PlayerProfileSetup = lazy(() => import('./components/PlayerProfileSetup.jsx'))
const CareerHub = lazy(() => import('./components/CareerHub.jsx'))
const DailyLoop = lazy(() => import('./components/DailyLoop.jsx'))
const RoutineDay = lazy(() => import('./components/RoutineDay.jsx'))
const StandardBriefing = lazy(() => import('./components/StandardBriefing.jsx'))
const KeyEventOpening = lazy(() => import('./components/KeyEventOpening.jsx'))
const TradeThesisExecution = lazy(() => import('./components/TradeThesisExecution.jsx'))
const LiveMarketReaction = lazy(() => import('./components/LiveMarketReaction.jsx'))
const EventResult = lazy(() => import('./components/EventResult.jsx'))
const AnnualReview = lazy(() => import('./components/AnnualReview.jsx'))
const MarketsHub = lazy(() => import('./components/MarketsHub.jsx'))
const RecordHub = lazy(() => import('./components/RecordHub.jsx'))
const Journal = lazy(() => import('./components/Journal.jsx'))
const CommodTimes = lazy(() => import('./components/CommodTimes.jsx'))
const RetirementScreen = lazy(() => import('./components/RetirementScreen.jsx'))
const IntelDashboard = lazy(() => import('./components/IntelDashboard.jsx'))
const HistoricalScenarioScreen = lazy(() => import('./components/HistoricalScenarioScreen.jsx'))
// Career navigation hubs — each hosts several former top-level routes as tabs.
// Old route keys are preserved by routing them into the owning hub (below).
const WeeklyHub = lazy(() => import('./components/WeeklyHub.jsx'))
const MeHub = lazy(() => import('./components/MeHub.jsx'))
const CareerPathHub = lazy(() => import('./components/CareerPathHub.jsx'))
const WorldHub = lazy(() => import('./components/WorldHub.jsx'))
const GuideHub = lazy(() => import('./components/GuideHub.jsx'))
const BankruptcyScreen = lazy(() => import('./components/BankruptcyScreen.jsx'))
const PromotionCeremony = lazy(() => import('./components/PromotionCeremony.jsx'))
const ShareableMoment = lazy(() => import('./components/ShareableMoment.jsx'))
const WhileYouWereAway = lazy(() => import('./components/WhileYouWereAway.jsx'))
const AuthScreen = lazy(() => import('./components/auth/AuthScreen.jsx'))
// Career bible Feature 1 — 90-Second First Trade. Modal that asks for the
// player's real name after the first trade closes (default name was "Trader").
const FirstTimeNameModal = lazy(() => import('./components/FirstTimeNameModal.jsx'))
// BACKLOG item 10 — on-rails guided tour overlay for demo careers.
const DemoTour = lazy(() => import('./components/DemoTour.jsx'))
const TradeReplay = lazy(() => import('./components/TradeReplay.jsx'))
// Career bible Feature 3 (toast form) — MD live reactions on trade close.
const MDLiveToast = lazy(() => import('./components/MDLiveToast.jsx'))
const TraderProfilePage = lazy(() => import('./components/TraderProfilePage.jsx'))
const OnboardingArc = lazy(() => import('./components/OnboardingArc.jsx'))
const EmailPreviews = lazy(() => import('./components/EmailPreviews.jsx'))
const ComodexWrapped = lazy(() => import('./components/ComodexWrapped.jsx'))
const WeeklyRecapCard = lazy(() => import('./components/WeeklyRecapCard.jsx'))
const SocietyDashboard = lazy(() => import('./components/SocietyDashboard.jsx'))
const HallOfFamePage = lazy(() => import('./components/HallOfFamePage.jsx'))

// Minimal loading shell shown while the initial Supabase session resolves.
// Avoids flashing the auth screen for users who already have a session.
function AuthLoadingShell() {
  return (
    <div className="min-h-screen bg-[#050B13] flex flex-col items-center justify-center">
      <div
        className="text-[36px] font-semibold text-[#EEB765] tracking-tight"
        style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
      >
        COmodex
      </div>
      <div className="mt-2 text-[10px] tracking-[0.32em] uppercase text-[#565A60] font-mono">
        Connecting
      </div>
    </div>
  )
}

class AppErrorBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null } }
  static getDerivedStateFromError(err) { return { err } }
  render() {
    if (this.state.err) return (
      <div className="min-h-screen bg-bg-primary flex flex-col items-center justify-center gap-4 p-8 text-center">
        <div className="text-4xl">⚠️</div>
        <div className="text-h font-semibold">Something went wrong</div>
        <div className="mono text-micro text-loss max-w-xl">{String(this.state.err?.message || this.state.err)}</div>
        <button className="btn-primary mt-2" onClick={() => { this.setState({ err: null }); window.location.reload() }}>
          Reload game
        </button>
      </div>
    )
    return this.props.children
  }
}

// Dev-only preview harness (?preview=<key>) — renders components in isolation
// without auth. The static DEV check lets Vite drop this from prod builds.
// Lives in App() (no hooks) so AppInner's hook order stays unconditional.
const PreviewHarness = import.meta.env.DEV
  ? lazy(() => import('./dev/PreviewHarness.jsx'))
  : null

export default function App() {
  if (import.meta.env.DEV && PreviewHarness &&
      new URLSearchParams(window.location.search).has('preview')) {
    return (
      <AppErrorBoundary>
        <Suspense fallback={null}>
          <PreviewHarness />
        </Suspense>
      </AppErrorBoundary>
    )
  }
  return (
    <AppErrorBoundary>
      <AppInner />
    </AppErrorBoundary>
  )
}

function AppInner() {
  // Auth gate: every user must be signed in before entering the app.
  // Magic link is primary; password is offered as a fallback on the same screen.
  const auth = useAuth()
  // Guest/booth demo: ?demo=1 bypasses the auth wall entirely so a booth
  // visitor can reach the guided tour without an account or email round-trip.
  // Safe because the AuthedApp render path (store, career, Game) never reads
  // the Supabase session — store.jsx has no authContext import.
  // Captured ONCE via lazy useState init, not recomputed every render: once
  // AuthedApp mounts it strips `?demo=1` from the URL (so a refresh doesn't
  // re-trigger the demo), and a live re-read here would then flip this back
  // to false on the next render — swapping back to AuthScreen and unmounting
  // AuthedApp mid-demo, destroying the career it just built.
  const [demoMode] = useState(() => {
    try { return new URLSearchParams(window.location.search).get('demo') === '1' }
    catch { return false }
  })
  // Dev-only bypass while the reference redesign is in progress: skip the
  // auth wall in `npm run dev` so every screen is directly reachable.
  // Production builds are unaffected (import.meta.env.DEV is compiled out),
  // and `?auth=1` restores the wall in dev when the login screen itself is
  // being worked on. Safe for the same reason as demoMode above: the
  // AuthedApp render path never reads the Supabase session.
  const devBypass = import.meta.env.DEV && (() => {
    try { return new URLSearchParams(window.location.search).get('auth') !== '1' }
    catch { return true }
  })()
  const skipAuth = demoMode || devBypass
  if (auth.loading && !skipAuth) return <AuthLoadingShell />
  if (!auth.session && !skipAuth) return (
    <Suspense fallback={<AuthLoadingShell />}>
      <AuthScreen />
    </Suspense>
  )

  return <AuthedApp />
}

// Career Feature 1 — 90-Second First Trade.
// A user is "brand new" when they have no profile AND no saved careers.
// For these users we skip profile-setup and the main menu entirely and
// drop them into a default Career so their first interaction is a chart,
// not a form. They'll be asked to name themselves AFTER the first trade
// closes (via FirstTimeNameModal). Era/archetype/city customization is
// deferred to a day-3 upgrade screen (separate future feature).
function isBrandNewUser() {
  try {
    return !hasProfile() && listSlots().every((s) => !s)
  } catch {
    return false
  }
}

function makeFirstTimeCareer() {
  // Sensible defaults that survive until the player chooses for real.
  // Slot 0 because it's the first career; if the user already has slots
  // populated we wouldn't be here (isBrandNewUser would be false).
  const c = newCareer({
    name: 'Trader',          // placeholder; FirstTimeNameModal will replace
    identity: 'disciplined',
    slot: 0,
    seedId: 'baseline',
  })
  // Stamp the profile too so cross-mode chips don't render "Trader" forever
  // if the player closes the tab before the name modal fires.
  try {
    saveProfile({ name: 'Trader' })
  } catch {}
  persist(c)
  return c
}

function AuthedApp() {
  // Top-level routing: profile-setup | menu | onboarding | run-setup | game | leagues | away
  // Brand-new players bypass profile-setup + menu entirely (Feature 1).
  // Returning players with a profile go straight to the menu.
  const [profile, setProfile] = useState(() => loadProfile())
  const [pendingSlot, setPendingSlot] = useState(null)
  // Route the game should open on when entered from a deep link (e.g. the
  // Career Hub's "View all objectives"). Cleared once Game has mounted.
  const [entryRoute, setEntryRoute] = useState(null)
  const [career, setCareer] = useState(() => {
    // If brand-new, mint a default career immediately so the game can
    // mount in 'game' view without another state hop.
    if (isBrandNewUser()) return makeFirstTimeCareer()
    return null
  })
  const [view, setView] = useState(() => {
    if (career) return 'game'              // brand-new: straight in
    if (hasProfile()) return 'menu'        // Home (MainMenu) is the anchor
    return 'profile-setup'
  })
  const [daysMissed, setDaysMissed] = useState(0)
  const [pendingCareer, setPendingCareer] = useState(null)
  const [prefilledInvite, setPrefilledInvite] = useState(null)
  const [pendingRunConfig, setPendingRunConfig] = useState(null)
  // Set when a surface (e.g. the historical-scenarios screen) deep-links into
  // a specific competition. null → the Competitions landing.
  const [pendingCompetitionId, setPendingCompetitionId] = useState(null)

  // Leave the current career and open Competitions, optionally on a specific
  // contest. The career auto-saves via its store slot before we navigate away.
  // Set when a player joins an open (league-backed) contest from
  // Competitions — Leagues then opens straight onto that league's desk.
  const [pendingLeagueId, setPendingLeagueId] = useState(null)

  const launchCompetition = (scenarioId = null) => {
    setCareer(null)
    setPendingCompetitionId(scenarioId)
    setView('competitions')
  }

  // Called by PlayerProfileSetup once the player completes the builder
  const finishProfileSetup = (newProfile) => {
    setProfile(newProfile)
    setView('menu')
  }

  // Detect ?join=... league invite URL on first load and route to the Leagues mode.
  // The Leagues mode surfaces the join screen when prefilledInvite is set.
  // First-time players go through profile setup before anything else.
  useEffect(() => {
    if (!hasProfile()) return
    try {
      const params = new URLSearchParams(window.location.search)
      // URL param first; fall back to the pre-auth stash written by
      // AuthScreen before the magic-link redirect stripped the query string.
      const join = params.get('join') || localStorage.getItem('commodex_pending_invite')
      if (join) {
        setPrefilledInvite(join)
        setView('online-competitive')
        // Clean the URL so refreshing doesn't re-trigger
        const url = new URL(window.location.href)
        url.searchParams.delete('join')
        window.history.replaceState({}, '', url.toString())
        // Consume the stash so it can't leak into a later unrelated session
        localStorage.removeItem('commodex_pending_invite')
      }
    } catch {}
  }, [])

  // Scripted filming run — ?demo=1 mints a fresh career flagged demoMode so
  // it never saves, and forces a day-7 promotion in the store (see START_DAY)
  // so the ceremony beat is guaranteed on a fixed camera take.
  const startDemo = () => {
    const c = newCareer({
      name: profile?.name || 'Trader',
      identity: 'disciplined',
      slot: null,
      seedId: 'baseline',
      demoMode: true,
    })
    setCareer(c)
    setView('game')
  }

  useEffect(() => {
    if (!hasProfile()) return
    try {
      const params = new URLSearchParams(window.location.search)
      if (params.get('demo') === '1') {
        startDemo()
        const url = new URL(window.location.href)
        url.searchParams.delete('demo')
        window.history.replaceState({}, '', url.toString())
      }
    } catch {}
  }, [])

  // Quick-start path: create a Career with sensible defaults and drop the
  // player straight into the game. No archetype picker, no onboarding form.
  // The trader's name comes from the profile. The era is rolled randomly.
  // For users who want to customise: see startNewCustom below.
  const startNew = (slot) => {
    const c = newCareer({
      name: profile?.name || 'Trader',
      identity: 'disciplined',
      slot,
      seedId: 'baseline',
    })
    persist(c)
    setCareer(c)
    setPendingSlot(slot)
    setView('game')
  }

  // Customised path: archetype / modifiers / city / era. Reached from the
  // "Customise run" link in CareerHub for advanced players.
  const startNewCustom = (slot) => {
    setPendingSlot(slot)
    setView('run-setup')
  }

  // Roguelite: RunSetup chose archetype/modifiers/city → onboarding for name/identity → finishOnboarding builds career
  const beginRun = (runConfig) => {
    setPendingRunConfig(runConfig)
    setView('onboarding')
  }

  const finishOnboarding = (data) => {
    // Merge run config (archetype, modifiers, city) into the onboarding payload
    const merged = { ...data, ...(pendingRunConfig || {}) }
    const c = merged.seedId && merged.seedId !== 'baseline' ? newCareerWithSeed(merged) : newCareer(merged)
    persist(c)
    setCareer(c)
    setPendingRunConfig(null)
    setView('game')
  }

  const loadCareer = (slot, route = null) => {
    const c = loadSlot(slot)
    if (c) {
      setEntryRoute(route)
      // Check how long they've been away before stamping a fresh timestamp
      const lastPlayed = c.lastPlayedTimestamp // may be undefined for old saves
      const now = Date.now()
      const missed = lastPlayed ? Math.floor((now - lastPlayed) / (1000 * 60 * 60 * 24)) : 0
      // Stamp the current timestamp so the next load will measure from now
      c.lastPlayedTimestamp = now
      if (missed >= 2) {
        setPendingSlot(slot)
        setPendingCareer(c)
        setDaysMissed(missed)
        setView('away')
      } else {
        setCareer(c)
        setView('game')
      }
    }
  }

  const exitToMenu = () => { setCareer(null); setView('menu') }

  // Dev-only deep link: ?goto=game loads the most recent save straight into
  // the desk, so design iteration doesn't require clicking through the
  // menu/hub each reload. Compiled out of production builds.
  useEffect(() => {
    if (!import.meta.env.DEV) return
    try {
      const p = new URLSearchParams(window.location.search)
      if (p.get('goto') === 'game') {
        const idx = listSlots().findIndex(Boolean)
        if (idx !== -1) loadCareer(idx)
      }
    } catch {}
  }, [])

  // Meta F20 — track view changes for analytics.
  useEffect(() => { track(`view.${view}`) }, [view])

  // Meta-3 daily streak ping. Fires on every mode-entry transition. The
  // helper is idempotent within a calendar day, so calling repeatedly is
  // safe — it only advances on the first call of a new local day.
  useEffect(() => {
    if (view === 'menu' || view === 'game' || view === 'online-competitive' || view === 'competitions') {
      const result = pingStreak()
      if (result.advanced) {
        // Lazy-import to avoid pulling sound module into the auth-only path.
        import('./utils/sound.js').then(m => m.sfx.streakUp())
      }
    }
  }, [view])

  if (view === 'profile') return (
    <Suspense fallback={<LoadingScreen />}>
      <TraderProfilePage profile={profile} onExit={() => setView('menu')} />
    </Suspense>
  )
  if (view === 'mail') return (
    <Suspense fallback={<LoadingScreen />}>
      <EmailPreviews profile={profile} onExit={() => setView('menu')} />
    </Suspense>
  )
  if (view === 'wrapped') return (
    <Suspense fallback={<LoadingScreen />}>
      <ComodexWrapped profile={profile} onClose={() => setView('menu')} />
    </Suspense>
  )
  if (view === 'recap') return (
    <Suspense fallback={<LoadingScreen />}>
      <WeeklyRecapCard profile={profile} onExit={() => setView('menu')} />
    </Suspense>
  )
  if (view === 'society') return (
    <Suspense fallback={<LoadingScreen />}>
      <SocietyDashboard onExit={() => setView('menu')} />
    </Suspense>
  )
  if (view === 'hall-of-fame') return (
    <Suspense fallback={<LoadingScreen />}>
      <HallOfFamePage onExit={() => setView('menu')} />
    </Suspense>
  )
  if (view === 'profile-setup') return (
    <Suspense fallback={<LoadingScreen />}>
      <PlayerProfileSetup onComplete={finishProfileSetup} />
    </Suspense>
  )
  if (view === 'menu') return (
    <Suspense fallback={<LoadingScreen />}>
      <MainMenu
        profile={profile}
        onEditProfile={() => setView('profile-setup')}
        onCareerHub={() => setView('career-hub')}
        onContinueCareer={loadCareer}
        onLeagues={() => setView('online-competitive')}
        onCompetitions={() => launchCompetition(null)}
        onProfile={() => setView('profile')}
        onMail={() => setView('mail')}
        onWrapped={() => setView('wrapped')}
        onRecap={() => setView('recap')}
        onSociety={() => setView('society')}
        onHallOfFame={() => setView('hall-of-fame')}
        onGuidedTour={startDemo}
      />
      {/* 7-day onboarding arc rides the home screen now that Daily Ritual
          is gone (Meta F2; previously mounted on the 'daily' view). */}
      <Suspense fallback={null}><OnboardingArc /></Suspense>
    </Suspense>
  )
  if (view === 'career-hub') return (
    <Suspense fallback={<LoadingScreen />}>
      <CareerHub
        profile={profile}
        onBack={exitToMenu}
        onNewCareer={startNew}
        onCustomCareer={startNewCustom}
        onLoadSlot={loadCareer}
        onMode={(m) => setView(m)}
        onMail={() => setView('mail')}
        onProfile={() => setView('profile')}
        // Leagues moved out of Career Hub into Online Competitive Mode.
        // CareerHub hides the door when onLeagues is undefined.
      />
    </Suspense>
  )
  if (view === 'run-setup') return (
    <Suspense fallback={<LoadingScreen />}>
      <RunSetup
        onBegin={beginRun}
        onBack={exitToMenu}
      />
    </Suspense>
  )
  if (view === 'onboarding') return (
    <Suspense fallback={<LoadingScreen />}>
      <Onboarding slot={pendingSlot} onComplete={finishOnboarding} />
    </Suspense>
  )
  // Legacy 'leagues' and 'competitions' routes were deleted in
  // Online Phase 6-8 cleanup. Anyone with a saved 'leagues' or
  // 'competitions' view state hits the catch-all `return null` and
  // a refresh sends them to the menu.
  if (view === 'online-competitive') return (
    <Suspense fallback={<LoadingScreen />}>
      <OnlineCompetitiveMode
        onExit={exitToMenu}
        initialPhase={prefilledInvite ? 'join' : 'landing'}
        initialInviteCode={prefilledInvite}
        initialLeagueId={pendingLeagueId}
      />
    </Suspense>
  )
  if (view === 'competitions') return (
    <Suspense fallback={<LoadingScreen />}>
      <CompetitionsMode
        onExit={() => { setPendingCompetitionId(null); exitToMenu() }}
        onOpenLeague={(leagueId) => { setPendingCompetitionId(null); setPendingLeagueId(leagueId); setView('online-competitive') }}
        initialScenarioId={pendingCompetitionId}
      />
    </Suspense>
  )
  if (view === 'away') return (
    <Suspense fallback={<LoadingScreen />}>
      <WhileYouWereAway
        daysMissed={daysMissed}
        state={pendingCareer}
        onDismiss={() => { setCareer(pendingCareer); setView('game') }}
      />
    </Suspense>
  )
  if (view === 'game' && career) return (
    <StoreProvider initial={career}>
      <Game initialRoute={entryRoute} onExit={exitToMenu} onHub={() => { setCareer(null); setView('career-hub') }} onMode={(m) => { setCareer(null); setView(m) }} />
      {/* Career Feature 1: name-capture after the player's first trade closes.
          Self-gates via state.firstTradeNamed / state.closedTrades.length, so
          mounting it on every game render is safe — it stays hidden for
          returning players. */}
      <Suspense fallback={null}>
        <FirstTimeNameModal />
      </Suspense>
      <Suspense fallback={null}>
        <DemoTour onExit={exitToMenu} />
      </Suspense>
    </StoreProvider>
  )
  // Unknown or stale view (e.g. a route name removed in a refactor) — never
  // strand the player on a blank page.
  return (
    <div className="min-h-screen bg-[#050B13] flex flex-col items-center justify-center gap-4">
      <div className="text-[#85858A] text-sm font-mono uppercase tracking-widest">That screen no longer exists.</div>
      <button
        onClick={exitToMenu}
        className="px-6 py-3 rounded-lg bg-[#EEB765] text-[#050B13] font-semibold hover:bg-[#d4b860] transition-colors min-h-[44px]"
      >
        Back to the desk
      </button>
    </div>
  )
}

// Route keys owned by each tabbed hub. The hub key itself plus every legacy
// sub-route it now hosts — so old deep-links (setRoute('skills'), etc.) still
// resolve, opening the hub on the matching tab.
const WEEKLY_ROUTES = ['weekly', 'reports', 'focus', 'md', 'mentor', 'classroom']
const ME_ROUTES = ['me', 'skills', 'mastery', 'psychology', 'objectives', 'achievements',
  'apply', 'archive', 'timeline', 'benchmark', 'correlations', 'heatmap', 'career-card', 'annual-letter']
const WORLD_ROUTES = ['map', 'city']
const GUIDE_ROUTES = ['guide', 'glossary']

// Matches Tailwind's default `lg` breakpoint, used throughout the game
// chrome (TopBar is `hidden lg:block`, BottomNav takes over below it).
const DESKTOP_QUERY = '(min-width: 1024px)'
function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(DESKTOP_QUERY).matches : true)
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY)
    const onChange = () => setIsDesktop(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return isDesktop
}

function Game({ onExit, onHub, onMode, initialRoute = null }) {
  const { state, dispatch } = useStore()
  const isDesktop = useIsDesktop()
  const [route, setRouteRaw] = useState(initialRoute || 'day')
  // Re-clicking the active nav item should reset that route's inner state
  // (e.g. Markets hub deep views) — bump an epoch so the route remounts.
  const [navEpoch, setNavEpoch] = useState(0)
  const setRoute = (r) => { setRouteRaw(r); setNavEpoch(e => e + 1) }
  // References 02–03: each day opens on the Routine Day landing, then the
  // Standard Briefing, then the full desk loop. Skipped for scripted demo
  // runs (the guided tour targets the day loop directly). Re-arms whenever
  // the day advances — except dayStage itself lives only in this component's
  // state, so a page reload would otherwise always rewind to 'landing' even
  // when today's event decision was already made and persisted; jump
  // straight to 'loop' in that case rather than replaying the ticket (which,
  // with a free position slot, could re-open a duplicate position).
  const stageFor = (s) => {
    if (s.demoMode) return 'loop'
    if (s.eventDecisionMadeDay === s.dayIndex) return 'loop'
    return 'landing'
  }
  const [dayStage, setDayStage] = useState(() => stageFor(state))
  useEffect(() => { setDayStage(stageFor(state)) }, [state.dayIndex])
  // Reference 04: scheduled-event days open on Key Event Opening instead
  // of Routine Day. Also covers CITY_EVENTS (DailyLoop's event phase fires
  // both pools via scheduledEventsForToday) — probing SCHEDULED_EVENTS
  // alone missed city-scheduled event days entirely.
  const eventDay = useMemo(() => {
    try { return eventsFiringOn(state, state.dayIndex).length > 0 } catch { return false }
  }, [state.dayIndex])
  // Reference 07: the morning after an event day opens on the Event Result
  // debrief before the normal landing.
  const eventYesterday = useMemo(() => {
    try { return eventsFiringOn(state, state.dayIndex - 1).length > 0 } catch { return false }
  }, [state.dayIndex])
  const [resultSeen, setResultSeen] = useState(false)
  useEffect(() => { setResultSeen(false) }, [state.dayIndex])
  // Reference 15: a pending F9 annual review owns the day route.
  const annualPending = !!state.annualReviewPending
  const [shareableTrade, setShareableTrade] = useState(null)
  // Session highlight: tracked from the moment the player entered this run.
  const sessionStartTradeCount = useRef((state.closedTrades || []).length)
  const [exitReplay, setExitReplay] = useState(null)

  // Intercept the exit button so we can show a Trade Replay of the
  // session's biggest closed trade before navigating away.
  const handleExit = () => {
    const highlight = pickHighlightTrade(state.closedTrades, sessionStartTradeCount.current)
    if (highlight && Math.abs(highlight.pnl || 0) >= 500) {
      setExitReplay(highlight)
    } else {
      onExit()
    }
  }

  // Promotions fire from the cohort gate only (engine/cohortPromotion.js,
  // checked in the START_DAY reducer) — that's the system with a real tenure
  // requirement. A second stat-threshold trigger used to live here; it wrote
  // a differently-shaped pendingPromotion object than PromotionScreen reads,
  // could fire with zero tenure, and could skip multiple ranks in one jump.
  // Removed rather than fixed — one promotion trigger, not two disagreeing ones.

  // Achievement evaluation — runs after trades close, days pass, rank changes, or streak updates.
  useEffect(() => {
    const toUnlock = evaluateAchievements(state)
    toUnlock.forEach(id => dispatch({ type: 'UNLOCK_ACHIEVEMENT', id }))
  }, [state.closedTrades?.length, state.daysPlayed, state.rank, state.streakData?.current, state.commodityMastery])

  // Career bible Feature 8 — Where Were You When moments. Check each
  // state change for an eligible scripted moment; if one fires and no
  // other moment is already queued, stage it.
  useEffect(() => {
    if (state.pendingWhereWereYou) return  // already showing one
    const moment = pickWhereWereYouMoment(state)
    if (moment) {
      dispatch({ type: 'QUEUE_WHERE_WERE_YOU', id: moment.id })
    }
  }, [state.daysPlayed, state.rank, state.peakEquity, state.cash, state.personalBests?.biggestWin, state.personalBests?.biggestLoss, state.lastBloombergMomentDay])

  // Career bible Feature 14 — Annual Gala. Fires every 250 trading days
  // since the last gala. Self-clears via MARK_GALA_SEEN.
  useEffect(() => {
    const lastGala = state.lastGalaDay || 0
    const daysSince = (state.dayIndex || 0) - lastGala
    if (daysSince >= 250 && !state.pendingGala && (state.daysPlayed || 0) >= 250) {
      dispatch({ type: 'QUEUE_GALA' })
    }
  }, [state.dayIndex])

  // Society Page — detect milestone-worthy moments and surface them in CommodTimes.
  const prevStateRef = useRef(null)
  useEffect(() => {
    const prev = prevStateRef.current
    if (prev) {
      const produced = maybeProduceSocietyArticle(state, prev)
      if (produced) {
        dispatch({ type: 'ADD_SOCIETY_ARTICLE', article: produced.article, logKey: produced.logKey })
      }
    }
    prevStateRef.current = state
  }, [state.dayIndex, state.closedTrades?.length, state.rank, state.retired, state.personalBests?.currentWinStreak])

  // Retirement ceremony — triggered by RETIRE_REQUEST (player-initiated)
  useEffect(() => {
    if (state.retired) onExit()
  }, [state.retired])

  // ShareableMoment — watch for exceptional closed trades
  useEffect(() => {
    const lastTrade = state.closedTrades?.[state.closedTrades.length - 1]
    if (!lastTrade) return
    const pnl = lastTrade.pnl || 0
    if (pnl > 300 && !shareableTrade) {
      setShareableTrade(lastTrade)
    }
  }, [state.closedTrades?.length])

  if (state.retirementRequested) return (
    <Suspense fallback={<LoadingScreen />}>
      <RetirementScreen />
    </Suspense>
  )

  if (state.pendingPromotion && !state.promotionPending) return (
    <Suspense fallback={<LoadingScreen />}>
      <PromotionCeremony
        promotion={state.pendingPromotion}
        onComplete={() => dispatch({
          type: 'CONFIRM_PROMOTION',
          rank: state.pendingPromotion.id,
          rankLabel: state.pendingPromotion.label,
          cityId: state.pendingPromotion.cityId,
        })}
      />
    </Suspense>
  )

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary flex flex-col pb-16 lg:pb-0">
      <PWAUpdateBanner />
      <TopBar onNav={setRoute} current={route} onExit={handleExit} onHub={onHub} onMode={onMode} />
      <Suspense fallback={<LoadingScreen />}>
        {/* F9 annual review takes over the whole day route (15 in the
            reference series) — the year-end screen greets the trader
            before any day-stage screen. */}
        {route === 'day' && annualPending && <AnnualReview onNav={setRoute} />}
        {/* The day-stage screens are fixed 1448px pixel-exact reference
            canvases with no responsive layout — sub-lg viewports skip
            straight to DailyLoop (itself fully responsive, and already
            self-sufficient: it resolves scheduled/city events through its
            own event phase independent of this presentational stage
            flow), matching how the day route worked before this flow
            existed rather than stranding mobile players off-viewport. */}
        {route === 'day' && !annualPending && isDesktop && dayStage === 'landing' && eventYesterday && !resultSeen && (
          <EventResult onContinue={() => setResultSeen(true)} onNav={setRoute} />)}
        {route === 'day' && !annualPending && isDesktop && dayStage === 'landing' && (!eventYesterday || resultSeen) && (eventDay
          ? <KeyEventOpening onContinue={() => setDayStage('brief')} onNav={setRoute} />
          : <RoutineDay onContinue={() => setDayStage('brief')} onNav={setRoute} />)}
        {route === 'day' && !annualPending && isDesktop && dayStage === 'brief' && (
          <StandardBriefing onContinue={() => setDayStage(eventDay ? 'decision' : 'loop')} onNav={setRoute} />)}
        {route === 'day' && !annualPending && isDesktop && dayStage === 'decision' && (
          <TradeThesisExecution onDone={() => { dispatch({ type: 'MARK_EVENT_DECISION' }); setDayStage('reaction') }} />)}
        {route === 'day' && !annualPending && isDesktop && dayStage === 'reaction' && (
          <LiveMarketReaction onDone={() => setDayStage('loop')} />)}
        {route === 'day' && !annualPending && (!isDesktop || dayStage === 'loop') && <DailyLoop />}
        {route === 'markets' && <MarketsHub key={navEpoch} onNav={setRoute} />}
        {route === 'intel' && <IntelDashboard fullPage />}
        {route === 'stats' && <RecordHub key={navEpoch} onNav={setRoute} />}
        {route === 'trade-archive' && <RecordHub key={navEpoch} view0="archive" onNav={setRoute} />}
        {route === 'historical' && <HistoricalScenarioScreen />}
        {route === 'journal' && <Journal />}
        {route === 'times' && <CommodTimes onClose={() => setRoute('day')} />}

        {/* Tabbed hubs — old route keys route into the owning hub's tab. */}
        {WEEKLY_ROUTES.includes(route) && <WeeklyHub route={route} />}
        {route === 'me' && <CareerPathHub key={navEpoch} onNav={setRoute} onExit={() => setRoute('day')} />}
        {route === 'people' && <CareerPathHub key={navEpoch} view0="people" onNav={setRoute} onExit={() => setRoute('day')} />}
        {ME_ROUTES.includes(route) && route !== 'me' && <MeHub route={route} onExit={() => setRoute('day')} onNav={setRoute} />}
        {WORLD_ROUTES.includes(route) && <WorldHub route={route} />}
        {GUIDE_ROUTES.includes(route) && <GuideHub route={route} />}

        {state.bankrupt && <BankruptcyScreen onContinue={() => {}} onRestart={onExit} />}
      </Suspense>
      <div className="px-3 pb-20 lg:pb-3 text-right">
        <button onClick={handleExit} className="text-micro text-text-secondary hover:text-gold">← Main menu (auto-saved)</button>
      </div>
      {exitReplay && (
        <Suspense fallback={null}>
          <TradeReplay
            trade={exitReplay}
            playerName={state.name || state.playerName || 'Trader'}
            history={state.history?.priceHistory?.[exitReplay.commodityId] || []}
            onDismiss={() => { setExitReplay(null); onExit() }}
          />
        </Suspense>
      )}
      <TradeCloseFlash />
      {/* Career bible Feature 3 (toast form) — MD reacts to every trade close.
          Auto-dismisses after 6s. Lives in the same StoreProvider so it
          reads the same state. */}
      <Suspense fallback={null}>
        <MDLiveToast />
      </Suspense>
      <BottomNav current={route} onNav={setRoute} onExit={handleExit} />
      {shareableTrade && (
        <Suspense fallback={null}>
          <ShareableMoment
            trade={shareableTrade}
            playerName={state.playerName || 'Trader'}
            rank={state.rank}
            onDismiss={() => setShareableTrade(null)}
          />
        </Suspense>
      )}
      {/* Roguelite: when the run ends (bankrupt/fired/retired), show the cinematic RunSummary overlay */}
      {(state.runEnded || state.runState?.runEnded) && (
        <Suspense fallback={null}>
          <RunSummary
            state={state}
            onNewRun={onExit}     /* exits to menu; user picks "New Career" → RunSetup */
            onMenu={onExit}
          />
        </Suspense>
      )}
    </div>
  )
}
