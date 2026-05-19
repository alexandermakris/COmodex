// Mock data for Phase 2 of Online Competitive Mode.
// Replaced by real Supabase reads in Phase 3.
//
// All of this is for the operator to see the UI populated. None of it
// persists, none of it dispatches to the engine. When Supabase tables
// land, every export here becomes an async query.

export const MOCK_YOUR_LEAGUES = [
  {
    id: 'league-friends-001',
    name: 'The Maths Department',
    invite_code: 'MATHS24',
    format: 'standard',
    duration_days: 14,
    day_in_league: 6,
    members: 4,
    your_position: 2,
    your_equity: 54_320,
    leader_equity: 58_100,
    privacy: 'private',
    sponsor: null,
    era: 'shale-boom',
    accent: '#C8A84B',
  },
  {
    id: 'league-friends-002',
    name: 'Houston Crude Crew',
    invite_code: 'CRUDE7',
    format: 'pairs-week',
    duration_days: 7,
    day_in_league: 3,
    members: 6,
    your_position: 1,
    your_equity: 56_800,
    leader_equity: 56_800,
    privacy: 'private',
    sponsor: null,
    era: 'pandemic',
    accent: '#A78BFA',
  },
]

export const MOCK_SPONSORED = [
  {
    id: 'sponsored-bloomberg-001',
    name: 'Bloomberg Energy Week',
    sponsor: { name: 'Bloomberg', logo_text: 'B', accent: '#F97316' },
    blurb:
      'The energy complex moves on real headlines. Trade crude, gas, gasoline. Top 3 split a desk demo at Bloomberg London.',
    prize: 'Bloomberg Terminal demo + £500',
    format: 'standard',
    duration_days: 7,
    starts_in_days: 2,
    members_joined: 1247,
    cap: 5000,
  },
  {
    id: 'sponsored-ig-001',
    name: 'IG Speedrun Sunday',
    sponsor: { name: 'IG', logo_text: 'IG', accent: '#EF4444' },
    blurb:
      'Race from $50k to $100k. Fastest trader wins. One day only. Winner takes the trophy and a £250 spread-bet credit.',
    prize: '£250 IG account credit',
    format: 'speedrun',
    duration_days: 1,
    starts_in_days: 5,
    members_joined: 412,
    cap: 1000,
  },
  {
    id: 'sponsored-ice-001',
    name: 'ICE Last Trader Standing',
    sponsor: { name: 'ICE', logo_text: 'ICE', accent: '#0EA5E9' },
    blurb:
      'Bottom 10% eliminated daily. Survive the week. Winner gets a day-on-the-desk at ICE Futures Europe.',
    prize: 'Day on the desk · ICE Futures Europe',
    format: 'lms',
    duration_days: 7,
    starts_in_days: 9,
    members_joined: 854,
    cap: 2000,
  },
]

// "Random league" templates the create-league screen can sample from.
// Coherent combos only — no Speedrun on a 90-day league, etc.
export const RANDOM_LEAGUE_PRESETS = [
  {
    blurb: 'Energy-only speedrun · fast, brutal',
    format: 'speedrun',
    duration_days: 1,
    commodities: ['CRUDE', 'BRENT', 'NATGAS', 'GASOLINE'],
    era: 'pandemic',
    modifiers: ['fast_markets'],
    starting_cash: 50000,
  },
  {
    blurb: 'Pairs week · gold vs copper macro',
    format: 'pairs-week',
    duration_days: 7,
    commodities: ['GOLD', 'COPPER', 'SILVER', 'PLATINUM'],
    era: 'stagflation',
    modifiers: [],
    starting_cash: 50000,
  },
  {
    blurb: 'All-In on a Shale Boom Friday',
    format: 'all-in',
    duration_days: 5,
    commodities: ['CRUDE', 'BRENT', 'NATGAS'],
    era: 'shale-boom',
    modifiers: ['bear_market'],
    starting_cash: 50000,
  },
  {
    blurb: 'Inverse week · softs only',
    format: 'inverse-week',
    duration_days: 7,
    commodities: ['COCOA', 'COFFEE', 'SUGAR', 'COTTON'],
    era: 'green-transition',
    modifiers: [],
    starting_cash: 50000,
  },
  {
    blurb: 'Season-long grind · grains and weather',
    format: 'standard',
    duration_days: 30,
    commodities: ['WHEAT', 'CORN', 'SOYBEANS'],
    era: 'gfc',
    modifiers: [],
    starting_cash: 100000,
  },
  {
    blurb: 'LMS · 14-day metals war',
    format: 'lms',
    duration_days: 14,
    commodities: ['GOLD', 'SILVER', 'COPPER', 'PLATINUM', 'PALLADIUM'],
    era: 'pandemic',
    modifiers: ['fast_markets'],
    starting_cash: 50000,
  },
]

// 3-league cap — UI policy.
export const ACTIVE_LEAGUE_CAP = 3
