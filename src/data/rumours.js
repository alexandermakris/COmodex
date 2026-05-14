// Desk Rumour Mill — rumour pool and roll function
// Each rumour represents overheard gossip on the trading floor.

import { itemMatchesEra } from './eras.js'

export const RUMOURS = [
  // ---- CRUDE OIL ----
  {
    id: 'r1',
    text: "Word is one of the Saudi ministers is pushing for a surprise cut at the next OPEC meeting. Unconfirmed, but my contact in Geneva says the mood has shifted.",
    commodity: 'CRUDE',
    direction: 'bullish',
    truthRate: 0.55,
    category: 'supply'
  },
  {
    id: 'r2',
    text: "Heard from a broker that a US refinery in the Gulf had a significant unplanned outage last night. Not public yet — she got it from someone on the ground.",
    commodity: 'CRUDE',
    direction: 'bullish',
    truthRate: 0.45,
    category: 'supply'
  },
  {
    id: 'r3',
    text: "A trading house in Geneva apparently just went short crude in size. Could be a hedge, could be a view. Take that for what it's worth.",
    commodity: 'CRUDE',
    direction: 'bearish',
    truthRate: 0.40,
    category: 'demand'
  },
  {
    id: 'r4',
    text: "Rumour on the desk is that Russia's been quietly selling forward contracts well below spot. Someone's trying to move barrels fast before the month rolls.",
    commodity: 'CRUDE',
    direction: 'bearish',
    truthRate: 0.50,
    category: 'geopolitical'
  },

  // ---- NATURAL GAS ----
  {
    id: 'r5',
    text: "Overheard at the bar — apparently a major Norwegian pipeline had maintenance extended by two weeks. Nothing filed officially yet, but the timing is suspicious.",
    commodity: 'NATGAS',
    direction: 'bullish',
    truthRate: 0.55,
    category: 'supply'
  },
  {
    id: 'r6',
    text: "Someone at an LNG terminal told a colleague that a cargo destined for the UK was redirected to Asia this morning. Higher bid over there apparently.",
    commodity: 'NATGAS',
    direction: 'bullish',
    truthRate: 0.60,
    category: 'demand'
  },
  {
    id: 'r7',
    text: "The weather desk is apparently telling their traders that the cold snap forecast for next week got revised warmer. If true, the heating demand story falls apart.",
    commodity: 'NATGAS',
    direction: 'bearish',
    truthRate: 0.50,
    category: 'macro'
  },
  {
    id: 'r8',
    text: "A utility trader told me European storage injections came in well above seasonal average this week. Nobody's talking about it publicly yet.",
    commodity: 'NATGAS',
    direction: 'bearish',
    truthRate: 0.45,
    category: 'supply'
  },

  // ---- GOLD ----
  {
    id: 'r9',
    text: "Heard a central bank in Southeast Asia has been quietly accumulating gold through intermediaries. Not on the books yet. Could move the needle if confirmed.",
    commodity: 'GOLD',
    direction: 'bullish',
    truthRate: 0.45,
    category: 'demand'
  },
  {
    id: 'r10',
    text: "There's a rumour going round that the Fed minutes have language suggesting fewer cuts than the market's priced in. Gold's going to feel that if it leaks early.",
    commodity: 'GOLD',
    direction: 'bearish',
    truthRate: 0.55,
    category: 'macro'
  },
  {
    id: 'r11',
    text: "Someone told me a major fund out of New York is rebalancing out of gold into equities this quarter. We're talking serious notional. Not confirmed.",
    commodity: 'GOLD',
    direction: 'bearish',
    truthRate: 0.40,
    category: 'demand'
  },
  {
    id: 'r12',
    text: "A contact at the IMF mentioned informally that one of the G7 discussions touched on coordinated currency intervention. That usually ends up being good for gold.",
    commodity: 'GOLD',
    direction: 'bullish',
    truthRate: 0.38,
    category: 'geopolitical'
  },

  // ---- COPPER ----
  {
    id: 'r13',
    text: "Word out of Santiago is that there's been a wildcat strike action at one of the big Chilean mines. Early days, nothing official filed, but the union reps are talking tough.",
    commodity: 'COPPER',
    direction: 'bullish',
    truthRate: 0.60,
    category: 'supply'
  },
  {
    id: 'r14',
    text: "Apparently the latest PMI prints out of China are going to disappoint when they drop. Manufacturing demand signal is softening — not what copper needs right now.",
    commodity: 'COPPER',
    direction: 'bearish',
    truthRate: 0.50,
    category: 'demand'
  },
  {
    id: 'r15',
    text: "A smelter in Zambia apparently had a serious power issue yesterday — I got this third-hand but the source is usually solid. Production could be down for days.",
    commodity: 'COPPER',
    direction: 'bullish',
    truthRate: 0.42,
    category: 'supply'
  },
  {
    id: 'r16',
    text: "Someone on the desk said the EU is about to fast-track new grid infrastructure legislation. If true, the copper demand story gets a fresh tailwind — worth watching.",
    commodity: 'COPPER',
    direction: 'bullish',
    truthRate: 0.35,
    category: 'regulatory'
  },

  // ---- WHEAT ----
  {
    id: 'r17',
    text: "A grain trader I know just flew back from Ukraine and said the harvest outlook is worse than what's being reported. Weather damage in the east. Take it with a pinch.",
    commodity: 'WHEAT',
    direction: 'bullish',
    truthRate: 0.55,
    category: 'supply'
  },
  {
    id: 'r18',
    text: "Heard that Egypt is in early talks to shift some of its standing wheat import contracts to Australian suppliers. That would take pressure off the Black Sea corridor.",
    commodity: 'WHEAT',
    direction: 'bearish',
    truthRate: 0.45,
    category: 'demand'
  },
  {
    id: 'r19',
    text: "Apparently Russia is considering loosening its wheat export quota ahead of schedule. If that comes through, it'll weigh on price. Still a rumour at this stage.",
    commodity: 'WHEAT',
    direction: 'bearish',
    truthRate: 0.50,
    category: 'regulatory'
  },
  {
    id: 'r20',
    text: "Someone at a Chicago shop mentioned USDA crop estimates next week might show a bigger shortfall than anticipated. Could be noise, but the whisper number is a miss.",
    commodity: 'WHEAT',
    direction: 'bullish',
    truthRate: 0.48,
    category: 'supply'
  },

  // ---- ERA: PEAK OIL ----
  {
    id: 'r_po_1',
    text: "Hearing a Russian official told a Geneva trading house that gas flows through Ukraine 'may need to be reviewed' next month. Take it for what it is.",
    commodity: 'CRUDE',
    direction: 'bullish',
    truthRate: 0.55,
    category: 'geopolitical',
    eraTags: ['peak_oil']
  },
  {
    id: 'r_po_2',
    text: "Saudi oil minister apparently briefed select journalists that the kingdom is comfortable with $100 Brent. Floor, not ceiling.",
    commodity: 'CRUDE',
    direction: 'bullish',
    truthRate: 0.50,
    category: 'supply',
    eraTags: ['peak_oil']
  },
  {
    id: 'r_po_3',
    text: "Chinese refinery utilisation numbers next week will reportedly print at a record. Their crude appetite is not slowing.",
    commodity: 'CRUDE',
    direction: 'bullish',
    truthRate: 0.50,
    category: 'demand',
    eraTags: ['peak_oil']
  },
  {
    id: 'r_po_4',
    text: "A Permian operator told someone at the conference that their decline rates are worse than guidance. The shale miracle has limits.",
    commodity: 'CRUDE',
    direction: 'bullish',
    truthRate: 0.45,
    category: 'supply',
    eraTags: ['peak_oil']
  },

  // ---- ERA: GREEN TRANSITION ----
  {
    id: 'r_gt_1',
    text: "Wire-and-cable buyers in Germany are reportedly going on long-term concentrate contracts at any price. The grid build is being front-loaded.",
    commodity: 'COPPER',
    direction: 'bullish',
    truthRate: 0.58,
    category: 'demand',
    eraTags: ['green_transition']
  },
  {
    id: 'r_gt_2',
    text: "Three big oil-major desks are reportedly being wound down by Q4. Capital is leaving the seat, not just the trade.",
    commodity: 'CRUDE',
    direction: 'bearish',
    truthRate: 0.45,
    category: 'macro',
    eraTags: ['green_transition']
  },
  {
    id: 'r_gt_3',
    text: "A Chilean state miner is apparently about to declare force majeure on Q3 deliveries. Power and water issues. Not yet public.",
    commodity: 'COPPER',
    direction: 'bullish',
    truthRate: 0.50,
    category: 'supply',
    eraTags: ['green_transition']
  },
  {
    id: 'r_gt_4',
    text: "EU is reportedly fast-tracking a 'critical minerals act' that puts copper on the strategic list. The procurement implications are huge.",
    commodity: 'COPPER',
    direction: 'bullish',
    truthRate: 0.55,
    category: 'regulatory',
    eraTags: ['green_transition']
  },

  // ---- ERA: INFLATION SHOCK ----
  {
    id: 'r_is_1',
    text: "A Fed insider told a CIO at lunch that the dot plot will move higher next meeting. Faster than the market is pricing.",
    commodity: 'GOLD',
    direction: 'bearish',
    truthRate: 0.50,
    category: 'macro',
    eraTags: ['inflation_shock']
  },
  {
    id: 'r_is_2',
    text: "Whisper number on next CPI is 60bp above consensus. The bond desk is already short. Equities don't know yet.",
    commodity: 'GOLD',
    direction: 'bullish',
    truthRate: 0.55,
    category: 'macro',
    eraTags: ['inflation_shock']
  },
  {
    id: 'r_is_3',
    text: "Two EM central banks are reportedly considering coordinated FX intervention to defend their currencies. That tends to spill into gold.",
    commodity: 'GOLD',
    direction: 'bullish',
    truthRate: 0.45,
    category: 'geopolitical',
    eraTags: ['inflation_shock']
  },
  {
    id: 'r_is_4',
    text: "Heard a major North African importer is about to issue an emergency wheat tender. They're nervous about reserves and they should be.",
    commodity: 'WHEAT',
    direction: 'bullish',
    truthRate: 0.55,
    category: 'demand',
    eraTags: ['inflation_shock']
  },
]

/**
 * rollRumours(state) — called each game day
 * Returns 0, 1, or 2 rumour objects from the pool.
 * ~20% chance of returning anything at all.
 * Avoids repeating rumours already in state.activeRumours.
 * Weighted slightly toward commodities the player holds positions in.
 */
export function rollRumours(state) {
  if (Math.random() >= 0.20) return []

  const activeIds = new Set((state.activeRumours || []).map(r => r.id))
  const pool = RUMOURS.filter(r => !activeIds.has(r.id) && itemMatchesEra(r, state.era))
  if (pool.length === 0) return []

  // Determine which commodities the player has open positions in
  const heldCommodities = new Set(
    (state.positions || []).map(p => p.commodityId)
  )

  // Build weighted array — held commodity rumours get 2x weight
  const weighted = []
  for (const rumour of pool) {
    weighted.push(rumour)
    if (rumour.commodity && heldCommodities.has(rumour.commodity)) {
      weighted.push(rumour) // extra entry = higher probability
    }
  }

  // Pick 1 or 2 rumours (roughly 60/40 split)
  const count = Math.random() < 0.6 ? 1 : 2
  const selected = []
  const usedIds = new Set()

  for (let i = 0; i < count && weighted.length > 0; i++) {
    // Filter out already-selected ids from weighted pool
    const available = weighted.filter(r => !usedIds.has(r.id))
    if (available.length === 0) break
    const pick = available[Math.floor(Math.random() * available.length)]
    selected.push(pick)
    usedIds.add(pick.id)
  }

  return selected
}
