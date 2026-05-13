/**
 * Competition.jsx — Real Calendar Competition Mode
 *
 * All players experience the SAME market simulation on the SAME real dates.
 * The season seed is derived from the current calendar year, so every player
 * who starts in 2025 sees the same price history. Day progression is locked
 * to real time: you can only advance as many days as have elapsed since Jan 1.
 *
 * Architecture:
 *   1. On mount — load or create a competition career from localStorage.
 *   2. Wrap state in StoreProvider so DailyLoop works unchanged.
 *   3. Show a competition header above the regular DailyLoop.
 *   4. Before the player can advance a day, check maxAllowedDay(). If blocked,
 *      show "Come back tomorrow" overlay instead of letting the day close.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  StoreProvider,
  useStore,
  totalEquity,
} from '../state/store.jsx'
import DailyLoop from './DailyLoop.jsx'
import { generateHistory } from '../engine/prices.js'
import {
  seedForDate,
  maxAllowedDay,
  competitionSaveKey,
  seasonLabel,
} from '../engine/competitionSeed.js'
import { rankById, evaluateRank } from '../engine/ranks.js'
import { defaultFirmForCity } from '../data/firms.js'
import { fmtUSD } from '../utils/format.js'
import { initialiseRivals } from '../engine/rivals.js'
import { initialiseCohort } from '../engine/cohort.js'
import { generateFleet } from '../engine/vessels.js'
import {
  getActiveLeague,
  updateOwnScore,
  LEAGUE_SCORE_PREFIX,
} from '../engine/leagues.js'
import LeagueLeaderboard from './LeagueLeaderboard.jsx'
import LeagueHub from './LeagueHub.jsx'
import { loadProfile } from '../state/playerProfile.js'
import CharacterAvatar from './shared/CharacterAvatar.jsx'

// ─── Constants ────────────────────────────────────────────────────────────────

const SEASON_START_DAY_INDEX = 365  // game dayIndex when season begins (day 0 of real year)
const COMPETITION_SLOT = 'competition'  // virtual slot identifier

// ─── Competition career factory ───────────────────────────────────────────────

function buildCompetitionCareer(playerName, now = new Date()) {
  const seed = seedForDate(now)
  const history = generateHistory(seed)
  const startCity = 'LONDON'
  const startFirm = defaultFirmForCity(startCity)
  const startRank = rankById('intern')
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
    stats: { ret: 0, risk: 10, decision: 10, knowledge: 5 },
    rank: 'intern',
    firmId: startFirm?.id || 'sterling',
    salary: startRank?.salary || 22_000,
    bookSize: startRank?.bookSize || 10_000,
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
      mdRel: { LONDON: 0, GENEVA: 0, SINGAPORE: 0, DUBAI: 0, HOUSTON: 0 },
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
  }
}

// ─── Persistence helpers ──────────────────────────────────────────────────────

function loadCompetitionCareer() {
  try {
    const key = competitionSaveKey()
    const raw = localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function saveCompetitionCareer(state) {
  try {
    const key = competitionSaveKey()
    localStorage.setItem(key, JSON.stringify(state))
  } catch (e) {
    console.warn('competition save failed', e)
  }
}

// ─── Score string for clipboard sharing ──────────────────────────────────────

function buildShareString(state, equity, rankLabel, daysIn, seasonYear) {
  const pnl = equity - (state.initialCash || 50_000)
  const sign = pnl >= 0 ? '+' : ''
  return `COmodex ${seasonLabel()} · Day ${daysIn} · ${fmtUSD(equity, { decimals: 0 })} equity (${sign}${fmtUSD(pnl, { decimals: 0 })} P&L) · Rank: ${rankLabel}`
}

// ─── Season Header component ──────────────────────────────────────────────────

function SeasonHeader({ onExit, onCopyScore, activeLeague, onOpenLeague, onOpenLeagueHub }) {
  const { state } = useStore()
  const now = new Date()
  const year = now.getFullYear()

  const equity = totalEquity(state)
  const initialCash = state.initialCash || 50_000
  const pnl = equity - initialCash
  const pnlPct = initialCash > 0 ? (pnl / initialCash) * 100 : 0
  const daysIn = Math.max(0, state.dayIndex - SEASON_START_DAY_INDEX)
  const maxDay = maxAllowedDay(now)
  const rankLabel = evaluateRank(state.stats)?.label || state.rank || 'Intern'

  const dateStr = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

  const [copied, setCopied] = useState(false)
  const handleCopy = () => {
    const text = buildShareString(state, equity, rankLabel, daysIn, year)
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
                  className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#C8A84B]/10 border border-[#C8A84B]/30 hover:bg-[#C8A84B]/20 hover:border-[#C8A84B]/60 text-[#C8A84B] text-[9px] font-semibold tracking-widest normal-case transition-colors"
                  title="View league leaderboard"
                >
                  <span>🏆</span>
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

          <div className="hidden sm:flex flex-col items-end">
            <div className="text-[11px] text-[#8899AA] uppercase tracking-widest">Rank</div>
            <div className="text-xs text-[#C8A84B] font-semibold mt-0.5">{rankLabel}</div>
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
          {pnlPositive ? '+' : ''}{fmtUSD(pnl, { decimals: 0 })}
        </span>
        <span className="text-[#C8A84B] text-[10px] font-semibold">{rankLabel}</span>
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

// ─── Setup screen (name entry) ────────────────────────────────────────────────

function CompetitionSetup({ onStart, onExit }) {
  const [name, setName] = useState('')
  const now = new Date()
  const daysElapsed = maxAllowedDay(now)

  return (
    <div className="min-h-screen bg-[#0A0E1A] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-[#C8A84B]/50 text-xs uppercase tracking-[0.3em] mb-3">
            COmodex · Competition
          </div>
          <h1
            className="font-serif text-[#C8A84B]"
            style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(2rem, 6vw, 2.8rem)', lineHeight: 1.15 }}
          >
            {seasonLabel()}
          </h1>
          <div className="mt-2 text-[#8899AA] text-sm">
            Day {daysElapsed} of 365 · {now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
        </div>

        {/* Card */}
        <div className="bg-[#0D1220] border border-[#C8A84B]/20 rounded-2xl p-6 shadow-2xl space-y-5">
          <div>
            <div className="text-[10px] text-[#8899AA] uppercase tracking-widest mb-3">Your name</div>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && name.trim() && onStart(name.trim())}
              placeholder="Enter your name"
              className="w-full bg-[#111827] border border-[#C8A84B]/20 focus:border-[#C8A84B]/60 rounded-xl px-4 py-3 text-white text-sm outline-none transition-colors font-mono placeholder:text-[#8899AA]/50"
              autoFocus
            />
          </div>

          <div className="rounded-xl border border-[#1E2D45] bg-[#0A1120] p-4 space-y-2">
            <div className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#C8A84B]/60 mt-1.5 flex-shrink-0" />
              <div className="text-[#8899AA] text-xs">Same market for all players who join {seasonLabel()}</div>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#C8A84B]/60 mt-1.5 flex-shrink-0" />
              <div className="text-[#8899AA] text-xs">Progress is date-locked — you can't skip ahead</div>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#C8A84B]/60 mt-1.5 flex-shrink-0" />
              <div className="text-[#8899AA] text-xs">Copy your score to compare equity with friends</div>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500/60 mt-1.5 flex-shrink-0" />
              <div className="text-[#AAB8C2] text-xs">
                {daysElapsed} session{daysElapsed !== 1 ? 's' : ''} available to play right now
              </div>
            </div>
          </div>

          <button
            disabled={!name.trim()}
            onClick={() => onStart(name.trim())}
            className="w-full py-3 rounded-xl bg-[#C8A84B] text-[#0A0E1A] text-sm font-bold uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#E8C56B] active:scale-95 transition-all"
          >
            Enter Season
          </button>
        </div>

        <button
          onClick={onExit}
          className="mt-4 w-full text-[#8899AA]/60 hover:text-[#8899AA] text-xs transition-colors py-2"
        >
          ← Back to main menu
        </button>
      </motion.div>
    </div>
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

  // Refresh active league when overlay closes (in case host deleted/left).
  useEffect(() => {
    if (!showLeague) setActiveLeagueState(getActiveLeague())
  }, [showLeague])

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
    const rankLabel = evaluateRank(state.stats)?.label || state.rank || 'Trader'
    const player = state.name || 'Anon'

    const score = {
      player,
      equity: Math.round(equity),
      pnl: Math.round(pnl),
      pnlPct,
      daysPlayed: state.daysPlayed || daysIn,
      rankLabel,
      lastUpdated: Date.now(),
    }
    try {
      localStorage.setItem(LEAGUE_SCORE_PREFIX + activeLeague.id, JSON.stringify(score))
    } catch {}
    // Also patch the league's own member entry for an immediate UI update
    updateOwnScore(activeLeague, { ...state, equity, name: player }, player)

    prevEquityRef.current = equity
  }, [state, activeLeague])

  // Persist to competition key — debounced so rapid state ticks don't spam localStorage
  const saveTimerRef = useRef(null)
  useEffect(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      saveCompetitionCareer(state)
    }, 800)
    return () => clearTimeout(saveTimerRef.current)
  }, [state])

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
          title="How competition mode works"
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

export default function Competition({ onExit, prefilledInvite }) {
  const [phase, setPhase] = useState('loading') // 'loading' | 'setup' | 'game'
  const [competitionState, setCompetitionState] = useState(null)

  // On mount: check for an existing competition save
  useEffect(() => {
    const saved = loadCompetitionCareer()
    if (saved) {
      // Verify this save is for the current season
      const currentYear = new Date().getFullYear()
      if (saved.competitionSeason === currentYear) {
        setCompetitionState(saved)
        setPhase('game')
        return
      }
      // Different year — old season, start fresh setup
    }
    setPhase('setup')
  }, [])

  const handleStart = useCallback((playerName) => {
    const career = buildCompetitionCareer(playerName)
    saveCompetitionCareer(career)
    setCompetitionState(career)
    setPhase('game')
  }, [])

  if (phase === 'loading') {
    return (
      <div className="min-h-screen bg-[#0A0E1A] flex items-center justify-center">
        <div className="text-[#C8A84B]/50 text-xs uppercase tracking-widest animate-pulse">Loading season…</div>
      </div>
    )
  }

  if (phase === 'setup') {
    return <CompetitionSetup onStart={handleStart} onExit={onExit} />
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
