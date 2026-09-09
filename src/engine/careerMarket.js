// careerMarket.js — the job market behind the GLOBAL CAREER MARKET screen.
//
// Everything here is derived from real state, never authored per firm:
//   fit          how well you match a desk (rank gap, P&L record, risk
//                grade, market overlap) — moves as you play
//   hiring       a firm's intake this window, rolled deterministically per
//                firm per quarter and biased by prestige
//   roles        seats derived from the firm's own salary multiplier and
//                its entry rank, so pay is honest
//   pipeline     Application → Numeracy → MD Interview → Offer, advanced by
//                the day step; the outcome is decided by fit + your record
//
// The prototype hardcoded these; a career screen that doesn't move with
// play is a poster, not a game screen.

import { FIRMS, FIRM_LIST } from '../data/firms.js'
import { RANKS, rankById } from './ranks.js'
import { COMMODITIES } from './commodities.js'
import { mulberry32 } from './prng.js'
import { riskUsage } from './compliance.js'

const RANK_ORDER = ['graduate', 'analyst', 'junior', 'trader', 'senior', 'vp', 'partner']
const tierOf = (rankId) => Math.max(0, RANK_ORDER.indexOf(rankId))

export const CITY_REGION = {
  LONDON: 'Europe', GENEVA: 'Europe', ROTTERDAM: 'Europe', ZUG: 'Europe',
  HOUSTON: 'Americas', CHICAGO: 'Americas', NEW_YORK: 'Americas', CALGARY: 'Americas',
  SAO_PAULO: 'Americas', BUENOS_AIRES: 'Americas',
  DUBAI: 'Middle East', RIYADH: 'Middle East',
  SINGAPORE: 'Asia', SHANGHAI: 'Asia', HONG_KONG: 'Asia', TOKYO: 'Asia', MUMBAI: 'Asia',
  LAGOS: 'Africa', JOHANNESBURG: 'Africa',
}
export const REGIONS = ['All', 'Europe', 'Americas', 'Middle East', 'Asia']

const CITY_LABEL = {
  LONDON: 'London', GENEVA: 'Geneva', HOUSTON: 'Houston', SINGAPORE: 'Singapore',
  DUBAI: 'Dubai', CHICAGO: 'Chicago', NEW_YORK: 'New York', ROTTERDAM: 'Rotterdam',
  SAO_PAULO: 'São Paulo', BUENOS_AIRES: 'Buenos Aires', SHANGHAI: 'Shanghai',
  LAGOS: 'Lagos', ZUG: 'Zug', CALGARY: 'Calgary', MUMBAI: 'Mumbai',
  HONG_KONG: 'Hong Kong', TOKYO: 'Tokyo', RIYADH: 'Riyadh', JOHANNESBURG: 'Johannesburg',
}
const CITY_COUNTRY = {
  LONDON: 'United Kingdom', GENEVA: 'Switzerland', ZUG: 'Switzerland',
  HOUSTON: 'United States', CHICAGO: 'United States', NEW_YORK: 'United States',
  ROTTERDAM: 'Netherlands', SAO_PAULO: 'Brazil', BUENOS_AIRES: 'Argentina',
  SINGAPORE: 'Singapore', SHANGHAI: 'China', HONG_KONG: 'Hong Kong', TOKYO: 'Japan',
  MUMBAI: 'India', DUBAI: 'UAE', RIYADH: 'Saudi Arabia', LAGOS: 'Nigeria',
  JOHANNESBURG: 'South Africa', CALGARY: 'Canada',
}
export const cityLabel = (c) => CITY_LABEL[c] || (c || '').replace(/_/g, ' ')
export const cityCountry = (c) => CITY_COUNTRY[c] || '—'

// ── focus bucket, from the firm's own commodity focus ──────────────────────
export const FOCUS_BUCKETS = ['All', 'Energy', 'Metals', 'Agriculture', 'Multi-Commodity']
const GROUP_BUCKET = { energy: 'Energy', metals: 'Metals', grains: 'Agriculture', softs: 'Agriculture', livestock: 'Agriculture' }

export function focusOf(firm) {
  const buckets = new Set((firm.focus || []).map(id => GROUP_BUCKET[COMMODITIES[id]?.group] || null).filter(Boolean))
  if (buckets.size === 0) return 'Multi-Commodity'
  if (buckets.size > 1) return 'Multi-Commodity'
  return [...buckets][0]
}

// ── your fit with a desk, 0–100 ────────────────────────────────────────────
// Four honest components. A desk above your rank is a reach; one whose
// markets you actually trade is a match; a clean risk record and a positive
// book carry everywhere.
export function firmFit(state, firm) {
  if (!firm) return 0
  if (firm.id === state.firmId) return 100

  const myTier = tierOf(state.rank)
  const needTier = tierOf(firm.entryMinRank || 'graduate')
  const gap = myTier - needTier
  // Reaching above your rank costs; being over-qualified costs a little too.
  const rankScore = gap >= 0 ? Math.max(56, 100 - gap * 9) : Math.max(6, 100 + gap * 26)

  // Track record: net P&L against the starting stake.
  const closed = state.closedTrades || []
  const wins = closed.filter(t => (t.pnl || 0) > 0).length
  const winRate = closed.length >= 5 ? wins / closed.length : 0.5
  const net = (state.cash || 0) + 0 - (state.initialCash || state.startingEquity || 0)
  const pnlScore = Math.max(0, Math.min(100, 50 + (net >= 0 ? 1 : -1) * Math.min(40, Math.sqrt(Math.abs(net)) / 3)
    + (winRate - 0.5) * 60))

  // Risk grade: how hard you lean on the limits, plus live compliance heat.
  const { pct } = riskUsage(state)
  const riskScore = Math.max(20, 100 - Math.max(0, pct - 55) * 1.4 - (state.crisisMode ? 25 : 0))

  // Market overlap: do you trade what they trade?
  const pool = new Set(firm.commodityPool || [])
  const traded = new Set(closed.map(t => t.commodityId).filter(Boolean))
  const overlap = traded.size ? [...traded].filter(id => pool.has(id)).length / traded.size : 0
  const breadthScore = 45 + overlap * 55

  // Prestige gates hard at the top: elite houses are simply harder to fit.
  const prestigePenalty = Math.max(0, (firm.prestige || 1) - 1) * 6

  const raw = rankScore * 0.42 + pnlScore * 0.22 + riskScore * 0.16 + breadthScore * 0.20 - prestigePenalty
  return Math.max(8, Math.min(99, Math.round(raw)))
}

export function fitMeta(f) {
  return f >= 85 ? ['Excellent', '#5FA96B']
    : f >= 70 ? ['Very Good', '#5FA96B']
      : f >= 55 ? ['Good', '#E4C078']
        : f >= 45 ? ['Moderate', '#E4C078']
          : ['Low', '#D9403D']
}
export const fitRing = (f) => `conic-gradient(${fitMeta(f)[1]} ${f * 3.6}deg, #2E2921 0deg)`

// ── hiring: rolled per firm per quarter, so the market changes with time ───
const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)

export function hiringFor(state, firm) {
  if (firm.id === state.firmId) return { level: 3, label: 'YOUR DESK', colour: '#C9A063', sub: 'Your current desk', seats: 0 }
  const quarter = Math.floor((state.dayIndex || 0) / 90)
  const roll = mulberry32((hash(firm.id) + quarter * 7919 + (state.seed || 0)) >>> 0)()
  // Small shops hire more freely than elite houses.
  const openness = 0.62 - (firm.prestige || 1) * 0.11
  if (roll < openness) {
    const seats = roll < openness * 0.32 ? 3 : roll < openness * 0.66 ? 2 : 1
    return {
      level: 2, label: 'HIRING', colour: '#5FA96B', seats,
      sub: seats >= 3 ? 'Multiple Open Roles' : `${seats} Open Role${seats > 1 ? 's' : ''}`,
    }
  }
  if (roll < openness + 0.26) {
    return { level: 1, label: 'STABLE', colour: '#E4C078', seats: 1,
      sub: (firm.prestige || 1) >= 3 ? 'Selective Hiring' : 'Limited Hiring' }
  }
  return { level: 0, label: 'NOT HIRING', colour: '#D9403D', seats: 0, sub: 'No Open Roles' }
}

// ── the seats themselves, priced off the firm's own salary multiplier ─────
const cap = (s) => s.split(' ').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' ')

export function rolesFor(state, firm) {
  const h = hiringFor(state, firm)
  if (h.level === 0 || h.level === 3) return []
  const entryTier = tierOf(firm.entryMinRank || 'graduate')
  const myTier = tierOf(state.rank)
  // A firm hires at its entry rank, or at yours if you already clear it.
  const baseTier = Math.max(entryTier, Math.min(myTier, entryTier + 1))
  const mult = firm.salaryMult || 1

  if (h.level === 1) {
    const rank = RANKS[baseTier]
    return [{
      id: `${firm.id}-spec`,
      title: 'Speculative Application — General Desk',
      rankId: rank.id,
      req: 'LIMITED HIRING · EXCEPTIONAL PROFILES ONLY',
      comp: `$${Math.round((rank.salary * mult) / 1000)}K + BONUS`,
    }]
  }
  const titles = ['Graduate Trader', 'Junior Desk Analyst', 'Trading Operations Associate']
  const pool = firm.focus?.length ? firm.focus : (firm.commodityPool || [])
  return Array.from({ length: h.seats }, (_, i) => {
    const rank = RANKS[Math.max(0, baseTier - (i > 0 ? 1 : 0))]
    const deskName = cap(COMMODITIES[pool[i % pool.length]]?.name || firm.specialtyLabel || 'General')
    return {
      id: `${firm.id}-${i}`,
      title: `${titles[i % titles.length]} — ${deskName} Desk`,
      rankId: rank.id,
      req: `${(rank.label || '').toUpperCase()} RANK · NUMERACY 80+ · CLEAN RISK RECORD`,
      comp: `$${Math.round((rank.salary * mult) / 1000)}K + BONUS`,
    }
  })
}

// ── the application pipeline ───────────────────────────────────────────────
export const STAGES = ['APPLICATION', 'NUMERACY TEST', 'MD INTERVIEW', 'OFFER']
const STAGE_GAP = [3, 4, 5]   // days between stages

export function applicationFor(state, firmId) {
  return (state.applications || []).find(a => a.firmId === firmId) || null
}

/** Advance every live application whose next date has arrived. Called once
 *  per day from the day step. Fit decides survival at each gate. */
export function advanceApplications(state) {
  const apps = state.applications || []
  if (!apps.length) return apps
  const day = state.dayIndex || 0
  return apps.map(a => {
    if (a.stage >= 3 || a.rejected || day < (a.nextDay ?? Infinity)) return a
    const firm = FIRMS[a.firmId]
    if (!firm) return a
    const fit = firmFit(state, firm)
    // Each gate is a roll against fit; the MD interview is the hard one.
    const bar = a.stage === 0 ? 34 : a.stage === 1 ? 46 : 62
    const roll = mulberry32((hash(a.firmId) + day * 131 + a.stage) >>> 0)() * 100
    if (roll > fit + (100 - bar)) {
      return { ...a, rejected: true, closedDay: day }
    }
    const stage = a.stage + 1
    return { ...a, stage, nextDay: stage < 3 ? day + STAGE_GAP[stage] : null, lastMoveDay: day }
  })
}

// ── the market rows the screen renders ─────────────────────────────────────
export function careerMarketRows(state) {
  return FIRM_LIST.map(firm => {
    const fit = firmFit(state, firm)
    const hiring = hiringFor(state, firm)
    return {
      firm,
      id: firm.id,
      name: firm.name,
      shortName: firm.shortName || firm.name,
      city: firm.city,
      hq: cityLabel(firm.city),
      country: cityCountry(firm.city),
      region: CITY_REGION[firm.city] || 'Europe',
      focus: focusOf(firm),
      chips: (firm.focus || []).slice(0, 3),
      markets: (firm.focus || []).map(id => COMMODITIES[id]?.name || id).slice(0, 3).join(', '),
      fit,
      hiring,
      isHome: firm.id === state.firmId,
      application: applicationFor(state, firm.id),
    }
  }).sort((a, b) => (b.isHome ? 1 : 0) - (a.isHome ? 1 : 0) || b.fit - a.fit)
    .map((r, i) => ({ ...r, rank: i + 1 }))
}
