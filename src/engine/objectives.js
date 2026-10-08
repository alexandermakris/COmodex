// objectives.js — what the firm has actually asked of you this quarter.
//
// Six categories, each a set of rank-appropriate objectives derived from real
// play. The rules that make this honest rather than decorative:
//
//   1. A filled green tick means COMPLETE. Partial progress never claims it.
//   2. Pace is the elapsed fraction of the quarter, read from the calendar —
//      being 40% done on day 58 of 90 is behind, on day 12 it is ahead.
//   3. A zero denominator is a constraint, not a progress bar: "0 / 0" is
//      CLEAN when the actual is zero and MISSED otherwise.
//   4. THE BOOK is locked below Junior Trader. Juniors are not given P&L
//      targets in real trading — the budget arrives with the book, derived
//      from allocated risk capital. The lock is the career milestone.

import { COMMODITIES } from './commodities.js'
import { rankById, rankAtLeast, RANK_IDS } from './ranks.js'
import { riskUsage, complianceNotices } from './compliance.js'
import { cohortStandings } from './careerCohort.js'
import { getMandate } from './mandate.js'
import { firmById } from '../data/firms.js'
import { vesselStatus } from './vessels.js'

export const QUARTER_DAYS = 90

/** Where we are in the review quarter — the pace every partial row is judged against. */
export function quarterPace(state) {
  const day = ((state.dayIndex || 0) % QUARTER_DAYS)
  return { day, of: QUARTER_DAYS, fraction: day / QUARTER_DAYS }
}

// ── status derivation (ported from the handoff, pace made live) ────────────
export const STATUS = {
  met:   { mark: '✓', state: 'COMPLETE' },
  clean: { mark: '✓', state: 'CLEAN' },
  ahead: { mark: '›', state: 'AHEAD OF PACE' },
  track: { mark: '›', state: 'ON PACE' },
  miss:  { mark: '✕', state: 'MISSED' },
  stall: { mark: '—', state: 'STALLED' },
  info:  { mark: '·', state: '' },
}

/**
 * Judge one objective row. `val` is a display string, so this stays tolerant
 * of every format the rows use: "2 / 5", "DAY 58 / 90", "CLEAN", "78%",
 * "1 LOGGED", "2 ACTIVE".
 */
export function statusFor(row, pace) {
  const raw = String(row.val ?? '').trim()
  const dayFrac = raw.match(/^DAY\s+(\d+)\s*\/\s*(\d+)/i)
  const frac = raw.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/)
  const f = dayFrac || frac
  // A zero denominator is a zero-tolerance constraint, not progress — it has
  // no pace, so it reads CLEAN when satisfied. Guards the divide too.
  const zeroTol = !!f && +f[2] === 0
  const ratio = f && +f[2] > 0 ? +f[1] / +f[2] : null

  if (row.force) return row.force
  if (row.ok === null || row.ok === undefined) return 'info'
  if (!row.ok) return /^\d|^DAY/i.test(raw) ? 'miss' : 'stall'
  if (zeroTol) return +f[1] === 0 ? 'clean' : 'miss'
  if (ratio === null || ratio >= 1) return 'met'
  return ratio >= pace + 0.06 ? 'ahead' : 'track'
}

// ── the numbers behind the rows ────────────────────────────────────────────
function facts(state) {
  const closed = state.closedTrades || []
  const day = state.dayIndex || 0
  const notices = complianceNotices(state)
  const { pct: riskPct } = riskUsage(state)
  const rank = rankById(state.rank)

  // A trade is "explained" when the deal slip carried a real thesis.
  const explained = closed.filter(t => (t.reasoning || '').trim().length >= 40).length
  const markets = new Set(closed.map(t => t.commodityId).filter(Boolean))
  const wins = closed.filter(t => (t.pnl || 0) > 0).length
  const realised = closed.reduce((a, t) => a + (t.pnl || 0), 0)
  const biggest = closed.reduce((m, t) => Math.max(m, Math.abs(t.pnl || 0)), 0)
  const concentration = realised > 0 ? Math.round((biggest / Math.abs(realised)) * 100) : 0

  const fleet = state.fleet || []
  const lanes = new Set(fleet.filter((v, i) => vesselStatus(v, day) !== 'discharging').map(v => v.routeId))
  // The live standings of the player's CURRENT cohort (real equity, current
  // rank and firm) - the same view the Career page and the promotion gate use.
  const standings = cohortStandings(state)
  const pos = standings.find(r => r.isPlayer)?.position ?? null
  const cohortSize = standings.length
  const liveApps = (state.applications || []).filter(a => !a.rejected)
  const followed = (state.followedFirms || []).length

  return {
    closed, day, notices, riskPct, rank, explained, markets, wins, realised,
    concentration, lanes, pos, cohortSize, liveApps, followed,
    actions: notices.filter(n => n.severity === 'action').length,
    daysInRank: day - (state.lastPromotionDay || 0),
    watchlist: (state.watchlist || []).length,
    positions: (state.positions || []).length,
  }
}

// ── ratings, computed from performance rather than stored ──────────────────
const clamp = (n) => Math.max(0, Math.min(99, Math.round(n)))

function ratings(state, f) {
  // Conduct: a clean record is the baseline; every action costs.
  const conduct = clamp(88 - f.actions * 22 - (state.crisisMode ? 20 : 0)
    - Math.max(0, f.notices.length - f.actions) * 6)
  // Risk: leaning on the limits is the thing that gets marked down.
  const risk = clamp(92 - Math.max(0, f.riskPct - 55) * 0.9 - (state.crisisMode ? 25 : 0))
  // Craft: breadth across the board plus the volume to have learned it.
  const craft = clamp(28 + f.markets.size * 9 + Math.min(24, f.closed.length * 1.5)
    + (f.closed.length >= 5 ? (f.wins / Math.max(1, f.closed.length)) * 24 : 0))
  // Physical: how much of the network you actually follow.
  const physical = clamp(22 + f.lanes.size * 5 + f.watchlist * 3)
  // Standing: where you sit in the intake, and who is watching.
  const standing = clamp(
    (f.pos && f.cohortSize ? (1 - (f.pos - 1) / Math.max(1, f.cohortSize - 1)) * 60 : 30)
    + f.liveApps.length * 8 + (state.headhunterOffer ? 18 : 0) + f.followed * 2)
  // The MD's overall confidence leans on conduct and risk, as it does in life.
  const md = clamp(conduct * 0.34 + risk * 0.30 + craft * 0.22 + standing * 0.14)
  return { conduct, risk, craft, physical, standing, md }
}

/**
 * The headline word must agree with the badges beneath it. A category whose
 * rows are all still on pace cannot read "Behind Pace" just because the
 * absolute rating is low — on day 5 of the quarter nobody is behind yet.
 * Missed and stalled rows are what make a category late.
 */
function stateWord(rating, rows) {
    const missed = rows.filter(r => r.kind === 'miss').length
    const stalled = rows.filter(r => r.kind === 'stall').length
    const done = rows.filter(r => r.kind === 'met' || r.kind === 'clean').length
    const live = rows.filter(r => r.kind !== 'info').length
    if (missed > 0) return ['Behind Pace', false]
    if (stalled > 0) return ['Watch', false]
    if (live > 0 && done === live) return ['Complete', true]
    if (rating >= 78) return ['Excellent', true]
    if (rating >= 62) return ['On Track', true]
    return ['On Pace', true]
  }

// ── the six categories ─────────────────────────────────────────────────────
/**
 * Every tile and its panel, built from live state. `pri` drives the badge:
 * 1 critical, 3 medium, 4 low, null locked.
 */
export function objectivesFor(state) {
  const f = facts(state)
  const r = ratings(state, f)
  const pace = quarterPace(state)
  const firm = firmById?.(state.firmId)
  const md = firm?.md || 'the desk head'
  const bookUnlocked = rankAtLeast(state.rank, 'junior')
  const nextRank = RANK_IDS[Math.min(RANK_IDS.length - 1, RANK_IDS.indexOf(state.rank) + 1)]
  const nextLabel = rankById(nextRank)?.label || 'the next rank'

  const q = (n) => `${n} / ${pace.of}`
  const target = (n) => Math.max(1, Math.round(n))

  // Craft target scales with rank — more is expected of you each rung up.
  const tier = Math.max(0, RANK_IDS.indexOf(state.rank))
  const marketTarget = target(3 + tier)
  const explainTarget = target(4 + tier * 2)

  const cat = {
    conduct: {
      id: 'conduct', title: 'CONDUCT & LICENCE', pri: 1, priLabel: 'CRITICAL',
      desc: 'Your licence rests on how cleanly you trade. Breaches end careers, not quarters.',
      panelTitle: 'CONDUCT OVERVIEW', rating: r.conduct, ratingLabel: 'MD CONFIDENCE RATING',
      foot: `Reviewed by ${md}`,
      pos: f.pos ? `Current position: ${f.pos} / ${f.cohortSize}` : 'Intake forms this week',
      rows: [
        { txt: 'Zero compliance actions this quarter', val: `${f.actions} / 0`, ok: f.actions === 0 },
        { txt: 'Stay inside the desk risk limit', val: `${f.riskPct}%`, ok: f.riskPct < 85 },
        { txt: 'Attach a thesis to every deal slip',
          val: f.closed.length ? `${f.explained} / ${f.closed.length}` : 'NO TRADES YET',
          ok: f.closed.length === 0 ? null : f.explained >= f.closed.length },
        { txt: `Complete the quarter without a conduct action`,
          val: `DAY ${pace.day} / ${pace.of}`, ok: f.actions === 0 },
      ],
    },
    risk: {
      id: 'risk', title: 'RISK DISCIPLINE', pri: 1, priLabel: 'CRITICAL',
      desc: 'Risk goals focus on how much of the firm’s capital you burn for the P&L you make.',
      panelTitle: 'RISK OVERVIEW', rating: r.risk, ratingLabel: 'RISK DISCIPLINE RATING',
      foot: 'Reviewed by Risk · Geneva', pos: `Limit usage: ${f.riskPct}%`,
      rows: [
        { txt: 'Peak limit usage below 85%', val: `${f.riskPct}%`, ok: f.riskPct < 85 },
        { txt: 'No open position you cannot explain',
          val: `${f.positions} OPEN`, ok: f.positions <= (getMandate(state).maxPositions || 1) },
        { txt: 'No single trade above 25% of quarterly P&L',
          val: f.closed.length ? `${f.concentration}% MAX` : 'NO TRADES',
          ok: f.closed.length === 0 ? null : f.concentration <= 25 },
        { txt: 'Clear the drawdown protocol', val: state.crisisMode ? 'ACTIVE' : 'CLEAR',
          ok: !state.crisisMode },
      ],
    },
    book: bookUnlocked ? {
      id: 'book', title: 'THE BOOK', pri: 1, priLabel: 'CRITICAL',
      desc: 'Book goals cover your P&L budget and whether you can explain it line by line.',
      panelTitle: 'BOOK OVERVIEW', rating: clamp(50 + (f.realised > 0 ? 30 : -20)),
      ratingLabel: 'BUDGET RATING',
      foot: `Budget set by ${md}`, pos: `Realised: ${f.realised >= 0 ? '+' : '−'}$${Math.abs(Math.round(f.realised)).toLocaleString('en-US')}`,
      rows: (() => {
        const book = getMandate(state).bookSize || 25000
        const budget = Math.round(book * 0.18)
        return [
          { txt: 'Quarterly P&L budget',
            val: `${Math.max(0, Math.round(f.realised))} / ${budget}`,
            ok: f.realised >= 0 },
          { txt: 'Explain every line of it',
            val: f.closed.length ? `${f.explained} / ${f.closed.length}` : 'NO TRADES YET',
            ok: f.closed.length === 0 ? null : f.explained >= f.closed.length },
          { txt: 'Positive risk-adjusted return',
            val: f.closed.length ? `${Math.round(f.wins / f.closed.length * 100)}% HIT` : 'NO TRADES',
            ok: f.closed.length === 0 ? null : f.wins / f.closed.length >= 0.45 },
        ]
      })(),
    } : {
      id: 'book', title: 'THE BOOK', pri: null, priLabel: 'LOCKED',
      desc: 'Book goals cover your P&L budget and whether you can explain it line by line.',
      panelTitle: 'BOOK OVERVIEW', rating: 0, ratingLabel: 'NO BUDGET AT THIS RANK',
      stateOverride: `Unlocks at ${rankById('junior')?.label || 'Junior Trader'}`, good: null,
      listTitle: 'Why This Is Locked',
      foot: 'Budget authority withheld pending rank', pos: `Next rank: ${nextLabel}`,
      rows: [
        { txt: 'Juniors are not given P&L targets — a graduate with a number is how firms blow up', val: '', ok: null },
        { txt: 'Your budget arrives with your book, derived from allocated risk capital', val: '', ok: null },
        { txt: 'Everything else on this page is the firm deciding whether to hand it over', val: '', ok: null },
      ],
    },
    craft: {
      id: 'craft', title: 'MARKET CRAFT', pri: 3, priLabel: 'MEDIUM',
      desc: 'Craft goals are centred on breadth across the board and depth in the product you own.',
      panelTitle: 'CRAFT OVERVIEW', rating: r.craft, ratingLabel: 'MARKET CRAFT RATING',
      foot: `Reviewed by ${md}`, pos: `Markets traded: ${f.markets.size} / ${marketTarget}`,
      rows: [
        { txt: `Trade ${marketTarget} distinct markets`,
          val: `${f.markets.size} / ${marketTarget}`, ok: true },
        { txt: 'Close trades you can defend', val: `${f.explained} / ${explainTarget}`, ok: true },
        { txt: 'Keep a working watchlist', val: `${f.watchlist} / 4`, ok: true },
        { txt: 'Learn the board end to end',
          val: `${f.markets.size} / ${Object.keys(COMMODITIES).length}`, ok: true },
      ],
    },
    physical: {
      id: 'physical', title: 'PHYSICAL FLOW', pri: 3, priLabel: 'MEDIUM',
      desc: 'Physical goals focus on tonnage, lanes, and the optionality in the firm’s own assets.',
      panelTitle: 'PHYSICAL OVERVIEW', rating: r.physical, ratingLabel: 'PHYSICAL FLOW RATING',
      foot: 'Reviewed by Shipping · Geneva', pos: `Lanes working: ${f.lanes.size}`,
      rows: [
        { txt: 'Follow the lanes your book depends on', val: `${f.lanes.size} / 6`, ok: true },
        { txt: 'Know where the fleet is', val: `${(state.fleet || []).length} VESSELS`,
          ok: (state.fleet || []).length > 0 },
        { txt: 'Read the physical differential against the paper',
          val: f.watchlist ? `${f.watchlist} TRACKED` : '0 TRACKED', ok: f.watchlist > 0 },
      ],
    },
    standing: {
      id: 'standing', title: 'STANDING', pri: 4, priLabel: 'LOW',
      desc: 'Standing goals are based on where you sit in your intake and who says your name upstairs.',
      panelTitle: 'STANDING OVERVIEW', rating: r.standing, ratingLabel: 'REPUTATION RATING',
      foot: state.headhunterOffer ? 'Headhunter wire · approach live' : 'Headhunter wire · quiet',
      pos: f.pos ? `Current position: ${f.pos} / ${f.cohortSize}` : 'Intake forms this week',
      rows: [
        { txt: 'Finish the top half of your intake',
          val: f.pos ? `${f.pos} / ${f.cohortSize}` : '— / —',
          ok: f.pos != null,
          force: f.pos == null ? 'info' : (f.pos <= Math.ceil(f.cohortSize / 2) ? 'met' : 'miss') },
        { txt: 'Hold the seat long enough to be counted',
          val: `${f.daysInRank} / ${pace.of}`, ok: true },
        { txt: 'Keep firms scouting you',
          val: `${f.followed} TRACKED`, ok: f.followed > 0 },
        { txt: 'Have an application in play',
          val: f.liveApps.length ? `${f.liveApps.length} ACTIVE` : 'NONE',
          ok: f.liveApps.length > 0 },
      ],
    },
  }

  // Attach the derived state word and per-row status.
  return ['conduct', 'risk', 'book', 'craft', 'physical', 'standing'].map(id => {
    const c = cat[id]
    const rows = c.rows.map(row => ({ ...row, kind: statusFor(row, pace.fraction) }))
    const [word, good] = c.good === null ? [c.stateOverride, null] : stateWord(c.rating, rows)
    return {
      ...c,
      state: c.stateOverride || word,
      good: c.good === null ? null : good,
      listTitle: c.listTitle || 'Latest Objectives',
      rows,
    }
  })
}

/** The headline number the OFFICE tile shows. */
export function mdConfidence(state) {
  return ratings(state, facts(state)).md
}

/** How many critical objectives are currently missed — the tile's badge. */
export function objectivesAtRisk(state) {
  return objectivesFor(state)
    .filter(c => c.pri === 1)
    .reduce((n, c) => n + c.rows.filter(r => r.kind === 'miss' || r.kind === 'stall').length, 0)
}
