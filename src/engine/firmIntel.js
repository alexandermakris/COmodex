// firmIntel.js — what the firm BELIEVES about the physical world (M3).
//
// world.physical is engine truth. This module is the only bridge between
// that truth and the player: every number it hands out is an OBSERVATION —
// truth plus a seeded, source-dependent error, taken on a specific day, by a
// specific source, and aging ever since. The UI must read exclusively
// through intelView() / the action helpers here; no component may touch the
// chain directly for anything the player isn't supposed to know.
//
// The information game this begins (locked rules):
//   - Estimates are ranges with confidence + staleness + source — a player
//     can always tell "my firm isn't sure" from "I don't understand".
//   - ASK OPERATIONS: accurate, but the answer lands TOMORROW, through the
//     normal day step and the normal inbox. Latency is Advance.
//   - CALL BROKER: instant, but noisier and systematically biased — the
//     broker talks their book. Calling twice the same day returns the same
//     seeded answer; there is nothing to farm.
//   - The weekly EIA print is the public correction: beliefs about US
//     inventories and runs snap to the published truth, and the gap between
//     what the firm believed and what printed is kept for the player to see.
//   - No investigation ever reveals exact truth — even Operations carries
//     residual error.
//
// Per-firm perception (assets, offices, relationships) is designed in via
// intelProfileForFirm() — one default profile ships now; later firms can
// override source quality and passive coverage without touching the model.

import { CHAIN, trueWeeklyDelta } from './physical/oilChain.js'
import { gaussian, mulberry32, clamp } from './prng.js'

// ── the observable world: nodes → metrics ──────────────────────────────────
export const INTEL_NODES = {
  permian: {
    label: 'PERMIAN', sub: 'Production basin',
    metrics: ['permianRate'],
    why: 'The barrels start here. When wellheads freeze or drilling slows, every tank downstream feels it — days later.',
  },
  cushing: {
    label: 'CUSHING', sub: 'Pipeline crossroads · storage',
    metrics: ['cushingInv'],
    why: 'The delivery point for WTI futures. When these tanks drain, the paper market is arguing over fewer real barrels.',
  },
  usgc: {
    label: 'US GULF', sub: 'Refining · export terminals',
    metrics: ['usgcInv', 'refineryRuns'],
    why: 'Where crude becomes product and cargoes. Runs set crude demand; the dock decides whether barrels stay or sail.',
  },
  rotterdam: {
    label: 'ROTTERDAM', sub: 'European import hub',
    metrics: ['rotterdamInv'],
    why: 'Europe’s crude larder. When it runs lean, the Atlantic arb opens and US barrels get pulled across.',
  },
}

export const INTEL_METRICS = {
  permianRate: { label: 'Production rate', unit: 'mbpd', decimals: 1,
    truth: c => c.permian.rate, band: { high: 0.15, medium: 0.35, low: 0.6 } },
  cushingInv: { label: 'Inventory', unit: 'm bbl', decimals: 0,
    truth: c => c.cushing.inventory, band: { high: 1.5, medium: 3, low: 5 } },
  usgcInv: { label: 'Inventory', unit: 'm bbl', decimals: 0,
    truth: c => c.usgc.inventory, band: { high: 6, medium: 12, low: 20 } },
  refineryRuns: { label: 'Refinery runs', unit: '%', decimals: 1,
    truth: c => c.refining.runRate / CHAIN.REFINING_CAPACITY * 100,
    band: { high: 1, medium: 2.5, low: 4 } },
  rotterdamInv: { label: 'Inventory', unit: 'm bbl', decimals: 0,
    truth: c => c.rotterdam.inventory, band: { high: 2, medium: 4, low: 7 } },
  weeklyDelta: { label: 'US weekly stock change', unit: 'm bbl', decimals: 1,
    truth: c => trueWeeklyDelta(c), band: { high: 0.6, medium: 1.4, low: 2.5 } },
}

// One default perception profile for now; firms diverge here later.
export function intelProfileForFirm() {
  return {
    sources: {
      ops:    { label: 'Operations',  quality: 'high',   bias: 0 },
      broker: { label: 'Broker desk', quality: 'medium', bias: 0.6 }, // × medium band, seeded direction
      model:  { label: 'Desk model',  quality: 'medium', bias: 0 },
      analyst:{ label: 'Analyst desk',quality: 'medium', bias: 0 },
      print:  { label: 'EIA print',   quality: 'high',   bias: 0 },
      site:   { label: 'Your own eyes', quality: 'high', bias: 0 },  // M6 — being there
    },
    // Passive re-observation cadence (days) — what the firm just knows
    // without being asked. US storage/runs deliberately have NO passive
    // refresh: they go stale between prints unless the player digs.
    passive: { rotterdamInv: 5, permianRate: 7 },
  }
}

// ── seeded observation ─────────────────────────────────────────────────────
function hashKey(seed, day, metric, sourceKind) {
  let h = (seed >>> 0) ^ (day * 2654435761 >>> 0)
  const s = metric + ':' + sourceKind
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h >>> 0
}

// truth + source error → a belief record. Never exact: even 'high' quality
// carries half-band gaussian error.
export function observe(chain, metricKey, day, seed, sourceKind, profile) {
  const metric = INTEL_METRICS[metricKey]
  const source = profile.sources[sourceKind]
  const rng = mulberry32(hashKey(seed, day, metricKey, sourceKind))
  const band = metric.band[source.quality]
  let error = gaussian(rng) * band * 0.5
  if (source.bias) {
    // The broker's book: a consistent directional lean, re-rolled weekly.
    const dirRng = mulberry32(hashKey(seed, Math.floor(day / 7), metricKey, 'bias'))
    const dir = dirRng() < 0.5 ? -1 : 1
    error += dir * source.bias * metric.band.medium
  }
  return {
    estimate: +(metric.truth(chain) + error).toFixed(4),
    quality: source.quality,
    observedDay: day,
    source: source.label,
  }
}

export function seedIntel(chain, seed, day = 365) {
  const profile = intelProfileForFirm()
  const beliefs = {}
  for (const key of Object.keys(INTEL_METRICS)) {
    // Joining the desk mid-stream: beliefs of varied age, none fresh.
    const age = 2 + (hashKey(seed, 0, key, 'seed-age') % 5)
    beliefs[key] = observe(chain, key, day - age, seed, key === 'weeklyDelta' ? 'model' : 'analyst', profile)
  }
  return { beliefs, pendingOps: null, opsReports: [], lastPrint: null, siteExperience: {} }
}

// ── M6: being there ────────────────────────────────────────────────────────
// A day on the ground refreshes every metric of that place with the best
// source the firm has — your own eyes. Still an observation, never truth.
export function applySiteObservations(intel, chain, obsList, seed) {
  if (!obsList?.length) return intel
  const profile = intelProfileForFirm()
  const beliefs = { ...intel.beliefs }
  for (const { node, day } of obsList) {
    for (const key of INTEL_NODES[node]?.metrics || []) {
      beliefs[key] = observe(chain, key, day, seed, 'site', profile)
    }
  }
  return { ...intel, beliefs }
}

// Coming home changes you for good: the visited place keeps a permanent
// confidence floor — its intel can go stale, but never fully dark again.
export function applyFloorGrants(intel, grants) {
  if (!grants?.length) return intel
  const siteExperience = { ...(intel.siteExperience || {}) }
  for (const g of grants) siteExperience[g.node] = { floor: g.floor, gainedDay: g.day, kind: g.kind }
  return { ...intel, siteExperience }
}

// ── the daily step (runs inside STEP_MARKET, after the physical phase) ─────
export function stepIntel(intel, chain, day, seed) {
  const profile = intelProfileForFirm()
  const beliefs = { ...intel.beliefs }

  // The desk's own nowcast of the weekly number ticks daily.
  beliefs.weeklyDelta = observe(chain, 'weeklyDelta', day, seed, 'model', profile)

  // Passive coverage on its cadence.
  for (const [key, every] of Object.entries(profile.passive)) {
    if (day % every === 0) {
      beliefs[key] = observe(chain, key, day, seed, 'analyst', profile)
    }
  }

  // An Operations request lands the morning after it was made — through
  // this step and the derived inbox, never a separate timer.
  let pendingOps = intel.pendingOps
  let opsReports = intel.opsReports
  if (pendingOps && day > pendingOps.day) {
    const node = INTEL_NODES[pendingOps.node]
    const lines = []
    for (const key of node?.metrics || []) {
      beliefs[key] = observe(chain, key, day, seed, 'ops', profile)
      const m = INTEL_METRICS[key]
      lines.push(`${m.label}: ~${beliefs[key].estimate.toFixed(m.decimals)} ${m.unit}`)
    }
    opsReports = [...opsReports, {
      day, node: pendingOps.node, nodeLabel: node?.label || pendingOps.node,
      lines,
    }].slice(-6)
    pendingOps = null
  }

  return { ...intel, beliefs, pendingOps, opsReports }
}

// ── player actions (reducer helpers) ───────────────────────────────────────
export function askOperations(intel, nodeId, day) {
  if (intel.pendingOps) return intel                 // one request in flight
  if (!INTEL_NODES[nodeId]) return intel
  return { ...intel, pendingOps: { node: nodeId, day } }
}

export function callBroker(intel, chain, nodeId, day, seed) {
  const node = INTEL_NODES[nodeId]
  if (!node) return intel
  const profile = intelProfileForFirm()
  const beliefs = { ...intel.beliefs }
  for (const key of node.metrics) {
    beliefs[key] = observe(chain, key, day, seed, 'broker', profile)
  }
  return { ...intel, beliefs }
}

// The EIA print corrects the firm's US picture to the published numbers.
// Called from APPLY_EVENT via the event's own result — one pipeline.
export function applyEiaPrint(intel, chain, print, seed) {
  const profile = intelProfileForFirm()
  const firmEstimateAtPrint = intel.beliefs.weeklyDelta?.estimate ?? null
  const beliefs = { ...intel.beliefs }
  for (const key of ['cushingInv', 'usgcInv', 'refineryRuns']) {
    beliefs[key] = observe(chain, key, print.day, seed, 'print', profile)
  }
  beliefs.weeklyDelta = {
    estimate: print.actual, quality: 'high', observedDay: print.day, source: 'EIA print',
  }
  return {
    ...intel, beliefs,
    lastPrint: {
      day: print.day, actual: print.actual, expected: print.expected,
      firmEstimate: firmEstimateAtPrint,
    },
  }
}

// ── the view: the ONLY thing the UI reads ──────────────────────────────────
// Confidence downgrades with age: knowledge rots even if nobody touches it —
// except where you have BEEN (M6): a visited place's floor holds.
const LADDER = ['low', 'medium', 'high']
const METRIC_NODE = Object.fromEntries(
  Object.entries(INTEL_NODES).flatMap(([nodeId, n]) => n.metrics.map(m => [m, nodeId])))

function effectiveConfidence(quality, age, floor = null) {
  let i = LADDER.indexOf(quality)
  if (age >= 7) i -= 1
  if (age >= 14) i -= 1
  if (floor != null) i = Math.max(i, LADDER.indexOf(floor))
  return LADDER[Math.max(0, i)]
}

function metricView(belief, metricKey, day, intel) {
  const metric = INTEL_METRICS[metricKey]
  if (!belief) return null
  const age = Math.max(0, day - belief.observedDay)
  const floor = intel?.siteExperience?.[METRIC_NODE[metricKey]]?.floor || null
  const confidence = effectiveConfidence(belief.quality, age, floor)
  const band = metric.band[confidence]
  const f = (x) => +x.toFixed(metric.decimals)
  return {
    label: metric.label, unit: metric.unit,
    lo: f(belief.estimate - band), hi: f(belief.estimate + band), mid: f(belief.estimate),
    confidence, ageDays: age, source: belief.source,
  }
}

// ── the world view: what the globe is allowed to know (W1) ─────────────────
// The globe renders BELIEF and public fact, exactly like the board. Chain
// nodes appear on the map with a confidence ring — full and bright when the
// firm's intel on that place is fresh and good, a faint sliver when it is
// stale guesswork. Two of the chain's nodes live at existing map ports
// (Houston = the US Gulf complex, Rotterdam = itself); Permian and Cushing
// are inland additions. The sea legs already exist as ambient routes; only
// the two pipeline legs are added here.
export const WORLD_GEO = {
  // Inland chain nodes to add to the map (ambient ports cover the rest).
  extraPorts: [
    { id: 'permian', name: 'Permian', country: 'USA', lat: 31.9, lon: -102.2, commodities: ['CRUDE'], size: 0.8 },
    { id: 'cushing', name: 'Cushing', country: 'USA', lat: 35.98, lon: -96.76, commodities: ['CRUDE'], size: 0.8 },
  ],
  pipelineRoutes: [
    { id: 'w-pipe-permian', label: 'Permian → Cushing', from: 'permian', to: 'cushing', commodities: ['CRUDE'], chokepoints: [] },
    { id: 'w-pipe-cushing', label: 'Cushing → US Gulf', from: 'cushing', to: 'houston', commodities: ['CRUDE'], chokepoints: [] },
  ],
  // Globe port id → intel node id (which rail opens when you click it).
  portToNode: { permian: 'permian', cushing: 'cushing', houston: 'usgc', rotterdam: 'rotterdam' },
}

const RING_BY_CONFIDENCE = {
  high: { frac: 1, color: '#E4C078' },
  medium: { frac: 0.62, color: '#C9A063' },
  low: { frac: 0.3, color: '#8E8B86' },
}

export function worldView(state) {
  const v = intelView(state)
  if (!v) return null
  // Each chain location's ring reads from its primary metric's EFFECTIVE
  // confidence (staleness already folded in by the view).
  const rings = {}
  for (const [portId, nodeId] of Object.entries(WORLD_GEO.portToNode)) {
    const primary = INTEL_NODES[nodeId]?.metrics[0]
    const m = v.metrics[primary]
    if (m) rings[portId] = RING_BY_CONFIDENCE[m.confidence] || RING_BY_CONFIDENCE.low
  }
  const disruptions = []
  if (v.public.hormuz.closed) disruptions.push('hormuz')
  if (v.public.suez.closed) disruptions.push('suez')

  // M4 — the player's own cargo on the map. Their firm fixed the vessel and
  // reads her AIS: her position is operational knowledge, not an intel leak.
  let playerCargo = null
  const cargo = (state.cargoes || [])[state.cargoes?.length - 1]
  if (cargo && cargo.status !== 'settled' && cargo.sailedDay != null) {
    const frac = cargo.status === 'atSea'
      ? clamp((state.dayIndex - cargo.sailedDay) / Math.max(1, cargo.etaDay - cargo.sailedDay), 0.02, 0.96)
      : 0.98  // at the anchorage / discharging off Rotterdam
    playerCargo = { routeId: 'RT-CRUDE-03', frac, label: cargo.vessel.toUpperCase(), status: cargo.status }
  }

  return { ...v, rings, disruptions, playerCargo, geo: WORLD_GEO }
}

export function intelView(state) {
  const intel = state.world?.intel
  const chain = state.world?.physical
  if (!intel || !chain) return null
  const day = state.dayIndex

  const metrics = {}
  for (const key of Object.keys(INTEL_METRICS)) {
    metrics[key] = metricView(intel.beliefs[key], key, day, intel)
  }

  // Public facts — knowable by nature, not leaks: chokepoint closures are
  // world news, freight is a quoted market, sailings are ship-tracking.
  const cp = (c) => ({
    closed: c.closedUntil > day,
    reopensInDays: c.closedUntil > day ? c.closedUntil - day : 0,
  })
  const daysToWednesday = ((3 - (((day % 7) + 1) % 7)) + 7) % 7  // 0 = prints today

  return {
    day,
    metrics,
    nodes: INTEL_NODES,
    public: {
      hormuz: cp(chain.chokepoints.hormuz),
      suez: cp(chain.chokepoints.suez),
      freightIndex: Math.round(100 + chain.freightPremium),
      enRouteCargoes: chain.enRoute.length,
      nextPrintInDays: daysToWednesday,
    },
    pendingOps: intel.pendingOps,
    lastPrint: intel.lastPrint,
  }
}
