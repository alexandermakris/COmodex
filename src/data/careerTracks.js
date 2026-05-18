// Career tracks — chosen at ~day 365 of a Career run. The track shapes which
// events fire (via trackTags on events), the tone of the loop, and the
// rank-up criteria.
//
// Bank and Hedge Fund are the proof-of-concept tracks. Trading House and
// Prop Shop are stubs in this pass — they show up on the picker, are
// selectable, and gate a small set of themed events, but their full
// rank ladders / mechanics arrive in a later cycle.

export const CAREER_TRACKS = [
  {
    id: 'bank',
    label: 'Bank Trader',
    tagline: 'Big balance sheet. Slow climb. Real prestige.',
    description:
      "The default career ladder — intern → graduate → analyst → trader → senior → VP → partner. Client coverage, MD politics, year-end bonus, the works. Stable, lucrative, watched.",
    icon: '🏛',
    colour: '#C8A84B',
    pros: [
      'Standard 8-rank promotion ladder',
      'Year-end bonus is a meaningful step-up',
      'Brand on your CV — every exit option open',
    ],
    cons: [
      'MD politics matter',
      'Risk caps are tight',
      'Promotion clock is years, not months',
    ],
    isStub: false,
  },
  {
    id: 'hedge_fund',
    label: 'Hedge Fund',
    tagline: 'Smaller team. Larger book. LP letters.',
    description:
      "You leave the bank for a 12-person fund. Risk caps go up by 3x, headcount goes down. You write quarterly LP letters. Drawdown is a real word here. There is no MD; there is a Founder. Promotion is faster but the floor is lower.",
    icon: '🐺',
    colour: '#9F7AEA',
    pros: [
      '3x risk caps',
      'Promotion every 12-18 months when in profit',
      'No client-coverage drag — pure PnL',
    ],
    cons: [
      'Quarterly LP letter cadence',
      'Drawdown >15% = founder conversation',
      'Bonus follows fund performance, not yours',
    ],
    isStub: false,
  },
  {
    id: 'trading_house',
    label: 'Trading House',
    tagline: 'Physical flow. Cargoes. Sanctions.',
    description:
      "Geneva or Singapore desk. You trade physical barrels, vessels, certificates of origin. Sanctions exposure is a permanent backdrop. Compliance is your shadow.",
    icon: '🚢',
    colour: '#63B3ED',
    pros: [
      'Physical premium on top of paper PnL',
      'City bias toward Geneva/Singapore/Lagos',
      'Direct supplier/buyer relationships',
    ],
    cons: [
      'Sanctions risk every quarter',
      'Vessels can sink (literally)',
      'Margin compression in calm markets',
    ],
    isStub: true,
  },
  {
    id: 'prop_shop',
    label: 'Prop Shop',
    tagline: 'No clients. No safety net. Just the screen.',
    description:
      "A 30-person shop in Mayfair or the Loop. No clients, no LPs, no compliance overhead. You trade the firm's book against your sleeve. One big drawdown ends the run.",
    icon: '⚡',
    colour: '#FC8181',
    pros: [
      'Fastest promotion ladder (months, not years)',
      'No client meetings, no LP letters',
      'Highest payout ratio on PnL',
    ],
    cons: [
      'One -20% drawdown = career over',
      'Sleeve can be cut without notice',
      'No exit prestige — peers move sideways or out',
    ],
    isStub: true,
  },
]

export const CAREER_TRACKS_BY_ID = CAREER_TRACKS.reduce((acc, t) => {
  acc[t.id] = t
  return acc
}, {})

export function getCareerTrack(id) {
  return CAREER_TRACKS_BY_ID[id] || null
}
