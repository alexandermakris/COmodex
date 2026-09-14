import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { StoreProvider, useStore, newCareer, newCareerWithSeed, loadSlot, persist, listSlots,
  scheduledEventsForToday, rollShock, getPersistError, clearPersistError } from './state/store.jsx'
import { setSaveScope } from './state/saveScope.js'
import { hasProfile, loadProfile, saveProfile } from './state/playerProfile.js'
import { unlockAccountAchievement } from './state/accountRecords.js'
import { pingStreak } from './utils/dailyStreak.js'
import { installErrorReporter, track } from './utils/analytics.js'

// Meta F20 — wire global error reporter once.
installErrorReporter()
import { useAuth } from './state/authContext.jsx'
import { CITIES, CITY_ORDER } from './data/cities.js'
import { deskLabelForFirm, firmById } from './data/firms.js'
import { scoreAssessment, rollOffers } from './engine/recruitment.js'
import { eventsFiringOn } from './state/calendar.js'
import { classifyDay } from './engine/advance.js'
import { mulberry32 } from './engine/prng.js'
import { evaluateAchievements } from './engine/achievements.js'
import { maybeProduceSocietyArticle } from './engine/societyPage.js'
// Career bible Feature 8 — scripted "where were you when" moments.
import { pickHighlightTrade } from './components/TradeReplay.jsx'
import LoadingScreen from './components/LoadingScreen.jsx'
import PWAUpdateBanner from './components/PWAUpdateBanner.jsx'
import TradeCloseFlash from './components/TradeCloseFlash.jsx'
import SettingsOverlay, { applyPrefs } from './components/SettingsOverlay.jsx'
import FixedCanvas from './components/shared/FixedCanvas.jsx'

// A chunk load fails for one boring, common reason: the app was redeployed
// while this tab was open, so the hashed file this build asks for is no longer
// on the server. Retry once — that clears a transient network failure — and if
// it still fails, RouteBoundary below catches it and offers a reload, which
// fetches a fresh index.html and the new manifest with it. Without this a
// single failed chunk unmounted the entire career through the app-level
// boundary; the globe and the city map (the two heaviest chunks) were the ones
// that hit it.
function lazyRoute(loader) {
  return lazy(() => loader().catch(() => loader()))
}

// Lazy-loaded route components — split into separate chunks for faster initial load
const MainMenu = lazyRoute(() => import('./components/MainMenu.jsx'))
const CreateTrader = lazyRoute(() => import('./components/CreateTrader.jsx'))
const CareerShell = lazyRoute(() => import('./components/career/CareerShell.jsx'))
const DeskHub = lazyRoute(() => import('./components/career/DeskHub.jsx'))
const StopCard = lazyRoute(() => import('./components/career/StopCard.jsx'))
const InboxPage = lazyRoute(() => import('./components/career/InboxPage.jsx'))
const MarketsPage = lazyRoute(() => import('./components/career/MarketsPage.jsx'))
const OfficePage = lazyRoute(() => import('./components/career/OfficePage.jsx'))
const CompliancePage = lazyRoute(() => import('./components/career/CompliancePage.jsx'))
const BookPage = lazyRoute(() => import('./components/career/BookPage.jsx'))
const CareerPage = lazyRoute(() => import('./components/career/CareerPage.jsx'))
const CalendarPage = lazyRoute(() => import('./components/career/CalendarPage.jsx'))
const ObjectivesPage = lazyRoute(() => import('./components/career/ObjectivesPage.jsx'))
const TradingTerminal = lazyRoute(() => import('./components/career/TradingTerminal.jsx'))
const RunSummary = lazyRoute(() => import('./components/RunSummary.jsx'))
const PlayerProfileSetup = lazyRoute(() => import('./components/PlayerProfileSetup.jsx'))
const CareerHub = lazyRoute(() => import('./components/CareerHub.jsx'))
const AnnualReview = lazyRoute(() => import('./components/AnnualReview.jsx'))
const CommodTimes = lazyRoute(() => import('./components/CommodTimes.jsx'))
const IntelPage = lazyRoute(() => import('./components/career/IntelPage.jsx'))
const WorldView = lazyRoute(() => import('./components/career/WorldView.jsx'))
const CargoPage = lazyRoute(() => import('./components/career/CargoPage.jsx'))
const TenderPage = lazyRoute(() => import('./components/career/TenderPage.jsx'))
const TripPage = lazyRoute(() => import('./components/career/TripPage.jsx'))
const CityPage = lazyRoute(() => import('./components/career/CityPage.jsx'))
const MarketSession = lazyRoute(() => import('./components/career/MarketSession.jsx'))
const QuarterReview = lazyRoute(() => import('./components/career/QuarterReview.jsx'))
const CareerMarketPage = lazyRoute(() => import('./components/career/CareerMarketPage.jsx'))
const PromotionCeremony = lazyRoute(() => import('./components/PromotionCeremony.jsx'))
const CareerTransition = lazyRoute(() => import('./components/CareerTransition.jsx'))
const GraduateRecruitment = lazyRoute(() => import('./components/career/GraduateRecruitment.jsx'))
const RecruitmentAssessment = lazyRoute(() => import('./components/career/RecruitmentAssessment.jsx'))
const YourOffers = lazyRoute(() => import('./components/career/YourOffers.jsx'))
const ShareableMoment = lazyRoute(() => import('./components/ShareableMoment.jsx'))
const AuthScreen = lazyRoute(() => import('./components/auth/AuthScreen.jsx'))
// Career bible Feature 1 — 90-Second First Trade. Modal that asks for the
// player's real name after the first trade closes (default name was "Trader").
const FirstTimeNameModal = lazyRoute(() => import('./components/FirstTimeNameModal.jsx'))
const TradeReplay = lazyRoute(() => import('./components/TradeReplay.jsx'))
// Career bible Feature 3 (toast form) — MD live reactions on trade close.
const MDLiveToast = lazyRoute(() => import('./components/MDLiveToast.jsx'))

// Minimal loading shell shown while the initial Supabase session resolves.
// Avoids flashing the auth screen for users who already have a session.
function AuthLoadingShell() {
  return (
    <div className="min-h-screen bg-[#0A0908] flex flex-col items-center justify-center">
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

// Route-level boundary. The app had exactly one boundary, at the very top, so
// anything a route threw — most often a lazy chunk that failed to load —
// replaced the whole game with "Something went wrong" and a full reload was
// the only way out, taking the session with it. This catches it at the route
// instead: the shell, the store and the career in memory all survive, and the
// player can simply go back to the desk. Resets whenever the route changes, so
// one bad screen never becomes a permanently stuck app.
class RouteBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null } }
  static getDerivedStateFromError(err) { return { err } }
  componentDidUpdate(prev) {
    if (this.state.err && prev.resetKey !== this.props.resetKey) this.setState({ err: null })
  }
  render() {
    if (!this.state.err) return this.props.children
    const chunk = /dynamically imported module|Importing a module script failed|Failed to fetch/i
      .test(String(this.state.err?.message || ''))
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center">
        <div className="text-h font-semibold">
          {chunk ? 'This screen could not load' : 'This screen ran into a problem'}
        </div>
        <div className="text-body text-text-secondary max-w-md">
          {chunk
            ? 'That usually means the game was updated while this tab was open. Your career is safe — reload to pick up the new version, or go back to the desk.'
            : 'Your career is safe and still open. Go back to the desk and try again.'}
        </div>
        <div className="flex gap-3 mt-2">
          <button className="btn-primary" onClick={() => { this.setState({ err: null }); this.props.onHome?.() }}>
            Back to the desk
          </button>
          {chunk && (
            <button className="btn-secondary" onClick={() => window.location.reload()}>
              Reload
            </button>
          )}
        </div>
      </div>
    )
  }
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

export default function App() {
  return (
    <AppErrorBoundary>
      <AppInner />
    </AppErrorBoundary>
  )
}

function AppInner() {
  // One settings surface for the whole app. The career drawer and the main
  // menu both open this rather than each carrying their own sound toggle.
  const [settingsOpen, setSettingsOpen] = useState(false)
  useEffect(() => {
    applyPrefs()
    const open = () => setSettingsOpen(true)
    window.addEventListener('commodex:settings', open)
    return () => window.removeEventListener('commodex:settings', open)
  }, [])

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

  // Which account's local saves this session may see. Set synchronously here,
  // before AuthedApp renders, because AuthedApp reads localStorage in its very
  // first lazy useState initialisers (loadProfile / listSlots) — by then the
  // scope has to be right. Safe to call during render: it is idempotent and
  // returns early when the scope has not changed. `key` remounts the tree when
  // the account changes, so no previous account's profile or slot list can
  // survive in component state across a sign-in.
  const saveScope = skipAuth ? 'guest' : (auth.session?.user?.id || 'guest')
  setSaveScope(saveScope)

  return (
    <>
      <AuthedApp key={saveScope} />
      <SaveErrorBanner />
      <SettingsOverlay open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  )
}

// The save layer failing used to be a console warning and nothing else — the
// career kept playing and the player found out on their next reload, when it
// was already gone. Tell them while it still matters.
function SaveErrorBanner() {
  const [err, setErr] = useState(() => getPersistError())
  useEffect(() => {
    const onErr = (e) => setErr(e.detail || getPersistError())
    window.addEventListener('commodex:persist-error', onErr)
    return () => window.removeEventListener('commodex:persist-error', onErr)
  }, [])
  if (!err) return null
  return (
    <div role="alert" style={{ position: 'fixed', left: 16, right: 16, bottom: 16, zIndex: 120,
      maxWidth: 560, margin: '0 auto', padding: '14px 18px', background: '#1A1206',
      border: '1px solid #C2410C', borderRadius: 4, color: '#FDE7C7',
      font: '500 13.5px/1.55 Inter, system-ui, sans-serif', boxShadow: '0 8px 30px rgba(0,0,0,0.5)' }}>
      <b style={{ display: 'block', marginBottom: 4, color: '#FDBA74', letterSpacing: '0.08em',
        fontSize: 11, textTransform: 'uppercase' }}>
        {err.kind === 'quota' ? 'Career not saved' : err.kind === 'corrupt' ? 'Career unreadable' : 'Save problem'}
      </b>
      {err.message}
      <button onClick={() => { clearPersistError(); setErr(null) }}
        style={{ marginLeft: 10, background: 'transparent', border: 'none', color: '#FDBA74',
          cursor: 'pointer', textDecoration: 'underline', font: 'inherit' }}>
        Dismiss
      </button>
    </div>
  )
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
  // Top-level routing: profile-setup | menu | career-hub | create | game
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
  // Called by PlayerProfileSetup once the player completes the builder
  const finishProfileSetup = (newProfile) => {
    setProfile(newProfile)
    setView('menu')
  }

  // A new career opens on character creation: name, initials, nationality,
  // avatar. There is no archetype/modifier/scenario picker any more — the
  // world is seeded silently and the player learns it by trading it.
  const startNew = (slot) => {
    setPendingSlot(slot)
    setView('create')
  }

  // Graduate Recruitment pipeline state — all local, since no career exists
  // yet (newCareer() isn't called until ACCEPT OFFER). A fresh trader has no
  // invented background: no university, no CV, no prior experience — only
  // the identity from Create Trader and however they handle the assessment.
  const [pendingCharacter, setPendingCharacter] = useState(null)
  const [appliedFirmIds, setAppliedFirmIds] = useState([])
  const [recruitmentResults, setRecruitmentResults] = useState(null)
  const [acceptedFirmId, setAcceptedFirmId] = useState(null)

  // CONFIRM TRADER (Create Trader's Preview step) — the identity is locked
  // in, but the career itself doesn't exist yet. Hand off to recruitment.
  const finishCreateTrader = (character) => {
    setPendingCharacter(character)
    setView('transition-recruitment')
  }

  const submitApplications = (firmIds) => {
    setAppliedFirmIds(firmIds)
    setView('assessment')
  }

  const completeAssessment = (answers) => {
    const scores = scoreAssessment(answers)
    const seed = Math.floor(Math.random() * 2 ** 31)
    setRecruitmentResults(rollOffers(scores, appliedFirmIds, seed))
    setView('offers')
  }

  // ACCEPT OFFER — this is where the career actually begins: newCareer()
  // runs now, with the player's chosen firm driving city/desk/rank exactly
  // as the old auto-assigned flow did, just player-earned instead of
  // defaulted.
  const acceptOffer = (firmId) => {
    const firm = firmById(firmId)
    const character = pendingCharacter
    const slot = pendingSlot
    const c = newCareer({
      name: character.name,
      identity: 'disciplined',
      slot,
      seedId: 'baseline',
      firmId,
      cityId: firm?.city || character.cityId,
    })
    c.firstName = character.firstName ?? null
    c.surname = character.surname ?? null
    c.initials = character.initials
    c.nationality = character.nationality
    c.signature = character.signature ?? null
    c.appearance = character.appearance || null
    c.characterId = character.appearance?.characterId ?? null
    c.profileImage = character.appearance?.profileImage ?? null
    c.fullBodyImage = character.appearance?.fullBodyImage ?? null
    c.startingDesk = deskLabelForFirm(c.firmId) || null
    // Graduate Recruitment result, carried onto the career for the engine
    // to use later (promotion pacing, career-path display).
    c.graduateRole = firm?.graduateRole || null
    c.careerPath = firm?.careerPath || null
    c.estimatedMonthsToDesk = firm?.estimatedMonthsToDesk || null
    persist(c)
    setCareer(c)
    setAcceptedFirmId(firmId)
    setView('transition-hub')
  }

  const loadCareer = (slot, route = null) => {
    const c = loadSlot(slot)
    if (c) {
      setEntryRoute(route)
      // Check how long they've been away before stamping a fresh timestamp
      const now = Date.now()
      // Stamp the current timestamp so the next load will measure from now
      c.lastPlayedTimestamp = now
      setCareer(c)
      setView('game')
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
    if (view === 'menu' || view === 'game') {
      const result = pingStreak()
      if (result.advanced) {
        // Lazy-import to avoid pulling sound module into the auth-only path.
        import('./utils/sound.js').then(m => m.sfx.streakUp())
      }
    }
  }, [view])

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
        onSettings={() => window.dispatchEvent(new CustomEvent('commodex:settings'))}
      />
    </Suspense>
  )
  if (view === 'career-hub') return (
    <Suspense fallback={<LoadingScreen />}>
      <CareerHub
        profile={profile}
        onBack={exitToMenu}
        onNewCareer={startNew}
        onLoadSlot={loadCareer}
      />
    </Suspense>
  )
  if (view === 'create') return (
    <Suspense fallback={<LoadingScreen />}>
      <CreateTrader
        defaultName={profile?.name || ''}
        onBegin={finishCreateTrader}
        onBack={() => setView('career-hub')}
      />
    </Suspense>
  )
  // Graduate Recruitment pipeline — Confirm Trader -> Applications ->
  // Assessment -> Offers -> Accept Offer -> Desk Hub. No career/StoreProvider
  // exists yet; newCareer() only runs once an offer is accepted.
  if (view === 'transition-recruitment') return (
    <Suspense fallback={<LoadingScreen />}>
      <CareerTransition
        beats={[
          { headline: 'Your profile is complete.' },
          { eyebrow: 'CAREER BEGINS', headline: 'Graduate Recruitment', sub: 'Every desk starts the same way — you have to be chosen.' },
        ]}
        onComplete={() => setView('recruitment')}
      />
    </Suspense>
  )
  if (view === 'recruitment') return (
    <Suspense fallback={<LoadingScreen />}>
      <GraduateRecruitment initials={pendingCharacter?.initials || ''} onSubmit={submitApplications} />
    </Suspense>
  )
  if (view === 'assessment') return (
    <Suspense fallback={<LoadingScreen />}>
      <RecruitmentAssessment onComplete={completeAssessment} />
    </Suspense>
  )
  if (view === 'offers') return (
    <Suspense fallback={<LoadingScreen />}>
      <YourOffers initials={pendingCharacter?.initials || ''} results={recruitmentResults || []} onAccept={acceptOffer} />
    </Suspense>
  )
  if (view === 'transition-hub') return (
    <Suspense fallback={<LoadingScreen />}>
      <CareerTransition
        beats={[
          {
            eyebrow: 'WELCOME TO', headline: firmById(acceptedFirmId)?.name || '',
            sub: `${firmById(acceptedFirmId)?.graduateRole || ''} · ${CITIES[firmById(acceptedFirmId)?.city]?.name || ''}, ${CITIES[firmById(acceptedFirmId)?.city]?.country || ''}`,
          },
        ]}
        onComplete={() => setView('game')}
      />
    </Suspense>
  )
  if (view === 'game' && career) return (
    <StoreProvider initial={career}>
      <Game initialRoute={entryRoute} onExit={exitToMenu} />
      {/* Career Feature 1: name-capture after the player's first trade closes.
          Self-gates via state.firstTradeNamed / state.closedTrades.length, so
          mounting it on every game render is safe — it stays hidden for
          returning players. */}
      <Suspense fallback={null}>
        <FirstTimeNameModal />
      </Suspense>
    </StoreProvider>
  )
  // Unknown or stale view (e.g. a route name removed in a refactor) — never
  // strand the player on a blank page.
  return (
    <div className="min-h-screen bg-[#0A0908] flex flex-col items-center justify-center gap-4">
      <div className="text-[#85858A] text-sm font-mono uppercase tracking-widest">That screen no longer exists.</div>
      <button
        onClick={exitToMenu}
        className="px-6 py-3 rounded-lg bg-[#EEB765] text-[#0A0908] font-semibold hover:bg-[#d4b860] transition-colors min-h-[44px]"
      >
        Back to the desk
      </button>
    </div>
  )
}

function Game({ onExit, initialRoute = null }) {
  const { state, dispatch } = useStore()
  const [route, setRouteRaw] = useState(initialRoute || 'hub')
  // Re-clicking the active nav item should reset that route's inner state
  // (e.g. Markets hub deep views) — bump an epoch so the route remounts.
  const [navEpoch, setNavEpoch] = useState(0)
  const setRoute = (r) => { setRouteRaw(r); setNavEpoch(e => e + 1) }
  // Apply the day's scheduled events and shock roll — called by the DESK
  // hub's advance (simDay) at the moment the day steps. Idempotent: guarded
  // on eventsResolvedDay so a re-render or re-entry can't double-apply.
  const resolveTodaysEvents = () => {
    if (state.eventsResolvedDay === state.dayIndex) return
    try {
      const queue = [...scheduledEventsForToday(state)]
      const shock = rollShock(state)
      if (shock) queue.push(shock)
      for (const ev of queue) {
        // Seeded per event id, not just per day: several can resolve in one
        // day and each needs an independent stream.
        const idHash = [...(ev.id || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 0)
        const rng = mulberry32((state.seed + state.dayIndex * 71 + idHash) >>> 0)
        dispatch({ type: 'APPLY_EVENT', result: ev.apply(state, rng), source: ev.id })
        if (ev.once) dispatch({ type: 'CONSUME_EXTREME', id: ev.id })
      }
    } catch (err) {
      console.error('[App] event resolution error:', err)
    }
    dispatch({ type: 'MARK_EVENTS_RESOLVED' })
  }

  // MARKETS hub → screener handoff: which commodity the screener should
  // open on (null = the overview). Set by watchlist cards, cleared by the
  // FIND A MARKET door.
  const [marketFocus, setMarketFocus] = useState(null)
  const [marketSector, setMarketSector] = useState(null)

  // Settle one day in place: resolve today's events, step the market, start
  // the new day. The Advance runner below calls this on a timer.
  const simDay = () => {
    resolveTodaysEvents()
    dispatch({ type: 'STEP_MARKET' })
    dispatch({ type: 'START_DAY' })
  }

  // The Advance runner (engine/advance.js): sim days continuously until the
  // world produces something that concerns THIS player. No day cap — a quiet
  // month passes in one click. Stops:
  //   - arriving at a 'notable' day (relevant catalyst / big book move):
  //     stop BEFORE the day's events resolve, so the player can position
  //   - any 'action' day (annual review): blocks until resolved
  //   - an optional calendar target date
  //   - a screen-takeover state (promotion ceremony, retirement)
  // `startedDay` gating lets the player advance THROUGH the notable day
  // they're standing on — the click that starts the run is the "continue".
  const [advanceRun, setAdvanceRun] = useState(null) // { target: number|null, startedDay }
  const [stopCard, setStopCard] = useState(null)     // { tier, reasons, target }
  const [marketSession, setMarketSession] = useState(false) // M7 — the live window
  useEffect(() => {
    if (!advanceRun) return undefined
    if (state.pendingPromotion || state.retired) { setAdvanceRun(null); return undefined }
    const cls = classifyDay(state)
    const arrived = state.dayIndex > advanceRun.startedDay
    const reachedTarget = advanceRun.target != null && state.dayIndex >= advanceRun.target
    if (cls.tier === 'action' || (arrived && cls.tier === 'notable') || reachedTarget) {
      setAdvanceRun(null)
      if (cls.tier !== 'quiet') {
        setStopCard({ tier: cls.tier, reasons: cls.reasons,
          target: reachedTarget ? null : advanceRun.target })
        // M7 — the playtest log: which stops the world produced.
        dispatch({ type: 'LOG_PLAY', entry: { t: 'stop', tier: cls.tier,
          kinds: cls.reasons.map(r => r.kind) } })
      }
      return undefined
    }
    // Cadence: settle in at the strip's own sliding speed after a beat, so
    // the week strip animates the journey instead of trailing it.
    const elapsed = state.dayIndex - advanceRun.startedDay
    const t = setTimeout(simDay, elapsed < 3 ? 350 : 180)
    return () => clearTimeout(t)
  }, [advanceRun, state.dayIndex])  // eslint-disable-line react-hooks/exhaustive-deps

  // The DESK hub's ADVANCE tile. An 'action' day never starts a run — it
  // re-presents its card until the player resolves it through its own screen.
  // Clicking ADVANCE while a run is live is the brake: the run halts on the
  // day it has reached (the in-flight timeout is cancelled by the effect's
  // cleanup), quietly — no card, the player just steps off the train.
  const startAdvance = () => {
    if (advanceRun) {
      setAdvanceRun(null)
      return
    }
    const cls = classifyDay(state)
    if (cls.tier === 'action') {
      setStopCard({ tier: 'action', reasons: cls.reasons, target: null })
      return
    }
    setAdvanceRun({ target: null, startedDay: state.dayIndex })
  }

  // Reference 15: a pending F9 annual review owns the day route.
  const annualPending = !!state.annualReviewPending
  // With the day flow removed, 'day' without a pending review is a stale
  // destination — bounce it home.
  useEffect(() => {
    if (route === 'day' && !annualPending) setRouteRaw('hub')
  }, [route, annualPending])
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
    toUnlock.forEach(id => {
      dispatch({ type: 'UNLOCK_ACHIEVEMENT', id })
      // Careers contribute to the account. The per-save list stays as the
      // engine's dedupe key; this is the copy that outlives the career.
      unlockAccountAchievement(id, { careerName: state.name, day: state.dayIndex })
    })
  }, [state.closedTrades?.length, state.daysPlayed, state.rank, state.streakData?.current, state.commodityMastery])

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

  // ShareableMoment — watch for exceptional closed trades
  useEffect(() => {
    const lastTrade = state.closedTrades?.[state.closedTrades.length - 1]
    if (!lastTrade) return
    const pnl = lastTrade.pnl || 0
    if (pnl > 300 && !shareableTrade) {
      setShareableTrade(lastTrade)
    }
  }, [state.closedTrades?.length])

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
      <RouteBoundary resetKey={route} onHome={() => setRoute('hub')}>
      <Suspense fallback={<LoadingScreen />}>
        {/* The old brief→decision→reaction→result day flow is gone — the day
            advances in place on the DESK hub and trades open from Markets.
            Route 'day' now exists only for the annual-review takeover. */}
        {route === 'day' && annualPending && (
          <FixedCanvas height={800}><AnnualReview onNav={setRoute} /></FixedCanvas>)}
        {route === 'hub' && (
          <CareerShell active="hub" onNav={setRoute} onExit={handleExit}>
            <DeskHub onNav={setRoute} onAdvance={startAdvance}
              advancing={advanceRun != null} />
          </CareerShell>)}
        {route === 'office' && (
          <CareerShell active="office" onNav={setRoute} onExit={handleExit}>
            <OfficePage onNav={setRoute} />
          </CareerShell>)}
        {route === 'office-inbox' && (
          <CareerShell active="office" onNav={setRoute} onExit={handleExit}
            tabs={false} back={{ to: 'office', label: 'OFFICE' }}>
            <InboxPage onNav={setRoute} />
          </CareerShell>)}
        {route === 'office-compliance' && (
          <CareerShell active="office" onNav={setRoute} onExit={handleExit}
            tabs={false} back={{ to: 'office', label: 'OFFICE' }}>
            <CompliancePage onNav={setRoute} />
          </CareerShell>)}
        {route === 'markets' && (
          <CareerShell active="markets" onNav={setRoute} onExit={handleExit}>
            <MarketsPage onNav={setRoute}
              onOpenMarket={(id) => { setMarketFocus(id); setMarketSector(null); setRoute('market') }}
              onOpenSector={(g) => { setMarketFocus(null); setMarketSector(g); setRoute('market') }} />
          </CareerShell>)}
        {route === 'market' && (
          <CareerShell active="markets" onNav={setRoute} onExit={handleExit}
            tabs={false} back={{ to: 'markets', label: 'MARKETS' }}>
            <TradingTerminal key={(marketFocus || 'floor') + (marketSector || '')}
              commodityId={marketFocus} initialSector={marketSector} onNav={setRoute} />
          </CareerShell>)}
        {route === 'stats' && (
          <CareerShell active="hub" onNav={setRoute} onExit={handleExit}
            tabs={false} back={{ to: 'hub', label: 'DESK' }}>
            <BookPage onNav={setRoute} />
          </CareerShell>)}
        {route === 'times' && <CommodTimes onClose={() => setRoute('hub')} />}

        {route === 'calendar' && (
          <CareerShell active="me" onNav={setRoute} onExit={handleExit}
            tabs={false} back={{ to: 'me', label: 'CAREER' }}>
            <CalendarPage onNav={setRoute} advancing={advanceRun != null}
              onAdvanceTo={(d) => setAdvanceRun({ target: d, startedDay: state.dayIndex })} />
          </CareerShell>)}
        {route === 'me' && (
          <CareerShell active="me" onNav={setRoute} onExit={handleExit}>
            <CareerPage onNav={setRoute} />
          </CareerShell>)}
        {/* Objectives is its own room, in the handoff's Midnight Iris palette —
            it carries its own breadcrumb and Back link, so it renders outside
            the gold CareerShell rather than fighting it. */}
        {route === 'objectives' && <ObjectivesPage onNav={setRoute} />}
        {route === 'careers' && (
          <CareerShell active="office" onNav={setRoute} onExit={handleExit}
            tabs={false} back={{ to: 'office', label: 'OFFICE' }}>
            <CareerMarketPage onNav={setRoute} />
          </CareerShell>)}
        {/* GLOBAL INTEL, W1 layer stack: 'map' is the world (the globe, firm-
            view filtered); 'intel' is the deep board behind it. */}
        {route === 'map' && (
          <CareerShell active="markets" onNav={setRoute} onExit={handleExit}
            tabs={false} back={{ to: 'markets', label: 'MARKETS' }}>
            <WorldView onNav={setRoute} />
          </CareerShell>)}
        {route === 'intel' && (
          <CareerShell active="markets" onNav={setRoute} onExit={handleExit}
            tabs={false} back={{ to: 'map', label: 'WORLD' }}>
            <IntelPage onNav={setRoute} />
          </CareerShell>)}
        {/* M4 — the delegated cargo's own room. */}
        {route === 'cargo' && (
          <CareerShell active="hub" onNav={setRoute} onExit={handleExit}
            tabs={false} back={{ to: 'stats', label: 'BOOK' }}>
            <CargoPage onNav={setRoute} />
          </CareerShell>)}
        {/* M5 — the sealed bid's own room. */}
        {route === 'tender' && (
          <CareerShell active="hub" onNav={setRoute} onExit={handleExit}
            tabs={false} back={{ to: 'hub', label: 'DESK' }}>
            <TenderPage onNav={setRoute} />
          </CareerShell>)}
        {/* M6 — where the firm sends you. */}
        {route === 'trip' && (
          <CareerShell active="hub" onNav={setRoute} onExit={handleExit}
            tabs={false} back={{ to: 'hub', label: 'DESK' }}>
            <TripPage onNav={setRoute} />
          </CareerShell>)}
        {/* M7 — the review room; the check-in blocks Advance until sat. */}
        {route === 'quarter' && (
          <CareerShell active="me" onNav={setRoute} onExit={handleExit}
            tabs={false} back={{ to: 'hub', label: 'DESK' }}>
            <QuarterReview onNav={setRoute} />
          </CareerShell>)}
        {/* W2 — the street outside the office, and the cast. */}
        {route === 'city' && (
          <CareerShell active="office" onNav={setRoute} onExit={handleExit}
            tabs={false} back={{ to: 'office', label: 'OFFICE' }}>
            <CityPage onNav={setRoute} />
          </CareerShell>)}

      </Suspense>
      {/* The Advance runner's interruption — presented over whatever screen
          the player is on when time stops. */}
      {stopCard && (
        <Suspense fallback={null}>
          <StopCard tier={stopCard.tier} reasons={stopCard.reasons}
            onContinue={() => {
              const target = stopCard.target ?? null
              if (stopCard.reasons?.some(r => r.eventId === 'eia_weekly')) {
                dispatch({ type: 'LOG_PLAY', entry: { t: 'sim-print' } })
              }
              setStopCard(null)
              setAdvanceRun({ target, startedDay: state.dayIndex })
            }}
            onDismiss={() => setStopCard(null)}
            onRoute={(r) => { setStopCard(null); setRoute(r) }}
            onOpenMarket={(id) => {
              setStopCard(null); setMarketFocus(id); setMarketSector(null); setRoute('market')
            }}
            onPlaySession={() => {
              dispatch({ type: 'LOG_PLAY', entry: { t: 'play-print' } })
              setStopCard(null)
              setMarketSession(true)
            }} />
        </Suspense>
      )}
      {/* M7 — the live Market Window: a lens on the day; the day itself
          steps exactly once, when the window closes. */}
      {marketSession && (
        <Suspense fallback={null}>
          <MarketSession onFinish={() => { setMarketSession(false); simDay() }} />
        </Suspense>
      )}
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
      </RouteBoundary>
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
            onNewRun={onExit}     /* exits to menu; user picks "New Career" */
            onMenu={onExit}
          />
        </Suspense>
      )}
    </div>
  )
}
