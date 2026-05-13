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
