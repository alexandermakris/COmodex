// careerCohort.js — Career v2 Phase 2: the named NPC cohort.
//
// Sibling of the existing `cohort.js` (which handles the intern-leaderboard
// surface). This module handles the v2 rank-cohort — 5 NPC peers at the
// player's firm at the player's rank, used for cohort-relative promotion.
//
// NPC personalities mirror the 5 bot personas from tools/sim/runBots.mjs:
//   • steady        — small size, wider stops (Conservative Carl)
//   • cowboy        — max size, momentum (Aggressive Annie)
//   • contrarian    — fades the most-extended (Contrarian Coco)
//   • trend         — SMA crossover (Trend-rider Tomás)
//   • erratic       — random (Coinflip Casey)

import { mulberry32 } from './prng.js'
import { getTradingEquity } from './pnl.js'
import { getMandate } from './mandate.js'

// A cohort review is held every 60 game-days, counted from the day the cohort
// was formed (which is the day the player entered the rank). It used to be
// counted from absolute day numbers, so a brand-new cohort - created with
// lastReviewQuarter 0 on a day well past 60 - held a review the very next day
// and handed the player a "quarter in band" they had not served.
export const COHORT_REVIEW_DAYS = 60

const PERSONALITIES = ['steady', 'cowboy', 'contrarian', 'trend', 'erratic']

export const PERSONALITY_META = {
  steady:     { label: 'Steady',     dailyVol: 0.005, dailyBias: +0.0005, ddImpliedRatio: 0.3 },
  cowboy:     { label: 'Cowboy',     dailyVol: 0.022, dailyBias: +0.0008, ddImpliedRatio: 1.5 },
  contrarian: { label: 'Contrarian', dailyVol: 0.018, dailyBias: -0.0002, ddImpliedRatio: 1.1 },
  trend:      { label: 'Trend',      dailyVol: 0.012, dailyBias: +0.0009, ddImpliedRatio: 0.7 },
  erratic:    { label: 'Erratic',    dailyVol: 0.020, dailyBias: 0,       ddImpliedRatio: 1.0 },
}

// What a peer group is capable of, by rank. A Graduate's rivals are fellow
// graduates; the people a VP is measured against run bigger books with more
// leverage and more conviction. The same five styles (above) are scaled, and
// every NPC also carries a persistent SKILL (drawn once, -1..+1) that adds or
// takes away steady edge, so a class has real spread: a couple of stars, a
// couple of laggards, whoever the rank.
//
//   drift   x the style's expected daily return   (edge, scaled by size/leverage)
//   vol     x the style's daily volatility        (the same risk capacity)
//   skill   daily return a +1 / -1 skill adds / removes
//   floor   the least daily edge any member of the class earns
//   cap     ceiling on equity as a multiple of the rank-entry baseline
//
// The player's own caps scale with rank (size 8% -> 60%, leverage 1x -> 5x);
// without this the peer group stayed a Graduate's all career long and the top
// band stopped being contested from Trader up. Tuned against deterministic
// simulation of several bot styles (see test/cohortCompetition.test.js).
export const RANK_NPC_PROFILE = {
  graduate: { drift: 0.35, vol: 0.12, skill: 0.0001, floor: 0.00015, cap: 5 },
  analyst:  { drift: 0.5, vol: 0.2, skill: 0.00014, floor: 0.0002, cap: 5 },
  junior:   { drift: 1.5, vol: 0.7, skill: 0.0006, floor: 0.0006, cap: 6 },
  trader:   { drift: 6.0, vol: 2.2, skill: 0.0013, floor: 0.0012, cap: 12 },
  senior:   { drift: 9.0, vol: 3.4, skill: 0.002, floor: 0.0016, cap: 25 },
  // VP and Partner: softened (it was drift 14, vol 5, skill .0038, cap 35) so a
  // class's one or two outlier stars are strong but reachable. The equity cap
  // stays at Senior's 25 so the ladder order holds. At the old figures
  // an outlier ran away to 30x and, because peer returns compound for as long as
  // the player stays, kept even a consistently excellent player from the top two
  // for years. See the VP note in cohortPromotion.js.
  vp:       { drift: 9, vol: 3.8, skill: 0.0022, floor: 0.0022, cap: 25 },
  partner:  { drift: 9, vol: 3.8, skill: 0.0022, floor: 0.0022, cap: 25 },
}
export function npcProfileFor(rankId) { return RANK_NPC_PROFILE[rankId] || RANK_NPC_PROFILE.graduate }

const COHORT_FIRST_NAMES = [
  'Sarah', 'Marcus', 'Eleni', 'Priya', 'Tom', 'Jay', 'Mei', 'Lukas',
  'Anya', 'Olu', 'Sofia', 'Ben', 'Aishwarya', 'Theo', 'Kayla', 'Naomi',
  'Felix', 'Bilal', 'Chiara', 'Daniel', 'Esther', 'Ines', 'Yuki', 'Quan',
  'Rachel', 'Hannah', 'Idris', 'Juno', 'Ada', 'Will',
]
const COHORT_LAST_NAMES = [
  'Park', 'Vance', 'Dimitriou', 'Basu', 'Chen', 'Patel', 'Sato', 'Schmidt',
  'Volkov', 'Adebayo', 'Romano', 'Garcia', 'Iyer', 'Whitcombe', 'Hartwell',
  'Roth', 'Khan', 'Yusuf', 'Saeed', 'Caldwell', 'Quinn', 'Denmark',
]

function pick(arr, rng) { return arr[Math.floor(rng() * arr.length)] }
function stringHash(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0
  return h >>> 0
}

function generateName(rng, taken) {
  for (let i = 0; i < 50; i++) {
    const name = `${pick(COHORT_FIRST_NAMES, rng)} ${pick(COHORT_LAST_NAMES, rng)}`
    if (!taken.has(name)) { taken.add(name); return name }
  }
  return `Trader #${Math.floor(rng() * 9999)}`
}

// ─── Public API ────────────────────────────────────────────────────────────

// Initialise cohort for a (firm, rank) pair. Deterministic from save slot + firm + rank.
export function initialiseCohort({ firmId, rankId, saveSlot, playerName, playerStartEquity, dayIndex = 0, capacity = 1 }) {
  const seed = stringHash(`${saveSlot || 'default'}:${firmId}:${rankId}`)
  const rng = mulberry32(seed)
  const members = []
  const taken = new Set()

  members.push({
    id: 'me',
    name: playerName || 'You',
    isPlayer: true,
    personality: 'unknown',
    equity: playerStartEquity,
    startingEquity: playerStartEquity,
    reviewsInBand: 0,
  })

  while (members.length < 6) {
    const name = generateName(rng, taken)
    members.push({
      id: `npc_${stringHash(name)}`,
      name,
      isPlayer: false,
      personality: PERSONALITIES[(members.length - 1) % PERSONALITIES.length],
      // Everyone starts level. This used to be 90-110% of the player's equity
      // with the baseline held at 100%, which handed each NPC up to +/-10%
      // "return" before a single day had been played - more than the early
      // reviews' real moves - so the first ranking was decided by the draw.
      // Differences now come only from style and skill, which play out over time.
      equity: playerStartEquity,
      startingEquity: playerStartEquity,
      skill: +((rng() * 2) - 1).toFixed(3),
      // A newly formed peer group has served no quarters together. This used to
      // be a random 0-2 minted once and never touched again, so the QTR column
      // on the standings was decoration. Reviews now maintain it for everyone.
      reviewsInBand: 0,
    })
  }

  return {
    firmId, rankId, seed,
    members,
    quarterlyScores: [],
    // How much of its natural risk the class can actually put to work: the
    // book a seat carries against the scale the class was formed at. A player
    // whose account has outgrown the book cannot deploy more than the book
    // allows, so neither can the people they are measured against (see
    // freshCohort); otherwise a rich VP faces rivals trading as if their book
    // were unlimited and the top of the ladder closes.
    capacity,
    // The review clock. `createdDay` is the day the player entered this rank;
    // the first review falls COHORT_REVIEW_DAYS after it, never on day one.
    createdDay: dayIndex,
    lastReviewDay: dayIndex,
    reviewsHeld: 0,
  }
}

// Step the cohort forward N days. NPC equity drifts based on personality
// + (optional) market-correlated component. Clamps to a sensible band so
// the cohort doesn't run away over thousands of days.
export function stepCohort(cohort, daysElapsed = 1, dailyMarketReturn = 0, dayIndex = 0) {
  if (!cohort?.members) return cohort
  // Seeded on the GAME day, not the wall clock. This used to mix in
  // `Date.now() / 86400000` — the real-world day number — with two
  // consequences: the cohort evolved differently depending on which calendar
  // day you happened to play (so no career was replayable), and because that
  // term is constant across a sitting, every game-day advanced in one session
  // replayed the identical noise sequence, pushing every NPC the same way
  // every day instead of drifting them independently.
  const rngSeed = (cohort.seed + dayIndex * 1013) >>> 0
  const rng = mulberry32(rngSeed)
  const nextMembers = cohort.members.map(m => {
    if (m.isPlayer) return m  // player equity tracked elsewhere
    const p = PERSONALITY_META[m.personality] || PERSONALITY_META.steady
    const prof = npcProfileFor(cohort.rankId)
    // A professional at the rank earns at least a floor edge: even the weakest
    // style does not bleed money steadily, so the laggards of a class are weak,
    // not hopeless, and standing still (or flipping coins) does not beat them.
    const cap = cohort.capacity ?? 1
    const bias = cap * Math.max(prof.floor || 0, p.dailyBias * prof.drift + (m.skill || 0) * prof.skill)
    const vol = cap * p.dailyVol * prof.vol
    let totalReturn = 0
    for (let d = 0; d < daysElapsed; d++) {
      const noise = (rng() - 0.5) * vol * 2
      const marketCorr = dailyMarketReturn * (0.4 + rng() * 0.4) * prof.vol * cap
      totalReturn += bias + noise + marketCorr
    }
    const nextEq = m.equity * (1 + totalReturn)
    const clamped = Math.max(m.startingEquity * 0.4, Math.min(m.startingEquity * prof.cap, nextEq))
    return { ...m, equity: clamped }
  })
  return { ...cohort, members: nextMembers }
}

// Update the player's slot in the cohort with current equity.
export function syncPlayerEquity(cohort, playerEquity) {
  if (!cohort?.members) return cohort
  return {
    ...cohort,
    members: cohort.members.map(m => m.isPlayer ? { ...m, equity: playerEquity } : m),
  }
}

// Sortino-style this-quarter scoring. Honest about the bot-sim finding:
// raw return lets max-size always win, so we divide by implied downside.
export function computeQuarterlyScores(cohort) {
  if (!cohort?.members) return []
  return cohort.members.map(m => {
    const startEq = m.startingEquity || 50000
    const ret = (m.equity - startEq) / startEq
    const p = PERSONALITY_META[m.personality] || PERSONALITY_META.steady
    const approxDd = (p.ddImpliedRatio / 10) * Math.abs(ret)
    const score = ret / Math.max(0.01, 1 + approxDd)
    return {
      memberId: m.id,
      name: m.name,
      isPlayer: !!m.isPlayer,
      personality: m.personality,
      score: +score.toFixed(4),
      return: +ret.toFixed(4),
      approxDrawdown: +approxDd.toFixed(4),
      equity: +m.equity.toFixed(2),
      reviewsInBand: m.reviewsInBand || 0,
    }
  })
}

export function rankMembers(scores) {
  return [...scores].sort((a, b) => b.score - a.score).map((s, i) => ({ ...s, position: i + 1 }))
}

// Convenience: returns current ranked cohort with the player's position.
export function rankedCohort(cohort) {
  return rankMembers(computeQuarterlyScores(cohort))
}

export function playerPosition(cohort) {
  return rankedCohort(cohort).find(r => r.memberId === 'me')?.position || null
}

// Convenience — generate a fresh cohort from current game state. The caller
// passes the player's real equity: `state.equity` was a phantom field nothing
// ever wrote, so this silently fell back to raw cash and seeded the whole
// cohort — and every NPC's clamp band, which is startingEquity-relative —
// off a number that ignored the player's open book.
export function freshCohort(state, playerEquity) {
  // PEER CAPACITY - why the class is scaled by the player's usable book.
  // A trade at this rank would naturally be (equity x size x leverage), but the
  // seat's BOOK caps any single position. A player whose account has outgrown
  // the book (it happens from Trader up, because success compounds the account
  // while the book only steps up with rank) therefore cannot deploy their
  // natural risk. The rank's peer profile (RANK_NPC_PROFILE) is calibrated for
  // that natural risk; leaving it unscaled pits a book-capped player against
  // rivals trading as if their book were unlimited, and the top of the ladder
  // closes for exactly the players who did best. So the class is scaled by the
  // same ratio the player is limited by. Below the point where the book bites,
  // nothing is scaled. The floor is 0.2 so a huge account leaves a quieter class,
  // not a frozen one (a lower floor made VP easy; a higher one made it
  // unreachable in simulation). Recomputed only when a class is formed.
  let capacity = 1
  try {
    const m = getMandate(state)
    const natural = playerEquity * (m.maxSizePct / 100) * m.maxLeverage
    if (Number.isFinite(m.bookSize) && natural > 0) capacity = Math.min(1, Math.max(0.2, m.bookSize / natural))
  } catch {}
  return initialiseCohort({
    capacity,
    dayIndex: state.dayIndex || 0,
    firmId: state.firmId || 'sterling',
    rankId: state.rank || 'graduate',
    saveSlot: state.slot != null ? String(state.slot) : 'default',
    playerName: state.name || 'Trader',
    playerStartEquity: playerEquity ?? state.cash ?? 50000,
  })
}

// ─── Lifecycle: review, live view, staleness ────────────────────────────────

// Is `cohort` the peer group this player is actually in? A cohort belongs to one
// (firm, rank). It used to be minted once at the entry rank and kept for the
// whole career, so a Trader was still being ranked against a Graduate class.
export function cohortIsCurrent(state, cohort = state?.careerCohort) {
  if (!cohort?.members?.length) return false
  if (cohort.rankId !== (state?.rank || 'graduate')) return false
  return (cohort.firmId || 'sterling') === (state?.firmId || 'sterling')
}

export function playerMember(cohort) {
  return cohort?.members?.find(m => m.isPlayer) || null
}

// The number of consecutive review periods the player has finished inside the
// promotion band. ONE field, on the player's own cohort entry: the promotion
// gate and the standings read this same value. (There used to be a second copy
// on the state that the gate read while the screens read a member field that
// nothing ever wrote - which is how the readiness meter got stuck.)
export function playerReviewsInBand(cohort) {
  return playerMember(cohort)?.reviewsInBand || 0
}

export function nextCohortReviewDay(cohort) {
  if (!cohort) return null
  return (cohort.lastReviewDay ?? cohort.createdDay ?? 0) + COHORT_REVIEW_DAYS
}

export function cohortReviewDue(cohort, dayIndex) {
  const next = nextCohortReviewDay(cohort)
  return next != null && (dayIndex || 0) >= next
}

// The cohort as the competition sees it RIGHT NOW: the stored peers, with the
// player's slot marked to their real equity (cash + open P&L). The stored copy
// is only refreshed once a day; the engine and every screen read this view, so
// "the Book says I'm up $3,504" and "the standings say I'm up $3,504" are the
// same fact at the same moment. Null when the stored cohort is not the player's.
export function liveCohort(state) {
  if (!cohortIsCurrent(state)) return null
  return syncPlayerEquity(state.careerCohort, getTradingEquity(state))
}

// Ranked standings for display and for the gate. Empty while no current cohort.
export function cohortStandings(state) {
  const c = liveCohort(state)
  return c ? rankedCohort(c) : []
}

// Hold a review: rank the peers, and for EVERY member advance the consecutive
// count - one more if they finished inside the promotion band (top `topN`),
// back to zero if not. Pure; returns the updated cohort. `topN` is the current
// rank's promotion band.
export function holdCohortReview(cohort, topN, dayIndex) {
  if (!cohort?.members) return cohort
  const ranked = rankMembers(computeQuarterlyScores(cohort))
  // In the promotion band = among the top N AND actually ahead of where they
  // started (return > 0). WHY: the contest is relative, so on its own it would
  // reward a class-wide slump or a player who does nothing at all next to
  // weaker peers - an idle account finished 4th of 6 and was promoted. This is
  // an ABSOLUTE floor on top of the relative ranking. It may need revisiting if
  // COMMODEX later models benchmark-relative or regime-relative desk
  // performance, where holding flat through a falling market is good work.
  // Its twin in the evaluator is inBandNow in getPromotionStatus.
  const inBand = new Map(ranked.map(r => [r.memberId, r.position <= topN && r.return > 0]))
  return {
    ...cohort,
    members: cohort.members.map(m => ({
      ...m,
      reviewsInBand: inBand.get(m.id) ? (m.reviewsInBand || 0) + 1 : 0,
    })),
    lastReviewDay: dayIndex,
    reviewsHeld: (cohort.reviewsHeld || 0) + 1,
  }
}
