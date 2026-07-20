// Meta-progression — persists across runs in localStorage.
// Tracks run history and computes unlock tiers gating archetypes, cities,
// modifiers, and starting bonuses.

import { totalScoreMultiplier } from '../data/runModifiers.js'

const STORAGE_KEY = 'commodex_meta_progression'

const DEFAULT_META = {
  totalRuns: 0,
  runsCompleted: 0,
  totalCareerPoints: 0,
  bestRank: null,         // rank id, e.g. 'partner'
  bestRankTier: 0,        // numeric tier 0..7
  bestEquity: 0,
  longestRun: 0,          // days
  history: []             // [{archetypeId, modifierIds, cityId, finalRank, days, equity, points, reason, ts}]
}

// ---- Rank tier mapping (numeric weight for scoring + comparison) ----
// Must match the real ladder order in engine/ranks.js RANKS exactly — this
// used to list junior below analyst (backwards: junior is the higher rank)
// and included 'director'/'md', two ids that don't exist in RANKS at all.
const RANK_TIERS = {
  intern: 1,
  graduate: 2,
  analyst: 3,
  junior: 4,
  trader: 5,
  senior: 6,
  vp: 7,
  partner: 8
}
function rankTier(rankId) { return RANK_TIERS[rankId] || 1 }

// ---- Storage helpers ----
export function loadMeta() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_META }
    const parsed = JSON.parse(raw)
    return { ...DEFAULT_META, ...parsed }
  } catch {
    return { ...DEFAULT_META }
  }
}

export function saveMeta(meta) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(meta))
  } catch (e) {
    console.warn('[metaProgression] save failed', e)
  }
}

export function resetMeta() {
  try { localStorage.removeItem(STORAGE_KEY) } catch {}
}

// ---- Scoring ----
// runResult: {
//   archetypeId, modifierIds, cityId,
//   finalRank, days, equity, startEquity, reason
// }
export function awardPointsForRun(runResult) {
  if (!runResult) return 0
  const tier = rankTier(runResult.finalRank)
  const days = Math.max(1, runResult.days || 0)
  const startEq = runResult.startEquity || 50_000
  const pnl = (runResult.equity || 0) - startEq
  const pnlPct = pnl / startEq

  // P&L bracket (multiplier on top of base):
  //   <-50% : 0.5x   -50..0%: 0.8x   0..50%: 1.0x   50..200%: 1.5x   >200%: 2.0x
  let pnlMul
  if (pnlPct < -0.5)        pnlMul = 0.5
  else if (pnlPct < 0)      pnlMul = 0.8
  else if (pnlPct < 0.5)    pnlMul = 1.0
  else if (pnlPct < 2.0)    pnlMul = 1.5
  else                      pnlMul = 2.0

  // Base = rankTier * sqrt(days) * 8  (rewards depth + survival)
  const base = tier * Math.sqrt(days) * 8

  const modMul = totalScoreMultiplier(runResult.modifierIds || [])

  // Reason bonuses: retiring at the top is worth more than going bust.
  const reasonMul =
    runResult.reason === 'retired' ? 1.5 :
    runResult.reason === 'bankrupt' ? 0.7 :
    runResult.reason === 'fired' ? 0.6 :
    1.0

  return Math.round(base * pnlMul * modMul * reasonMul)
}

// ---- Recording a run ----
export function recordRunResult(runResult) {
  const meta = loadMeta()
  const points = awardPointsForRun(runResult)
  const tier = rankTier(runResult.finalRank)

  meta.totalRuns += 1
  meta.runsCompleted += 1
  meta.totalCareerPoints += points
  if (tier > (meta.bestRankTier || 0)) {
    meta.bestRankTier = tier
    meta.bestRank = runResult.finalRank
  }
  if ((runResult.equity || 0) > (meta.bestEquity || 0)) {
    meta.bestEquity = runResult.equity
  }
  if ((runResult.days || 0) > (meta.longestRun || 0)) {
    meta.longestRun = runResult.days
  }

  meta.history = [
    ...(meta.history || []),
    {
      archetypeId: runResult.archetypeId,
      modifierIds: runResult.modifierIds || [],
      cityId: runResult.cityId,
      finalRank: runResult.finalRank,
      days: runResult.days,
      equity: runResult.equity,
      points,
      reason: runResult.reason,
      ts: Date.now()
    }
  ].slice(-50) // cap history at last 50 runs

  saveMeta(meta)
  return { meta, pointsAwarded: points }
}

// ---- Unlock tiers ----
export const UNLOCK_TIERS = [
  {
    threshold: 0,
    archetypes: ['instinct', 'analyst'],
    cities: ['LONDON'],
    modifiers: ['bear_market'],
    startingBonuses: []
  },
  {
    threshold: 100,
    archetypes: ['networker'],
    cities: ['GENEVA'],
    modifiers: [],
    startingBonuses: []
  },
  {
    threshold: 300,
    archetypes: ['mercenary'],
    cities: ['SINGAPORE'],
    modifiers: ['compliance_watch', 'tight_book'],
    startingBonuses: []
  },
  {
    threshold: 600,
    archetypes: ['quant'],
    cities: ['HOUSTON'],
    modifiers: ['solo_desk'],
    startingBonuses: []
  },
  {
    threshold: 1000,
    archetypes: [],
    cities: ['DUBAI'],
    modifiers: ['fast_markets', 'iron_stomach'],
    startingBonuses: ['veteran']
  },
  {
    threshold: 2000,
    archetypes: [],
    cities: [],
    modifiers: [],
    startingBonuses: ['legacy']
  }
]

export const STARTING_BONUSES = {
  veteran: {
    id: 'veteran',
    name: 'Veteran',
    description: '+5 to all starting stats.',
    apply(state) {
      const s = { ...state.stats }
      s.ret = (s.ret || 0) + 5
      s.risk = (s.risk || 0) + 5
      s.decision = (s.decision || 0) + 5
      s.knowledge = (s.knowledge || 0) + 5
      return { ...state, stats: s }
    }
  },
  legacy: {
    id: 'legacy',
    name: 'Legacy',
    description: '+$25,000 starting cash. +5 MD relationship.',
    apply(state) {
      const cash = (state.cash || 0) + 25_000
      const flags = { ...(state.flags || {}) }
      const mdRel = { ...(flags.mdRel || {}) }
      mdRel[state.cityId] = (mdRel[state.cityId] || 0) + 5
      flags.mdRel = mdRel
      return { ...state, cash, initialCash: cash, startingEquity: cash, flags }
    }
  }
}

export function getUnlockedItems(metaOrPoints) {
  const points = typeof metaOrPoints === 'number'
    ? metaOrPoints
    : (metaOrPoints?.totalCareerPoints || 0)
  const out = { archetypes: [], cities: [], modifiers: [], startingBonuses: [] }
  for (const tier of UNLOCK_TIERS) {
    if (points >= tier.threshold) {
      out.archetypes.push(...tier.archetypes)
      out.cities.push(...tier.cities)
      out.modifiers.push(...tier.modifiers)
      out.startingBonuses.push(...tier.startingBonuses)
    }
  }
  return out
}

// Returns { tier, nextThreshold, nextItems } for UI display.
export function getCurrentTierInfo(metaOrPoints) {
  const points = typeof metaOrPoints === 'number'
    ? metaOrPoints
    : (metaOrPoints?.totalCareerPoints || 0)
  let currentIdx = 0
  for (let i = 0; i < UNLOCK_TIERS.length; i++) {
    if (points >= UNLOCK_TIERS[i].threshold) currentIdx = i
  }
  const next = UNLOCK_TIERS[currentIdx + 1] || null
  return {
    tierIndex: currentIdx,
    points,
    threshold: UNLOCK_TIERS[currentIdx].threshold,
    nextThreshold: next?.threshold ?? null,
    nextItems: next || null
  }
}

export function unlockRequirementFor(kind, id) {
  for (const tier of UNLOCK_TIERS) {
    if ((tier[kind] || []).includes(id)) return tier.threshold
  }
  return 0
}
