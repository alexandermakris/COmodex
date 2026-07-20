// Career-factory + persistence + simulated-entrant pool for Competitions mode.
//
// Each scenario has a fixed seed so every entrant trades the same market.
// Saves are per-scenario, keyed by scenario id. The "leaderboard" of other
// entrants is generated deterministically from the scenario seed and stepped
// each day — enough for a believable standings screen without a backend.

import { generateHistory } from '../../engine/prices.js'
import { generateFleet } from '../../engine/vessels.js'
import { initialiseRivals } from '../../engine/rivals.js'
import { initialiseCohort } from '../../engine/cohort.js'
import { rankById } from '../../engine/ranks.js'
import { defaultFirmForCity } from '../../data/firms.js'
import { mulberry32, gaussian } from '../../engine/prng.js'

const SAVE_PREFIX = 'commodex_comp_save_'
const META_PREFIX = 'commodex_comp_meta_'

export const COMPETITION_START_DAY = 365  // same convention as Leagues — day 0 of the in-game year

// ─── Date helpers ─────────────────────────────────────────────────────────────

function parseISO(iso) {
  // Treat ISO date as UTC-midnight to avoid TZ surprises in 1-day arithmetic
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

function daysBetween(fromDate, toDate) {
  const ms = toDate.getTime() - fromDate.getTime()
  return Math.floor(ms / (1000 * 60 * 60 * 24))
}

export function competitionStatus(scenario, now = new Date()) {
  const start = parseISO(scenario.startDateISO)
  const end = new Date(start.getTime() + scenario.durationDays * 24 * 60 * 60 * 1000)
  if (now < start) return { state: 'upcoming', start, end, daysElapsed: 0 }
  if (now >= end) return { state: 'ended', start, end, daysElapsed: scenario.durationDays }
  return {
    state: 'active',
    start,
    end,
    daysElapsed: Math.min(scenario.durationDays, daysBetween(start, now) + 1),
  }
}

// How many in-competition days the player may advance through, given today.
export function maxAllowedCompetitionDay(scenario, now = new Date()) {
  const { daysElapsed } = competitionStatus(scenario, now)
  return Math.min(scenario.durationDays, Math.max(0, daysElapsed))
}

// ─── Career factory ───────────────────────────────────────────────────────────

export function buildCompetitionCareer(scenario, playerName) {
  const seed = scenario.seed >>> 0
  const history = generateHistory(seed)
  const startCity = 'LONDON'
  const startFirm = defaultFirmForCity(startCity)
  // Competitions drop the rank ladder. Every entrant starts with full
  // trading capabilities — the only progression is contest placement.
  const startRank = rankById('trader')
  const dayIndex = COMPETITION_START_DAY

  return {
    version: 2,
    // Distinct per scenario so the generic auto-persist in StoreProvider
    // (keyed on state.slot) doesn't collide runs together. Previously every
    // scenario shared the literal 'competition-mode' slot, silently
    // overwriting each other's autosave — harmless today only because
    // nothing resumes from it, but real waste and a landmine for whenever
    // resume is built. The purpose-built per-scenario save/load pair below
    // (competitionSaveKey etc.) still exists for an explicit save flow.
    slot: `competition-${scenario.id}`,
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
    rivals: initialiseRivals(seed),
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
    seedLabel: scenario.title,
    seedNote: scenario.tagline,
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
    isCompetitionMode: true,
    competitionScenarioId: scenario.id,
    competitionFormat: scenario.format,
    competitionStartDay: dayIndex,
  }
}

// ─── Persistence ──────────────────────────────────────────────────────────────

export function competitionSaveKey(scenarioId) {
  return SAVE_PREFIX + scenarioId
}

// Migrate legacy saves up to trader rank with full caps. Competitions no
// longer use the intern→partner ladder.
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

export function loadCompetitionCareer(scenarioId) {
  try {
    const raw = localStorage.getItem(competitionSaveKey(scenarioId))
    if (!raw) return null
    return migrateRankIfNeeded(JSON.parse(raw))
  } catch {
    return null
  }
}

export function saveCompetitionCareer(scenarioId, state) {
  try {
    localStorage.setItem(competitionSaveKey(scenarioId), JSON.stringify(state))
  } catch (e) {
    console.warn('competition save failed', e)
  }
}

export function deleteCompetitionCareer(scenarioId) {
  try {
    localStorage.removeItem(competitionSaveKey(scenarioId))
    localStorage.removeItem(META_PREFIX + scenarioId)
  } catch {}
}

// ─── Meta (entry status, elimination, finishedAt) ─────────────────────────────

const DEFAULT_META = { joinedAt: null, eliminated: false, eliminatedAtDay: null, finished: false }

export function loadCompetitionMeta(scenarioId) {
  try {
    const raw = localStorage.getItem(META_PREFIX + scenarioId)
    return raw ? { ...DEFAULT_META, ...JSON.parse(raw) } : { ...DEFAULT_META }
  } catch {
    return { ...DEFAULT_META }
  }
}

export function saveCompetitionMeta(scenarioId, meta) {
  try {
    localStorage.setItem(META_PREFIX + scenarioId, JSON.stringify(meta))
  } catch {}
}

// ─── Simulated entrants ───────────────────────────────────────────────────────
// Deterministic from scenario.seed + dayInComp. Same call always returns same
// distribution → leaderboard is stable across re-renders.

export function simulatedEntrantEquities(scenario, dayInComp) {
  const n = scenario.simulatedEntrants || 100
  const rng = mulberry32((scenario.seed + dayInComp * 7919) >>> 0)
  // log-normal-ish growth around 0 with day-scaled variance
  const sigma = 0.04 + (scenario.format === 'lms' ? 0.03 : 0.01)
  const equities = new Array(n)
  for (let i = 0; i < n; i++) {
    let cum = 1
    for (let d = 1; d <= dayInComp; d++) {
      cum *= 1 + gaussian(rng) * sigma
    }
    equities[i] = Math.max(1000, 50_000 * cum)
  }
  return equities
}

// Build a synthetic leaderboard including the player at the right position.
// Inverse Week sorts ascending — lowest equity wins. Equity is floored at 0 to
// match the format's $0 floor rule.
export function competitionLeaderboard(scenario, playerEquity, dayInComp, playerName) {
  const others = simulatedEntrantEquities(scenario, Math.max(1, dayInComp))
  const rng = mulberry32((scenario.seed + 4242) >>> 0)
  const inverse = scenario.format === 'inverse-week'
  const clamp = (v) => inverse ? Math.max(0, Math.round(v)) : Math.round(v)
  const all = others.map((eq, i) => ({
    name: fakeName(rng, i),
    equity: clamp(eq),
    isPlayer: false,
  }))
  all.push({ name: playerName || 'You', equity: clamp(playerEquity), isPlayer: true })
  if (inverse) all.sort((a, b) => a.equity - b.equity)
  else all.sort((a, b) => b.equity - a.equity)
  return all.map((m, i) => ({ ...m, position: i + 1, total: all.length }))
}

// Fast deterministic fake-name generator for the leaderboard.
const FIRST = ['Rachel', 'Takeshi', 'Priya', 'Diego', 'Mei', 'Omar', 'Sofia', 'Liam', 'Aida', 'Noah', 'Yara', 'Kenji', 'Aria', 'Felix', 'Zara', 'Theo', 'Ines', 'Hugo', 'Lila', 'Jonas']
const LAST = ['Nwosu', 'Moreau', 'Basu', 'Vargas', 'Tanaka', 'Khalil', 'Russo', 'Lindqvist', 'Adeyemi', 'Park', 'Costa', 'Petrov', 'Singh', 'Berger', 'Diallo', 'Mendez', 'Hoffmann', 'Sato', 'Romano', 'Larsen']
function fakeName(rng, i) {
  const f = FIRST[(Math.floor(rng() * FIRST.length) + i) % FIRST.length]
  const l = LAST[(Math.floor(rng() * LAST.length) + i * 3) % LAST.length]
  return `${f} ${l}`
}

// ─── LMS elimination check ────────────────────────────────────────────────────

export function isPlayerEliminated(scenario, playerEquity, dayInComp) {
  if (scenario.format !== 'lms') return false
  const cutoffPct = scenario.eliminationPct || 0.10
  const others = simulatedEntrantEquities(scenario, dayInComp)
  const all = [...others, playerEquity].sort((a, b) => b - a)
  const cutoffIdx = Math.floor(all.length * (1 - cutoffPct))
  const cutoffEquity = all[cutoffIdx]
  return playerEquity <= cutoffEquity
}
