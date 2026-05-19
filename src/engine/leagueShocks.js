/**
 * leagueShocks.js — Mid-season shock event system for Leagues mode.
 *
 * At a league's midpoint (default day 182 of 365), the host picks 3 of 6
 * shock templates. Members vote on one of those three. Once a majority is
 * reached (or 48 hours pass), the winning shock fires for every member on
 * their next day-step.
 *
 * Storage is localStorage-only (no backend). The vote object is keyed by
 * league id; the local player applies the shock to their own state when
 * they next open the league and the vote has resolved.
 */

// ─── Shock templates ─────────────────────────────────────────────────────────
// Each shock produces an APPLY_EVENT-shaped result: { varDelta, priceImpact,
// cascade, log }. Cascades stretch the impact across follow-up days so the
// shock feels like an unfolding story, not a one-day candle.

export const LEAGUE_SHOCKS = [
  {
    id: 'hormuz_blockade',
    name: 'Hormuz Blockade',
    category: 'energy',
    blurb: 'Iranian fast-attack boats close the Strait of Hormuz. Crude spikes; refiners scramble.',
    headline: 'STRAIT OF HORMUZ CLOSED — CRUDE GAPS HIGHER',
    body: 'Iran has closed the Strait of Hormuz to commercial shipping after a confrontation overnight. The chokepoint carries roughly one in five barrels of seaborne crude. Tanker rates are doubling intraday and refiners across Asia are calling around for alternative supply. Crude is up 18% over four sessions and rising.',
    summary: 'Crude +18% over 4 days. Tanker rates double. Refiners scramble.',
    result: {
      varDelta: { geo: 8, opec: 3 },
      priceImpact: { CRUDE: 0.10 },
      cascade: [
        { offset: 1, priceImpact: { CRUDE: 0.04, NATGAS: 0.012 }, log: 'Hormuz Day 2 — crude follow-through' },
        { offset: 2, priceImpact: { CRUDE: 0.025 }, log: 'Hormuz Day 3 — refiner panic buying' },
        { offset: 3, priceImpact: { CRUDE: 0.015 }, log: 'Hormuz Day 4 — strategic reserve releases announced' },
      ],
      log: 'LEAGUE SHOCK: Hormuz blockade — crude rallies hard',
    },
  },
  {
    id: 'fed_surprise_cut',
    name: 'Surprise Fed Cut',
    category: 'macro',
    blurb: 'Emergency 50bp cut between meetings. Gold rips; dollar craters.',
    headline: 'FED SLASHES 50BP INTER-MEETING — GOLD HITS ALL-TIME HIGH',
    body: 'In a move that caught the market entirely flat-footed, the Federal Reserve cut rates by 50 basis points between scheduled meetings. The dollar index is down 3% in a session that traders are calling generational. Gold is making new all-time highs. Real rates have collapsed.',
    summary: 'Gold +12%. USD -3%. Generational dollar selling.',
    result: {
      varDelta: { realRate: -1.5, usd: -3, cbBuying: 30, inflation: 0.4 },
      priceImpact: { GOLD: 0.08, COPPER: 0.025 },
      cascade: [
        { offset: 1, priceImpact: { GOLD: 0.025, COPPER: 0.015, CRUDE: 0.008 }, log: 'Post-cut: hard asset rotation accelerates' },
        { offset: 2, priceImpact: { GOLD: 0.015 }, log: 'Post-cut: central bank buying confirmed' },
      ],
      log: 'LEAGUE SHOCK: Surprise Fed cut — gold all-time high',
    },
  },
  {
    id: 'china_property_contagion',
    name: 'Chinese Property Contagion',
    category: 'macro',
    blurb: 'A top-5 developer misses a coupon. Base metals get destroyed.',
    headline: 'CHINA PROPERTY GIANT DEFAULTS — METALS COMPLEX COLLAPSES',
    body: 'A top-five Chinese property developer missed an offshore coupon payment overnight. The contagion has spread fast — three more names are wobbling, and the shadow-banking exposure is the unknown that is freezing the market. Copper and iron ore are pricing in a sharp slowdown in Chinese construction demand.',
    summary: 'Copper -22%. Iron ore -25%. Industrial demand outlook craters.',
    result: {
      varDelta: { pmi: -6, infra: -10, indDemand: -8 },
      priceImpact: { COPPER: -0.14 },
      cascade: [
        { offset: 1, priceImpact: { COPPER: -0.05 }, log: 'China contagion Day 2 — copper through the floor' },
        { offset: 2, priceImpact: { COPPER: -0.03 }, log: 'China contagion Day 3 — three more developers wobble' },
        { offset: 3, priceImpact: { COPPER: -0.02 }, log: 'China contagion Day 4 — LME inventories spike' },
      ],
      log: 'LEAGUE SHOCK: China property contagion — metals destroyed',
    },
  },
  {
    id: 'houthi_refinery_strike',
    name: 'Houthi Refinery Strike',
    category: 'energy',
    blurb: 'Drone swarm hits a major Saudi refining complex. Products spike.',
    headline: 'HOUTHI DRONES STRIKE SAUDI REFINING COMPLEX',
    body: 'Houthi forces have struck a major Saudi refining complex with a drone swarm overnight. Aramco confirms 1.8mb/d of refining capacity is offline for an indeterminate period. Gasoline and heating oil cracks have widened violently — physical traders cannot get product out of the Gulf.',
    summary: 'Gasoline +15%. Heating oil +12%. Cracks blow out.',
    result: {
      varDelta: { geo: 5, refinery: -8 },
      priceImpact: { CRUDE: 0.03, NATGAS: 0.008 },
      cascade: [
        { offset: 1, priceImpact: { CRUDE: 0.02, NATGAS: 0.012 }, log: 'Houthi strike Day 2 — product cracks widen' },
        { offset: 2, priceImpact: { CRUDE: 0.015 }, log: 'Houthi strike Day 3 — refinery offline confirmed weeks' },
      ],
      log: 'LEAGUE SHOCK: Houthi drone strike — Saudi refining hit',
    },
  },
  {
    id: 'opec_surprise_hike',
    name: 'OPEC Surprise Output Hike',
    category: 'energy',
    blurb: 'OPEC abandons cuts and adds 2mb/d. Crude bulls get steamrolled.',
    headline: 'OPEC ABANDONS CUTS — PRODUCTION HIKE OF 2MB/D',
    body: 'In a stunning reversal, OPEC has voted to abandon production cuts and add roughly 2mb/d of output back to the market. The decision came after a heated session in which Saudi Arabia threatened a price war. Crude has cratered 14% in a single session. Speculative longs are being unwound aggressively.',
    summary: 'Crude -14% in a session. Long positioning unwound.',
    result: {
      varDelta: { opec: -12, geo: -2 },
      priceImpact: { CRUDE: -0.10 },
      cascade: [
        { offset: 1, priceImpact: { CRUDE: -0.025 }, log: 'OPEC hike Day 2 — long positioning unwound' },
        { offset: 2, priceImpact: { CRUDE: -0.015 }, log: 'OPEC hike Day 3 — inventories build sharply' },
      ],
      log: 'LEAGUE SHOCK: OPEC abandons cuts — crude collapses',
    },
  },
  {
    id: 'drought_declaration',
    name: 'Drought Declaration',
    category: 'ags',
    blurb: 'USDA declares the worst drought in 40 years across the breadbasket.',
    headline: 'USDA DECLARES WORST DROUGHT IN 40 YEARS',
    body: 'The USDA has formally declared a Stage-4 drought across the central plains, the worst since the early eighties. Soil moisture is at multi-decade lows and the long-range forecast offers no relief. Wheat, corn and soybean prices are gapping limit-up; flour mills and food processors are scrambling for forward cover.',
    summary: 'Wheat +20%. Corn +18%. Soybean +15%. Limit-up moves.',
    result: {
      varDelta: { weather: -8, indDemand: -2 },
      priceImpact: { WHEAT: 0.12 },
      cascade: [
        { offset: 1, priceImpact: { WHEAT: 0.05 }, log: 'Drought Day 2 — wheat limit-up' },
        { offset: 2, priceImpact: { WHEAT: 0.03 }, log: 'Drought Day 3 — corn and soybean follow' },
        { offset: 3, priceImpact: { WHEAT: 0.015 }, log: 'Drought Day 4 — flour mills scramble for cover' },
      ],
      log: 'LEAGUE SHOCK: USDA drought declaration — grains explode',
    },
  },
]

export function getShock(id) {
  return LEAGUE_SHOCKS.find(s => s.id === id) || null
}

// ─── Online Phase 6-2: deterministic shock picker ──────────────────────────
// The original vote-based flow needs a host UI + member chat that the new
// Online Competitive Mode hasn't built yet. For now, pick ONE shock per
// league deterministically from (league.seed, theme.eventBias). Same league
// always gets the same shock, weighted by its theme.
export function pickShockForLeague(league, themeEventBias = null) {
  if (!league?.id) return null
  // Weighted pool by theme category bias (fallback: equal weights).
  const weighted = []
  for (const shock of LEAGUE_SHOCKS) {
    const bias = themeEventBias?.[shock.category] ?? 1
    const w = Math.max(0.1, bias)
    weighted.push({ shock, weight: w })
  }
  const totalWeight = weighted.reduce((s, x) => s + x.weight, 0)
  // Seed: combine league seed + a stable salt so the same league always
  // resolves the same shock, even if recomputed across page loads.
  const seed = (league.seed ?? 0) >>> 0
  const r = ((seed * 2654435761) >>> 0) / 0xFFFFFFFF
  let pickWeight = r * totalWeight
  for (const x of weighted) {
    pickWeight -= x.weight
    if (pickWeight <= 0) return x.shock
  }
  return weighted[weighted.length - 1].shock
}

// ─── Storage ─────────────────────────────────────────────────────────────────

const SHOCK_KEY_PREFIX = 'commodex_league_shock__'
const APPLIED_KEY_PREFIX = 'commodex_league_shock_applied__'

// Default midpoint in days-into-season (season is 365 days).
export const DEFAULT_MIDPOINT_DAY = 182

const VOTE_TIMEOUT_MS = 48 * 60 * 60 * 1000

function shockKey(leagueId) { return SHOCK_KEY_PREFIX + leagueId }
function appliedKey(leagueId) { return APPLIED_KEY_PREFIX + leagueId }

export function loadShockVote(leagueId) {
  if (!leagueId) return null
  try {
    const raw = localStorage.getItem(shockKey(leagueId))
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

export function saveShockVote(leagueId, vote) {
  if (!leagueId) return
  try {
    localStorage.setItem(shockKey(leagueId), JSON.stringify(vote))
  } catch (e) {
    console.warn('saveShockVote failed', e)
  }
}

export function clearShockVote(leagueId) {
  try {
    localStorage.removeItem(shockKey(leagueId))
    localStorage.removeItem(appliedKey(leagueId))
  } catch {}
}

// Has the local player already had this shock applied to their state?
export function isShockApplied(leagueId) {
  try {
    return localStorage.getItem(appliedKey(leagueId)) === '1'
  } catch { return false }
}

export function markShockApplied(leagueId) {
  try {
    localStorage.setItem(appliedKey(leagueId), '1')
  } catch {}
}

// ─── Midpoint detection ──────────────────────────────────────────────────────

const SEASON_START_DAY_INDEX = 365

export function midpointReached(state, league) {
  if (!state || !league) return false
  const midpoint = league.options?.midpointDay ?? DEFAULT_MIDPOINT_DAY
  const daysIn = (state.dayIndex || 0) - SEASON_START_DAY_INDEX
  return daysIn >= midpoint
}

// ─── Vote state machine ──────────────────────────────────────────────────────

// vote = {
//   phase: 'host_picking' | 'voting' | 'resolved',
//   hostPicks: [shockId, shockId, shockId],
//   votes: { [memberId]: shockId },
//   votingStartedAt: timestamp,
//   resolvedAt: timestamp,
//   winnerId: shockId,
// }

export function startVote(leagueId) {
  const existing = loadShockVote(leagueId)
  if (existing) return existing
  const vote = {
    phase: 'host_picking',
    hostPicks: [],
    votes: {},
    votingStartedAt: null,
    resolvedAt: null,
    winnerId: null,
  }
  saveShockVote(leagueId, vote)
  return vote
}

export function submitHostPicks(leagueId, shockIds) {
  if (!Array.isArray(shockIds) || shockIds.length !== 3) {
    throw new Error('Host must pick exactly 3 shocks')
  }
  const valid = shockIds.every(id => LEAGUE_SHOCKS.some(s => s.id === id))
  if (!valid) throw new Error('Invalid shock id')
  const vote = loadShockVote(leagueId) || startVote(leagueId)
  const updated = {
    ...vote,
    phase: 'voting',
    hostPicks: [...shockIds],
    votingStartedAt: Date.now(),
  }
  saveShockVote(leagueId, updated)
  return updated
}

export function castVote(leagueId, memberId, shockId, league) {
  const vote = loadShockVote(leagueId)
  if (!vote || vote.phase !== 'voting') return vote
  if (!vote.hostPicks.includes(shockId)) return vote
  const updated = {
    ...vote,
    votes: { ...vote.votes, [memberId]: shockId },
  }
  // Resolve if majority reached or timeout passed
  const resolution = checkResolution(updated, league)
  if (resolution.resolved) {
    updated.phase = 'resolved'
    updated.resolvedAt = Date.now()
    updated.winnerId = resolution.winnerId
  }
  saveShockVote(leagueId, updated)
  return updated
}

function checkResolution(vote, league) {
  const memberCount = league?.members?.length || 1
  const counts = {}
  for (const shockId of Object.values(vote.votes)) {
    counts[shockId] = (counts[shockId] || 0) + 1
  }
  const tallied = Object.entries(counts).sort((a, b) => b[1] - a[1])
  if (tallied.length === 0) return { resolved: false }
  const topCount = tallied[0][1]
  const majorityThreshold = Math.floor(memberCount / 2) + 1
  // Majority of members voted for the same option
  if (topCount >= majorityThreshold) {
    return { resolved: true, winnerId: tallied[0][0] }
  }
  // Timeout passed — winner is whoever has the most votes (or first host pick if zero votes)
  const elapsed = Date.now() - (vote.votingStartedAt || Date.now())
  if (elapsed > VOTE_TIMEOUT_MS) {
    const winner = tallied[0][0] || vote.hostPicks[0]
    return { resolved: true, winnerId: winner }
  }
  return { resolved: false }
}

// Idempotent: re-check resolution on every render. Returns the (possibly
// updated) vote object. Lets the timeout fire even if no one votes again.
export function tickResolution(leagueId, league) {
  const vote = loadShockVote(leagueId)
  if (!vote || vote.phase !== 'voting') return vote
  const resolution = checkResolution(vote, league)
  if (resolution.resolved) {
    const updated = {
      ...vote,
      phase: 'resolved',
      resolvedAt: Date.now(),
      winnerId: resolution.winnerId,
    }
    saveShockVote(leagueId, updated)
    return updated
  }
  return vote
}

// ─── CommodTimes article framing the moment ──────────────────────────────────

export function buildShockArticle(shock, league, dayIndex) {
  return {
    id: `league-shock-${league.id}-${shock.id}-${Date.now()}`,
    day: dayIndex,
    dateLabel: `Day ${dayIndex - SEASON_START_DAY_INDEX}`,
    headline: shock.headline,
    section: shock.category === 'energy' ? 'Energy'
      : shock.category === 'macro' ? 'Macro'
      : shock.category === 'ags' ? 'Agri'
      : 'Markets',
    body: `${shock.body}\n\nThe league voted. ${league.name} chose this shock as its mid-season catalyst — every member of the league is now trading the same gap.`,
    excerpt: shock.summary,
    importance: 5,
    relatedCommodity: null,
    relatedEventSource: `league_shock_${shock.id}`,
    byline: 'CommodTimes Markets Desk',
    tags: ['league', 'shock', shock.category],
  }
}

// ─── Helpers for UI ──────────────────────────────────────────────────────────

export function voteTallies(vote) {
  const counts = {}
  for (const shockId of Object.values(vote?.votes || {})) {
    counts[shockId] = (counts[shockId] || 0) + 1
  }
  return counts
}

export function hasVoted(vote, memberId) {
  return !!(vote?.votes && memberId in vote.votes)
}

export function timeRemainingMs(vote) {
  if (!vote?.votingStartedAt) return VOTE_TIMEOUT_MS
  return Math.max(0, VOTE_TIMEOUT_MS - (Date.now() - vote.votingStartedAt))
}

export function formatRemaining(ms) {
  if (ms <= 0) return 'voting closed'
  const hours = Math.floor(ms / 3600000)
  const mins = Math.floor((ms % 3600000) / 60000)
  if (hours >= 1) return `${hours}h ${mins}m left`
  return `${mins}m left`
}
