// Named LPs — the cap table the player negotiates with.
// Replaces the abstract AUM number with eight characterful institutions.
// Each LP has: a base drawdown threshold (% drop they'll redeem on), a
// prestige requirement to attract them, and a personality blurb that
// flavours the letters they send.
//
// AUM = sum(active LP allocations) + retained earnings.
// Drawdown thresholds *tighten* as the firm grows — see difficulty.js.

import { ddThresholdMultiplier } from './difficulty.js'

export const LP_CATALOG = [
  {
    id: 'ravensford',
    name: 'Ravensford Endowment',
    allocation: 150_000_000,
    mandate: 'Generalist · 30-year horizon',
    personality: 'Patient, traditional, hates surprises.',
    ddThreshold: 0.12,
    prestigeReq: 30,
    accent: '#A78BFA',
    signature: 'Marcus Ravensford III',
    title: 'CIO',
  },
  {
    id: 'karlsson',
    name: 'Karlsson Family Office',
    allocation: 80_000_000,
    mandate: 'Capital preservation · generational',
    personality: 'Old Nordic money. Conservative to the bone.',
    ddThreshold: 0.08,
    prestigeReq: 20,
    accent: '#9F7AEA',
    signature: 'Henrik Karlsson',
    title: 'Principal',
  },
  {
    id: 'atlas',
    name: 'Atlas Macro Fund of Funds',
    allocation: 200_000_000,
    mandate: 'Top-quartile or out · monthly review',
    personality: 'Data-driven. Will redeem on metrics, not feelings.',
    ddThreshold: 0.15,
    prestigeReq: 40,
    accent: '#63B3ED',
    signature: 'Priya Nakamura',
    title: 'Head of Allocations',
  },
  {
    id: 'whitfield',
    name: 'Whitfield Trust',
    allocation: 60_000_000,
    mandate: 'Wealth preservation · UK',
    personality: 'British, polite, will quietly leave.',
    ddThreshold: 0.10,
    prestigeReq: 25,
    accent: '#C8A84B',
    signature: 'Geoffrey Whitfield',
    title: 'Trustee',
  },
  {
    id: 'pacific',
    name: 'Pacific Sovereign Wealth',
    allocation: 400_000_000,
    mandate: 'Strategic energy · political shadow',
    personality: 'Patient capital — until the board is embarrassed.',
    ddThreshold: 0.18,
    prestigeReq: 60,
    accent: '#48BB78',
    signature: 'Hon. Tan Wei',
    title: 'Deputy Director',
  },
  {
    id: 'marlin',
    name: 'Marlin Capital Allocators',
    allocation: 120_000_000,
    mandate: 'Alpha-first · 4-quarter review',
    personality: 'Aggressive. Expects alpha. Doesn’t do excuses.',
    ddThreshold: 0.20,
    prestigeReq: 50,
    accent: '#FC8181',
    signature: 'Dana Marlin',
    title: 'Managing Partner',
  },
  {
    id: 'greenwich',
    name: 'The Greenwich Foundation',
    allocation: 90_000_000,
    mandate: 'ESG-screened · no fossil-heavy exposure',
    personality: 'Will exit if you trade carbon or coal heavily.',
    ddThreshold: 0.12,
    prestigeReq: 35,
    accent: '#68D391',
    signature: 'Dr. Eleanor Greenwich',
    title: 'Executive Director',
  },
  {
    id: 'sterling_pension',
    name: 'Sterling Pension Trust',
    allocation: 250_000_000,
    mandate: 'UK retirees · annual review',
    personality: 'Slow-moving. Asks hard questions in writing.',
    ddThreshold: 0.10,
    prestigeReq: 45,
    accent: '#F2C75A',
    signature: 'Margaret Hollis',
    title: 'Chair of Investments',
  },
]

export function lpById(id) {
  return LP_CATALOG.find(l => l.id === id) || null
}

// Returns the effective DD threshold at this AUM (tighter as you grow).
export function effectiveDdThreshold(lp, aum) {
  if (!lp) return Infinity
  return lp.ddThreshold * ddThresholdMultiplier(aum)
}

// Active LPs on the cap table. Each saved entry is { id, allocation, joinedAt }.
export function activeLps(state) {
  return (state?.lps || []).map(slot => ({ ...slot, def: lpById(slot.id) })).filter(x => x.def)
}

export function totalLpCapital(state) {
  return (state?.lps || []).reduce((s, slot) => s + (slot.allocation || 0), 0)
}

// Retained earnings = everything in AUM that isn't LP money.
export function retainedEarnings(state) {
  return Math.max(0, (state?.aum || 0) - totalLpCapital(state))
}

// Roll a drawdown letter if any active LP is being squeezed past their
// effective threshold AND we don't already have a pending letter. Returns
// the LP id that's leaving, or null. Picks the *most-fragile* (lowest
// effective threshold) LP first so the player feels the right pressure.
export function rollRedemptionLetter(state) {
  if (state?.pendingLpLetter) return null
  const peak = state?.peakAum || state?.aum || 0
  if (peak <= 0) return null
  const drawdown = Math.max(0, (peak - (state.aum || 0)) / peak)
  if (drawdown <= 0) return null
  const slots = activeLps(state)
  let worst = null
  let worstEffective = Infinity
  for (const s of slots) {
    if (state.warnedLpIds?.includes(s.id)) continue
    const eff = effectiveDdThreshold(s.def, state.aum || 0)
    if (drawdown >= eff && eff < worstEffective) {
      worstEffective = eff
      worst = s
    }
  }
  return worst ? worst.id : null
}

// Offer a new LP if prestige clears their req AND they aren't already on
// the cap table, haven't redeemed, haven't recently declined an offer.
// Returns the LP id offered, or null.
export function rollNewLpOffer(state) {
  if (state?.pendingLpLetter) return null
  const prestige = state?.prestige || 0
  const activeIds = new Set((state?.lps || []).map(l => l.id))
  const redeemedIds = new Set(state?.redeemedLpIds || [])
  const decliningIds = new Set(state?.declinedLpIds || [])
  const eligible = LP_CATALOG.filter(lp =>
    prestige >= lp.prestigeReq &&
    !activeIds.has(lp.id) &&
    !redeemedIds.has(lp.id) &&
    !decliningIds.has(lp.id),
  )
  if (eligible.length === 0) return null
  return eligible[Math.floor(Math.random() * eligible.length)].id
}

// Body copy for the LP letters — pulled out so the engine stays clean.
export function redemptionLetterCopy(lp, drawdownPct, aum) {
  const eff = (lp.ddThreshold * ddThresholdMultiplier(aum)) * 100
  const pct = (drawdownPct * 100).toFixed(1)
  return {
    salutation: `Dear ${'partner'},`,
    body: [
      `${lp.name} has reviewed the monthly note. The drawdown of ${pct}% has crossed the mandate we agreed at allocation.`,
      `Under section 4.2 of the side letter we are obligated to issue a redemption notice. We would prefer to do this without drama.`,
      `Our threshold of record is ${eff.toFixed(1)}%. The board is aware.`,
    ],
    signoff: `Regards,\n${lp.signature}\n${lp.title}, ${lp.name}`,
  }
}

export function offerLetterCopy(lp) {
  return {
    salutation: `Dear partner,`,
    body: [
      `${lp.name} has been watching your firm for some time. Your recent performance and prestige in the market have not gone unnoticed.`,
      lp.personality,
      `We are prepared to allocate ${formatM(lp.allocation)} subject to the standard mandate (${lp.mandate}). The committee meets next Tuesday.`,
    ],
    signoff: `With anticipation,\n${lp.signature}\n${lp.title}, ${lp.name}`,
  }
}

function formatM(n) {
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}bn`
  return `$${Math.round(n / 1_000_000)}m`
}
