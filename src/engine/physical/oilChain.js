// oilChain.js — the physical layer under the crude market (career-slice M2).
//
// One deliberately small network, the signed slice chain:
//
//   PERMIAN ──pipe──▶ CUSHING ──pipe──▶ US GULF ──vessels──▶ ROTTERDAM
//                                        │   │                   ▲
//                                     refining exports      Middle East
//                                                          (via HORMUZ/SUEZ)
//
// Design rules (locked):
//   - This is NOT a scientific oil model. Every number exists to feed the
//     game's existing variable → coefficient → price stack, nothing more.
//   - The chain OWNS the crude-group variables `eia` (weekly US inventory Δ)
//     and `refinery` (US Gulf utilisation %), and CONTRIBUTES additive
//     premiums to `geo` and `freight`. It never touches prices directly.
//   - Pure + deterministic: step() takes an rng, returns a new chain, and
//     draws a FIXED number of gaussians per day (3) so streams never drift.
//   - Fully JSON-serializable — it lives in the save at state.world.physical.
//   - Mass balance is an invariant, not an aspiration: every inventory
//     change equals recorded inflows minus recorded outflows, exactly.
//     Constraints (full tanks, empty tanks, pipe caps) bind the FLOWS —
//     inventories are never clamped after the fact.
//
// Units: flows in mbpd (million barrels/day), inventories in m bbl.
// One step = one game day, so inventory += (in − out) × 1.

import { gaussian, mulberry32, clamp } from '../prng.js'

// ── the network's fixed plumbing (steady state balances by construction:
//    Cushing 4.0 in / 4.0 out · US Gulf 9.0 in / 9.0 out · Rott 3.0/3.0) ──
export const CHAIN = {
  PERMIAN_CAPACITY: 6.5,      // mbpd nameplate
  PERMIAN_RATE: 6.0,          // steady production
  PERMIAN_TO_CUSHING_SHARE: 0.6,
  PIPE_PERMIAN_CUSHING: 4.0,  // pipe cap
  OTHER_CUSHING_INFLOW: 0.4,  // unmodelled basins feeding Cushing
  PIPE_CUSHING_USGC: 4.0,
  OTHER_USGC_INFLOW: 5.0,     // unmodelled supply direct to the Gulf
  REFINING_CAPACITY: 8.5,     // US Gulf crude runs capacity
  UTIL_TARGET: 87,            // % — matches the refinery variable's mean
  EXPORT_BASE: 1.6,           // USGC → Rotterdam loadings
  EXPORT_TERMINAL_CAP: 2.4,
  EXPORT_MIN: 0.6,
  TRANSIT_DAYS: 14,           // Atlantic voyage
  ME_IMPORT_BASE: 1.4,        // Middle East seaborne supply into Rotterdam
  ROTTERDAM_DEMAND: 3.0,      // European refining draw

  CUSHING_CAPACITY: 76, CUSHING_MIN: 5,
  USGC_CAPACITY: 280, USGC_MIN: 40,
  ROTTERDAM_CAPACITY: 60, ROTTERDAM_MIN: 4,
  ROTTERDAM_NORMAL: 30,       // the level the export arb pulls toward
}

export function seedOilChain(seed) {
  const rng = mulberry32((seed ^ 0x9e3779b9) >>> 0)
  const jitter = (span) => (rng() - 0.5) * span
  const cushing = clamp(34 + jitter(6), 20, 55)
  const usgc = clamp(150 + jitter(20), 110, 200)
  const invTotal = +(cushing + usgc).toFixed(4)
  return {
    day: 0,
    permian: { rate: CHAIN.PERMIAN_RATE, outageUntil: 0, outageCut: 0 },
    refining: { runRate: CHAIN.REFINING_CAPACITY * CHAIN.UTIL_TARGET / 100, outageUntil: 0, outageCut: 0 },
    cushing: { inventory: +cushing.toFixed(4) },
    usgc: { inventory: +usgc.toFixed(4) },
    rotterdam: { inventory: +clamp(30 + jitter(8), 15, 45).toFixed(4) },
    enRoute: [],                       // [{ arriveDay, volume }]
    chokepoints: { hormuz: { closedUntil: 0 }, suez: { closedUntil: 0 } },
    geoPremium: 0,
    freightPremium: 0,
    invHistory: Array(8).fill(invTotal),
    wobble: { supply: 0, demand: 0, util: 0 },
    flows: null,
  }
}

// Advance the chain one day. ctx = { day, opec } — `opec` is the game's
// existing OPEC-compliance variable; higher compliance means enforced cuts,
// so Middle East seaborne supply into Rotterdam thins.
export function stepOilChain(chain, ctx, rng) {
  const day = ctx.day
  const hormuzClosed = chain.chokepoints.hormuz.closedUntil > day
  const suezClosed = chain.chokepoints.suez.closedUntil > day

  // Small mean-reverting wobbles — the chain's only randomness. Exactly
  // three draws per day, always, so the stream can never drift.
  const wobble = {
    supply: chain.wobble.supply * 0.88 + gaussian(rng) * 0.06,
    demand: chain.wobble.demand * 0.88 + gaussian(rng) * 0.05,
    util: chain.wobble.util * 0.90 + gaussian(rng) * 0.45,
  }

  // ── production ──
  const permianCut = chain.permian.outageUntil > day ? chain.permian.outageCut : 0
  const permianRate = Math.max(0, CHAIN.PERMIAN_RATE * (1 - permianCut) + wobble.supply)

  // ── Permian → Cushing (pipe cap, tank space) ──
  const cushingSpace = CHAIN.CUSHING_CAPACITY - chain.cushing.inventory
  const permianToCushing = Math.max(0, Math.min(
    permianRate * CHAIN.PERMIAN_TO_CUSHING_SHARE,
    CHAIN.PIPE_PERMIAN_CUSHING,
    Math.max(0, cushingSpace - CHAIN.OTHER_CUSHING_INFLOW),
  ))
  const otherCushing = Math.min(CHAIN.OTHER_CUSHING_INFLOW, Math.max(0, cushingSpace - permianToCushing))

  // ── Cushing → US Gulf (pipe cap, tank bottoms, downstream space) ──
  const cushingAvailable = Math.max(0, chain.cushing.inventory - CHAIN.CUSHING_MIN) + permianToCushing + otherCushing
  const usgcSpace = CHAIN.USGC_CAPACITY - chain.usgc.inventory
  const cushingToUsgc = Math.max(0, Math.min(
    CHAIN.PIPE_CUSHING_USGC, cushingAvailable,
    Math.max(0, usgcSpace - CHAIN.OTHER_USGC_INFLOW),
  ))
  const otherUsgc = Math.min(CHAIN.OTHER_USGC_INFLOW, Math.max(0, usgcSpace - cushingToUsgc))

  // ── US Gulf refining runs ──
  const refCut = chain.refining.outageUntil > day ? chain.refining.outageCut : 0
  const refCapacity = CHAIN.REFINING_CAPACITY * (1 - refCut)
  // Starvation throttle: a genuinely low Gulf tank cuts runs before it runs dry.
  const starvation = chain.usgc.inventory < 90 ? Math.max(0.8, chain.usgc.inventory / 90) : 1
  let runs = Math.max(0, refCapacity * clamp(CHAIN.UTIL_TARGET + wobble.util, 70, 98) / 100 * starvation)

  // ── exports: the geographic arb. A tight Rotterdam pulls barrels across
  //    the Atlantic; expensive freight pushes back. ──
  const freightIndexDelta = chain.freightPremium // vs base 100
  let exports_ = clamp(
    CHAIN.EXPORT_BASE
      + (CHAIN.ROTTERDAM_NORMAL - chain.rotterdam.inventory) * 0.03
      - freightIndexDelta * 0.004,
    CHAIN.EXPORT_MIN, CHAIN.EXPORT_TERMINAL_CAP,
  )

  // Both draws come from the same tank — scale down together if it binds.
  const usgcAvailable = Math.max(0, chain.usgc.inventory - CHAIN.USGC_MIN) + cushingToUsgc + otherUsgc
  const usgcDraw = runs + exports_
  if (usgcDraw > usgcAvailable && usgcDraw > 0) {
    const scale = usgcAvailable / usgcDraw
    runs *= scale
    exports_ *= scale
  }

  // ── the Atlantic: today's loading sails, old sailings arrive. The loading
  //    volume is rounded HERE (and reused in the flow record below) so the
  //    in-transit ledger and the flow ledger are the same numbers. ──
  exports_ = +exports_.toFixed(4)
  const arrivals = chain.enRoute.filter(s => s.arriveDay <= day).reduce((a, s) => a + s.volume, 0)
  const enRoute = chain.enRoute.filter(s => s.arriveDay > day)
  if (exports_ > 0) enRoute.push({ arriveDay: day + CHAIN.TRANSIT_DAYS, volume: exports_ })

  // ── Middle East supply into Rotterdam, through the chokepoints ──
  const opecFactor = clamp(1 - ((ctx.opec ?? 85) - 85) * 0.006, 0.7, 1.2)
  const hormuzFactor = hormuzClosed ? 0.35 : 1
  const suezFactor = suezClosed ? 0.55 : 1
  const meImports = CHAIN.ME_IMPORT_BASE * opecFactor * hormuzFactor * suezFactor

  // ── Rotterdam draw (bounded by what is actually in tank) ──
  const rotIn = arrivals + meImports
  const demandWanted = Math.max(0, CHAIN.ROTTERDAM_DEMAND + wobble.demand)
  const rotAvailable = Math.max(0, chain.rotterdam.inventory - CHAIN.ROTTERDAM_MIN) + rotIn
  const demand = Math.min(demandWanted, rotAvailable)

  // ── round the FLOWS once, then derive inventories from the rounded
  //    numbers — the mass-balance identity must hold to float epsilon, so
  //    inventories are never rounded independently of their flows ──
  const r4 = (x) => +x.toFixed(4)
  const flows = {
    permianToCushing: r4(permianToCushing), otherCushing: r4(otherCushing),
    cushingToUsgc: r4(cushingToUsgc), otherUsgc: r4(otherUsgc),
    runs: r4(runs), exports: r4(exports_), arrivals: r4(arrivals),
    meImports: r4(meImports), demand: r4(demand),
  }
  const cushingInv = chain.cushing.inventory + flows.permianToCushing + flows.otherCushing - flows.cushingToUsgc
  const usgcInv = chain.usgc.inventory + flows.cushingToUsgc + flows.otherUsgc - flows.runs - flows.exports
  const rotterdamInv = chain.rotterdam.inventory + flows.arrivals + flows.meImports - flows.demand

  // ── risk premiums the chokepoints feed into geo / freight ──
  const geoTarget = hormuzClosed ? 7 : 0
  const freightTarget = (suezClosed ? 28 : 0) + (hormuzClosed ? 16 : 0)
  const geoPremium = chain.geoPremium + (geoTarget - chain.geoPremium) * 0.35
  const freightPremium = chain.freightPremium + (freightTarget - chain.freightPremium) * 0.35

  const invTotal = cushingInv + usgcInv
  const invHistory = [...chain.invHistory.slice(-7), invTotal]

  return {
    ...chain,
    day,
    permian: { ...chain.permian, rate: +permianRate.toFixed(4) },
    refining: { ...chain.refining, runRate: flows.runs },
    cushing: { inventory: cushingInv },
    usgc: { inventory: usgcInv },
    rotterdam: { inventory: rotterdamInv },
    enRoute,
    geoPremium: +geoPremium.toFixed(4),
    freightPremium: +freightPremium.toFixed(4),
    invHistory,
    wobble,
    flows,
  }
}

// What the chain writes into the game's variable web each day.
//   set — variables the chain OWNS outright.
//   add — additive contributions layered on variables other systems share.
export function deriveVarPatch(prevChain, chain) {
  const weeklyDelta = chain.invHistory[chain.invHistory.length - 1] - chain.invHistory[0]
  return {
    set: {
      eia: clamp(weeklyDelta, -5, 5),
      refinery: clamp(chain.refining.runRate / CHAIN.REFINING_CAPACITY * 100, 75, 95),
    },
    add: {
      geo: chain.geoPremium - prevChain.geoPremium,
      freight: chain.freightPremium - prevChain.freightPremium,
    },
  }
}

// Event → physical world. Called from the APPLY_EVENT reducer when an
// event's apply() result carries a `physicalEffect` — physical events ride
// the ONE existing event pipeline, never a separate system.
export function applyPhysicalEffect(chain, effect, day) {
  let next = chain
  if (effect.closeChokepoint) {
    const { chokepoint, days } = effect.closeChokepoint
    if (next.chokepoints[chokepoint]) {
      next = { ...next, chokepoints: { ...next.chokepoints,
        [chokepoint]: { closedUntil: day + days } } }
    }
  }
  if (effect.productionOutage) {
    const { days, cut } = effect.productionOutage
    next = { ...next, permian: { ...next.permian, outageUntil: day + days, outageCut: cut } }
  }
  if (effect.refineryOutage) {
    const { days, cut } = effect.refineryOutage
    next = { ...next, refining: { ...next.refining, outageUntil: day + days, outageCut: cut } }
  }
  return next
}

// The true weekly US inventory change — what the EIA print reveals.
export function trueWeeklyDelta(chain) {
  return chain.invHistory[chain.invHistory.length - 1] - chain.invHistory[0]
}
