// Game state: a React context + reducer. All transitions go through dispatch.
// Persistence: auto-save to localStorage after each day.

import React, { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import { generateHistory } from '../engine/prices.js'
import { mulberry32 } from '../engine/prng.js'
import { stepPricesPhase, appendHistoryPhase } from '../engine/dayStep/priceStep.js'
import { stepPhysicalPhase } from '../engine/dayStep/physicalStep.js'
import { seedOilChain } from '../engine/physical/oilChain.js'
import { seedIntel, stepIntel, askOperations, callBroker } from '../engine/firmIntel.js'
import { applyResultToMarket } from '../engine/dayResolve.js'
import { stepCargoPhase } from '../engine/dayStep/cargoStep.js'
import { decideCargo } from '../engine/cargo.js'
import { stepTenderPhase } from '../engine/tender.js'
import { stepTripPhase } from '../engine/trips.js'
import { applyRelDeltas } from '../engine/people.js'
import { applySiteObservations, applyFloorGrants } from '../engine/firmIntel.js'
import { stepPositionAutoManagementPhase } from '../engine/dayStep/positionStep.js'
import { stepWorldPhase } from '../engine/dayStep/worldStep.js'
import { stepRiskPhase } from '../engine/dayStep/riskStep.js'
import { advanceApplications } from '../engine/careerMarket.js'
import { editionRecordFor } from '../engine/editions.js'
import { fillWorkingOrders, ticketFees, checkContractOrder } from '../engine/terminal.js'
import { mdSuspensionActive, mdMaxNotional } from '../engine/mdLimits.js'
import { scopedKey } from './saveScope.js'
import { stepCareerFeaturesPhase } from '../engine/dayStep/careerFeaturesStep.js'
import { stepDailyRhythmPhase } from '../engine/dayStep/dailyRhythmStep.js'
import { stepDayCloseAccountingPhase } from '../engine/dayStep/dayCloseStep.js'
import { stepWeeklyTrackersPhase } from '../engine/dayStep/weeklyTrackersStep.js'
import { stepStoryPhase } from '../engine/dayStep/storyStep.js'
import { stepSocialPhase } from '../engine/dayStep/socialStep.js'
import { stepProgressionPhase, generateRankObjectives, OBJECTIVES_VERSION } from '../engine/dayStep/progressionStep.js'
import { stepJuniorAnalystsPhase, stepDeskCulturePhase } from '../engine/dayStep/deskLifeStep.js'
import { stepMdLimitPhase, stepFoundedFirmPhase } from '../engine/dayStep/complianceStep.js'
import { stepClientPortfolioPhase } from '../engine/dayStep/portfolioHealthStep.js'
import { stepPersonalMetricsPhase } from '../engine/dayStep/personalMetricsStep.js'
import { stepCommodityArcPhase, stepGeopoliticalCrisisPhase, stepWeatherPhase, stepEconomicSurprisePhase } from '../engine/dayStep/worldEventsStep.js'
import { currentPnL, totalEquity, getTradingEquity, creditNonTradingCash } from '../engine/pnl.js'
import { sfx } from '../utils/sound.js'
import { haptics } from '../utils/haptics.js'
import { track } from '../utils/analytics.js'
import {
  freshCohort as freshCareerCohort, stepCohort as stepCareerCohort,
  syncPlayerEquity as syncCareerCohortPlayer, rankedCohort as rankedCareerCohort,
  cohortIsCurrent, cohortReviewDue, holdCohortReview, COHORT_REVIEW_DAYS,
} from '../engine/careerCohort.js'
import { COHORT_PROMOTION, getPromotionStatus, seatChance, seatMeritFor, nextRankAfter } from '../engine/cohortPromotion.js'
import { getMandate, promoteMandate, rankLimitFloor, rankBookFloor } from '../engine/mandate.js'
import { chatterForPlayerTrade } from '../engine/cohortChatter.js'


import { SCHEDULED_EVENTS, SHOCK_EVENTS, EXTREME_EVENTS, SHOCK_DAILY_PROB, shockWeight, CITY_EVENTS } from '../engine/events.js'
import { calendarFor, upcomingScheduled } from './calendar.js'
import { VARIABLES, VARIABLE_KEYS } from '../engine/variables.js'
import { generateFleet, applyShippingDisruption, disruptByChokepoint } from '../engine/vessels.js'
import { rankById, RANK_IDS } from '../engine/ranks.js'
import { FIRMS, defaultFirmForCity, deskPoolForFirm, firmById } from '../data/firms.js'
import { COMMODITY_LIST } from '../engine/commodities.js'

import { initialiseCohort, stepCohort } from '../engine/cohort.js'
import { initialiseRivals, leaderboard } from '../engine/rivals.js'
import { playerSpecialisation } from '../engine/specialisation.js'
import { applySeed } from '../data/historicalSeeds.js'
import { articleFromEvent } from '../engine/commodTimes.js'
import { rollSocialEvent } from '../data/socialEvents.js'
import { checkAchievements } from '../engine/achievements.js'
import { rollRumours } from '../data/rumours.js'

import { ARCHETYPES } from '../data/archetypes.js'

import { isModifierActive } from '../engine/roguelite.js'
import { settleOption } from '../engine/options.js'
import { STARTING_BONUSES } from '../engine/metaProgression.js'
import { getEra, randomEraId } from '../data/eras.js'

const SAVE_PREFIX = 'commodex_save_'
const SAVE_INDEX = 'commodex_index'

// NaN/Infinity guard — use wherever financial math can produce bad values
const safeNum = (n, fallback = 0) => (isFinite(n) && !isNaN(n) ? n : fallback)

// Check if the KEY VARIABLE for a commodity supported a trade direction,
// independent of price outcome (which is affected by random shocks).
function variableSupportedTrade(pos, stateBefore, stateAfter) {
  const v0 = stateBefore.variables || {}
  const v1 = stateAfter.variables || {}
  const dir = pos.direction  // 'long' or 'short'
  const c = pos.commodityId
  try {
    if (c === 'CRUDE') {
      // OPEC compliance and inventory are primary drivers
      const opecMove = (v1.opec ?? v0.opec) - v0.opec
      const eiaMove = (v1.eia ?? v0.eia) - v0.eia
      const supported = dir === 'long' ? (opecMove > 0 || eiaMove < 0) : (opecMove < 0 || eiaMove > 0)
      return supported
    }
    if (c === 'NATGAS') {
      const storageMove = (v1.storage ?? v0.storage) - v0.storage
      return dir === 'long' ? storageMove < 0 : storageMove > 0
    }
    if (c === 'GOLD') {
      const rateMove = (v1.realRate ?? v0.realRate) - v0.realRate
      return dir === 'long' ? rateMove < 0 : rateMove > 0
    }
    if (c === 'COPPER') {
      const pmiMove = (v1.pmi ?? v0.pmi) - v0.pmi
      return dir === 'long' ? pmiMove > 0 : pmiMove < 0
    }
    if (c === 'WHEAT') {
      const bsMove = (v1.blackSea ?? v0.blackSea) - v0.blackSea
      const harvestMove = (v1.harvest ?? v0.harvest) - v0.harvest
      return dir === 'long' ? (bsMove > 0 || harvestMove < 0) : (bsMove < 0 && harvestMove > 0)
    }
  } catch {}
  return null  // unknown
}

// ---- Initial state factory ----

export function newCareer(opts = {}) {
  const { name, university, identity, trait, slot, negotiated, seedId, negotiationBonus = 0, archetypeId, modifierIds, cityId, startingBonusIds, eraId, demoMode, firmId } = opts
  const resolvedEra = getEra(eraId) ? eraId : randomEraId()
  // Roguelite: resolve archetype + modifiers + city (with safe fallbacks).
  const archetype = (() => {
    try { return ARCHETYPES.find(a => a.id === archetypeId) || null } catch { return null }
  })()
  const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0
  const history = generateHistory(seed)
  const archetypeCashMod = archetype?.startCash || 0
  const startingCash = 50_000 + (negotiated ? (negotiationBonus || 2_000) : 0) + archetypeCashMod
  // Graduate Recruitment picks the firm directly (any city, via ACCEPT
  // OFFER) — older/default callers (dev shortcuts, the first-time-trade
  // bypass) fall back to the city's entry-tier firm as before.
  const startFirm = firmId ? firmById(firmId) : defaultFirmForCity(cityId || 'LONDON')
  const startCity = startFirm?.city || cityId || 'LONDON'
  const startRank = rankById('intern')
  const dayIndex = 365 // we begin "today" right after the 365-day generated history
  // Identity replaces the old 3-trait system. Keep trait as alias for old saves.
  const resolvedIdentity = identity || (trait === 'sharp' ? 'instinctive' : trait === 'risk' ? 'disciplined' : trait === 'people' ? 'relationship' : 'disciplined')
  // Starting stats shaped by identity (archetype overrides if present)
  const startStats = archetype ? { ...archetype.startStats } : (() => {
    switch (resolvedIdentity) {
      case 'instinctive': return { ret: 0, risk: 10, decision: 10, knowledge: 25 }
      case 'disciplined': return { ret: 0, risk: 18, decision: 15, knowledge: 5 }
      case 'relationship': return { ret: 0, risk: 10, decision: 12, knowledge: 5 }
      case 'ambitious':    return { ret: 0, risk: 10, decision: 10, knowledge: 10 }
      default:             return { ret: 0, risk: 10, decision: 10, knowledge: 5 }
    }
  })()
  // Identity-specific starting personal metrics
  const startSatisfaction = resolvedIdentity === 'ambitious' ? 65 : 50
  const startSocial = resolvedIdentity === 'relationship' ? 65 : 50
  // Roguelite hook: Tight Book modifier halves bookSize at every rank.
  const modIds = Array.isArray(modifierIds) ? modifierIds : []
  const hasTightBook = modIds.includes('tight_book')
  const baseBookSize = startRank.bookSize || 10_000
  const effectiveBookSize = hasTightBook ? Math.round(baseBookSize / 2) : baseBookSize
  // Roguelite hook: archetype MD relationship modifier in starting city.
  const archetypeMdMod = archetype?.startMdRel || 0
  const startMdRel = { LONDON: 0, GENEVA: 0, SINGAPORE: 0, DUBAI: 0, HOUSTON: 0, CHICAGO: 0, NEW_YORK: 0, SHANGHAI: 0, SAO_PAULO: 0, LAGOS: 0 }
  startMdRel[startCity] = (startMdRel[startCity] || 0) + archetypeMdMod
  return {
    version: 2,
    slot,
    seed,
    era: resolvedEra,
    name, university, trait: resolvedIdentity, identity: resolvedIdentity,
    cash: startingCash,
    initialCash: startingCash,
    stats: startStats,
    rank: 'graduate',
    firmId: startFirm?.id || 'sterling',
    salary: startRank.salary || 22_000,
    // The live mandate: what this player is allowed to do. It starts at the
    // graduate seat's entitlement and only ever grows (quarterly reviews widen
    // it, promotions raise it to the next floor). Replaces the top-level
    // bookSize, which was the only limit with a live copy.
    mandate: { bookSize: effectiveBookSize, ...rankLimitFloor('graduate') },
    rankHistory: [],                     // ranks already served: [{ rankId, enteredDay, leftDay }]
    lastPromotionDay: dayIndex,          // the day the CURRENT rank began (career start for a new graduate)
    demoMode: !!demoMode,                // scripted run for filming — forces a day-7 promotion, never saves
    demoPromotionFired: false,
    cityId: startCity,
    dayIndex,
    history,                             // {priceHistory, variablesHistory, eventMarkers}
    prices: history.finalPrices,
    variables: history.finalVariables,
    // M2/M3 — the physical layer under crude, and the firm's imperfect view of it
    world: (() => {
      const physical = seedOilChain(seed)
      return { physical, intel: seedIntel(physical, seed, dayIndex) }
    })(),
    positions: [],                       // open positions
    cargoes: [],                         // M4 — physical obligations
    tenders: [],                         // M5 — sealed bids
    trips: [],                           // M6 — where the firm has sent you
    people: { rel: {} },                 // M5 — the cast's memory of you
    playLog: [],                         // M7 — behavioral playtest log
    lastQuarterAck: 0,                   // M7 — quarterly reviews sat
    closedTrades: [],                    // closed history
    careerTarget: null,                  // chosen career goal (CAREER hub tile)
    applications: [],                    // live job applications (careerMarket)
    editionsLog: [],                     // CommodTimes index snapshot per printed day
    workingOrders: [],                   // resting limit orders (trading terminal)
    followedFirms: [],                   // firms tracked on the career market
    journal: [],                         // narrative log
    eventLog: [],                        // event firings
    consumedShockIds: [],                // extremes that have fired (once flag)
    flags: { geoElevatedDays: 0, complianceWarning: 0, mdRel: startMdRel },
    // ---- Roguelite run state ----
    runState: {
      runId: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `run_${Date.now()}_${Math.floor(Math.random()*1e6)}`,
      archetypeId: archetype?.id || 'instinct',
      modifierIds: modIds,
      runStarted: Date.now(),
      runEnded: null,
      runEndReason: null,
      cityId: startCity,
      era: resolvedEra,
    },
    pendingCascades: [],                 // {triggerDay, offset, varDelta, priceImpact, log}
    fleet: generateFleet(seed + 7, dayIndex),
    daySummary: null,
    promotionPending: null,
    lastInsideTrackDay: null,            // networker "Inside Track": last colleague-tip day
    mood: 'focused',                     // current derived mood
    rivals: initialiseRivals(seed, resolvedEra).map((r, i) => ({  // 3 AI leaderboard competitors
      ...r,
      personality: (['trend_follower', 'contrarian', 'event_driven', 'macro_focused', 'fundamental'])[i % 5]
    })),
    ambientCityEvents: [],               // {day, cityId, text} small background flavour
    readingList: [],                     // CommodTimes bookmarks
    readArticles: [],                    // CommodTimes article IDs already read
    commodTimesLog: [],                  // generated articles
    societyPageLog: [],                  // fired Society Page template keys (prevents repeats)
    characterRelationships: {},          // charId → number (-10…10)
    cohort: initialiseCohort(seed),      // intern/graduate leaderboard peers
    careerCohort: null,                  // v2 firm-rank cohort (initialised lazily after newCareer returns)
    // Personal wellbeing metrics (0-100 gauges)
    careerSatisfaction: startSatisfaction,
    workFocus: 60,
    socialCapital: startSocial,
    wellbeing: 60,
    personalBests: {                     // Fix 5 tracker
      biggestWin: 0, biggestLoss: 0, bestDay: 0, worstDay: 0,
      longestWinStreak: 0, currentWinStreak: 0
    },
    annualReviewPending: null,           // F9: annual performance review data
    clientRequest: null,                 // F6: active client request
    pendingPromotion: null,              // promotion cinematic queued for EOD
    careerTimeline: [],                  // {day, kind, text} milestones
    thesisAccuracy: { correct: 0, total: 0 },
    feesPaid: 0,               // commission + clearing actually charged, lifetime
    lifetimeBonuses: 0,        // year-end bonuses actually settled into cash
    externalCash: 0,           // cumulative cash credited that is NOT trading P&L (engine/pnl.js)
    createdAt: Date.now(),
    lastPlayed: Date.now(),
    daysPlayed: 0,
    // F1: Crisis mode — 15% drawdown triggers recovery window
    peakEquity: startingCash,
    crisisMode: null,                    // { startDay, recoveryDeadline, triggerEquity, peakEquity }
    // F3: Research hints — early variable intel
    researchHints: [],                   // [{ key, hint, day }]
    // F5: Headhunter offer
    headhunterOffer: null,               // { firmId, newSalary, pitch }
    // F7: Junior trader (legacy mode — unlocks at Partner)
    juniorTrader: null,                  // { name, startDay, pnl, trades, rating, startCash }
    // F10: Historical seed
    seedId: seedId || 'baseline',
    // F2: Multi-day phased events
    activePhasedEvent: null,   // { eventId, startDay }
    // New features
    pricesAtDayStart: {},      // snapshot for P&L attribution
    regulatoryArc: null,       // { startDay, choices, resolved }
    socialEventToday: null,    // social calendar event for today
    recentSocialEvents: [],    // ids of recent social events (for variety)
    retired: false,            // retirement flag
    legacyScore: null,         // final legacy score on retirement
    // New features (Block 3)
    dailyPnLHistory: [],       // [{dayIndex, pnl}] — 365-day rolling P&L for calendar heatmap
    achievements: [],          // unlocked achievement IDs
    activeRumours: [],         // active desk rumours [{id, text, commodity, direction, truthRate, ...}]
    tradingPlan: null,         // {text, dayIndex} — today's pre-market plan
    foundedFirm: null,         // {name, focus, aum, teamSize, dayFounded, ageDays, returnPct}
    // New features (Block 4)
    weeklyForecasts: [],       // [{weekIndex, commodity, direction, magnitude, submittedDay, priceAtSubmit, scoredDay, actual, correct, score}]
    hotTake: null,             // {dayIndex, commodity, direction, priceNow}
    hotTakeHistory: [],        // [{dayIndex, commodity, direction, correct, priceBefore, priceAfter}]
    mdLimitBreach: null,       // {type, value, limit, message, breachDay, breachCount}
    mdSuspension: null,        // {startDay, endDay}
    mdBreachCount: 0,          // breaches in last 7 days
    mdLastBreachDay: null,     // day of most recent breach
    // New features (Block 8)
    tradingRules: [],          // [{id, text, category, createdDay}]
    ruleViolations: [],        // [{ruleId, dayIndex, text}]
    ruleStreak: 0,             // consecutive days all rules honoured
    // New features (Blocks 5-7)
    lastTradeDay: dayIndex,    // most recent day a trade was opened/closed
    // P0.1 — the day flow's position, persisted. It used to be component state
    // in App.jsx, which meant a reload or a trip to Markets rewound the day to
    // its first screen. Stamped with the day it belongs to: a stage from an
    // earlier day is stale and the flow reopens on the briefing.
    // Markets the player chose to follow, distinct from desk coverage (which
    // the firm decides). Empty by default — a watchlist you didn't build isn't one.
    watchlist: [],
    dayStage: 'brief',         // 'brief' | 'decision' | 'reaction' | 'result' | 'desk'
    dayStageDay: null,         // dayIndex dayStage was written on
    eventsResolvedDay: null,   // dayIndex today's scheduled events + shock were applied on
    weeklyChallenges: [],      // [{id, text, type, target, reward}] — reset each Monday
    completedChallenges: [],   // [{id, weekIndex, rewardStat, rewardAmount, dayIndex}]
    demotionWarningDays: 0,    // consecutive days below current rank stat floor
    // New features (missing 9)
    yearEndBonus: null,        // {yearNumber, bonusAmount, multiplier, grade, message, salary}
    colleagueIdea: null,       // {charName, commodity, direction, reasoning, confidence, sizePct, day}
    syndicateTrade: null,      // {commodity, direction, proposedBy, reasoning, poolSize, yourContribution, deadline, joined}
    commodityMemory: {},       // {commodityId: tradeCount} — market remembers crowding
    lastEconomicSurprise: null,// {id, title, beat, narrative, dayIndex}
    lastWeatherEvent: null,    // {kind, title, commodity, narrative, dayIndex}
    // Block 10
    activeArc: null,           // active commodity storyline arc
    completedArcs: [],         // completed arc ids
    completedNPCStories: [],   // completed NPC story ids
    lastRegimeLabel: null,     // last known macro regime label for change detection
    // New features (Block 9)
    factionScore: 0,           // -100 (flow) to +100 (macro) — shifts with trading behaviour
    faction: 'undecided',      // 'macro' | 'flow' | 'undecided'
    priceAlerts: [],           // [{id, commodity, targetPrice, direction, setDay, triggered}]
    researchNotes: [],         // [{weekIndex, commodity, text, submittedDay, scoredDay, correct, priceAtSubmit}]
    deskReaction: null,        // {type: 'celebrate'|'commiserate', text, tradeId} — shown on big trade close
    insiderOfferPending: null, // {commodity, direction, source, day} — MNPI test
    // Block 13
    juniorAnalysts: [],            // [{id, name, skill, hireDay, currentTask}]
    rankObjectives: null,          // {version, rank, startedDay, objectives[], promotionUnlocked} - this rank's work only
    clientPortfolios: [],          // multi-client mandate array
    pendingClientPortfolio: null,  // offer waiting for player accept/pass
    // Block 12
    geopoliticalCrisis: null,     // active geopolitical event card {id, headline, type, commodity, ...}
    completedGeopoliticalCrises: [], // ids of crises already seen
    deskCultureEvent: null,       // optional desk event {id, type, title, description, ...}
    difficultyMode: 'career',           // 'learning' | 'career' | 'challenge'
    tutorialProgress: { day: 1, dismissed: false, completedDays: [] },
    priceHistory: {},                // { CRUDE: [p1,p2,...], ... } — ring buffer, last 10 prices per commodity
    streakData: { current: 0, longest: 0, lastResult: null }, // win/loss streak tracking
    commodityMastery: { CRUDE: 0, NATGAS: 0, GOLD: 0, COPPER: 0, WHEAT: 0 }, // 0–100 mastery per commodity
    // Bankruptcy / equity tracking
    bankrupt: false,
    startingEquity: 50_000 + (negotiated ? (negotiationBonus || 2_000) : 0), // snapshot for benchmark comparison
    equityHistory: [],               // [{day, equity}] for equity curve
    // Market storyline engine
    activeStorylines: [],            // [{id, commodityId, startDay, resolved, outcome}]
    seenStorylineIds: [],            // to avoid repeats
    marcusWebbId: null,              // stable id for Marcus Webb rival (generated once)
    // Anti-farming / balance mechanics
    tradesClosedToday: 0,            // reset each day; used for diminishing returns on stat gains
    lowEquityDays: 0,                // consecutive days below 25% of starting equity
    pendingFiring: null,             // { day, reason, equityAtTrigger } firing warning card
    daysAtDeskBottom: 0,             // consecutive days at last place on leaderboard
    commodityStreaks: {},             // { commodityId: { recent: [bool], wins, total } }
    // Weekly rhythm
    weeklyState: 'call',             // 'call' | 'playing' | 'reckoning'
    reputation: 0,                    // -20..+20 desk/street reputation, moved by life events
    weekEvents: [],                  // events accumulated during auto-advance
    weekDayProgress: 0,              // how many days have auto-advanced this week (0-3)
  }
}

// Wraps newCareer to apply starting bonuses post-construction.
function _applyStartingBonuses(state, startingBonusIds) {
  if (!Array.isArray(startingBonusIds) || !startingBonusIds.length) return state
  let s = state
  for (const id of startingBonusIds) {
    const bonus = STARTING_BONUSES?.[id]
    if (bonus?.apply) { try { s = bonus.apply(s) || s } catch {} }
  }
  return s
}

// Initialise the v2 career cohort if the state doesn't have one yet. Called
// lazily by the daily reducer so existing saves migrate on next play.
function _ensureCareerCohort(state) {
  // A cohort belongs to one (firm, rank). Missing, or left over from a rank
  // the player has since been promoted out of, it is rebuilt - a Trader must
  // never be ranked against the Graduate class they started with.
  if (cohortIsCurrent(state)) return state
  return { ...state, careerCohort: freshCareerCohort(state, getTradingEquity(state)) }
}

export function newCareerWithSeed({ name, university, identity, trait, slot, negotiated, seedId, negotiationBonus = 0, archetypeId, modifierIds, cityId, startingBonusIds, eraId }) {
  const base = newCareer({ name, university, identity, trait, slot, negotiated, seedId, negotiationBonus, archetypeId, modifierIds, cityId, startingBonusIds, eraId })
  const withBonuses = _applyStartingBonuses(base, startingBonusIds)
  if (seedId && seedId !== 'baseline') return applySeed(withBonuses, seedId)
  return withBonuses
}

// ---- Reducer ----

// Exported (in addition to being used internally by useReducer in
// StoreProvider) so tests can dispatch actions against it directly without
// rendering React — see test/helpers/loadStore.mjs.
export function reducer(state, action) {
  switch (action.type) {
    case 'START_DAY': {
      // Career v2 — lazily init + step the cohort every day so the sidebar
      // shows fresh per-day equity. Step uses a small market-correlated
      // component so a market move pulls the whole cohort with it.
      const ensured = _ensureCareerCohort(state)
      const cohortWithMe = syncCareerCohortPlayer(ensured.careerCohort, getTradingEquity(ensured))
      const dailyMarketRet = (() => {
        try {
          const prices = state.prices, prev = state.pricesAtDayStart || prices
          const ids = Object.keys(prices).slice(0, 5)
          let sum = 0
          for (const id of ids) sum += ((prices[id] - prev[id]) / (prev[id] || 1)) || 0
          return sum / Math.max(1, ids.length)
        } catch { return 0 }
      })()
      let steppedCohort = stepCareerCohort(cohortWithMe, 1, dailyMarketRet, state.dayIndex || 0)

      // The cohort review: every COHORT_REVIEW_DAYS from the day the cohort was
      // formed (the day the player entered the rank). It is the one moment the
      // counters move - each member's consecutive quarters in the promotion
      // band, the player's quarters at the bottom, and the roll for whether a
      // seat has opened at the next rank. Nothing else writes them.
      //
      // The gossip / lunch / night-out / narrative-arc / rivalry / NPC-life
      // flags that used to ride along with the review were write-only: computed
      // every day, read by no screen and cleared by no reducer, so several
      // latched themselves permanently off after one fire. They are gone.
      let cohortQuartersAtBottom = state.cohortQuartersAtBottom || 0
      let cohortSlotOpen = state.cohortSlotOpen || false
      let cohortSeatFailures = state.cohortSeatFailures || 0
      let pendingPromotion = state.pendingPromotion || null
      const promoCfg = COHORT_PROMOTION[state.rank || 'graduate']
      if (promoCfg && cohortReviewDue(steppedCohort, state.dayIndex)) {
        steppedCohort = holdCohortReview(steppedCohort, promoCfg.topN, state.dayIndex)
        try {
          const ranked = rankedCareerCohort(steppedCohort)
          const me = ranked.find(r => r.isPlayer)
          if (me) {
            cohortQuartersAtBottom = me.position >= Math.ceil(ranked.length * 0.8) ? cohortQuartersAtBottom + 1 : 0
          }
          // Seat roll - only the ranks that have one (Junior and up). A seat that
          // has opened stays open until it is used. The chance is the rank's
          // base chance per review, plus bad-luck protection (every review at
          // which the player was ready for everything BUT the seat, and none
          // opened, raises it - certain after `seatGuaranteeAfter` of them),
          // plus a small merit edge (see cohortPromotion.seatChance). Seeded on
          // (career, rank, review number): it gates promotion, so it used to be a
          // bare Math.random and the same career could promote or not on a coin
          // toss. The failure count only advances for a player who is genuinely
          // waiting on the seat, so nobody banks protection they have not earned.
          if (promoCfg.slotOpenPerYear != null && !cohortSlotOpen) {
            const asReviewed = getPromotionStatus({
              ...ensured, careerCohort: steppedCohort, cohortSlotOpen: false, dayIndex: state.dayIndex,
            })
            const merit = seatMeritFor({
              position: asReviewed.requirements?.cohortBand.position,
              objectivesComplete: asReviewed.objectives.complete,
            })
            const chance = seatChance(state.rank, cohortSeatFailures, merit)
            const slotRng = mulberry32((state.seed + RANK_IDS.indexOf(state.rank) * 131 + (steppedCohort.reviewsHeld || 0) * 7919) >>> 0)
            if (slotRng() < chance) cohortSlotOpen = true
            else if (asReviewed.readyExceptSeat) cohortSeatFailures += 1
          }
        } catch {}
      }

      // Promotion is decided EVERY day by the one canonical evaluator - not only
      // on review days - so the day a screen says READY is the day the ceremony
      // appears. (It used to be queued only at review boundaries while the
      // screens computed their own opinion of eligibility.) A promotion queued
      // under older rules that the evaluator no longer supports is withdrawn
      // rather than left to hang on a ceremony that cannot be confirmed.
      try {
        const promo = getPromotionStatus({
          ...ensured, careerCohort: steppedCohort, cohortSlotOpen, dayIndex: state.dayIndex,
        })
        // Two ceremonies are honoured without the evaluator: the scripted demo,
        // and a promotion a save had already earned under the rules that
        // preceded the desk-review ladder (migrateCareer marks it).
        if (pendingPromotion && pendingPromotion.reason !== 'demo' && pendingPromotion.reason !== 'earned_legacy'
          && (!promo.eligible || pendingPromotion.id !== promo.nextRankId)) {
          pendingPromotion = null
        }
        if (!pendingPromotion && promo.eligible && promo.nextRankId) {
          // Shape must match what PromotionScreen/CONFIRM_PROMOTION read:
          // id, label, cityId. Cohort promotions don't relocate the player -
          // city moves are a separate mechanic.
          pendingPromotion = {
            id: promo.nextRankId,
            label: promo.nextRankLabel,
            cityId: null,
            cohortPosition: promo.requirements.cohortBand.position,
            reason: 'cohort_gate',
          }
        }
      } catch (e) {
        // Fail-soft — never crash daily tick
      }
      // Manage-out and partner retirement used to fire here into
      // `pendingManageOut` / `pendingPartnerRetirement`. Both were inert: no
      // screen read either field and no reducer cleared them, so manage-out
      // escalated silently to "fired" and stopped there, and the same named
      // partner could retire every quarter forever because retirements were
      // never recorded and partners never aged. Removed rather than left
      // running — checkManageOut in engine/cohortPromotion.js is still there,
      // and wiring a real consequence to it is a design job, not a flag.
      // Demo mode — force a promotion on day 7 regardless of the real cohort
      // gate, so a scripted filming run always hits the ceremony beat. Fires
      // once per run; the normal gate takes back over afterward.
      let demoPromotionFired = state.demoPromotionFired || false
      if (state.demoMode && !pendingPromotion && !demoPromotionFired && (state.daysPlayed || 0) >= 7) {
        const next = nextRankAfter(state.rank || 'intern')
        if (next) {
          pendingPromotion = { id: next.id, label: next.label, cityId: null, cohortPosition: null, reason: 'demo' }
          demoPromotionFired = true
        }
      }
      // Removed with the rest of the write-only stratum: the weekly gossip /
      // lunch / night-out rolls, the daily narrative-arc roll, the rivalry arc
      // and the NPC life event. Between them they burned five unseeded
      // Math.random draws per advanced day to set fields nothing rendered, and
      // three of them were guarded by `if (!flag)` against a flag nothing ever
      // cleared — so the first roll that landed switched the system off for the
      // rest of the career. The four multi-year arcs in engine/careerArcs.js
      // could therefore deliver at most one arc per career, unseen.
      state = {
        ...ensured,
        careerCohort: steppedCohort,
        pendingPromotion,
        demoPromotionFired,
        cohortQuartersAtBottom,
        cohortSlotOpen,
        cohortSeatFailures,
      }
      // continue with original logic
      const cal = calendarFor(state.dayIndex)
      const upcoming = upcomingScheduled(state)
      const enrichedCalendar = { ...cal, upcoming }
      // Networker archetype ("Inside Track"): once every 5+ days a colleague
      // slips you a directional tip on a commodity from your desk's pool.
      // Deterministic on (seed, day) so replays are reproducible.
      let lastInsideTrackDay = state.lastInsideTrackDay
      const daysSinceTip = lastInsideTrackDay == null ? Infinity : (state.dayIndex - lastInsideTrackDay)
      if (state.runState?.archetypeId === 'networker' && daysSinceTip >= 5) {
        try {
          const pool = deskPoolForFirm(state.firmId)
          if (pool.length > 0) {
            lastInsideTrackDay = state.dayIndex
          }
        } catch {}
      }
      // Snapshot prices at start of day for P&L attribution
      const pricesAtDayStart = { ...state.prices }
      // Roll social event (~15% chance per day)
      let socialEventToday = state.socialEventToday
      if (!socialEventToday) {
        try { socialEventToday = rollSocialEvent(state) || null } catch { socialEventToday = null }
      }
      // Roll rumours (~20% chance per day)
      let activeRumours = state.activeRumours || []
      try {
        const newRumours = rollRumours({ ...state, activeRumours }) || []
        if (newRumours.length > 0) activeRumours = [...activeRumours, ...newRumours].slice(-4)
      } catch {}
      return {
        ...state,
        calendar: enrichedCalendar,
        lastInsideTrackDay,
        daySummary: null,
        pricesAtDayStart,
        socialEventToday,
        activeRumours,
      }
    }

    case 'OPEN_POSITION': {
      // payload: { commodityId, direction, sizePct, leverage, reasoning, stopLoss?, takeProfit?, thesis? }
      //   or a CONTRACT order from the trading terminal:
      //   { commodityId, direction, contract: { lots, code, month, price, notional, margin, tickVal, spec } }
      // A futures order is sized in lots, not in a percentage of equity, and
      // is gated by margin and VaR rather than by the book cap — futures are
      // inherently leveraged, so a leverage selector would be fiction. The
      // resulting position still carries notional and qty on the same basis
      // as every other position, so P&L, closing and the archive are unchanged.
      const { commodityId, direction, sizePct, leverage, reasoning, stopLoss, takeProfit, thesis } = action.payload
      // Rank caps (defense-in-depth). TradeModal already clamps the sliders and
      // gates submit on the position count, but a modified/racy client could
      // exceed the desk's limits — so enforce them here at the reducer.
      // What THIS player may do right now - the rank's floor plus anything
      // earned above it - not the rank table read directly.
      const mandate = getMandate(state)
      // The desk head's suspension is absolute while it runs: no new risk,
      // at any size. Enforced here as well as surfaced on the ticket, so a
      // stale or modified client cannot trade through a stand-down.
      if (mdSuspensionActive(state)) return state
      // Position-count cap: hard reject (no-op the dispatch).
      if (state.positions.length >= mandate.maxPositions) return state
      // Size/leverage caps: clamp (don't reject) so a slightly-stale slider
      // right after a rank change is capped rather than hard-failing.
      const effSizePct  = Math.min(sizePct, mandate.maxSizePct)
      const effLeverage = Math.min(leverage, mandate.maxLeverage)
      const equity = state.cash + currentPnL(state)
      // bookSize is a hard ceiling on any single position: the live per-state
      // book (rank progression × firm bookMult × quarterly reviews, and halved
      // by the Tight Book run modifier) rather than the raw rank default, so the
      // book figure actually bites and run modifiers keep their teeth.
      const bookCap = mandate.bookSize
      const contract = action.payload.contract || null
      let notional, entryPrice, qty, contractUsed = null
      if (contract) {
        // A futures order is judged by the engine, not by the client: it is
        // re-priced from the contract spec and the live market and held to every
        // limit the ticket shows (slots, margin, desk VaR, the live book, the
        // leverage cap) - reject rather than clamp, because a half-filled
        // futures order is not a thing. An order past what the MD is
        // comfortable with, but inside those limits, goes through only if the
        // player acknowledged the breach on the ticket.
        const verdict = checkContractOrder(state, commodityId, contract.lots, contract.price,
          { acknowledged: !!action.payload.acknowledgeMdBreach })
        if (!verdict.ok) return state
        notional = verdict.ticket.notional
        // The engine's own figures, never the client's.
        contractUsed = { ...contract, margin: verdict.ticket.margin, notional }
        entryPrice = contract.price
        qty = notional / entryPrice
      } else {
        notional = (equity * (effSizePct / 100)) * effLeverage
        if (bookCap != null) notional = Math.min(notional, bookCap)
        // The slider path has no confirmation step to warn on, so the MD's
        // single-position comfort (in 1-day VaR) is a clamp here, like the size cap.
        notional = Math.min(notional, mdMaxNotional(state, commodityId))
        // M7 — a live Market Window fills at the price on the session tape,
        // the one the player actually clicked. Every other caller leaves
        // this undefined and fills at the day's mark as always.
        entryPrice = action.payload.entryPriceOverride ?? state.prices[commodityId]
        qty = notional / entryPrice
      }
      const finalReasoning = reasoning?.trim() || 'No written reasoning provided.'
      // Roguelite: Iron Stomach — stop-losses are disabled for the whole run.
      const stopsDisabled = isModifierActive(state, 'no_stop_loss')
      const pos = {
        // Derived from career state, not the clock. This id is persisted on
        // every closed trade, so a wall-clock id meant two replays of the same
        // seed produced different archives. The trio is unique within a career:
        // the day, how many tickets have ever been written, and the market.
        id: `pos-${state.dayIndex}-${(state.closedTrades?.length || 0) + (state.positions?.length || 0)}-${commodityId}`,
        commodityId, direction, sizePct: effSizePct, leverage: effLeverage,
        entryPrice, qty, notional, reasoning: finalReasoning,
        // Contract metadata — present only on futures orders from the terminal.
        lots: contractUsed?.lots ?? null,
        contractCode: contractUsed?.code ?? null,
        contractMonth: contractUsed?.month ?? null,
        margin: contractUsed?.margin ?? null,
        tickVal: contractUsed?.tickVal ?? null,
        openedDay: state.dayIndex,
        // The rank this was opened at. It stays on the trade for good (the
        // closed record is a copy of the position), and is what lets a rank's
        // objectives count only the work done in that seat.
        openedAtRankId: state.rank,
        recordedVars: { ...state.variables },
        // F7: Optional auto-close levels (as % move from entry, e.g. 0.05 = 5%)
        stopLoss:   stopsDisabled ? null : (stopLoss ?? null),
        takeProfit: takeProfit ?? null,
        thesis:     thesis     ?? null
      }
      // Soft reasoning bonus: longer notes earn knowledge
      const reasoningBonus = finalReasoning.length >= 60 ? 2 : finalReasoning.length >= 20 ? 1 : 0
      const statsWithBonus = reasoningBonus > 0
        ? { ...state.stats, knowledge: (state.stats.knowledge || 0) + reasoningBonus }
        : state.stats
      const journal = [...state.journal, { day: state.dayIndex, kind: 'open', text: `Opened ${direction} ${commodityId} ${effSizePct}% @ ${entryPrice.toFixed(2)} — ${finalReasoning}` }]
      // Commission + clearing, charged at the rate the ticket quoted. The
      // terminal has always displayed "COMMISSION + CLEARING" on every
      // futures ticket and nothing ever debited it, so every round trip was
      // free — a costless-execution lesson for players who will one day pay
      // real brokerage. Only contract orders carry a lot count, and only
      // contract tickets ever quoted a fee, so percentage-sized positions
      // stay unaffected.
      const openFees = ticketFees(pos.lots)
      return { ...state, positions: [...state.positions, pos], journal, stats: statsWithBonus,
        cash: state.cash - openFees, feesPaid: (state.feesPaid || 0) + openFees,
        lastTradeDay: state.dayIndex }
    }

    case 'CLOSE_POSITION': {
      const pos = state.positions.find(p => p.id === action.id)
      if (!pos) return state

      // Compute PnL based on position type
      let exitPrice, move, pnl
      if (pos.type === 'spread') {
        const curA = state.prices[pos.legA]
        const curB = state.prices[pos.legB]
        const pnlA = curA && pos.entryPriceA ? safeNum(((curA - pos.entryPriceA) / pos.entryPriceA) * pos.notional, 0) : 0
        const pnlB = curB && pos.entryPriceB ? safeNum(((curB - pos.entryPriceB) / pos.entryPriceB) * pos.notional, 0) : 0
        pnl = safeNum(pnlA - pnlB, 0)
        exitPrice = curA  // for display
        move = safeNum(pnl / pos.notional, 0)
        const newCash = safeNum(state.cash + pnl, state.cash)
        const closed = { ...pos, exitPrice, exitDay: state.dayIndex, pnl }
        const journal = [...state.journal, {
          day: state.dayIndex, kind: 'close',
          text: `Closed spread ${pos.legA}/${pos.legB} — P&L $${pnl.toFixed(2)}`
        }]
        return { ...state, cash: newCash, positions: state.positions.filter(p => p.id !== action.id), closedTrades: [...state.closedTrades, closed], journal }
      }
      if (pos.type === 'option') {
        // Options that are manually closed early get intrinsic value
        exitPrice = state.prices[pos.commodityId]
        const settlement = settleOption(pos, exitPrice)
        pnl = safeNum(settlement.pnl, 0)
        move = safeNum(pnl / pos.notional, 0)
        const newCash = safeNum(state.cash + settlement.payoff, state.cash)
        const closed = { ...pos, exitPrice, exitDay: state.dayIndex, pnl }
        const journal = [...state.journal, {
          day: state.dayIndex, kind: 'close',
          text: `Closed ${pos.optionKind} option ${pos.commodityId} early — P&L $${pnl.toFixed(2)}`
        }]
        return { ...state, cash: newCash, positions: state.positions.filter(p => p.id !== action.id), closedTrades: [...state.closedTrades, closed], journal }
      }

      exitPrice = state.prices[pos.commodityId]
      move = (exitPrice - pos.entryPrice) / pos.entryPrice
      pnl = safeNum(move * pos.notional * (pos.direction === 'long' ? 1 : -1), 0)
      // The closing side of the commission the ticket quoted at open. Charged
      // against cash rather than folded into pnl, so the trade's recorded P&L
      // stays the market's answer and the cost of dealing stays visible as a
      // cost. Zero for percentage-sized positions, which carry no lots.
      const closeFees = ticketFees(pos.lots)
      const newCash = safeNum(state.cash + pnl - closeFees, state.cash)
      const closed = {
        ...pos, exitPrice, exitDay: state.dayIndex, pnl,
        retrospective: variableRetrospective(state, pos)
      }
      const stats = { ...state.stats }
      // return score: pnl as % of starting equity
      const retGain = (pnl / state.initialCash) * 100
      stats.ret = (stats.ret || 0) + retGain

      // decision quality based on whether cited variable moved as predicted
      if (closed.retrospective && closed.retrospective.score != null) {
        stats.decision = (stats.decision || 0) + closed.retrospective.score
      }

      // Diminishing returns: each subsequent trade in a day gives less stats
      const tradeNum = (state.tradesClosedToday || 0) + 1
      const qualityMult = tradeNum === 1 ? 1.0 : tradeNum === 2 ? 0.75 : tradeNum === 3 ? 0.5 : 0.25

      // risk score: profitable trades +1.5, losing trades -2.0 — scaled by diminishing returns
      stats.risk = clamp((stats.risk || 65) + (pnl > 0 ? 1.5 : -2.0) * qualityMult, 0, 150)

      // knowledge: profitable +3, losing +1 — scaled by diminishing returns
      stats.knowledge = (stats.knowledge || 0) + Math.round((pnl > 0 ? 3 : 1) * qualityMult)

      // F5: Commodity specialisation bonus
      const specBonus = (() => {
        try {
          const spec = playerSpecialisation(state)
          if (spec && pos.commodityId === spec.commodityId) return spec.decisionBonus
        } catch {}
        return 0
      })()
      if (specBonus > 0) stats.decision = (stats.decision || 0) + specBonus

      // F7: Macro thesis — if thesis written and trade profitable, award decision bonus
      if (pos.thesis && pos.thesis.length >= 20 && pnl > 0) {
        stats.decision = (stats.decision || 0) + 3
      }

      // Thesis accuracy tracking
      const thesisAccuracy = { ...(state.thesisAccuracy || { correct: 0, total: 0 }) }
      if (pos.thesis && pos.thesis.length >= 20) {
        thesisAccuracy.total = (thesisAccuracy.total || 0) + 1
        // Grade on VARIABLE movement, not PnL — this separates skill from luck.
        // The baseline is the variables stamped on the position when it was
        // OPENED (pos.recordedVars); the comparison is where they stand now.
        // This used to read `closed.retrospective?._vars`, a key no producer
        // ever set, so it fell back to the current variables on BOTH sides and
        // compared the state against itself — every move was exactly zero,
        // every direction test came out false (not null, so the pnl fallback
        // never applied), and the grader reported a permanent 0%: measured
        // 0 correct out of 243 thesis trades over 730 days. Positions from
        // before recordedVars existed have no baseline, so they fall through
        // to the pnl fallback rather than being scored as wrong.
        const openVars = pos.recordedVars
        const varSupported = openVars
          ? variableSupportedTrade(pos, { variables: openVars }, state)
          : null
        const thesisCorrect = varSupported !== null ? varSupported : (pnl > 0)
        if (thesisCorrect) thesisAccuracy.correct = (thesisAccuracy.correct || 0) + 1
      }
      const journal = [...state.journal, { day: state.dayIndex, kind: 'close', text: `Closed ${pos.commodityId} ${pos.direction} @ ${exitPrice.toFixed(2)} — P&L $${pnl.toFixed(2)}${pos.thesis && pnl > 0 ? ' · thesis verified +3 decision' : ''}` }]
      // Personal best tracker
      const pb = { ...(state.personalBests || { biggestWin:0, biggestLoss:0, bestDay:0, worstDay:0, longestWinStreak:0, currentWinStreak:0 }) }
      let brokeBest = null
      if (pnl > 0 && pnl > pb.biggestWin) { pb.biggestWin = pnl; brokeBest = 'biggestWin' }
      if (pnl < 0 && pnl < pb.biggestLoss) { pb.biggestLoss = pnl; brokeBest = 'biggestLoss' }
      if (pnl > 0) {
        pb.currentWinStreak = (pb.currentWinStreak || 0) + 1
        if (pb.currentWinStreak > pb.longestWinStreak) {
          pb.longestWinStreak = pb.currentWinStreak
          if (!brokeBest) brokeBest = 'longestWinStreak'
        }
      } else if (pnl < 0) {
        pb.currentWinStreak = 0
      }
      // Career timeline entry for notable trades
      const careerTimeline = [...(state.careerTimeline || [])]
      const isCareerDefining = Math.abs(pnl) > 25000
      if (Math.abs(pnl) > 10000) {
        const tradeName = careerTradeName(pnl, pos, state)
        careerTimeline.push({
          day: state.dayIndex,
          kind: pnl > 0 ? 'big_win' : 'big_loss',
          text: isCareerDefining
            ? `"${tradeName}" — ${pnl > 0 ? 'Made' : 'Lost'} ${fmtMoneyAbs(pnl)} on ${pos.commodityId}`
            : `${pnl > 0 ? 'Scored' : 'Lost'} ${fmtMoneyAbs(pnl)} on ${pos.commodityId}`,
          tradeName: isCareerDefining ? tradeName : null
        })
      }
      // Block 9: Desk reaction for big trades
      let deskReaction = null
      if (pnl >= 10000) {
        const CELEBRATE = [
          `The desk looks up. Someone nods in your direction. That ${pos.commodityId} trade will be remembered.`,
          `Your colleague leans over: "That's a clean exit. Well done." The mentor says nothing, but you catch a half-smile.`,
          `Word travels fast. Two people from the other side of the floor have already mentioned it.`,
          `The room feels a little different for a moment. You earned that one.`
        ]
        deskReaction = { type: 'celebrate', text: CELEBRATE[Math.floor(pnl / 5000) % CELEBRATE.length], tradeId: pos.id }
      } else if (pnl <= -8000) {
        const COMMISERATE = [
          `Nobody says anything directly. The silence is the message.`,
          `Your colleague glances over, then back at their screen. The mentor is looking the other way.`,
          `The desk has seen bad days before. They'll let it go — this time.`,
          `A quiet word from your mentor at end of day: "Write it up. Don't carry it."`
        ]
        deskReaction = { type: 'commiserate', text: COMMISERATE[Math.floor(Math.abs(pnl) / 3000) % COMMISERATE.length], tradeId: pos.id }
      }

      // Block 9: Faction score update — longer holds push macro, quick closes push flow
      const holdDays = state.dayIndex - (pos.openedDay || state.dayIndex)
      const hasThesis = !!(pos.thesis && pos.thesis.length >= 20)
      let newFactionScore = clamp((state.factionScore || 0) + (holdDays >= 5 ? 3 : holdDays >= 2 ? 1 : -2) + (hasThesis ? 2 : -1), -100, 100)
      let newFaction = state.faction
      if (newFactionScore >= 30) newFaction = 'macro'
      else if (newFactionScore <= -30) newFaction = 'flow'
      else newFaction = 'undecided'

      // Lightweight flash payload — UI reads & auto-clears after animation
      const tradeFlash = {
        id: `flash-${Date.now()}`,
        commodityId: pos.commodityId,
        direction: pos.direction,
        pnl,
        move,
        brokeBest,
        day: state.dayIndex,
        narrative: flashNarrative(pnl, pos),
        isCareerDefining,
        tradeName: isCareerDefining ? careerTradeName(pnl, pos, state) : null,
        // Post-mortem data
        entryDay: pos.openedDay,
        exitDay: state.dayIndex,
        entryPrice: pos.entryPrice,
        exitPrice,
        retrospective: closed.retrospective,
        reasoning: pos.reasoning,
        holdingDays: state.dayIndex - pos.openedDay
      }
      // Career 50 #1 — cohort chatter on trade close. 35% chance a cohort
      // member reacts (otherwise the toast spam gets old).
      let cohortChatter = state.cohortChatter || null
      // Seeded on the position being closed, so replaying a career produces
      // the same desk reactions rather than a different set each run. The
      // stream is handed to chatterForPlayerTrade too — it defaults to
      // Math.random otherwise, which would reintroduce the same problem one
      // call deeper.
      const chatterRng = mulberry32((state.seed + state.dayIndex * 601 + (pos.openedDay || 0) * 31) >>> 0)
      if (state.careerCohort && chatterRng() < 0.35) {
        try {
          const msg = chatterForPlayerTrade(state.careerCohort,
            { pnl, direction: pos.direction, commodityId: pos.commodityId, day: state.dayIndex }, chatterRng)
          if (msg) cohortChatter = msg
        } catch {}
      }
      return {
        ...state,
        cash: newCash,
        feesPaid: (state.feesPaid || 0) + closeFees,
        positions: state.positions.filter(p => p.id !== action.id),
        closedTrades: [...state.closedTrades, closed],
        stats, journal,
        personalBests: pb,
        tradeFlash,
        careerTimeline,
        deskReaction,
        factionScore: newFactionScore,
        faction: newFaction,
        lastTradeDay: state.dayIndex,
        thesisAccuracy,
        tradesClosedToday: (state.tradesClosedToday || 0) + 1,
        cohortChatter,
        commodityStreaks: (() => {
          const streaks = { ...(state.commodityStreaks || {}) }
          const cid = pos.commodityId
          const prev = streaks[cid] || { recent: [] }
          const recent = [...prev.recent, pnl > 0].slice(-10)  // keep last 10
          streaks[cid] = { recent, wins: recent.filter(Boolean).length, total: recent.length }
          return streaks
        })(),
      }
    }
    case 'CLEAR_TRADE_FLASH':
      return { ...state, tradeFlash: null }

    case 'APPLY_EVENT': {
      // immediate application of an event.apply() result. The market
      // arithmetic — variables, prices, the cascade schedule, the physical
      // chain effect and the print's belief correction — lives in
      // dayResolve.applyResultToMarket, which the session preview runs too, so
      // PLAY and SIM cannot disagree on a close. What stays here is only what
      // never reaches a price: the log, the newspaper, and the fleet.
      const { result, source } = action
      const applied = applyResultToMarket(state, result)
      const eventLog = [...state.eventLog, { day: state.dayIndex, source, label: result.log }]
      // Publish an article to CommodTimes — reads the PRE-event variables.
      const article = articleFromEvent({ source, result, label: result.log }, { ...state, variables: { ...state.variables } })
      const commodTimesLog = [...(state.commodTimesLog || []), article]
      if (commodTimesLog.length > 400) commodTimesLog.splice(0, commodTimesLog.length - 400)
      // apply shipping disruption side-effects via chokepoint tags
      let fleet = state.fleet
      if (source === 'suez_closure') {
        fleet = disruptByChokepoint(fleet, 'suez', 'divert', 'Suez Canal closure — rerouted via Cape of Good Hope')
      } else if (source === 'hormuz_incident' || source === 'hormuz') {
        fleet = disruptByChokepoint(fleet, 'hormuz', 'delay', 'Strait of Hormuz incident — transit halted')
      } else if (source === 'hurricane_gom') {
        fleet = disruptByChokepoint(fleet, 'gom', 'delay', 'Gulf hurricane — port operations suspended')
      } else if (source === 'black_sea' || source === 'blackSea') {
        fleet = disruptByChokepoint(fleet, 'bosphorus', 'delay', 'Black Sea disruption — Bosphorus transit restricted')
      } else if (source === 'malacca') {
        fleet = disruptByChokepoint(fleet, 'malacca', 'delay', 'Malacca Strait congestion — vessels queuing')
      } else if (source === 'ship_strike' || source === 'panama') {
        // Seeded per (career, day): which vessels a strike catches changes
        // freight economics, so an unseeded coin flip per ship meant the same
        // event produced a different fleet on every replay.
        const strikeRng = mulberry32((state.seed + state.dayIndex * 4231) >>> 0)
        fleet = applyShippingDisruption(fleet, () => strikeRng() < 0.4, 'delay', 'Industrial action — port labour disrupted')
      }
      return { ...applied, eventLog, fleet, commodTimesLog }
    }

    // ── M3: the information game ──────────────────────────────────────────
    // ASK OPERATIONS — accurate, lands tomorrow through the normal day step
    // and the derived inbox. One request in flight at a time.
    case 'INTEL_ASK_OPS': {
      if (!state.world?.intel) return state
      const intel = askOperations(state.world.intel, action.node, state.dayIndex)
      if (intel === state.world.intel) return state
      return { ...state, world: { ...state.world, intel } }
    }
    // M4 — the delegated call at the anchorage. Applies the choice to the
    // active cargo; the voyage carries the consequences from here. A small
    // career trace lands in the timeline; the MD forms an opinion at settle.
    case 'CARGO_DECISION': {
      const cargoes = state.cargoes || []
      const last = cargoes[cargoes.length - 1]
      if (!last || last.status !== 'decisionPending') return state
      const decided = decideCargo(last, action.choice, state.dayIndex)
      if (decided === last) return state
      const careerTimeline = [...(state.careerTimeline || []), {
        day: state.dayIndex, kind: 'cargo-call',
        text: `${last.vessel}: ${action.choice === 'wait' ? 'held for the berth'
          : action.choice === 'lighter' ? 'lightered offshore' : 'sold at anchor'} at Rotterdam.`,
      }]
      // Answering your own delegated call is what Ops remembers you for.
      const people = applyRelDeltas(state.people, { ops: 1 })
      return { ...state, cargoes: [...cargoes.slice(0, -1), decided], careerTimeline, people }
    }
    // M5 — the sealed bid. One number, committed before the answer is
    // known. Only while the tender is open; re-submitting overwrites until
    // the close.
    case 'TENDER_SUBMIT_BID': {
      const tenders = state.tenders || []
      const t = tenders[tenders.length - 1]
      if (!t || t.status !== 'open' || !(action.price > 0)) return state
      const bid = +(+action.price).toFixed(2)
      const updated = { ...t, playerBid: bid, declined: false,
        events: t.playerBid == null
          ? [...t.events, { day: state.dayIndex,
              text: `Sealed bid submitted: ${bid.toFixed(2)}/bbl delivered. Your mentor countersigned. Now you wait like everyone else.` }]
          : t.events.map((e, i) => i === t.events.length - 1 && e.text.startsWith('Sealed bid')
              ? { ...e, text: `Sealed bid submitted: ${bid.toFixed(2)}/bbl delivered. Your mentor countersigned. Now you wait like everyone else.` } : e) }
      const careerTimeline = t.playerBid == null
        ? [...(state.careerTimeline || []), { day: state.dayIndex, kind: 'tender-bid',
            text: `Priced ${t.buyerName}'s tender at ${bid.toFixed(2)}/bbl delivered.` }]
        : state.careerTimeline
      return { ...state, tenders: [...tenders.slice(0, -1), updated], careerTimeline }
    }
    // M7 — the session's one commitment: a position taken at the price on
    // the session tape (the entry the player actually saw), through the
    // same OPEN_POSITION machinery as every other trade.
    // (Handled inside OPEN_POSITION via payload.entryPriceOverride.)

    // M7 — sitting the quarterly review applies its verdict: the sleeve
    // widens (bookSize up) or holds, the boundary is acknowledged, and the
    // career remembers the room.
    case 'QUARTER_ACK': {
      const { boundary, grade, sleeveDelta } = action
      if (!boundary || (state.lastQuarterAck || 0) >= boundary) return state
      const careerTimeline = [...(state.careerTimeline || []), {
        day: state.dayIndex, kind: 'quarter',
        text: grade === 'WIDENED'
          ? `Quarterly review: the sleeve widened — book up $${(sleeveDelta || 0).toLocaleString('en-US')}.`
          : grade === 'HELD'
          ? 'Quarterly review: steady. The sleeve holds.'
          : 'Quarterly review: the desk is watching. The sleeve holds — for now.',
      }]
      const live = getMandate(state)
      return { ...state,
        lastQuarterAck: boundary,
        mandate: { ...live, bookSize: live.bookSize + (sleeveDelta || 0) },
        careerTimeline }
    }

    // M7 — the local playtest log: behavioral beats only, capped, offline.
    case 'LOG_PLAY': {
      const playLog = [...(state.playLog || []), { day: state.dayIndex, ...action.entry }].slice(-500)
      return { ...state, playLog }
    }

    // M6 — the firm offered a seat; both answers are real answers.
    case 'TRIP_ACCEPT': {
      const trips = state.trips || []
      const t = trips[trips.length - 1]
      if (!t || t.status !== 'invited') return state
      const updated = { ...t, status: 'accepted',
        events: [...t.events, { day: state.dayIndex,
          text: `Seat taken. You leave for ${t.place} ${t.startDay - state.dayIndex <= 0 ? 'today' : t.startDay - state.dayIndex === 1 ? 'tomorrow' : `in ${t.startDay - state.dayIndex} days`}.` }] }
      return { ...state, trips: [...trips.slice(0, -1), updated] }
    }
    case 'TRIP_DECLINE': {
      const trips = state.trips || []
      const t = trips[trips.length - 1]
      if (!t || t.status !== 'invited') return state
      const updated = { ...t, status: 'declined',
        events: [...t.events, { day: state.dayIndex,
          text: 'Regrets sent. The desk covers for you — and files it away.' }] }
      return { ...state, trips: [...trips.slice(0, -1), updated],
        people: applyRelDeltas(state.people, { mentor: -1 }) }
    }
    case 'TENDER_DECLINE': {
      const tenders = state.tenders || []
      const t = tenders[tenders.length - 1]
      if (!t || t.status !== 'open') return state
      const updated = { ...t, declined: true, playerBid: null, status: 'lapsed',
        events: [...t.events, { day: state.dayIndex,
          text: 'The desk passed. Not every tender deserves a number — but the buyer remembers who shows up.' }] }
      return { ...state, tenders: [...tenders.slice(0, -1), updated] }
    }
    // CALL BROKER — instant, noisier, and the desk talks its book. Seeded
    // per day: a second call the same day repeats the same answer.
    case 'INTEL_CALL_BROKER': {
      if (!state.world?.intel || !state.world?.physical) return state
      const intel = callBroker(state.world.intel, state.world.physical, action.node, state.dayIndex, state.seed)
      if (intel === state.world.intel) return state
      return { ...state, world: { ...state.world, intel } }
    }

    case 'STEP_MARKET': {
      try {
      let hotTakeKnowledgeBonus = 0  // declared early to avoid TDZ — computed below near hot-take scoring
      // Physical world first (M2): the oil chain steps, then hands the price
      // phase a varPatch so today's crude-group variables reflect physical
      // truth before prices move. Null on saves without a world — the day
      // then steps exactly as it did before the physical layer existed.
      const physical = stepPhysicalPhase(state)
      // advance one day: compute next prices/vars, fire scheduled events,
      // roll for shock events, age cascades, refresh fleet, advance day index.
      const { dayIndex, prices, variables, newEventLog, newPendingCascades, flags } =
        stepPricesPhase(physical ? { ...state, world: physical.world } : state, physical?.varPatch)
      const market = { dayIndex }

      // The four late world-event phases run HERE, before the day is written
      // down. They mutate prices/variables/newEventLog in place, so everything
      // downstream — history, stop-losses, margin calls, daily P&L, the equity
      // curve — sees the price the day actually closed at. They used to run
      // after all of it, which recorded a pre-shock close in history, evaluated
      // stops against a stale tape, and left previewDay's session close out of
      // step with the reducer's on any day one of them fired (the PLAY/SIM iron
      // rule). engine/session.js previewDay mirrors this block — keep both in
      // the same order.
      const { newActiveArc, newCompletedArcs } =
        stepCommodityArcPhase(state, { prices, variables, newEventLog, dayIndex: market.dayIndex })
      const { newGeopoliticalCrisis, newCompletedGeopoliticalCrises } =
        stepGeopoliticalCrisisPhase(state, { prices, variables, newEventLog, dayIndex: market.dayIndex })
      const { newLastWeatherEvent } =
        stepWeatherPhase(state, { prices, variables, newEventLog, dayIndex: market.dayIndex })
      const { newLastEconomicSurprise } =
        stepEconomicSurprisePhase(state, { prices, variables, newEventLog, dayIndex: market.dayIndex })

      // Today's close is final now — put it in the record.
      const history = appendHistoryPhase(state, { prices, variables, dayIndex: market.dayIndex })

      // Fleet, rivals (incl. Marcus Webb), cohort, desk-bottom tracking,
      // ambient city flavour, CommodTimes news log
      const { fleet, rivals, newMarcusWebbId, cohort, newDaysAtDeskBottom, ambientCityEvents, commodTimesLog, bloombergFired } =
        stepWorldPhase(state, { prices, variables, history, flags, dayIndex: market.dayIndex })

      // F7/F6/F8: auto-close stop-loss/take-profit, option expiry, margin calls
      const autoManaged = stepPositionAutoManagementPhase(state, prices, market.dayIndex)
      const { postAutoPositions, postAutoJournal, postAutoClosed } = autoManaged
      // Kept mutable (unlike the other four) — a later, unrelated legacy-trade
      // settlement block also adds to it (postAutoCash += pnl), so it's the
      // running day's cash total across multiple features, not owned solely
      // by this phase.
      let postAutoCash = autoManaged.postAutoCash

      // F1: Spread positions — update P&L in journal (auto-close handled via CLOSE_POSITION)
      // Spreads don't auto-close; they show live P&L via currentPnL helper

      // F5 headhunter roll, F1 crisis-mode drawdown detection, low-equity firing warning
      const { newHeadhunterOffer, newPeakEquity, newCrisisMode, newLowEquityDays, newPendingFiring } =
        stepRiskPhase(state, { prices, postAutoCash, postAutoPositions, dayIndex: market.dayIndex })

      // F2 phased events, Research Arm note resolution, F7 Junior Trader
      const { newActivePhasedEvent, newCommissionedResearch, newJuniorTrader } =
        stepCareerFeaturesPhase(state, prices, market.dayIndex)

      // F6 client request, F9 annual review trigger, F5 regulatory arc trigger
      const { newClientRequest, yearNow, yearPrev, annualReviewPending, newAnnualReview, newRegulatoryArc, daysPlayed } =
        stepDailyRhythmPhase(state, { prices, postAutoCash, postAutoPositions, flags, dayIndex: market.dayIndex })

      // Daily P&L tracking (for calendar heatmap), equity curve for
      // scorecards/sparklines, and the monthly check-in trigger. dailyPnlToday
      // is also read further down (wellbeing/loss-percentage block).
      const { dailyPnlToday, dailyPnLHistory, equityHistory } =
        stepDayCloseAccountingPhase(state, { prices, postAutoCash, postAutoPositions, daysPlayed, dayIndex: market.dayIndex })

      // ---- Trading plan bonus — reward a meaningful pre-market plan ----
      let planBonusStats = { ...state.stats }
      if (state.tradingPlan?.dayIndex === state.dayIndex && (state.tradingPlan?.text?.length || 0) >= 30) {
        planBonusStats = { ...planBonusStats, decision: (planBonusStats.decision || 0) + 1 }
      }
      // Hot take knowledge bonus
      if (hotTakeKnowledgeBonus > 0) {
        planBonusStats = { ...planBonusStats, knowledge: (planBonusStats.knowledge || 0) + hotTakeKnowledgeBonus }
      }

      // ---- Achievement check ----
      const partialNewState = {
        ...state, prices, variables, closedTrades: postAutoClosed, positions: postAutoPositions,
        cash: postAutoCash, rank: state.rank, daysPlayed, dailyPnLHistory,
        stats: planBonusStats, personalBests: state.personalBests, careerTimeline: state.careerTimeline,
        characterRelationships: state.characterRelationships, recentSocialEvents: state.recentSocialEvents,
        researchHints: state.researchHints, regulatoryArc: newRegulatoryArc, retired: state.retired, legacyScore: state.legacyScore
      }
      let newAchievements = state.achievements || []
      try {
        const unlocked = checkAchievements(partialNewState)
        if (unlocked.length > 0) newAchievements = [...newAchievements, ...unlocked]
      } catch {}

      // ---- Blocks 5-7: Edge decay — no trades for 7 days erodes decision ----
      const lastTrade = state.lastTradeDay ?? state.dayIndex
      const dryDays = market.dayIndex - lastTrade
      let edgeDecayStats = { ...planBonusStats }
      if (dryDays >= 7 && dryDays % 7 === 0 && state.rank !== 'intern') {
        edgeDecayStats = { ...edgeDecayStats, decision: Math.max(0, (edgeDecayStats.decision || 0) - 1) }
      }
      planBonusStats = edgeDecayStats

      // ---- Blocks 5-7: Demotion arc — track days below minimum for current rank ----
      const curRankDef = rankById(state.rank)
      const rankMins = curRankDef?.min || {}
      const belowFloor = ['risk', 'decision', 'knowledge'].some(
        k => rankMins[k] > 0 && (planBonusStats[k] ?? 0) < rankMins[k] * 0.6
      )
      const demotionWarningDays = belowFloor ? (state.demotionWarningDays || 0) + 1 : 0

      // ---- Blocks 5-7: Weekly challenges — generate on new week, score at end of week ----
      const curWeekIndex = Math.floor(market.dayIndex / 7)
      const prevWeekIndex = Math.floor(state.dayIndex / 7)
      let newWeeklyChallenges = state.weeklyChallenges || []
      let newCompletedChallenges = state.completedChallenges || []
      const CHALLENGE_POOL = [
        { id: 'profits2',   text: 'Close 2 profitable trades this week',           type: 'profit_trades', target: 2,  reward: { stat: 'decision', amount: 2 } },
        { id: 'trades3',    text: 'Open at least 3 new positions this week',        type: 'trade_count',   target: 3,  reward: { stat: 'knowledge', amount: 2 } },
        { id: 'norules',    text: 'Zero rule violations this week',                 type: 'no_violations', target: 0,  reward: { stat: 'decision', amount: 3 } },
        { id: 'hold3',      text: 'Hold at least one position for 3+ days',         type: 'hold_days',     target: 3,  reward: { stat: 'risk', amount: 2 } },
        { id: 'forecast',   text: 'Submit a weekly market forecast',                type: 'forecast',      target: 1,  reward: { stat: 'knowledge', amount: 3 } },
        { id: 'winstreak',  text: 'Win 3 trades in a row (at any point this week)', type: 'win_streak',    target: 3,  reward: { stat: 'decision', amount: 2 } },
        { id: 'noloss10',   text: 'No single trade loses more than 10% of book',    type: 'max_loss',      target: 0.1, reward: { stat: 'risk', amount: 2 } },
      ]
      if (curWeekIndex > prevWeekIndex) {
        // Score last week's challenges
        const ct = postAutoClosed
        const thisWeekTrades = ct.filter(t => t.exitDay && t.exitDay >= state.dayIndex - 7)
        const weekProfits = thisWeekTrades.filter(t => t.pnl > 0).length
        const weekTotal   = thisWeekTrades.length
        const ruleViolsThisWeek = (state.ruleViolations || []).filter(v => v.dayIndex >= state.dayIndex - 7).length
        newWeeklyChallenges = newWeeklyChallenges.map(ch => {
          if (ch.scored) return ch
          let completed = false
          if (ch.type === 'profit_trades')  completed = weekProfits >= ch.target
          if (ch.type === 'trade_count')    completed = weekTotal >= ch.target
          if (ch.type === 'no_violations')  completed = ruleViolsThisWeek === 0
          if (ch.type === 'forecast')       completed = (state.weeklyForecasts || []).some(f => f.weekIndex === prevWeekIndex)
          return { ...ch, scored: true, completed }
        })
        // Award bonuses for completed challenges
        for (const ch of newWeeklyChallenges.filter(c => c.completed && !c.awarded)) {
          planBonusStats = { ...planBonusStats, [ch.reward.stat]: (planBonusStats[ch.reward.stat] || 0) + ch.reward.amount }
          newCompletedChallenges = [...newCompletedChallenges, { id: ch.id, weekIndex: prevWeekIndex, ...ch.reward, dayIndex: market.dayIndex }]
        }
        newWeeklyChallenges = newWeeklyChallenges.map(c => c.completed && !c.awarded ? { ...c, awarded: true } : c)
        // Generate 3 new challenges for this week (seeded by week + career seed)
        const wRng = mulberry32((state.seed + curWeekIndex * 137) >>> 0)
        const shuffled = [...CHALLENGE_POOL].sort(() => wRng() - 0.5)
        const newChallenges = shuffled.slice(0, 3).map(c => ({ ...c, weekIndex: curWeekIndex, scored: false, completed: false, awarded: false }))
        newWeeklyChallenges = [...newWeeklyChallenges.slice(-9), ...newChallenges]
      }

      // ---- Block 8: Rule streak tracking ----
      // If no violations today → increment streak; bonus every 7 days
      const todayViolations = (state.ruleViolations || []).filter(v => v.dayIndex === state.dayIndex)
      let newRuleStreak = state.ruleStreak || 0
      let ruleStreakStats = { ...planBonusStats }
      if (todayViolations.length === 0 && (state.tradingRules || []).length > 0) {
        newRuleStreak += 1
        if (newRuleStreak % 7 === 0) {
          ruleStreakStats = { ...ruleStreakStats, decision: (ruleStreakStats.decision || 0) + 1 }
        }
      }
      // planBonusStats already computed above, fold in rule streak bonus
      planBonusStats = ruleStreakStats

      // Price alerts, research note scoring, quarterly review trigger, insider offer roll
      const { newPriceAlerts, newResearchNotes, newInsiderOffer } =
        stepWeeklyTrackersPhase(state, { prices, dayIndex: market.dayIndex })

      // ---- Block 4: Hot take scoring ----
      let newHotTakeHistory = state.hotTakeHistory || []
      // hotTakeKnowledgeBonus declared at top of case to avoid TDZ
      const hotTake = state.hotTake
      if (hotTake && hotTake.dayIndex === state.dayIndex) {
        // Score the hot take: compare priceNow vs current price
        const priceAfter = prices[hotTake.commodity] ?? hotTake.priceNow
        const moved = priceAfter - hotTake.priceNow
        const correct = (hotTake.direction === 'bull' && moved > 0) || (hotTake.direction === 'bear' && moved < 0)
        const entry = { dayIndex: hotTake.dayIndex, commodity: hotTake.commodity, direction: hotTake.direction, correct, priceBefore: hotTake.priceNow, priceAfter }
        newHotTakeHistory = [...newHotTakeHistory.slice(-29), entry]
        // Correct streak bonus: every 3 correct in a row → +1 knowledge
        const last3 = newHotTakeHistory.slice(-3)
        if (last3.length === 3 && last3.every(h => h.correct)) {
          hotTakeKnowledgeBonus = 1
        }
      }

      // ---- Block 4: Weekly forecast scoring ----
      // curWeekIndex / prevWeekIndex declared above in Block 5 section (moved up to avoid TDZ)
      let newWeeklyForecasts = state.weeklyForecasts || []
      if (curWeekIndex > prevWeekIndex) {
        // Score any pending forecast from last week
        newWeeklyForecasts = newWeeklyForecasts.map(f => {
          if (f.scoredDay || f.weekIndex !== prevWeekIndex) return f
          const currentPrice = prices[f.commodity] ?? f.priceAtSubmit
          const actual = ((currentPrice - f.priceAtSubmit) / f.priceAtSubmit) * 100
          const dirCorrect = (f.direction === 'bull' && actual > 0) || (f.direction === 'bear' && actual < 0)
          const magCorrect = Math.abs(Math.abs(actual) - f.magnitude) <= 2
          const score = (dirCorrect ? 1 : 0) + (magCorrect ? 1 : 0) + (dirCorrect && magCorrect ? 1 : 0)
          return { ...f, scoredDay: market.dayIndex, actual: +actual.toFixed(2), correct: dirCorrect, score }
        })
      }

      // ---- Block 4: MD limit check ----
      const { newMdLimitBreach, newMdSuspension, newMdBreachCount, newMdLastBreachDay } =
        stepMdLimitPhase(state, { prices, postAutoPositions, postAutoCash, dayIndex: market.dayIndex })

      // ---- Founded firm — update age ----
      const { newFoundedFirm } = stepFoundedFirmPhase(state, postAutoCash)

      // NPC story trigger, macro regime transition detection
      const { newActiveNPCStory, lastRegimeLabel, lastRegimeScore } =
        stepStoryPhase(state, { variables, dayIndex: market.dayIndex })

      const { newActiveCityArc, newCompletedCityArcs, newRankObjectives } =
        stepProgressionPhase(state, { dayIndex: market.dayIndex, postAutoClosed })

      const { newJuniorAnalysts } = stepJuniorAnalystsPhase(state, market.dayIndex)

      // ---- Block 13: Client portfolio live return update ----
      const { newClientPortfolios, newPendingClientPortfolio } =
        stepClientPortfolioPhase(state, { prices, postAutoCash, postAutoPositions, dayIndex: market.dayIndex })

      const { newDeskCultureEvent } = stepDeskCulturePhase(state, market.dayIndex)

      // Year-end bonus, colleague trade idea, desk syndicate trade
      const { newYearEndBonus, newColleagueIdea, newSyndicateTrade } =
        stepSocialPhase(state, { dayIndex: market.dayIndex, yearNow, yearPrev })

      // ---- Market Remembers — crowded-trade memory ----
      // Track how many times each commodity has been traded; most-traded gets an adverse nudge
      const commodityMemory = { ...(state.commodityMemory || {}) }
      for (const t of postAutoClosed) {
        if (t.exitDay === market.dayIndex) {
          commodityMemory[t.commodityId] = (commodityMemory[t.commodityId] || 0) + 1
        }
      }
      // Most-traded commodity: if >15 trades, erode decision stat slightly every 15 trades
      const memoryEntries = Object.entries(commodityMemory)
      if (memoryEntries.length > 0) {
        const [topCommodity, topCount] = memoryEntries.reduce((a, b) => b[1] > a[1] ? b : a)
        if (topCount > 0 && topCount % 15 === 0) {
          planBonusStats = { ...planBonusStats, decision: Math.max(0, (planBonusStats.decision || 0) - 1) }
        }
      }

      // ---- Personal metrics soft evolution ----
      const { careerSatisfaction, workFocus, socialCapital, wellbeing } =
        stepPersonalMetricsPhase(state, { flags, dailyPnlToday, postAutoCash })

      // ---- Cap unbounded arrays to prevent memory growth ----
      const cappedJournal = postAutoJournal.slice(-200)
      const cappedEventLog = newEventLog.slice(-100)
      // Keep full closed trades for stats but cap to last 500 (oldest beyond 500 don't affect active gameplay)
      const cappedClosedTrades = postAutoClosed.length > 500 ? postAutoClosed.slice(-500) : postAutoClosed

      // Job applications move on their own schedule (careerMarket.js).
      const steppedApplications = advanceApplications({ ...state, dayIndex: market.dayIndex })

      // Work the book: resting limit orders fill when the new session's price
      // trades through them, on the same contract maths the ticket uses.
      const restingFills = fillWorkingOrders({ ...state, positions: postAutoPositions }, prices, market.dayIndex)
      const positionsAfterFills = restingFills.filled.length
        ? [...postAutoPositions, ...restingFills.filled]
        : postAutoPositions
      const fillJournal = restingFills.filled.map(f => ({
        day: market.dayIndex, kind: 'open',
        text: `Resting order filled — ${f.direction} ${f.lots} ${f.contractCode} @ ${f.entryPrice}.`,
      }))

      // The paper goes to press: snapshot today's CommodTimes index so back
      // issues keep the reading they were printed with.
      const steppedEditions = [
        ...(state.editionsLog || []).filter(e => e.day !== market.dayIndex),
        editionRecordFor({ ...state, variables }, market.dayIndex),
      ].slice(-60)

      // M5 — the tender lives its day first (briefs, closings, awards), so a
      // freshly-won deal can have its vessel fixed in the same day's cargo
      // phase. Then M4 — the cargo lives its day. Career-shaped consequences
      // only — no cash, journal or stats writes, so the pinned economy never
      // notices.
      const dayCtx = { ...state, prices, world: physical ? physical.world : state.world }
      const tenderPhase = stepTenderPhase(dayCtx, market.dayIndex)
      let steppedTenders = tenderPhase.tenders
      const cargoPhase = stepCargoPhase(
        { ...dayCtx, tenders: steppedTenders }, market.dayIndex)
      const steppedCargoes = cargoPhase.cargoes
      if (cargoPhase.linkedTenderId) {
        steppedTenders = steppedTenders.map(t => t.id === cargoPhase.linkedTenderId
          ? { ...t, cargoId: cargoPhase.linkedCargoId } : t)
      }
      // M6 — the firm sends you places: invitations, days on the ground
      // (which feed Firm Intel below), and the permanent floors of having
      // been somewhere.
      const tripPhase = stepTripPhase({ ...dayCtx, tenders: steppedTenders }, market.dayIndex)
      const steppedTrips = tripPhase.trips

      // Relationships move only on real events: an award (buyer + mentor),
      // travel accepted, ignored or honoured — and Ops being left to make
      // the anchorage call for you.
      let relDeltas = tenderPhase.relDeltas
      if (tripPhase.relDeltas) relDeltas = { ...(relDeltas || {}), ...tripPhase.relDeltas }
      const prevCargo = (state.cargoes || [])[state.cargoes?.length - 1]
      const newCargo = steppedCargoes[steppedCargoes.length - 1]
      if (prevCargo && newCargo && prevCargo.id === newCargo.id
        && !prevCargo.decision?.byOps && newCargo.decision?.byOps) {
        relDeltas = { ...(relDeltas || {}), ops: -1 }
      }
      const steppedPeople = relDeltas ? applyRelDeltas(state.people, relDeltas) : state.people

      // M3 — the firm's beliefs age and refresh AFTER the world moves:
      // passive coverage on its cadence, the daily nowcast, and any pending
      // Operations request landing the morning after it was made.
      const steppedWorld = physical
        ? { ...physical.world,
            intel: (() => {
              if (!state.world?.intel) return state.world?.intel
              let intel = stepIntel(state.world.intel, physical.world.physical, market.dayIndex, state.seed)
              // M6 — a day on the ground beats every desk source, and coming
              // home leaves a permanent confidence floor.
              intel = applySiteObservations(intel, physical.world.physical, tripPhase.siteObs, state.seed)
              intel = applyFloorGrants(intel, tripPhase.floorGrants)
              return intel
            })() }
        : state.world

      return {
        ...state,
        dayIndex: market.dayIndex,
        // M2 — the stepped physical world (chain state the day's variables
        // were derived from). Untouched on saves without one.
        world: steppedWorld,
        cargoes: steppedCargoes,
        tenders: steppedTenders,
        trips: steppedTrips,
        people: steppedPeople,
        careerTimeline: tripPhase.timelineAdds
          ? [...(state.careerTimeline || []), ...tripPhase.timelineAdds]
          : state.careerTimeline,
        applications: steppedApplications,
        editionsLog: steppedEditions,
        workingOrders: restingFills.workingOrders,
        prices, variables, history, fleet, daysPlayed, rivals, cohort, ambientCityEvents, commodTimesLog,
        // Career Feature 15 — persist resolved player-commissioned research
        // (researchNotes is set once, below, with the Block-9 group — a
        // duplicate key here silently shadowed and tripped Vite's warning)
        commissionedResearch: newCommissionedResearch,
        eventLog: cappedEventLog, pendingCascades: newPendingCascades, flags,
        // Career Feature 21 — record when the Bloomberg Moment profile fired
        // so the once-a-year gate works on the next STEP_MARKET.
        lastBloombergMomentDay: bloombergFired ? market.dayIndex : state.lastBloombergMomentDay,
        careerSatisfaction, workFocus, socialCapital, wellbeing,
        // F7: Apply auto-closes from SL/TP, then any resting orders the new
        // session's price traded through.
        positions: positionsAfterFills,
        cash: postAutoCash,
        journal: fillJournal.length ? [...cappedJournal, ...fillJournal] : cappedJournal,
        closedTrades: cappedClosedTrades,
        // F9: Annual review
        annualReviewPending: newAnnualReview,
        // F6: Client request
        clientRequest: newClientRequest,
        // F1: Crisis mode
        peakEquity: newPeakEquity,
        crisisMode: newCrisisMode,
        // F5: Headhunter offer
        headhunterOffer: newHeadhunterOffer,
        // F7: Junior trader
        juniorTrader: newJuniorTrader,
        // F2: Phased events
        activePhasedEvent: newActivePhasedEvent,
        // F5: Regulatory arc
        regulatoryArc: newRegulatoryArc,
        // Block 3: new features
        dailyPnLHistory,
        equityHistory,
        achievements: newAchievements,
        stats: planBonusStats,
        foundedFirm: newFoundedFirm,
        // Block 4: new features
        hotTakeHistory: newHotTakeHistory,
        hotTake: hotTake?.dayIndex === state.dayIndex ? state.hotTake : null,
        weeklyForecasts: newWeeklyForecasts,
        mdLimitBreach: newMdLimitBreach,
        mdSuspension: newMdSuspension,
        mdBreachCount: newMdBreachCount,
        mdLastBreachDay: newMdLastBreachDay,
        // Block 8: new features
        ruleStreak: newRuleStreak,
        // Blocks 5-7: new features
        demotionWarningDays,
        weeklyChallenges: newWeeklyChallenges,
        completedChallenges: newCompletedChallenges,
        // Block 9: new features
        priceAlerts: newPriceAlerts,
        researchNotes: newResearchNotes,
        insiderOfferPending: newInsiderOffer,
        // Missing 9: new features
        yearEndBonus: newYearEndBonus,
        colleagueIdea: newColleagueIdea,
        syndicateTrade: newSyndicateTrade,
        commodityMemory,
        lastWeatherEvent: newLastWeatherEvent,
        lastEconomicSurprise: newLastEconomicSurprise,
        // Block 10: new features
        activeArc: newActiveArc,
        completedArcs: newCompletedArcs,
        activeNPCStory: newActiveNPCStory,
        lastRegimeLabel,
        lastRegimeScore,
        // Note: cash is already set above via positions: postAutoPositions / cash: postAutoCash
        // Legacy trade pnl was already applied to postAutoCash in-place above
        // Block 13: new features
        activeCityArc: newActiveCityArc,
        completedCityArcs: newCompletedCityArcs,
        juniorAnalysts: newJuniorAnalysts,
        rankObjectives: newRankObjectives,
        clientPortfolios: newClientPortfolios,
        pendingClientPortfolio: newPendingClientPortfolio,
        // Block 12: new features
        geopoliticalCrisis: newGeopoliticalCrisis,
        completedGeopoliticalCrises: newCompletedGeopoliticalCrises,
        deskCultureEvent: newDeskCultureEvent,
        tutorialProgress: action.tutorialProgress !== undefined ? action.tutorialProgress : (state.tutorialProgress || { day: 1, dismissed: false, completedDays: [] }),
        difficultyMode: state.difficultyMode || 'career',
        priceHistory: (() => {
          const hist = { ...(state.priceHistory || {}) }
          for (const [id, price] of Object.entries(prices || {})) {
            const prev = hist[id] || []
            hist[id] = [...prev.slice(-9), price]
          }
          return hist
        })(),
        // Marcus Webb stable id
        marcusWebbId: newMarcusWebbId,
        // Anti-farming / balance mechanics
        tradesClosedToday: 0,
        lowEquityDays: newLowEquityDays,
        pendingFiring: newPendingFiring,
        daysAtDeskBottom: newDaysAtDeskBottom,
        // Weekly progress tracking — counts days played since Monday call
        weekDayProgress: (() => {
          if (state.weeklyState !== 'playing') return state.weekDayProgress || 0
          return (state.weekDayProgress || 0) + 1
        })(),
        weeklyState: (() => {
          if (state.weeklyState !== 'playing') return state.weeklyState
          const newProgress = (state.weekDayProgress || 0) + 1
          return newProgress >= 4 ? 'reckoning' : 'playing'
        })(),
        weekEvents: (() => {
          if (state.weeklyState !== 'playing') return state.weekEvents || []
          const todayEvents = (state.eventLog || []).filter(e => e.day === state.dayIndex)
          return [...(state.weekEvents || []), ...todayEvents]
        })(),
      }
      } catch (err) {
        // If STEP_MARKET throws for any reason, log it and advance the day minimally
        // so the game never gets permanently stuck.
        console.error('[STEP_MARKET] reducer error on day', state.dayIndex, ':', err)
        return {
          ...state,
          dayIndex: state.dayIndex + 1,
          daySummary: null,
        }
      }
    }

    // A promotion is a transition, not a field assignment, and it is refused
    // unless the canonical evaluator agrees it is due. In order:
    //   1. re-evaluate (never trust that a ceremony is still deserved),
    //   2. move up exactly ONE rank,
    //   3. raise the mandate to the new floor - and keep anything earned above it,
    //   4. start the new rank's objectives from a clean baseline,
    //   5. form the new rank's cohort at the current firm and current scale,
    //   6. reset what belongs to the rank just left,
    //   7. write it into the career's history.
    // Lifetime records (the ledger, lifetime P&L, achievements) are untouched.
    case 'CONFIRM_PROMOTION': {
      const next = nextRankAfter(state.rank)
      const pending = state.pendingPromotion
      const status = getPromotionStatus(state)
      // The one exception is the scripted demo run, which forces a ceremony on
      // day 7 for filming and says so on the pending promotion itself.
      const scripted = !!(state.demoMode && pending?.reason === 'demo')
      // ...and a ceremony the save had already earned before the ladder was
      // rebuilt (see migrateCareer). It only stands for the very next rung.
      const earnedLegacy = pending?.reason === 'earned_legacy' && !!next && pending.id === next.id
      const wanted = action.rank || pending?.id
      if (!next || wanted !== next.id || (!status.eligible && !scripted && !earnedLegacy)) {
        // Not due (or not the next rung): withdraw the ceremony instead of
        // promoting, so a stale one can never leave the player stuck.
        return { ...state, pendingPromotion: null, promotionPending: null }
      }
      const rankLabel = action.rankLabel || next.label
      const firm = FIRMS[state.firmId]
      const salaryMult = firm?.salaryMult ?? 1
      // Named career chapters — each rank transition gets a memorable chapter name
      const CHAPTER_NAMES = {
        graduate: 'The First Steps',
        analyst:  'The Proving Ground',
        junior:   'Finding My Edge',
        trader:   'The Hungry Years',
        senior:   'Hitting My Stride',
        vp:       'The Ascent',
        partner:  'The Summit',
      }
      const chapterName = CHAPTER_NAMES[next.id]
      const promotionTimeline = [...(state.careerTimeline || []),
        { day: state.dayIndex, kind: 'promotion', text: `Promoted to ${rankLabel}${chapterName ? ` — "${chapterName}"` : ''}`, chapter: chapterName }
      ]
      const promoted = { ...state, rank: next.id, lastPromotionDay: state.dayIndex, mandate: promoteMandate(state, next.id) }
      return {
        ...state,
        rank: next.id,
        cityId: action.cityId || state.cityId,
        salary: Math.round((rankById(next.id)?.salary || state.salary || 22000) * salaryMult),
        // Promotion may raise the mandate to the new rank's floor. It may never
        // lower it: the old code re-derived the book from the rank table and so
        // confiscated every quarterly widening the player had earned.
        mandate: promoteMandate(state, next.id),
        lastPromotionDay: state.dayIndex,
        rankHistory: [...(state.rankHistory || []),
          { rankId: state.rank, enteredDay: state.lastPromotionDay ?? 0, leftDay: state.dayIndex }],
        // This rank's objectives, from a clean baseline: only trades opened at
        // the new rank count towards them (rankScope.js).
        rankObjectives: generateRankObjectives(promoted),
        // A new seat is a new peer group, formed now, for the current firm and at
        // the player's current scale - never the class they started with.
        careerCohort: freshCareerCohort(promoted, getTradingEquity(state)),
        cohortQuartersAtBottom: 0,
        cohortSlotOpen: false,
        cohortSeatFailures: 0,
        promotionPending: null,
        pendingPromotion: null,
        careerTimeline: promotionTimeline,
      }
    }

    case 'RENAME_TRADE': {
      // Career bible Feature 19 — Player-named markets.
      // Renames the most-recent career-defining trade in both the
      // closedTrades record (so future CommodTimes / Society Page calls
      // pick it up) and the careerTimeline entry that mirrors it.
      const newName = (action.name || '').trim().slice(0, 60)
      if (!newName) return state
      const targetId = action.tradeId
      const closed = (state.closedTrades || []).map(t =>
        t.id === targetId ? { ...t, tradeName: newName } : t
      )
      const timeline = (state.careerTimeline || []).map(e =>
        e.tradeId === targetId || (!e.tradeId && e.tradeName && e.day === action.day)
          ? { ...e, tradeName: newName, text: e.text ? e.text.replace(/^"[^"]+"/, `"${newName}"`) : e.text }
          : e
      )
      // Also update tradeFlash if it still references this trade so the UI
      // re-renders with the new name immediately.
      const tradeFlash = state.tradeFlash && state.tradeFlash.id === targetId
        ? { ...state.tradeFlash, tradeName: newName }
        : state.tradeFlash
      return { ...state, closedTrades: closed, careerTimeline: timeline, tradeFlash }
    }

    case 'SET_TRADER_NAME': {
      // Used by the 90-Second First Trade flow: a player who started
      // the game under a default name ("Trader") can rename themselves
      // after their first close, without losing any career state.
      const name = (action.name || '').trim()
      if (!name) return state
      return {
        ...state,
        name,
        firstTradeNamed: true,
      }
    }

    case 'CONSUME_EXTREME':
      return { ...state, consumedShockIds: [...state.consumedShockIds, action.id] }

    case 'ADD_TIMELINE':
      return { ...state, careerTimeline: [...(state.careerTimeline || []), action.entry] }

    case 'TOGGLE_BOOKMARK': {
      const list = state.readingList || []
      const idx = list.indexOf(action.id)
      const next = idx >= 0 ? list.filter((_, i) => i !== idx) : [...list, action.id]
      return { ...state, readingList: next }
    }

    case 'MARK_READ': {
      const read = state.readArticles || []
      if (read.includes(action.id)) return state
      return { ...state, readArticles: [...read, action.id] }
    }

    // The annual review's confirm button dispatched this and nothing handled
    // it, so the bonus the screen announced ("settles on confirm") was never
    // paid into cash — and because socialStep only mints a bonus when the
    // field is empty, the unclearable leftover meant no later year could ever
    // generate one either. The whole annual compensation loop died at year
    // one. Credit it, record it, and clear the slot so next year can fill it.
    case 'COLLECT_YEAR_END_BONUS': {
      const bonus = state.yearEndBonus
      if (!bonus) return state
      const amount = Number(bonus.bonusAmount)
      if (!Number.isFinite(amount) || amount === 0) return { ...state, yearEndBonus: null }
      return {
        ...state,
        // Settled into cash for the player, and onto the non-trading ledger so
        // it can never count as trading performance in the cohort.
        ...creditNonTradingCash(state, amount),
        yearEndBonus: null,
        lifetimeBonuses: (state.lifetimeBonuses || 0) + amount,
        journal: [...state.journal, { day: state.dayIndex, kind: 'bonus',
          text: `Year ${bonus.yearNumber ?? ''} bonus settled — ${fmtMoneyAbs(amount)}${bonus.grade ? ` · ${bonus.grade}` : ''}`.trim() }],
        careerTimeline: [...(state.careerTimeline || []), { day: state.dayIndex, kind: 'bonus',
          text: `Year-end bonus: ${fmtMoneyAbs(amount)}${bonus.grade ? ` (${bonus.grade})` : ''}` }],
      }
    }

    case 'DISMISS_ANNUAL_REVIEW':
      return { ...state, annualReviewPending: null }

    // Marks the event-day decision stage complete (trade opened or stood
    // aside), so a reload lands past the ticket rather than replaying it and
    // risking a duplicate position on a free slot.
    case 'PLACE_WORKING_ORDER':
      // A resting order is new risk with a delay on it — the stand-down
      // covers it too, or it would be the obvious way around a suspension.
      if (mdSuspensionActive(state)) return state
      {
        // A resting order is held to the same standing limits as a market one
        // when it is placed (margin and a free slot are judged when it fills).
        const o = action.order || {}
        const verdict = checkContractOrder(state, o.commodityId, o.lots, o.px,
          { acknowledged: !!o.acknowledgeMdBreach, ignore: ['slots', 'margin', 'locked'] })
        if (!verdict.ok) return state
      }
      return { ...state, workingOrders: [...(state.workingOrders || []), action.order] }

    case 'CANCEL_WORKING_ORDER':
      return { ...state, workingOrders: (state.workingOrders || []).filter(o => o.id !== action.id) }

    case 'SET_CAREER_TARGET':
      return { ...state, careerTarget: action.target || null }

    case 'SUBMIT_APPLICATION': {
      const { firmId, roleId, roleTitle, rankId } = action.payload || {}
      if (!firmId || (state.applications || []).some(a => a.firmId === firmId && !a.rejected)) return state
      const day = state.dayIndex || 0
      return {
        ...state,
        applications: [
          ...(state.applications || []).filter(a => a.firmId !== firmId),
          { firmId, roleId, roleTitle, rankId, stage: 0, appliedDay: day, nextDay: day + 3, rejected: false },
        ],
        journal: [
          ...state.journal,
          { day, type: 'career', text: `Applied to ${FIRMS[firmId]?.name || firmId} — ${roleTitle}.` },
        ],
      }
    }

    case 'TOGGLE_FOLLOW_FIRM': {
      const list = state.followedFirms || []
      return { ...state,
        followedFirms: list.includes(action.firmId) ? list.filter(x => x !== action.firmId) : [...list, action.firmId] }
    }

    case 'TOGGLE_WATCHLIST': {
      const list = state.watchlist || []
      return { ...state, watchlist: list.includes(action.id) ? list.filter(x => x !== action.id) : [...list, action.id] }
    }

    case 'MARK_EVENTS_RESOLVED':
      return { ...state, eventsResolvedDay: state.dayIndex }

    // Career inbox (engine/mailbox.js): messages derive from state; only
    // the read-set persists. `mailRead` may be absent on older saves.
    case 'MARK_MAIL_READ':
      return { ...state, mailRead: [...new Set([...(state.mailRead || []), action.id])] }

    // Block 3: New feature reducers
    case 'UNLOCK_ACHIEVEMENT': {
      const achievements = [...new Set([...(state.achievements || []), action.id])]
      const journal = [...state.journal, { day: state.dayIndex, kind: 'achievement', text: `Achievement unlocked: ${action.id}` }]
      return { ...state, achievements, journal }
    }

    case 'ADD_SOCIETY_ARTICLE': {
      // Society Page article — appears in CommodTimes and is logged so the
      // same template doesn't re-fire on every state tick.
      if (!action.article || !action.logKey) return state
      const log = state.societyPageLog || []
      if (log.includes(action.logKey)) return state
      const commodTimesLog = [...(state.commodTimesLog || []), action.article]
      if (commodTimesLog.length > 500) commodTimesLog.splice(0, commodTimesLog.length - 500)
      return {
        ...state,
        commodTimesLog,
        societyPageLog: [...log, action.logKey],
      }
    }

    default:
      return state
  }
}

// Helper for journal formatting in reducer (no fmtUSD import needed in store)
function fmtMoney(n) { return '$' + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 0 }) }

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

function fmtMoneyAbs(n) {
  const a = Math.abs(Math.round(n))
  return '$' + a.toLocaleString()
}

function careerTradeName(pnl, pos, state) {
  const cal = state.calendar || calendarFor(state.dayIndex)
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const month = monthNames[(cal.month || 0) % 12]
  const noun = pnl > 0 ? 'Trade' : 'Wound'
  const adj = {
    CRUDE: pnl > 0 ? 'Oil Call' : 'Crude Bet',
    NATGAS: pnl > 0 ? 'Gas Play' : 'Gas Position',
    GOLD: pnl > 0 ? 'Gold Run' : 'Gold Fade',
    COPPER: pnl > 0 ? 'Copper Call' : 'Copper Position',
    WHEAT: pnl > 0 ? 'Grain Trade' : 'Wheat Position'
  }[pos.commodityId] || noun
  return `The ${month} ${adj}`
}

function flashNarrative(pnl, pos) {
  const c = pos.commodityId
  if (pnl > 15000) return `A career-defining trade on ${c}. The desk will remember this one.`
  if (pnl > 5000)  return `A clean exit on ${c}. The kind you earn the right to brag about — later.`
  if (pnl > 500)   return `Small win on ${c}. Stack enough of these.`
  if (pnl > 0)     return `Barely green. Cost of doing business.`
  if (pnl > -500)  return `Almost flat. No points, but no damage.`
  if (pnl > -5000) return `A paper-cut on ${c}. Note the lesson, move on.`
  if (pnl > -15000) return `That one hurts. Write it up in the journal before it rhymes.`
  return `A serious wound on ${c}. Someone in Compliance just read this line.`
}

// ---- Helpers ----

export { currentPnL, totalEquity }

// Retrospective: did the variable cited in reasoning actually move the predicted way?
function variableRetrospective(state, pos) {
  const r = pos.reasoning?.toLowerCase() || ''
  const vars = state.variables || {}
  // Positions from older saves (or synthetic/migrated ones) may not carry
  // a recordedVars snapshot — no snapshot means no retrospective.
  const oldVars = pos.recordedVars
  if (!oldVars) return null
  // try to match a known variable in the reasoning
  const keys = Object.keys(oldVars)
  const matched = keys.find(k => r.includes(k.toLowerCase()))
  if (!matched) return null
  const delta = vars[matched] - oldVars[matched]
  // Score: if direction long and delta positive AND that variable normally pushes price up (rough heuristic), reward
  // Simpler: did variable move materially? Reward thought process.
  const score = Math.abs(delta) > 0.5 ? 1.5 : 0.4
  return { variable: matched, delta, score }
}

// ---- Persistence ----

// Max career save slots. Was 3; widened to 10 when Career Mode UI was
// reworked to show the 3 most-recent on screen with the rest behind a
// "See all" expansion.
export const MAX_CAREER_SLOTS = 10

export function listSlots() {
  let idx = {}
  try {
    const raw = localStorage.getItem(scopedKey(SAVE_INDEX))
    if (raw) idx = JSON.parse(raw) || {}
  } catch { idx = {} }
  const slots = Array.from({ length: MAX_CAREER_SLOTS }, (_, i) => idx[i] || null)
  // The index is a convenience cache, not the record — the save blobs are.
  // Trusting it blindly meant one unparseable index made all ten careers
  // invisible at once while every blob sat intact on disk, and the natural
  // next action (start a career here) overwrote them. So for any slot the
  // index does not describe, look for the blob and rebuild the entry from it.
  // Orphans are normally zero, so this parses nothing on the common path.
  for (let i = 0; i < MAX_CAREER_SLOTS; i++) {
    if (slots[i]) continue
    let raw
    try { raw = localStorage.getItem(scopedKey(SAVE_PREFIX + i)) } catch { continue }
    if (!raw) continue
    try {
      const c = JSON.parse(raw)
      slots[i] = {
        slot: i, name: c.name, cityId: c.cityId, rank: c.rank,
        daysPlayed: c.daysPlayed, pnl: 0,
        dayIndex: c.dayIndex, dayStage: c.dayStage, dayStageDay: c.dayStageDay,
        lastPlayed: c.lastPlayed || 0, recovered: true,
      }
    } catch {
      // Present but unreadable — still not an empty slot. Show it as occupied
      // so nothing offers to build over it.
      slots[i] = { slot: i, name: 'Unreadable career', rank: null, daysPlayed: 0,
        pnl: 0, lastPlayed: 0, recovered: true, unreadable: true }
    }
  }
  return slots
}

// ---- Save-failure surface ----
// A mature career measures ~2.2MB and the game offers ten slots against a
// ~5MB localStorage quota, so the third one can push the origin over. This
// used to be swallowed by `console.warn` and nothing else: play carried on
// normally while every subsequent write failed, and the player discovered it
// as lost progress on their next reload. Persistence failures are now
// recorded here and broadcast, so the shell can tell them at the moment it
// happens — while the career is still on screen and still recoverable.
let lastPersistError = null
export function getPersistError() { return lastPersistError }
function notePersistError(err, detail) {
  const quota = err && (err.name === 'QuotaExceededError'
    || err.name === 'NS_ERROR_DOM_QUOTA_REACHED' || err.code === 22)
  lastPersistError = {
    kind: quota ? 'quota' : 'unknown',
    message: quota
      ? 'This browser is out of storage, so your career could not be saved. Delete a career you have finished with to free space — your progress up to now is still on screen.'
      : 'Your career could not be saved to this browser.',
    at: Date.now(), detail: detail || null,
  }
  console.warn('persist failed', err)
  try { window.dispatchEvent(new CustomEvent('commodex:persist-error', { detail: lastPersistError })) } catch {}
  return lastPersistError
}
export function clearPersistError() { lastPersistError = null }

/**
 * Call after every significant game action (day close, trade close).
 * Currently auto-called from StoreProvider via useEffect on every state change.
 * Also call explicitly from: finishOnboarding in App.jsx.
 * TODO: also call from DailyLoop after finishDay, after CLOSE_POSITION dispatch.
 */
export function persist(state) {
  if (state.slot == null) return
  if (state.demoMode) return  // demo runs never touch localStorage
  const key = scopedKey(SAVE_PREFIX + state.slot)
  try {
    localStorage.setItem(key, JSON.stringify(state))
    const raw = localStorage.getItem(scopedKey(SAVE_INDEX))
    const idx = raw ? JSON.parse(raw) : {}
    idx[state.slot] = {
      slot: state.slot, name: state.name, cityId: state.cityId,
      rank: state.rank, daysPlayed: state.daysPlayed,
      pnl: state.cash - state.initialCash + currentPnL(state),
      // Where the career left off in its day, so the Career Hub's one primary
      // button can say what pressing it does rather than "continue".
      dayIndex: state.dayIndex, dayStage: state.dayStage, dayStageDay: state.dayStageDay,
      lastPlayed: Date.now()
    }
    localStorage.setItem(scopedKey(SAVE_INDEX), JSON.stringify(idx))
    clearPersistError()
  } catch (e) { notePersistError(e, { slot: state.slot }) }
}

export function loadSlot(slot) {
  const key = scopedKey(SAVE_PREFIX + slot)
  let raw
  try { raw = localStorage.getItem(key) } catch { return null }
  if (!raw) return null
  try {
    return migrateCareer(JSON.parse(raw))
  } catch (e) {
    // An unreadable slot is NOT an empty one, and the difference matters: the
    // natural next action on an "empty" slot is to start a career in it, which
    // would overwrite bytes that a later build might have been able to read.
    // Park the original under a salvage key, once, and report it.
    try {
      const salvage = `${key}__unreadable`
      if (localStorage.getItem(salvage) == null) localStorage.setItem(salvage, raw)
    } catch {}
    notePersistError(Object.assign(new Error('save unreadable'), { name: 'SaveCorrupt' }), { slot })
    lastPersistError = {
      kind: 'corrupt', at: Date.now(), detail: { slot },
      message: `Career ${slot + 1} could not be read. It has been set aside rather than overwritten — nothing was deleted.`,
    }
    return null
  }
}

// ---- Save migration ----
// Ensures saves from older builds get every field the current reducer expects.
// Each field is stamped with a safe default if missing — no blanks, no crashes.

const CURRENT_SAVE_VERSION = 3

// Exported for direct testing — pure function, no localStorage dependency
// (loadSlot, its only production caller, handles the localStorage read).
export function migrateCareer(c) {
  if (!c || typeof c !== 'object') return c

  // Stats
  c.stats = c.stats || { ret: 0, risk: 65, decision: 60, knowledge: 10 }
  c.stats.ret       = c.stats.ret       ?? 0
  c.stats.risk      = c.stats.risk      ?? 65
  c.stats.decision  = c.stats.decision  ?? 60
  c.stats.knowledge = c.stats.knowledge ?? 10

  // Core scalars
  c.cash         = c.cash         ?? 50000
  c.initialCash  = c.initialCash  ?? c.cash
  c.rank         = c.rank         || 'analyst'
  c.cityId       = c.cityId       || 'LONDON'
  c.dayIndex     = c.dayIndex     ?? 365
  c.daysPlayed   = c.daysPlayed   ?? 0
  c.seed         = c.seed         ?? (Date.now() >>> 0)

  // Arrays that must exist
  c.positions           = c.positions           || []
  c.closedTrades        = c.closedTrades        || []
  c.journal             = c.journal             || []
  c.eventLog            = c.eventLog            || []
  c.consumedShockIds    = c.consumedShockIds    || []
  c.pendingCascades     = c.pendingCascades     || []
  c.ambientCityEvents   = c.ambientCityEvents   || []
  c.readingList         = c.readingList         || []
  c.readArticles        = c.readArticles        || []
  c.commodTimesLog      = c.commodTimesLog      || []
  c.careerTimeline      = c.careerTimeline      || []
  c.cargoes             = c.cargoes             || []   // M4 — physical obligations
  c.tenders             = c.tenders             || []   // M5 — sealed bids
  c.trips               = c.trips               || []   // M6 — where the firm has sent you
  c.playLog             = c.playLog             || []   // M7 — behavioral playtest log
  c.lastQuarterAck      = c.lastQuarterAck      ?? 0    // M7 — quarterly reviews sat
  c.people              = c.people              || { rel: {} }  // M5 — the cast's memory of you

  // Objects that must exist
  // M2 — older saves predate the physical world: seed a fresh chain from the
  // career's own seed. Forward evolution is causal from here on; the save's
  // pre-existing price history simply predates the modelled chain.
  c.world               = c.world               || { physical: seedOilChain(c.seed ?? 1) }
  // M3 — and the firm's view of it, for saves that predate the intel layer.
  if (!c.world.intel) c.world.intel = seedIntel(c.world.physical, c.seed ?? 1, c.dayIndex ?? 365)
  if (!c.world.intel.siteExperience) c.world.intel.siteExperience = {}  // M6
  c.flags               = c.flags               || { geoElevatedDays: 0, complianceWarning: 0, mdRel: {} }
  c.flags.mdRel         = c.flags.mdRel         || {}
  c.personalBests       = c.personalBests       || { biggestWin: 0, biggestLoss: 0, bestDay: 0, worstDay: 0, longestWinStreak: 0, currentWinStreak: 0 }

  // Firm + salary + tenure (new fields)
  if (!c.firmId) {
    const defFirm = defaultFirmForCity(c.cityId || 'LONDON')
    c.firmId = defFirm?.id || 'sterling'
  }
  c.salary          = c.salary          ?? (rankById(c.rank)?.salary || 22000)
  c.lastPromotionDay = c.lastPromotionDay ?? 0

  // Nullable fields
  if (!('mood' in c))                    c.mood = 'focused'
  if (!('pendingPromotion' in c))        c.pendingPromotion = null
  if (!('promotionPending' in c))        c.promotionPending = null
  if (!('lastInsideTrackDay' in c))      c.lastInsideTrackDay = null
  if (!('demoMode' in c))                c.demoMode = false
  if (!('demoPromotionFired' in c))      c.demoPromotionFired = false
  if (!('daySummary' in c))              c.daySummary = null
  if (!('tradeFlash' in c))              c.tradeFlash = null
  if (!('annualReviewPending' in c))     c.annualReviewPending = null
  if (!('clientRequest' in c))           c.clientRequest = null
  if (!('peakEquity' in c))             c.peakEquity = c.cash ?? 50000
  if (!('crisisMode' in c))             c.crisisMode = null
  if (!('researchHints' in c))          c.researchHints = []
  if (!('headhunterOffer' in c))        c.headhunterOffer = null
  if (!('juniorTrader' in c))           c.juniorTrader = null
  if (!('seedId' in c))                 c.seedId = 'baseline'
  if (!('activePhasedEvent' in c))      c.activePhasedEvent = null
  if (!('pricesAtDayStart' in c))       c.pricesAtDayStart = {}
  if (!('regulatoryArc' in c))          c.regulatoryArc = null
  if (!('socialEventToday' in c))       c.socialEventToday = null
  if (!('recentSocialEvents' in c))     c.recentSocialEvents = []
  if (!('retired' in c))                c.retired = false
  if (!('legacyScore' in c))            c.legacyScore = null
  if (!('dailyPnLHistory' in c))        c.dailyPnLHistory = []
  if (!('achievements' in c))           c.achievements = []
  if (!('activeRumours' in c))          c.activeRumours = []
  if (!('tradingPlan' in c))            c.tradingPlan = null
  if (!('foundedFirm' in c))            c.foundedFirm = null
  // Block 4 migration
  if (!('weeklyForecasts' in c))        c.weeklyForecasts = []
  if (!('hotTake' in c))                c.hotTake = null
  if (!('hotTakeHistory' in c))         c.hotTakeHistory = []
  if (!('mdLimitBreach' in c))          c.mdLimitBreach = null
  if (!('mdSuspension' in c))           c.mdSuspension = null
  if (!('mdBreachCount' in c))          c.mdBreachCount = 0
  if (!('mdLastBreachDay' in c))        c.mdLastBreachDay = null
  // Block 8 migration
  if (!('tradingRules' in c))          c.tradingRules = []
  if (!('ruleViolations' in c))        c.ruleViolations = []
  if (!('ruleStreak' in c))            c.ruleStreak = 0
  // Blocks 5-7 migration
  if (!('lastTradeDay' in c))          c.lastTradeDay = c.dayIndex ?? 365
  if (!('watchlist' in c))             c.watchlist = []
  if (!('dayStage' in c))              c.dayStage = 'brief'
  if (!('dayStageDay' in c))           c.dayStageDay = null
  if (!('eventsResolvedDay' in c))     c.eventsResolvedDay = null
  if (!('weeklyChallenges' in c))      c.weeklyChallenges = []
  if (!('completedChallenges' in c))   c.completedChallenges = []
  if (!('demotionWarningDays' in c))   c.demotionWarningDays = 0
  // Block 10 migration
  if (!('activeArc' in c))                  c.activeArc = null
  if (!('completedArcs' in c))              c.completedArcs = []
  if (!('completedNPCStories' in c))        c.completedNPCStories = []
  if (!('lastRegimeLabel' in c))            c.lastRegimeLabel = null
  // Missing 9 migration
  if (!('yearEndBonus' in c))          c.yearEndBonus = null
  if (!('colleagueIdea' in c))         c.colleagueIdea = null
  if (!('syndicateTrade' in c))        c.syndicateTrade = null
  if (!('commodityMemory' in c))       c.commodityMemory = {}
  if (!('lastEconomicSurprise' in c))  c.lastEconomicSurprise = null
  if (!('lastWeatherEvent' in c))      c.lastWeatherEvent = null
  // Block 9 migration
  if (!('factionScore' in c))           c.factionScore = 0
  if (!('faction' in c))                c.faction = 'undecided'
  if (!('priceAlerts' in c))            c.priceAlerts = []
  if (!('researchNotes' in c))          c.researchNotes = []
  if (!('deskReaction' in c))           c.deskReaction = null
  if (!('insiderOfferPending' in c))    c.insiderOfferPending = null
  // Block 13 migration
  if (!('juniorAnalysts' in c))          c.juniorAnalysts = []
  if (!('rankObjectives' in c))          c.rankObjectives = null
  if (!('clientPortfolios' in c))        c.clientPortfolios = []
  if (!('pendingClientPortfolio' in c))  c.pendingClientPortfolio = null
  // Block 12 migration
  if (!('geopoliticalCrisis' in c))           c.geopoliticalCrisis = null
  if (!('completedGeopoliticalCrises' in c))  c.completedGeopoliticalCrises = []
  if (!('deskCultureEvent' in c))             c.deskCultureEvent = null
  // Calendar normalization: old/partial saves can carry a calendar with
  // just {day} — consumers read label/dayOfWeek and render "undefined".
  if (!c.calendar || c.calendar.label == null || c.calendar.dayOfWeek == null) {
    c.calendar = calendarFor(c.dayIndex || 0)
  }
  // Position normalization: imported/legacy saves can carry positions
  // without the fields the reducer always stamps (direction, qty,
  // notional). Renderers assume them (e.g. direction.toUpperCase()).
  // Defaults are applied with `??` against each field directly rather
  // than via post-spread precedence — an explicit `null` (which, unlike
  // `undefined`, survives a JSON round-trip) would otherwise win over
  // the computed default and reintroduce the exact gap this closes.
  if (Array.isArray(c.positions)) {
    c.positions = c.positions.map(p => {
      const qty = p?.qty ?? p?.size ?? 0
      return {
        ...p,
        direction: p?.direction ?? 'long',
        qty,
        notional: p?.notional ?? Math.abs(qty * (p?.entryPrice ?? 0)),
      }
    })
  }
  // Bankruptcy / equity tracking migration
  if (!('bankrupt' in c))            c.bankrupt = false
  if (!('startingEquity' in c))      c.startingEquity = c.initialCash ?? c.cash ?? 10000
  if (!('equityHistory' in c))       c.equityHistory = []
  if (!('careerTarget' in c))        c.careerTarget = null
  // The summer-internship rank was retired; careers begin on the graduate programme.
  if (c.rank === 'intern' || c.rank === 'intern_ii') c.rank = 'graduate'
  if (!Array.isArray(c.applications))   c.applications = []
  if (!Array.isArray(c.editionsLog))    c.editionsLog = []
  if (!Array.isArray(c.workingOrders))  c.workingOrders = []
  if (!Array.isArray(c.followedFirms))  c.followedFirms = []
  if (!('nearBankruptcy' in c))      c.nearBankruptcy = false
  // Storyline engine migration
  if (!c.activeStorylines)  c.activeStorylines = []
  if (!c.seenStorylineIds)  c.seenStorylineIds = []
  if (!('marcusWebbId' in c)) c.marcusWebbId = null
  if (!('thesisAccuracy' in c))   c.thesisAccuracy = { correct: 0, total: 0 }
  if (!('feesPaid' in c))         c.feesPaid = 0
  if (!('lifetimeBonuses' in c))  c.lifetimeBonuses = 0
  // Roguelite run state migration
  if (!c.runState || typeof c.runState !== 'object') {
    c.runState = {
      runId: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `run_${Date.now()}_${Math.floor(Math.random()*1e6)}`,
      archetypeId: 'instinct',
      modifierIds: [],
      runStarted: Date.now(),
      runEnded: null,
      runEndReason: null,
      cityId: c.cityId || 'LONDON'
    }
  } else {
    c.runState.archetypeId = c.runState.archetypeId || 'instinct'
    c.runState.modifierIds = Array.isArray(c.runState.modifierIds) ? c.runState.modifierIds : []
    c.runState.runStarted  = c.runState.runStarted ?? Date.now()
    c.runState.runEnded    = c.runState.runEnded ?? null
    c.runState.runEndReason= c.runState.runEndReason ?? null
    c.runState.cityId      = c.runState.cityId || c.cityId || 'LONDON'
    if (!c.runState.runId) {
      c.runState.runId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `run_${Date.now()}_${Math.floor(Math.random()*1e6)}`
    }
  }
  if (!('runEnded' in c)) c.runEnded = !!(c.runState && c.runState.runEnded)
  // New fields from current block migration
  if (!('difficultyMode' in c))      c.difficultyMode = 'career'
  if (!('tutorialProgress' in c))    c.tutorialProgress = { day: 1, dismissed: false, completedDays: [] }
  if (!('tutorialProgress' in c) || !c.tutorialProgress?.day) c.tutorialProgress = { day: 1, dismissed: false, completedDays: [], ...(c.tutorialProgress || {}) }
  if (!('priceHistory' in c))        c.priceHistory = {}
  if (!('streakData' in c))          c.streakData = { current: 0, longest: 0, lastResult: null }
  if (!('commodityMastery' in c))    c.commodityMastery = { CRUDE: 0, NATGAS: 0, GOLD: 0, COPPER: 0, WHEAT: 0 }
  // Anti-farming / balance mechanics migration
  if (!('tradesClosedToday' in c))   c.tradesClosedToday = 0
  if (!('lowEquityDays' in c))       c.lowEquityDays = 0
  if (!('pendingFiring' in c))       c.pendingFiring = null
  if (!('daysAtDeskBottom' in c))    c.daysAtDeskBottom = 0
  if (!('commodityStreaks' in c))    c.commodityStreaks = {}
  // Weekly rhythm migration
  if (!('weeklyState'     in c)) c.weeklyState     = 'call'
  if (c.weeklyState === 'advancing') c.weeklyState = 'playing' // rename old state
  if (!('weekEvents'      in c)) c.weekEvents      = []
  if (!('weekDayProgress' in c)) c.weekDayProgress = 0

  // History object
  if (!c.history || !c.history.priceHistory) {
    const history = generateHistory(c.seed)
    c.history    = history
    c.prices     = c.prices     || history.finalPrices
    c.variables  = c.variables  || history.finalVariables
  }
  // Variables normalization: fills any keys still sparse after the above
  // (saves that had *some* but not all variables set) at each variable's
  // long-run mean, so consumers never interpolate undefined/NaN. Runs
  // after the history restoration above so a save missing variables
  // entirely gets the historically-generated finalVariables, not flat
  // means for every key.
  {
    const vars = { ...(c.variables || {}) }
    for (const k of VARIABLE_KEYS) if (vars[k] == null) vars[k] = VARIABLES[k].mean
    c.variables = vars
  }
  // Ensure every commodity has history (forward-compat if new commodities added)
  for (const cm of COMMODITY_LIST) {
    if (!c.history.priceHistory[cm.id]) {
      c.history.priceHistory[cm.id] = [{ day: c.dayIndex, price: cm.basePrice || 100, volume: 1000000 }]
    }
    if (c.prices && c.prices[cm.id] == null) {
      const arr = c.history.priceHistory[cm.id]
      c.prices[cm.id] = arr[arr.length - 1]?.price ?? cm.basePrice ?? 100
    }
  }
  c.history.eventMarkers    = c.history.eventMarkers    || []
  c.history.variablesHistory = c.history.variablesHistory || []

  // Rivals
  if (!c.rivals || !Array.isArray(c.rivals) || c.rivals.length === 0) {
    c.rivals = initialiseRivals(c.seed)
  }

  // Character relationships + cohort
  c.characterRelationships = c.characterRelationships || {}
  if (!c.cohort || !Array.isArray(c.cohort) || c.cohort.length === 0) {
    c.cohort = initialiseCohort(c.seed)
  }

  // Identity (new field — old saves get inferred from trait or default)
  if (!c.identity) {
    c.identity = c.trait === 'sharp' ? 'instinctive'
               : c.trait === 'risk'  ? 'disciplined'
               : c.trait === 'people' ? 'relationship'
               : 'disciplined'
  }

  // Personal wellbeing metrics
  c.careerSatisfaction = c.careerSatisfaction ?? 50
  c.workFocus          = c.workFocus          ?? 60
  c.socialCapital      = c.socialCapital      ?? 50
  c.wellbeing          = c.wellbeing          ?? 60

  // Career depth (life events + tracks)
  if (!('reputation' in c))           c.reputation = 0

  // Reflection log

  // Fleet migration: if vessels lack routeId or vesselId, regenerate
  if (!c.fleet || c.fleet.length === 0 || !c.fleet[0]?.routeId) {
    c.fleet = generateFleet(c.seed + 7, c.dayIndex)
  }

  // ── Promotion ladder: one source of truth ──────────────────────────────────
  // Everything below is idempotent: a second pass finds nothing left to do, and
  // a value the save already holds legitimately is never overwritten.
  //
  // 1) The live mandate. The book used to be a top-level `bookSize`; it now
  //    lives inside the mandate with the other limits. The save's CURRENT book is
  //    carried across exactly as it stands - migration never reduces authority a
  //    career already holds. Rank-table limits are applied as a floor, which is
  //    how a rebalanced table (Analyst's second slot) reaches existing careers.
  {
    const m = (c.mandate && typeof c.mandate === 'object') ? c.mandate : {}
    const legacyBook = Number.isFinite(c.bookSize) ? c.bookSize : null
    const book = Number.isFinite(m.bookSize) ? m.bookSize : (legacyBook ?? rankBookFloor(c.rank, c))
    c.mandate = getMandate({ ...c, mandate: { ...m, bookSize: book } })
    delete c.bookSize
  }
  // 2) Ranks already served.
  if (!Array.isArray(c.rankHistory)) c.rankHistory = []
  // 2b) The non-trading cash ledger. Cohort performance excludes cash the desk
  //     handed over (bonus), so a save that predates the ledger starts it EMPTY:
  //     what it has already been paid is grandfathered in (nobody's standing
  //     changes on load, and the next promotion re-bases the class on the level
  //     they then hold), and only bonuses received from here on are kept out of
  //     the competition.
  if (!Number.isFinite(c.externalCash)) c.externalCash = 0
  if (!Number.isFinite(c.cohortSeatFailures)) c.cohortSeatFailures = 0
  // 3) The cohort's review clock, and the single reviews-in-band counter. The
  //    gate used to read a top-level counter while the screens read a member
  //    field nothing wrote; the count now lives on the player's own cohort entry.
  if (c.careerCohort && Array.isArray(c.careerCohort.members)) {
    const co = c.careerCohort
    if (co.lastReviewDay == null) {
      const legacyDay = (co.lastReviewQuarter || 0) * COHORT_REVIEW_DAYS
      co.lastReviewDay = Math.min(Math.max(legacyDay, c.lastPromotionDay ?? 0), c.dayIndex ?? Infinity)
      co.createdDay = co.createdDay ?? co.lastReviewDay
      co.reviewsHeld = co.reviewsHeld ?? (co.lastReviewQuarter || 0)
    }
    delete co.lastReviewQuarter
    // The per-member count was called quartersInBand; it counts desk reviews.
    for (const m of co.members) {
      if (m.reviewsInBand == null) m.reviewsInBand = m.quartersInBand || 0
      delete m.quartersInBand
    }
    if (typeof c.cohortQuartersInBand === 'number') {
      const me = co.members.find(x => x.isPlayer)
      if (me) me.reviewsInBand = c.cohortQuartersInBand
    }
  }
  delete c.cohortQuartersInBand
  // 4) A cohort left over from another rank or firm is not this player's class.
  //    Rebuild it here rather than waiting for the next simulated day.
  if (c.careerCohort && !cohortIsCurrent(c)) {
    try { c.careerCohort = freshCareerCohort(c, getTradingEquity(c)) } catch { c.careerCohort = null }
    c.cohortSlotOpen = false
    c.cohortSeatFailures = 0
    c.cohortQuartersAtBottom = 0
  }
  // 5) Objectives generated under the old definitions (cumulative scoring, the
  //    two that could never be completed) are regenerated against this rank's
  //    own work.
  if (c.rankObjectives && c.rankObjectives.version !== OBJECTIVES_VERSION) {
    try { c.rankObjectives = generateRankObjectives(c) } catch { c.rankObjectives = null }
  }
  // 6) A ceremony that was already queued. Three kinds:
  //      - the scripted demo: left alone;
  //      - one earned the genuine way under the rules before desk reviews
  //        (reason 'cohort_gate', saved by an older build): the player did the
  //        work, so it is kept and honoured as 'earned_legacy' instead of
  //        making them sit several more reviews for a promotion they already
  //        had in hand;
  //      - anything else, which the evaluator must still support or it is
  //        withdrawn (this is where the old objectives-only promotions, which
  //        skipped the cohort, the reviews and the seat, go).
  if (c.pendingPromotion && c.pendingPromotion.reason !== 'demo' && c.pendingPromotion.reason !== 'earned_legacy') {
    try {
      const nextRung = nextRankAfter(c.rank)
      const olderBuild = (c.version || 0) < 3
      if (olderBuild && c.pendingPromotion.reason === 'cohort_gate' && nextRung && c.pendingPromotion.id === nextRung.id) {
        c.pendingPromotion = { ...c.pendingPromotion, reason: 'earned_legacy' }
      } else {
        const st = getPromotionStatus(c)
        if (!st.eligible || st.nextRankId !== c.pendingPromotion.id) c.pendingPromotion = null
      }
    } catch { c.pendingPromotion = null }
  }
  c.version = CURRENT_SAVE_VERSION
  return c
}

export function deleteSlot(slot) {
  try {
    localStorage.removeItem(scopedKey(SAVE_PREFIX + slot))
    localStorage.removeItem(`${scopedKey(SAVE_PREFIX + slot)}__unreadable`)
    const raw = localStorage.getItem(scopedKey(SAVE_INDEX))
    const idx = raw ? JSON.parse(raw) : {}
    delete idx[slot]
    localStorage.setItem(scopedKey(SAVE_INDEX), JSON.stringify(idx))
    // Freeing a slot is the remedy the quota message suggests, so clear the
    // warning — the next write will re-raise it if there still isn't room.
    clearPersistError()
  } catch {}
}

// ---- Context ----

const StoreContext = createContext(null)
const DispatchContext = createContext(null)

export function StoreProvider({ initial, middleware, children }) {
  const [state, dispatch] = useReducer(reducer, initial)

  // Optional middleware lets a parent mode gate or rewrite actions before they
  // hit the reducer. `middleware(action, state)` may return:
  //   - false              → drop the action
  //   - undefined / true   → let the original action through
  //   - a new action obj   → dispatch the replacement instead
  const stateRef = React.useRef(state)
  stateRef.current = state
  const wrappedDispatch = useMemo(() => {
    const fireSound = (action) => {
      // Meta-2 + F18 + F20: every dispatch routes through here, so this
      // single map wires sound + haptics + analytics into every component.
      try { track(`action.${action.type}`) } catch {}
      switch (action.type) {
        case 'OPEN_POSITION':     sfx.tradeOpen(); haptics.tap(); break
        case 'CLOSE_POSITION':    sfx.tradeClose(); haptics.pop(); break
        case 'START_DAY':         sfx.dayTick(); break
        case 'UNLOCK_ACHIEVEMENT':sfx.achievement(); haptics.success(); break
        case 'START_COMEBACK_ARC':sfx.cinematic(); break
        case 'CRISIS_REDUCE_BOOK':
        case 'CRISIS_HEDGE':
        case 'CRISIS_ADD':        sfx.click(); break
        case 'CHOOSE_BURNOUT_RESPONSE': sfx.modalSpring(); break
        case 'RENAME_TRADE':      sfx.click(); break
        case 'SET_TRADER_NAME':   sfx.achievement(); break
        case 'COMMISSION_RESEARCH': sfx.click(); break
        default: break
      }
    }
    if (typeof middleware !== 'function') {
      return (action) => { fireSound(action); dispatch(action) }
    }
    return (action) => {
      const result = middleware(action, stateRef.current)
      if (result === false) return
      const final = result && result !== true ? result : action
      fireSound(final)
      dispatch(final)
    }
  }, [middleware])

  // Persist after every state change, debounced — but flush immediately on a
  // day-boundary change (dayIndex advancing) so a day's outcome is never
  // lost to a coalesced write, and on pagehide so closing the tab mid-debounce
  // doesn't drop the last few seconds of trading. Previously ran persist()
  // — a full-state JSON.stringify — synchronously on every single dispatch
  // (click, hover-driven state, etc.) despite a comment claiming a throttle
  // that didn't exist.
  const persistTimerRef = React.useRef(null)
  const lastPersistedDayRef = React.useRef(state?.dayIndex)
  useEffect(() => {
    if (!state || state.slot == null) return
    const dayChanged = state.dayIndex !== lastPersistedDayRef.current
    if (dayChanged) lastPersistedDayRef.current = state.dayIndex
    // A day boundary used to persist SYNCHRONOUSLY, on the spot. During an
    // Advance run the runner steps a day every 180ms (App.jsx), so that put a
    // full-state JSON.stringify plus a synchronous localStorage write — 11ms
    // at year-one size, and growing with the career — inside every tick of an
    // animation the player is watching. On the mobile PWA target that is where
    // the first visible jank came from.
    //
    // Both paths are debounced now, the day boundary on a shorter timer. A
    // run's days coalesce into one write while it plays, the trailing timer
    // still lands the final state ~120ms after the run stops, and pagehide
    // below flushes synchronously if the tab closes first — so nothing is
    // durable-critical is riding on the per-day write it used to do.
    clearTimeout(persistTimerRef.current)
    persistTimerRef.current = setTimeout(() => persist(stateRef.current), dayChanged ? 120 : 300)
    return () => clearTimeout(persistTimerRef.current)
  }, [state])

  useEffect(() => {
    const flush = () => {
      if (stateRef.current && stateRef.current.slot != null) persist(stateRef.current)
    }
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [])

  const value = useMemo(() => ({ state, dispatch: wrappedDispatch }), [state, wrappedDispatch])
  return (
    <DispatchContext.Provider value={wrappedDispatch}>
      <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
    </DispatchContext.Provider>
  )
}

export function useStore() {
  return useContext(StoreContext)
}

// Dispatch-only context, split out from StoreContext so a component that
// only fires actions (never reads state in its own render) can subscribe to
// this instead of useStore() and skip re-rendering on every state change.
// wrappedDispatch is stable (memoized on [middleware], which essentially
// never changes), so this context's value never changes identity — a
// consumer of ONLY useDispatch() re-renders zero times after mount.
//
// This is groundwork, not a re-render fix by itself: useStore() still reads
// StoreContext (which changes every dispatch) because nearly every existing
// consumer needs `state`, not just `dispatch`. The win applies as components
// are individually migrated to useDispatch() where they genuinely don't need
// state in their own render — a selector hook (useStore(selector)) is the
// next step if profiling shows this still isn't enough (remediation S9).
export function useDispatch() {
  return useContext(DispatchContext)
}

// ---- Day orchestration ----

// Decide which scheduled event(s) fire today.
// Moved to engine/dayResolve.js (M7) so the live Market Window previews the
// day with the exact queue the reducer runs. Re-exported for old importers.

export { scheduledEventsForToday, rollShock } from '../engine/dayResolve.js'
