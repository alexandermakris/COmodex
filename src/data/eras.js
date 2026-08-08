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
    mentorVoice: 'The Oil Lifer — names every Saudi minister by their kunya. Quotes Yergin.',
    // Era-specific voice — Feature 17. Consumed by brief generator + MD copy.
    voice: {
      briefOpeners: [
        'OPEC headline tape stayed quiet overnight. The desk is reading between the lines.',
        'Brent held above the line. The Riyadh meeting is still the only thing that matters this week.',
        'Inventory print at 10:30. Energy desks are quiet but coiled.',
      ],
      mdPhrases: ['the cycle', 'compliance', 'the floor', 'Saudi diplomacy', 'OPEC discipline', '$147'],
      wireSlug: 'OPEC tape · Brent floor',
    },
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
    mentorVoice: 'The Transition Architect — has a copper chart memorised for every grid in Europe.',
    voice: {
      briefOpeners: [
        'Copper bid in Asia overnight on grid-spend headlines from Brussels.',
        'Lithium chatter quiet, copper noisy. EU industrial print at 11.',
        'Carbon credit market opens 9 sharp. Watch the spread.',
      ],
      mdPhrases: ['the transition', 'grid spend', 'electrification', 'copper curve', 'ICE ban', 'green premium'],
      wireSlug: 'EU grid spend · Cu curve',
    },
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
    mentorVoice: 'The Survivor — talks in cycles. Always has a Volcker story.',
    voice: {
      briefOpeners: [
        'CPI print at 13:30. Gold desks are nervous; everyone else is more nervous.',
        'Real rates back below zero overnight. The hedges that worked yesterday work today.',
        'Fed speaker at 15:00. The desk has the transcript open in three windows.',
      ],
      mdPhrases: ['Volcker', 'the print', 'real rates', 'the cycle', 'the dollar', 'survival'],
      wireSlug: 'CPI · Fed · gold bid',
    },
    rivalFirms: [
      'Sovereign Bullion Partners',
      'Hardacre Macro',
      'Granary Capital',
      'Realwealth Holdings',
      'Vault & Field Trading'
    ]
  },
  {
    id: 'sanctions_world',
    name: 'Sanctions World',
    vibe: 'OFAC drops at 7am. Payment rails seize. Grain corridors close. Every desk has a compliance officer in it.',
    starring: ['CRUDE', 'BRENT', 'GOLD', 'WHEAT'],
    headline: 'Treasury adds three trading houses to SDN list — Brent gaps $4 on the open.',
    accent: '#B85042',
    icon: '🛂',
    commodityWeight: { CRUDE: 1.6, BRENT: 1.7, GOLD: 1.4, WHEAT: 1.4, COPPER: 0.9, NATGAS: 1.2 },
    mentorVoice: 'The Compliance Veteran — knows every loophole and which ones have closed.',
    voice: {
      briefOpeners: [
        'OFAC notice circulated overnight. Compliance has flagged three names; do not touch.',
        'Black Sea corridor status: status unchanged. The desk is treating that as significant.',
        'Two Russian houses added to SDN list before 6 a.m. Brent gapped on the open.',
      ],
      mdPhrases: ['the list', 'compliance', 'the corridor', 'the rails', 'wet docs', 'OFAC'],
      wireSlug: 'SDN list · corridor · rails',
    },
    rivalFirms: [
      'Trafalgar Logistics',
      'Bosphorus Cargoes',
      'Andean Trading Partners',
      'Geneva Petrochem Sarl',
      'Nicosia Commodities'
    ]
  },
  {
    id: 'soft_commodities',
    name: 'Soft Commodities',
    vibe: 'Weather is the boss. WASDE rules. El Niño rolls. Chocolatiers cry.',
    starring: ['COFFEE', 'COCOA', 'SUGAR', 'WHEAT', 'CORN'],
    headline: 'NOAA upgrades El Niño to strong — coffee gaps 8% on Brazilian output revision.',
    accent: '#7CB342',
    icon: '🌾',
    commodityWeight: { CRUDE: 0.7, NATGAS: 0.7, GOLD: 0.9, COPPER: 0.8, WHEAT: 1.6, CORN: 1.6, COFFEE: 1.8, COCOA: 1.8, SUGAR: 1.5 },
    mentorVoice: 'The Ag Specialist — quotes WASDE acreage from memory and tracks river flows.',
    voice: {
      briefOpeners: [
        'NOAA upgraded El Niño to strong overnight. Coffee desk is unusually quiet.',
        'WASDE drops at 17:00. The whole soft complex is positioning into it.',
        'Mississippi level fell another foot — barge freight rates are spiking.',
      ],
      mdPhrases: ['WASDE', 'the harvest', 'the river', 'the curve', 'NOAA', 'cocoa', 'barge'],
      wireSlug: 'WASDE · weather · barge freight',
    },
    rivalFirms: [
      'Mato Grosso Grains',
      'Côte d\'Ivoire Cacao Trading',
      'Sao Paulo Sugar Partners',
      'Punjab Agri Holdings',
      'Saskatchewan Crop Capital'
    ]
  },
  {
    id: 'replay_2008',
    name: '2008 Replay',
    vibe: 'Financial-system contagion. Counter-party panic. Copper crash. Gold haven flows.',
    starring: ['CRUDE', 'COPPER', 'GOLD', 'WHEAT'],
    headline: 'Tier-1 European bank misses interbank funding — copper drops 9%, gold bid.',
    accent: '#565A60',
    icon: '🌪️',
    commodityWeight: { CRUDE: 1.4, COPPER: 1.7, GOLD: 1.8, WHEAT: 1.3, NATGAS: 1.1 },
    mentorVoice: 'The Crisis Survivor — has the same suit jacket they wore through Lehman week. Talks in scenarios.',
    voice: {
      briefOpeners: [
        'Counter-party spreads widening overnight. Two desks have asked for collateral top-ups since 6 a.m.',
        'Interbank funding rate up 40bp from yesterday. The desk is on edge.',
        'Gold bid into Asia. Copper offered. The flight is on.',
      ],
      mdPhrases: ['counter-party', 'Lehman', 'tail risk', 'haven flows', 'the scenario', 'funding'],
      wireSlug: 'Counter-party · funding · haven flows',
    },
    rivalFirms: [
      'Stratford Distressed Capital',
      'Tail Risk Partners',
      'Vintage Funds Management',
      'Counterparty Hedge LLP',
      'Stoneridge Macro'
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
