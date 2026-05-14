// Narrative rivals — six named competitor firms whose moves drive
// "while you were away" story beats and the EventLog ticker.
//
// These are distinct from the leaderboard rivals in src/data/rivalFirms.js,
// which only track AUM growth for the rankings. Narrative rivals exist
// purely so the player has named foils to react to: poaches, big bets,
// fund closes, press profiles.
//
// Personalities feed the move-template flavour:
//   aggressive  — loud public bets, headline-grabbing
//   steady      — slow, large, prestige-led
//   contrarian  — fades consensus, takes opposite side
//   quant       — quiet, model-driven, hires PhDs
//   boutique    — small, refined, refuses to grow
//   scrappy     — undercapitalised hustlers, fast moves

export const NARRATIVE_RIVALS = [
  {
    id: 'marlowe',
    name: 'Marlowe Capital',
    personality: 'boutique',
    foundedYear: 1987,
    aum: 1_400_000_000,
    narrative: 'Refuses to take new LPs. Profiled in FT Weekend.',
    accent: '#C8A84B',
  },
  {
    id: 'hartwell',
    name: 'Hartwell & Co',
    personality: 'steady',
    foundedYear: 1962,
    aum: 6_800_000_000,
    narrative: 'Closing their twelfth vintage. Quiet, enormous.',
    accent: '#9F7AEA',
  },
  {
    id: 'vortex',
    name: 'Vortex Trading',
    personality: 'aggressive',
    foundedYear: 2009,
    aum: 2_100_000_000,
    narrative: 'Betting big on copper. Loud floor, louder PMs.',
    accent: '#FC8181',
  },
  {
    id: 'greycliff',
    name: 'Greycliff Partners',
    personality: 'quant',
    foundedYear: 2014,
    aum: 980_000_000,
    narrative: 'Doubled headcount in MIT PhDs. Press shy.',
    accent: '#63B3ED',
  },
  {
    id: 'sterling_macro',
    name: 'Sterling Macro',
    personality: 'contrarian',
    foundedYear: 1998,
    aum: 3_200_000_000,
    narrative: 'Short the consensus. Long the unfashionable.',
    accent: '#48BB78',
  },
  {
    id: 'northwind',
    name: 'Northwind Resources',
    personality: 'scrappy',
    foundedYear: 2019,
    aum: 320_000_000,
    narrative: 'Two desks in Calgary, no compliance officer.',
    accent: '#F2C75A',
  },
]

export function narrativeRivalById(id) {
  return NARRATIVE_RIVALS.find(r => r.id === id) || null
}

// Move templates the rivals draw from. Each template is parameterised by
// rival personality so the language matches who's making the move.
// `weight` biases roll probability by personality fit.
export const RIVAL_MOVES = [
  {
    kind: 'poach',
    text: ({ rival }) => `${rival.name} just poached an analyst off the street.`,
    fitsPersonality: ['aggressive', 'quant', 'scrappy'],
  },
  {
    kind: 'big_bet',
    text: ({ rival, commodity }) => `${rival.name} is reportedly long ${commodity} at scale.`,
    fitsPersonality: ['aggressive', 'contrarian'],
  },
  {
    kind: 'fund_close',
    text: ({ rival, sizeLabel }) => `${rival.name} closed a new ${sizeLabel} vintage.`,
    fitsPersonality: ['steady', 'boutique'],
  },
  {
    kind: 'press_profile',
    text: ({ rival }) => `${rival.name} was profiled in FT Weekend.`,
    fitsPersonality: ['boutique', 'steady', 'quant'],
  },
  {
    kind: 'desk_open',
    text: ({ rival, city }) => `${rival.name} opened a ${city} desk overnight.`,
    fitsPersonality: ['aggressive', 'scrappy'],
  },
  {
    kind: 'fade_consensus',
    text: ({ rival, commodity }) => `${rival.name} is shorting ${commodity} into the rally.`,
    fitsPersonality: ['contrarian', 'quant'],
  },
]

const COMMODITIES = ['copper', 'crude', 'natgas', 'gold', 'wheat', 'cocoa', 'iron ore', 'aluminium']
const SIZE_LABELS = ['$800m', '$1.2bn', '$2.4bn', '$3.6bn']
const CITIES      = ['Singapore', 'Houston', 'Geneva', 'Dubai', 'São Paulo', 'Hong Kong']

// Pick one rival + one move. Returns a structured event for the recap and log.
export function rollRivalMove(rng = Math.random) {
  const rival = NARRATIVE_RIVALS[Math.floor(rng() * NARRATIVE_RIVALS.length)]
  const candidates = RIVAL_MOVES.filter(m => m.fitsPersonality.includes(rival.personality))
  const pool = candidates.length > 0 ? candidates : RIVAL_MOVES
  const move = pool[Math.floor(rng() * pool.length)]
  const ctx = {
    rival,
    commodity: COMMODITIES[Math.floor(rng() * COMMODITIES.length)],
    sizeLabel: SIZE_LABELS[Math.floor(rng() * SIZE_LABELS.length)],
    city:      CITIES[Math.floor(rng() * CITIES.length)],
  }
  return {
    id: `move-${rival.id}-${move.kind}-${Date.now()}-${Math.floor(rng() * 1e6)}`,
    rivalId: rival.id,
    rivalName: rival.name,
    rivalAccent: rival.accent,
    kind: move.kind,
    text: move.text(ctx),
    t: Date.now(),
  }
}
