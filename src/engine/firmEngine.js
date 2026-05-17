// firmEngine — the tycoon tick loop.
// Drives the idle loop where active traders generate revenue every second
// while salaries auto-deduct. State persists to localStorage so progress
// continues across sessions, with offline progression capped at 8 hours.

import {
  randomName,
  rollTier,
  rollSkill,
  rollSalary,
  rollSpecialization,
  TRADER_TIERS,
} from '../data/traderPool.js'
import { OFFICE_CATALOG, officeByKey, SPECIALIZATION_BONUS } from '../data/officeCatalog.js'
import { NEWS_EVENTS, rollNewsEvent, resolveNewsMultiplier } from '../data/newsEvents.js'

// How long the player has to react to a fresh news event (ms)
export const NEWS_REACTION_WINDOW_MS = 10_000
import { RIVAL_TEMPLATES, rivalById } from '../data/rivalFirms.js'
import { rollRivalMove } from '../modes/tycoon/rivals.js'
import { rollIncident, applyIncidentOutcome, incidentById } from '../modes/tycoon/incidents.js'
import {
  LP_CATALOG,
  lpById,
  activeLps,
  totalLpCapital,
  rollRedemptionLetter,
  rollNewLpOffer,
} from '../modes/tycoon/lps.js'
import {
  incidentDamageMultiplier,
  rivalAggressionMultiplier,
  regulatorIntervalDays,
} from '../modes/tycoon/difficulty.js'
import { nextOfficeUnlock, unlockByKey } from '../modes/tycoon/officeUnlocks.js'
import { YEAR_END_TIERS } from '../modes/tycoon/YearEndFirmLetter.jsx'

// Tunable probabilities for rival moves + incidents during an offline window.
// Both scale with elapsed minutes, capped so a 24h gap doesn't spew events.
const RIVAL_MOVE_PROB_PER_MINUTE = 0.05    // ~1 move every 20 idle minutes
const INCIDENT_PROB_PER_MINUTE   = 0.012   // ~1 incident every ~80 idle minutes
const MAX_RIVAL_MOVES_PER_GAP    = 4       // cap so the recap stays tight
const MIN_ELAPSED_FOR_RECAP_SEC  = 60      // shorter trips don't get a story

const SAVE_KEY = 'commodex_firm_v1'
const OFFLINE_CAP_SECONDS = 8 * 60 * 60   // 8 hours of offline earnings, max
const SECONDS_PER_YEAR = 365 * 24 * 60 * 60

// Hire economy
export const HIRE_FEE_PCT = 0.05      // one-off hire cost = 5% of annual salary
export const SEVERANCE_PCT = 1 / 12   // firing costs 1 month of salary
export const REFRESH_FEE = 5_000      // re-roll the roster
export const ROSTER_SIZE = 5          // 5 candidates at a time

export function hireFee(trader) {
  return Math.round((trader?.salary || 0) * HIRE_FEE_PCT)
}
export function severanceFor(trader) {
  return Math.round((trader?.salary || 0) * SEVERANCE_PCT)
}

// ── PRNG ─────────────────────────────────────────────────────────────────────

function mulberry32(seed) {
  let t = seed >>> 0
  return function () {
    t = (t + 0x6D2B79F5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

// ── Trader factory ───────────────────────────────────────────────────────────
// Builds a brand-new trader. Used at firm-creation (founder's first hire) and
// later by the hire-roster generator in Half 2.

export function generateTrader(seed = Date.now() ^ Math.floor(Math.random() * 1e9)) {
  const rng = mulberry32(seed)
  const tier = rollTier(rng)
  const skill = rollSkill(tier, rng)
  const salary = rollSalary(tier, rng)
  const spec = rollSpecialization(rng)
  // A simple SVG-avatar appearance descriptor compatible with CharacterAvatar
  const skinTones = ['skin1','skin2','skin3','skin4','skin5','skin6']
  const hairs     = ['short','slick','side','fade','long','buzz','curly','bald']
  const hairCols  = ['black','darkBrown','brown','sandy','blonde','red','grey','silver']
  const eyes      = ['eye1','eye2','eye3','eye4','eye5']
  const facials   = ['clean','stubble','goatee','beard']
  const glasses   = ['none','round','square','aviator','reading']
  const suits     = ['charcoal','navy','black','grey','brown','blue']
  const shirts    = ['shirt1','shirt2','shirt3','shirt4','shirt5']
  const ties      = ['none','tie1','tie2','tie3','tie4','tie5','tie6','square']
  const watches   = ['none','simple','dress','statement']
  const pick = arr => arr[Math.floor(rng() * arr.length)]

  return {
    id: `t-${seed}-${Math.floor(rng() * 1e6)}`,
    name: randomName(rng),
    tierKey: tier.key,
    tierLabel: tier.label,
    tierColor: tier.color,
    skill: +skill.toFixed(2),       // 3.00–11.00
    salary,                          // annual £
    specialization: spec.key,
    specializationLabel: spec.label,
    specializationEmoji: spec.emoji,
    appearance: {
      faceShape:  ['oval','round','angular'][Math.floor(rng()*3)],
      skinTone:   pick(skinTones),
      hairstyle:  pick(hairs),
      hairColour: pick(hairCols),
      eyeColour:  pick(eyes),
      facialHair: pick(facials),
      glasses:    pick(glasses),
    },
    style: {
      suitColour:  pick(suits),
      shirtColour: pick(shirts),
      tie:         pick(ties),
      watch:       pick(watches),
    },
    hiredAt: Date.now(),
  }
}

// ── Roster generation (the hire candidates) ────────────────────────────────

export function generateRoster(size = ROSTER_SIZE) {
  const out = []
  // Spread out seeds so each candidate is independent
  for (let i = 0; i < size; i++) {
    out.push(generateTrader(Date.now() + i * 1013904223 + Math.floor(Math.random() * 1e6)))
  }
  return out
}

// ── Initial firm state ───────────────────────────────────────────────────────

export function createFirm({ founderProfile, firmName, strategy = null }) {
  // Auto-spawn the founder's first junior — a Day 1 hire.
  const firstHire = generateTrader()
  // Force first hire to junior tier so the early game starts modest.
  if (firstHire.tierKey !== 'junior') {
    const junior = TRADER_TIERS.find(t => t.key === 'junior')
    firstHire.tierKey = junior.key
    firstHire.tierLabel = junior.label
    firstHire.tierColor = junior.color
    const r = mulberry32(Date.now())
    firstHire.skill = +rollSkill(junior, r).toFixed(2)
    firstHire.salary = rollSalary(junior, r)
  }

  // Strategy can override starting cash — set by FoundingCinematic.
  const startCash = strategy?.starting?.cash ?? 50_000

  const base = {
    version: 1,
    firmName: firmName || `${(founderProfile?.name || 'Morgan').split(' ').pop()} Commodities`,
    founderProfile: founderProfile || null,
    strategyKey: strategy?.key || null,
    eventBias: strategy?.starting?.eventBias || null,
    foundedAt: Date.now(),
    lastTick: Date.now(),
    cash: startCash,
    aum: startCash,
    totalRevenue: 0,
    totalSalaries: 0,
    marketMultiplier: 1.0,             // shifts later with regimes
    // Single starting office, derived from the catalog so spec bonus + slots line up.
    offices: [
      (() => {
        const home = officeByKey('london')
        return { key: home.key, label: home.desk, slots: home.slots, specialization: home.specialization, unlocked: true }
      })(),
    ],
    traders: [{ ...firstHire, officeKey: 'london' }],
    hireRoster: generateRoster(),      // 5 candidates available to hire now
    rosterSeenAt: Date.now(),
    crossedMilestones: [],
    activeNews: [],                    // [{ id, startedAt, expiresAt }]
    nextNewsAt: Date.now() + 30_000,   // first news fires ~30s in
    newsLog: [],                       // history of news that fired
    aumHistory: [{ t: Date.now(), aum: startCash }],  // sampled AUM snapshots for chart
    // Rival firms — pre-existing competitors whose AUM grows independently.
    // Each starts at template.startAum and grows by template.growthPerSec.
    rivals: RIVAL_TEMPLATES.map(t => ({
      id: t.id,
      aum: t.startAum,
      growthPerSec: t.growthPerSec,
    })),
    // Narrative state — drives the "while you were away" story system.
    prestige: 0,
    hireQualityBias: 0,
    rivalMoves: [],            // [{ id, rivalId, kind, text, t }] capped at 24
    pendingIncident: null,     // an incident card waiting on a player decision
    pendingRecap: null,        // story payload shown on the return screen
    runHistory: [],
    // Cap table — named LPs with $ allocations. AUM = sum(lps) + retained.
    // Starts empty; strategies in FoundingCinematic seed opening LPs.
    lps: [],                   // [{ id, allocation, joinedAt }]
    redeemedLpIds: [],         // LPs who've left — can't re-offer
    declinedLpIds: [],         // offers the player passed on — cooldown 1 day
    warnedLpIds: [],           // LPs who've already issued a redemption letter
    pendingLpLetter: null,     // { kind: 'redemption'|'offer', lpId, drawdown? }
    peakAum: startCash,        // high-water mark for drawdown calc
    crossedAumTiers: [],       // year-end letter tiers already fired
    pendingYearEndLetter: null, // { aum, tier, firedAt }
    unlockedOfficeKeys: ['london'], // AUM-gated unlock memory
    pendingOfficeUnlock: null, // { key, firedAt } — letter card to accept
    lastRegulatorVisitAt: Date.now(),
  }

  // Seed strategy LPs onto the cap table. Each anchor LP commits 5% of
  // their full allocation up-front — the rest is earned as prestige rises
  // and the LP makes a follow-on offer.
  if (strategy?.starting?.lpIds?.length) {
    let withLps = base
    for (const lpId of strategy.starting.lpIds) {
      const lp = lpById(lpId)
      if (!lp) continue
      const anchor = Math.round(lp.allocation * 0.05)
      withLps = addLp(withLps, lpId, anchor)
    }
    return withLps
  }
  return base
}

// Old saves predate prestige/incident state. Backfill defaults so the engine
// and UI can read them unconditionally.
export function migrateFirm(state) {
  if (!state) return state
  return {
    ...state,
    prestige: state.prestige ?? 0,
    hireQualityBias: state.hireQualityBias ?? 0,
    rivalMoves: state.rivalMoves ?? [],
    pendingIncident: state.pendingIncident ?? null,
    pendingRecap: state.pendingRecap ?? null,
    lps: state.lps ?? [],
    redeemedLpIds: state.redeemedLpIds ?? [],
    declinedLpIds: state.declinedLpIds ?? [],
    warnedLpIds: state.warnedLpIds ?? [],
    pendingLpLetter: state.pendingLpLetter ?? null,
    peakAum: state.peakAum ?? state.aum ?? 0,
    crossedAumTiers: state.crossedAumTiers ?? [],
    unlockedOfficeKeys: state.unlockedOfficeKeys ?? (state.offices || []).map(o => o.key),
    pendingOfficeUnlock: state.pendingOfficeUnlock ?? null,
    pendingYearEndLetter: state.pendingYearEndLetter ?? null,
    lastRegulatorVisitAt: state.lastRegulatorVisitAt ?? Date.now(),
  }
}

// ── Rival AUM ticking ───────────────────────────────────────────────────────

// Rivals grow with small per-second variance so the leaderboard feels alive.
export function tickRivals(state, secondsElapsed) {
  if (!state.rivals || state.rivals.length === 0) return state
  const rivals = state.rivals.map(r => {
    // Slight random variance — sometimes rivals have bad weeks too
    const variance = 0.85 + Math.random() * 0.30   // 0.85x to 1.15x
    return { ...r, aum: r.aum + r.growthPerSec * secondsElapsed * variance }
  })
  return { ...state, rivals }
}

// Returns sorted [player + rivals] by AUM, with position assigned.
export function getLeaderboard(state) {
  const playerEntry = {
    id: '__player__',
    name: state.firmName,
    founder: state.founderProfile?.name || 'Founder',
    aum: state.aum,
    isPlayer: true,
    color: '#C8A84B',
    flavour: 'You.',
  }
  const rivalEntries = (state.rivals || []).map(r => {
    const t = rivalById(r.id)
    return {
      id: r.id,
      name: t?.name || r.id,
      founder: t?.founder || '',
      aum: r.aum,
      isPlayer: false,
      color: t?.color || '#A0AEC0',
      flavour: t?.flavour || '',
    }
  })
  const all = [...rivalEntries, playerEntry].sort((a, b) => b.aum - a.aum)
  return all.map((e, i) => ({ ...e, position: i + 1 }))
}

// ── News events ──────────────────────────────────────────────────────────────

const NEWS_INTERVAL_MIN = 60_000   // 60s
const NEWS_INTERVAL_MAX = 150_000  // 150s

// Returns updated state after firing/expiring news for the elapsed window.
// Each new news event arrives with a reaction window — the player must pick
// Long / Hedge / Short within NEWS_REACTION_WINDOW_MS. If they don't, the
// reaction auto-resolves to 'flat' (neutral, no impact).
export function tickNews(state, secondsElapsed) {
  const now = Date.now()
  // Expire any news whose duration has passed
  let active = (state.activeNews || []).filter(n => (n.expiresAt || 0) > now)
  // Auto-resolve any pending reactions whose deadline passed → 'flat'
  active = active.map(n => {
    if (n.reaction == null && (n.deadline || 0) <= now) {
      return { ...n, reaction: 'flat' }
    }
    return n
  })

  let nextNewsAt = state.nextNewsAt || (now + NEWS_INTERVAL_MIN)
  let log = state.newsLog || []

  // Fire as many news events as the elapsed window justifies. Cap at 6.
  let fired = 0
  while (now >= nextNewsAt && fired < 6) {
    const ev = rollNewsEvent()
    if (ev) {
      const startedAt = nextNewsAt
      const expiresAt = startedAt + ev.duration * 1000
      const deadline  = startedAt + NEWS_REACTION_WINDOW_MS
      // Skip if already in active set
      if (!active.some(a => a.id === ev.id)) {
        active = [...active, {
          id: ev.id,
          startedAt,
          expiresAt,
          deadline,
          // If the news fired in the past (offline catch-up), auto-flat the
          // reaction so it doesn't block future news with a stale prompt.
          reaction: now > deadline ? 'flat' : null,
        }]
        log = [...log.slice(-19), { id: ev.id, startedAt }]
      }
    }
    nextNewsAt = nextNewsAt + (NEWS_INTERVAL_MIN + Math.random() * (NEWS_INTERVAL_MAX - NEWS_INTERVAL_MIN))
    fired++
  }
  active = active.filter(n => (n.expiresAt || 0) > now)

  return { ...state, activeNews: active, nextNewsAt, newsLog: log }
}

// Player picks how to trade an active news event. Locks the reaction in for
// the duration; can't be changed once committed. Awards an instant cash
// "snap" bonus or penalty so the player feels the call immediately.
// Also tracks reaction streak — consecutive correct calls build a multiplier.
export function applyReaction(state, newsId, reaction) {
  const idx = (state.activeNews || []).findIndex(n => n.id === newsId)
  if (idx < 0) return state
  const news = state.activeNews[idx]
  if (news.reaction != null) return state                  // already decided
  const evDef = NEWS_EVENTS.find(n => n.id === newsId)
  if (!evDef) return state
  const futureMul = resolveNewsMultiplier({ reaction }, evDef)
  const r = rates(state)

  // Streak: a "win" extends the streak; a "loss" or "flat" breaks it.
  // Hedges are neutral (don't break, don't extend).
  const isWin   = futureMul > 1.05
  const isLoss  = futureMul < 0.95
  const prevStreak = state.reactionStreak || 0
  const streak = isWin ? prevStreak + 1
              : isLoss ? 0
              : prevStreak
  // Streak amplifies the snap bonus: +10% per streak step, capped at 2.5x
  const streakBonus = Math.min(2.5, 1 + (streak > 1 ? (streak - 1) * 0.10 : 0))
  const snap = r.revPerSec * 5 * (futureMul - 1) * streakBonus

  return {
    ...state,
    cash: +(state.cash + snap).toFixed(2),
    aum:  +(state.aum  + snap).toFixed(2),
    activeNews: state.activeNews.map((n, i) => i === idx ? { ...n, reaction, snap } : n),
    reactionStreak: streak,
    bestReactionStreak: Math.max(state.bestReactionStreak || 0, streak),
  }
}

// Look up the multiplier for a commodity given the firm's active news.
// Now reaction-aware: uses resolveNewsMultiplier so unanswered news is
// neutral until the player decides Long/Hedge/Short/Flat.
function commodityNewsMultiplier(commodity, activeNews) {
  let mul = 1
  for (const a of (activeNews || [])) {
    const def = NEWS_EVENTS.find(n => n.id === a.id)
    if (!def) continue
    if (def.commodity === commodity || def.commodity === '*') {
      mul *= resolveNewsMultiplier(a, def)
    }
  }
  return mul
}

// ── Office expansion (AUM-gated) ────────────────────────────────────────────
// Offices used to cost cash. Now they're gated by AUM milestones: a letter
// card fires when the firm crosses a threshold, and the player accepts to
// open the desk. No cash outlay — at scale, opening Geneva is a strategic
// choice, not a budget line.

function attachOffice(state, key) {
  const catalog = officeByKey(key)
  if (!catalog) return state
  if ((state.offices || []).some(o => o.key === key)) return state
  const newOffice = {
    key: catalog.key,
    label: catalog.desk,
    slots: catalog.slots,
    specialization: catalog.specialization,
    unlocked: true,
    openedAt: Date.now(),
  }
  return {
    ...state,
    offices: [...(state.offices || []), newOffice],
    unlockedOfficeKeys: [...new Set([...(state.unlockedOfficeKeys || []), key])],
  }
}

// Legacy entrypoint — still called from places that haven't migrated. Now
// behaves as a free, AUM-only unlock so old callers don't break.
export function unlockOffice(state, key) {
  return attachOffice(state, key)
}

export function acceptOfficeUnlock(state) {
  const pending = state.pendingOfficeUnlock
  if (!pending) return state
  const u = unlockByKey(pending.key)
  if (!u) return { ...state, pendingOfficeUnlock: null }
  const next = attachOffice(state, pending.key)
  return {
    ...next,
    pendingOfficeUnlock: null,
    prestige: (next.prestige || 0) + 4,
    rivalMoves: [
      ...(next.rivalMoves || []),
      {
        id: `office-${pending.key}-${Date.now()}`,
        rivalId: null,
        rivalName: 'Expansion',
        rivalAccent: '#C8A84B',
        kind: 'office',
        text: `${u.headline.replace(/\.$/,'')} — desk opened.`,
        t: Date.now(),
      },
    ].slice(-24),
  }
}

export function declineOfficeUnlock(state) {
  return { ...state, pendingOfficeUnlock: null }
}

function checkOfficeUnlock(state) {
  if (state.pendingOfficeUnlock) return state
  const u = nextOfficeUnlock(state)
  if (!u) return state
  return {
    ...state,
    pendingOfficeUnlock: { key: u.key, firedAt: Date.now() },
  }
}

// ── Year-end firm letter ────────────────────────────────────────────────────
// Fires on first crossing of each YEAR_END_TIERS threshold. Each tier fires
// once and only once; crossedAumTiers gates re-firing.

function checkYearEndLetter(state) {
  if (state.pendingYearEndLetter) return state
  const crossed = state.crossedAumTiers || []
  for (const t of YEAR_END_TIERS) {
    if (state.aum >= t.aum && !crossed.includes(t.aum)) {
      return {
        ...state,
        pendingYearEndLetter: { aum: t.aum, firedAt: Date.now() },
        crossedAumTiers: [...crossed, t.aum],
      }
    }
  }
  return state
}

export function dismissYearEndLetter(state) {
  if (!state.pendingYearEndLetter) return state
  return { ...state, pendingYearEndLetter: null }
}

// ── Regulator scheduling ───────────────────────────────────────────────────
// At higher tiers the regulator visits on a fixed cadence. When a visit is
// due we surface it through the existing incident system (regulator_visit
// card already lives in incidents.js) so the player decides cooperate /
// lawyer up / stonewall, exactly as they would for a random scandal.

function checkRegulatorVisit(state) {
  if (state.pendingIncident) return state
  const interval = regulatorIntervalDays(state.aum || 0)
  if (!isFinite(interval)) return state
  const last = state.lastRegulatorVisitAt || state.foundedAt || Date.now()
  const elapsedDays = (Date.now() - last) / 86_400_000
  if (elapsedDays < interval) return state
  return {
    ...state,
    pendingIncident: { id: 'regulator_visit', firedAt: Date.now() },
    lastRegulatorVisitAt: Date.now(),
  }
}

// ── Hire / fire / refresh actions ────────────────────────────────────────────

// Returns { officeKey, used, slots, free } for each unlocked office.
export function officeCapacity(state) {
  return (state.offices || []).map(o => {
    const used = (state.traders || []).filter(t => (t.officeKey || state.offices?.[0]?.key) === o.key).length
    return { officeKey: o.key, label: o.label, used, slots: o.slots, free: Math.max(0, (o.slots || 0) - used) }
  })
}

// Find any office with a free slot — used as default placement when caller
// doesn't specify which desk to assign the new hire to.
export function firstFreeOfficeKey(state) {
  const cap = officeCapacity(state)
  const open = cap.find(c => c.free > 0)
  return open ? open.officeKey : null
}

export function hireTrader(state, candidateId, officeKey) {
  const candidate = (state.hireRoster || []).find(c => c.id === candidateId)
  if (!candidate) return state
  const fee = hireFee(candidate)
  if (state.cash < fee) return state    // can't afford the hire fee

  const targetKey = officeKey || firstFreeOfficeKey(state)
  if (!targetKey) return state          // no office has a free slot

  // Verify the chosen office actually has a free slot.
  const cap = officeCapacity(state).find(c => c.officeKey === targetKey)
  if (!cap || cap.free <= 0) return state

  return {
    ...state,
    cash: state.cash - fee,
    aum: state.aum - fee,
    traders: [
      ...(state.traders || []),
      { ...candidate, officeKey: targetKey, hiredAt: Date.now() },
    ],
    hireRoster: (state.hireRoster || []).filter(c => c.id !== candidateId),
  }
}

export function fireTrader(state, traderId) {
  const trader = (state.traders || []).find(t => t.id === traderId)
  if (!trader) return state
  const sev = severanceFor(trader)
  return {
    ...state,
    cash: state.cash - sev,
    aum: state.aum - sev,
    traders: (state.traders || []).filter(t => t.id !== traderId),
  }
}

// ── Trader training ─────────────────────────────────────────────────────────
// Spend cash to push a trader's skill up by +0.5. When they cross a tier
// threshold, their tier label/colour upgrade. Salary scales with the new tier.

export function trainCostFor(trader) {
  // Cost grows with tier and current skill — training a Star is brutal.
  const base = (trader?.salary || 50_000) * 0.30
  return Math.round(base + Math.pow(trader?.skill || 1, 2) * 800)
}

// Lookup a tier label for a given skill value.
function tierForSkill(skill) {
  for (let i = TRADER_TIERS.length - 1; i >= 0; i--) {
    const t = TRADER_TIERS[i]
    if (skill >= t.skillRange[0]) return t
  }
  return TRADER_TIERS[0]
}

export function trainTrader(state, traderId) {
  const trader = (state.traders || []).find(t => t.id === traderId)
  if (!trader) return state
  if ((trader.skill || 0) >= 11) return state           // already maxed
  const cost = trainCostFor(trader)
  if (state.cash < cost) return state                    // can't afford

  const newSkill = Math.min(11, +(trader.skill + 0.5).toFixed(2))
  const newTier  = tierForSkill(newSkill)
  // If the tier changed, salary moves up to the new tier's mid-range.
  let newSalary = trader.salary
  if (newTier.key !== trader.tierKey) {
    const [lo, hi] = newTier.salaryRange
    newSalary = Math.round((lo + hi) / 2)
  }

  return {
    ...state,
    cash: state.cash - cost,
    aum: state.aum - cost,
    traders: (state.traders || []).map(t => t.id === traderId
      ? {
          ...t,
          skill: newSkill,
          tierKey: newTier.key,
          tierLabel: newTier.label,
          tierColor: newTier.color,
          salary: newSalary,
        }
      : t,
    ),
  }
}

export function refreshRoster(state) {
  if (state.cash < REFRESH_FEE) return state
  return {
    ...state,
    cash: state.cash - REFRESH_FEE,
    aum: state.aum - REFRESH_FEE,
    hireRoster: generateRoster(),
    rosterSeenAt: Date.now(),
  }
}

// ── Tick / earnings calculation ──────────────────────────────────────────────

// Per-trader contribution. Steeper skill curve + bigger base so early
// progress is visible and high-tier traders feel disproportionately valuable.
//   - Specialization bonus when trader spec matches office spec
//   - Active news multiplier for that commodity (reaction-aware)
//   - Global market multiplier
export function traderRevPerSec(trader, state) {
  const officeKey = trader.officeKey || (state.offices?.[0]?.key)
  const office = (state.offices || []).find(o => o.key === officeKey)
  const specMatch = office && office.specialization === trader.specialization
  const specMul = specMatch ? (1 + SPECIALIZATION_BONUS) : 1
  const newsMul = commodityNewsMultiplier(trader.specialization, state.activeNews)
  // junior 4 → £112/s · senior 8 → £448/s · star 9 → £567/s · legend 11 → £847/s
  // Calibrated so a built-out firm sits on the rival scale (5.2k–26k/sec).
  return Math.pow(trader.skill, 2.0) * 7.0 * specMul * newsMul * (state.marketMultiplier || 1)
}

// Per-second revenue and salary cost for the firm's current state.
export function rates(state) {
  let revPerSec = 0
  let salaryPerSec = 0
  for (const t of (state.traders || [])) {
    revPerSec += traderRevPerSec(t, state)
    salaryPerSec += (t.salary || 0) / SECONDS_PER_YEAR
  }
  return {
    revPerSec: +revPerSec.toFixed(2),
    salaryPerSec: +salaryPerSec.toFixed(2),
    netPerSec: +(revPerSec - salaryPerSec).toFixed(2),
  }
}

// Apply elapsed seconds of revenue/salary to the firm.
// Also ticks news events and rival firms so the world keeps moving offline.
// Appends an AUM snapshot to history so the live chart has data to draw.
export function applyElapsed(state, secondsElapsed) {
  const seconds = Math.max(0, Math.min(secondsElapsed, OFFLINE_CAP_SECONDS))
  const beforeAum = state.aum
  // Sequence: news → rivals → revenue (so revenue uses current news multipliers)
  const withNews   = tickNews(state, seconds)
  const withRivals = tickRivals(withNews, seconds)
  const r = rates(withRivals)
  const revenue = r.revPerSec * seconds
  const salaries = r.salaryPerSec * seconds
  const net = revenue - salaries
  const newAum = +(withRivals.aum + net).toFixed(2)
  // Capped history: keep ~last 200 samples (about 16 minutes at 5s commits)
  const history = [...(withRivals.aumHistory || []), { t: Date.now(), aum: newAum }].slice(-200)

  // Narrative layer: roll for rival moves + (rarely) an incident over the
  // elapsed window. Build a recap when the gap is long enough to be a story.
  // Rival move rate scales with tier — at colossus you have a target on you
  // and the street hunts you more often than it ignores you.
  const elapsedMin = seconds / 60
  const aggression = rivalAggressionMultiplier(state.aum || 0)
  const moveCount = Math.min(
    MAX_RIVAL_MOVES_PER_GAP,
    bernoulliCount(elapsedMin * RIVAL_MOVE_PROB_PER_MINUTE * aggression),
  )
  const newMoves = []
  for (let i = 0; i < moveCount; i++) newMoves.push(rollRivalMove())
  const rivalMoves = [...(withRivals.rivalMoves || []), ...newMoves].slice(-24)

  // Only roll a fresh incident if (a) the gap is long enough to feel like an
  // away-window, and (b) one isn't already pending. Live-play 5s ticks are
  // skipped — incidents are a return-screen story beat by design.
  let pendingIncident = withRivals.pendingIncident
  if (!pendingIncident && seconds >= MIN_ELAPSED_FOR_RECAP_SEC) {
    const incidentChance = 1 - Math.pow(1 - INCIDENT_PROB_PER_MINUTE, elapsedMin)
    if (Math.random() < incidentChance) {
      const ev = rollIncident()
      if (ev) pendingIncident = { id: ev.id, firedAt: Date.now() }
    }
  }

  const next = {
    ...withRivals,
    cash: +(withRivals.cash + net).toFixed(2),
    aum:  newAum,
    peakAum: Math.max(withRivals.peakAum || 0, newAum),
    totalRevenue:  +(withRivals.totalRevenue  + revenue).toFixed(2),
    totalSalaries: +(withRivals.totalSalaries + salaries).toFixed(2),
    aumHistory: history,
    rivalMoves,
    pendingIncident,
    lastTick: Date.now(),
  }

  // A recap only makes sense for gaps that feel like "I left and came back".
  if (seconds >= MIN_ELAPSED_FOR_RECAP_SEC) {
    next.pendingRecap = buildRecap({
      stateBefore: state,
      stateAfter: next,
      seconds,
      newMoves,
      beforeAum,
    })
  }

  // LP letter check runs every tick — drawdown letters fire immediately,
  // offer letters roll at low cadence inside checkLpLetters. Year-end fires
  // on tier crossings; office unlock follows; regulator visits only after
  // nothing else is pending so the player sees one card at a time.
  return checkRegulatorVisit(
    checkOfficeUnlock(
      checkYearEndLetter(
        checkLpLetters(next),
      ),
    ),
  )
}

// Independent Bernoulli trials at rate `expected`, returned as integer count.
// Used so a 90-minute idle window can produce multiple rival moves but a
// 2-minute one almost never does.
function bernoulliCount(expected) {
  if (expected <= 0) return 0
  let count = 0
  let remaining = expected
  while (remaining > 0) {
    const p = Math.min(1, remaining)
    if (Math.random() < p) count++
    remaining -= 1
  }
  return count
}

// Build the story payload shown on the return screen. Three lines:
// best hire's day · biggest cost / loss · one rival move. Plus the net delta.
function buildRecap({ stateBefore, stateAfter, seconds, newMoves, beforeAum }) {
  const traders = stateAfter.traders || []
  let bestHire = null
  let bestEarned = 0
  for (const t of traders) {
    const earned = traderRevPerSec(t, stateAfter) * seconds
    if (earned > bestEarned) {
      bestEarned = earned
      bestHire = {
        traderId: t.id,
        name: t.name,
        specializationLabel: t.specializationLabel,
        tierLabel: t.tierLabel,
        earned: Math.round(earned),
      }
    }
  }

  let biggestCost = null
  let costMax = 0
  for (const t of traders) {
    const cost = (t.salary || 0) / SECONDS_PER_YEAR * seconds
    if (cost > costMax) {
      costMax = cost
      biggestCost = {
        traderId: t.id,
        name: t.name,
        tierLabel: t.tierLabel,
        cost: Math.round(cost),
      }
    }
  }

  const rivalMove = newMoves.length > 0 ? newMoves[newMoves.length - 1] : null

  return {
    awayMs: seconds * 1000,
    builtAt: Date.now(),
    delta: +(stateAfter.aum - beforeAum).toFixed(2),
    bestHire,
    biggestCost,
    rivalMove,
  }
}

// ── LP letters / cap-table actions ──────────────────────────────────────────

// Add a new LP allocation to the cap table — used by FoundingCinematic to
// seed opening LPs, and by acceptLpOffer when the player accepts a letter.
export function addLp(state, lpId, allocationOverride = null) {
  const def = lpById(lpId)
  if (!def) return state
  if ((state.lps || []).some(l => l.id === lpId)) return state
  const allocation = allocationOverride ?? def.allocation
  return {
    ...state,
    aum: +(state.aum + allocation).toFixed(2),
    cash: +(state.cash + allocation).toFixed(2),
    peakAum: Math.max(state.peakAum || 0, state.aum + allocation),
    lps: [...(state.lps || []), { id: lpId, allocation, joinedAt: Date.now() }],
    redeemedLpIds: (state.redeemedLpIds || []).filter(id => id !== lpId),
    declinedLpIds: (state.declinedLpIds || []).filter(id => id !== lpId),
  }
}

// Remove an LP from the cap table at a haircut percentage (0 = full payout,
// 0.5 = they only pull half). Records them in redeemedLpIds so we never
// re-offer.
function removeLp(state, lpId, haircut = 0) {
  const slot = (state.lps || []).find(l => l.id === lpId)
  if (!slot) return state
  const withdrawn = slot.allocation * (1 - haircut)
  return {
    ...state,
    aum: +(state.aum - withdrawn).toFixed(2),
    cash: +(state.cash - withdrawn).toFixed(2),
    lps: (state.lps || []).filter(l => l.id !== lpId),
    redeemedLpIds: [...(state.redeemedLpIds || []), lpId],
    warnedLpIds: (state.warnedLpIds || []).filter(id => id !== lpId),
  }
}

// Player response to a pending letter. choiceKey is one of:
//   redemption → 'accept' | 'negotiate' | 'fight'
//   offer      → 'accept' | 'decline'
export function resolveLpLetter(state, choiceKey) {
  const letter = state.pendingLpLetter
  if (!letter) return state
  const def = lpById(letter.lpId)
  if (!def) return { ...state, pendingLpLetter: null }

  if (letter.kind === 'redemption') {
    if (choiceKey === 'accept') {
      // Full redemption. Clean. Small prestige bump for paying on demand.
      const next = removeLp(state, letter.lpId, 0)
      return {
        ...next,
        prestige: (next.prestige || 0) + 2,
        pendingLpLetter: null,
        rivalMoves: appendStreetMove(next, `${def.name} redeemed their allocation.`, def.accent),
      }
    }
    if (choiceKey === 'negotiate') {
      // 50% redemption. They stay on at half size. Costs prestige.
      const slot = (state.lps || []).find(l => l.id === letter.lpId)
      if (!slot) return { ...state, pendingLpLetter: null }
      const reduced = Math.round(slot.allocation * 0.5)
      const withdrawn = slot.allocation - reduced
      return {
        ...state,
        aum: +(state.aum - withdrawn).toFixed(2),
        cash: +(state.cash - withdrawn).toFixed(2),
        lps: (state.lps || []).map(l => l.id === letter.lpId ? { ...l, allocation: reduced } : l),
        warnedLpIds: [...new Set([...(state.warnedLpIds || []), letter.lpId])],
        prestige: (state.prestige || 0) - 1,
        pendingLpLetter: null,
        rivalMoves: appendStreetMove(state, `${def.name} cut their allocation in half.`, def.accent),
      }
    }
    if (choiceKey === 'fight') {
      // Invoke gate clause. LP stays full but you take a prestige hit and
      // risk a follow-on letter from another LP next checkup.
      return {
        ...state,
        warnedLpIds: [...new Set([...(state.warnedLpIds || []), letter.lpId])],
        prestige: (state.prestige || 0) - 6,
        pendingLpLetter: null,
        rivalMoves: appendStreetMove(state, `${def.name} was gated. The street noticed.`, '#FC8181'),
      }
    }
  }

  if (letter.kind === 'offer') {
    if (choiceKey === 'accept') {
      const next = addLp(state, letter.lpId)
      return {
        ...next,
        pendingLpLetter: null,
        rivalMoves: appendStreetMove(next, `${def.name} joined the cap table.`, def.accent),
      }
    }
    if (choiceKey === 'decline') {
      return {
        ...state,
        declinedLpIds: [...new Set([...(state.declinedLpIds || []), letter.lpId])],
        pendingLpLetter: null,
      }
    }
  }
  return { ...state, pendingLpLetter: null }
}

// Push a one-line move into the event-log feed. Shared by LP + office events.
function appendStreetMove(state, text, accent = '#C8A84B') {
  return [
    ...(state.rivalMoves || []),
    {
      id: `lp-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
      rivalId: null,
      rivalName: 'Cap table',
      rivalAccent: accent,
      kind: 'lp',
      text,
      t: Date.now(),
    },
  ].slice(-24)
}

// Debug-only — knocks AUM down by `pct` so the player can step through a
// redemption letter without waiting on a market event. Runs the letter
// check inline so the card appears immediately rather than on the next tick.
export function debugTriggerDrawdown(state, pct = 0.15) {
  const drop = state.aum * pct
  const dropped = {
    ...state,
    aum: +(state.aum - drop).toFixed(2),
    cash: +(state.cash - drop).toFixed(2),
  }
  return checkLpLetters(dropped)
}

// Debug-only — pushes AUM up by `amount` so office-unlock + year-end-letter
// thresholds are easy to cross without grinding revenue.
export function debugBoostAum(state, amount = 25_000_000) {
  const next = {
    ...state,
    cash: +(state.cash + amount).toFixed(2),
    aum: +(state.aum + amount).toFixed(2),
    peakAum: Math.max(state.peakAum || 0, (state.aum || 0) + amount),
  }
  return checkOfficeUnlock(checkYearEndLetter(next))
}

// Called after every tick to surface a pending letter if one is warranted.
// Only one letter at a time so the player never sees a stack of cards.
function checkLpLetters(state) {
  if (state.pendingLpLetter) return state
  const redeemingId = rollRedemptionLetter(state)
  if (redeemingId) {
    const peak = state.peakAum || state.aum || 1
    const drawdown = Math.max(0, (peak - state.aum) / peak)
    return {
      ...state,
      pendingLpLetter: { kind: 'redemption', lpId: redeemingId, drawdown, firedAt: Date.now() },
    }
  }
  // Lower-cadence offer rolls — only ~1 in 8 ticks even when eligible, so the
  // player isn't drowning in offer letters as prestige climbs.
  if (Math.random() < 0.12) {
    const offeredId = rollNewLpOffer(state)
    if (offeredId) {
      return {
        ...state,
        pendingLpLetter: { kind: 'offer', lpId: offeredId, firedAt: Date.now() },
      }
    }
  }
  return state
}

// ── Incident resolution / debug ────────────────────────────────────────────

// Apply a player's choice for the currently pending incident. Clears the
// pending card and writes a one-line outcome into rivalMoves so the live
// feed picks it up.
export function resolveIncident(state, choiceKey) {
  const pending = state.pendingIncident
  if (!pending) return state
  const def = incidentById(pending.id)
  if (!def) return { ...state, pendingIncident: null }
  const choice = def.choices.find(c => c.key === choiceKey)
  if (!choice) return state

  const applied = applyIncidentOutcome(state, choice.outcome)
  return {
    ...applied,
    pendingIncident: null,
    rivalMoves: [
      ...(state.rivalMoves || []),
      {
        id: `incident-${pending.id}-${Date.now()}`,
        rivalId: null,
        rivalName: 'Firm',
        rivalAccent: '#C8A84B',
        kind: 'incident',
        text: choice.outcome.line,
        t: Date.now(),
      },
    ].slice(-24),
  }
}

// Clear the pending recap (called when the player dismisses the return screen).
export function dismissRecap(state) {
  if (!state.pendingRecap) return state
  return { ...state, pendingRecap: null }
}

// Debug-only helper used by the dev incident-trigger button. Forces a fresh
// incident card so the player can step through the choice flow without
// waiting on the random roll.
export function debugTriggerIncident(state, id) {
  const ev = id ? incidentById(id) : rollIncident()
  if (!ev) return state
  return { ...state, pendingIncident: { id: ev.id, firedAt: Date.now() } }
}

// Catch up since the last save — used on app load / mode entry.
export function catchUpOnLoad(state) {
  if (!state) return state
  const now = Date.now()
  const elapsed = Math.max(0, Math.floor((now - (state.lastTick || now)) / 1000))
  if (elapsed === 0) return state
  return applyElapsed(state, elapsed)
}

// ── Persistence ──────────────────────────────────────────────────────────────

export function saveFirm(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, lastTick: Date.now() }))
  } catch (e) { console.warn('firm save failed', e) }
}

export function loadFirm() {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    return raw ? migrateFirm(JSON.parse(raw)) : null
  } catch { return null }
}

export function clearFirm() {
  try { localStorage.removeItem(SAVE_KEY) } catch {}
}

// ── Helpers exposed to UI ────────────────────────────────────────────────────

export function fmtCash(n, opts = {}) {
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(n)
  if (abs >= 1_000_000_000) return `${sign}£${(abs / 1_000_000_000).toFixed(2)}b`
  if (abs >= 1_000_000)     return `${sign}£${(abs / 1_000_000).toFixed(2)}m`
  if (abs >= 1_000)         return `${sign}£${(abs / 1_000).toFixed(opts.decimals ?? 1)}k`
  return `${sign}£${abs.toFixed(opts.decimals ?? 2)}`
}
