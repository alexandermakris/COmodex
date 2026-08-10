/**
 * Progressive feature unlock system.
 * Returns which navigation items are available based on rank and days played.
 * Items not in the returned set are hidden (not just locked — hidden).
 */

export const ALL_FEATURES = [
  // Tabbed hub destinations — always available; each unlocks as early as its
  // earliest-unlocking child tab (Weekly: md/mentor/classroom; Me: objectives/
  // achievements). Their child surfaces stay in this list for in-hub gating.
  'weekly', 'me', 'people',
  // Always available
  'day', 'markets', 'journal', 'stats', 'objectives',
  // Unlocked early (day 3+)
  'glossary', 'guide',
  // Unlocked at junior rank or day 10
  'intel', 'focus', 'psychology', 'reports',
  // Unlocked at trader rank
  'skills', 'correlations', 'heatmap', 'archive', 'times',
  // Unlocked at senior rank
  'mastery', 'timeline', 'benchmark', 'career-card', 'annual-letter',
  // Always available (special)
  'md', 'achievements', 'classroom', 'mentor',
  // Map features (unlocked at junior)
  'map', 'city',
  // Historical scenarios (trader+)
  'historical',
  // Apply page (analyst only — disappears after trader)
  'apply',
]

// Full rank ladder in order — matches rank IDs in src/engine/ranks.js
const RANK_ORDER = ['intern', 'graduate', 'analyst', 'junior', 'trader', 'senior', 'vp', 'partner']

function rankIndex(rank) {
  const idx = RANK_ORDER.indexOf(rank || 'intern')
  return idx === -1 ? 0 : idx
}

export function getUnlockedFeatures(state) {
  // Leagues and Competitions don't gate features by rank — every player
  // gets the full toolkit from day one. Rank-driven unlocks are Career-only.
  if (state.isCompetitionMode) {
    return new Set(ALL_FEATURES)
  }

  const rank = state.rank || 'intern'
  const ri = rankIndex(rank)
  const days = state.daysPlayed || 0
  const unlocked = new Set()

  // Always available — baseline experience + flagship demo features.
  // 'weekly' and 'me' are the tabbed hubs; both host always-available child
  // tabs, so the destination itself is always reachable from day one.
  ;['day', 'markets', 'journal', 'stats', 'objectives', 'md', 'achievements', 'classroom', 'mentor',
    'map', 'city', 'times', 'archive', 'weekly', 'me', 'people'].forEach(f => unlocked.add(f))

  // Early unlocks (day 3+) — visual / discoverable features
  if (days >= 3) {
    ;['glossary', 'guide', 'correlations', 'heatmap', 'historical'].forEach(f => unlocked.add(f))
  }

  // Junior+ (tier 3) or 10 days played
  if (ri >= 3 || days >= 10) {
    ;['intel', 'focus', 'psychology', 'reports'].forEach(f => unlocked.add(f))
  }

  // Trader+ (tier 4) — earned progression tier
  if (ri >= 4) {
    unlocked.add('skills')
  }

  // Senior+ (tier 5)
  if (ri >= 5) {
    ;['mastery', 'timeline', 'benchmark', 'career-card', 'annual-letter'].forEach(f => unlocked.add(f))
  }

  // Apply only before trader rank (intern through analyst)
  if (ri < 4) {
    unlocked.add('apply')
  }

  return unlocked
}

export function isUnlocked(feature, state) {
  return getUnlockedFeatures(state).has(feature)
}
