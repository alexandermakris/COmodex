// Vessel fleet generator. Creates 48 vessels with persistent human-readable IDs
// (VSL-001, LNG-014 etc.), stable route assignments, cargo P&L, and interpolated
// positions. All vessels are inspectable and specific.

import { PORTS, PORT_BY_ID, ROUTES, ROUTE_BY_ID, VESSEL_TYPES, VESSEL_ID_PREFIX, NAME_PREFIXES, NAME_SUFFIXES } from '../data/ports.js'
import { COMMODITIES } from './commodities.js'
import { mulberry32, pick, uniform } from './prng.js'

const FLAGS = ['🇱🇷','🇲🇭','🇵🇦','🇸🇬','🇲🇹','🇨🇾','🇬🇷','🇨🇳','🇯🇵','🇰🇷','🇳🇴','🇧🇸']
const FIRMS = ['Hartwell Co.', 'Voss SA', 'Tan Energy', 'Rashid B&C', 'Reyes EP', 'Mercantile Bulk', 'Pacific Grain', 'Atlas Energy']

// Counter state to keep vessel IDs monotonically increasing within a career.
// Stored on the fleet array as fleet.__nextIdx.
function nextVesselIdx(fleet) {
  const n = (fleet && fleet.__nextIdx) || 48
  return n
}

// Build a readable vessel ID: LNG-014, VSL-003
function makeVesselId(typeKey, idx) {
  const prefix = VESSEL_ID_PREFIX[typeKey] || 'VSL'
  return `${prefix}-${String(idx).padStart(3, '0')}`
}

// Compress real-world voyage time into game time.
function voyageDays(km, speedKnots) {
  const km_per_day = speedKnots * 1.852 * 24
  return Math.max(2, Math.round(km / km_per_day))
}

// Approximate haversine
function distKm(a, b) {
  const R = 6371
  const toRad = x => x * Math.PI / 180
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const aa = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(aa))
}

// Build one vessel object
function buildVessel(rng, idx, currentDay) {
  const route = pick(rng, ROUTES)
  const from = PORT_BY_ID[route.from]
  const to = PORT_BY_ID[route.to]
  const commodity = pick(rng, route.commodities)
  const types = Object.entries(VESSEL_TYPES).filter(([, v]) => v.commodities.includes(commodity))
  const [typeKey, type] = pick(rng, types)
  const km = distKm(from, to)
  const days = voyageDays(km, type.speed)
  const offset = Math.floor(uniform(rng, -days * 0.9, 0.1 * days))
  const departureDay = currentDay + offset
  const arrivalDay = departureDay + days
  const cargoQty = Math.round(type.cap * uniform(rng, 0.7, 1.0))
  const loadPriceRefDay = Math.max(0, departureDay)

  return {
    id: makeVesselId(typeKey, idx),
    vesselId: makeVesselId(typeKey, idx),
    name: `${pick(rng, NAME_PREFIXES)} ${pick(rng, NAME_SUFFIXES)}`,
    flag: pick(rng, FLAGS),
    firm: pick(rng, FIRMS),
    typeKey,
    typeLabel: type.label,
    speed: type.speed,
    routeId: route.id,
    routeLabel: route.label,
    cargo: { commodity, qty: cargoQty },
    from: from.id,
    to: to.id,
    departureDay,
    arrivalDay,
    voyageDays: days,
    status: 'enroute',
    diverted: false,
    delayDays: 0,
    loadPriceSnapshotDay: loadPriceRefDay,
    disruption: null   // e.g. 'Suez closure — rerouted via Cape'
  }
}

export function generateFleet(seed, currentDay) {
  const rng = mulberry32(seed)
  const count = 48
  const vessels = []
  for (let i = 0; i < count; i++) {
    vessels.push(buildVessel(rng, i + 1, currentDay))
  }
  vessels.__nextIdx = count + 1
  return vessels
}

export function vesselPosition(v, currentDay) {
  const from = PORT_BY_ID[v.from]
  const to = PORT_BY_ID[v.to]
  if (!from || !to) return { lat: 0, lon: 0, t: 0 }
  const totalDays = (v.arrivalDay + v.delayDays) - v.departureDay
  const elapsed = currentDay - v.departureDay
  let t = totalDays > 0 ? elapsed / totalDays : 1
  t = Math.max(0, Math.min(1, t))
  let midLat = (from.lat + to.lat) / 2
  let midLon = (from.lon + to.lon) / 2
  if (v.diverted) {
    midLat -= 12
    midLon -= 8
  }
  const lat = (1 - t) ** 2 * from.lat + 2 * (1 - t) * t * midLat + t * t * to.lat
  const lon = (1 - t) ** 2 * from.lon + 2 * (1 - t) * t * midLon + t * t * to.lon
  return { lat, lon, t }
}

export function vesselStatus(v, currentDay) {
  if (currentDay < v.departureDay) return 'loading'
  if (currentDay >= v.arrivalDay + v.delayDays) return 'discharging'
  if (v.diverted) return 'diverted'
  if (v.delayDays > 0) return 'delayed'
  return 'enroute'
}

// Refresh fleet: any vessel that has fully discharged (>5 days past arrival) gets
// replaced by a fresh vessel on a new route. Keeps stable monotonic IDs.
export function rotateFleet(fleet, currentDay, seedHint) {
  let nextIdx = fleet.__nextIdx || 48
  const out = fleet.map((v, i) => {
    if (currentDay > v.arrivalDay + v.delayDays + 5) {
      const rng = mulberry32(seedHint + currentDay + i)
      const fresh = buildVessel(rng, nextIdx, currentDay)
      // tweak departure so it starts soon
      fresh.departureDay = currentDay + Math.floor(uniform(rng, -2, 4))
      fresh.arrivalDay = fresh.departureDay + fresh.voyageDays
      fresh.loadPriceSnapshotDay = Math.max(0, fresh.departureDay)
      nextIdx++
      return fresh
    }
    return v
  })
  out.__nextIdx = nextIdx
  return out
}

// Apply a shipping disruption. predicate takes a vessel and returns true/false.
// kind = 'delay' | 'divert'. reason is a human-readable string.
export function applyShippingDisruption(fleet, predicate, kind, reason) {
  return fleet.map(v => {
    if (!predicate(v)) return v
    if (kind === 'delay') return { ...v, delayDays: v.delayDays + 5, status: 'delayed', disruption: reason || 'Shipping disruption — delayed' }
    if (kind === 'divert') return { ...v, diverted: true, delayDays: v.delayDays + 7, status: 'diverted', disruption: reason || 'Route disrupted — diverted' }
    return v
  })
}

// Chokepoint-based disruption: affects all vessels whose route touches the given chokepoint.
export function disruptByChokepoint(fleet, chokepoint, kind, reason) {
  return applyShippingDisruption(
    fleet,
    v => {
      const route = ROUTE_BY_ID[v.routeId]
      return route && (route.chokepoints || []).includes(chokepoint)
    },
    kind,
    reason
  )
}
