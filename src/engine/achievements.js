// Achievement system — 23 unlockable badges.
// Export: ACHIEVEMENTS array, checkAchievements(state) function, evaluateAchievements(state) function.

// Helper: add a `label` alias for `title` so both AchievementsPanel.jsx (uses title)
// and AchievementPanel.jsx (uses label) work against the same array.
function ach(def) { return { ...def, label: def.title } }

export const ACHIEVEMENTS = [
  // ── trading ──────────────────────────────────────────────────────────────
  ach({
    id: 'first_trade',
    category: 'trading',
    title: 'First Trade',
    desc: 'Close your very first trade.',
    icon: '📋',
    check: s => (s.closedTrades?.length ?? 0) >= 1,
  }),
  ach({
    id: 'first_profit',
    category: 'trading',
    title: 'In the Black',
    desc: 'Close your first profitable trade.',
    icon: '✅',
    check: s => (s.closedTrades || []).some(t => t.pnl > 0),
  }),
  ach({
    id: 'win_streak_5',
    category: 'trading',
    title: 'Five in a Row',
    desc: '5 consecutive profitable trades.',
    icon: '🔥',
    check: s => (s.personalBests?.longestWinStreak ?? 0) >= 5,
  }),
  ach({
    id: 'win_streak_10',
    category: 'trading',
    title: 'Hot Hand',
    desc: '10 consecutive profitable trades.',
    icon: '🌋',
    check: s => (s.personalBests?.longestWinStreak ?? 0) >= 10,
  }),
  ach({
    id: 'big_win',
    category: 'trading',
    title: 'Windfall',
    desc: 'A single trade nets more than £10,000.',
    icon: '💰',
    check: s => (s.personalBests?.biggestWin ?? 0) >= 10000,
  }),
  ach({
    id: 'century',
    category: 'trading',
    title: 'Century',
    desc: 'Close 100 trades total.',
    icon: '💯',
    check: s => (s.closedTrades?.length ?? 0) >= 100,
  }),
  ach({
    id: 'thesis_master',
    category: 'trading',
    title: 'Thesis Master',
    desc: '5 well-researched trades (thesis ≥ 20 chars) close profitably.',
    icon: '📝',
    check: s =>
      (s.closedTrades || []).filter(
        t => t.thesis && t.thesis.length >= 20 && t.pnl > 0
      ).length >= 5,
  }),
  ach({
    id: 'spread_trader',
    category: 'trading',
    title: 'Spread Trader',
    desc: 'Open your first spread position.',
    icon: '↔️',
    check: s =>
      (s.closedTrades || []).some(t => t.type === 'spread') ||
      (s.positions || []).some(p => p.type === 'spread'),
  }),
  ach({
    id: 'options_player',
    category: 'trading',
    title: 'Options Player',
    desc: 'Open your first options position.',
    icon: '🎯',
    check: s =>
      (s.closedTrades || []).some(t => t.type === 'option') ||
      (s.positions || []).some(p => p.type === 'option'),
  }),

  // ── returns ───────────────────────────────────────────────────────────────
  ach({
    id: 'double_up',
    category: 'returns',
    title: 'Doubled Up',
    desc: 'Grow your equity to 2× your starting cash.',
    icon: '2️⃣',
    check: s => {
      const initial = s.initialCash ?? 50000
      const totalPnl = (s.closedTrades || []).reduce((acc, t) => acc + (t.pnl || 0), 0)
      return (s.cash ?? 0) + totalPnl >= initial * 2
    },
  }),
  ach({
    id: 'millionaire',
    category: 'returns',
    title: 'Millionaire',
    desc: 'Reach £1,000,000 in cash.',
    icon: '🏦',
    check: s => (s.cash ?? 0) >= 1_000_000,
  }),
  ach({
    id: 'survived_drawdown',
    category: 'returns',
    title: 'Survivor',
    desc: 'Recover from a market crisis.',
    icon: '🛡️',
    check: s => (s.careerTimeline || []).some(t => t.kind === 'crisis_recovery'),
  }),
  ach({
    id: 'profitable_month',
    category: 'returns',
    title: 'Month in the Black',
    desc: '20+ consecutive days of positive P&L.',
    icon: '📅',
    check: s => {
      const h = s.dailyPnLHistory || []
      let streak = 0
      for (const d of h) {
        if (d.pnl > 0) streak++
        else streak = 0
        if (streak >= 20) return true
      }
      return false
    },
  }),

  // ── career ────────────────────────────────────────────────────────────────
  ach({
    id: 'first_promotion',
    category: 'career',
    title: 'Moving Up',
    desc: 'Earn your first promotion past intern.',
    icon: '📈',
    check: s => s.rank !== 'intern' && s.rank !== 'intern_ii',
  }),
  ach({
    id: 'partner',
    category: 'career',
    title: 'Made Partner',
    desc: 'Reach Partner rank.',
    icon: '🤝',
    check: s => s.rank === 'partner',
  }),
  ach({
    id: 'five_cities',
    category: 'career',
    title: 'Globe-Trotter',
    desc: 'Work in four or more cities.',
    icon: '🌍',
    check: s =>
      (s.careerTimeline || []).filter(t => t.kind === 'city_move').length >= 4,
  }),
  ach({
    id: 'headhunted',
    category: 'career',
    title: 'Headhunted',
    desc: 'Accept a headhunter offer.',
    icon: '🎩',
    check: s => (s.careerTimeline || []).some(t => t.kind === 'headhunter_accept'),
  }),
  ach({
    id: 'sabbatical_survivor',
    category: 'career',
    title: 'Battery Recharged',
    desc: 'Return refreshed from a sabbatical.',
    icon: '🏖️',
    check: s => (s.careerTimeline || []).some(t => t.kind === 'sabbatical_end'),
  }),
  ach({
    id: 'legacy',
    category: 'career',
    title: 'Legacy',
    desc: 'Retire with a legacy score of 75 or above.',
    icon: '🏆',
    check: s => s.retired && (s.legacyScore ?? 0) >= 75,
  }),

  // ── relationships ─────────────────────────────────────────────────────────
  ach({
    id: 'trusted',
    category: 'relationships',
    title: 'Trusted',
    desc: 'Build a relationship score of 8+ with any character.',
    icon: '🤲',
    check: s =>
      Object.values(s.characterRelationships || {}).some(v => v >= 8),
  }),
  ach({
    id: 'networker',
    category: 'relationships',
    title: 'Networker',
    desc: 'Attend 10 or more social events.',
    icon: '🥂',
    check: s => (s.recentSocialEvents?.length ?? 0) >= 10,
  }),
  ach({
    id: 'cleared',
    category: 'relationships',
    title: 'Clean Record',
    desc: 'Resolve a regulatory investigation with a clean bill of health.',
    icon: '⚖️',
    check: s =>
      (s.careerTimeline || []).some(t => t.text?.includes('cleared')),
  }),

  // ── knowledge ─────────────────────────────────────────────────────────────
  ach({
    id: 'researcher',
    category: 'knowledge',
    title: 'Researcher',
    desc: 'Complete 20 or more research sessions.',
    icon: '🔬',
    check: s => (s.researchHints?.length ?? 0) >= 20,
  }),

  // ── trade quality ─────────────────────────────────────────────────────────
  ach({
    id: 'tenbagger',
    category: 'trading',
    title: 'Tenbagger',
    desc: 'Close a trade for +1000% on starting size.',
    icon: '🎯',
    check: s => (s.closedTrades || []).some(t => (t.pnlPct || 0) >= 10),
  }),
  ach({
    id: 'perfect_setup',
    category: 'trading',
    title: 'Perfect Setup',
    desc: 'Win on a high-conviction thesis (grade A).',
    icon: '🅰️',
    check: s => (s.closedTrades || []).some(t => t.pnl > 0 && t.thesisGrade === 'A'),
  }),
  ach({
    id: 'patient_hand',
    category: 'trading',
    title: 'The Patient Hand',
    desc: 'Hold a profitable position for 30+ days.',
    icon: '⏳',
    check: s => (s.closedTrades || []).some(t => t.pnl > 0 && (t.exitDay - t.openedDay) >= 30),
  }),
  ach({
    id: 'in_and_out',
    category: 'trading',
    title: 'In and Out',
    desc: 'Open and close a profitable trade on the same day.',
    icon: '⚡',
    check: s => (s.closedTrades || []).some(t => t.pnl > 0 && t.exitDay === t.openedDay),
  }),
  ach({
    id: 'three_in_row',
    category: 'trading',
    title: 'Three in a Row',
    desc: 'Close 3 consecutive winning trades.',
    icon: '🎲',
    check: s => (s.personalBests?.longestWinStreak ?? 0) >= 3,
  }),
  ach({
    id: 'short_seller',
    category: 'trading',
    title: 'Sell First',
    desc: 'Profit from a short position.',
    icon: '↘️',
    check: s => (s.closedTrades || []).some(t => t.pnl > 0 && (t.direction === 'short' || t.side === 'short')),
  }),
  ach({
    id: 'commodity_diversifier',
    category: 'trading',
    title: 'Generalist',
    desc: 'Close profitable trades in 5 different commodities.',
    icon: '🧭',
    check: s => {
      const wins = (s.closedTrades || []).filter(t => t.pnl > 0)
      const commoditySet = new Set(wins.map(t => t.commodityId))
      return commoditySet.size >= 5
    },
  }),
  ach({
    id: 'specialist',
    category: 'trading',
    title: 'Specialist',
    desc: 'Hit 80%+ mastery on a single commodity.',
    icon: '🎓',
    check: s => Object.values(s.commodityMastery || {}).some(v => (v || 0) >= 80),
  }),

  // ── risk discipline ───────────────────────────────────────────────────────
  ach({
    id: 'survivor',
    category: 'trading',
    title: 'The Survivor',
    desc: 'Recover to a new equity peak after a 20%+ drawdown.',
    icon: '🛡️',
    check: s => {
      const peak = s.peakEquity || 50_000
      const current = (s.cash || 0) + (s.positions || []).reduce((sum, p) => sum + (p.notional || 0), 0)
      const lowestDrawdown = (s.dailyPnLHistory || []).reduce((min, d) => Math.min(min, d.equity || peak), peak)
      return peak > 0 && (peak - lowestDrawdown) / peak >= 0.20 && current >= peak
    },
  }),
  ach({
    id: 'iron_stop',
    category: 'trading',
    title: 'The Iron Stop',
    desc: 'Use stop-losses on 50 consecutive trades.',
    icon: '🪨',
    check: s => (s.closedTrades || []).slice(-50).every(t => t.hadStop),
  }),
  ach({
    id: 'clean_audit',
    category: 'trading',
    title: 'Cleared the Audit',
    desc: 'Reach 60 days played with no compliance flags.',
    icon: '✔️',
    check: s => (s.daysPlayed || 0) >= 60 && (s.flags?.complianceWarning || 0) === 0,
  }),
  ach({
    id: 'no_revenge',
    category: 'trading',
    title: 'Walked Away',
    desc: 'Honour 10 stop-losses without re-entering on the same day.',
    icon: '🚪',
    check: s => (s.stopLossHonoured || 0) >= 10,
  }),

  // ── knowledge / mastery ───────────────────────────────────────────────────
  ach({
    id: 'polyglot',
    category: 'knowledge',
    title: 'Polyglot',
    desc: 'Trade in 3 different cities across one career.',
    icon: '🌍',
    check: s => (s.careerTimeline || []).filter(e => e.type === 'city_move').length >= 2,
  }),
  ach({
    id: 'regime_caller',
    category: 'knowledge',
    title: 'The Regime Caller',
    desc: 'Correctly forecast 3 weekly regimes in a row.',
    icon: '🔮',
    check: s => (s.weeklyForecasts || []).slice(-3).every(f => f.correct === true),
  }),
  ach({
    id: 'mastery_three',
    category: 'knowledge',
    title: 'Triple Threat',
    desc: '60%+ mastery on 3 different commodities.',
    icon: '🧠',
    check: s => Object.values(s.commodityMastery || {}).filter(v => (v || 0) >= 60).length >= 3,
  }),
  ach({
    id: 'weather_trader',
    category: 'knowledge',
    title: 'Weather Trader',
    desc: 'Win 5 trades positioned around weather catalysts.',
    icon: '🌪️',
    check: s => (s.closedTrades || []).filter(t => t.pnl > 0 && t.catalystType === 'weather').length >= 5,
  }),
  ach({
    id: 'macro_whisperer',
    category: 'knowledge',
    title: 'Macro Whisperer',
    desc: 'Win a trade positioned ahead of a CPI print.',
    icon: '📊',
    check: s => (s.closedTrades || []).some(t => t.pnl > 0 && t.catalystType === 'cpi'),
  }),

  // ── career milestones ─────────────────────────────────────────────────────
  // (a second 'first_promotion' used to live here — same id as the one under
  // "career" above, so checkAchievements' already-unlocked check meant this
  // one could never fire. Removed rather than re-keyed: both fired on the
  // exact same real trigger, rank leaving 'intern', so they were the same
  // achievement twice, not two distinct ones.)
  ach({
    id: 'made_senior',
    category: 'career',
    title: 'Senior Trader',
    desc: 'Reach Senior Trader rank without bankruptcy.',
    icon: '⭐',
    check: s => ['senior','vp','partner'].includes(s.rank) && !s.bankrupt,
  }),
  ach({
    id: 'made_partner',
    category: 'career',
    title: 'Partner',
    desc: 'Reach Partner rank.',
    icon: '🏆',
    check: s => s.rank === 'partner',
  }),
  ach({
    id: 'cross_city_tour',
    category: 'career',
    title: 'Cross-City Tour',
    desc: 'Work in 4 different cities across one career.',
    icon: '✈️',
    check: s => {
      const cities = new Set((s.careerTimeline || []).filter(e => e.type === 'city_move' || e.type === 'rank_promotion').map(e => e.cityId))
      cities.add(s.cityId)
      return cities.size >= 4
    },
  }),
  ach({
    id: 'pyrrhic',
    category: 'career',
    title: 'Pyrrhic Climb',
    desc: 'Reach Senior or above after at least one bankruptcy.',
    icon: '⚒️',
    check: s => ['senior','vp','partner'].includes(s.rank) && (s.bankruptcyCount || 0) >= 1,
  }),
  ach({
    id: 'quick_climb',
    category: 'career',
    title: 'The Quick Climb',
    desc: 'Reach Trader rank in under 100 days played.',
    icon: '🚀',
    check: s => ['trader','senior','vp','partner'].includes(s.rank) && (s.daysPlayed || 0) < 100,
  }),
  ach({
    id: 'founder',
    category: 'career',
    title: 'Founder',
    desc: 'Found your own firm during a career run.',
    icon: '🏛️',
    check: s => !!s.foundedFirm,
  }),
  ach({
    id: 'quiet_retirement',
    category: 'career',
    title: 'Quiet Retirement',
    desc: 'Retire with $5m+ in realized P&L.',
    icon: '🎩',
    check: s => s.retired && ((s.totalRealizedPnL || 0) >= 5_000_000),
  }),

  // ── society / social ──────────────────────────────────────────────────────
  ach({
    id: 'league_founder',
    category: 'relationships',
    title: 'League Founder',
    desc: 'Create your first league.',
    icon: '🏁',
    check: s => (s.leaguesCreated || 0) >= 1,
  }),
  ach({
    id: 'cup_defender',
    category: 'relationships',
    title: 'Cup Defender',
    desc: 'Win a league.',
    icon: '🥇',
    check: s => (s.leaguesWon || 0) >= 1,
  }),
  ach({
    id: 'comp_streak_4',
    category: 'relationships',
    title: 'The Streak',
    desc: 'Enter a competition for 4 consecutive weeks.',
    icon: '📅',
    check: s => (s.competitionStreak || 0) >= 4,
  }),
  ach({
    id: 'comp_top_10',
    category: 'relationships',
    title: 'Top Finisher',
    desc: 'Place top 10% in any competition.',
    icon: '🎖️',
    check: s => (s.competitionTopFinishes || 0) >= 1,
  }),
  ach({
    id: 'recruiter',
    category: 'relationships',
    title: 'The Recruiter',
    desc: 'Three friends join the platform via your invite link.',
    icon: '🤝',
    check: s => (s.referralsSuccessful || 0) >= 3,
  }),
  ach({
    id: 'mission_streak_7',
    category: 'relationships',
    title: 'Week of Discipline',
    desc: 'Complete a daily mission 7 days in a row.',
    icon: '🔥',
    check: s => (s.bestMissionStreak || 0) >= 7,
  }),
  ach({
    id: 'mission_streak_30',
    category: 'relationships',
    title: 'Month of Discipline',
    desc: 'Complete a daily mission 30 days in a row.',
    icon: '🌟',
    check: s => (s.bestMissionStreak || 0) >= 30,
  }),
]

/**
 * Returns an array of achievement IDs that were newly unlocked by the current
 * state — i.e. they pass their check but are NOT already in state.achievements.
 *
 * @param {object} state - full game state from the store
 * @returns {string[]} newly unlocked achievement IDs
 */
export function checkAchievements(state) {
  const already = new Set(state.achievements || [])
  const newlyUnlocked = []

  for (const achievement of ACHIEVEMENTS) {
    if (already.has(achievement.id)) continue
    try {
      if (achievement.check(state)) {
        newlyUnlocked.push(achievement.id)
      }
    } catch {
      // Silently swallow — missing state fields should never crash the game
    }
  }

  return newlyUnlocked
}

/**
 * Alias used by App.jsx achievement useEffect.
 * Delegates to checkAchievements for consistency.
 *
 * @param {object} state - full game state from the store
 * @returns {string[]} newly unlocked achievement IDs
 */
export function evaluateAchievements(state) {
  return checkAchievements(state)
}
