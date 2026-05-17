// Office unlocks — geographic expansion gated by AUM milestones, not cash.
// At each threshold the player gets a letter card ("you've earned the right
// to plant a flag in X"); accepting opens the desk and adds a new local
// hire archetype + region-specific event bias.
//
// Cash-based unlocks have been replaced by these milestone gates because at
// scale, opening a desk is a strategic act, not a budget line.

import { officeByKey } from '../../data/officeCatalog.js'

export const OFFICE_UNLOCKS = [
  {
    key: 'newyork',
    aumThreshold: 10_000_000,
    region: 'North America · East Coast',
    eventBias: 'us_macro',
    localHire: 'NYC gas trader · ex-bank flow',
    headline: 'New York is open to you.',
    blurb: 'Henry Hub gas, North American power, the dollar-clearing desks. Bigger seats, louder phones.',
  },
  {
    key: 'geneva',
    aumThreshold: 50_000_000,
    region: 'Western Europe · Lake Geneva',
    eventBias: 'physical_metals',
    localHire: 'Refinery-floor metals trader',
    headline: 'Geneva will take a meeting.',
    blurb: 'Precious metals, refineries, the discreet wealth corridor. You will be one of perhaps thirty firms on the lake that matter.',
  },
  {
    key: 'singapore',
    aumThreshold: 150_000_000,
    region: 'Asia · LNG corridor',
    eventBias: 'asia_lng',
    localHire: 'LNG cargo trader · ex-Pavilion',
    headline: 'Singapore is the next room.',
    blurb: 'Asian hours, LNG cargoes, copper into China. Your book stops sleeping. The arbitrage gets exotic.',
  },
  {
    key: 'houston',
    aumThreshold: 400_000_000,
    region: 'US Gulf · physical oil',
    eventBias: 'us_oil',
    localHire: 'WTI bench trader · refining-margin lead',
    headline: 'Houston wants to host you.',
    blurb: 'WTI, refining margins, the American oil patch with your own eyes on the pipe. The desk that pays for the firm.',
  },
  {
    key: 'dubai',
    aumThreshold: 1_000_000_000,
    region: 'Gulf · sanctions arb',
    eventBias: 'sanctions',
    localHire: 'Sanctions-fluent crude trader',
    headline: 'Dubai is your last unlock.',
    blurb: 'Grains, sovereigns, and the kind of physical flow that does not get written about. Discreet, fast, lucrative, with paperwork.',
  },
]

export function unlockByKey(key) {
  return OFFICE_UNLOCKS.find(u => u.key === key) || null
}

// Returns the next office to unlock (the lowest-AUM one whose threshold the
// firm has crossed, that isn't already unlocked or pending). Null if nothing
// to surface right now.
export function nextOfficeUnlock(state) {
  if (state?.pendingOfficeUnlock) return null
  const aum = state?.aum || 0
  const unlocked = new Set(state?.unlockedOfficeKeys || (state?.offices || []).map(o => o.key))
  for (const u of OFFICE_UNLOCKS) {
    if (unlocked.has(u.key)) continue
    if (aum >= u.aumThreshold) return u
  }
  return null
}

// Merge in the office catalog data so the UI doesn't have to.
export function enrichedUnlock(unlock) {
  if (!unlock) return null
  const catalog = officeByKey(unlock.key)
  return { ...unlock, ...catalog, key: unlock.key }
}
