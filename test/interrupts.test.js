import test from 'node:test'
import assert from 'node:assert/strict'
import { loadStore, closeStore } from '../scripts/testHelpers/loadStore.mjs'
import { advance } from '../src/engine/advance.js'
import {
  evaluateDay, propose, nextCatalyst, createLedger, POLICY, CATEGORY,
  exposureTo, exposureToGroup, bookUtilisation, onDesk, eventRelevance,
} from '../src/engine/interrupts.js'

// Milestone 2 (docs/design/CORE_LOOP.md): the interrupt ledger.
//
// The load-bearing claim these tests defend is that salience is CONTEXTUAL —
// the same world event produces different answers for different players. Three
// profiles run through every relevance test: a player with no book, a player
// heavy in energy, and a player heavy in metals.
//
// Math.random is stubbed only to pin newCareer's own seed; the career layer
// itself is now seeded (prng.js careerRng), which is what makes the interrupt
// stream reproducible at all.

const { newCareer, reducer } = await loadStore()

test.after(closeStore)

function withFixedRandom(fn) {
  const oR = Math.random, oD = Date.now
  Math.random = () => 0.42
  Date.now = () => 1_700_000_000_000
  try { return fn() } finally { Math.random = oR; Date.now = oD }
}

function base(name = 'Ledger Test') {
  return reducer(newCareer({ name, identity: 'disciplined', slot: null, seedId: 'baseline' }), { type: 'START_DAY' })
}

// Inject a book directly. OPEN_POSITION is capped by rank (an intern may hold
// one position at 5%), which cannot express "heavily exposed to metals" — and
// these tests are about salience scoring, not about the trade-entry rules.
function withBook(s, ids, pctEach) {
  const eq = s.cash
  return {
    ...s,
    positions: ids.map((id, i) => ({
      id: `p${i}`, commodityId: id, direction: 'long', sizePct: pctEach, leverage: 1,
      entryPrice: s.prices[id], qty: (eq * pctEach / 100) / s.prices[id],
      notional: eq * pctEach / 100, openedDay: s.dayIndex,
    })),
  }
}

const PROFILE = {
  flat: (s) => s,
  energy: (s) => withBook(s, ['CRUDE', 'BRENT', 'NATGAS'], 22),
  metals: (s) => withBook(s, ['GOLD', 'COPPER'], 33),
}

// ─── salience inputs ─────────────────────────────────────────────────────────

test('exposure helpers read the player\'s actual book', () => {
  const { flat, energy, metals } = withFixedRandom(() => ({
    flat: PROFILE.flat(base()), energy: PROFILE.energy(base()), metals: PROFILE.metals(base()),
  }))
  assert.equal(exposureTo(flat, 'CRUDE'), 0)
  assert.equal(bookUtilisation(flat), 0)

  assert.ok(exposureTo(energy, 'CRUDE') > 0.1)
  assert.equal(exposureTo(energy, 'GOLD'), 0)
  assert.ok(exposureToGroup(energy, 'energy') > exposureToGroup(energy, 'metals'))

  assert.ok(exposureToGroup(metals, 'metals') > 0.5)
  assert.equal(exposureToGroup(metals, 'energy'), 0)
  assert.ok(bookUtilisation(metals) > 0)
})

test('onDesk distinguishes the desk the player actually sits on', () => {
  const s = withFixedRandom(base)
  const pool = ['CRUDE', 'BRENT', 'GOLD', 'SILVER', 'COPPER', 'NATGAS', 'WHEAT', 'CORN']
  const onIt = pool.filter(id => onDesk(s, id))
  assert.ok(onIt.length > 0, 'a career must start on some desk')
  assert.ok(onIt.length < pool.length, 'a desk is not every commodity')
})

test('THE HEADLINE PROPERTY: the same world event scores differently per player', () => {
  const { flat, energy, metals } = withFixedRandom(() => ({
    flat: PROFILE.flat(base()), energy: PROFILE.energy(base()), metals: PROFILE.metals(base()),
  }))
  // One event category, three players.
  const energyEvent = (s) => eventRelevance(s, 'energy')
  const metalsEvent = (s) => eventRelevance(s, 'metals')

  assert.ok(energyEvent(energy) > energyEvent(metals),
    'an energy print must matter more to the energy trader')
  assert.ok(metalsEvent(metals) > metalsEvent(energy),
    'a metals print must matter more to the metals trader')
  assert.ok(energyEvent(energy) > energyEvent(flat),
    'holding the exposure must beat holding nothing')
  // And the flat player is below the bar that would stop an Advance.
  assert.ok(energyEvent(flat) < POLICY.tier1Threshold)
})

test('a price move proposes only for the player holding it, scaled by exposure', () => {
  const built = withFixedRandom(() => {
    const b = base()
    const prev = PROFILE.energy(b)
    // Crude moves 6% overnight.
    const next = { ...prev, prices: { ...prev.prices, CRUDE: prev.prices.CRUDE * 1.06 } }
    const metalsPrev = PROFILE.metals(b)
    const metalsNext = { ...metalsPrev, prices: { ...metalsPrev.prices, CRUDE: metalsPrev.prices.CRUDE * 1.06 } }
    return { prev, next, metalsPrev, metalsNext }
  })
  const forEnergy = propose(built.next, built.prev).find(p => p.id === 'book_move')
  const forMetals = propose(built.metalsNext, built.metalsPrev).find(p => p.id === 'book_move')
  assert.ok(forEnergy, 'the crude holder must be offered the move')
  assert.ok(forEnergy.salience >= POLICY.tier1Threshold)
  // The metals player holds no crude — either no proposal, or one far weaker.
  assert.ok(!forMetals || forMetals.salience < forEnergy.salience)
})

// ─── tiers, muting, cooldowns, density ──────────────────────────────────────

test('tier 2 is admitted through mute, minTier, cooldown and a saturated ledger', () => {
  const s = withFixedRandom(base)
  const saturated = {
    ...s,
    bankrupt: true,
    interruptLedger: {
      lastByCategory: { [CATEGORY.RUN]: s.dayIndex },     // just fired
      lastById: { bankrupt: s.dayIndex },                  // id cooldown live
      admissions: Array.from({ length: 10 }, () => ({ id: 'x', tier: 1, day: s.dayIndex })),
    },
  }
  const { stop } = evaluateDay(saturated, s, {
    filters: { mute: ['bankrupt'], muteCategories: [CATEGORY.RUN], minTier: 2 },
  })
  assert.equal(stop.reason, 'bankrupt')
  assert.equal(stop.tier, 2)
})

test('tier 1 is muted by id, by category, and by raising the floor to tier 2', () => {
  const { prev, next } = withFixedRandom(() => {
    const prev = PROFILE.energy(base())
    const next = { ...prev, prices: { ...prev.prices, CRUDE: prev.prices.CRUDE * 1.08 } }
    return { prev, next }
  })
  assert.equal(evaluateDay(next, prev, {}).stop.reason, 'book_move')
  assert.equal(evaluateDay(next, prev, { filters: { mute: ['book_move'] } }).stop?.reason ?? null, null)
  assert.equal(evaluateDay(next, prev, { filters: { muteCategories: [CATEGORY.MARKET] } }).stop?.reason ?? null, null)
  assert.equal(evaluateDay(next, prev, { filters: { minTier: 2 } }).stop, null)
})

test('a tier-1 proposal below the salience threshold does not interrupt', () => {
  const { prev, next } = withFixedRandom(() => {
    const prev = PROFILE.energy(base())
    // A 0.2% wobble is not news.
    const next = { ...prev, prices: { ...prev.prices, CRUDE: prev.prices.CRUDE * 1.002 } }
    return { prev, next }
  })
  const p = propose(next, prev).find(x => x.id === 'book_move')
  assert.ok(!p || p.salience < POLICY.tier1Threshold)
  const { stop, proposals } = evaluateDay(next, prev, {})
  if (stop) assert.notEqual(stop.reason, 'book_move')
  const blocked = proposals.find(x => x.id === 'book_move')
  if (blocked) assert.equal(blocked.blocked, 'below_threshold')
})

test('a category that just interrupted is on cooldown', () => {
  const { prev, next } = withFixedRandom(() => {
    const prev = PROFILE.energy(base())
    const next = { ...prev, prices: { ...prev.prices, CRUDE: prev.prices.CRUDE * 1.08 } }
    return { prev, next }
  })
  const cooled = {
    ...next,
    interruptLedger: { ...createLedger(), lastByCategory: { [CATEGORY.MARKET]: next.dayIndex - 1 } },
  }
  const { stop, proposals } = evaluateDay(cooled, prev, {})
  const move = proposals.find(x => x.id === 'book_move')
  assert.equal(move.blocked, 'category_cooldown')
  if (stop) assert.notEqual(stop.category, CATEGORY.MARKET)
})

test('the same interrupt id respects its own cooldown, which recurring types shorten', () => {
  const { prev, next } = withFixedRandom(() => {
    const prev = PROFILE.energy(base())
    const next = { ...prev, prices: { ...prev.prices, CRUDE: prev.prices.CRUDE * 1.08 } }
    return { prev, next }
  })
  // book_move declares a 7-day id cooldown: 3 days ago is too soon, 9 is fine.
  const recent = { ...next, interruptLedger: { ...createLedger(), lastById: { book_move: next.dayIndex - 3 } } }
  assert.equal(propose(recent, prev).find(x => x.id === 'book_move').idCooldown, 7)
  assert.equal(evaluateDay(recent, prev, {}).proposals.find(x => x.id === 'book_move').blocked, 'id_cooldown')

  const older = { ...next, interruptLedger: { ...createLedger(), lastById: { book_move: next.dayIndex - 9 } } }
  assert.equal(evaluateDay(older, prev, {}).stop.reason, 'book_move')
})

test('the density cap stops a busy stretch from becoming a wall of interrupts', () => {
  const { prev, next } = withFixedRandom(() => {
    const prev = PROFILE.energy(base())
    const next = { ...prev, prices: { ...prev.prices, CRUDE: prev.prices.CRUDE * 1.08 } }
    return { prev, next }
  })
  const busy = {
    ...next,
    interruptLedger: {
      ...createLedger(),
      admissions: Array.from({ length: POLICY.densityMaxTier1 }, (_, i) => ({
        id: `other${i}`, tier: 1, day: next.dayIndex - 1,
      })),
    },
  }
  assert.equal(evaluateDay(busy, prev, {}).proposals.find(x => x.id === 'book_move').blocked, 'density')
})

test('an admission is written back to the ledger so the cooldown actually bites', () => {
  const { prev, next } = withFixedRandom(() => {
    const prev = PROFILE.energy(base())
    const next = { ...prev, prices: { ...prev.prices, CRUDE: prev.prices.CRUDE * 1.08 } }
    return { prev, next }
  })
  const { stop, ledger } = evaluateDay(next, prev, {})
  assert.equal(stop.reason, 'book_move')
  assert.equal(ledger.lastById.book_move, next.dayIndex)
  assert.equal(ledger.lastByCategory[CATEGORY.MARKET], next.dayIndex)
  assert.equal(ledger.admissions.length, 1)
})

// ─── Next Catalyst ───────────────────────────────────────────────────────────

test('Next Catalyst is player-relative, and never empty', () => {
  const { flat, energy, metals } = withFixedRandom(() => ({
    flat: PROFILE.flat(base()), energy: PROFILE.energy(base()), metals: PROFILE.metals(base()),
  }))
  const cFlat = nextCatalyst(flat)
  const cEnergy = nextCatalyst(energy)
  const cMetals = nextCatalyst(metals)

  // Everyone has something on the horizon (CORE_LOOP §2.10).
  assert.ok(cFlat && cEnergy && cMetals)

  // The flat player is exposed to no market, so a routine weekly print is not
  // a catalyst for them — the career clock is. This is the Milestone 1 fix:
  // EIA every Wednesday used to end everyone's Advance one day in.
  assert.equal(cFlat.kind, 'career')
  assert.ok(cFlat.daysAway > 5)

  // The exposed players get a real market catalyst instead.
  assert.equal(cEnergy.kind, 'market')
  assert.ok(cEnergy.relevance >= 0.35)
  assert.equal(cMetals.kind, 'market')
})

// ─── the interrupt stream: frequency, distribution, determinism ─────────────

const DISMISS = {
  cohort_review: (s) => reducer(s, { type: 'DISMISS_COHORT_REVIEW' }),
  quarterly_review: (s) => reducer(s, { type: 'DISMISS_QUARTERLY_REVIEW', bookSizeChange: 0 }),
  monthly_checkin: (s) => reducer(s, { type: 'DISMISS_MONTHLY_CHECKIN' }),
  regime_transition: (s) => reducer(s, { type: 'DISMISS_REGIME_TRANSITION' }),
  annual_report: (s) => reducer(s, { type: 'DISMISS_ANNUAL_REPORT' }),
  gala: (s) => reducer(s, { type: 'MARK_GALA_SEEN' }),
  annual_review: (s) => reducer(s, { type: 'DISMISS_ANNUAL_REVIEW' }),
  manage_out: (s) => reducer(s, { type: 'DISMISS_MANAGE_OUT' }),
  promotion: (s) => s.pendingPromotion
    ? reducer(s, { type: 'CONFIRM_PROMOTION', rank: s.pendingPromotion.id, rankLabel: s.pendingPromotion.label, cityId: null })
    : { ...s, promotionPending: false },
  headhunter_offer: (s) => reducer(s, { type: 'CLEAR_HEADHUNTER' }),
  insider_offer: (s) => reducer(s, { type: 'DECLINE_INSIDER' }),
  geopolitical_crisis: (s) => reducer(s, { type: 'DISMISS_GEOPOLITICAL_CRISIS' }),
  where_were_you: (s) => s.pendingWhereWereYou
    ? reducer(s, { type: 'MARK_WHERE_WERE_YOU_SEEN', id: s.pendingWhereWereYou }) : s,
  year_end_bonus: (s) => reducer(s, { type: 'COLLECT_YEAR_END_BONUS' }),
  partner_retirement: (s) => reducer(s, { type: 'DISMISS_PARTNER_RETIREMENT' }),
  transfer_offer: (s) => ({ ...s, pendingTransferOffers: [] }),
  client_request: (s) => ({ ...s, clientRequest: null }),
  client_portfolio: (s) => ({ ...s, pendingClientPortfolio: null }),
  career_arc: (s) => ({ ...s, pendingCareerArc: null }),
}

// Simulate a year the way a player would: advance, deal with whatever stopped
// you, advance again.
function playYear(profile) {
  return withFixedRandom(() => {
    let s = PROFILE[profile](base())
    const stops = []
    let days = 0, guard = 0
    while (days < 252 && guard++ < 600) {
      const r = advance(s, { horizon: 'month', reducer })
      days += r.digest.daysSimulated
      s = r.state
      if (r.stop.reason === 'horizon') continue
      stops.push({ reason: r.stop.reason, tier: r.stop.tier, category: r.stop.category, day: r.stop.day })
      const fn = DISMISS[r.stop.reason]
      s = fn ? fn(s) : s
    }
    return { stops, days }
  })
}

test('interrupt frequency lands near the target, and Tier 2 stays rare', () => {
  for (const profile of ['energy', 'metals']) {
    const { stops, days } = playYear(profile)
    const perMonth = stops.length / (days / 21)
    const t2 = stops.filter(s => s.tier === 2).length
    const t2PerMonth = t2 / (days / 21)
    assert.ok(perMonth >= 1.5 && perMonth <= 4.5,
      `${profile}: ${perMonth.toFixed(2)} stops/month is outside the intended band`)
    assert.ok(t2PerMonth <= 1.5,
      `${profile}: tier 2 at ${t2PerMonth.toFixed(2)}/month is not "relatively rare"`)
    assert.ok(stops.filter(s => s.tier === 1).length > 0, `${profile}: expected some opportunities`)
  }
})

test('a player with no book is quiet — nothing is manufactured to fill the silence', () => {
  const { stops, days } = playYear('flat')
  const perMonth = stops.length / (days / 21)
  assert.ok(perMonth < 1.5, `flat player at ${perMonth.toFixed(2)}/month — too busy for an empty book`)
  // Everything they do get is career: reviews happen whether or not you trade.
  assert.ok(stops.every(s => s.category === 'career'))
  assert.ok(stops.length > 0, 'the career clock must still reach them')
})

test('no single interrupt type dominates the stream — regime transitions especially', () => {
  for (const profile of ['energy', 'metals']) {
    const { stops } = playYear(profile)
    const counts = stops.reduce((m, s) => (m[s.reason] = (m[s.reason] || 0) + 1, m), {})
    const regimeShare = (counts.regime_transition || 0) / stops.length
    // Before Milestone 2 regime transitions were 59% of every stop — a
    // threshold classifier flipping across a boundary on a noisy variable.
    assert.ok(regimeShare < 0.15,
      `${profile}: regime transitions are ${(regimeShare * 100).toFixed(0)}% of stops`)
    for (const [reason, n] of Object.entries(counts)) {
      assert.ok(n / stops.length < 0.65, `${profile}: ${reason} dominates at ${n}/${stops.length}`)
    }
  }
})

test('the interrupt stream is deterministic for a fixed seed', () => {
  const a = playYear('energy')
  const b = playYear('energy')
  assert.deepEqual(a.stops.map(s => `${s.day}:${s.reason}`), b.stops.map(s => `${s.day}:${s.reason}`))
  assert.equal(a.days, b.days)
})

test('the interrupt stream matches its pinned baseline', () => {
  // Pinned so a future change to salience, cooldowns or the pacing bugs shows
  // up as a diff rather than as a vibe. Regenerate deliberately, never by
  // loosening the assertion.
  const { stops } = playYear('energy')
  assert.deepEqual(stops.slice(0, 10).map(s => s.reason), EXPECTED_ENERGY_STREAM)
})

const EXPECTED_ENERGY_STREAM = [
  'relevant_event', 'relevant_event', 'geopolitical_crisis', 'geopolitical_crisis',
  'quarterly_review', 'book_move', 'relevant_event', 'relevant_event',
  'geopolitical_crisis', 'cohort_review',
]

test('the same world produces different streams for different books', () => {
  const energy = playYear('energy').stops.map(s => s.reason).join(',')
  const metals = playYear('metals').stops.map(s => s.reason).join(',')
  assert.notEqual(energy, metals, 'two different books must not live the same year')
})
