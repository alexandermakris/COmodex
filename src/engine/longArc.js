// longArc.js
// Career bible Feature 13 — The Long-Term Arc.
//
// Each player is trending toward an eventual career shape:
//   - CEO         — high return, sustained rank progression, low burnout
//   - Professor   — high thesis writing, high research, lower size
//   - Burnout     — sustained low energy / wellbeing, high trade count
//   - Sabbatical  — early retirement / quiet exit
//   - Veteran    — long career, steady book, modest stats
//   - Star Trader — exceptional return + biggest-win streak
//
// Compute heuristic from style metrics. Surface in StatsPage via the
// existing widget pipeline + a new ArcPanel.

const ARCS = {
  ceo: {
    id: 'ceo',
    label: 'CEO Track',
    blurb: 'You\'re building the book and the politics. Partners are watching.',
    accent: '#C8A84B',
    glyph: '◆',
  },
  star: {
    id: 'star',
    label: 'Star Trader',
    blurb: 'The numbers will outrun the title. The desk will follow.',
    accent: '#E8C56B',
    glyph: '★',
  },
  professor: {
    id: 'professor',
    label: 'The Professor',
    blurb: 'You will write the playbook the rest of the floor reads. Likely a research seat next.',
    accent: '#63B3ED',
    glyph: '◐',
  },
  veteran: {
    id: 'veteran',
    label: 'The Lifer',
    blurb: 'Steady, durable, low-drama. The kind of trader the floor builds around.',
    accent: '#A0AEC0',
    glyph: '◯',
  },
  burnout: {
    id: 'burnout',
    label: 'Burnout Risk',
    blurb: 'Trading too much, sleeping too little. The arc bends toward a break.',
    accent: '#FC8181',
    glyph: '⚠',
  },
  sabbatical: {
    id: 'sabbatical',
    label: 'Early Exit',
    blurb: 'Energy says you\'ll trade for the love of it, not the lifestyle. Quieter ending.',
    accent: '#A0AEC0',
    glyph: '◇',
  },
}

export function computeLongArc(state) {
  if (!state) return null
  const days = state.daysPlayed || 0
  // Don't predict before there's signal
  if (days < 30) return null

  const ret = ((state.peakEquity || state.initialCash) - (state.initialCash || 50000)) / (state.initialCash || 50000)
  const trades = state.closedTrades || []
  const wins = trades.filter(t => (t.pnl || 0) > 0).length
  const winRate = trades.length ? wins / trades.length : 0
  const thesisPct = trades.length
    ? trades.filter(t => (t.thesis?.length || 0) >= 20).length / trades.length
    : 0
  const wellbeing = state.wellbeing ?? 60
  const tradesPerDay = days > 0 ? trades.length / days : 0
  const rank = state.rank
  const partnerOrSenior = rank === 'partner' || rank === 'vp' || rank === 'senior'
  const lowEnergyTrend = (state.lowEnergyDays || 0) >= 4

  const scores = {
    ceo: 0,
    star: 0,
    professor: 0,
    veteran: 0,
    burnout: 0,
    sabbatical: 0,
  }

  // Returns drive CEO / star
  if (ret > 0.4) scores.star += 40
  else if (ret > 0.2) scores.star += 20
  else if (ret > 0.1) scores.ceo += 10

  if (partnerOrSenior) {
    scores.ceo += 30
    scores.veteran += 10
  }
  if (rank === 'partner' && ret > 0.15) scores.ceo += 25

  // Thesis writing drives professor
  if (thesisPct > 0.6) scores.professor += 30
  if (thesisPct > 0.8 && winRate > 0.55) scores.professor += 20

  // High volume + low energy drives burnout
  if (tradesPerDay > 0.6) scores.burnout += 20
  if (wellbeing < 40) scores.burnout += 25
  if (lowEnergyTrend) scores.burnout += 20

  // Long career + modest stats → veteran / lifer
  if (days > 500) scores.veteran += 25
  if (days > 250 && Math.abs(ret) < 0.15) scores.veteran += 15

  // Low engagement → sabbatical (rare, gentle)
  if (tradesPerDay < 0.15 && days > 100) scores.sabbatical += 25
  if (wellbeing > 70 && tradesPerDay < 0.2) scores.sabbatical += 10

  // Pick top arc
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1])
  const [topId, topScore] = sorted[0]
  if (topScore < 15) {
    // Not enough signal — default to veteran (durable, low-drama)
    return { ...ARCS.veteran, confidence: 'low', score: topScore }
  }
  const [secondId, secondScore] = sorted[1]
  // Confidence based on margin between top and second
  const margin = topScore - secondScore
  const confidence = margin >= 20 ? 'strong' : margin >= 10 ? 'moderate' : 'tentative'
  return { ...ARCS[topId], confidence, score: topScore, runnerUp: ARCS[secondId] }
}

export function listAllArcs() {
  return Object.values(ARCS)
}
