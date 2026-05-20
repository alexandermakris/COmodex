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

// Phase 6-7 — "Featured" competitions (renamed from Sponsored). First
// curator is the Exeter CTS society committee — the realest possible
// sponsor. Real corporate brands (Bloomberg, IG, ICE) are a v1.1
// conversation per the architect plan: they read as a credibility tax
// when shipped without a real relationship.
export const MOCK_SPONSORED = [
  {
    id: 'featured-exeter-cts-001',
    name: 'Exeter CTS · Society Sunday',
    sponsor: { name: 'Exeter CTS Committee', logo_text: 'CTS', accent: '#C8A84B' },
    blurb:
      'Open to every member of the Exeter Commodity Trading Society. Trade through Sunday — top 3 get the next term\'s society dues covered.',
    prize: 'Term dues covered · top 3',
    format: 'standard',
    duration_days: 1,
    starts_in_days: 4,
    members_joined: 38,
    cap: 200,
  },
  {
    id: 'featured-exeter-cts-002',
    name: 'Exeter Cup · Volatility Week',
    sponsor: { name: 'Exeter CTS Committee', logo_text: 'CTS', accent: '#C8A84B' },
    blurb:
      'The annual society week-long contest. Survive volatility, ride the prints. Winner gets their name on the cup and on the committee\'s LinkedIn.',
    prize: 'Exeter Cup + committee LinkedIn post',
    format: 'lms',
    duration_days: 7,
    starts_in_days: 11,
    members_joined: 84,
    cap: 200,
  },
  {
    id: 'featured-exeter-cts-003',
    name: 'Exeter CTS · Speedrun Friday',
    sponsor: { name: 'Exeter CTS Committee', logo_text: 'CTS', accent: '#C8A84B' },
    blurb:
      'Race from $50k to $100k in one trading day. Fastest committee-verified trader gets featured in the society newsletter.',
    prize: 'Newsletter feature · 200+ readers',
    format: 'speedrun',
    duration_days: 1,
    starts_in_days: 2,
    members_joined: 12,
    cap: 100,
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
