// leagueBadges.js — Online F17: Profile Badges
//
// Badge catalog + evaluation engine. Badges are persisted in localStorage
// per device (keyed by user.id when we eventually pipe auth through).
// Each badge has a unique id + display block + earned-at timestamp.
//
// Display surfaces: MainMenu player chip (count + recent), a dedicated
// profile screen later, and the league end-screen ("3 new badges").

const STORE_KEY = 'commodex_profile_badges_v1'

// ─── Catalog ─────────────────────────────────────────────────────────────
// ~30 starter badges. Categories from the bible spec.

export const BADGES = [
  // Trophy
  { id: 'first_win',       cat: 'trophy',  icon: '🏆', name: '1st place',         hint: 'Win any league' },
  { id: 'podium_3',        cat: 'trophy',  icon: '🥉', name: 'Podium (3rd)',      hint: 'Finish 3rd in any league' },
  { id: 'podium_2',        cat: 'trophy',  icon: '🥈', name: 'Podium (2nd)',      hint: 'Finish 2nd in any league' },
  { id: 'podium_1',        cat: 'trophy',  icon: '🥇', name: 'Champion',          hint: 'Finish 1st in a 4+ player league' },
  { id: 'flawless',        cat: 'trophy',  icon: '✨', name: 'Flawless',          hint: 'Win every day of a league' },

  // Format
  { id: 'speedrun_1',      cat: 'format',  icon: '⚡', name: 'Speedrun winner',   hint: 'Win a Speedrun league' },
  { id: 'speedrun_3',      cat: 'format',  icon: '⚡', name: 'Speedrun specialist', hint: 'Win 3 Speedrun leagues' },
  { id: 'lms_perfect',     cat: 'format',  icon: '🎯', name: 'LMS — undefeated',  hint: 'Win an LMS without elimination' },
  { id: 'inverse_master',  cat: 'format',  icon: '🪞', name: 'Inverse master',    hint: 'Win an Inverse Week league' },
  { id: 'pairs_winner',    cat: 'format',  icon: '⚖️', name: 'Pairs winner',      hint: 'Win a Pairs Week league' },
  { id: 'standard_3',      cat: 'format',  icon: '📊', name: 'Standard scholar',  hint: 'Win 3 Standard leagues' },

  // Streak
  { id: 'week_leader',     cat: 'streak',  icon: '👑', name: 'Week leader',       hint: 'Lead a league for a week' },
  { id: 'five_week',       cat: 'streak',  icon: '🔥', name: 'Five-week reign',   hint: 'Lead a league 5 weeks in a row' },
  { id: 'daily_30',        cat: 'streak',  icon: '📅', name: '30-day streak',     hint: '30 consecutive days opening the app' },
  { id: 'daily_100',       cat: 'streak',  icon: '💎', name: '100-day streak',    hint: '100 consecutive days opening the app' },

  // Story
  { id: 'survived_shock',  cat: 'story',   icon: '🛡️', name: 'Survived the shock', hint: 'Top half on a shock day' },
  { id: 'window_flip',     cat: 'story',   icon: '🔄', name: 'Window flip',       hint: 'Bottom-3 → top-3 via Transfer Window' },
  { id: 'captain_hero',    cat: 'story',   icon: '⭐', name: 'Captain hero',      hint: 'Best captain pick 3 weeks running' },
  { id: 'comeback_kid',    cat: 'story',   icon: '📈', name: 'Comeback kid',      hint: 'Climb 4+ places in final 24h' },
  { id: 'speed_demon',     cat: 'story',   icon: '🏎️', name: 'Speed demon',       hint: 'Hit $100k in a Speedrun before noon' },

  // Society
  { id: 'exeter_cup_2026', cat: 'society', icon: '🎖️', name: 'Bullion Cup 2026',  hint: 'Champion of the 2026 Bullion Cup' },
  { id: 'exeter_finalist', cat: 'society', icon: '🎗️', name: 'Cup finalist',      hint: 'Top-3 in any Bullion Cup' },
  { id: 'society_curator', cat: 'society', icon: '🏛️', name: 'Society curator',   hint: 'Curate a Featured competition' },
  { id: 'top_society',     cat: 'society', icon: '🌟', name: 'Top society',       hint: 'Be in the top society on the annual board' },

  // Volume
  { id: 'volume_10',       cat: 'volume',  icon: '📦', name: '10 leagues played', hint: 'Play 10 leagues' },
  { id: 'volume_25',       cat: 'volume',  icon: '📦', name: '25 leagues played', hint: 'Play 25 leagues' },
  { id: 'volume_50',       cat: 'volume',  icon: '📦', name: '50 leagues played', hint: 'Play 50 leagues' },

  // Social
  { id: 'commissioner',    cat: 'social',  icon: '👨‍⚖️', name: 'Commissioner',     hint: 'Create and run a league' },
  { id: 'recruiter',       cat: 'social',  icon: '🤝', name: 'Recruiter',         hint: 'Invite 5 friends who joined' },
  { id: 'rival',           cat: 'social',  icon: '⚔️', name: 'Rival',             hint: 'Auto-detected rivalry with another player' },
]

export const BADGE_INDEX = Object.fromEntries(BADGES.map(b => [b.id, b]))

// ─── Persistence ──────────────────────────────────────────────────────────

export function readEarnedBadges() {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return []
    return JSON.parse(raw) || []
  } catch { return [] }
}

function writeEarnedBadges(list) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(list)) } catch {}
}

// Award one or more badges (no-op if already earned). Returns the new
// badges actually added so the caller can fire a celebration.
export function awardBadges(ids) {
  const want = (Array.isArray(ids) ? ids : [ids]).filter(Boolean)
  if (want.length === 0) return []
  const earned = readEarnedBadges()
  const earnedIds = new Set(earned.map(b => b.id))
  const fresh = want
    .filter(id => !earnedIds.has(id) && BADGE_INDEX[id])
    .map(id => ({ id, earned_at: Date.now() }))
  if (fresh.length === 0) return []
  writeEarnedBadges([...earned, ...fresh])
  return fresh
}

// ─── Evaluation ───────────────────────────────────────────────────────────
// Call evaluateLeagueFinish after a league ends. Returns the badge IDs
// the player earned from this finish (which the caller passes to
// awardBadges to actually persist + display).
export function evaluateLeagueFinish({ league, finalRank, memberCount, leagueDays, undefeatedDays }) {
  const ids = []
  if (finalRank === 1) ids.push('first_win')
  if (finalRank === 1 && memberCount >= 4) ids.push('podium_1')
  if (finalRank === 2) ids.push('podium_2')
  if (finalRank === 3) ids.push('podium_3')
  if (finalRank === 1 && undefeatedDays >= leagueDays) ids.push('flawless')

  if (finalRank === 1) {
    switch (league?.format) {
      case 'speedrun':     ids.push('speedrun_1'); break
      case 'lms':          if (undefeatedDays >= leagueDays) ids.push('lms_perfect'); break
      case 'inverse-week': ids.push('inverse_master'); break
      case 'pairs-week':   ids.push('pairs_winner'); break
      default: break
    }
  }
  return ids
}
