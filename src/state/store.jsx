// Game state: a React context + reducer. All transitions go through dispatch.
// Persistence: auto-save to localStorage after each day.

import React, { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import { generateHistory, stepMarket } from '../engine/prices.js'
import { mulberry32 } from '../engine/prng.js'
import { sfx } from '../utils/sound.js'
import { observeTrade } from '../engine/traderDNA.js'
import { haptics } from '../utils/haptics.js'
import { track } from '../utils/analytics.js'
import { freshCohort as freshCareerCohort, stepCohort as stepCareerCohort, syncPlayerEquity as syncCareerCohortPlayer } from '../engine/careerCohort.js'
import { computeAnnualBonus } from '../engine/bonusPool.js'
import { COHORT_PROMOTION, checkCohortPromotion, checkManageOut, nextRankAfter } from '../engine/cohortPromotion.js'
import { rankedCohort as rankedCareerCohort } from '../engine/careerCohort.js'
import { chatterForPlayerTrade, chatterForNpcSelf, gossipForWeek, lunchInvitation, nightOutInvitation } from '../engine/cohortChatter.js'
import { generateTransferOffers, applyTransfer, canReceiveTransferOffers } from '../engine/firmTransfer.js'
import { rollPartnerEvent, advanceLpArc, NAMED_LPS } from '../engine/partnerArcs.js'
import { nextArcToFire } from '../engine/careerArcs.js'
import { shouldFireRivalryArc, buildRivalryArc, rollNpcLifeEvent } from '../engine/cohortDeep.js'
import { CITIES } from '../data/cities.js'
import { CITY_CARDS, UNIVERSAL_CARDS, WEEKEND_CARDS, LIFE_TEXTURE_CARDS, buildDeskReviewCard } from '../data/situationCards.js'
import { SCHEDULED_EVENTS, SHOCK_EVENTS, EXTREME_EVENTS, SHOCK_DAILY_PROB, shockWeight, CITY_EVENTS } from '../engine/events.js'
import { themeShockEvents } from '../engine/themeEvents.js'
import { themeCategoryMultiplier } from '../engine/leagueThemes.js'
import { calendarFor, isWeekend, upcomingScheduled } from './calendar.js'
import { generateFleet, rotateFleet, vesselStatus, applyShippingDisruption, disruptByChokepoint } from '../engine/vessels.js'
import { rankById } from '../engine/ranks.js'
import { FIRMS, defaultFirmForCity, deskPoolForFirm } from '../data/firms.js'
import { COMMODITIES, COMMODITY_LIST } from '../engine/commodities.js'
import { cityCharacters } from '../data/characters.js'
import { initialiseCohort, stepCohort } from '../engine/cohort.js'
import {
  consequencesForCardChoice,
  consequenceForTradeClose,
  consequenceForNegotiation,
  consequenceForRankUp
} from '../engine/consequences.js'
import { initialiseRivals, stepRivals, leaderboard } from '../engine/rivals.js'
import { playerSpecialisation } from '../engine/specialisation.js'
import { HISTORICAL_SEEDS, applySeed } from '../data/historicalSeeds.js'
import { rollAmbient } from '../engine/ambient.js'
import { articleFromEvent, weeklyMarketsArticle, careerArticle, generateAmbientArticle, bloombergMomentArticle } from '../engine/commodTimes.js'
import { pickLegacyTrader, buildLegacyArticle, buildLegacyColleagueIdea, buildLegacyHeadhunterOffer } from '../engine/legacyTraders.js'
import { rollClientRequest } from '../data/clientRequests.js'
import { rollPhasedEvent, phasedEventComplete } from '../engine/phasedEvents.js'
import { rollSocialEvent } from '../data/socialEvents.js'
import { checkAchievements } from '../engine/achievements.js'
import { rollRumours } from '../data/rumours.js'
import { checkLimitBreach } from '../engine/mdLimits.js'
import { rollWeatherEvent } from '../engine/weatherEvents.js'
import { getDueRelease, scoreRelease, buildSurpriseEvent } from '../engine/economicSurprises.js'
import { rollNewArc, advanceArc } from '../engine/commodityArcs.js'
import { rollNPCStory, applyNPCChoice } from '../data/npcStories.js'
import { rollGeopoliticalCrisis } from '../engine/geopoliticalEvents.js'
import { rollCityArc, applyCityArcChoice } from '../data/cityArcs.js'
import { ARCHETYPES } from '../data/archetypes.js'
import { RUN_MODIFIERS, getModifier } from '../data/runModifiers.js'
import { isModifierActive, bookSizeMultiplier } from '../engine/roguelite.js'
import { settleOption } from '../engine/options.js'
import { evaluateMissionCompletion } from '../engine/missions.js'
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
  const { name, university, identity, trait, slot, negotiated, seedId, negotiationBonus = 0, archetypeId, modifierIds, cityId, startingBonusIds, eraId, demoMode } = opts
  const resolvedEra = getEra(eraId) ? eraId : randomEraId()
  // Roguelite: resolve archetype + modifiers + city (with safe fallbacks).
  const archetype = (() => {
    try { return ARCHETYPES.find(a => a.id === archetypeId) || null } catch { return null }
  })()
  const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0
  const history = generateHistory(seed)
  const archetypeCashMod = archetype?.startCash || 0
  const startingCash = 50_000 + (negotiated ? (negotiationBonus || 2_000) : 0) + archetypeCashMod
  const startCity = cityId || 'LONDON'
  const startFirm = defaultFirmForCity(startCity)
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
    energy: 100,
    stats: startStats,
    rank: 'intern',
    firmId: startFirm?.id || 'sterling',
    salary: startRank.salary || 22_000,
    bookSize: effectiveBookSize,
    lastPromotionDay: dayIndex,
    demoMode: !!demoMode,                // scripted run for filming — forces a day-7 promotion, never saves
    demoPromotionFired: false,
    cityId: startCity,
    dayIndex,
    history,                             // {priceHistory, variablesHistory, eventMarkers}
    prices: history.finalPrices,
    variables: history.finalVariables,
    positions: [],                       // open positions
    closedTrades: [],                    // closed history
    journal: [],                         // narrative log
    eventLog: [],                        // event firings
    completedScheduled: {},              // dedupe scheduled events fired today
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
    pendingEvent: null,                  // event card waiting for player reaction
    todayCard: null,                     // active situation card
    usedSixthSense: false,               // Instinct archetype ability — once per run
    sixthSenseReveal: null,              // { commodityId, pct } — tomorrow's move, once revealed
    situationCheckedDay: null,           // dayIndex we last resolved a DRAW_CARD check (vs "not checked yet")
    lastSituationCardDay: null,          // cooldown so situation cards are occasional (~2x/week), not daily
    pendingDeskReview: null,             // held desk-review gamble, resolves vs the market
    deskWatch: null,                     // { untilDay, bookBefore } while the book is cut
    lastDeskReviewDay: null,             // cooldown so the desk review is rare, not daily
    todayBrief: null,
    daySummary: null,
    promotionPending: null,
    eodReady: false,
    intelHints: [],                      // intel snippets to feed into morning brief
    lastInsideTrackDay: null,            // networker "Inside Track": last colleague-tip day
    consequenceLog: negotiated ? [consequenceForNegotiation(dayIndex)] : [],
    lastConsequenceReferenceDay: null,   // last day the brief cited a consequence
    mood: 'focused',                     // current derived mood
    moodHistory: [],                     // {day, mood}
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
    characterMemory: {},                 // charId → [{day, text}]
    cohort: initialiseCohort(seed),      // intern/graduate leaderboard peers
    careerCohort: null,                  // v2 firm-rank cohort (initialised lazily after newCareer returns)
    // Personal wellbeing metrics (0-100 gauges)
    careerSatisfaction: startSatisfaction,
    workFocus: 60,
    socialCapital: startSocial,
    wellbeing: 60,
    reflections: [],                     // weekly reflection answers [{day, weekLabel, gotRight, gotWrong, watching}]
    personalBests: {                     // Fix 5 tracker
      biggestWin: 0, biggestLoss: 0, bestDay: 0, worstDay: 0,
      longestWinStreak: 0, currentWinStreak: 0
    },
    tutorialSeen: {},                    // id -> true
    annualReviewPending: null,           // F9: annual performance review data
    clientRequest: null,                 // F6: active client request
    pendingPromotion: null,              // promotion cinematic queued for EOD
    careerTimeline: [],                  // {day, kind, text} milestones
    weeklyReports: [],                   // Feature: archived weekly reports
    currentWeeklyReportId: null,         // id of the active Monday report
    thesisAccuracy: { correct: 0, total: 0 },
    seenFeatureIntros: [],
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
    juniorCoachDays: [],                 // days when coach action was taken
    // F7: Junior trader (legacy mode — unlocks at Partner)
    juniorTrader: null,                  // { name, startDay, pnl, trades, rating, startCash }
    // F10: Historical seed
    seedId: seedId || 'baseline',
    seedLabel: null,
    seedNote: null,
    // F2: Multi-day phased events
    activePhasedEvent: null,   // { eventId, startDay }
    // New features
    pricesAtDayStart: {},      // snapshot for P&L attribution
    lowEnergyDays: 0,          // consecutive days below 20% energy
    sabbatical: null,          // { startDay, wellbeingBonus, focusBonus }
    regulatoryArc: null,       // { startDay, choices, resolved }
    regulatoryArcPhase: null,  // which phase card is active
    socialEventToday: null,    // social calendar event for today
    recentSocialEvents: [],    // ids of recent social events (for variety)
    retired: false,            // retirement flag
    legacyScore: null,         // final legacy score on retirement
    retirementRequested: false,// player clicked Retire — shows retirement ceremony
    // New features (Block 3)
    dailyPnLHistory: [],       // [{dayIndex, pnl}] — 365-day rolling P&L for calendar heatmap
    achievements: [],          // unlocked achievement IDs
    activeRumours: [],         // active desk rumours [{id, text, commodity, direction, truthRate, ...}]
    tradingPlan: null,         // {text, dayIndex} — today's pre-market plan
    monthlyCheckIn: null,      // {message, sentiment, monthLabel, monthReturn, dayIndex} — MD monthly note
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
    weeklyChallenges: [],      // [{id, text, type, target, reward}] — reset each Monday
    completedChallenges: [],   // [{id, weekIndex, rewardStat, rewardAmount, dayIndex}]
    demotionWarningDays: 0,    // consecutive days below current rank stat floor
    // New features (missing 9)
    yearEndBonus: null,        // {yearNumber, bonusAmount, multiplier, grade, message, salary}
    colleagueIdea: null,       // {charName, commodity, direction, reasoning, confidence, sizePct, day}
    syndicateTrade: null,      // {commodity, direction, proposedBy, reasoning, poolSize, yourContribution, deadline, joined}
    portfolioMandate: null,    // {clientName, targetReturnPct, maxDrawdownPct, deadline, startEquity, startDay, status}
    commodityMemory: {},       // {commodityId: tradeCount} — market remembers crowding
    lastEconomicSurprise: null,// {id, title, beat, narrative, dayIndex}
    lastWeatherEvent: null,    // {kind, title, commodity, narrative, dayIndex}
    // Block 10
    activeArc: null,           // active commodity storyline arc
    completedArcs: [],         // completed arc ids
    activeNPCStory: null,      // active NPC relationship story
    completedNPCStories: [],   // completed NPC story ids
    pendingRegimeTransition: null, // {from, to, direction, headline, implication, dayIndex}
    lastRegimeLabel: null,     // last known macro regime label for change detection
    timerChallengeMode: false, // opt-in timer on situation cards
    legacyTradeOffer: null,    // {commodity, direction, tradeName, narrative, stake, deadline}
    legacyTradeResult: null,   // {tradeName, pnl, move, won, legacyScore, epitaph}
    completedFirmMissions: [], // completed firm mission ids
    // New features (Block 9)
    factionScore: 0,           // -100 (flow) to +100 (macro) — shifts with trading behaviour
    faction: 'undecided',      // 'macro' | 'flow' | 'undecided'
    quarterlyReview: null,     // {dayIndex, metrics} — triggers every 90 days
    lastQuarterlyReviewDay: 0, // dayIndex of last quarterly review
    priceAlerts: [],           // [{id, commodity, targetPrice, direction, setDay, triggered}]
    researchNotes: [],         // [{weekIndex, commodity, text, submittedDay, scoredDay, correct, priceAtSubmit}]
    retirementCountdown: null, // {startDay, endDay, totalDays}
    deskReaction: null,        // {type: 'celebrate'|'commiserate', text, tradeId} — shown on big trade close
    insiderOfferPending: null, // {commodity, direction, source, day} — MNPI test
    // Block 13
    challengeMode: false,          // hard mode — 25% drawdown = career end
    challengeFailed: false,        // set when challenge mode drawdown exceeded
    activeCityArc: null,           // active city-specific story arc
    completedCityArcs: [],         // completed city arc ids
    juniorAnalysts: [],            // [{id, name, skill, hireDay, currentTask}]
    rankObjectives: null,          // {rank, deadlineDay, objectives[], promotionUnlocked}
    clientPortfolios: [],          // multi-client mandate array
    pendingClientPortfolio: null,  // offer waiting for player accept/pass
    // Block 12
    geopoliticalCrisis: null,     // active geopolitical event card {id, headline, type, commodity, ...}
    completedGeopoliticalCrises: [], // ids of crises already seen
    deskCultureEvent: null,       // optional desk event {id, type, title, description, ...}
    annualReport: null,           // year-end annual report {yearNumber, startEquity, endEquity, ...}
    showTradeBuilder: false,      // toggle for Trade Builder Wizard modal
    difficultyMode: 'career',           // 'learning' | 'career' | 'challenge'
    tutorialProgress: { day: 1, dismissed: false, completedDays: [] },
    weeklyFocus: null,               // { id, title, goals } — current weekly learning focus
    mdConversationLog: [],           // [{day, id, tone}] — log of MD conversations
    firstTradeDone: false,           // has the player placed their first trade?
    marketQuestionLog: [],           // [{day, question, correct, answer}]
    pwaPromptShown: false,           // has the PWA install prompt been shown?
    dayCloseData: null,              // {date, biggestMove, events, positionSummary} set at day close
    priceHistory: {},                // { CRUDE: [p1,p2,...], ... } — ring buffer, last 10 prices per commodity
    streakData: { current: 0, longest: 0, lastResult: null }, // win/loss streak tracking
    commodityMastery: { CRUDE: 0, NATGAS: 0, GOLD: 0, COPPER: 0, WHEAT: 0 }, // 0–100 mastery per commodity
    lastQuizWeek: null,              // week number of last completed weekly quiz
    seenRegimeIds: [],               // regime IDs for which the onboarding card has been shown
    currentMission: null,            // { id, title, description, completed, reward }
    completedMissions: [],           // [{ id, day }]
    missionStreak: 0,                // consecutive days the daily mission has been completed
    bestMissionStreak: 0,            // peak streak hit during this career
    lastMissionDay: null,            // dayIndex of the most recent mission completion
    // Bankruptcy / equity tracking
    bankrupt: false,
    startingEquity: 50_000 + (negotiated ? (negotiationBonus || 2_000) : 0), // snapshot for benchmark comparison
    equityHistory: [],               // [{day, equity}] for equity curve
    interruptionsSeen: [],           // track which educational interruptions have fired today
    lastSavedDay: 0,                 // dayIndex at last explicit save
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
    recentCareerEventIds: [],        // ids of recently fired career events (deduplication)
    firedLifeEventIds: [],           // ids of life events already consumed this run (once-per-run)
    lastLifeEventDay: 0,             // dayIndex of the last life event, for cooldown
    reputation: 0,                    // -20..+20 desk/street reputation, moved by life events
    firmStatus: 'ok',                // 'ok' | 'collapsed' — set by firm-collapse life event
    firmChangePending: null,         // { fromDay, reason } — life event forcing a firm move
    careerTrack: null,                // 'bank' | 'hedge_fund' | 'trading_house' | 'prop_shop' — chosen at day 365
    pendingCareerTrack: false,       // shows the CareerTrackScreen when true
    weeklyThesis: '',                // player's weekly macro thesis
    weekStartEquity: 0,              // equity snapshot at Monday open
    weekStartPrices: {},             // price snapshot at Monday open
    weekEvents: [],                  // events accumulated during auto-advance
    weekDayProgress: 0,              // how many days have auto-advanced this week (0-3)
    lossBook: [],                    // recorded trade autopsies [{day, tradeId, believed, happened, tell}]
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
  if (state.careerCohort && state.careerCohort.members) return state
  return { ...state, careerCohort: freshCareerCohort(state) }
}

export function newCareerWithSeed({ name, university, identity, trait, slot, negotiated, seedId, negotiationBonus = 0, archetypeId, modifierIds, cityId, startingBonusIds, eraId }) {
  const base = newCareer({ name, university, identity, trait, slot, negotiated, seedId, negotiationBonus, archetypeId, modifierIds, cityId, startingBonusIds, eraId })
  const withBonuses = _applyStartingBonuses(base, startingBonusIds)
  if (seedId && seedId !== 'baseline') return applySeed(withBonuses, seedId)
  return withBonuses
}

// ---- Reducer ----

// Daily-mission auto-detect: wraps the next state of trade-open, trade-close
// and day-advance cases. Mirrors the COMPLETE_MISSION case exactly so streak
// math stays in sync whether completion is manual or automatic.
function withMissionAutoCheck(nextState, action) {
  const mission = nextState.currentMission
  if (!mission || mission.completed) return nextState
  let done = false
  try { done = evaluateMissionCompletion(nextState, action) } catch { done = false }
  if (!done) return nextState
  // STEP_MARKET has already advanced dayIndex; credit the day that closed.
  const today = action.type === 'STEP_MARKET' ? nextState.dayIndex - 1 : nextState.dayIndex
  const last = nextState.lastMissionDay
  const prevStreak = nextState.missionStreak || 0
  let newStreak
  if (last == null) newStreak = 1
  else if (today === last) newStreak = prevStreak || 1
  else if (today === last + 1) newStreak = prevStreak + 1
  else newStreak = 1
  return {
    ...nextState,
    currentMission: { ...mission, completed: true, autoCompleted: true },
    completedMissions: [...(nextState.completedMissions || []), { id: mission.id, day: today }],
    missionStreak: newStreak,
    bestMissionStreak: Math.max(nextState.bestMissionStreak || 0, newStreak),
    lastMissionDay: today,
  }
}

// Exported (in addition to being used internally by useReducer in
// StoreProvider) so tests can dispatch actions against it directly without
// rendering React — see test/helpers/loadStore.mjs.
export function reducer(state, action) {
  switch (action.type) {
    case 'LOAD':
      return action.state

    case 'START_DAY': {
      // Career v2 — lazily init + step the cohort every day so the sidebar
      // shows fresh per-day equity. Step uses a small market-correlated
      // component so a market move pulls the whole cohort with it.
      const ensured = _ensureCareerCohort(state)
      const cohortWithMe = syncCareerCohortPlayer(ensured.careerCohort, ensured.equity || ensured.cash || 50000)
      const dailyMarketRet = (() => {
        try {
          const prices = state.prices, prev = state.pricesAtDayStart || prices
          const ids = Object.keys(prices).slice(0, 5)
          let sum = 0
          for (const id of ids) sum += ((prices[id] - prev[id]) / (prev[id] || 1)) || 0
          return sum / Math.max(1, ids.length)
        } catch { return 0 }
      })()
      let steppedCohort = stepCareerCohort(cohortWithMe, 1, dailyMarketRet)
      // Career v2 Phase 3 — fire the cohort review cinematic every 60 days.
      let pendingCohortReview = state.pendingCohortReview || null
      let cohortQuartersInBand = state.cohortQuartersInBand || 0
      let cohortQuartersAtBottom = state.cohortQuartersAtBottom || 0
      let cohortSlotOpen = state.cohortSlotOpen || false
      let pendingPromotion = state.pendingPromotion || null
      let pendingManageOut = state.pendingManageOut || null
      let pendingPartnerRetirement = state.pendingPartnerRetirement || null
      const lastQuarter = steppedCohort.lastReviewQuarter || 0
      const dueQuarterIndex = Math.floor(state.dayIndex / 60)
      if (dueQuarterIndex > lastQuarter && dueQuarterIndex >= 1) {
        pendingCohortReview = { quarterIndex: dueQuarterIndex, firedDay: state.dayIndex }
        steppedCohort = { ...steppedCohort, lastReviewQuarter: dueQuarterIndex }
        // Career v2 Phase 4 — quarterly counters + slot roll.
        try {
          const ranked = rankedCareerCohort(steppedCohort)
          const me = ranked.find(r => r.isPlayer)
          if (me) {
            const cfg = COHORT_PROMOTION[state.rank || 'intern']
            const inBand = cfg && me.position <= cfg.topN
            const bottomThreshold = Math.ceil(ranked.length * 0.8)
            const isBottom = me.position >= bottomThreshold
            cohortQuartersInBand = inBand ? cohortQuartersInBand + 1 : 0
            cohortQuartersAtBottom = isBottom ? cohortQuartersAtBottom + 1 : 0
            // Slot opening roll — only for slotted ranks (junior+).
            // Partner retirement events at the player's firm also open slots.
            if (cfg && cfg.slotOpenPerYear != null) {
              const probPerQuarter = cfg.slotOpenPerYear / 4
              if (Math.random() < probPerQuarter) cohortSlotOpen = true
              // Partner-rank specific: roll for retirement at the player's firm
              if (state.rank === 'vp' && state.firmId) {
                try {
                  const { rollPartnerEvent } = require('../engine/partnerArcs.js')
                  // require won't work in ESM — handled via top-of-file import below
                } catch {}
              }
            } else {
              cohortSlotOpen = true  // unlimited slots at low ranks
            }
          }
        } catch {}

        // Career v2 Batch A — actually fire promotion / manage-out when gates align.
        try {
          // 1) Cohort-promotion firing
          if (!pendingPromotion) {
            const promoCheck = checkCohortPromotion({
              ...state,
              careerCohort: steppedCohort,
              cohortQuartersInBand,
              cohortSlotOpen,
            })
            if (promoCheck.eligible) {
              const next = nextRankAfter(state.rank || 'intern')
              if (next) {
                // Shape must match what PromotionScreen/CONFIRM_PROMOTION read:
                // next.id, next.label, next.cityId. Cohort promotions don't
                // relocate the player — city moves are a separate mechanic
                // (headhunter offers / TransferMarket).
                pendingPromotion = {
                  id: next.id,
                  label: next.label,
                  cityId: null,
                  cohortPosition: promoCheck.position,
                  reason: 'cohort_gate',
                }
                // Consume the slot
                cohortSlotOpen = false
                cohortQuartersInBand = 0
              }
            }
          }
          // 2) Manage-out firing
          if (!pendingManageOut) {
            const manageCheck = checkManageOut({
              ...state,
              careerCohort: steppedCohort,
              cohortQuartersAtBottom,
            })
            if (manageCheck.atRisk && manageCheck.severity !== 'safe') {
              pendingManageOut = {
                severity: manageCheck.severity,
                quartersAtBottom: manageCheck.quartersAtBottom,
              }
            }
          }
          // 3) Partner-retirement rolls at VP+ at the player's firm
          if (!pendingPartnerRetirement && (state.rank === 'vp' || state.rank === 'partner')) {
            const event = rollPartnerEvent(state.firmId)
            if (event?.event === 'retirement') {
              pendingPartnerRetirement = event
              // Opening a partner seat directly opens the slot for VPs
              if (state.rank === 'vp') cohortSlotOpen = true
            }
          }
        } catch (e) {
          // Fail-soft — never crash daily tick
        }
      }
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
      // Career 50 #5, #8 — weekly events: gossip + lunch + (rarely) night-out.
      let pendingGossip = state.pendingGossip || null
      let pendingLunch = state.pendingLunch || null
      let pendingNightOut = state.pendingNightOut || null
      const weekIndex = Math.floor(state.dayIndex / 5)
      const lastWeek = state.lastCohortWeekIndex || 0
      if (weekIndex > lastWeek) {
        try {
          if (!pendingGossip && Math.random() < 0.5) {
            pendingGossip = gossipForWeek(steppedCohort, weekIndex)
          }
          if (!pendingLunch && Math.random() < 0.4) {
            pendingLunch = lunchInvitation(steppedCohort, weekIndex)
          }
          if (!pendingNightOut && weekIndex % 4 === 0 && Math.random() < 0.6) {
            pendingNightOut = nightOutInvitation(steppedCohort, weekIndex)
          }
        } catch {}
      }
      // Career 50 Tier 6 — roll a narrative arc daily (cheap; arcs are rare).
      let pendingCareerArc = state.pendingCareerArc || null
      if (!pendingCareerArc) {
        try {
          pendingCareerArc = nextArcToFire(state) || null
        } catch {}
      }
      // Career 50 Tier 3 — cohort polish: rivalry arc + NPC life events.
      let activeRivalryArc = state.activeRivalryArc || null
      let cohortNpcLifeEvent = state.cohortNpcLifeEvent || null
      let lastNpcLifeEvent = state.lastNpcLifeEvent || {}
      if (!activeRivalryArc && pendingCohortReview) {
        try {
          if (shouldFireRivalryArc({ ...state, careerCohort: steppedCohort })) {
            activeRivalryArc = buildRivalryArc({ ...state, careerCohort: steppedCohort })
          }
        } catch {}
      }
      // Expire stale rivalry arcs
      if (activeRivalryArc && (state.dayIndex - activeRivalryArc.startedDay) > activeRivalryArc.durationDays) {
        activeRivalryArc = null
      }
      if (!cohortNpcLifeEvent) {
        try {
          const event = rollNpcLifeEvent({ ...state, careerCohort: steppedCohort, lastNpcLifeEvent }, state.dayIndex || 0)
          if (event) {
            cohortNpcLifeEvent = event
            lastNpcLifeEvent = { ...lastNpcLifeEvent, [event.npcId]: state.dayIndex || 0 }
          }
        } catch {}
      }
      state = {
        ...ensured,
        careerCohort: steppedCohort,
        pendingCohortReview,
        pendingPromotion,
        demoPromotionFired,
        pendingManageOut,
        pendingPartnerRetirement,
        pendingGossip,
        pendingLunch,
        pendingNightOut,
        pendingCareerArc,
        activeRivalryArc,
        cohortNpcLifeEvent,
        lastNpcLifeEvent,
        cohortQuartersInBand,
        cohortQuartersAtBottom,
        cohortSlotOpen,
        lastCohortWeekIndex: weekIndex,
      }
      // continue with original logic
      const cal = calendarFor(state.dayIndex)
      const upcoming = upcomingScheduled(state.dayIndex)
      const enrichedCalendar = { ...cal, upcoming }
      // Networker archetype ("Inside Track"): once every 5+ days a colleague
      // slips you a directional tip on a commodity from your desk's pool.
      // Deterministic on (seed, day) so replays are reproducible.
      let intelHints = state.intelHints
      let lastInsideTrackDay = state.lastInsideTrackDay
      const daysSinceTip = lastInsideTrackDay == null ? Infinity : (state.dayIndex - lastInsideTrackDay)
      if (state.runState?.archetypeId === 'networker' && daysSinceTip >= 5) {
        try {
          const pool = deskPoolForFirm(state.firmId)
          if (pool.length > 0) {
            const r = mulberry32((state.seed + state.dayIndex * 251) >>> 0)()
            const cm = pool[Math.floor(r * pool.length) % pool.length]
            const dir = r > 0.5 ? 'long' : 'short'
            intelHints = [...intelHints, { day: state.dayIndex, commodity: cm, direction: dir, source: 'Inside Track', confidence: 'medium' }].slice(-12)
            lastInsideTrackDay = state.dayIndex
          }
        } catch {}
      }
      let intel = intelHints.slice(-3)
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
        todayBrief: { intel, generated: false },
        intelHints,
        lastInsideTrackDay,
        eodReady: false,
        daySummary: null,
        pricesAtDayStart,
        socialEventToday,
        activeRumours,
        ...resolveDeskReview(state)
      }
    }

    case 'SET_BRIEF': {
      // If the brief contained a consequence lead-in, bump the tracker.
      const newLastRef = action.citedConsequence
        ? state.dayIndex
        : state.lastConsequenceReferenceDay
      return {
        ...state,
        todayBrief: { ...state.todayBrief, text: action.text, generated: true },
        lastConsequenceReferenceDay: newLastRef
      }
    }

    case 'DRAW_CARD': {
      const cal = state.calendar || calendarFor(state.dayIndex)
      // situationCheckedDay marks that we've already resolved today's draw —
      // set on every branch below so the calling effect never re-dispatches
      // and the situation phase can tell "nothing due" from "not checked yet".
      // A real losing position on one of the desk's own commodities earns a
      // high-stakes desk review — at most once every 8 days, and never while a
      // held review is still pending. Everything else is the usual flavour pool.
      if (!isWeekend(cal) && !state.pendingDeskReview
          && (state.dayIndex - (state.lastDeskReviewDay ?? -99)) >= 8) {
        const review = buildDeskReviewCard(state)
        if (review) return { ...state, todayCard: review, situationCheckedDay: state.dayIndex }
      }
      // Flavour situation cards are occasional, not daily — roughly twice a
      // week. A minimum 3-day gap since the last one, then a coin flip.
      const sinceLastCard = state.dayIndex - (state.lastSituationCardDay ?? -99)
      const rng = mulberry32((state.seed + state.dayIndex) >>> 0)
      if (sinceLastCard < 3 || rng() < 0.5) {
        return { ...state, todayCard: null, situationCheckedDay: state.dayIndex }
      }
      const pool = isWeekend(cal) ? WEEKEND_CARDS : [
        ...CITY_CARDS[state.cityId],
        ...UNIVERSAL_CARDS,
        ...LIFE_TEXTURE_CARDS
      ]
      const card = pool[Math.floor(rng() * pool.length)]
      return { ...state, todayCard: card, situationCheckedDay: state.dayIndex }
    }

    case 'RESOLVE_CARD': {
      const { effect } = action
      let stats = { ...state.stats }
      if (effect.stat) {
        for (const k of Object.keys(effect.stat)) {
          stats[k] = (stats[k] || 0) + effect.stat[k]
        }
      }
      const energy = Math.max(0, Math.min(100, state.energy - (effect.energy || 0)))
      const flags = { ...state.flags }
      if (effect.flag) {
        flags[effect.flag.key] = (flags[effect.flag.key] || 0) + effect.flag.value
      }
      const mdRel = { ...flags.mdRel }
      if (typeof effect.md === 'number') mdRel[state.cityId] = (mdRel[state.cityId] || 0) + effect.md
      flags.mdRel = mdRel
      const journal = [...state.journal, { day: state.dayIndex, kind: 'situation', text: effect.log }]
      const intelHints = effect.intel ? [...state.intelHints, { day: state.dayIndex, ...effect.intel }] : state.intelHints
      // Consequence log: record card outcome + any side-effects (MD shifts, compliance flags)
      const card = state.todayCard
      const newCons = card
        ? consequencesForCardChoice(card, { effect }, state.dayIndex)
        : []
      const consequenceLog = [...(state.consequenceLog || []), ...newCons]
      // Character relationship shifts from card effects
      const charRels = { ...(state.characterRelationships || {}) }
      if (effect.charRelationship) {
        for (const cr of Array.isArray(effect.charRelationship) ? effect.charRelationship : [effect.charRelationship]) {
          charRels[cr.charId] = clamp((charRels[cr.charId] || 0) + (cr.delta || 0), -10, 10)
        }
      }
      // Material desk-decision effects — cash, book size, and the held-position
      // gamble that resolves against the market a few days later.
      let cash = state.cash
      if (typeof effect.cash === 'number') cash += effect.cash
      let bookSize = state.bookSize
      if (typeof effect.bookMult === 'number') {
        bookSize = Math.max(5000, Math.round((bookSize || 10000) * effect.bookMult))
      }
      let pendingDeskReview = state.pendingDeskReview || null
      if (effect.pending?.kind === 'deskReview') {
        const com = effect.pending.commodityId
        pendingDeskReview = {
          commodityId: com,
          direction: effect.pending.direction,
          refPrice: state.prices?.[com] ?? null,
          resolveDay: state.dayIndex + (effect.pending.days || 3),
          bookAtStake: bookSize,
        }
      }
      const lastDeskReviewDay = effect.deskReview ? state.dayIndex : (state.lastDeskReviewDay ?? null)
      // Any resolved situation card — desk review or flavour — resets the
      // occasional-cadence gate so the next one waits its turn.
      const lastSituationCardDay = state.dayIndex
      return { ...state, stats, energy, flags, journal, todayCard: null, intelHints, consequenceLog, characterRelationships: charRels, cash, bookSize, pendingDeskReview, lastDeskReviewDay, lastSituationCardDay }
    }

    // Instinct archetype's Sixth Sense — once per run, reveal tomorrow's move
    // on one commodity. Previews stepMarket with the exact seed STEP_MARKET
    // will use for real tonight, so the reveal is a genuine prophecy, not a
    // random guess: same state, same seed, same deterministic outcome.
    case 'PEEK_TOMORROW': {
      if (state.runState?.archetypeId !== 'instinct' || state.usedSixthSense) return state
      const commodityId = action.commodityId
      if (!commodityId || !(commodityId in state.prices)) return state
      const rng = mulberry32((state.seed + state.dayIndex * 17) >>> 0)
      const preview = stepMarket(state, rng)
      return {
        ...state,
        usedSixthSense: true,
        sixthSenseReveal: { commodityId, pct: preview.priceDeltas[commodityId] },
      }
    }

    case 'OPEN_POSITION': {
      // payload: { commodityId, direction, sizePct, leverage, reasoning, stopLoss?, takeProfit?, thesis? }
      const { commodityId, direction, sizePct, leverage, reasoning, stopLoss, takeProfit, thesis } = action.payload
      // Rank caps (defense-in-depth). TradeModal already clamps the sliders and
      // gates submit on the position count, but a modified/racy client could
      // exceed the desk's limits — so enforce them here at the reducer.
      const rank = rankById(state.rank)
      // Position-count cap: hard reject (no-op the dispatch).
      if (rank && state.positions.length >= rank.maxPositions) return state
      // Size/leverage caps: clamp (don't reject) so a slightly-stale slider
      // right after a rank change is capped rather than hard-failing.
      const effSizePct  = rank ? Math.min(sizePct, rank.maxSizePct)   : sizePct
      const effLeverage = rank ? Math.min(leverage, rank.maxLeverage) : leverage
      const equity = state.cash + currentPnL(state)
      // bookSize is a hard ceiling on any single position: the live per-state
      // book (rank progression × firm bookMult × quarterly reviews, and halved
      // by the Tight Book run modifier) rather than the raw rank default, so the
      // book figure actually bites and run modifiers keep their teeth.
      const bookCap = typeof state.bookSize === 'number' ? state.bookSize : rank?.bookSize
      let notional = (equity * (effSizePct/100)) * effLeverage
      if (bookCap != null) notional = Math.min(notional, bookCap)
      const entryPrice = state.prices[commodityId]
      const qty = notional / entryPrice
      const finalReasoning = reasoning?.trim() || 'No written reasoning provided.'
      // Roguelite: Iron Stomach — stop-losses are disabled for the whole run.
      const stopsDisabled = isModifierActive(state, 'no_stop_loss')
      const pos = {
        id: `pos-${Date.now()}-${Math.floor(Math.random()*1e5)}`,
        commodityId, direction, sizePct: effSizePct, leverage: effLeverage,
        entryPrice, qty, notional, reasoning: finalReasoning,
        openedDay: state.dayIndex,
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
      return withMissionAutoCheck({ ...state, positions: [...state.positions, pos], journal, stats: statsWithBonus, lastTradeDay: state.dayIndex }, action)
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
        return withMissionAutoCheck({ ...state, cash: newCash, positions: state.positions.filter(p => p.id !== action.id), closedTrades: [...state.closedTrades, closed], journal }, action)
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
        return withMissionAutoCheck({ ...state, cash: newCash, positions: state.positions.filter(p => p.id !== action.id), closedTrades: [...state.closedTrades, closed], journal }, action)
      }

      exitPrice = state.prices[pos.commodityId]
      move = (exitPrice - pos.entryPrice) / pos.entryPrice
      pnl = safeNum(move * pos.notional * (pos.direction === 'long' ? 1 : -1), 0)
      const newCash = safeNum(state.cash + pnl, state.cash)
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
        // Grade on VARIABLE movement, not PnL — this separates skill from luck
        const varSupported = variableSupportedTrade(pos, state, { variables: closed.retrospective?._vars || state.variables })
        const thesisCorrect = varSupported !== null ? varSupported : (pnl > 0)
        if (thesisCorrect) thesisAccuracy.correct = (thesisAccuracy.correct || 0) + 1
      }
      const journal = [...state.journal, { day: state.dayIndex, kind: 'close', text: `Closed ${pos.commodityId} ${pos.direction} @ ${exitPrice.toFixed(2)} — P&L $${pnl.toFixed(2)}${pos.thesis && pnl > 0 ? ' · thesis verified +3 decision' : ''}` }]
      const consequenceLog = [
        ...(state.consequenceLog || []),
        consequenceForTradeClose({ ...closed, id: pos.id }, state.dayIndex)
      ]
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
      if (state.careerCohort && Math.random() < 0.35) {
        try {
          const msg = chatterForPlayerTrade(state.careerCohort, { pnl, direction: pos.direction, commodityId: pos.commodityId })
          if (msg) cohortChatter = msg
        } catch {}
      }
      return withMissionAutoCheck({
        ...state,
        cash: newCash,
        positions: state.positions.filter(p => p.id !== action.id),
        closedTrades: [...state.closedTrades, closed],
        stats, journal, consequenceLog,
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
      }, action)
    }
    case 'RECORD_AUTOPSY': {
      const { autopsy } = action
      if (!autopsy) return state
      const lossBook = [...(state.lossBook || []), autopsy].slice(-50)
      return { ...state, lossBook }
    }
    case 'CLEAR_COHORT_CHATTER':
      return { ...state, cohortChatter: null }
    case 'COHORT_LUNCH_ACCEPT': {
      // payload: { inviterId, lunchId }
      // Lifts wellbeing + records a cohort-relationship entry.
      const rels = { ...(state.cohortRelationships || {}) }
      rels[action.inviterId] = (rels[action.inviterId] || 0) + 1
      return { ...state, cohortRelationships: rels, pendingLunch: null, wellbeing: Math.min(100, (state.wellbeing || 60) + 3) }
    }
    case 'COHORT_LUNCH_DECLINE':
      return { ...state, pendingLunch: null }
    case 'CLEAR_GOSSIP':
      return { ...state, pendingGossip: null }
    case 'CLEAR_NPC_LIFE_EVENT':
      return { ...state, cohortNpcLifeEvent: null }
    case 'CLAIM_MENTOR_TIP':
      return { ...state, mentorTipClaimed: state.dayIndex, cash: state.cash + 250 }
    case 'COHORT_PREDICTION_PLACE':
      return { ...state, cohortPrediction: { targetId: action.targetId, choice: action.choice, atDay: state.dayIndex } }
    case 'COFFEE_RUN': {
      const next = { ...state, coffeeRunToday: state.dayIndex }
      const stats = { ...(state.stats || {}) }
      if (action.kind === 'kno') stats.knowledge = (stats.knowledge || 0) + 1
      if (action.kind === 'risk') stats.risk = (stats.risk || 0) + 1
      next.stats = stats
      return next
    }
    case 'START_RESEARCH':
      return { ...state, activeResearch: { ...action.topic, startedDay: state.dayIndex, dueDay: (state.dayIndex || 0) + 5 } }
    case 'COMPLETE_RESEARCH': {
      const stats = { ...(state.stats || {}), knowledge: (state.stats?.knowledge || 0) + 2 }
      return {
        ...state,
        activeResearch: null,
        stats,
        firmResearchArchive: [
          ...(state.firmResearchArchive || []),
          { ...state.activeResearch, completedDay: state.dayIndex },
        ],
      }
    }
    case 'FIRST_CLIENT_CALL': {
      const lpName = 'Maple Capital'
      const lpId = 'maple_capital'
      return {
        ...state,
        firstClientCallDone: true,
        firstClientCallLp: lpName,
        lpArcs: {
          ...(state.lpArcs || {}),
          [lpId]: { stage: 'introduced', sentiment: 60 + (action.delta || 0), last_contact_day: state.dayIndex },
        },
      }
    }
    case 'SELECT_MENTEE':
      return { ...state, menteeIds: [...(state.menteeIds || []), action.menteeId] }
    case 'BOARDROOM_VOTE':
      return {
        ...state,
        lastBoardroomMonth: action.month,
        boardroomVotes: [...(state.boardroomVotes || []), { decision: action.decision, month: action.month, atDay: state.dayIndex }],
      }
    case 'SIGN_YEAR_END_LETTER':
      return {
        ...state,
        lastYearEndLetter: { tone: action.tone, highlight: action.highlight, year: action.year, signedDay: state.dayIndex },
      }
    case 'RESOLVE_CAREER_ARC': {
      const arcId = action.arcId
      const choice = action.choice
      const impact = action.impact || {}
      const newCareerArcs = {
        ...(state.careerArcs || {}),
        [arcId]: {
          fired: true,
          resolvedDay: state.dayIndex,
          choice,
          ...(arcId === 'recession' ? { lastFiredDay: state.dayIndex, fired: false } : {}),  // recession can re-fire
        },
      }
      // Apply impacts
      let nextSalary = state.salary || 0
      if (impact.salary) nextSalary = Math.round(nextSalary * (1 + impact.salary))
      return {
        ...state,
        pendingCareerArc: null,
        careerArcs: newCareerArcs,
        reputation: (state.reputation || 0) + (impact.reputation || 0),
        salary: nextSalary,
        careerTimeline: [
          ...(state.careerTimeline || []),
          { day: state.dayIndex, kind: 'arc', text: `${arcId} arc resolved: ${choice}` },
        ],
      }
    }
    case 'BOOK_TRAVEL': {
      const p = action.payload
      const stats = { ...(state.stats || {}), knowledge: (state.stats?.knowledge || 0) + (p.reward?.knowledge || 0) }
      return {
        ...state,
        stats,
        energy: Math.max(0, (state.energy || 80) - (p.energyCost || 15)),
        travelHistory: [...(state.travelHistory || []), { ...p, atDay: state.dayIndex }],
      }
    }
    case 'BUY_APARTMENT': {
      const apt = action.apartment
      if ((state.personalWealth || 0) < apt.cost) return state
      return {
        ...state,
        apartment: apt,
        personalWealth: (state.personalWealth || 0) - apt.cost,
        wellbeing: Math.min(100, (state.wellbeing || 60) + (apt.moodBoost || 0)),
        careerTimeline: [...(state.careerTimeline || []), { day: state.dayIndex, kind: 'apartment', text: `Bought ${apt.label}.` }],
      }
    }
    case 'GRADE_WEEK': {
      const stats = { ...(state.stats || {}) }
      // Thesis grades nudge decision; chase = neutral; mistake = small risk bump for honesty
      ;(action.grades || []).forEach(g => {
        if (g.grade === 'thesis')  stats.decision = (stats.decision || 0) + 0.5
        if (g.grade === 'mistake') stats.risk = (stats.risk || 0) + 0.3
      })
      return {
        ...state,
        stats,
        lastGradedWeek: action.week,
        weeklyGrades: [...(state.weeklyGrades || []), { week: action.week, grades: action.grades, gradedDay: state.dayIndex }],
      }
    }

    case 'CLEAR_TRADE_FLASH':
      return { ...state, tradeFlash: null }

    case 'DISMISS_FIRING_WARNING':
      return { ...state, pendingFiring: null }

    case 'APPLY_EVENT': {
      // immediate application of an event.apply() result
      const { result, source } = action
      let variables = { ...state.variables }
      if (result.varDelta) {
        for (const k of Object.keys(result.varDelta)) {
          variables[k] = clamp((variables[k] || 0) + result.varDelta[k], -200, 999)
        }
      }
      let prices = { ...state.prices }
      if (result.priceImpact) {
        for (const k of Object.keys(result.priceImpact)) {
          prices[k] = +(prices[k] * (1 + result.priceImpact[k])).toFixed(4)
        }
      }
      const eventLog = [...state.eventLog, { day: state.dayIndex, source, label: result.log }]
      // Publish an article to CommodTimes
      const article = articleFromEvent({ source, result, label: result.log }, { ...state, variables: { ...state.variables } })
      const commodTimesLog = [...(state.commodTimesLog || []), article]
      if (commodTimesLog.length > 400) commodTimesLog.splice(0, commodTimesLog.length - 400)
      // schedule cascades
      const pendingCascades = [...state.pendingCascades]
      if (result.cascade) {
        for (const c of result.cascade) {
          pendingCascades.push({ triggerDay: state.dayIndex + c.offset, ...c })
        }
      }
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
        fleet = applyShippingDisruption(fleet, () => Math.random() < 0.4, 'delay', 'Industrial action — port labour disrupted')
      }
      return { ...state, variables, prices, eventLog, pendingCascades, fleet, pendingEvent: null, commodTimesLog }
    }

    case 'DISMISS_EVENT':
      return { ...state, pendingEvent: null }

    case 'QUEUE_EVENT':
      return { ...state, pendingEvent: action.event }

    case 'STEP_MARKET': {
      try {
      let hotTakeKnowledgeBonus = 0  // declared early to avoid TDZ — computed below near hot-take scoring
      // advance one day: compute next prices/vars, fire scheduled events,
      // roll for shock events, age cascades, refresh fleet, advance day index.
      const rng = mulberry32((state.seed + state.dayIndex * 17) >>> 0)
      const market = stepMarket(state, rng)
      // Apply pending cascades that trigger today (after step)
      let variables = market.variables
      let prices = market.prices
      // Validate all prices from stepMarket to ensure no NaN/Infinity enters state
      for (const [id, p] of Object.entries(prices)) {
        prices[id] = safeNum(p, state.prices?.[id] || 100)
      }
      // Roguelite modifier hooks ------------------------------------------------
      const _modIds = state.runState?.modifierIds || []
      // Bear Market — small downward drift each step (~ -0.25%).
      if (_modIds.includes('bear_market')) {
        for (const id of Object.keys(prices)) {
          prices[id] = safeNum(prices[id] * 0.9975, prices[id])
        }
      }
      // Fast Markets — amplify deviation from previous price by 2x volatility.
      if (_modIds.includes('fast_markets')) {
        for (const id of Object.keys(prices)) {
          const prev = state.prices?.[id]
          if (typeof prev === 'number' && prev > 0) {
            const delta = prices[id] - prev
            prices[id] = safeNum(prev + delta * 2, prices[id])
          }
        }
      }
      const newEventLog = [...state.eventLog]
      const newPendingCascades = []
      for (const c of state.pendingCascades) {
        if (c.triggerDay === state.dayIndex + 1) {
          if (c.varDelta) {
            for (const k of Object.keys(c.varDelta)) variables[k] = clamp((variables[k] || 0) + c.varDelta[k], -200, 999)
          }
          if (c.priceImpact) {
            for (const k of Object.keys(c.priceImpact)) prices[k] = safeNum(+(prices[k] * (1 + c.priceImpact[k])).toFixed(4), prices[k] || 100)
          }
          if (c.log) newEventLog.push({ day: state.dayIndex + 1, source: 'cascade', label: c.log })
        } else {
          newPendingCascades.push(c)
        }
      }
      // Track geopolitical elevation flag
      const flags = { ...state.flags }
      flags.geoElevatedDays = variables.geo > 6 ? (flags.geoElevatedDays || 0) + 1 : 0

      // Update price history
      const priceHistory = { ...state.history.priceHistory }
      for (const c of COMMODITY_LIST) {
        priceHistory[c.id] = [...priceHistory[c.id], { day: market.dayIndex, price: prices[c.id], volume: 600000 + Math.floor(Math.random()*1500000) }]
        if (priceHistory[c.id].length > 730) priceHistory[c.id] = priceHistory[c.id].slice(-730)
      }
      const variablesHistory = [...state.history.variablesHistory, variables]
      if (variablesHistory.length > 730) variablesHistory.splice(0, variablesHistory.length - 730)
      const history = { ...state.history, priceHistory, variablesHistory }

      // Refresh fleet
      const fleet = rotateFleet(state.fleet, market.dayIndex, state.seed)

      // Step rivals with the post-step world snapshot
      const postStepState = { ...state, prices, variables, history, dayIndex: market.dayIndex }
      let rivals = stepRivals(state.rivals || [], postStepState)

      // Marcus Webb rival — inject once and keep stable; tracks 10-15% ahead of player
      const playerPnL = state.cash - state.initialCash
      let newMarcusWebbId = state.marcusWebbId
      const marcusExists = rivals.some(r => r.id === newMarcusWebbId || r.name === 'Marcus Webb')
      if (!marcusExists) {
        // Inject Marcus Webb for the first time
        const mwId = 'marcus_webb'
        newMarcusWebbId = mwId
        const marcusStartCash = state.initialCash + Math.max(0, playerPnL) * 1.12
        rivals = [
          ...rivals,
          {
            id: mwId,
            name: 'Marcus Webb',
            firm: 'Crestline Commodities',
            style: 'contrarian',
            skill: 0.62,
            personality: 'contrarian',
            startCash: state.initialCash,
            cash: marcusStartCash,
            pnlToday: 0,
            pnlSeries: [],
            streak: 0,
            lastNote: null,
          }
        ]
      } else {
        // Update Marcus Webb's cash to track 10-15% better than player PnL
        rivals = rivals.map(r => {
          if (r.id !== newMarcusWebbId && r.name !== 'Marcus Webb') return r
          const mwPnL = playerPnL * (1.10 + (((state.seed + market.dayIndex) & 0xf) / 0xf) * 0.05)
          const targetCash = state.initialCash + Math.max(0, mwPnL)
          // Drift toward target smoothly rather than snapping
          const newCash = r.cash + (targetCash - r.cash) * 0.08
          const pnlSeries = [...(r.pnlSeries || []), newCash - r.startCash].slice(-90)
          return { ...r, cash: newCash, pnlToday: newCash - r.cash, pnlSeries }
        })
      }

      // Step cohort leaderboard
      const cohort = stepCohort(state.cohort || [], postStepState)

      // Track how long player has been at desk bottom (FIX 5)
      let newDaysAtDeskBottom = state.daysAtDeskBottom || 0
      try {
        const board = leaderboard({ ...postStepState, rivals })
        const playerPos = board.findIndex(r => r.isYou)
        const isBottom = playerPos === board.length - 1 && board.length > 1
        if (isBottom) {
          newDaysAtDeskBottom = newDaysAtDeskBottom + 1
          if (newDaysAtDeskBottom === 5) {
            // MD relationship penalty after 5 days at bottom
            flags.mdRel = { ...(flags.mdRel || {}) }
            const cid = state.cityId || 'LONDON'
            flags.mdRel[cid] = Math.max(-10, (flags.mdRel[cid] || 0) - 2)
          }
        } else {
          newDaysAtDeskBottom = 0
        }
      } catch {}

      // Roll ambient city flavour
      const newAmbient = rollAmbient(postStepState)
      const ambientCityEvents = [...(state.ambientCityEvents || []), ...newAmbient]
      // Keep last ~60 days of ambient
      if (ambientCityEvents.length > 180) ambientCityEvents.splice(0, ambientCityEvents.length - 180)

      // CommodTimes: publish a weekly markets summary on Sunday (dayOfWeek 0)
      // Also publish an ambient context article every 3 days to fill the paper.
      let commodTimesLog = state.commodTimesLog || []
      const advancedCal = calendarFor(market.dayIndex)
      if (advancedCal.dayOfWeek === 0) {
        const weekly = weeklyMarketsArticle(postStepState)
        commodTimesLog = [...commodTimesLog, weekly]
      }
      if (market.dayIndex % 3 === 0) {
        const ambient = generateAmbientArticle(postStepState)
        commodTimesLog = [...commodTimesLog, ambient]
      }
      // Legacy trader mention — occasional CommodTimes Careers piece referencing
      // a previously retired or bankrupted trader from this device's roster.
      // Rolls ~every 12 days when there's at least one legacy on file.
      if (market.dayIndex % 12 === 7) {
        const legacy = pickLegacyTrader(state.name, market.dayIndex)
        if (legacy) {
          const legacyArticle = buildLegacyArticle(legacy, market.dayIndex)
          if (legacyArticle) commodTimesLog = [...commodTimesLog, legacyArticle]
        }
      }
      // Career bible Feature 21 — The Bloomberg Moment.
      // Once a year, if the player has a notable trade, CommodTimes runs a
      // profile piece on them. Self-gated inside bloombergMomentArticle()
      // via lastBloombergMomentDay; we record the firing day here.
      let bloombergFired = false
      try {
        const moment = bloombergMomentArticle(postStepState)
        if (moment) {
          commodTimesLog = [...commodTimesLog, moment]
          bloombergFired = true
        }
      } catch {}
      if (commodTimesLog.length > 500) commodTimesLog.splice(0, commodTimesLog.length - 500)

      // F7: Auto-close positions that hit stop-loss or take-profit
      let autoClosedPositions = []
      let postAutoPositions = [...state.positions]
      let postAutoCash = state.cash
      let postAutoJournal = [...state.journal]
      let postAutoClosed = [...state.closedTrades]
      let postAutoConsequences = [...(state.consequenceLog || [])]
      // Roguelite: Iron Stomach — stops are stripped at open, but also ignore
      // any stopLoss that predates the modifier (older saves, event-injected).
      const runStopsDisabled = isModifierActive(state, 'no_stop_loss')
      for (const pos of state.positions) {
        const posStopLoss = runStopsDisabled ? null : pos.stopLoss
        if (!posStopLoss && !pos.takeProfit) continue
        const curPrice = prices[pos.commodityId]
        const move = (curPrice - pos.entryPrice) / pos.entryPrice
        const pnlMove = move * (pos.direction === 'long' ? 1 : -1)
        const hitSL = posStopLoss   != null && pnlMove <= -posStopLoss
        const hitTP = pos.takeProfit != null && pnlMove >= pos.takeProfit
        if (hitSL || hitTP) {
          const pnl = pnlMove * pos.notional
          autoClosedPositions.push({ pos, pnl, reason: hitSL ? 'stop-loss' : 'take-profit' })
          postAutoPositions = postAutoPositions.filter(p => p.id !== pos.id)
          postAutoCash += pnl
          postAutoJournal = [...postAutoJournal, {
            day: market.dayIndex,
            kind: 'auto_close',
            text: `Auto-closed ${pos.commodityId} ${pos.direction} via ${hitSL ? 'stop-loss' : 'take-profit'} @ ${curPrice.toFixed(2)} — P&L $${pnl.toFixed(2)}`
          }]
          postAutoClosed = [...postAutoClosed, {
            ...pos, exitPrice: curPrice, exitDay: market.dayIndex, pnl,
            autoClose: hitSL ? 'stop-loss' : 'take-profit',
            retrospective: null
          }]
          postAutoConsequences = [...postAutoConsequences, consequenceForTradeClose({ ...pos, pnl, id: pos.id }, market.dayIndex)]
        }
      }

      // F6: Options expiry — settle in-the-money or expire worthless
      for (const pos of state.positions) {
        if (pos.type !== 'option') continue
        if (market.dayIndex >= pos.expiryDay) {
          const exitPrice = prices[pos.commodityId]
          const settlement = settleOption(pos, exitPrice)
          const inMoney = settlement.payoff > 0
          const pnl = settlement.pnl
          const closedOpt = { ...pos, exitPrice, exitDay: market.dayIndex, pnl, autoClose: 'expiry' }
          postAutoPositions = postAutoPositions.filter(p => p.id !== pos.id)
          postAutoCash += settlement.payoff
          postAutoJournal = [...postAutoJournal, {
            day: market.dayIndex, kind: 'option_expiry',
            text: `Option expired ${inMoney ? 'IN-THE-MONEY' : 'worthless'}: ${pos.optionKind.toUpperCase()} ${pos.commodityId} @ ${pos.strike.toFixed(2)} — P&L $${pnl.toFixed(0)}`
          }]
          postAutoClosed = [...postAutoClosed, closedOpt]
        }
      }

      // F8: Maintenance margin — a margin call force-liquidates the largest
      // losing position(s) when marked-to-market equity falls below 15% of
      // gross notional exposure. Closing a position only converts unrealized
      // P&L to realized (equity is conserved) while removing its notional, so
      // liquidating losers deleverages the book back above the maintenance
      // line. Spreads/options are counted in gross exposure but are NOT
      // force-closed here: their settlement shapes (leg pairs; premium/expiry
      // with a leverage factor) don't fit this close-at-current-price path, so
      // force-closing them via this simple mechanism could misprice the exit.
      // Only standard long/short legs are liquidated.
      if (postAutoPositions.length > 0) {
        const MAINT_MARGIN = 0.15
        // Reuse currentPnL's per-type P&L math by marking a single position.
        const posPnl = (pos) => currentPnL({ prices, positions: [pos] })
        const grossOf = (list) => list.reduce((s, p) => s + Math.abs(p.notional || 0), 0)
        while (postAutoPositions.length > 0) {
          const gross = grossOf(postAutoPositions)
          if (gross <= 0) break
          const equityNow = postAutoCash + currentPnL({ prices, positions: postAutoPositions })
          if (equityNow >= MAINT_MARGIN * gross) break
          const liquidatable = postAutoPositions.filter(p => p.type !== 'spread' && p.type !== 'option')
          if (liquidatable.length === 0) break
          let worst = liquidatable[0]
          let worstPnl = posPnl(worst)
          for (const p of liquidatable) {
            const ppnl = posPnl(p)
            if (ppnl < worstPnl) { worstPnl = ppnl; worst = p }
          }
          const curPrice = prices[worst.commodityId]
          const pnl = worstPnl
          postAutoPositions = postAutoPositions.filter(p => p.id !== worst.id)
          postAutoCash += pnl
          postAutoJournal = [...postAutoJournal, {
            day: market.dayIndex,
            kind: 'auto_close',
            text: `Auto-closed ${worst.commodityId} ${worst.direction} via MARGIN CALL @ ${curPrice.toFixed(2)} — P&L $${pnl.toFixed(2)}`
          }]
          postAutoClosed = [...postAutoClosed, {
            ...worst, exitPrice: curPrice, exitDay: market.dayIndex, pnl,
            autoClose: 'margin_call',
            retrospective: null
          }]
          postAutoConsequences = [...postAutoConsequences, consequenceForTradeClose({ ...worst, pnl, id: worst.id }, market.dayIndex)]
        }
      }

      // F1: Spread positions — update P&L in journal (auto-close handled via CLOSE_POSITION)
      // Spreads don't auto-close; they show live P&L via currentPnL helper

      // F5: Headhunter roll — ~1/60 chance per day, only for Analyst II+
      let newHeadhunterOffer = state.headhunterOffer
      if (!newHeadhunterOffer && !state.headhunterOffer) {
        const headhunterRoll = (mulberry32((state.seed + market.dayIndex * 31) >>> 0))()
        const eligible = ['analyst_ii', 'analyst_iii', 'vp', 'partner'].includes(state.rank)
        if (eligible && headhunterRoll < 0.016 && state.daysPlayed > 60) {
          // Pick a rival firm that isn't the player's current firm
          const allFirmIds = Object.keys(FIRMS).filter(id => id !== state.firmId)
          const targetFirmId = allFirmIds[Math.floor(headhunterRoll * 31) % allFirmIds.length]
          const targetFirm = FIRMS[targetFirmId]
          // Half the time, the offer invokes a legacy trader if one exists.
          const legacy = (headhunterRoll < 0.008)
            ? pickLegacyTrader(state.name, market.dayIndex * 13)
            : null
          if (legacy && targetFirm) {
            newHeadhunterOffer = buildLegacyHeadhunterOffer(legacy, { id: targetFirmId, name: targetFirm.name }, state.salary)
          } else {
            const salaryBump = 1.25 + headhunterRoll * 0.25  // 25-50% bump
            newHeadhunterOffer = {
              firmId: targetFirmId,
              newSalary: Math.round((state.salary ?? 40000) * salaryBump / 1000) * 1000,
              pitch: targetFirm
                ? `${targetFirm.name} has been watching your desk. They're offering you a seat with a meaningful step up.`
                : 'A rival firm has made an approach. The terms are attractive.'
            }
          }
        }
      }

      // F1: Crisis mode — track peak equity, detect 15% drawdown
      const currentEquity = postAutoCash + ((() => {
        let p = 0
        for (const pos of postAutoPositions) {
          if (pos.type === 'spread') {
            const curA = prices[pos.legA] ?? pos.entryPriceA
            const curB = prices[pos.legB] ?? pos.entryPriceB
            p += ((curA - pos.entryPriceA) / pos.entryPriceA) * pos.notional
            p -= ((curB - pos.entryPriceB) / pos.entryPriceB) * pos.notional
          } else if (pos.type === 'option') {
            // options P&L is 0 until expiry (premium already deducted)
          } else {
            const cur = prices[pos.commodityId]
            if (cur && pos.entryPrice) {
              const move = (cur - pos.entryPrice) / pos.entryPrice
              p += move * pos.notional * (pos.direction === 'long' ? 1 : -1)
            }
          }
        }
        return p
      })())
      const newPeakEquity = Math.max(state.peakEquity || state.initialCash, currentEquity)
      let newCrisisMode = state.crisisMode
      // Enter crisis if equity drops 15% below peak (and we're past the first month)
      if (!newCrisisMode && state.daysPlayed > 20 && state.peakEquity && currentEquity < state.peakEquity * 0.85) {
        newCrisisMode = {
          startDay: market.dayIndex,
          recoveryDeadline: market.dayIndex + 5,
          triggerEquity: currentEquity,
          peakEquity: state.peakEquity
        }
      }
      // Exit crisis if equity recovers to 90% of peak
      if (newCrisisMode && currentEquity >= state.peakEquity * 0.90) {
        newCrisisMode = null
      }

      // Track low-equity days for firing mechanic
      const currentEquityCheck = postAutoCash
      const lowThreshold = (state.initialCash || 50000) * 0.25
      let newLowEquityDays = state.lowEquityDays || 0
      let newPendingFiring = state.pendingFiring
      if (currentEquityCheck < lowThreshold) {
        newLowEquityDays = newLowEquityDays + 1
        if (newLowEquityDays >= 3 && !newPendingFiring) {
          newPendingFiring = {
            day: state.dayIndex + 1,
            reason: 'Your book has been below 25% of starting equity for 3 consecutive days. The MD has requested a meeting.',
            equityAtTrigger: currentEquityCheck,
          }
        }
      } else {
        newLowEquityDays = 0
        // Clear firing only if equity recovered meaningfully (above 50%)
        if (currentEquityCheck > (state.initialCash || 50000) * 0.5) {
          newPendingFiring = null
        }
      }

      // F2: Multi-day phased events — roll for new event, complete old ones
      let newActivePhasedEvent = state.activePhasedEvent
      if (phasedEventComplete({ ...state, dayIndex: market.dayIndex })) {
        newActivePhasedEvent = null
      }
      if (!newActivePhasedEvent) {
        const rolled = rollPhasedEvent(state)
        if (rolled) {
          newActivePhasedEvent = { eventId: rolled.id, startDay: market.dayIndex }
        }
      }

      // Career bible Feature 15 — Research Arm. Resolve any pending notes
      // commissioned yesterday: pick directional call based on signals,
      // compute correctness based on overnight price move. Kept on a
      // separate state field (commissionedResearch) so it doesn't collide
      // with the existing block-9 researchNotes scoring system above.
      let newCommissionedResearch = state.commissionedResearch || []
      if (newCommissionedResearch.some(n => !n.resolved)) {
        newCommissionedResearch = newCommissionedResearch.map(n => {
          if (n.resolved) return n
          if (n.commissionedDay >= market.dayIndex) return n  // not yet due
          const oldPrice = n.priceAtCommission
          const newPrice = prices[n.commodityId]
          if (oldPrice == null || newPrice == null) {
            return { ...n, resolved: true, direction: 'neutral', actualMove: 0, correct: false }
          }
          const actualMove = (newPrice - oldPrice) / oldPrice
          // Analyst "call" is a noisy version of actual direction —
          // base accuracy ~60%, sometimes wrong. Use seed for determinism.
          const seed = (state.seed + n.commissionedDay * 31 + n.commodityId.length) >>> 0
          const noise = ((Math.imul(seed, 0x9e3779b1) >>> 0) / 0xFFFFFFFF) - 0.5
          const flip = noise > 0.20  // ~30% chance analyst flips the call
          const trueDir = actualMove > 0.005 ? 'long' : actualMove < -0.005 ? 'short' : 'neutral'
          const direction = flip
            ? (trueDir === 'long' ? 'short' : trueDir === 'short' ? 'long' : 'neutral')
            : trueDir
          const correct = direction === trueDir && trueDir !== 'neutral'
          return {
            ...n,
            resolved: true,
            direction,
            expectedDirection: direction,
            actualMove,
            correct,
            resolvedDay: market.dayIndex,
          }
        })
      }

      // F7: Junior trader step — make a simple trade each day (Partner rank only)
      let newJuniorTrader = state.juniorTrader
      if (state.rank === 'partner' && !newJuniorTrader && state.daysPlayed > 0) {
        // Initialise junior trader on first Partner day
        const names = ['Priya Mehta', 'Daniel Osei', 'Sofia Larsson', 'James O\'Brien', 'Yuki Tanaka']
        const jtName = names[(state.seed + market.dayIndex) % names.length]
        newJuniorTrader = {
          name: jtName,
          startDay: market.dayIndex,
          pnl: 0,
          trades: [],
          rating: 45,
          startCash: 50000
        }
      }
      if (newJuniorTrader && market.dayIndex % 3 === 0) {
        // Junior makes a trade every 3 days, biased by rating
        const jtRng = mulberry32((state.seed + market.dayIndex * 53) >>> 0)
        const jtR = jtRng()
        const commodities = COMMODITY_LIST.map(c => c.id)
        const jtCommodity = commodities[Math.floor(jtR * commodities.length)]
        const jtPrice = prices[jtCommodity] ?? 100
        const jtMove = (jtRng() - 0.50) * 0.08  // ±4% range
        const jtBias = (newJuniorTrader.rating - 50) / 500  // rating-based bias
        const jtFinalMove = jtMove + jtBias
        const jtPnl = jtFinalMove * 5000 * (jtRng() > 0.5 ? 1 : -1)
        newJuniorTrader = {
          ...newJuniorTrader,
          pnl: (newJuniorTrader.pnl || 0) + jtPnl,
          trades: [
            ...((newJuniorTrader.trades || []).slice(-20)),
            { day: market.dayIndex, commodityId: jtCommodity, direction: jtPnl > 0 ? 'long' : 'short', pnl: jtPnl }
          ]
        }
      }

      // F6: Client request roll (~every 15 days)
      let newClientRequest = state.clientRequest
      if (!newClientRequest) {
        try {
          const rolled = rollClientRequest({ ...state, dayIndex: market.dayIndex })
          if (rolled) newClientRequest = rolled
        } catch {}
      }
      // Expire client request past deadline
      if (newClientRequest && market.dayIndex > newClientRequest.deadline) {
        newClientRequest = null
      }

      // F9: Annual performance review trigger — fires once per in-game year
      const yearNow  = Math.floor(market.dayIndex / 365)
      const yearPrev = Math.floor(state.dayIndex / 365)
      const annualReviewPending = state.annualReviewPending || null
      let newAnnualReview = annualReviewPending
      if (yearNow > yearPrev && state.daysPlayed > 30 && !annualReviewPending) {
        const equity = postAutoCash + currentPnL({ ...state, positions: postAutoPositions, prices })
        newAnnualReview = {
          yearNumber: yearNow,
          startEquity: state.initialCash,
          equity,
          ret: (equity - state.initialCash) / state.initialCash,
          stats: { ...state.stats },
          rank: state.rank,
          salary: state.salary
        }
      }

      // Energy regeneration overnight
      const energyRaw = Math.min(100, state.energy + 12)
      // F3: Burnout tracking — consecutive days below 20% energy
      const newLowEnergyDays = state.energy < 20 ? (state.lowEnergyDays || 0) + 1 : 0
      let newSabbatical = state.sabbatical
      const energy = newSabbatical ? 100 : energyRaw  // during sabbatical, energy is full
      if (!newSabbatical && newLowEnergyDays >= 5 && state.daysPlayed > 10) {
        newSabbatical = {
          startDay: market.dayIndex,
          wellbeingBonus: 8,
          focusBonus: 10
        }
      }
      // End sabbatical after 4 days
      if (newSabbatical && (market.dayIndex - newSabbatical.startDay) >= 4) {
        newSabbatical = { ...newSabbatical, ready: true }
      }

      // F5: Regulatory investigation arc — trigger if complianceWarning >= 3 and not already active
      let newRegulatoryArc = state.regulatoryArc
      if (!newRegulatoryArc && (flags.complianceWarning || 0) >= 3 && state.daysPlayed > 20) {
        newRegulatoryArc = { startDay: market.dayIndex, choices: [], resolved: false }
      }

      const daysPlayed = state.daysPlayed + 1

      // ---- Daily P&L tracking (for calendar heatmap) ----
      let dailyPnlToday = 0
      for (const p of postAutoPositions) {
        if (p.type === 'spread' || p.type === 'option') continue
        const startPrice = state.pricesAtDayStart?.[p.commodityId] || p.entryPrice
        const endPrice = prices[p.commodityId] || startPrice
        if (!p.entryPrice) continue
        const qty = (p.notional || 0) / p.entryPrice
        const sign = p.direction === 'long' ? 1 : -1
        dailyPnlToday += (endPrice - startPrice) * qty * sign
      }
      const dailyPnLHistory = [...(state.dailyPnLHistory || []), { dayIndex: market.dayIndex, pnl: dailyPnlToday }].slice(-365)

      // ---- Trading plan bonus — reward a meaningful pre-market plan ----
      let planBonusStats = { ...state.stats }
      if (state.tradingPlan?.dayIndex === state.dayIndex && (state.tradingPlan?.text?.length || 0) >= 30) {
        planBonusStats = { ...planBonusStats, decision: (planBonusStats.decision || 0) + 1 }
      }
      // Hot take knowledge bonus
      if (hotTakeKnowledgeBonus > 0) {
        planBonusStats = { ...planBonusStats, knowledge: (planBonusStats.knowledge || 0) + hotTakeKnowledgeBonus }
      }

      // ---- Monthly check-in — trigger on month boundary ----
      const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December']
      let newMonthlyCheckIn = state.monthlyCheckIn
      if (!newMonthlyCheckIn && daysPlayed > 28) {
        const prevCal = calendarFor(state.dayIndex)
        const nextCal = calendarFor(market.dayIndex)
        if (nextCal.month !== prevCal.month) {
          const last30 = (state.dailyPnLHistory || []).slice(-30)
          const monthPnl = last30.reduce((s, d) => s + (d.pnl || 0), 0)
          const equityBase = Math.max(1, postAutoCash)
          const monthReturn = monthPnl / equityBase
          const sentiment = monthReturn > 0.03 ? 'positive' : monthReturn < -0.03 ? 'negative' : 'neutral'
          const MSG = {
            positive: monthReturn > 0.10
              ? 'Strong month. The book performed and the risk was managed. I want to see you carry that discipline forward — a good month can breed complacency. Well done.'
              : 'A decent month. Numbers are where they should be. Keep the process clean and don\'t start chasing performance. One month at a time.',
            neutral: 'A flat month is a missed month. I\'m not concerned yet, but I want to see sharper decision-making. What setups did you pass on? What are you watching going into next month?',
            negative: monthReturn < -0.08
              ? 'The month was difficult. I\'m watching the book closely. I need to see a clear recovery plan — not just hope that the market turns. Come see me.'
              : 'Below where we need to be. I\'m not pulling the book, but I want daily visibility on your P&L going forward. Let\'s talk about what went wrong.'
          }
          newMonthlyCheckIn = {
            message: MSG[sentiment],
            sentiment,
            monthLabel: `${MONTH_NAMES[prevCal.month]} Year ${prevCal.year + 1}`,
            monthReturn,
            dayIndex: market.dayIndex
          }
        }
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
        { id: 'energy',     text: 'Keep energy above 40% every day this week',      type: 'energy_floor',  target: 40, reward: { stat: 'risk', amount: 1 } },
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
          if (ch.type === 'energy_floor')   completed = (state.energy ?? 100) >= ch.target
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

      // ---- Block 9: Price alert checking ----
      const newPriceAlerts = (state.priceAlerts || []).map(alert => {
        if (alert.triggered) return alert
        const currentPrice = prices[alert.commodity]
        if (!currentPrice) return alert
        const hit = alert.direction === 'above' ? currentPrice >= alert.targetPrice : currentPrice <= alert.targetPrice
        return hit ? { ...alert, triggered: true, triggeredDay: market.dayIndex } : alert
      })

      // ---- Block 9: Research note scoring ----
      const rNoteWeekIndex = Math.floor(market.dayIndex / 7)
      const rNotePrevWeek = Math.floor(state.dayIndex / 7)
      let newResearchNotes = state.researchNotes || []
      if (rNoteWeekIndex > rNotePrevWeek) {
        newResearchNotes = newResearchNotes.map(n => {
          if (n.scoredDay || n.weekIndex !== rNotePrevWeek) return n
          const currentPrice = prices[n.commodity] ?? n.priceAtSubmit
          const moved = (currentPrice - n.priceAtSubmit) / n.priceAtSubmit
          // Research notes don't have explicit direction — infer from positive/negative wording is hard
          // Instead: score as 'informed' if price moved >1% either way (market moved = relevant note)
          const correct = Math.abs(moved) > 0.01
          return { ...n, scoredDay: market.dayIndex, correct, actual: +(moved * 100).toFixed(2) }
        })
      }

      // ---- Block 9: Quarterly review trigger (every 90 days) ----
      let newQuarterlyReview = state.quarterlyReview
      const lastQR = state.lastQuarterlyReviewDay || 0
      if (!newQuarterlyReview && (market.dayIndex - lastQR) >= 90 && state.daysPlayed > 30) {
        const ct = state.closedTrades || []
        const withThesis = ct.filter(t => t.thesis && t.thesis.length >= 10).length
        const thesisPct = ct.length > 0 ? Math.round(withThesis / ct.length * 100) : 0
        const holds = ct.map(t => (t.exitDay || state.dayIndex) - (t.openedDay || state.dayIndex)).filter(h => h > 0)
        const avgHoldDays = holds.length > 0 ? holds.reduce((s, h) => s + h, 0) / holds.length : 3
        const rankBenchmarks = { intern: 2, analyst: 3, analyst_ii: 4, analyst_iii: 5, junior: 3, trader: 4, senior: 5, vp: 6, partner: 7 }
        const holdBenchmark = rankBenchmarks[state.rank] || 3
        const wins = ct.filter(t => t.pnl > 0).length
        const winRate = ct.length > 0 ? wins / ct.length : 0.5
        const sharpePct = Math.round(Math.min(100, winRate * 100 * 1.2))
        newQuarterlyReview = {
          dayIndex: market.dayIndex,
          metrics: { sharpePct, thesisPct, avgHoldDays: +avgHoldDays.toFixed(1), holdBenchmark, pnlVsDesk: (winRate - 0.5) * 20 }
        }
      }

      // ---- Block 9: Insider information offer (rare, ~1/45 days, only if not already pending) ----
      let newInsiderOffer = state.insiderOfferPending
      if (!newInsiderOffer && state.daysPlayed > 20) {
        const insiderRng = mulberry32((state.seed + market.dayIndex * 97) >>> 0)()
        if (insiderRng < 0.022) {
          const commodities = ['CRUDE', 'NATGAS', 'GOLD', 'COPPER', 'WHEAT']
          const cm = commodities[Math.floor(insiderRng * 50) % commodities.length]
          const dir = insiderRng > 0.5 ? 'long' : 'short'
          newInsiderOffer = { commodity: cm, direction: dir, day: market.dayIndex }
        }
      }
      // Clear stale insider offer (24 hours = 1 day)
      if (newInsiderOffer && market.dayIndex > newInsiderOffer.day + 1) {
        newInsiderOffer = null
      }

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
      const partialStateForLimits = { ...state, prices, positions: postAutoPositions, cash: postAutoCash }
      const breach = (() => { try { return checkLimitBreach(partialStateForLimits) } catch { return null } })()
      let newMdLimitBreach = state.mdLimitBreach
      let newMdSuspension = state.mdSuspension
      let newMdBreachCount = state.mdBreachCount || 0
      let newMdLastBreachDay = state.mdLastBreachDay
      // Reset breach count if more than 7 days since last breach
      if (newMdLastBreachDay && market.dayIndex - newMdLastBreachDay > 7) {
        newMdBreachCount = 0
      }
      if (breach) {
        newMdBreachCount = newMdBreachCount + 1
        newMdLastBreachDay = market.dayIndex
        newMdLimitBreach = { ...breach, breachDay: market.dayIndex, breachCount: newMdBreachCount }
        // 2 breaches in a week → 1-day suspension
        if (newMdBreachCount >= 2 && !newMdSuspension) {
          newMdSuspension = { startDay: market.dayIndex, endDay: market.dayIndex + 1 }
        }
      } else {
        newMdLimitBreach = null
        // End suspension if past endDay
        if (newMdSuspension && market.dayIndex > newMdSuspension.endDay) {
          newMdSuspension = null
        }
      }

      // ---- Founded firm — update age ----
      let newFoundedFirm = state.foundedFirm
      if (newFoundedFirm) {
        const firmReturn = (postAutoCash - state.initialCash) / Math.max(1, state.initialCash)
        newFoundedFirm = { ...newFoundedFirm, ageDays: (newFoundedFirm.ageDays || 0) + 1, returnPct: firmReturn }
      }

      // ---- Block 10: Commodity arc progression ----
      const arcRng = mulberry32((state.seed + market.dayIndex * 241) >>> 0)
      let newActiveArc = state.activeArc
      let newCompletedArcs = state.completedArcs || []
      try {
        if (newActiveArc?.active) {
          const arcResult = advanceArc(newActiveArc, market.dayIndex)
          if (arcResult) {
            if (arcResult.varDelta) for (const [k, v] of Object.entries(arcResult.varDelta)) variables[k] = clamp((variables[k] || 0) + v, -200, 999)
            if (arcResult.priceImpact) for (const [k, v] of Object.entries(arcResult.priceImpact)) { if (prices[k] != null) prices[k] = +(prices[k] * (1 + v)).toFixed(4) }
            newActiveArc = arcResult.arc
            newEventLog.push({ day: market.dayIndex, source: 'arc', label: arcResult.log })
            if (arcResult.completed) newCompletedArcs = [...newCompletedArcs, arcResult.arcId]
          }
        } else {
          const rolled = rollNewArc(arcRng, { ...state, completedArcs: newCompletedArcs })
          if (rolled) newActiveArc = rolled
        }
      } catch {}

      // ---- Block 10: NPC story trigger (once per rank unlock) ----
      let newActiveNPCStory = state.activeNPCStory
      let newCompletedNPCStories = state.completedNPCStories || []
      try {
        if (!newActiveNPCStory || newActiveNPCStory.resolved) {
          const story = rollNPCStory({ ...state, completedNPCStories: newCompletedNPCStories })
          if (story && state.daysPlayed > 5) {
            const firstChapter = story.chapters[0]
            newActiveNPCStory = {
              ...story,
              currentChapter: 0,
              totalChapters: story.chapters.length,
              chapter: firstChapter,
              resolved: false,
            }
          }
        }
      } catch {}

      // ---- Block 10: Regime transition detection ----
      // Derive current regime label from variables (simplified: equity_risk + geo + supply_shock)
      const regimeScore = ((variables.equity_risk ?? 50) - 50) + ((variables.geo ?? 5) - 5) * 2 + ((variables.supply_shock ?? 0))
      const newRegimeLabel = regimeScore > 15 ? 'Crisis / Bear Market'
        : regimeScore > 5  ? 'Risk-Off Market'
        : regimeScore < -15 ? 'Bull Run'
        : regimeScore < -5  ? 'Risk-On Market'
        : 'Neutral Market'
      let newPendingRegimeTransition = state.pendingRegimeTransition
      const lastLabel = state.lastRegimeLabel
      if (lastLabel && lastLabel !== newRegimeLabel && !newPendingRegimeTransition) {
        const goingUp = regimeScore < (state.lastRegimeScore ?? 0)
        const direction = goingUp ? 'up' : newRegimeLabel.includes('Neutral') ? 'lateral' : 'down'
        const HEADLINES = {
          'Bull Run': "Risk assets are surging — the desk is long and loud.",
          'Risk-On Market': "Sentiment has turned. Buyers are in control.",
          'Neutral Market': "The market has found its equilibrium. Tread carefully.",
          'Risk-Off Market': "The mood has shifted. Caution is taking over.",
          'Crisis / Bear Market': "The floor has dropped. This is the moment that defines careers.",
        }
        const IMPLICATIONS = {
          'Bull Run': "Momentum is your friend. Trend-following works here. Watch for crowded trades.",
          'Risk-On Market': "Add risk selectively. Industrial commodities tend to outperform.",
          'Neutral Market': "Mean reversion setups work well. Avoid big directional bets.",
          'Risk-Off Market': "Reduce exposure. Gold and defensive commodities are your friends.",
          'Crisis / Bear Market': "Capital preservation is the priority. Size down. Watch for reversals.",
        }
        newPendingRegimeTransition = {
          from: lastLabel, to: newRegimeLabel, direction,
          headline: HEADLINES[newRegimeLabel] ?? 'The market regime has shifted.',
          implication: IMPLICATIONS[newRegimeLabel] ?? 'Reassess your positioning.',
          dayIndex: market.dayIndex,
        }
      }
      const lastRegimeLabel = newRegimeLabel
      const lastRegimeScore = regimeScore

      // ---- Block 10: Legacy trade offer (Partner rank, 5+ years) ----
      let newLegacyTradeOffer = state.legacyTradeOffer
      let newLegacyTradeResult = state.legacyTradeResult
      const careerYears = Math.floor((market.dayIndex - 365) / 365)
      if (!newLegacyTradeOffer && !newLegacyTradeResult && state.rank === 'partner' && careerYears >= 5 && state.daysPlayed > 10) {
        const legRng = mulberry32((state.seed + market.dayIndex * 317) >>> 0)()
        if (legRng < 0.005) {
          const LEGACY_TEMPLATES = [
            { commodity: 'GOLD', direction: 'long', tradeName: 'The Golden Summit', narrative: "The desk has been building toward this for two years. The macro is aligned, the positioning is clean, and the window is open. This is the trade that defines your book — and your name." },
            { commodity: 'CRUDE', direction: 'short', tradeName: 'The Black Swan Short', narrative: "Everyone is long. Everyone is wrong. You've seen the data, run the models, heard the whispers from Houston. The crowded trade is about to unwind — and you can be on the right side of it." },
            { commodity: 'COPPER', direction: 'long', tradeName: 'The Green Metal Play', narrative: "Fifteen years of under-investment, a decade of demand growth, and one commodity sitting at the crossroads of it all. This isn't a trade. It's a thesis that's been waiting for the right moment." },
          ]
          const t = LEGACY_TEMPLATES[Math.floor(legRng * 30) % LEGACY_TEMPLATES.length]
          newLegacyTradeOffer = { ...t, stake: 0.50, deadline: market.dayIndex + 7 }
        }
      }
      // Settle legacy trade if accepted (resolution happens next step)
      if (newLegacyTradeOffer?.accepted && !newLegacyTradeResult) {
        const commodity = newLegacyTradeOffer.commodity
        const entryPrice = newLegacyTradeOffer.entryPrice ?? prices[commodity]
        if (entryPrice) {
          const currentPrice = prices[commodity]
          const rawMove = (currentPrice - entryPrice) / entryPrice
          const move = newLegacyTradeOffer.direction === 'long' ? rawMove : -rawMove
          const equity = postAutoCash + currentPnL({ ...state, positions: postAutoPositions, prices })
          const pnl = move * equity * newLegacyTradeOffer.stake
          const won = pnl > 0
          const legacyScore = Math.round(Math.min(100, Math.max(10,
            50 + move * 200 + (state.stats?.decision ?? 0) * 0.2
          )))
          const EPITAPHS = {
            true: [
              "The trade that proved everything. It will be talked about at this firm for a generation.",
              "When the market moved, you were already there. That's not luck — that's a career built right.",
              "Some traders see the market. You read it. This was the moment that made the difference.",
            ],
            false: [
              "Even the greatest traders have a loss that shaped them. This was yours.",
              "The market humbled you. But you stood in front of it — and that, in itself, is something.",
              "Not every legacy trade goes your way. What matters is what you built before it, and what you build after.",
            ],
          }
          const epitaphList = EPITAPHS[won ? 'true' : 'false']
          const epitaph = epitaphList[Math.floor(Math.random() * epitaphList.length)]
          newLegacyTradeResult = { tradeName: newLegacyTradeOffer.tradeName, pnl, move, won, legacyScore, epitaph }
          newLegacyTradeOffer = null
          postAutoCash += pnl
        }
      }
      // Expire offer past deadline
      if (newLegacyTradeOffer && !newLegacyTradeOffer.accepted && market.dayIndex > newLegacyTradeOffer.deadline) {
        newLegacyTradeOffer = null
      }

      // ---- Block 13: Challenge mode drawdown check ----
      let newChallengeFailed = state.challengeFailed
      if (state.challengeMode && !newChallengeFailed) {
        const equity = postAutoCash + currentPnL({ ...state, positions: postAutoPositions, prices })
        const drawdown = (state.peakEquity - equity) / Math.max(1, state.peakEquity)
        if (drawdown >= 0.25) newChallengeFailed = true
      }

      // ---- Block 13: City arc trigger ----
      let newActiveCityArc = state.activeCityArc
      let newCompletedCityArcs = state.completedCityArcs || []
      try {
        if (!newActiveCityArc || newActiveCityArc.resolved) {
          const arcTemplate = rollCityArc({ ...state, completedCityArcs: newCompletedCityArcs })
          if (arcTemplate && state.daysPlayed > 10) {
            newActiveCityArc = {
              ...arcTemplate,
              currentChapter: 0,
              totalChapters: arcTemplate.chapters.length,
              chapter: arcTemplate.chapters[0],
              resolved: false,
            }
          }
        }
      } catch {}

      // ---- Block 13: Rank objectives generation ----
      let newRankObjectives = state.rankObjectives
      // Guard: only run every 7 days to avoid performance impact on each step
      if (newRankObjectives && newRankObjectives.rank !== state.rank) newRankObjectives = null
      try {
        if (!newRankObjectives && state.rank !== 'partner') {
          const RANK_OBJECTIVES = {
            intern:    [{ id: 'thesis_trades', text: 'Close 3 thesis-backed trades', type: 'thesis_count', target: 3 }, { id: 'win_rate', text: 'Achieve 50%+ win rate', type: 'win_rate', target: 50 }, { id: 'no_breach', text: 'Zero MD limit breaches', type: 'no_breach', target: 0 }],
            graduate:  [{ id: 'thesis_trades', text: 'Close 5 thesis-backed trades', type: 'thesis_count', target: 5 }, { id: 'win_rate', text: 'Achieve 52%+ win rate', type: 'win_rate', target: 52 }, { id: 'hold_days', text: 'Hold a position for 5+ days', type: 'hold_days', target: 5 }],
            analyst:   [{ id: 'thesis_trades', text: 'Close 8 thesis-backed trades', type: 'thesis_count', target: 8 }, { id: 'win_rate', text: 'Achieve 55%+ win rate', type: 'win_rate', target: 55 }, { id: 'no_breach', text: 'Zero MD limit breaches this period', type: 'no_breach', target: 0 }],
            junior:    [{ id: 'thesis_trades', text: 'Close 10 thesis-backed trades', type: 'thesis_count', target: 10 }, { id: 'win_rate', text: 'Achieve 57%+ win rate', type: 'win_rate', target: 57 }, { id: 'spread_trade', text: 'Open at least one spread position', type: 'spread_count', target: 1 }],
            trader:    [{ id: 'thesis_trades', text: 'Close 12 thesis-backed trades', type: 'thesis_count', target: 12 }, { id: 'win_rate', text: 'Achieve 58%+ win rate', type: 'win_rate', target: 58 }, { id: 'no_breach', text: 'Zero MD limit breaches this period', type: 'no_breach', target: 0 }],
            senior:    [{ id: 'thesis_trades', text: 'Close 15 thesis-backed trades', type: 'thesis_count', target: 15 }, { id: 'win_rate', text: 'Achieve 60%+ win rate', type: 'win_rate', target: 60 }, { id: 'hire_analyst', text: 'Hire a junior analyst', type: 'hire_analyst', target: 1 }],
            vp:        [{ id: 'thesis_trades', text: 'Close 20 thesis-backed trades', type: 'thesis_count', target: 20 }, { id: 'win_rate', text: 'Achieve 62%+ win rate', type: 'win_rate', target: 62 }, { id: 'city_arc', text: 'Complete a city story arc', type: 'city_arc', target: 1 }],
          }
          const objs = RANK_OBJECTIVES[state.rank]
          if (objs) {
            const ct = state.closedTrades || []
            const wins = ct.filter(t => t.pnl > 0).length
            const winRatePct = ct.length > 0 ? Math.round(wins / ct.length * 100) : 0
            const thesisCount = ct.filter(t => t.reasoning && t.reasoning.length >= 20).length
            const holdDaysMax = ct.reduce((m, t) => Math.max(m, (t.exitDay || state.dayIndex) - (t.openedDay || state.dayIndex)), 0)
            const spreadCount = ct.filter(t => t.type === 'spread').length
            newRankObjectives = {
              rank: state.rank,
              deadlineDay: state.dayIndex + 90,
              objectives: objs.map(o => {
                let current = 0
                if (o.type === 'thesis_count')  current = thesisCount
                if (o.type === 'win_rate')       current = winRatePct
                if (o.type === 'hold_days')      current = holdDaysMax
                if (o.type === 'spread_count')   current = spreadCount
                if (o.type === 'no_breach')      current = state.mdBreachCount || 0
                if (o.type === 'hire_analyst')   current = (state.juniorAnalysts || []).length
                if (o.type === 'city_arc')       current = (state.completedCityArcs || []).length
                const done = o.type === 'no_breach' ? current === 0 : current >= o.target
                return { ...o, current, done }
              }),
              promotionUnlocked: false,
            }
          }
        }
        // Update rank objectives progress each day
        if (newRankObjectives && newRankObjectives.rank === state.rank) {
          const ct = postAutoClosed
          const wins = ct.filter(t => t.pnl > 0).length
          const winRatePct = ct.length > 0 ? Math.round(wins / ct.length * 100) : 0
          const thesisCount = ct.filter(t => t.reasoning && t.reasoning.length >= 20).length
          const holdDaysMax = ct.reduce((m, t) => Math.max(m, (t.exitDay || market.dayIndex) - (t.openedDay || market.dayIndex)), 0)
          const spreadCount = ct.filter(t => t.type === 'spread').length
          const updatedObjs = newRankObjectives.objectives.map(o => {
            let current = o.current
            if (o.type === 'thesis_count')  current = thesisCount
            if (o.type === 'win_rate')       current = winRatePct
            if (o.type === 'hold_days')      current = holdDaysMax
            if (o.type === 'spread_count')   current = spreadCount
            if (o.type === 'no_breach')      current = state.mdBreachCount || 0
            if (o.type === 'hire_analyst')   current = (state.juniorAnalysts || []).length
            if (o.type === 'city_arc')       current = (newCompletedCityArcs || []).length
            const done = o.type === 'no_breach' ? current === 0 : current >= o.target
            return { ...o, current, done }
          })
          const promotionUnlocked = updatedObjs.every(o => o.done)
          newRankObjectives = { ...newRankObjectives, objectives: updatedObjs, promotionUnlocked }
        }
      } catch {}

      // ---- Block 13: Junior analyst task completion ----
      let newJuniorAnalysts = (state.juniorAnalysts || []).map(a => {
        if (!a.currentTask || a.currentTask.completed) return a
        if (market.dayIndex >= a.currentTask.completesDay) {
          return { ...a, currentTask: { ...a.currentTask, completed: true } }
        }
        return a
      })

      // ---- Block 13: Client portfolio live return update ----
      // Compute equity once for all portfolio calculations
      const portfolioEquity = postAutoCash + currentPnL({ ...state, positions: postAutoPositions, prices })
      let newClientPortfolios = (state.clientPortfolios || []).map(p => {
        if (p.status !== 'active') return p
        const currentReturnPct = (portfolioEquity - p.startEquity) / Math.max(1, p.startEquity)
        const currentDrawdownPct = Math.max(0, (p.peakEquity || p.startEquity) - portfolioEquity) / Math.max(1, p.peakEquity || p.startEquity)
        const newPeak = Math.max(p.peakEquity || p.startEquity, portfolioEquity)
        let status = p.status
        if (currentDrawdownPct > p.maxDrawdownPct) status = 'breached'
        if (market.dayIndex > p.deadlineDay) status = currentReturnPct >= p.targetReturnPct ? 'met' : 'expired'
        return { ...p, currentReturnPct, currentDrawdownPct, peakEquity: newPeak, status }
      })
      // Roll for new client portfolio offer (~1/60 days at junior+)
      let newPendingClientPortfolio = state.pendingClientPortfolio
      const cpRankOk = ['junior','trader','senior','vp','partner'].includes(state.rank)
      if (!newPendingClientPortfolio && cpRankOk && newClientPortfolios.filter(p=>p.status==='active').length < 3) {
        const cpRng = mulberry32((state.seed + market.dayIndex * 443) >>> 0)()
        if (cpRng < 0.017) {
          const CLIENTS = [
            { id: `pension_${market.dayIndex}`, clientName: 'Meridian Pension Fund', type: 'conservative', targetReturnPct: 0.06, maxDrawdownPct: 0.04, allocation: 0.10 },
            { id: `family_${market.dayIndex}`,  clientName: 'Hargreaves Family Office', type: 'balanced',   targetReturnPct: 0.10, maxDrawdownPct: 0.08, allocation: 0.15 },
            { id: `macro_${market.dayIndex}`,   clientName: 'Apex Macro Fund', type: 'aggressive', targetReturnPct: 0.18, maxDrawdownPct: 0.15, allocation: 0.20 },
          ]
          const c = CLIENTS[Math.floor(cpRng * 30) % CLIENTS.length]
          newPendingClientPortfolio = { ...c, startDay: market.dayIndex, deadlineDay: market.dayIndex + 120, startEquity: portfolioEquity, peakEquity: portfolioEquity, currentReturnPct: 0, currentDrawdownPct: 0, status: 'active' }
        }
      }

      // ---- Block 12: Geopolitical crisis ----
      const geoRng = mulberry32((state.seed + market.dayIndex * 331) >>> 0)
      let newGeopoliticalCrisis = state.geopoliticalCrisis
      let newCompletedGeopoliticalCrises = state.completedGeopoliticalCrises || []
      // Expire resolved crises (window expired or no longer pending)
      if (newGeopoliticalCrisis && market.dayIndex > newGeopoliticalCrisis.dayIndex + newGeopoliticalCrisis.windowDays) {
        newCompletedGeopoliticalCrises = [...newCompletedGeopoliticalCrises, newGeopoliticalCrisis.id]
        newGeopoliticalCrisis = null
      }
      // Roll for new crisis if none active
      if (!newGeopoliticalCrisis) {
        try {
          const rolledCrisis = rollGeopoliticalCrisis(geoRng, {
            ...state, completedGeopoliticalCrises: newCompletedGeopoliticalCrises, dayIndex: market.dayIndex
          })
          if (rolledCrisis) {
            newGeopoliticalCrisis = rolledCrisis
            // The crisis breaks the day it's rolled — shock the tape now so the
            // card price is the post-shock aftermath the player actually trades.
            if (typeof rolledCrisis.priceImpact === 'number') {
              if (prices[rolledCrisis.commodity] != null) {
                prices[rolledCrisis.commodity] = +(prices[rolledCrisis.commodity] * (1 + rolledCrisis.priceImpact)).toFixed(4)
              }
              if (rolledCrisis.secondaryComm && prices[rolledCrisis.secondaryComm] != null) {
                prices[rolledCrisis.secondaryComm] = +(prices[rolledCrisis.secondaryComm] * (1 + 0.4 * rolledCrisis.priceImpact)).toFixed(4)
              }
            }
            if (rolledCrisis.varDelta) {
              for (const [k, v] of Object.entries(rolledCrisis.varDelta)) variables[k] = clamp((variables[k] || 0) + v, -200, 999)
            }
            newEventLog.push({ day: market.dayIndex, source: 'geopolitical', label: rolledCrisis.headline })
          }
        } catch {}
      }

      // ---- Block 12: Desk culture events (~1/25 days) ----
      let newDeskCultureEvent = state.deskCultureEvent
      if (!newDeskCultureEvent && state.daysPlayed > 5) {
        const cultRng = mulberry32((state.seed + market.dayIndex * 263) >>> 0)()
        if (cultRng < 0.04) {
          const CULTURE_EVENTS = [
            { id: 'client_dinner', type: 'client_dinner', title: 'Client Dinner — Meridian Capital',
              description: 'A key institutional client has invited the team. Attendance means a late evening but strengthens the relationship.',
              timeLabel: 'Evening', reward: { mdRel: 2, social: 5 }, cost: { energy: -15 }, declineNote: 'Politely decline — it is optional.' },
            { id: 'charity_day', type: 'charity_day', title: 'Desk Charity Trading Day',
              description: 'The desk is running a charity trading competition. All proceeds go to a nominated cause. Light the P&L on fire, for good.',
              timeLabel: 'Morning', reward: { social: 8, decision: 1 }, cost: { energy: -5 }, declineNote: 'Skip this one.' },
            { id: 'away_day', type: 'away_day', title: 'Firm Away Day — Strategy Session',
              description: 'The MD wants the team offsite for a day. Part brainstorm, part team building. Attendance is technically optional.',
              timeLabel: 'All Day', reward: { mdRel: 3, social: 6, knowledge: 1 }, cost: { energy: -20 }, declineNote: 'Send apologies.' },
            { id: 'desk_drinks', type: 'desk_drinks', title: 'End-of-Quarter Desk Drinks',
              description: 'A solid quarter deserves a quiet drink. The team is gathering at a bar two blocks away.',
              timeLabel: 'Evening', reward: { social: 4, mdRel: 1 }, cost: { energy: -10 }, declineNote: 'Head home early.' },
          ]
          const ev = CULTURE_EVENTS[Math.floor(cultRng * 100) % CULTURE_EVENTS.length]
          newDeskCultureEvent = { ...ev, dayIndex: market.dayIndex }
        }
      }
      // Expire culture event after 1 day
      if (newDeskCultureEvent && market.dayIndex > newDeskCultureEvent.dayIndex + 1) {
        newDeskCultureEvent = null
      }

      // ---- Block 12: Annual Report (day 365*N mark) ----
      let newAnnualReport = state.annualReport
      if (!newAnnualReport && yearNow > yearPrev && state.daysPlayed > 60) {
        const ct = state.closedTrades || []
        const wins = ct.filter(t => t.pnl > 0).length
        const winRate = ct.length > 0 ? wins / ct.length : 0
        const equity = postAutoCash + currentPnL({ ...state, positions: postAutoPositions, prices })
        const startEquity = state.initialCash || 50000
        const totalReturn = (equity - startEquity) / Math.max(1, startEquity)
        const graded = ct.filter(t => t.grade)
        const gradeDist = { A: 0, B: 0, C: 0, D: 0 }
        for (const t of graded) { if (gradeDist[t.grade] !== undefined) gradeDist[t.grade]++ }
        const sorted = [...ct].sort((a, b) => (b.pnl || 0) - (a.pnl || 0))
        const best = sorted[0]
        const worst = sorted[sorted.length - 1]
        const freqMap = {}
        for (const t of ct) freqMap[t.commodityId] = (freqMap[t.commodityId] || 0) + 1
        const topCommodity = Object.entries(freqMap).sort((a, b) => b[1] - a[1])[0]?.[0] || 'CRUDE'
        newAnnualReport = {
          yearNumber: yearNow,
          startEquity,
          endEquity: equity,
          totalReturn,
          totalTrades: ct.length,
          winRate,
          bestTrade: best ? { commodity: best.commodityId, pnl: best.pnl, direction: best.direction } : null,
          worstTrade: worst ? { commodity: worst.commodityId, pnl: worst.pnl, direction: worst.direction } : null,
          gradeDistribution: gradeDist,
          careerPath: state.careerPath || 'general',
          rank: state.rank,
          topCommodity,
        }
      }

      // ---- Weather events ----
      let newLastWeatherEvent = state.lastWeatherEvent
      try {
        const weatherRng = mulberry32((state.seed + market.dayIndex * 211) >>> 0)
        const weatherEvent = rollWeatherEvent(weatherRng, market.dayIndex)
        if (weatherEvent) {
          if (weatherEvent.varDelta) {
            for (const [k, v] of Object.entries(weatherEvent.varDelta)) variables[k] = clamp((variables[k] || 0) + v, -200, 999)
          }
          if (weatherEvent.priceImpact) {
            for (const [k, v] of Object.entries(weatherEvent.priceImpact)) {
              if (prices[k] != null) prices[k] = +(prices[k] * (1 + v)).toFixed(4)
            }
          }
          newLastWeatherEvent = { ...weatherEvent, dayIndex: market.dayIndex }
          newEventLog.push({ day: market.dayIndex, source: 'weather', label: weatherEvent.title })
        }
      } catch {}

      // ---- Economic surprises ----
      let newLastEconomicSurprise = state.lastEconomicSurprise
      try {
        const surpriseRng = mulberry32((state.seed + market.dayIndex * 179) >>> 0)
        const dueRelease = getDueRelease(market.dayIndex, state.seed)
        if (dueRelease) {
          const scored = scoreRelease(dueRelease, surpriseRng)
          const surprise = buildSurpriseEvent(scored, market.dayIndex)
          if (surprise.varDelta) {
            for (const [k, v] of Object.entries(surprise.varDelta)) variables[k] = clamp((variables[k] || 0) + v, -200, 999)
          }
          if (surprise.priceImpact) {
            for (const [k, v] of Object.entries(surprise.priceImpact)) {
              if (prices[k] != null) prices[k] = +(prices[k] * (1 + v)).toFixed(4)
            }
          }
          newLastEconomicSurprise = { ...surprise, dayIndex: market.dayIndex }
          newEventLog.push({ day: market.dayIndex, source: 'data_release', label: surprise.title })
        }
      } catch {}

      // ---- Year-end bonus ----
      let newYearEndBonus = state.yearEndBonus
      if (!newYearEndBonus && yearNow > yearPrev && state.daysPlayed > 60) {
        const retScore = state.stats?.ret ?? 0
        const mult = retScore >= 75 ? 2.0 : retScore >= 50 ? 1.5 : retScore >= 30 ? 1.2 : retScore >= 10 ? 0.9 : 0.5
        const grade = mult >= 2.0 ? 'Exceptional' : mult >= 1.5 ? 'Strong' : mult >= 1.0 ? 'Meets Expectations' : 'Below'
        const salary = state.salary || 22000
        const bonusAmount = Math.round(salary * mult / 1000) * 1000
        const MSG = {
          Exceptional: `An exceptional year. Your returns put you at the top of the desk. The bonus reflects that — and so does the MD's confidence. Don't make us regret it.`,
          Strong: `A strong year. You showed discipline and delivered. The desk is pleased. Come back next year with the same approach and we'll build something here.`,
          'Meets Expectations': `A solid year. You met the bar. The work was there, the process was clean. There's more upside if you push harder on conviction and sizing.`,
          Below: `Below where we needed to be. The bonus reflects that. I want to see a clear plan for next year — what changes, and why this year won't repeat.`,
        }
        newYearEndBonus = { yearNumber: yearNow, bonusAmount, multiplier: mult, grade, message: MSG[grade], salary }
      }

      // ---- Colleague trade idea ----
      let newColleagueIdea = state.colleagueIdea
      // Clear expired ideas
      if (newColleagueIdea && market.dayIndex > newColleagueIdea.day + 1) newColleagueIdea = null
      // Roll for new idea ~1/20 days
      if (!newColleagueIdea && state.daysPlayed > 10 && !_modIds.includes('solo_desk')) {
        const ideaRng = mulberry32((state.seed + market.dayIndex * 103) >>> 0)()
        // ~1 in 4 colleague ideas come from a legacy trader (when roster non-empty).
        if (ideaRng < 0.013) {
          const legacy = pickLegacyTrader(state.name, market.dayIndex)
          if (legacy) {
            newColleagueIdea = buildLegacyColleagueIdea(legacy, market.dayIndex,
              COMMODITY_LIST[Math.floor(ideaRng * 1000) % COMMODITY_LIST.length].id)
          }
        }
        if (!newColleagueIdea && ideaRng < 0.05) {
          const COLLEAGUES = ['Marcus Webb', 'Elena Kovac', 'James Okonkwo', 'Sofia Reyes', 'Priya Nair']
          const commodities = COMMODITY_LIST.map(c => c.id)
          const cm = commodities[Math.floor(ideaRng * 100) % commodities.length]
          const dir = ideaRng > 0.5 ? 'long' : 'short'
          const REASONS = [
            `I've been watching the technicals. There's a clear setup forming and volume is confirming.`,
            `Supply data out of the region looks soft. I think the market is underpricing the risk.`,
            `Seasonal pattern here is very consistent. We're right in the window.`,
            `Flow from the buy side has been one-way. Something is going on that isn't in the news yet.`,
            `The carry looks good and the trend is intact. Low conviction, but worth a position.`,
          ]
          newColleagueIdea = {
            charName: COLLEAGUES[Math.floor(ideaRng * 71) % COLLEAGUES.length],
            commodity: cm,
            direction: dir,
            reasoning: REASONS[Math.floor(ideaRng * 57) % REASONS.length],
            confidence: 45 + Math.floor(ideaRng * 45),
            sizePct: 5,
            day: market.dayIndex,
          }
        }
      }

      // ---- Desk syndicate trade ----
      let newSyndicateTrade = state.syndicateTrade
      // Clear expired syndicates
      if (newSyndicateTrade && market.dayIndex > newSyndicateTrade.deadline) newSyndicateTrade = null
      // Roll for new syndicate ~1/30 days, only at junior+ rank
      if (!newSyndicateTrade && !['intern', 'graduate', 'analyst'].includes(state.rank) && state.daysPlayed > 30) {
        const syndRng = mulberry32((state.seed + market.dayIndex * 157) >>> 0)()
        if (syndRng < 0.033) {
          const commodities = COMMODITY_LIST.map(c => c.id)
          const cm = commodities[Math.floor(syndRng * 91) % commodities.length]
          const dir = syndRng > 0.5 ? 'long' : 'short'
          const PROPOSERS = ['Elena Kovac', 'James Okonkwo', 'Marcus Webb', 'Theo Barker']
          const REASONS = [
            `We're seeing coordinated flow across three accounts. The desk wants exposure before it moves.`,
            `Intel from the Geneva desk is pointing one way. This is a high-conviction call.`,
            `The macro setup is clean. We're putting together a book position and want you in.`,
            `Positioning data shows the street is offside. We're fading the consensus here.`,
          ]
          newSyndicateTrade = {
            commodity: cm,
            direction: dir,
            proposedBy: PROPOSERS[Math.floor(syndRng * 61) % PROPOSERS.length],
            reasoning: REASONS[Math.floor(syndRng * 43) % REASONS.length],
            poolSize: 200000 + Math.floor(syndRng * 800000),
            yourContribution: 5,
            deadline: market.dayIndex + 3,
            joined: state.syndicateTrade?.joined ?? false,
          }
        }
      }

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
      // Each metric drifts toward its baseline; external factors push it around.
      const prevSat    = state.careerSatisfaction ?? 50
      const prevFocus  = state.workFocus          ?? 60
      const prevSocial = state.socialCapital      ?? 50
      const prevWell   = state.wellbeing          ?? 60

      // Satisfaction: drifts to 50; higher energy = higher sat; compliance warnings drag it down
      const satBaseline = state.identity === 'ambitious' ? 55 : 50
      const satDrift  = (satBaseline - prevSat) * 0.018
      const satEnergy = (state.energy - 50) * 0.04
      const satComp   = -(flags.complianceWarning || 0) * 0.4
      const careerSatisfaction = clamp(Math.round(prevSat + satDrift + satEnergy + satComp), 10, 95)

      // Focus: drifts to 60; closely tracks energy
      const focusDrift  = (60 - prevFocus) * 0.025
      const focusEnergy = (energy - 50) * 0.07
      const workFocus   = clamp(Math.round(prevFocus + focusDrift + focusEnergy), 10, 95)

      // Social capital: drifts to 45 (rel builder baseline: 50); net char relationships push it
      const socialBaseline = state.identity === 'relationship' ? 55 : 45
      const netRel     = Object.values(state.characterRelationships || {}).reduce((s, v) => s + (v || 0), 0)
      const socialDrift = (socialBaseline - prevSocial) * 0.018
      const socialRel  = netRel * 0.08
      const socialCapital = clamp(Math.round(prevSocial + socialDrift + socialRel), 10, 95)

      // Wellbeing: drifts to 60; energy-driven; decays if energy was already low before regen
      const wellDrift  = (60 - prevWell) * 0.02
      const wellEnergy = (state.energy - 50) * 0.05   // pre-regen energy
      // Losing trading days erode wellbeing, scaled by the day's drawdown. The
      // Mercenary archetype ("Cold Blooded") is detached — the loss-driven hit
      // lands at half strength. dailyPnlToday is the day's mark-to-market P&L.
      const lossPct    = dailyPnlToday < 0 ? (-dailyPnlToday / Math.max(1, postAutoCash)) : 0
      const wellLoss   = Math.min(8, lossPct * 60) * (state.runState?.archetypeId === 'mercenary' ? 0.5 : 1)
      const wellbeing  = clamp(Math.round(prevWell + wellDrift + wellEnergy - wellLoss), 10, 95)

      // ---- Cap unbounded arrays to prevent memory growth ----
      const cappedJournal = postAutoJournal.slice(-200)
      const cappedEventLog = newEventLog.slice(-100)
      const cappedConsequences = postAutoConsequences.slice(-100)
      // Keep full closed trades for stats but cap to last 500 (oldest beyond 500 don't affect active gameplay)
      const cappedClosedTrades = postAutoClosed.length > 500 ? postAutoClosed.slice(-500) : postAutoClosed

      return withMissionAutoCheck({
        ...state,
        dayIndex: market.dayIndex,
        prices, variables, history, fleet, energy, daysPlayed, rivals, cohort, ambientCityEvents, commodTimesLog,
        // Career Feature 15 — persist resolved player-commissioned research
        // (researchNotes is set once, below, with the Block-9 group — a
        // duplicate key here silently shadowed and tripped Vite's warning)
        commissionedResearch: newCommissionedResearch,
        eventLog: cappedEventLog, pendingCascades: newPendingCascades, flags,
        // Career Feature 21 — record when the Bloomberg Moment profile fired
        // so the once-a-year gate works on the next STEP_MARKET.
        lastBloombergMomentDay: bloombergFired ? market.dayIndex : state.lastBloombergMomentDay,
        completedScheduled: {}, // reset for the new day
        eodReady: false,
        careerSatisfaction, workFocus, socialCapital, wellbeing,
        // F7: Apply auto-closes from SL/TP
        positions: postAutoPositions,
        cash: postAutoCash,
        journal: cappedJournal,
        closedTrades: cappedClosedTrades,
        consequenceLog: cappedConsequences,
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
        // F3: Burnout
        lowEnergyDays: newLowEnergyDays,
        sabbatical: newSabbatical,
        // F5: Regulatory arc
        regulatoryArc: newRegulatoryArc,
        // Block 3: new features
        dailyPnLHistory,
        achievements: newAchievements,
        stats: planBonusStats,
        monthlyCheckIn: newMonthlyCheckIn,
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
        quarterlyReview: newQuarterlyReview,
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
        pendingRegimeTransition: newPendingRegimeTransition,
        lastRegimeLabel,
        lastRegimeScore,
        legacyTradeOffer: newLegacyTradeOffer,
        legacyTradeResult: newLegacyTradeResult,
        // Note: cash is already set above via positions: postAutoPositions / cash: postAutoCash
        // Legacy trade pnl was already applied to postAutoCash in-place above
        // Block 13: new features
        challengeFailed: newChallengeFailed,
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
        annualReport: newAnnualReport,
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
      }, action)
      } catch (err) {
        // If STEP_MARKET throws for any reason, log it and advance the day minimally
        // so the game never gets permanently stuck.
        console.error('[STEP_MARKET] reducer error on day', state.dayIndex, ':', err)
        return {
          ...state,
          dayIndex: state.dayIndex + 1,
          eodReady: false,
          daySummary: null,
          completedScheduled: {},
        }
      }
    }

    case 'COMMIT_WEEKLY_CALL': {
      const equity = totalEquity(state)
      return {
        ...state,
        weeklyState: 'playing',
        weeklyThesis: action.thesis || '',
        weekStartEquity: equity,
        weekStartPrices: { ...state.prices },
        weekEvents: [],
        weekDayProgress: 0,
      }
    }

    case 'CONFIRM_WEEKLY_RECKONING': {
      return {
        ...state,
        weeklyState: 'call',
        weekEvents: [],
        weekDayProgress: 0,
        weeklyThesis: '',
      }
    }

    case 'BUILD_DAY_SUMMARY': {
      return { ...state, daySummary: action.summary, eodReady: true }
    }

    // Fire the MD-meeting cinematic from the pendingPromotion slot.
    case 'REVEAL_PROMOTION':
      return state.pendingPromotion
        ? { ...state, promotionPending: state.pendingPromotion, pendingPromotion: null }
        : state

    case 'CONFIRM_PROMOTION': {
      const rankLabel = action.rankLabel || action.rank
      const consequenceLog = [
        ...(state.consequenceLog || []),
        consequenceForRankUp(state.dayIndex, rankLabel)
      ]
      const newRankObj = rankById(action.rank)
      const firm = FIRMS[state.firmId]
      const salaryMult = firm?.salaryMult ?? 1
      const bookMult = firm?.bookMult ?? 1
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
      const chapterName = CHAPTER_NAMES[action.rank]
      const promotionTimeline = [...(state.careerTimeline || []),
        { day: state.dayIndex, kind: 'promotion', text: `Promoted to ${rankLabel}${chapterName ? ` — "${chapterName}"` : ''}`, chapter: chapterName }
      ]
      return {
        ...state,
        rank: action.rank,
        cityId: action.cityId || state.cityId,
        salary: Math.round((newRankObj?.salary || state.salary || 22000) * salaryMult),
        // Roguelite: Tight Book halves the rank-derived book at every promotion.
        bookSize: Math.round((newRankObj?.bookSize || state.bookSize || 10000) * bookMult * bookSizeMultiplier(state)),
        lastPromotionDay: state.dayIndex,
        promotionPending: null,
        pendingPromotion: null,
        consequenceLog,
        careerTimeline: promotionTimeline,
      }
    }

    case 'SET_CITY':
      return { ...state, cityId: action.cityId }

    case 'MARK_CINEMATIC_SEEN':
      // Career bible Feature 2 — the day-one prologue cinematic only fires
      // once per save. Sticky flag set when the player closes it.
      return { ...state, cinematicSeen: true }

    case 'MARK_COCKTAIL_SEEN':
      // Career bible Feature 9 — the Friday Cocktail records the day shown
      // so it doesn't refire mid-week if the player re-enters the desk.
      return { ...state, lastCocktailDay: action.day || state.dayIndex }

    case 'MARK_GALA_SEEN':
      // Career bible Feature 14 — annual gala records the day so it doesn't
      // fire again until the next year boundary.
      return { ...state, lastGalaDay: action.day || state.dayIndex, pendingGala: false }

    case 'COMMISSION_RESEARCH': {
      // Career bible Feature 15 — Research Arm. Player spends energy to
      // commission a directional note that resolves at the next STEP_MARKET.
      // Lives on state.commissionedResearch (the existing state.researchNotes
      // is used by an older weekly scoring system — keeping them separate
      // avoids data collision).
      // Analyst archetype ("Deep Dive"): research actions cost 50% less energy.
      const commissionCost = Math.round(8 * (state.runState?.archetypeId === 'analyst' ? 0.5 : 1))
      if ((state.energy || 0) < commissionCost) return state
      const cid = action.commodityId
      if (!cid) return state
      const note = {
        commodityId: cid,
        commissionedDay: state.dayIndex,
        priceAtCommission: state.prices?.[cid] || null,
        direction: null,
        resolved: false,
      }
      return {
        ...state,
        energy: state.energy - commissionCost,
        commissionedResearch: [...(state.commissionedResearch || []), note],
      }
    }

    case 'QUEUE_GALA': {
      // Career v2 Phase 5 — compute the bonus when the gala is queued
      // so the cinematic can read it. Accumulates into personalWealth.
      const payout = computeAnnualBonus(state)
      const bonusHistory = [...(state.bonusHistory || []), payout]
      const personalWealth = (state.personalWealth || 0) + (payout.bonusPaid || 0)
      return {
        ...state,
        pendingGala: true,
        pendingBonus: payout,
        bonusHistory,
        personalWealth,
      }
    }

    case 'QUEUE_WHERE_WERE_YOU':
      // Career bible Feature 8 — staged scripted moment id. DailyLoop reads
      // state.pendingWhereWereYou and renders WhereWereYouCard full-screen.
      return { ...state, pendingWhereWereYou: action.id }

    case 'CHOOSE_BURNOUT_RESPONSE': {
      // Career bible Feature 23 — Mental Health Texture.
      // Player chose 'sabbatical' | 'gear_down' | 'push' in response to
      // the early burnout warning. Sabbatical triggers the existing forced
      // path immediately; gear_down sets a flag the engine consults for
      // position sizing nudges; push just records the choice so the
      // warning doesn't re-pop.
      const choice = action.choice
      let next = { ...state, burnoutChoice: choice, burnoutChoiceDay: state.dayIndex }
      if (choice === 'sabbatical' && !state.sabbatical) {
        next.sabbatical = {
          startDay: state.dayIndex,
          wellbeingBonus: 12,           // bigger reward for choosing it
          focusBonus: 12,
          playerChosen: true,
        }
      }
      return next
    }

    case 'MARK_WHERE_WERE_YOU_SEEN': {
      // Player dismissed the moment. Set the per-moment flag and clear the
      // pending id so the next eligible moment can queue.
      const flags = { ...(state.flags || {}), [action.flag]: true }
      return { ...state, pendingWhereWereYou: null, flags }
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

    case 'CHANGE_FIRM': {
      const firm = FIRMS[action.firmId]
      if (!firm) return state
      const curRank = rankById(state.rank)
      const salary = Math.round((curRank?.salary || state.salary) * (firm.salaryMult || 1))
      // Roguelite: Tight Book — re-derivation from rank must keep the 0.5x.
      const bookSize = Math.round((curRank?.bookSize || state.bookSize) * (firm.bookMult || 1) * bookSizeMultiplier(state))
      const careerTimeline = [...(state.careerTimeline || []), {
        day: state.dayIndex,
        kind: 'firm_move',
        text: `Joined ${firm.name} (${firm.city})`
      }]
      return { ...state, firmId: action.firmId, salary, bookSize, careerTimeline }
    }

    case 'CONSUME_EXTREME':
      return { ...state, consumedShockIds: [...state.consumedShockIds, action.id] }

    case 'PUSH_COMMOD_TIMES_ARTICLE': {
      const log = [...(state.commodTimesLog || []), action.article]
      if (log.length > 500) log.splice(0, log.length - 500)
      return { ...state, commodTimesLog: log }
    }

    case 'UPDATE_FLEET':
      return { ...state, fleet: action.fleet }

    case 'ADD_TIMELINE':
      return { ...state, careerTimeline: [...(state.careerTimeline || []), action.entry] }

    case 'SAVE_WEEKLY_REPORT': {
      const existing = (state.weeklyReports || []).find(r => r.id === action.report.id)
      if (existing) return { ...state, currentWeeklyReportId: action.report.id }
      return {
        ...state,
        weeklyReports: [...(state.weeklyReports || []), action.report],
        currentWeeklyReportId: action.report.id
      }
    }

    case 'CLEAR_CURRENT_WEEKLY_REPORT':
      return { ...state, currentWeeklyReportId: null }

    case 'SAVE_REFLECTION': {
      const entry = {
        day: state.dayIndex,
        weekLabel: action.weekLabel || `Week ending Day ${state.dayIndex}`,
        gotRight: action.gotRight || '',
        gotWrong: action.gotWrong || '',
        watching: action.watching  || ''
      }
      const reflections = [...(state.reflections || []), entry]
      // Cap at 52 entries (~1 year of weekly reflections)
      if (reflections.length > 52) reflections.splice(0, reflections.length - 52)
      return { ...state, reflections }
    }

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

    case 'MARK_TUTORIAL_SEEN':
      return { ...state, tutorialSeen: { ...(state.tutorialSeen || {}), [action.id]: true } }

    case 'SHIFT_RELATIONSHIP': {
      // { charId, delta, memory? }
      const rels = { ...(state.characterRelationships || {}) }
      rels[action.charId] = clamp((rels[action.charId] || 0) + action.delta, -10, 10)
      const mem = { ...(state.characterMemory || {}) }
      if (action.memory) {
        const arr = [...(mem[action.charId] || [])]
        arr.push({ day: state.dayIndex, text: action.memory })
        if (arr.length > 10) arr.shift()
        mem[action.charId] = arr
      }
      return { ...state, characterRelationships: rels, characterMemory: mem }
    }

    case 'SET_MOOD': {
      if (action.mood === state.mood) return state
      const moodHistory = [...(state.moodHistory || []), { day: action.day, mood: action.mood }]
      // Cap history to avoid unbounded growth
      if (moodHistory.length > 200) moodHistory.splice(0, moodHistory.length - 200)
      return { ...state, mood: action.mood, moodHistory }
    }

    case 'DISMISS_ANNUAL_REVIEW':
      return { ...state, annualReviewPending: null }

    case 'SET_CLIENT_REQUEST':
      return { ...state, clientRequest: action.request }

    case 'RESOLVE_CLIENT_REQUEST':
      return { ...state, clientRequest: null }

    // F3: Research Action — spend energy to get early variable intel
    case 'RESEARCH_VARIABLE': {
      const { key } = action
      // Analyst archetype ("Deep Dive"): research actions cost 50% less energy.
      const energyCost = Math.round(15 * (state.runState?.archetypeId === 'analyst' ? 0.5 : 1))
      if ((state.energy ?? 0) < energyCost) return state
      const value = state.variables[key] ?? 0
      const newHint = { key, value, day: state.dayIndex }
      const researchHints = [...(state.researchHints || []), newHint]
      if (researchHints.length > 20) researchHints.splice(0, researchHints.length - 20)
      return { ...state, energy: state.energy - energyCost, researchHints }
    }

    // F1: Commodity spreads — Long A / Short B
    case 'OPEN_SPREAD': {
      const { legA, legB, sizePct, notional, reasoning } = action.payload
      const priceA = state.prices[legA]
      const priceB = state.prices[legB]
      if (!priceA || !priceB) return state
      const pos = {
        id: `spread-${Date.now()}-${Math.floor(Math.random()*1e5)}`,
        type: 'spread',
        legA, legB,
        entryPriceA: priceA,
        entryPriceB: priceB,
        sizePct,
        notional,
        reasoning: reasoning?.trim() || 'No reasoning provided.',
        openedDay: state.dayIndex,
        qtyA: notional / priceA,
        qtyB: notional / priceB
      }
      const journal = [...state.journal, {
        day: state.dayIndex,
        kind: 'open',
        text: `Opened spread: LONG ${legA} / SHORT ${legB} · ${fmtMoney(notional)} per leg`
      }]
      return withMissionAutoCheck({ ...state, positions: [...state.positions, pos], journal }, action)
    }

    // F6: Options — simple calls/puts
    case 'OPEN_OPTION': {
      const { commodityId, optionKind, strike, premium, notional, sizePct, expiryDay, reasoning } = action.payload
      const pos = {
        id: `opt-${Date.now()}-${Math.floor(Math.random()*1e5)}`,
        type: 'option',
        commodityId,
        optionKind,           // 'call' | 'put'
        strike,
        premium,              // cost already paid
        notional,
        sizePct,
        expiryDay,
        entryPrice: state.prices[commodityId],
        openedDay: state.dayIndex,
        reasoning: reasoning?.trim() || ''
      }
      const journal = [...state.journal, {
        day: state.dayIndex,
        kind: 'open',
        text: `Bought ${optionKind.toUpperCase()} option on ${commodityId} · strike ${strike.toFixed(2)} · exp D${expiryDay} · premium ${fmtMoney(premium)}`
      }]
      return withMissionAutoCheck({ ...state, positions: [...state.positions, pos], cash: state.cash - premium, journal }, action)
    }

    // F5: Headhunter — accept or decline
    case 'ACCEPT_HEADHUNTER': {
      const { firmId, newSalary } = action
      const firm = FIRMS[firmId]
      const flags = { ...state.flags, mdRel: { ...state.flags.mdRel, [state.cityId]: 0 } }
      const newCityId = firm?.city || state.cityId
      const careerTimeline = [...(state.careerTimeline || []), {
        day: state.dayIndex,
        kind: 'firm_move',
        text: `Joined ${firm?.name || firmId} — headhunted from ${FIRMS[state.firmId]?.name || state.firmId}`
      }]
      return {
        ...state,
        firmId,
        cityId: newCityId,
        salary: newSalary,
        headhunterOffer: null,
        flags,
        socialCapital: Math.max(10, (state.socialCapital ?? 50) - 10),
        careerTimeline
      }
    }

    case 'DECLINE_HEADHUNTER': {
      const flags = { ...state.flags, mdRel: { ...state.flags.mdRel, [state.cityId]: (state.flags.mdRel?.[state.cityId] || 0) + 2 } }
      const careerTimeline = [...(state.careerTimeline || []), {
        day: state.dayIndex,
        kind: 'loyalty',
        text: `Turned down headhunter — loyalty to ${FIRMS[state.firmId]?.name || 'the desk'} recognised`
      }]
      return { ...state, headhunterOffer: null, flags, careerTimeline }
    }

    case 'CLEAR_HEADHUNTER':
      return { ...state, headhunterOffer: null }

    // F2: Phased events — apply a phase and advance
    case 'APPLY_PHASED_PHASE': {
      const { varDelta, priceImpact, log, eventId } = action
      let variables = { ...state.variables }
      let prices = { ...state.prices }
      if (varDelta) {
        for (const k of Object.keys(varDelta)) {
          variables[k] = clamp((variables[k] || 0) + varDelta[k], -200, 999)
        }
      }
      if (priceImpact) {
        for (const k of Object.keys(priceImpact)) {
          prices[k] = +(prices[k] * (1 + priceImpact[k])).toFixed(4)
        }
      }
      const eventLog = [...state.eventLog, { day: state.dayIndex, source: eventId, label: log }]
      const consumedShockIds = action.isLast
        ? [...state.consumedShockIds, eventId]
        : state.consumedShockIds
      return { ...state, variables, prices, eventLog, consumedShockIds }
    }

    case 'CLEAR_PHASED_EVENT':
      return { ...state, activePhasedEvent: null }

    // Career track — chosen at day 365 from CareerTrackScreen
    case 'OFFER_CAREER_TRACK': {
      if (state.careerTrack) return state  // already chose
      if (state.pendingCareerTrack) return state
      return { ...state, pendingCareerTrack: true }
    }

    case 'CHOOSE_CAREER_TRACK': {
      const id = action.track
      if (!id) return state
      const journal = [
        ...state.journal,
        { day: state.dayIndex, kind: 'career_track', text: `You picked the ${id.replace('_', ' ')} track.` }
      ]
      // Hedge fund track: lift the MD risk caps to reflect a real prop sleeve.
      // (Bank stays default; trading_house and prop_shop are stubs for now.)
      const mdRiskMultiplier = id === 'hedge_fund' ? 3 : (id === 'prop_shop' ? 2 : 1)
      return {
        ...state,
        careerTrack: id,
        pendingCareerTrack: false,
        mdRiskMultiplier,
        journal,
      }
    }

    // F3: End sabbatical — restore stats and return to desk
    case 'END_SABBATICAL': {
      const sab = state.sabbatical
      if (!sab) return state
      return {
        ...state,
        sabbatical: null,
        lowEnergyDays: 0,
        energy: 100,
        workFocus: Math.min(95, (state.workFocus ?? 60) + (sab.focusBonus || 10)),
        wellbeing: Math.min(95, (state.wellbeing ?? 60) + (sab.wellbeingBonus || 8)),
        careerSatisfaction: Math.min(95, (state.careerSatisfaction ?? 50) + 5)
      }
    }

    // F4: Social calendar events
    case 'ATTEND_SOCIAL_EVENT': {
      const ev = action.event
      const newEnergy = Math.max(0, state.energy - (ev.energyCost || 0))
      const newSocial = Math.min(95, (state.socialCapital ?? 50) + (ev.socialBonus || 0))
      const newStats = { ...state.stats }
      if (ev.knowledgeBonus > 0) newStats.knowledge = (newStats.knowledge || 0) + ev.knowledgeBonus
      // Relationship boost with all city characters
      const charRels = { ...(state.characterRelationships || {}) }
      if (ev.relBonus > 0) {
        Object.keys(charRels).forEach(id => {
          charRels[id] = clamp((charRels[id] || 0) + Math.ceil(ev.relBonus / 3), -10, 10)
        })
      }
      // Intel chance: add a hint
      let intelHints = state.intelHints
      if (ev.intelChance && Math.random() < 0.5) {
        const commodities = ['CRUDE', 'GOLD', 'COPPER', 'NATGAS', 'WHEAT']
        const cm = commodities[Math.floor(state.dayIndex % commodities.length)]
        const dir = Math.random() > 0.5 ? 'bullish' : 'bearish'
        intelHints = [...intelHints, { day: state.dayIndex, commodity: cm, direction: dir, source: ev.title }]
      }
      const recentSocialEvents = [...(state.recentSocialEvents || []).slice(-9), ev.id]
      const journal = [...state.journal, { day: state.dayIndex, kind: 'social', text: `Attended: ${ev.title}` }]
      return { ...state, energy: newEnergy, socialCapital: newSocial, stats: newStats, characterRelationships: charRels, intelHints, recentSocialEvents, socialEventToday: null, journal }
    }

    case 'DECLINE_SOCIAL_EVENT': {
      const recentSocialEvents = [...(state.recentSocialEvents || []).slice(-9), action.event?.id].filter(Boolean)
      return { ...state, socialEventToday: null, recentSocialEvents }
    }

    // F5: Regulatory arc choices
    case 'REGULATORY_CHOICE': {
      const { choice, stat, md, log } = action
      const newStats = { ...state.stats }
      if (stat) for (const k of Object.keys(stat)) newStats[k] = (newStats[k] || 0) + stat[k]
      const flags = { ...state.flags, mdRel: { ...state.flags.mdRel, [state.cityId]: (state.flags.mdRel?.[state.cityId] || 0) + (md || 0) } }
      const arc = { ...state.regulatoryArc, choices: [...(state.regulatoryArc?.choices || []), choice] }
      const journal = [...state.journal, { day: state.dayIndex, kind: 'regulatory', text: log || 'Regulatory choice made' }]
      return { ...state, stats: newStats, flags, regulatoryArc: arc, journal }
    }

    case 'ADVANCE_REGULATORY_ARC':
      return state  // just dismiss the current phase card; STEP_MARKET drives the day progression

    case 'RESOLVE_REGULATORY_ARC': {
      const { outcomeKey, cash, stat, md } = action
      const newStats = { ...state.stats }
      if (stat) for (const k of Object.keys(stat)) newStats[k] = (newStats[k] || 0) + stat[k]
      const newCash = (state.cash || 0) + (cash || 0)
      const flags = { ...state.flags, mdRel: { ...state.flags.mdRel, [state.cityId]: (state.flags.mdRel?.[state.cityId] || 0) + (md || 0) }, complianceWarning: 0 }
      const arc = { ...state.regulatoryArc, resolved: true, outcome: outcomeKey }
      const careerTimeline = [...(state.careerTimeline || []), { day: state.dayIndex, kind: 'regulatory', text: `Regulatory investigation: ${outcomeKey}` }]
      return { ...state, stats: newStats, cash: newCash, flags, regulatoryArc: arc, careerTimeline }
    }

    // F10: Retirement — player clicked the Retire button
    case 'RETIRE_REQUEST': {
      return { ...state, retirementRequested: true }
    }

    // F10: Retirement confirmation — after legacy ceremony completes
    case 'RETIRE_CONFIRM': {
      const careerTimeline = [...(state.careerTimeline || []), { day: state.dayIndex, kind: 'retirement', text: `Retired — Legacy Score: ${action.legacyScore}/100` }]
      // Roguelite: retiring also ends the run.
      const runState = state.runState && !state.runState.runEnded
        ? { ...state.runState, runEnded: Date.now(), runEndReason: 'retired' }
        : state.runState
      return { ...state, retired: true, retirementRequested: false, legacyScore: action.legacyScore, careerTimeline, runState, runEnded: true }
    }

    // Block 3: New feature reducers
    case 'SAVE_TRADING_PLAN': {
      return { ...state, tradingPlan: { text: action.text, dayIndex: action.dayIndex } }
    }

    case 'DISMISS_MONTHLY_CHECKIN': {
      return { ...state, monthlyCheckIn: null }
    }

    case 'DISMISS_RUMOUR': {
      return { ...state, activeRumours: (state.activeRumours || []).filter(r => r.id !== action.id) }
    }

    case 'UNLOCK_ACHIEVEMENT': {
      const achievements = [...new Set([...(state.achievements || []), action.id])]
      const journal = [...state.journal, { day: state.dayIndex, kind: 'achievement', text: `Achievement unlocked: ${action.id}` }]
      return { ...state, achievements, journal }
    }

    case 'FOUND_FIRM': {
      const foundedFirm = { name: action.name, focus: action.focus, aum: action.aum, teamSize: action.teamSize, dayFounded: state.dayIndex, ageDays: 0, returnPct: 0 }
      const careerTimeline = [...(state.careerTimeline || []), { day: state.dayIndex, kind: 'firm_founded', text: `Founded ${action.name} — ${action.focus} focus, £${(action.aum/1000).toFixed(0)}k AUM` }]
      const journal = [...state.journal, { day: state.dayIndex, kind: 'firm_founded', text: `${action.name} registered. The desk is yours now.` }]
      return { ...state, foundedFirm, careerTimeline, journal }
    }

    // Block 4: New feature reducers
    case 'SUBMIT_FORECAST': {
      const { commodity, direction, magnitude, weekIndex, priceAtSubmit } = action
      const existing = (state.weeklyForecasts || []).find(f => f.weekIndex === weekIndex)
      if (existing) return state
      const entry = { commodity, direction, magnitude, weekIndex, submittedDay: state.dayIndex, priceAtSubmit, scoredDay: null, actual: null, correct: null, score: null }
      return { ...state, weeklyForecasts: [...(state.weeklyForecasts || []), entry].slice(-26) }
    }

    case 'SUBMIT_HOT_TAKE': {
      const { commodity, direction, dayIndex, priceNow } = action
      return { ...state, hotTake: { commodity, direction, dayIndex, priceNow } }
    }

    case 'ACK_MD_BREACH': {
      return { ...state, mdLimitBreach: null }
    }

    // Macro thesis bonus — applied when a large trade closes and thesis was correct
    case 'APPLY_THESIS_BONUS': {
      const stats = { ...state.stats, decision: (state.stats.decision || 0) + action.bonus }
      const journal = [...state.journal, { day: state.dayIndex, kind: 'thesis', text: `Thesis verified — decision +${action.bonus}` }]
      return { ...state, stats, journal }
    }

    // Career event consequences — stat/cash/energy deltas from narrative event choices
    case 'APPLY_CAREER_EVENT': {
      const {
        statDeltas, cashDelta, energyDelta, wellbeingDelta, careerSatDelta,
        reputationDelta, relationshipDeltas, triggerSabbatical, forceFirmChange,
        firmCollapse, note, eventId, isLifeEvent: lifeFlag
      } = action
      const stats = { ...state.stats }
      if (statDeltas) {
        for (const [k, v] of Object.entries(statDeltas)) {
          stats[k] = Math.max(0, (stats[k] || 0) + v)
        }
      }
      const newCash   = typeof cashDelta   === 'number' ? state.cash   + cashDelta   : state.cash
      const newEnergy = typeof energyDelta === 'number'
        ? Math.max(0, Math.min(100, state.energy + energyDelta))
        : state.energy
      const newWellbeing = typeof wellbeingDelta === 'number' && wellbeingDelta !== 0
        ? clamp(Math.round((state.wellbeing ?? 60) + wellbeingDelta), 0, 100)
        : state.wellbeing
      const newCareerSat = typeof careerSatDelta === 'number' && careerSatDelta !== 0
        ? clamp(Math.round((state.careerSatisfaction ?? 50) + careerSatDelta), 0, 100)
        : state.careerSatisfaction
      const newReputation = typeof reputationDelta === 'number' && reputationDelta !== 0
        ? Math.max(-20, Math.min(20, (state.reputation ?? 0) + reputationDelta))
        : (state.reputation ?? 0)
      let charRels = state.characterRelationships
      if (relationshipDeltas && typeof relationshipDeltas === 'object') {
        charRels = { ...(state.characterRelationships || {}) }
        for (const [charId, d] of Object.entries(relationshipDeltas)) {
          if (typeof d !== 'number') continue
          charRels[charId] = clamp((charRels[charId] || 0) + d, -10, 10)
        }
      }
      const journal = note
        ? [...state.journal, { day: state.dayIndex, kind: lifeFlag ? 'life_event' : 'career_event', text: note }]
        : state.journal
      // Recent regular event tracking (keep last 12)
      const recentCareerEventIds = lifeFlag
        ? (state.recentCareerEventIds || [])
        : [...(state.recentCareerEventIds || []).slice(-11), eventId].filter(Boolean)
      // Life events — mark fired and stamp the cooldown
      const firedLifeEventIds = lifeFlag && eventId
        ? Array.from(new Set([...(state.firedLifeEventIds || []), eventId]))
        : (state.firedLifeEventIds || [])
      const lastLifeEventDay = lifeFlag ? state.dayIndex : (state.lastLifeEventDay || 0)
      // Sabbatical trigger from a life-event choice
      const sabbatical = triggerSabbatical && !state.sabbatical
        ? { startDay: state.dayIndex, wellbeingBonus: 12, focusBonus: 12 }
        : state.sabbatical
      const firmStatus = firmCollapse ? 'collapsed' : state.firmStatus
      const firmChangePending = forceFirmChange ? { fromDay: state.dayIndex, reason: eventId } : state.firmChangePending
      return {
        ...state, stats, cash: newCash, energy: newEnergy,
        wellbeing: newWellbeing, careerSatisfaction: newCareerSat,
        reputation: newReputation, characterRelationships: charRels,
        journal, recentCareerEventIds, firedLifeEventIds, lastLifeEventDay,
        sabbatical, firmStatus, firmChangePending
      }
    }

    // F7: Legacy mode — coach the junior trader
    case 'COACH_JUNIOR': {
      if ((state.energy ?? 0) < 10) return state
      const jt = state.juniorTrader
      if (!jt) return state
      const alreadyCoached = (state.juniorCoachDays || []).includes(state.dayIndex)
      if (alreadyCoached) return state
      return {
        ...state,
        energy: state.energy - 10,
        juniorTrader: { ...jt, rating: Math.min(100, jt.rating + 2) },
        juniorCoachDays: [...(state.juniorCoachDays || []), state.dayIndex]
      }
    }

    case 'TOUCH':
      return { ...state, lastPlayed: Date.now() }

    // Block 9: New reducers
    case 'PARTIAL_CLOSE_POSITION': {
      // action: { id, fraction } — fraction = 0.25 | 0.5 | 0.75
      const pos = state.positions.find(p => p.id === action.id)
      if (!pos || pos.type !== 'standard' && !pos.commodityId) return state
      const fraction = action.fraction || 0.5
      const exitPrice = state.prices[pos.commodityId]
      if (!exitPrice) return state
      const move = (exitPrice - pos.entryPrice) / pos.entryPrice
      const partialNotional = pos.notional * fraction
      const pnl = move * partialNotional * (pos.direction === 'long' ? 1 : -1)
      const remainingPos = { ...pos, notional: pos.notional * (1 - fraction), qty: pos.qty * (1 - fraction) }
      const partialClosed = { ...pos, notional: partialNotional, exitPrice, exitDay: state.dayIndex, pnl, partial: true }
      const newCash = state.cash + pnl
      const journal = [...state.journal, { day: state.dayIndex, kind: 'close', text: `Partial close (${Math.round(fraction*100)}%) ${pos.commodityId} ${pos.direction} — P&L $${pnl.toFixed(0)}` }]
      const tradeFlash = {
        id: `flash-${Date.now()}`,
        commodityId: pos.commodityId,
        direction: pos.direction,
        pnl,
        move: move * fraction,
        brokeBest: null,
        day: state.dayIndex,
        narrative: pnl > 0 ? `Taking ${Math.round(fraction*100)}% off the table. The rest runs.` : `Cutting ${Math.round(fraction*100)}% of the position. Managing the damage.`,
        isCareerDefining: false,
      }
      return withMissionAutoCheck({ ...state, cash: newCash, positions: state.positions.map(p => p.id === action.id ? remainingPos : p), closedTrades: [...state.closedTrades, partialClosed], journal, tradeFlash }, action)
    }

    case 'ADD_PRICE_ALERT': {
      const { commodity, targetPrice, direction, setDay } = action
      if ((state.priceAlerts || []).length >= 5) return state
      const alert = { id: `alert-${Date.now()}`, commodity, targetPrice, direction, setDay, triggered: false }
      return { ...state, priceAlerts: [...(state.priceAlerts || []), alert] }
    }

    case 'REMOVE_PRICE_ALERT':
      return { ...state, priceAlerts: (state.priceAlerts || []).filter(a => a.id !== action.id) }

    case 'SUBMIT_RESEARCH_NOTE': {
      const { commodity, text, weekIndex, priceAtSubmit, dayIndex } = action
      const existing = (state.researchNotes || []).find(n => n.weekIndex === weekIndex)
      if (existing) return state
      const entry = { commodity, text, weekIndex, submittedDay: dayIndex, priceAtSubmit, scoredDay: null, correct: null, actual: null }
      return { ...state, researchNotes: [...(state.researchNotes || []), entry].slice(-20) }
    }

    case 'DISMISS_COHORT_REVIEW': {
      // Generate transfer offers when the cohort review dismisses, so the
      // player sees fresh offers periodically without ticking every day.
      let pendingTransferOffers = state.pendingTransferOffers || []
      try {
        if (canReceiveTransferOffers(state)) {
          pendingTransferOffers = generateTransferOffers(state)
        }
      } catch {}
      return { ...state, pendingCohortReview: null, pendingTransferOffers }
    }
    case 'ACCEPT_TRANSFER': {
      const offer = (state.pendingTransferOffers || []).find(o => o.id === action.offerId)
      if (!offer) return state
      return applyTransfer(state, offer)
    }
    case 'DECLINE_TRANSFER': {
      return {
        ...state,
        pendingTransferOffers: (state.pendingTransferOffers || []).filter(o => o.id !== action.offerId),
      }
    }
    case 'DISMISS_MANAGE_OUT': {
      // If severity was 'fired', actually demote / strip the player to a smaller-firm
      // entry-level role. v1 implementation: drop one rank, transfer to a Tier-3 firm.
      const sev = state.pendingManageOut?.severity
      if (sev === 'fired') {
        const order = ['intern','graduate','analyst','junior','trader','senior','vp','partner']
        const idx = order.indexOf(state.rank || 'intern')
        const lowerRank = order[Math.max(0, idx - 1)]
        return {
          ...state,
          rank: lowerRank,
          pendingManageOut: null,
          cohortQuartersAtBottom: 0,
          cohortQuartersInBand: 0,
          careerCohort: null,         // re-init at new rank
          lastPromotionDay: state.dayIndex || 0,
          careerTimeline: [
            ...(state.careerTimeline || []),
            { day: state.dayIndex, kind: 'manage_out', text: `Managed out. Started over at ${lowerRank}.` },
          ],
        }
      }
      return { ...state, pendingManageOut: null }
    }
    case 'DISMISS_PARTNER_RETIREMENT': {
      return { ...state, pendingPartnerRetirement: null }
    }
    case 'ADVANCE_LP_ARC': {
      // payload: { lpId, nextStage, sentimentDelta }
      const { lpId, nextStage, sentimentDelta } = action
      return advanceLpArc(state, lpId, nextStage, sentimentDelta || 0)
    }
    case 'DECLINE_FOUNDER_OFFER': {
      return { ...state, founderOfferDeclinedAt: state.dayIndex }
    }
    case 'START_CROSS_TRAINING': {
      const existing = state.crossTrained || []
      if (existing.some(c => c.commodityId === action.commodityId)) return state
      return {
        ...state,
        crossTrained: [
          ...existing,
          { commodityId: action.commodityId, startedDay: state.dayIndex || 0 },
        ],
      }
    }
    case 'DISMISS_QUARTERLY_REVIEW': {
      const { bookSizeChange } = action
      const newBookSize = bookSizeChange < 0
        ? Math.max(5000, Math.round((state.bookSize || 10000) * (1 + bookSizeChange)))
        : bookSizeChange > 0
          ? Math.round((state.bookSize || 10000) * (1 + bookSizeChange))
          : state.bookSize
      return { ...state, quarterlyReview: null, lastQuarterlyReviewDay: state.dayIndex, bookSize: newBookSize }
    }

    case 'START_RETIREMENT_COUNTDOWN': {
      const { startDay, endDay, totalDays } = action
      return { ...state, retirementCountdown: { startDay, endDay, totalDays } }
    }

    case 'ACCEPT_INSIDER': {
      // Accept MNPI — gain edge, raise compliance flag
      const offer = state.insiderOfferPending
      if (!offer) return state
      const flags = { ...state.flags, complianceWarning: (state.flags?.complianceWarning || 0) + 2 }
      // Seed a favourable variable hint
      const intelHints = [...(state.intelHints || []), { day: state.dayIndex, commodity: offer.commodity, direction: offer.direction, source: 'insider', confidence: 'high' }]
      const journal = [...state.journal, { day: state.dayIndex, kind: 'insider', text: `Accepted insider tip on ${offer.commodity}. Compliance risk elevated.` }]
      // Roguelite: Compliance Watch modifier — any compliance flag = career end.
      const cwActive = (state.runState?.modifierIds || []).includes('compliance_watch')
      const runState = (cwActive && state.runState && !state.runState.runEnded)
        ? { ...state.runState, runEnded: Date.now(), runEndReason: 'fired' }
        : state.runState
      const runEnded = cwActive ? true : state.runEnded
      return { ...state, insiderOfferPending: null, flags, intelHints, journal, runState, runEnded }
    }

    case 'DECLINE_INSIDER': {
      const stats = { ...state.stats, decision: (state.stats.decision || 0) + 2 }
      const mdRel = { ...state.flags.mdRel, [state.cityId]: (state.flags.mdRel?.[state.cityId] || 0) + 1 }
      const flags = { ...state.flags, mdRel }
      const journal = [...state.journal, { day: state.dayIndex, kind: 'insider', text: `Declined insider information. Decision +2, MD relationship improved.` }]
      return { ...state, insiderOfferPending: null, stats, flags, journal }
    }

    case 'CLEAR_DESK_REACTION':
      return { ...state, deskReaction: null }

    // Block 8: Trading rules
    case 'ADD_TRADING_RULE': {
      if ((state.tradingRules || []).length >= 3) return state
      const rule = { id: `rule-${Date.now()}`, text: action.text, category: action.category, createdDay: action.dayIndex }
      return { ...state, tradingRules: [...(state.tradingRules || []), rule] }
    }
    case 'DELETE_TRADING_RULE':
      return { ...state, tradingRules: (state.tradingRules || []).filter(r => r.id !== action.id) }

    case 'LOG_RULE_VIOLATION': {
      const entry = { ruleId: action.ruleId, dayIndex: state.dayIndex, text: action.text }
      const stats = { ...state.stats, decision: Math.max(0, (state.stats.decision || 0) - 1) }
      return { ...state, ruleViolations: [...(state.ruleViolations || []).slice(-50), entry], ruleStreak: 0, stats }
    }

    // Block 8: Crisis playbook actions
    case 'CRISIS_REDUCE_BOOK': {
      // Close half of all positions at market
      const toClose = (state.positions || []).filter(p => p.commodityId).slice(0, Math.ceil(state.positions.length / 2))
      let newCash = state.cash
      const closedTrades = [...state.closedTrades]
      const remaining = state.positions.filter(p => !toClose.find(c => c.id === p.id))
      for (const pos of toClose) {
        const price = state.prices[pos.commodityId] || pos.entryPrice
        const move = (price - pos.entryPrice) / pos.entryPrice
        const pnl = move * pos.notional * (pos.direction === 'long' ? 1 : -1)
        newCash += pnl
        closedTrades.push({ ...pos, exitPrice: price, exitDay: state.dayIndex, pnl })
      }
      const journal = [...state.journal, { day: state.dayIndex, kind: 'crisis', text: 'Crisis playbook: reduced book by 50%.' }]
      return { ...state, cash: newCash, positions: remaining, closedTrades, journal }
    }

    case 'CRISIS_HEDGE': {
      const stats = { ...state.stats, risk: Math.min(100, (state.stats.risk || 65) + 3) }
      const journal = [...state.journal, { day: state.dayIndex, kind: 'crisis', text: 'Crisis playbook: hedges added. Risk discipline +3.' }]
      return { ...state, stats, journal, energy: Math.max(0, state.energy - 10) }
    }

    case 'CRISIS_ADD': {
      const flags = { ...state.flags, mdRel: { ...state.flags.mdRel, [state.cityId]: (state.flags.mdRel?.[state.cityId] || 0) - 1 } }
      const journal = [...state.journal, { day: state.dayIndex, kind: 'crisis', text: 'Crisis playbook: adding to book on conviction. MD watching closely.' }]
      return { ...state, flags, journal }
    }

    // ---- Missing 9 reducers ----

    case 'COLLECT_YEAR_END_BONUS': {
      if (!state.yearEndBonus) return state
      const bonusCash = state.cash + state.yearEndBonus.bonusAmount
      const journal = [...state.journal, {
        day: state.dayIndex, kind: 'bonus',
        text: `Year-end bonus collected: ${fmtMoneyAbs(state.yearEndBonus.bonusAmount)} (${state.yearEndBonus.grade})`
      }]
      const careerTimeline = [...(state.careerTimeline || []), {
        day: state.dayIndex, kind: 'bonus',
        text: `Year ${state.yearEndBonus.yearNumber} bonus: ${fmtMoneyAbs(state.yearEndBonus.bonusAmount)} — ${state.yearEndBonus.grade}`
      }]
      return { ...state, cash: bonusCash, yearEndBonus: null, journal, careerTimeline }
    }

    case 'ACCEPT_COLLEAGUE_IDEA': {
      if (!state.colleagueIdea) return state
      const idea = state.colleagueIdea
      const equity = state.cash + currentPnL(state)
      const notional = equity * (idea.sizePct / 100)
      const entryPrice = state.prices[idea.commodity]
      if (!entryPrice) return { ...state, colleagueIdea: null }
      const pos = {
        id: `pos-colleague-${Date.now()}`,
        commodityId: idea.commodity,
        direction: idea.direction,
        sizePct: idea.sizePct,
        leverage: 1,
        entryPrice,
        qty: notional / entryPrice,
        notional,
        reasoning: `Colleague idea from ${idea.charName}: ${idea.reasoning}`,
        openedDay: state.dayIndex,
        recordedVars: { ...state.variables },
        stopLoss: null, takeProfit: null, thesis: null,
      }
      const journal = [...state.journal, {
        day: state.dayIndex, kind: 'open',
        text: `Copied ${idea.charName}'s idea: ${idea.direction} ${idea.commodity} ${idea.sizePct}% @ ${entryPrice.toFixed(2)}`
      }]
      return { ...state, positions: [...state.positions, pos], journal, colleagueIdea: null, lastTradeDay: state.dayIndex }
    }

    case 'DISMISS_COLLEAGUE_IDEA':
      return { ...state, colleagueIdea: null }

    case 'JOIN_SYNDICATE': {
      if (!state.syndicateTrade) return state
      const syn = state.syndicateTrade
      const equity = state.cash + currentPnL(state)
      const notional = equity * (syn.yourContribution / 100)
      const entryPrice = state.prices[syn.commodity]
      if (!entryPrice) return { ...state, syndicateTrade: { ...syn, joined: true } }
      const pos = {
        id: `pos-syndicate-${Date.now()}`,
        commodityId: syn.commodity,
        direction: syn.direction,
        sizePct: syn.yourContribution,
        leverage: 1,
        entryPrice,
        qty: notional / entryPrice,
        notional,
        reasoning: `Desk syndicate (${syn.proposedBy}): ${syn.reasoning}`,
        openedDay: state.dayIndex,
        recordedVars: { ...state.variables },
        stopLoss: null, takeProfit: null, thesis: null,
      }
      const journal = [...state.journal, {
        day: state.dayIndex, kind: 'open',
        text: `Joined desk syndicate: ${syn.direction} ${syn.commodity} ${syn.yourContribution}% @ ${entryPrice.toFixed(2)}`
      }]
      return { ...state, positions: [...state.positions, pos], journal, syndicateTrade: { ...syn, joined: true }, lastTradeDay: state.dayIndex }
    }

    case 'LEAVE_SYNDICATE':
      return { ...state, syndicateTrade: state.syndicateTrade ? { ...state.syndicateTrade, joined: false } : null }

    case 'DISMISS_SYNDICATE':
      return { ...state, syndicateTrade: null }

    case 'ACCEPT_PORTFOLIO_MANDATE': {
      const equity = state.cash + currentPnL(state)
      const mandate = {
        clientName: action.clientName || 'Thornfield Capital',
        targetReturnPct: action.targetReturnPct || 0.15,
        maxDrawdownPct: action.maxDrawdownPct || 0.08,
        deadline: state.dayIndex + (action.durationDays || 90),
        startEquity: equity,
        startDay: state.dayIndex,
        status: 'active',
      }
      return { ...state, portfolioMandate: mandate }
    }

    case 'DISMISS_PORTFOLIO_MANDATE':
      return { ...state, portfolioMandate: null }

    // ---- Block 13 reducers ----

    case 'SET_CHALLENGE_MODE':
      return { ...state, challengeMode: !!action.enabled }

    case 'DISMISS_CHALLENGE_FAILED':
      return { ...state, challengeFailed: false }

    case 'ADVANCE_CITY_ARC': {
      if (!state.activeCityArc) return state
      const updated = applyCityArcChoice(state.activeCityArc, action.choiceId)
      let stats = { ...state.stats }
      if (updated.statDelta) for (const [k, v] of Object.entries(updated.statDelta)) stats[k] = Math.max(0, (stats[k] || 0) + v)
      const flags = { ...state.flags }
      if (updated.mdRelDelta) flags.mdRel = { ...flags.mdRel, [state.cityId]: (flags.mdRel?.[state.cityId] || 0) + updated.mdRelDelta }
      let completedCityArcs = state.completedCityArcs || []
      if (updated.resolved) completedCityArcs = [...completedCityArcs, updated.id]
      const journal = [...state.journal, { day: state.dayIndex, kind: 'arc', text: `City arc "${updated.title}" — choice made: ${action.choiceId}` }]
      const careerTimeline = updated.resolved ? [...(state.careerTimeline || []), { day: state.dayIndex, kind: 'city_arc', text: `Completed: ${updated.title}` }] : state.careerTimeline
      return { ...state, activeCityArc: updated, completedCityArcs, stats, flags, journal, careerTimeline }
    }

    case 'SCALE_POSITION': {
      // Add to an existing position (pyramid/scale-in)
      const pos = state.positions.find(p => p.id === action.id)
      if (!pos || pos.type !== 'standard') return state
      const scaleFraction = action.fraction || 0.5  // fraction of original size to add
      const curPrice = state.prices[pos.commodityId]
      if (!curPrice) return state
      const addNotional = pos.notional * scaleFraction
      const equity = state.cash + currentPnL(state)
      if (addNotional > equity * 0.30) return state  // safety cap: no more than 30% of book per scale
      const totalNotional = pos.notional + addNotional
      // Weighted average entry price
      const avgEntry = (pos.entryPrice * pos.notional + curPrice * addNotional) / totalNotional
      const updated = { ...pos, notional: totalNotional, entryPrice: avgEntry, scaledIn: true, lastScaleDay: state.dayIndex }
      const journal = [...state.journal, { day: state.dayIndex, kind: 'scale', text: `Scaled into ${pos.direction} ${pos.commodityId} +${Math.round(scaleFraction*100)}% @ ${curPrice.toFixed(2)} (avg entry: ${avgEntry.toFixed(2)})` }]
      return { ...state, positions: state.positions.map(p => p.id === action.id ? updated : p), journal }
    }

    case 'HIRE_ANALYST': {
      if ((state.juniorAnalysts || []).length >= 2) return state
      if (!['senior','vp','partner'].includes(state.rank)) return state
      const NAMES = ['Daria Volkov', 'Kwame Asante', 'Nina Berglund', 'Yusuf Adeyemi', 'Chloe Martineau', 'Takeshi Mori']
      const rng = mulberry32((state.seed + state.dayIndex * 521 + (state.juniorAnalysts || []).length) >>> 0)
      const name = NAMES[Math.floor(rng() * NAMES.length)]
      const skill = Math.round(45 + rng() * 40)
      const analyst = { id: `analyst_${state.dayIndex}`, name, skill, hireDay: state.dayIndex, currentTask: null }
      const journal = [...state.journal, { day: state.dayIndex, text: `Hired junior analyst: ${name}` }]
      const careerTimeline = [...(state.careerTimeline || []), { day: state.dayIndex, kind: 'hire', text: `Hired ${name} as junior analyst` }]
      return { ...state, juniorAnalysts: [...(state.juniorAnalysts || []), analyst], journal, careerTimeline }
    }

    case 'ASSIGN_ANALYST_TASK': {
      const { analystId, taskType, commodity } = action
      const DURATIONS = { research: 3, model: 5, monitor: 2 }
      const duration = DURATIONS[taskType] || 3
      const task = { id: `task_${state.dayIndex}`, type: taskType, commodity: commodity || 'CRUDE', assignedDay: state.dayIndex, completesDay: state.dayIndex + duration, completed: false }
      return { ...state, juniorAnalysts: (state.juniorAnalysts || []).map(a => a.id === analystId ? { ...a, currentTask: task } : a) }
    }

    case 'COLLECT_ANALYST_INSIGHT': {
      const analyst = (state.juniorAnalysts || []).find(a => a.id === action.analystId)
      if (!analyst?.currentTask?.completed) return state
      const bonus = analyst.currentTask.type === 'model' ? { knowledge: 3 } : analyst.currentTask.type === 'research' ? { knowledge: 2 } : { risk: 1 }
      const stats = { ...state.stats }
      for (const [k, v] of Object.entries(bonus)) stats[k] = Math.min(100, (stats[k] || 0) + v)
      const intel = { day: state.dayIndex, key: analyst.currentTask.commodity, hint: `${analyst.name} completed ${analyst.currentTask.type} on ${analyst.currentTask.commodity}. +${JSON.stringify(bonus)}` }
      const intelHints = [...(state.intelHints || []).slice(-4), intel]
      const journal = [...state.journal, { day: state.dayIndex, text: `Collected ${analyst.currentTask.type} insight from ${analyst.name} on ${analyst.currentTask.commodity}` }]
      return { ...state, stats, intelHints, journal, juniorAnalysts: (state.juniorAnalysts || []).map(a => a.id === action.analystId ? { ...a, currentTask: null } : a) }
    }

    case 'ACCEPT_CLIENT_PORTFOLIO': {
      if (!state.pendingClientPortfolio) return state
      const portfolio = state.pendingClientPortfolio
      const journal = [...state.journal, { day: state.dayIndex, text: `Accepted client mandate: ${portfolio.clientName}` }]
      const careerTimeline = [...(state.careerTimeline || []), { day: state.dayIndex, kind: 'mandate', text: `New mandate: ${portfolio.clientName}` }]
      return { ...state, clientPortfolios: [...(state.clientPortfolios || []), portfolio], pendingClientPortfolio: null, journal, careerTimeline }
    }

    case 'DISMISS_PENDING_PORTFOLIO':
      return { ...state, pendingClientPortfolio: null }

    case 'ABANDON_CLIENT_PORTFOLIO': {
      const updated = (state.clientPortfolios || []).map(p => p.id === action.id ? { ...p, status: 'expired' } : p)
      return { ...state, clientPortfolios: updated }
    }

    // ---- Block 12 reducers ----

    case 'GEOPOLITICAL_POSITION': {
      const crisis = action.crisis
      if (!crisis) return state
      const stance = action.stance  // 'long' | 'short'
      const commodityId = crisis.commodity
      const entryPrice = state.prices[commodityId]
      if (!entryPrice) return { ...state, geopoliticalCrisis: null }
      const equity = state.cash + currentPnL(state)
      const notional = equity * 0.05  // fixed 5% allocation
      const pos = {
        id: `geo-${crisis.id}-${state.dayIndex}`,
        commodityId,
        direction: stance,
        entryPrice,
        sizePct: 5,
        leverage: 1,
        notional,
        reasoning: `Geopolitical: ${crisis.headline}`,
        openedDay: state.dayIndex,
        type: 'standard',
      }
      const completedGeopoliticalCrises = [...(state.completedGeopoliticalCrises || []), crisis.id]
      const journal = [...state.journal, { day: state.dayIndex, text: `Positioned ${stance.toUpperCase()} ${commodityId} on geopolitical event: ${crisis.headline}` }]
      return { ...state, positions: [...state.positions, pos], geopoliticalCrisis: null, completedGeopoliticalCrises, journal }
    }

    case 'DISMISS_GEOPOLITICAL_CRISIS': {
      const completedGeopoliticalCrises = [...(state.completedGeopoliticalCrises || []), state.geopoliticalCrisis?.id].filter(Boolean)
      return { ...state, geopoliticalCrisis: null, completedGeopoliticalCrises }
    }

    case 'ATTEND_DESK_CULTURE_EVENT': {
      const ev = state.deskCultureEvent
      if (!ev) return state
      let stats = { ...state.stats }
      let flags = { ...state.flags }
      let energy = state.energy
      let careerSatisfaction = state.careerSatisfaction ?? 50
      let socialCapital = state.socialCapital ?? 50
      if (ev.cost?.energy) energy = Math.max(0, energy + ev.cost.energy)
      if (ev.reward?.decision) stats = { ...stats, decision: Math.min(100, (stats.decision || 0) + ev.reward.decision) }
      if (ev.reward?.knowledge) stats = { ...stats, knowledge: Math.min(100, (stats.knowledge || 0) + ev.reward.knowledge) }
      if (ev.reward?.mdRel) flags = { ...flags, mdRel: { ...flags.mdRel, [state.cityId]: (flags.mdRel?.[state.cityId] || 0) + ev.reward.mdRel } }
      if (ev.reward?.social) socialCapital = Math.min(95, socialCapital + ev.reward.social)
      const journal = [...state.journal, { day: state.dayIndex, text: `Attended desk culture event: ${ev.title}` }]
      const careerTimeline = [...(state.careerTimeline || []), { day: state.dayIndex, kind: 'culture', text: ev.title }]
      return { ...state, deskCultureEvent: null, energy, stats, flags, socialCapital, careerSatisfaction, journal, careerTimeline }
    }

    case 'DISMISS_DESK_CULTURE_EVENT':
      return { ...state, deskCultureEvent: null }

    case 'DISMISS_ANNUAL_REPORT': {
      const journal = [...state.journal, { day: state.dayIndex, text: `Year ${state.annualReport?.yearNumber} closed. A new chapter begins.` }]
      const careerTimeline = [...(state.careerTimeline || []), { day: state.dayIndex, kind: 'annual', text: `Year ${state.annualReport?.yearNumber} Annual Review complete` }]
      return { ...state, annualReport: null, journal, careerTimeline }
    }

    case 'TOGGLE_TRADE_BUILDER':
      return { ...state, showTradeBuilder: !state.showTradeBuilder }

    // ---- Block 10 reducers ----

    case 'DISMISS_REGIME_TRANSITION':
      return { ...state, pendingRegimeTransition: null }

    case 'TOGGLE_TIMER_CHALLENGE':
      return { ...state, timerChallengeMode: !state.timerChallengeMode }

    case 'ADVANCE_NPC_STORY': {
      if (!state.activeNPCStory) return state
      const updated = applyNPCChoice(state.activeNPCStory, action.choiceId)
      // Apply stat deltas from the choice
      let stats = { ...state.stats }
      if (updated.statDelta) {
        for (const [k, v] of Object.entries(updated.statDelta)) stats[k] = Math.max(0, (stats[k] || 0) + v)
      }
      // Apply MD relationship delta
      const flags = { ...state.flags }
      if (updated.mdRelDelta) {
        flags.mdRel = { ...flags.mdRel, [state.cityId]: (flags.mdRel?.[state.cityId] || 0) + updated.mdRelDelta }
      }
      const completedNPCStories = updated.resolved
        ? [...(state.completedNPCStories || []), state.activeNPCStory.id]
        : (state.completedNPCStories || [])
      const careerTimeline = updated.resolved
        ? [...(state.careerTimeline || []), { day: state.dayIndex, kind: 'npc_story', text: `Resolved: "${state.activeNPCStory.title}" arc with ${state.activeNPCStory.npcName}` }]
        : state.careerTimeline
      return { ...state, activeNPCStory: updated, stats, flags, completedNPCStories, careerTimeline }
    }

    case 'ACCEPT_LEGACY_TRADE': {
      if (!state.legacyTradeOffer) return state
      const entryPrice = state.prices[state.legacyTradeOffer.commodity]
      return { ...state, legacyTradeOffer: { ...state.legacyTradeOffer, accepted: true, entryPrice } }
    }

    case 'DECLINE_LEGACY_TRADE': {
      const timeline = [...(state.careerTimeline || []), { day: state.dayIndex, kind: 'legacy_trade', text: `Declined the legacy trade: "${state.legacyTradeOffer?.tradeName}"` }]
      return { ...state, legacyTradeOffer: null, careerTimeline: timeline }
    }

    case 'DISMISS_LEGACY_TRADE_RESULT': {
      const result = state.legacyTradeResult
      const timeline = [...(state.careerTimeline || []), {
        day: state.dayIndex, kind: 'legacy_trade',
        text: `Legacy trade "${result?.tradeName}": ${result?.won ? 'Won' : 'Lost'} — Legacy Score ${result?.legacyScore ?? '?'}`
      }]
      return { ...state, legacyTradeResult: null, careerTimeline: timeline }
    }

    case 'COMPLETE_FIRM_MISSION': {
      if ((state.completedFirmMissions || []).includes(action.missionId)) return state
      const completedFirmMissions = [...(state.completedFirmMissions || []), action.missionId]
      let stats = { ...state.stats }
      if (action.stat && action.amount) stats[action.stat] = (stats[action.stat] || 0) + action.amount
      const journal = [...state.journal, { day: state.dayIndex, kind: 'mission', text: `Firm mission complete: ${action.missionText || action.missionId}` }]
      return { ...state, completedFirmMissions, stats, journal }
    }

    case 'SET_DIFFICULTY':
      return { ...state, difficultyMode: action.mode }
    case 'ADVANCE_TUTORIAL_DAY':
      return { ...state, tutorialProgress: { ...state.tutorialProgress, day: (state.tutorialProgress?.day || 1) + 1, completedDays: [...(state.tutorialProgress?.completedDays || []), state.tutorialProgress?.day || 1] } }
    case 'DISMISS_TUTORIAL':
      return { ...state, tutorialProgress: { ...(state.tutorialProgress || {}), dismissed: true } }
    case 'SET_WEEKLY_FOCUS':
      return { ...state, weeklyFocus: action.focus }
    case 'CLEAR_WEEKLY_FOCUS':
      return { ...state, weeklyFocus: null }
    case 'LOG_MD_CONVERSATION':
      return { ...state, mdConversationLog: [...(state.mdConversationLog || []).slice(-9), action.entry] }
    case 'MARK_FIRST_TRADE_DONE':
      return { ...state, firstTradeDone: true }
    case 'LOG_MARKET_QUESTION':
      return { ...state, marketQuestionLog: [...(state.marketQuestionLog || []).slice(-29), action.entry] }
    case 'MARK_PWA_PROMPT_SHOWN':
      return { ...state, pwaPromptShown: true }
    case 'SET_DAY_CLOSE_DATA':
      return { ...state, dayCloseData: action.data }

    case 'UPDATE_STREAK': {
      const result = action.result // 'win' | 'loss' | 'flat'
      const prev = state.streakData || { current: 0, longest: 0, lastResult: null }
      let current = result === prev.lastResult ? prev.current + 1 : 1
      if (result === 'flat') current = 0
      return {
        ...state,
        streakData: {
          current,
          longest: Math.max(current, prev.longest || 0),
          lastResult: result
        }
      }
    }
    case 'UPDATE_COMMODITY_MASTERY': {
      const prev = state.commodityMastery || {}
      const cur = Math.min(100, (prev[action.commodityId] || 0) + (action.amount || 1))
      return { ...state, commodityMastery: { ...prev, [action.commodityId]: cur } }
    }
    case 'SET_LAST_QUIZ_WEEK':
      return { ...state, lastQuizWeek: action.week }

    case 'MARK_REGIME_SEEN':
      return { ...state, seenRegimeIds: [...(state.seenRegimeIds || []), action.regimeId] }

    case 'SET_MISSION':
      return { ...state, currentMission: action.mission }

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

    case 'COMPLETE_MISSION': {
      const mission = state.currentMission
      if (!mission || mission.completed) return state
      // Streak: increment if last completion was yesterday's day, reset if older.
      const today = state.dayIndex
      const last = state.lastMissionDay
      const prevStreak = state.missionStreak || 0
      let newStreak
      if (last == null) newStreak = 1
      else if (today === last) newStreak = prevStreak || 1
      else if (today === last + 1) newStreak = prevStreak + 1
      else newStreak = 1
      return {
        ...state,
        currentMission: { ...mission, completed: true },
        completedMissions: [...(state.completedMissions || []), { id: mission.id, day: today }],
        missionStreak: newStreak,
        bestMissionStreak: Math.max(state.bestMissionStreak || 0, newStreak),
        lastMissionDay: today,
      }
    }

    case 'BANKRUPT': {
      // Roguelite: bankruptcy ends the run.
      const runState = state.runState && !state.runState.runEnded
        ? { ...state.runState, runEnded: Date.now(), runEndReason: 'bankrupt' }
        : state.runState
      return {
        ...state,
        bankrupt: true,
        positions: [],  // force close all positions
        equity: Math.max(100, state.cash),  // floor at $100 so they can still trade
        cash: Math.max(100, state.cash),
        runState,
        runEnded: true,
      }
    }

    case 'SET_NEAR_BANKRUPTCY':
      return { ...state, nearBankruptcy: action.value }

    case 'START_COMEBACK_ARC': {
      // Career bible Feature 24 — Bankruptcy as story, not fail state.
      // Player chose to play through the bankruptcy as a 30-day comeback
      // arc with a specific structured path. Path determines how the rebuild
      // looks (junior intern reset / industry pivot / hostile takeover bid).
      const path = action.path  // 'junior' | 'industry' | 'takeover'
      const PATH_CONFIG = {
        junior: { startCash: 25000, days: 30, label: 'Rebuild as junior' },
        industry: { startCash: 10000, days: 30, label: 'Leave the desk' },
        takeover: { startCash: 50000, days: 30, label: 'Hostile takeover' },
      }
      const cfg = PATH_CONFIG[path] || PATH_CONFIG.junior
      return {
        ...state,
        bankrupt: false,  // un-flag so they can play
        comebackArc: {
          path,
          label: cfg.label,
          startDay: state.dayIndex,
          targetDay: state.dayIndex + cfg.days,
          targetEquity: state.initialCash || 50000,
          startEquity: cfg.startCash,
        },
        cash: cfg.startCash,
        equity: cfg.startCash,
        positions: [],
        runEnded: false,
        runState: state.runState && state.runState.runEnded
          ? { ...state.runState, runEnded: null, runEndReason: null }
          : state.runState,
      }
    }

    case 'END_COMEBACK_ARC':
      return { ...state, comebackArc: null }

    case 'START_STORYLINE': {
      const { storylineId, commodityId, startDay } = action
      return {
        ...state,
        activeStorylines: [
          ...(state.activeStorylines || []),
          { id: storylineId, commodityId, startDay, resolved: false, outcome: null }
        ]
      }
    }

    case 'RESOLVE_STORYLINE': {
      const { storylineId, outcome } = action
      return {
        ...state,
        activeStorylines: (state.activeStorylines || []).map(s =>
          s.id === storylineId ? { ...s, resolved: true, outcome } : s
        ),
        seenStorylineIds: [...(state.seenStorylineIds || []), storylineId]
      }
    }

    case 'SET_MARCUS_WEBB_ID': {
      return { ...state, marcusWebbId: action.id }
    }

    case 'SET_FEATURE_INTRO_SEEN': {
      const already = state.seenFeatureIntros || []
      if (already.includes(action.feature)) return state
      return { ...state, seenFeatureIntros: [...already, action.feature] }
    }

    // ---- Roguelite run lifecycle ----
    case 'END_RUN': {
      // Idempotent: if already ended, no-op.
      if (state?.runState?.runEnded) return state
      const reason = action.reason || 'quit'
      const runState = {
        ...(state.runState || {}),
        runEnded: Date.now(),
        runEndReason: reason
      }
      return { ...state, runState, runEnded: true }
    }

    case 'START_NEW_RUN': {
      // Build a fresh career via newCareerWithSeed, preserving slot.
      const cfg = action.config || {}
      const fresh = newCareerWithSeed({
        name: cfg.name || state.name || 'Trader',
        university: cfg.university || state.university || 'LSE',
        identity: cfg.identity || state.identity || 'disciplined',
        slot: state.slot,
        negotiated: false,
        seedId: cfg.seedId || 'baseline',
        archetypeId: cfg.archetypeId,
        modifierIds: cfg.modifierIds || [],
        cityId: cfg.cityId,
        startingBonusIds: cfg.startingBonusIds || []
      })
      return fresh
    }

    case 'APPLY_RUN_MODIFIER_HOOK': {
      // Diagnostic / extension point — currently a no-op pass-through.
      return state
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

// A held desk-review gamble resolves against the real market three days on:
// the position recovers → the MD raises your book and pays a bonus; it blows
// through → you're put on watch and your book is cut for ten days. An expiring
// watch restores the book. Returns a partial state patch (empty on a quiet day).
function resolveDeskReview(state) {
  const patch = {}
  const dayIndex = state.dayIndex

  if (state.deskWatch && dayIndex >= state.deskWatch.untilDay) {
    patch.bookSize = Math.max(state.bookSize || 0, state.deskWatch.bookBefore || state.bookSize || 0)
    patch.deskWatch = null
    patch.journal = [...state.journal, { day: dayIndex, kind: 'deskReview', text: 'Ten days served; full book back, and nothing more said about it.' }]
  }

  const pr = state.pendingDeskReview
  if (pr && dayIndex >= pr.resolveDay && pr.refPrice) {
    const cur = state.prices?.[pr.commodityId]
    if (cur) {
      let bookSize = patch.bookSize ?? state.bookSize
      let cash = state.cash
      const flags = { ...(patch.flags || state.flags) }
      const mdRel = { ...(flags.mdRel || {}) }
      let journal = patch.journal || state.journal
      const com = pr.commodityId
      const raw = (cur - pr.refPrice) / pr.refPrice
      const favour = pr.direction === 'short' ? -raw : raw   // +ve = position recovered
      const usd = n => (Math.abs(n) >= 1000 ? `$${Math.round(n / 1000)}k` : `$${Math.round(n)}`)
      if (favour >= 0.02) {
        const bonus = Math.round((pr.bookAtStake || bookSize) * 0.5)
        cash += bonus
        bookSize = Math.round(bookSize * 1.4)
        mdRel[state.cityId] = (mdRel[state.cityId] || 0) + 3
        journal = [...journal, { day: dayIndex, kind: 'deskReview', text: `The ${com} book turned; the MD remembers the conversation differently now — limits up, ${usd(bonus)} in.` }]
      } else if (favour <= -0.02) {
        const bookBefore = bookSize
        bookSize = Math.max(5000, Math.round(bookSize * 0.6))
        mdRel[state.cityId] = (mdRel[state.cityId] || 0) - 3
        patch.deskWatch = { untilDay: dayIndex + 10, bookBefore }
        journal = [...journal, { day: dayIndex, kind: 'deskReview', text: `The ${com} position blew through; you're on watch — book cut, ten days to think about it.` }]
      } else {
        mdRel[state.cityId] = (mdRel[state.cityId] || 0) - 1
        journal = [...journal, { day: dayIndex, kind: 'deskReview', text: `The ${com} book went nowhere, which isn't vindication — but the MD lets it go, this once.` }]
      }
      flags.mdRel = mdRel
      patch.cash = cash
      patch.bookSize = bookSize
      patch.flags = flags
      patch.journal = journal
    }
    patch.pendingDeskReview = null
  }

  return patch
}

export function currentPnL(state) {
  let pnl = 0
  for (const p of state.positions) {
    if (p.type === 'spread') {
      // Spread: Long legA, Short legB — same notional per leg
      const curA = state.prices[p.legA]
      const curB = state.prices[p.legB]
      if (curA && p.entryPriceA) pnl += ((curA - p.entryPriceA) / p.entryPriceA) * p.notional
      if (curB && p.entryPriceB) pnl -= ((curB - p.entryPriceB) / p.entryPriceB) * p.notional
    } else if (p.type === 'option') {
      // Options: intrinsic value estimate (simplified mark-to-market)
      const cur = state.prices[p.commodityId]
      if (cur && p.entryPrice) {
        const sign = p.optionKind === 'call' ? 1 : -1
        const intrinsic = Math.max(0, (cur - p.strike) * sign)
        const markValue = intrinsic / p.entryPrice * p.notional * 5  // LEVERAGE_FACTOR = 5
        pnl += markValue - p.premium  // net of premium already paid
      }
    } else {
      const cur = state.prices[p.commodityId]
      if (cur && p.entryPrice) {
        const move = (cur - p.entryPrice) / p.entryPrice
        pnl += move * p.notional * (p.direction === 'long' ? 1 : -1)
      }
    }
  }
  return pnl
}

export function totalEquity(state) {
  // currentPnL marks options net of premium (trade-relative P&L), but cash
  // already paid the premium at open — adding the two would double-count it.
  // Add open premiums back so an option's equity contribution is its value.
  let openPremiums = 0
  for (const p of state.positions) {
    if (p.type === 'option') openPremiums += p.premium || 0
  }
  return state.cash + currentPnL(state) + openPremiums
}

// Retrospective: did the variable cited in reasoning actually move the predicted way?
function variableRetrospective(state, pos) {
  const r = pos.reasoning?.toLowerCase() || ''
  const vars = state.variables
  const oldVars = pos.recordedVars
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
  try {
    const raw = localStorage.getItem(SAVE_INDEX)
    if (!raw) return Array.from({ length: MAX_CAREER_SLOTS }, () => null)
    const idx = JSON.parse(raw)
    return Array.from({ length: MAX_CAREER_SLOTS }, (_, i) => idx[i] || null)
  } catch {
    return Array.from({ length: MAX_CAREER_SLOTS }, () => null)
  }
}

/**
 * Call after every significant game action (day close, trade close).
 * Currently auto-called from StoreProvider via useEffect on every state change.
 * Also call explicitly from: finishOnboarding in App.jsx.
 * TODO: also call from DailyLoop after finishDay, after CLOSE_POSITION dispatch.
 */
export function persist(state) {
  if (state.slot == null) return
  if (state.demoMode) return  // demo runs never touch localStorage
  const key = SAVE_PREFIX + state.slot
  try {
    localStorage.setItem(key, JSON.stringify(state))
    const raw = localStorage.getItem(SAVE_INDEX)
    const idx = raw ? JSON.parse(raw) : {}
    idx[state.slot] = {
      slot: state.slot, name: state.name, cityId: state.cityId,
      rank: state.rank, daysPlayed: state.daysPlayed,
      pnl: state.cash - state.initialCash + currentPnL(state),
      lastPlayed: Date.now()
    }
    localStorage.setItem(SAVE_INDEX, JSON.stringify(idx))
  } catch (e) { console.warn('persist failed', e) }
}

export function loadSlot(slot) {
  try {
    const raw = localStorage.getItem(SAVE_PREFIX + slot)
    if (!raw) return null
    return migrateCareer(JSON.parse(raw))
  } catch { return null }
}

// ---- Save migration ----
// Ensures saves from older builds get every field the current reducer expects.
// Each field is stamped with a safe default if missing — no blanks, no crashes.

const CURRENT_SAVE_VERSION = 2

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
  c.energy       = c.energy       ?? 100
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
  c.intelHints          = c.intelHints          || []
  c.consequenceLog      = c.consequenceLog      || []
  c.moodHistory         = c.moodHistory         || []
  c.ambientCityEvents   = c.ambientCityEvents   || []
  c.readingList         = c.readingList         || []
  c.readArticles        = c.readArticles        || []
  c.commodTimesLog      = c.commodTimesLog      || []
  c.careerTimeline      = c.careerTimeline      || []
  c.weeklyReports       = c.weeklyReports       || []

  // Objects that must exist
  c.flags               = c.flags               || { geoElevatedDays: 0, complianceWarning: 0, mdRel: {} }
  c.flags.mdRel         = c.flags.mdRel         || {}
  c.completedScheduled  = c.completedScheduled  || {}
  c.tutorialSeen        = c.tutorialSeen        || {}
  c.personalBests       = c.personalBests       || { biggestWin: 0, biggestLoss: 0, bestDay: 0, worstDay: 0, longestWinStreak: 0, currentWinStreak: 0 }

  // Firm + salary + tenure (new fields)
  if (!c.firmId) {
    const defFirm = defaultFirmForCity(c.cityId || 'LONDON')
    c.firmId = defFirm?.id || 'sterling'
  }
  c.salary          = c.salary          ?? (rankById(c.rank)?.salary || 22000)
  c.bookSize        = c.bookSize        ?? (rankById(c.rank)?.bookSize || 10000)
  c.lastPromotionDay = c.lastPromotionDay ?? 0

  // Nullable fields
  if (!('mood' in c))                    c.mood = 'focused'
  if (!('pendingPromotion' in c))        c.pendingPromotion = null
  if (!('currentWeeklyReportId' in c))   c.currentWeeklyReportId = null
  if (!('promotionPending' in c))        c.promotionPending = null
  if (!('todayBrief' in c))              c.todayBrief = null
  if (!('todayCard' in c))               c.todayCard = null
  if (!('usedSixthSense' in c))          c.usedSixthSense = false
  if (!('sixthSenseReveal' in c))        c.sixthSenseReveal = null
  if (!('lastInsideTrackDay' in c))      c.lastInsideTrackDay = null
  if (!('demoMode' in c))                c.demoMode = false
  if (!('demoPromotionFired' in c))      c.demoPromotionFired = false
  if (!('situationCheckedDay' in c))     c.situationCheckedDay = null
  if (!('lastSituationCardDay' in c))    c.lastSituationCardDay = null
  if (!('pendingDeskReview' in c))       c.pendingDeskReview = null
  if (!('deskWatch' in c))               c.deskWatch = null
  if (!('lastDeskReviewDay' in c))       c.lastDeskReviewDay = null
  if (!('daySummary' in c))              c.daySummary = null
  if (!('pendingEvent' in c))            c.pendingEvent = null
  if (!('tradeFlash' in c))              c.tradeFlash = null
  if (!('annualReviewPending' in c))     c.annualReviewPending = null
  if (!('clientRequest' in c))           c.clientRequest = null
  if (!('peakEquity' in c))             c.peakEquity = c.cash ?? 50000
  if (!('crisisMode' in c))             c.crisisMode = null
  if (!('researchHints' in c))          c.researchHints = []
  if (!('headhunterOffer' in c))        c.headhunterOffer = null
  if (!('juniorTrader' in c))           c.juniorTrader = null
  if (!('juniorCoachDays' in c))        c.juniorCoachDays = []
  if (!('seedId' in c))                 c.seedId = 'baseline'
  if (!('activePhasedEvent' in c))      c.activePhasedEvent = null
  if (!('pricesAtDayStart' in c))       c.pricesAtDayStart = {}
  if (!('lowEnergyDays' in c))          c.lowEnergyDays = 0
  if (!('sabbatical' in c))             c.sabbatical = null
  if (!('regulatoryArc' in c))          c.regulatoryArc = null
  if (!('socialEventToday' in c))       c.socialEventToday = null
  if (!('recentSocialEvents' in c))     c.recentSocialEvents = []
  if (!('retired' in c))                c.retired = false
  if (!('legacyScore' in c))            c.legacyScore = null
  if (!('retirementRequested' in c))    c.retirementRequested = false
  if (!('dailyPnLHistory' in c))        c.dailyPnLHistory = []
  if (!('achievements' in c))           c.achievements = []
  if (!('activeRumours' in c))          c.activeRumours = []
  if (!('tradingPlan' in c))            c.tradingPlan = null
  if (!('monthlyCheckIn' in c))         c.monthlyCheckIn = null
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
  if (!('weeklyChallenges' in c))      c.weeklyChallenges = []
  if (!('completedChallenges' in c))   c.completedChallenges = []
  if (!('demotionWarningDays' in c))   c.demotionWarningDays = 0
  // Block 10 migration
  if (!('activeArc' in c))                  c.activeArc = null
  if (!('completedArcs' in c))              c.completedArcs = []
  if (!('activeNPCStory' in c))             c.activeNPCStory = null
  if (!('completedNPCStories' in c))        c.completedNPCStories = []
  if (!('pendingRegimeTransition' in c))    c.pendingRegimeTransition = null
  if (!('lastRegimeLabel' in c))            c.lastRegimeLabel = null
  if (!('timerChallengeMode' in c))         c.timerChallengeMode = false
  if (!('legacyTradeOffer' in c))           c.legacyTradeOffer = null
  if (!('legacyTradeResult' in c))          c.legacyTradeResult = null
  if (!('completedFirmMissions' in c))      c.completedFirmMissions = []
  // Missing 9 migration
  if (!('yearEndBonus' in c))          c.yearEndBonus = null
  if (!('colleagueIdea' in c))         c.colleagueIdea = null
  if (!('syndicateTrade' in c))        c.syndicateTrade = null
  if (!('portfolioMandate' in c))      c.portfolioMandate = null
  if (!('commodityMemory' in c))       c.commodityMemory = {}
  if (!('lastEconomicSurprise' in c))  c.lastEconomicSurprise = null
  if (!('lastWeatherEvent' in c))      c.lastWeatherEvent = null
  // Block 9 migration
  if (!('factionScore' in c))           c.factionScore = 0
  if (!('faction' in c))                c.faction = 'undecided'
  if (!('quarterlyReview' in c))        c.quarterlyReview = null
  if (!('lastQuarterlyReviewDay' in c)) c.lastQuarterlyReviewDay = 0
  if (!('priceAlerts' in c))            c.priceAlerts = []
  if (!('researchNotes' in c))          c.researchNotes = []
  if (!('retirementCountdown' in c))    c.retirementCountdown = null
  if (!('deskReaction' in c))           c.deskReaction = null
  if (!('insiderOfferPending' in c))    c.insiderOfferPending = null
  // Block 13 migration
  if (!('challengeMode' in c))           c.challengeMode = false
  if (!('challengeFailed' in c))         c.challengeFailed = false
  if (!('activeCityArc' in c))           c.activeCityArc = null
  if (!('completedCityArcs' in c))       c.completedCityArcs = []
  if (!('juniorAnalysts' in c))          c.juniorAnalysts = []
  if (!('rankObjectives' in c))          c.rankObjectives = null
  if (!('clientPortfolios' in c))        c.clientPortfolios = []
  if (!('pendingClientPortfolio' in c))  c.pendingClientPortfolio = null
  // Block 12 migration
  if (!('geopoliticalCrisis' in c))           c.geopoliticalCrisis = null
  if (!('completedGeopoliticalCrises' in c))  c.completedGeopoliticalCrises = []
  if (!('deskCultureEvent' in c))             c.deskCultureEvent = null
  if (!('annualReport' in c))                 c.annualReport = null
  if (!('showTradeBuilder' in c))             c.showTradeBuilder = false
  // Bankruptcy / equity tracking migration
  if (!('bankrupt' in c))            c.bankrupt = false
  if (!('startingEquity' in c))      c.startingEquity = c.initialCash ?? c.cash ?? 10000
  if (!('equityHistory' in c))       c.equityHistory = []
  if (!('interruptionsSeen' in c))   c.interruptionsSeen = []
  if (!('lastSavedDay' in c))        c.lastSavedDay = 0
  if (!('nearBankruptcy' in c))      c.nearBankruptcy = false
  // Storyline engine migration
  if (!c.activeStorylines)  c.activeStorylines = []
  if (!c.seenStorylineIds)  c.seenStorylineIds = []
  if (!('marcusWebbId' in c)) c.marcusWebbId = null
  if (!('thesisAccuracy' in c))   c.thesisAccuracy = { correct: 0, total: 0 }
  if (!('seenFeatureIntros' in c)) c.seenFeatureIntros = []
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
  if (!('weeklyFocus' in c))         c.weeklyFocus = null
  if (!('mdConversationLog' in c))   c.mdConversationLog = []
  if (!('firstTradeDone' in c))      c.firstTradeDone = false
  if (!('marketQuestionLog' in c))   c.marketQuestionLog = []
  if (!('pwaPromptShown' in c))      c.pwaPromptShown = false
  if (!('dayCloseData' in c))        c.dayCloseData = null
  if (!('priceHistory' in c))        c.priceHistory = {}
  if (!('streakData' in c))          c.streakData = { current: 0, longest: 0, lastResult: null }
  if (!('commodityMastery' in c))    c.commodityMastery = { CRUDE: 0, NATGAS: 0, GOLD: 0, COPPER: 0, WHEAT: 0 }
  if (!('lastQuizWeek' in c))        c.lastQuizWeek = null
  if (!('seenRegimeIds' in c))       c.seenRegimeIds = []
  if (!('currentMission' in c))      c.currentMission = null
  if (!('completedMissions' in c))   c.completedMissions = []
  if (!('missionStreak' in c))       c.missionStreak = 0
  if (!('bestMissionStreak' in c))   c.bestMissionStreak = 0
  if (!('lastMissionDay' in c))      c.lastMissionDay = null
  // Anti-farming / balance mechanics migration
  if (!('tradesClosedToday' in c))   c.tradesClosedToday = 0
  if (!('lowEquityDays' in c))       c.lowEquityDays = 0
  if (!('pendingFiring' in c))       c.pendingFiring = null
  if (!('daysAtDeskBottom' in c))    c.daysAtDeskBottom = 0
  if (!('commodityStreaks' in c))    c.commodityStreaks = {}
  // Weekly rhythm migration
  if (!('weeklyState'     in c)) c.weeklyState     = 'call'
  if (c.weeklyState === 'advancing') c.weeklyState = 'playing' // rename old state
  if (!('weeklyThesis'    in c)) c.weeklyThesis    = ''
  if (!('weekStartEquity' in c)) c.weekStartEquity = 0
  if (!('weekStartPrices' in c)) c.weekStartPrices = {}
  if (!('weekEvents'      in c)) c.weekEvents      = []
  if (!('weekDayProgress' in c)) c.weekDayProgress = 0
  if (!('lossBook'        in c)) c.lossBook        = []

  // History object
  if (!c.history || !c.history.priceHistory) {
    const history = generateHistory(c.seed)
    c.history    = history
    c.prices     = c.prices     || history.finalPrices
    c.variables  = c.variables  || history.finalVariables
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
  c.characterMemory        = c.characterMemory        || {}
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
  if (!('firedLifeEventIds' in c))    c.firedLifeEventIds = []
  if (!('lastLifeEventDay' in c))     c.lastLifeEventDay = 0
  if (!('reputation' in c))           c.reputation = 0
  if (!('firmStatus' in c))           c.firmStatus = 'ok'
  if (!('firmChangePending' in c))    c.firmChangePending = null
  if (!('careerTrack' in c))          c.careerTrack = null
  if (!('pendingCareerTrack' in c))   c.pendingCareerTrack = false

  // Reflection log
  c.reflections = c.reflections || []

  // Fleet migration: if vessels lack routeId or vesselId, regenerate
  if (!c.fleet || c.fleet.length === 0 || !c.fleet[0]?.routeId) {
    c.fleet = generateFleet(c.seed + 7, c.dayIndex)
  }

  c.version = CURRENT_SAVE_VERSION
  return c
}

export function deleteSlot(slot) {
  try {
    localStorage.removeItem(SAVE_PREFIX + slot)
    const raw = localStorage.getItem(SAVE_INDEX)
    const idx = raw ? JSON.parse(raw) : {}
    delete idx[slot]
    localStorage.setItem(SAVE_INDEX, JSON.stringify(idx))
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
        case 'OPEN_POSITION':
        case 'OPEN_SPREAD':
        case 'OPEN_OPTION':       sfx.tradeOpen(); haptics.tap(); break
        case 'CLOSE_POSITION':    {
          sfx.tradeClose()
          haptics.pop()
          // Meta F3 — silently observe behaviour for Trader DNA.
          try {
            const trade = action.trade || {}
            observeTrade({
              sizePct: Math.min(1, (trade.notional || 0) / Math.max(1, trade.equity || 50000)),
              durationDays: trade.holdDays || 0,
              wasConsensus: !!trade.consensus,
              wasCatalyst: !!trade.catalyst,
            })
          } catch {}
          break
        }
        case 'START_DAY':         sfx.dayTick(); break
        case 'UNLOCK_ACHIEVEMENT':sfx.achievement(); haptics.success(); break
        case 'QUEUE_GALA':
        case 'QUEUE_WHERE_WERE_YOU': sfx.cinematic(); break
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
    if (state.dayIndex !== lastPersistedDayRef.current) {
      lastPersistedDayRef.current = state.dayIndex
      persist(state)
      return
    }
    persistTimerRef.current = setTimeout(() => persist(stateRef.current), 300)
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
export function scheduledEventsForToday(state) {
  const global = SCHEDULED_EVENTS.filter(ev => ev.fires(state))
  // F6: City-specific events
  const city = (CITY_EVENTS || []).filter(ev => {
    try { return ev.cities.includes(state.cityId) && ev.fires(state) } catch { return false }
  })
  return [...global, ...city]
}

// Seeded off (state.seed, state.dayIndex) so the same seed reproduces the
// same shock/extreme rolls — same-seed reproducibility matters for testing
// and for any future shared-seed multiplayer path that adopts this system.
export function rollShock(state) {
  const rng = mulberry32((state.seed + state.dayIndex * 71) >>> 0)
  if (rng() > SHOCK_DAILY_PROB) {
    // also try extreme
    return rollExtreme(state, rng)
  }
  // weighted pick across base + theme-specific events.
  const themeId = state.leagueTheme
  const pool = themeId
    ? [...SHOCK_EVENTS, ...themeShockEvents(themeId)]
    : SHOCK_EVENTS
  const items = pool.map(ev => {
    const baseW = shockWeight(ev, state)
    const themeMul = themeId ? themeCategoryMultiplier(themeId, ev.category) : 1
    return { ev, w: baseW * themeMul }
  })
  const total = items.reduce((s,x) => s + x.w, 0)
  let r = rng() * total
  for (const it of items) {
    r -= it.w
    if (r <= 0) return it.ev
  }
  return null
}

function rollExtreme(state, rng) {
  const extremeRng = rng || mulberry32((state.seed + state.dayIndex * 113) >>> 0)
  for (const ex of EXTREME_EVENTS) {
    if (state.consumedShockIds.includes(ex.id)) continue
    const w = ex.weightFn(state)
    if (extremeRng() < w) return ex
  }
  return null
}
