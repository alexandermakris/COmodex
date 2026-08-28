// interrupts.js — the interrupt ledger (docs/design/CORE_LOOP.md, Milestone 2).
//
// ONE JOB: decide whether the player needs to care right now.
//
// Event generation and interrupt generation are NOT the same thing. The world
// keeps running during a silent Advance — prices move, scheduled data prints,
// shocks fire, news accumulates, the cohort trades, relationships drift. None
// of that is reduced to hit an interruption target. This module only reads what
// already happened and asks whether it is worth stopping the player for.
//
// It replaces the provisional STOP_RULES table from Milestone 1, which decided
// by "does DailyLoop hard-block on this today". That was checkable but not
// player-relative: it made every globally important thing a mandatory stop.
//
// THE MODEL
//   proposers  → every system that might want attention proposes a candidate,
//                with a category, a tier and a salience scored against THIS
//                player's book, desk and career.
//   admission  → the ledger admits at most one per day, highest tier then
//                highest salience, subject to threshold, cooldowns, density
//                and the player's own mute list.
//   tier 2     → always admitted. Never muted, never cooled down, never
//                rate-limited. CORE_LOOP invariant 6.
//   tier 1     → admitted only if salient enough to this player, and only if
//                the ledger has room.
//   tier 0     → never admitted. Recorded in the digest, nothing more.
//
// The ledger's own memory (cooldowns, density) lives in state.interruptLedger
// so it survives a save and cannot be reset by reloading.

import { COMMODITIES } from './commodities.js'
import { SCHEDULED_EVENTS } from './events.js'
import { deskPoolForFirm } from '../data/firms.js'
import { totalEquity } from './pnl.js'

export const TIER = { BACKGROUND: 0, OPPORTUNITY: 1, CONSEQUENTIAL: 2 }

export const CATEGORY = {
  RUN: 'run',           // end states — bankruptcy, retirement, run over
  RISK: 'risk',         // the book can hurt you: margin, drawdown, breaches
  CAREER: 'career',     // promotion, review, manage-out, offers, tracks
  MARKET: 'market',     // regime shifts, moves that touch the book
  DESK: 'desk',         // colleagues, culture, arcs, mentoring
  CLIENT: 'client',     // client requests and portfolios
  CEREMONY: 'ceremony', // gala, bonus, annual report, scripted cinematics
}

// Admission policy. One table to tune the whole pacing of the game.
//
// Sized for CORE_LOOP §2.3's ~3-4 meaningful interruptions per in-game month
// (21 trading days) — as a target, not a quota. Nothing here manufactures an
// interrupt when the world is quiet; these are ceilings, not floors.
export const POLICY = {
  // Minimum salience for a tier-1 proposal to be worth stopping for.
  tier1Threshold: 0.45,
  // Days before the same category may interrupt again.
  categoryCooldown: {
    [CATEGORY.RISK]: 5,
    [CATEGORY.CAREER]: 7,
    [CATEGORY.MARKET]: 8,
    [CATEGORY.DESK]: 10,
    [CATEGORY.CLIENT]: 12,
    [CATEGORY.CEREMONY]: 30,
  },
  // Days before the same specific interrupt id may fire again. This exists to
  // stop one-off things repeating (an offer, a ceremony); recurring types like
  // "a commodity you hold moved" are naturally repeat events and declare their
  // own shorter cooldown on the proposer.
  idCooldown: 25,
  // Rolling window and cap for tier-1 admissions inside it.
  densityWindow: 21,
  densityMaxTier1: 3,
}

// ---- Ledger memory ---------------------------------------------------------

export function createLedger() {
  return { lastByCategory: {}, lastById: {}, admissions: [] }
}

function readLedger(state) {
  const l = state?.interruptLedger
  if (!l || typeof l !== 'object') return createLedger()
  return {
    lastByCategory: l.lastByCategory || {},
    lastById: l.lastById || {},
    admissions: Array.isArray(l.admissions) ? l.admissions : [],
  }
}

function recordAdmission(ledger, proposal, day) {
  const admissions = [...ledger.admissions, { id: proposal.id, tier: proposal.tier, day }]
    .filter(a => day - a.day <= POLICY.densityWindow * 2)
  return {
    lastByCategory: { ...ledger.lastByCategory, [proposal.category]: day },
    lastById: { ...ledger.lastById, [proposal.id]: day },
    admissions,
  }
}

// ---- Salience inputs -------------------------------------------------------
//
// Salience is contextual by construction: every helper below reads the
// player's own book, desk or career. The same world event scores differently
// for a metals trader and an energy trader — that is the point.

const clamp01 = (x) => Math.max(0, Math.min(1, x))

// Fraction of the player's equity carried in one commodity, 0..1+.
export function exposureTo(state, commodityId) {
  const eq = totalEquity(state)
  if (!eq || !isFinite(eq)) return 0
  const notional = (state.positions || [])
    .filter(p => p.commodityId === commodityId)
    .reduce((s, p) => s + Math.abs(p.notional || 0), 0)
  return clamp01(notional / eq)
}

// Same, aggregated across a commodity group ('energy', 'metals', 'grains'…).
export function exposureToGroup(state, group) {
  const eq = totalEquity(state)
  if (!eq || !isFinite(eq)) return 0
  const notional = (state.positions || [])
    .filter(p => COMMODITIES[p.commodityId]?.group === group)
    .reduce((s, p) => s + Math.abs(p.notional || 0), 0)
  return clamp01(notional / eq)
}

// Total book usage — a player running hot cares more about everything.
export function bookUtilisation(state) {
  const eq = totalEquity(state)
  if (!eq || !isFinite(eq)) return 0
  const notional = (state.positions || []).reduce((s, p) => s + Math.abs(p.notional || 0), 0)
  return clamp01(notional / eq)
}

// Does this commodity belong to the desk the player actually sits on?
export function onDesk(state, commodityId) {
  try { return deskPoolForFirm(state.firmId).includes(commodityId) } catch { return false }
}

// How close the player is to a career decision point, 0..1. A review or a
// promotion window makes career-category news matter more.
export function careerPressure(state) {
  let p = 0
  if (state.cohortSlotOpen) p += 0.3
  if ((state.cohortQuartersInBand || 0) > 0) p += 0.2
  if ((state.cohortQuartersAtBottom || 0) > 0) p += 0.3
  if (state.rankObjectives?.promotionUnlocked) p += 0.3
  return clamp01(p)
}

// Relationship context. A trusted MD warns you earlier — risk-category
// proposals become more salient (you hear about it sooner) — while a poor
// relationship means desk news reaches you late and matters less.
export function relationshipModifier(state, category) {
  const rel = Object.values(state.flags?.mdRel || {}).reduce((s, v) => s + (v || 0), 0)
  const norm = clamp01((rel + 5) / 15)          // -5..+10 → 0..1
  if (category === CATEGORY.RISK) return 0.85 + norm * 0.3   // 0.85 .. 1.15
  if (category === CATEGORY.DESK) return 0.7 + norm * 0.6    // 0.70 .. 1.30
  return 1
}

// Day P&L as a fraction of equity — a big number is intrinsically salient.
function pnlShock(next, prev) {
  const a = totalEquity(prev), b = totalEquity(next)
  if (!a || !isFinite(a) || !isFinite(b)) return 0
  return clamp01(Math.abs(b - a) / a / 0.05)   // a 5% day scores 1.0
}

// Map a scheduled-event category onto the commodity group it moves, so a
// player's exposure can score it. Events carry categories like 'energy';
// anything unmapped is treated as macro (relevant to everyone, weakly).
const EVENT_GROUP = { energy: 'energy', metals: 'metals', grains: 'grains', softs: 'softs' }

// How much a world event with this category matters to this player.
export function eventRelevance(state, category) {
  const group = EVENT_GROUP[category]
  if (!group) return 0.25 * (0.5 + bookUtilisation(state))   // macro: weak, book-scaled
  const exposure = exposureToGroup(state, group)
  const desk = (deskPoolForFirm(state.firmId) || [])
    .some(id => COMMODITIES[id]?.group === group) ? 0.3 : 0
  return clamp01(exposure * 1.2 + desk)
}

// ---- Proposers -------------------------------------------------------------
//
// Each returns null, or { id, category, tier, salience, detail }. `salience` is
// ignored for tier 2 (always admitted) but still recorded, so the digest can
// say how loud something was.
//
// ctx = { events } — the world events that fired on this simulated day.

const alwaysSalient = 1

export const PROPOSERS = [
  // ── run end states ──────────────────────────────────────────────────────
  { id: 'bankrupt', category: CATEGORY.RUN, propose: (s) => s.bankrupt ? { tier: 2, salience: alwaysSalient } : null },
  { id: 'run_ended', category: CATEGORY.RUN, propose: (s) => (s.runEnded || s.runState?.runEnded) ? { tier: 2, salience: alwaysSalient } : null },
  { id: 'retired', category: CATEGORY.RUN, propose: (s) => (s.retired || s.retirementRequested) ? { tier: 2, salience: alwaysSalient } : null },
  { id: 'challenge_failed', category: CATEGORY.RUN, propose: (s) => s.challengeFailed ? { tier: 2, salience: alwaysSalient } : null },

  // ── risk: the book can hurt you ─────────────────────────────────────────
  // A forced liquidation is never quiet, whatever the player muted.
  {
    id: 'margin_call', category: CATEGORY.RISK,
    propose: (s, p) => {
      const fresh = (s.closedTrades || []).slice((p.closedTrades || []).length)
      const called = fresh.filter(t => t.autoClose === 'margin_call')
      return called.length ? { tier: 2, salience: alwaysSalient, detail: { count: called.length } } : null
    },
  },
  { id: 'firing_warning', category: CATEGORY.RISK, propose: (s) => s.pendingFiring ? { tier: 2, salience: alwaysSalient } : null },
  { id: 'sabbatical', category: CATEGORY.RISK, propose: (s) => s.sabbatical ? { tier: 2, salience: alwaysSalient } : null },
  {
    id: 'crisis_mode', category: CATEGORY.RISK,
    propose: (s, p) => (s.crisisMode && !p.crisisMode)
      ? { tier: 1, salience: 0.55 + bookUtilisation(s) * 0.45 }
      : null,
  },
  // A stop or target filling is the player's own instruction coming home —
  // worth surfacing, scaled by how much of the book it was.
  {
    id: 'position_closed', category: CATEGORY.RISK, idCooldown: 5,
    propose: (s, p) => {
      const fresh = (s.closedTrades || []).slice((p.closedTrades || []).length)
      const auto = fresh.filter(t => t.autoClose && t.autoClose !== 'margin_call')
      if (!auto.length) return null
      const eq = totalEquity(p) || 1
      const share = clamp01(auto.reduce((sum, t) => sum + Math.abs(t.notional || 0), 0) / eq)
      const impact = clamp01(Math.abs(auto.reduce((sum, t) => sum + (t.pnl || 0), 0)) / eq / 0.03)
      return { tier: 1, salience: clamp01(0.3 + share * 0.4 + impact * 0.4), detail: { closed: auto.length } }
    },
  },

  // ── career ──────────────────────────────────────────────────────────────
  { id: 'promotion', category: CATEGORY.CAREER, propose: (s) => (s.pendingPromotion || s.promotionPending) ? { tier: 2, salience: alwaysSalient } : null },
  { id: 'manage_out', category: CATEGORY.CAREER, propose: (s) => s.pendingManageOut ? { tier: 2, salience: alwaysSalient } : null },
  { id: 'annual_review', category: CATEGORY.CAREER, propose: (s) => s.annualReviewPending ? { tier: 2, salience: alwaysSalient } : null },
  { id: 'quarterly_review', category: CATEGORY.CAREER, propose: (s) => s.quarterlyReview ? { tier: 2, salience: alwaysSalient } : null },
  { id: 'cohort_review', category: CATEGORY.CAREER, propose: (s) => s.pendingCohortReview ? { tier: 2, salience: alwaysSalient } : null },
  { id: 'career_track', category: CATEGORY.CAREER, propose: (s) => (s.pendingCareerTrack && !s.careerTrack) ? { tier: 2, salience: alwaysSalient } : null },
  { id: 'headhunter_offer', category: CATEGORY.CAREER, propose: (s) => s.headhunterOffer ? { tier: 2, salience: alwaysSalient } : null },
  { id: 'legacy_trade', category: CATEGORY.CAREER, propose: (s) => (s.legacyTradeOffer || s.legacyTradeResult) ? { tier: 2, salience: alwaysSalient } : null },
  // Offers you may walk past. More salient when a seat is actually in play.
  {
    id: 'transfer_offer', category: CATEGORY.CAREER,
    propose: (s, p) => ((s.pendingTransferOffers || []).length > (p.pendingTransferOffers || []).length)
      ? { tier: 1, salience: 0.4 + careerPressure(s) * 0.5 }
      : null,
  },
  {
    id: 'partner_retirement', category: CATEGORY.CAREER,
    propose: (s, p) => (s.pendingPartnerRetirement && !p.pendingPartnerRetirement)
      ? { tier: 1, salience: 0.45 + careerPressure(s) * 0.4 }
      : null,
  },

  // ── market ──────────────────────────────────────────────────────────────
  // A crisis that blocks the desk. Still tier 2, but only when the player has
  // something at stake or it is severe — otherwise it is world news.
  {
    id: 'geopolitical_crisis', category: CATEGORY.MARKET,
    propose: (s) => {
      if (!s.geopoliticalCrisis) return null
      const exposed = bookUtilisation(s) > 0.05
      return exposed
        ? { tier: 2, salience: alwaysSalient }
        : { tier: 1, salience: 0.4 }
    },
  },
  // Regime transitions were 59% of all stops before this milestone. They are
  // an opportunity, not a summons: tier 1, scored by how much book is at risk,
  // and subject to the market cooldown like everything else.
  {
    id: 'regime_transition', category: CATEGORY.MARKET,
    propose: (s, p) => (s.pendingRegimeTransition && !p.pendingRegimeTransition)
      ? { tier: 1, salience: clamp01(0.2 + bookUtilisation(s) * 0.7), detail: s.pendingRegimeTransition }
      : null,
  },
  // The genuinely personal one: a world event that moved something the player
  // is actually holding. Identical event, different answer per player.
  {
    id: 'book_move', category: CATEGORY.MARKET, idCooldown: 7,
    propose: (s, p) => {
      let best = null
      for (const pos of s.positions || []) {
        const a = p.prices?.[pos.commodityId], b = s.prices?.[pos.commodityId]
        if (!isFinite(a) || !isFinite(b) || !a) continue
        const move = Math.abs((b - a) / a)
        const exposure = exposureTo(s, pos.commodityId)
        const score = clamp01(move / 0.04) * clamp01(0.3 + exposure * 1.4)
        if (!best || score > best.salience) {
          best = { salience: score, commodityId: pos.commodityId, movePct: ((b - a) / a) * 100 }
        }
      }
      if (!best || best.salience <= 0) return null
      return { tier: 1, salience: best.salience, detail: { commodityId: best.commodityId, movePct: best.movePct } }
    },
  },
  // A scheduled print or shock that lands on the player's own exposure.
  {
    id: 'relevant_event', category: CATEGORY.MARKET, idCooldown: 7,
    propose: (s, p, ctx) => {
      let best = null
      for (const ev of ctx?.events || []) {
        const rel = eventRelevance(s, ev.category)
        if (!best || rel > best.salience) best = { salience: rel, id: ev.id, title: ev.title }
      }
      if (!best || best.salience < 0.35) return null
      return { tier: 1, salience: best.salience, detail: { event: best.id, title: best.title } }
    },
  },

  // ── desk ────────────────────────────────────────────────────────────────
  {
    id: 'career_arc', category: CATEGORY.DESK,
    propose: (s, p) => (s.pendingCareerArc && !p.pendingCareerArc)
      ? { tier: 1, salience: 0.6 } : null,
  },
  {
    id: 'insider_offer', category: CATEGORY.DESK,
    propose: (s, p) => (s.insiderOffer && !p.insiderOffer)
      ? { tier: 1, salience: 0.65 } : null,
  },

  // ── client ──────────────────────────────────────────────────────────────
  {
    id: 'client_request', category: CATEGORY.CLIENT,
    propose: (s, p) => (s.clientRequest && !p.clientRequest) ? { tier: 1, salience: 0.5 } : null,
  },
  {
    id: 'client_portfolio', category: CATEGORY.CLIENT,
    propose: (s, p) => (s.pendingClientPortfolio && !p.pendingClientPortfolio)
      ? { tier: 1, salience: 0.55 } : null,
  },

  // ── ceremony ────────────────────────────────────────────────────────────
  // Money is at stake in the bonus, so it stays consequential. The rest are
  // flavour: worth a beat, never a summons.
  { id: 'year_end_bonus', category: CATEGORY.CEREMONY, propose: (s) => s.yearEndBonus ? { tier: 2, salience: alwaysSalient } : null },
  { id: 'annual_report', category: CATEGORY.CEREMONY, propose: (s) => s.annualReport ? { tier: 1, salience: 0.4 } : null },
  { id: 'gala', category: CATEGORY.CEREMONY, propose: (s) => s.pendingGala ? { tier: 1, salience: 0.45 } : null },
  { id: 'where_were_you', category: CATEGORY.CEREMONY, propose: (s) => s.pendingWhereWereYou ? { tier: 1, salience: 0.45 } : null },
  { id: 'monthly_checkin', category: CATEGORY.DESK, propose: (s) => s.monthlyCheckIn ? { tier: 1, salience: 0.4 } : null },
]

// ---- Evaluation ------------------------------------------------------------

// Score every proposer against today. Pure; no admission decisions here.
export function propose(next, prev, ctx = {}) {
  const out = []
  for (const proposer of PROPOSERS) {
    let raw = null
    try { raw = proposer.propose(next, prev, ctx) } catch { raw = null }
    if (!raw) continue
    const salience = raw.tier >= 2
      ? 1
      : clamp01((raw.salience ?? 0) * relationshipModifier(next, proposer.category))
    out.push({
      id: proposer.id,
      category: proposer.category,
      tier: raw.tier,
      salience,
      idCooldown: proposer.idCooldown,
      detail: raw.detail ?? null,
    })
  }
  return out.sort((a, b) => (b.tier - a.tier) || (b.salience - a.salience))
}

// Why a tier-1 proposal was not admitted. Returned for tests and tuning, never
// shown to the player.
function blockReason(proposal, ledger, day, filters) {
  if (filters?.mute?.includes?.(proposal.id)) return 'muted'
  if (filters?.muteCategories?.includes?.(proposal.category)) return 'muted_category'
  if ((filters?.minTier || 1) > proposal.tier) return 'below_min_tier'
  if (proposal.salience < POLICY.tier1Threshold) return 'below_threshold'
  const lastId = ledger.lastById[proposal.id]
  const idCooldown = proposal.idCooldown ?? POLICY.idCooldown
  if (lastId != null && day - lastId < idCooldown) return 'id_cooldown'
  const lastCat = ledger.lastByCategory[proposal.category]
  const cooldown = POLICY.categoryCooldown[proposal.category] ?? 10
  if (lastCat != null && day - lastCat < cooldown) return 'category_cooldown'
  const recent = ledger.admissions.filter(a => a.tier === 1 && day - a.day < POLICY.densityWindow)
  if (recent.length >= POLICY.densityMaxTier1) return 'density'
  return null
}

/**
 * Decide whether today interrupts the player.
 *
 * @param {object} next    state after the simulated day
 * @param {object} prev    state at the start of that day
 * @param {object} opts    { events, filters }
 *   events   — world events that fired today (from advance's day loop)
 *   filters  — { mute: string[], muteCategories: string[], minTier: 1|2 }
 * @returns {{ stop: object|null, ledger: object, proposals: object[] }}
 *   ledger is the updated memory; the caller must persist it onto the state.
 */
export function evaluateDay(next, prev, opts = {}) {
  const { events = [], filters = {} } = opts
  const day = next.dayIndex
  const ledger = readLedger(next)
  const proposals = propose(next, prev, { events })

  for (const p of proposals) {
    if (p.tier >= 2) {
      // Consequential: admitted unconditionally. No mute, no cooldown, no cap.
      return {
        stop: { reason: p.id, tier: p.tier, category: p.category, salience: p.salience, day, detail: p.detail },
        ledger: recordAdmission(ledger, p, day),
        proposals,
      }
    }
    const blocked = blockReason(p, ledger, day, filters)
    if (!blocked) {
      return {
        stop: { reason: p.id, tier: p.tier, category: p.category, salience: p.salience, day, detail: p.detail },
        ledger: recordAdmission(ledger, p, day),
        proposals,
      }
    }
    p.blocked = blocked
  }
  return { stop: null, ledger, proposals }
}

// ---- Next Catalyst ---------------------------------------------------------

const SCHEDULED_BY_ID = new Map(SCHEDULED_EVENTS.map(ev => [ev.id, ev]))

/**
 * The next catalyst that is actually meaningful to THIS player.
 *
 * Milestone 1 treated any scheduled event as a catalyst, which made the horizon
 * useless: EIA inventories every Wednesday and gas storage every Thursday put
 * one within a day or two at all times, for everyone. Now a routine print only
 * counts when the player is genuinely exposed to what it moves — so the same
 * Wednesday EIA report is a catalyst for a crude trader and background noise
 * for someone long copper.
 *
 * Market catalysts come from state.calendar.upcoming, which START_DAY stamps
 * with a daysAway per scheduled event. Career checkpoints (the next cohort
 * review, the next quarterly review) are always candidates, so the horizon is
 * never empty for a player who happens to be flat.
 *
 * @returns {{ id, title, daysAway, relevance }|null}
 */
export function nextCatalyst(state, opts = {}) {
  const threshold = opts.threshold ?? 0.35
  const day = state.dayIndex ?? 0
  const candidates = []

  // 1. Scheduled market events the player is actually exposed to.
  const upcoming = state.calendar?.upcoming
  if (Array.isArray(upcoming)) {
    for (const u of upcoming) {
      const ev = SCHEDULED_BY_ID.get(u.id)
      const relevance = eventRelevance(state, ev?.category)
      if (relevance >= threshold) {
        candidates.push({ id: u.id, title: u.title, daysAway: u.daysAway, relevance, kind: 'market' })
      }
    }
  }

  // 2. Career checkpoints. These always exist, which is what keeps CORE_LOOP
  //    §2.10 true — the Hub should almost never have an empty horizon. Without
  //    them a flat player has nothing to advance toward, because every market
  //    catalyst is scored against a book they do not have.
  const careerStart = state.careerStartDay ?? (day - (state.daysPlayed || 0))
  const quartersDone = Math.floor((day - careerStart) / 60)
  const cohortReviewDay = careerStart + (quartersDone + 1) * 60
  if (cohortReviewDay >= day) {
    candidates.push({
      id: 'cohort_review', title: 'Cohort review',
      daysAway: cohortReviewDay - day, relevance: 1, kind: 'career',
    })
  }
  const lastQR = state.lastQuarterlyReviewDay ?? careerStart
  const quarterlyDay = lastQR + 90
  if (quarterlyDay >= day) {
    candidates.push({
      id: 'quarterly_review', title: 'Quarterly review',
      daysAway: quarterlyDay - day, relevance: 1, kind: 'career',
    })
  }

  candidates.sort((a, b) => (a.daysAway - b.daysAway) || (b.relevance - a.relevance))
  return candidates[0] || null
}

// True when today is the day a player-relevant catalyst lands.
export function isCatalystToday(state, opts = {}) {
  const next = nextCatalyst(state, opts)
  return !!next && next.daysAway === 0
}
