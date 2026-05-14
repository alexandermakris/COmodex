// Career Eras — randomized macro backdrop that themes a whole run.
// Picked at run start; persisted with the save; surfaced in the top bar.
//
// Each era declares:
//   id, name, vibe (1-liner), starring commodities, an example headline,
//   an accent colour + icon, a per-commodity weight (used to tilt shock
//   frequency), and a rival-firm name pool.
//
// Event/news/rumour pools are filtered by `eraTags`. Items without any
// tag are universal and fire in every era.

export const ERAS = [
  {
    id: 'peak_oil',
    name: 'Peak Oil',
    vibe: '2005–08. Crude is the protagonist. OPEC drama. $147 dreams.',
    starring: ['CRUDE', 'NATGAS'],
    headline: 'IEA warns world demand outpacing new discovery — Brent through $130',
    accent: '#E07A3B',
    icon: '🛢️',
    // commodity volatility / event-weight multiplier
    commodityWeight: { CRUDE: 1.8, NATGAS: 1.4, GOLD: 1.0, COPPER: 0.9, WHEAT: 0.9 },
    // rival "firm" name pool — used in engine/rivals.js
    rivalFirms: [
      'Caspian Hydrocarbons',
      'Gulf Crest Energy',
      'Northridge Petroleum',
      'Aramco Forward Desk',
      'Houston Wildcat Capital'
    ]
  },
  {
    id: 'green_transition',
    name: 'Green Transition',
    vibe: '2030s. Lithium, copper, carbon credits. Fossil fuels in retreat.',
    starring: ['COPPER', 'GOLD'],  // GOLD as the closest proxy for metals/critical-minerals dynamics in current engine
    headline: 'EU bans new ICE sales — copper curve dislocates as grid spend surges',
    accent: '#3FB37A',
    icon: '🌱',
    commodityWeight: { CRUDE: 0.7, NATGAS: 0.8, GOLD: 1.1, COPPER: 1.9, WHEAT: 1.0 },
    rivalFirms: [
      'Lithion Resources',
      'Verdant Metals Partners',
      'Cobalt Ridge Capital',
      'Cathode Commodities',
      'Bluegrid Mining'
    ]
  },
  {
    id: 'inflation_shock',
    name: 'Inflation Shock',
    vibe: '2022–24. CPI lurches. Gold + agri rip. Central banks panic.',
    starring: ['GOLD', 'WHEAT'],
    headline: 'Core CPI prints 9.1% — Fed hikes 100bp emergency. Gold rips $80.',
    accent: '#D4AF37',
    icon: '💸',
    commodityWeight: { CRUDE: 1.0, NATGAS: 1.0, GOLD: 1.7, COPPER: 0.9, WHEAT: 1.6 },
    rivalFirms: [
      'Sovereign Bullion Partners',
      'Hardacre Macro',
      'Granary Capital',
      'Realwealth Holdings',
      'Vault & Field Trading'
    ]
  }
]

export const ERAS_BY_ID = ERAS.reduce((acc, e) => { acc[e.id] = e; return acc }, {})

export function getEra(id) {
  return ERAS_BY_ID[id] || null
}

export function randomEraId(rng = Math.random) {
  return ERAS[Math.floor(rng() * ERAS.length)].id
}

// True if an item belongs in the given era's pool.
// An item with no `eraTags` is universal (fires in every era).
export function itemMatchesEra(item, eraId) {
  if (!item) return false
  const tags = item.eraTags
  if (!tags || (Array.isArray(tags) && tags.length === 0)) return true
  if (!eraId) return true
  return tags.includes(eraId)
}

// Weight multiplier for a commodity in this era (used by shockWeight).
export function eraCommodityWeight(eraId, commodityId) {
  const era = getEra(eraId)
  if (!era || !commodityId) return 1
  return era.commodityWeight?.[commodityId] ?? 1
}
