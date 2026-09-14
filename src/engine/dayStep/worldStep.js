import { rotateFleet } from '../vessels.js'
import { stepRivals, leaderboard } from '../rivals.js'
import { stepCohort } from '../cohort.js'
import { rollAmbient } from '../ambient.js'
import { weeklyMarketsArticle, generateAmbientArticle, bloombergMomentArticle } from '../commodTimes.js'
import { pickLegacyTrader, buildLegacyArticle } from '../legacyTraders.js'
import { calendarFor } from '../../state/calendar.js'
import { mulberry32 } from '../prng.js'

// Third phase of STEP_MARKET (S9 step 3 — see priceStep.js/positionStep.js
// for context). Steps the "world" surrounding the player's book: fleet
// rotation, rival trader AI (including the scripted Marcus Webb rival),
// the cohort leaderboard, desk-bottom tracking (MD relationship penalty),
// ambient city flavour, and the CommodTimes news log (weekly markets
// summary, ambient filler, legacy-trader mentions, the Bloomberg Moment).
//
// Mutates `flags` in place (sets flags.mdRel on a 5-day desk-bottom streak)
// rather than cloning it — callers pass the same object stepPricesPhase
// already produced, and later STEP_MARKET code continues reading/mutating
// that same reference, so this must not break object identity.
export function stepWorldPhase(state, { prices, variables, history, flags, dayIndex }) {
  const fleet = rotateFleet(state.fleet, dayIndex, state.seed)

  const postStepState = { ...state, prices, variables, history, dayIndex }
  // stepRivals defaults its rng to Math.random, and this call never passed
  // one — so daily rival P&L, the leaderboard the player is measured against,
  // and the desk-bottom tracking that feeds the MD relationship were all
  // unseeded inside STEP_MARKET. Pass the career's own stream.
  let rivals = stepRivals(state.rivals || [], postStepState,
    mulberry32((state.seed + dayIndex * 5077) >>> 0))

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
      const mwPnL = playerPnL * (1.10 + (((state.seed + dayIndex) & 0xf) / 0xf) * 0.05)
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
  const advancedCal = calendarFor(dayIndex)
  if (advancedCal.dayOfWeek === 0) {
    const weekly = weeklyMarketsArticle(postStepState)
    commodTimesLog = [...commodTimesLog, weekly]
  }
  if (dayIndex % 3 === 0) {
    const ambient = generateAmbientArticle(postStepState)
    commodTimesLog = [...commodTimesLog, ambient]
  }
  // Legacy trader mention — occasional CommodTimes Careers piece referencing
  // a previously retired or bankrupted trader from this device's roster.
  // Rolls ~every 12 days when there's at least one legacy on file.
  if (dayIndex % 12 === 7) {
    const legacy = pickLegacyTrader(state.name, dayIndex)
    if (legacy) {
      const legacyArticle = buildLegacyArticle(legacy, dayIndex)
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

  return { fleet, rivals, newMarcusWebbId, cohort, newDaysAtDeskBottom, ambientCityEvents, commodTimesLog, bloombergFired }
}
