/**
 * LeaguesMode.jsx — Season-long Leagues mode (calendar-year locked).
 *
 * All players experience the SAME market simulation on the SAME real dates.
 * The season seed is derived from the current calendar year, so every player
 * who starts in 2025 sees the same price history. Day progression is locked
 * to real time: you can only advance as many days as have elapsed since Jan 1.
 *
 * Private leagues (LeagueHub / LeagueLeaderboard) are a leaderboard lens on
 * top of this same season — joining one doesn't change the simulation, only
 * who you compare yourself against.
 */

import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  StoreProvider,
  useStore,
  totalEquity,
} from '../../state/store.jsx'
import DailyLoop from '../../components/DailyLoop.jsx'
import { generateHistory } from '../../engine/prices.js'
import {
  seedForDate,
  maxAllowedDay,
  competitionSaveKey,
  seasonLabel,
} from '../../engine/competitionSeed.js'
import { rankById, evaluateRank } from '../../engine/ranks.js'
import { defaultFirmForCity } from '../../data/firms.js'
import { fmtUSD } from '../../utils/format.js'
import { initialiseRivals } from '../../engine/rivals.js'
import { initialiseCohort } from '../../engine/cohort.js'
import { generateFleet } from '../../engine/vessels.js'
import {
  getActiveLeague,
  updateOwnScore,
  LEAGUE_SCORE_PREFIX,
  leagueCareerKey,
} from '../../engine/leagues.js'
import { themeSeed, getTheme } from '../../engine/leagueThemes.js'
import {
  appendLeagueTrade,
  captureWeeklySnapshot,
  lastRevealTime,
} from '../../engine/leagueDigest.js'
import {
  midpointReached,
  loadShockVote,
  tickResolution,
  isShockApplied,
  markShockApplied,
  getShock,
  buildShockArticle,
} from '../../engine/leagueShocks.js'
import LeagueLeaderboard from './LeagueLeaderboard.jsx'
import LeagueHub from './LeagueHub.jsx'
import MidSeasonShock from './MidSeasonShock.jsx'
import { loadProfile } from '../../state/playerProfile.js'
import CharacterAvatar from '../../components/shared/CharacterAvatar.jsx'

// ─── Constants ────────────────────────────────────────────────────────────────

const SEASON_START_DAY_INDEX = 365  // game dayIndex when season begins (day 0 of real year)
const COMPETITION_SLOT = 'competition'  // virtual slot identifier

// ─── Competition career factory ───────────────────────────────────────────────

function buildCompetitionCareer(playerName, league, now = new Date()) {
  const themeId = league?.themeId || league?.options?.themeId || null
  // Theme-keyed seed when we have a league; falls back to date-based seed for
  // legacy callsites without one. Different (leagueId, themeId) → different markets.
  const seed = league?.id
    ? themeSeed(league.id, themeId)
    : seedForDate(now)
  const history = generateHistory(seed)
  const startCity = 'LONDON'
  const startFirm = defaultFirmForCity(startCity)
  // Leagues drop the intern→partner rank ladder. Every player starts with full
  // trading capabilities — the only progression axis is the leaderboard.
  const startRank = rankById('trader')
  const dayIndex = SEASON_START_DAY_INDEX

  return {
    version: 2,
    slot: COMPETITION_SLOT,
    seed,
    name: playerName || 'Competitor',
    university: 'COmodex Open',
    trait: 'disciplined',
    identity: 'disciplined',
    cash: 50_000,
    initialCash: 50_000,
    energy: 100,
    stats: { ret: 0, risk: 60, decision: 55, knowledge: 80 },
    rank: 'trader',
    firmId: startFirm?.id || 'sterling',
    salary: startRank?.salary || 120_000,
    bookSize: 50_000,
    lastPromotionDay: dayIndex,
    cityId: startCity,
    dayIndex,
    history,
    prices: history.finalPrices,
    variables: history.finalVariables,
    positions: [],
    closedTrades: [],
    journal: [],
    eventLog: [],
    completedScheduled: {},
    consumedShockIds: [],
    flags: {
      geoElevatedDays: 0,
      complianceWarning: 0,
      mdRel: { LONDON: 0, GENEVA: 0, SINGAPORE: 0, DUBAI: 0, HOUSTON: 0, CHICAGO: 0, NEW_YORK: 0, SHANGHAI: 0, SAO_PAULO: 0, LAGOS: 0 },
    },
    pendingCascades: [],
    fleet: generateFleet(seed + 7, dayIndex),
    pendingEvent: null,
    todayCard: null,
    todayBrief: null,
    daySummary: null,
    promotionPending: null,
    eodReady: false,
    intelHints: [],
    consequenceLog: [],
    lastConsequenceReferenceDay: null,
    mood: 'focused',
    moodHistory: [],
    rivals: initialiseRivals(seed).map((r, i) => ({
      ...r,
      personality: (['trend_follower', 'contrarian', 'event_driven', 'macro_focused', 'fundamental'])[i % 5],
    })),
    ambientCityEvents: [],
    readingList: [],
    readArticles: [],
    commodTimesLog: [],
    characterRelationships: {},
    characterMemory: {},
    cohort: initialiseCohort(seed),
    careerSatisfaction: 50,
    workFocus: 60,
    socialCapital: 50,
    wellbeing: 60,
    reflections: [],
    personalBests: {
      biggestWin: 0, biggestLoss: 0, bestDay: 0, worstDay: 0,
      longestWinStreak: 0, currentWinStreak: 0,
    },
    tutorialSeen: {},
    annualReviewPending: null,
    clientRequest: null,
    pendingPromotion: null,
    careerTimeline: [],
    weeklyReports: [],
    currentWeeklyReportId: null,
    thesisAccuracy: { correct: 0, total: 0 },
    seenFeatureIntros: [],
    createdAt: Date.now(),
    lastPlayed: Date.now(),
    daysPlayed: 0,
    peakEquity: 50_000,
    crisisMode: null,
    researchHints: [],
    headhunterOffer: null,
    juniorCoachDays: [],
    juniorTrader: null,
    seedId: 'competition',
    seedLabel: null,
    seedNote: null,
    activePhasedEvent: null,
    pricesAtDayStart: {},
    lowEnergyDays: 0,
    sabbatical: null,
    regulatoryArc: null,
    regulatoryArcPhase: null,
    socialEventToday: null,
    recentSocialEvents: [],
    retired: false,
    legacyScore: null,
    retirementRequested: false,
    dailyPnLHistory: [],
    achievements: [],
    activeRumours: [],
    tradingPlan: null,
    monthlyCheckIn: null,
    foundedFirm: null,
    weeklyForecasts: [],
    hotTake: null,
    hotTakeHistory: [],
    mdLimitBreach: null,
    mdSuspension: null,
    mdBreachCount: 0,
    mdLastBreachDay: null,
    tradingRules: [],
    ruleViolations: [],
    ruleStreak: 0,
    lastTradeDay: dayIndex,
    weeklyChallenges: [],
    completedChallenges: [],
    // Competition-specific
    isCompetitionMode: true,
    competitionSeason: new Date().getFullYear(),
    competitionSeasonSeed: seed,
    leagueId: league?.id || null,
    leagueTheme: themeId,
  }
}

// ─── Persistence helpers ──────────────────────────────────────────────────────

// Migrate any legacy save still on the old intern→partner ladder up to
// trader rank with full caps. Leagues no longer progress rank.
function migrateRankIfNeeded(career) {
  if (!career) return career
  if (career.rank && career.rank !== 'intern' && career.rank !== 'graduate' && career.rank !== 'analyst') {
    return career
  }
  const trader = rankById('trader')
  return {
    ...career,
    rank: 'trader',
    stats: { ret: career.stats?.ret || 0, risk: 60, decision: 55, knowledge: 80 },
    salary: trader?.salary || 120_000,
    bookSize: Math.max(career.bookSize || 0, 50_000),
  }
}

function loadLeagueCareer(leagueId) {
  try {
    const raw = localStorage.getItem(leagueCareerKey(leagueId))
    if (raw) return migrateRankIfNeeded(JSON.parse(raw))
    // Legacy migration: if a year-keyed save exists from before per-league
    // saves were introduced, claim it for this league and clear the old key.
    const legacyRaw = localStorage.getItem(competitionSaveKey())
    if (!legacyRaw) return null
    const legacy = JSON.parse(legacyRaw)
    localStorage.setItem(leagueCareerKey(leagueId), legacyRaw)
    localStorage.removeItem(competitionSaveKey())
    return migrateRankIfNeeded(legacy)
  } catch {
    return null
  }
}

function saveLeagueCareer(leagueId, state) {
  try {
    localStorage.setItem(leagueCareerKey(leagueId), JSON.stringify(state))
  } catch (e) {
    console.warn('league career save failed', e)
  }
}

// ─── Score string for clipboard sharing ──────────────────────────────────────

function buildShareString(state, equity, daysIn, seasonYear) {
  const pnl = equity - (state.initialCash || 50_000)
  const sign = pnl >= 0 ? '+' : ''
  const initial = state.initialCash || 50_000
  const pnlPct = initial > 0 ? (pnl / initial) * 100 : 0
  const pctSign = pnlPct >= 0 ? '+' : ''
  return `COmodex ${seasonLabel()} · Day ${daysIn} · ${fmtUSD(equity, { decimals: 0 })} equity (${sign}${fmtUSD(pnl, { decimals: 0 })} · ${pctSign}${pnlPct.toFixed(1)}%)`
}

// ─── Season Header component ──────────────────────────────────────────────────

function SeasonHeader({ onExit, onCopyScore, activeLeague, onOpenLeague, onOpenLeagueHub }) {
  const { state } = useStore()
  const now = new Date()
  const year = now.getFullYear()
  const theme = activeLeague ? getTheme(activeLeague.themeId || activeLeague.options?.themeId) : null

  const equity = totalEquity(state)
  const initialCash = state.initialCash || 50_000
  const pnl = equity - initialCash
  const pnlPct = initialCash > 0 ? (pnl / initialCash) * 100 : 0
  const daysIn = Math.max(0, state.dayIndex - SEASON_START_DAY_INDEX)
  const maxDay = maxAllowedDay(now)

  const dateStr = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

  const [copied, setCopied] = useState(false)
  const handleCopy = () => {
    const text = buildShareString(state, equity, daysIn, year)
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      onCopyScore && onCopyScore(text)
    }).catch(() => {
      // fallback — show text in prompt
      window.prompt('Copy your score:', text)
    })
  }

  const pnlPositive = pnl >= 0

  return (
    <div className="w-full bg-[#0A0E1A] border-b border-[#C8A84B]/20 sticky top-0 z-40 shadow-2xl">
      {/* Season banner */}
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-3">
          <button
            onClick={onExit}
            className="text-[#C8A84B]/60 hover:text-[#C8A84B] text-sm transition-colors flex items-center gap-1 group"
            title="Exit season"
          >
            <span className="group-hover:-translate-x-0.5 transition-transform inline-block">←</span>
            <span className="hidden sm:inline">Exit season</span>
          </button>
          <div className="w-px h-5 bg-[#C8A84B]/20" />
          {(() => {
            const p = loadProfile()
            if (!p) return null
            return (
              <div className="hidden sm:flex items-center" title={p.name}>
                {p.appearance ? (
                  <CharacterAvatar appearance={p.appearance} style={p.style} size={36} />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-[#1A1F2E] border border-[#C8A84B]/30 flex items-center justify-center text-[10px] font-serif text-[#C8A84B]"
                    style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                    {(p.name || '·').slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
            )
          })()}
          <div>
            <div
              className="font-serif text-[#C8A84B] tracking-[0.2em] uppercase leading-none flex items-center gap-2"
              style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(0.85rem, 2vw, 1.1rem)' }}
            >
              {seasonLabel()}
              {activeLeague && (
                <button
                  onClick={onOpenLeague}
                  className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9px] font-semibold tracking-widest normal-case transition-colors"
                  style={{
                    backgroundColor: theme ? `${theme.accent}1a` : 'rgba(200,168,75,0.1)',
                    borderColor: theme ? `${theme.accent}55` : 'rgba(200,168,75,0.3)',
                    color: theme ? theme.accent : '#C8A84B',
                  }}
                  title={theme ? `${theme.name} — view league leaderboard` : 'View league leaderboard'}
                >
                  <span>{theme ? theme.glyph : '♛'}</span>
                  <span className="max-w-[120px] truncate normal-case">{activeLeague.name}</span>
                </button>
              )}
            </div>
            <div className="text-[10px] text-[#C8A84B]/50 tracking-widest uppercase mt-0.5">
              Day {daysIn} of 365 · {dateStr}
            </div>
          </div>
        </div>

        {/* Standing card */}
        <div className="flex items-center gap-3">
          <div className="hidden md:flex flex-col items-end">
            <div className="text-[11px] text-[#8899AA] uppercase tracking-widest">Today's standing</div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="font-mono text-white text-base font-semibold">{fmtUSD(equity, { decimals: 0 })}</span>
              <span className={`font-mono text-xs ${pnlPositive ? 'text-emerald-400' : 'text-red-400'}`}>
                {pnlPositive ? '+' : ''}{fmtUSD(pnl, { decimals: 0 })} ({pnlPositive ? '+' : ''}{pnlPct.toFixed(1)}%)
              </span>
            </div>
          </div>

          {/* Progress bar: days in / max allowed */}
          <div className="hidden lg:flex flex-col items-end gap-1">
            <div className="text-[10px] text-[#8899AA] uppercase tracking-widest">Season progress</div>
            <div className="w-28 h-1.5 bg-[#1C2333] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#C8A84B] to-[#E8C56B] rounded-full transition-all duration-700"
                style={{ width: `${Math.min(100, (daysIn / 365) * 100).toFixed(1)}%` }}
              />
            </div>
            <div className="text-[10px] text-[#8899AA]">{daysIn} / 365 days</div>
          </div>

          {activeLeague && (
            <button
              onClick={onOpenLeague}
              className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C8A84B]/40 hover:border-[#C8A84B] text-[#C8A84B] text-xs font-semibold transition-all hover:bg-[#C8A84B]/10 active:scale-95"
              title="View league"
            >
              <span>View league</span>
            </button>
          )}

          {/* Leagues hub — browse / create / join leagues */}
          {onOpenLeagueHub && (
            <button
              onClick={onOpenLeagueHub}
              className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2D3748] hover:border-[#C8A84B]/60 text-[#A0AEC0] hover:text-[#C8A84B] text-xs font-semibold transition-all active:scale-95"
              title="Leagues — play with friends"
            >
              <span>Leagues</span>
            </button>
          )}

          {/* Share button */}
          <button
            onClick={handleCopy}
            className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C8A84B]/40 hover:border-[#C8A84B] text-[#C8A84B] text-xs font-semibold transition-all hover:bg-[#C8A84B]/10 active:scale-95"
          >
            <span>{copied ? '✓ Copied!' : 'Copy score'}</span>
          </button>
        </div>
      </div>

      {/* Mobile equity row */}
      <div className="md:hidden flex items-center justify-between px-4 pb-2 text-xs">
        <span className="font-mono text-white font-semibold">{fmtUSD(equity, { decimals: 0 })}</span>
        <span className={`font-mono ${pnlPositive ? 'text-emerald-400' : 'text-red-400'}`}>
          {pnlPositive ? '+' : ''}{fmtUSD(pnl, { decimals: 0 })} ({pnlPositive ? '+' : ''}{pnlPct.toFixed(1)}%)
        </span>
      </div>
    </div>
  )
}

// ─── Date-lock overlay ────────────────────────────────────────────────────────

function DateLockOverlay({ onClose }) {
  const now = new Date()
  // Tomorrow formatted
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const tomorrowStr = tomorrow.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

  // No inner AnimatePresence needed — parent wraps this component in one.
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
    >
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 10 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="w-full max-w-sm bg-[#0D1220] border border-[#C8A84B]/30 rounded-2xl p-8 text-center shadow-2xl"
        >
          {/* Icon */}
          <div
            className="font-serif text-5xl text-[#C8A84B] mx-auto mb-4 select-none"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            ⏳
          </div>

          <h2
            className="font-serif text-[#C8A84B] text-xl mb-2"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            Market Closed
          </h2>

          <p className="text-[#8899AA] text-sm leading-relaxed mb-1">
            The market is closed for today.
          </p>
          <p className="text-white/90 text-sm leading-relaxed mb-6">
            Come back on <span className="text-[#C8A84B] font-semibold">{tomorrowStr}</span> to trade the next session.
          </p>

          <div className="text-[10px] text-[#8899AA]/60 uppercase tracking-widest mb-5">
            {seasonLabel()} · Real-time locked
          </div>

          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-[#C8A84B]/15 border border-[#C8A84B]/40 text-[#C8A84B] text-sm font-semibold hover:bg-[#C8A84B]/25 transition-colors"
          >
            Got it — see you tomorrow
          </button>
        </motion.div>
      </motion.div>
  )
}

// ─── Info / leaderboard panel ─────────────────────────────────────────────────

function CompetitionInfoPanel({ onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      className="fixed right-0 top-0 h-full w-80 bg-[#0D1220] border-l border-[#C8A84B]/20 z-40 flex flex-col shadow-2xl overflow-y-auto"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#C8A84B]/15">
        <div
          className="font-serif text-[#C8A84B] text-sm uppercase tracking-widest"
          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
        >
          How it works
        </div>
        <button onClick={onClose} className="text-[#8899AA] hover:text-white text-lg transition-colors">✕</button>
      </div>

      <div className="flex-1 px-5 py-4 space-y-5">
        <section>
          <div className="text-[10px] text-[#C8A84B]/60 uppercase tracking-widest mb-2">Same market for everyone</div>
          <p className="text-[#AAB8C2] text-xs leading-relaxed">
            Every player who joins <span className="text-[#C8A84B] font-semibold">{seasonLabel()}</span> sees the same prices, the same events, and the same shocks — because the market seed is derived from the calendar year.
          </p>
        </section>

        <section>
          <div className="text-[10px] text-[#C8A84B]/60 uppercase tracking-widest mb-2">Date-locked progression</div>
          <p className="text-[#AAB8C2] text-xs leading-relaxed">
            You can't skip ahead. Today in real life = today in the game. Come back each day to trade the next session.
          </p>
        </section>

        <section>
          <div className="text-[10px] text-[#C8A84B]/60 uppercase tracking-widest mb-2">Compare with friends</div>
          <p className="text-[#AAB8C2] text-xs leading-relaxed">
            Use the <span className="text-white font-semibold">"Copy score"</span> button to share your standing. Anyone who started in the same season can compare their equity directly — it's a level playing field.
          </p>
        </section>

        <div className="rounded-xl border border-[#C8A84B]/20 bg-[#C8A84B]/5 p-4">
          <div className="text-[10px] text-[#C8A84B]/70 uppercase tracking-widest mb-1">Share format</div>
          <div className="text-[11px] text-[#C8A84B]/90 font-mono leading-relaxed">
            COmodex {seasonLabel()} · Day X · $XX,XXX equity (+$X,XXX P&L) · Rank: Graduate
          </div>
        </div>

        <section>
          <div className="text-[10px] text-[#C8A84B]/60 uppercase tracking-widest mb-2">Season resets</div>
          <p className="text-[#AAB8C2] text-xs leading-relaxed">
            Each calendar year is a new season with a new seed. Your Season 2025 progress is separate from Season 2026.
          </p>
        </section>
      </div>
    </motion.div>
  )
}

// ─── Date-lock interceptor ────────────────────────────────────────────────────
// This wraps DailyLoop's container and intercepts the end-of-day advance.
// It listens for state changes and shows the date-lock overlay when the player
// has reached the maximum allowed day.

function CompetitionGameView({ onExit, prefilledInvite }) {
  const { state, dispatch } = useStore()
  const [showDateLock, setShowDateLock] = useState(false)
  const [showInfo, setShowInfo] = useState(false)
  const [showLeague, setShowLeague] = useState(false)
  // Leagues now live inside Competition as a sub-screen (Hub for browse/create/join)
  const [showLeagueHub, setShowLeagueHub] = useState(!!prefilledInvite)
  const [activeLeague, setActiveLeagueState] = useState(() => getActiveLeague())
  const prevDayIndex = useRef(state.dayIndex)
  const prevEquityRef = useRef(totalEquity(state))
  const prevClosedCountRef = useRef((state.closedTrades || []).length)

  // Refresh active league when overlay closes (in case host deleted/left).
  useEffect(() => {
    if (!showLeague) setActiveLeagueState(getActiveLeague())
  }, [showLeague])

  // Detect newly closed trades and append them to the per-league trade log
  // so the Friday digest can reconstruct the week's biggest move per member.
  useEffect(() => {
    if (!activeLeague) return
    const trades = state.closedTrades || []
    const prev = prevClosedCountRef.current
    if (trades.length > prev) {
      for (let i = prev; i < trades.length; i++) {
        appendLeagueTrade(activeLeague.id, trades[i])
      }
    }
    prevClosedCountRef.current = trades.length
  }, [state.closedTrades, activeLeague])

  // Snapshot every member's equity at the start of the current reveal week
  // so weekly P&L deltas can be computed at reveal time. Idempotent.
  useEffect(() => {
    if (!activeLeague) return
    const revealTs = lastRevealTime(new Date()).getTime()
    const weekStartTs = revealTs - 7 * 24 * 3600 * 1000
    captureWeeklySnapshot(activeLeague, weekStartTs)
  }, [activeLeague])

  // Auto-export score to localStorage on day change or >1% equity move so the
  // league system can read it for the user's own leaderboard entry.
  useEffect(() => {
    if (!activeLeague) return
    const equity = totalEquity(state)
    const prevEq = prevEquityRef.current || equity
    const dayChanged = state.dayIndex !== prevDayIndex.current
    const equityDelta = prevEq > 0 ? Math.abs(equity - prevEq) / prevEq : 0
    if (!dayChanged && equityDelta < 0.01) return

    const initial = state.initialCash || 50_000
    const pnl = equity - initial
    const pnlPct = initial > 0 ? (pnl / initial) * 100 : 0
    const daysIn = Math.max(0, state.dayIndex - SEASON_START_DAY_INDEX)
    const player = state.name || 'Anon'

    const score = {
      player,
      equity: Math.round(equity),
      pnl: Math.round(pnl),
      pnlPct,
      daysPlayed: state.daysPlayed || daysIn,
      lastUpdated: Date.now(),
    }
    try {
      localStorage.setItem(LEAGUE_SCORE_PREFIX + activeLeague.id, JSON.stringify(score))
    } catch {}
    // Also patch the league's own member entry for an immediate UI update
    updateOwnScore(activeLeague, { ...state, equity, name: player }, player)

    prevEquityRef.current = equity
  }, [state, activeLeague])

  // Persist to per-league key — debounced so rapid state ticks don't spam localStorage
  const saveTimerRef = useRef(null)
  useEffect(() => {
    if (!activeLeague) return
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      saveLeagueCareer(activeLeague.id, state)
    }, 800)
    return () => clearTimeout(saveTimerRef.current)
  }, [state, activeLeague])

  // Apply the league shock to the local player's state when:
  //   - we have an active league
  //   - the league has hit its midpoint (so we won't double-fire pre-midpoint)
  //   - a vote has resolved with a winner
  //   - the local player hasn't already received the shock
  useEffect(() => {
    if (!activeLeague) return
    if (!midpointReached(state, activeLeague)) return
    const vote = tickResolution(activeLeague.id, activeLeague) || loadShockVote(activeLeague.id)
    if (!vote || vote.phase !== 'resolved' || !vote.winnerId) return
    if (isShockApplied(activeLeague.id)) return
    const shock = getShock(vote.winnerId)
    if (!shock) return
    const consumedId = `league_shock_${activeLeague.id}_${shock.id}`
    if ((state.consumedShockIds || []).includes(consumedId)) {
      markShockApplied(activeLeague.id)
      return
    }
    // APPLY_EVENT fires varDelta/priceImpact, schedules cascades, and
    // auto-publishes a CommodTimes article. We then patch the log entry to
    // use our richer shock framing.
    dispatch({ type: 'APPLY_EVENT', source: `league_shock_${shock.id}`, result: shock.result })
    dispatch({ type: 'CONSUME_EXTREME', id: consumedId })
    // Replace the auto-generated article with the league shock framing.
    const article = buildShockArticle(shock, activeLeague, state.dayIndex)
    dispatch({ type: 'PUSH_COMMOD_TIMES_ARTICLE', article })
    markShockApplied(activeLeague.id)
  }, [activeLeague, state.dayIndex, dispatch])

  // Detect when the player just advanced a day and check the date lock
  useEffect(() => {
    if (state.dayIndex !== prevDayIndex.current) {
      const daysIn = state.dayIndex - SEASON_START_DAY_INDEX
      const maxDay = maxAllowedDay(new Date())
      if (daysIn > maxDay) {
        setShowDateLock(true)
      }
      prevDayIndex.current = state.dayIndex
    }
  }, [state.dayIndex])

  // Also check on mount in case the save was advanced somehow
  useEffect(() => {
    const daysIn = state.dayIndex - SEASON_START_DAY_INDEX
    const maxDay = maxAllowedDay(new Date())
    if (daysIn > maxDay) {
      setShowDateLock(true)
    }
  }, [])

  return (
    // relative so the absolute-positioned info button is anchored here, not the viewport
    <div className="relative min-h-screen bg-[#0A0E1A]">
      <SeasonHeader
        onExit={onExit}
        onCopyScore={null}
        activeLeague={activeLeague}
        onOpenLeague={() => setShowLeague(true)}
        onOpenLeagueHub={() => setShowLeagueHub(true)}
      />

      {/* League hub overlay — browse / create / join leagues from inside Competition */}
      <AnimatePresence>
        {showLeagueHub && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0A0E1A] overflow-y-auto"
          >
            <LeagueHub
              prefilledInvite={prefilledInvite}
              onExit={() => setShowLeagueHub(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* League leaderboard overlay — shown when a league is active */}
      <AnimatePresence>
        {showLeague && activeLeague && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0A0E1A] overflow-y-auto"
          >
            <LeagueLeaderboard
              leagueId={activeLeague.id}
              onExit={() => setShowLeague(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Info button — positioned relative to this container, clear of the sticky header */}
      <div className="absolute top-16 right-3 z-40 hidden sm:block">
        <button
          onClick={() => setShowInfo(v => !v)}
          className="w-7 h-7 rounded-full border border-[#C8A84B]/30 text-[#C8A84B]/60 hover:text-[#C8A84B] hover:border-[#C8A84B]/60 text-xs font-bold transition-colors flex items-center justify-center"
          title="How the season works"
        >
          ?
        </button>
      </div>

      {/* Date-lock overlay — AnimatePresence here so exit animation fires on close */}
      <AnimatePresence>
        {showDateLock && (
          <DateLockOverlay onClose={() => setShowDateLock(false)} />
        )}
      </AnimatePresence>

      {/* Info panel */}
      <AnimatePresence>
        {showInfo && (
          <CompetitionInfoPanel onClose={() => setShowInfo(false)} />
        )}
      </AnimatePresence>

      {/* The regular DailyLoop — works exactly as in career mode */}
      <DailyLoop onExit={onExit} />
    </div>
  )
}

// ─── Root Competition component ───────────────────────────────────────────────

export default function LeaguesMode({ onExit, prefilledInvite }) {
  const [phase, setPhase] = useState('loading') // 'loading' | 'hub' | 'game'
  const [competitionState, setCompetitionState] = useState(null)

  // OSM-style: a player must be in an active league to play Leagues mode.
  // If none is selected, route them to LeagueHub to create or join one.
  useEffect(() => {
    const activeLeague = getActiveLeague()
    if (!activeLeague) {
      setPhase('hub')
      return
    }
    const saved = loadLeagueCareer(activeLeague.id)
    if (saved && saved.competitionSeason === new Date().getFullYear()) {
      setCompetitionState(saved)
      setPhase('game')
      return
    }
    const profile = loadProfile()
    const career = buildCompetitionCareer(profile?.name || 'Trader', activeLeague)
    saveLeagueCareer(activeLeague.id, career)
    setCompetitionState(career)
    setPhase('game')
  }, [])

  if (phase === 'loading') {
    return (
      <div className="min-h-screen bg-[#0A0E1A] flex items-center justify-center">
        <div className="text-[#C8A84B]/50 text-xs uppercase tracking-widest animate-pulse">Loading leagues…</div>
      </div>
    )
  }

  if (phase === 'hub') {
    return <LeagueHub onExit={onExit} prefilledInvite={prefilledInvite} />
  }

  if (phase === 'game' && competitionState) {
    return (
      <StoreProvider initial={competitionState}>
        <CompetitionGameView onExit={onExit} prefilledInvite={prefilledInvite} />
      </StoreProvider>
    )
  }

  return null
}
