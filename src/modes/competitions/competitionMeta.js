// Lifetime competitions meta — stats that persist across individual contests.
// Stored in localStorage under `commodex_competition_meta`. Surfaces as badges
// on the list, the result card, and the main menu profile chip.

const STORAGE_KEY = 'commodex_competition_meta'

const DEFAULT_LIFETIME = {
  entered: 0,
  won: 0,
  top10pct: 0,
  streak: 0,
  streakBest: 0,
  lastEntryWeek: null,
  weeksEntered: [],
  monthlyEntries: {},          // { 'YYYY-MM': ['YYYY-Www', ...] }
  formatStats: {},             // { format: { entered, won, top10pct } }
  enteredScenarios: [],        // unique scenario ids
  finishedScenarios: [],
  lmsSurvived: 0,
  unlocked: [],
}

export function loadLifetimeMeta() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_LIFETIME }
    return { ...DEFAULT_LIFETIME, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_LIFETIME }
  }
}

export function saveLifetimeMeta(meta) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(meta))
  } catch (e) {
    console.warn('lifetime competition meta save failed', e)
  }
}

// ─── Week / month keys ────────────────────────────────────────────────────────
// ISO-week of a Date, like '2026-W19'.

function isoWeekKey(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  const day = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const weekNum = Math.ceil((((d - yearStart) / 86_400_000) + 1) / 7)
  return `${d.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`
}

function monthKey(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

function weekIndex(key) {
  // 'YYYY-Www' → numeric index for adjacency math. Treats W01 of next year as
  // continuing the count; consecutive-week comparison only needs equality of
  // (computedIndex - prevIndex === 1).
  const m = /^(\d{4})-W(\d{2})$/.exec(key)
  if (!m) return 0
  return Number(m[1]) * 53 + Number(m[2])
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export function recordEntry(meta, scenarioId, format, now = new Date()) {
  if (meta.enteredScenarios.includes(scenarioId)) return meta  // idempotent
  const week = isoWeekKey(now)
  const month = monthKey(now)
  const next = { ...meta }
  next.entered += 1
  next.enteredScenarios = [...meta.enteredScenarios, scenarioId]
  next.formatStats = { ...meta.formatStats }
  next.formatStats[format] = next.formatStats[format] || { entered: 0, won: 0, top10pct: 0 }
  next.formatStats[format] = {
    ...next.formatStats[format],
    entered: next.formatStats[format].entered + 1,
  }

  // Streak update
  if (meta.lastEntryWeek === week) {
    // already counted this week — no streak change
  } else if (meta.lastEntryWeek && weekIndex(week) === weekIndex(meta.lastEntryWeek) + 1) {
    next.streak = (meta.streak || 0) + 1
  } else {
    next.streak = 1
  }
  next.streakBest = Math.max(meta.streakBest || 0, next.streak)
  next.lastEntryWeek = week
  if (!meta.weeksEntered.includes(week)) {
    next.weeksEntered = [...meta.weeksEntered, week]
  }

  // Monthly grouping
  const existingMonth = meta.monthlyEntries[month] || []
  if (!existingMonth.includes(week)) {
    next.monthlyEntries = { ...meta.monthlyEntries, [month]: [...existingMonth, week] }
  }
  return next
}

export function recordResult(meta, scenarioId, format, position, total, scenarioMeta) {
  if (meta.finishedScenarios.includes(scenarioId)) return meta  // idempotent per scenario
  const next = { ...meta }
  next.finishedScenarios = [...meta.finishedScenarios, scenarioId]
  next.formatStats = { ...meta.formatStats }
  next.formatStats[format] = next.formatStats[format] || { entered: 0, won: 0, top10pct: 0 }

  const isWin = position === 1
  const isTop10 = total > 0 && (position / total) <= 0.10

  if (isWin) {
    next.won += 1
    next.formatStats[format] = {
      ...next.formatStats[format],
      won: next.formatStats[format].won + 1,
    }
  }
  if (isTop10) {
    next.top10pct += 1
    next.formatStats[format] = {
      ...next.formatStats[format],
      top10pct: next.formatStats[format].top10pct + 1,
    }
  }
  if (format === 'lms' && !scenarioMeta?.eliminated) {
    next.lmsSurvived += 1
  }
  return next
}

// ─── Badges ───────────────────────────────────────────────────────────────────

export const BADGES = [
  {
    id: 'first-entry',
    label: 'First Entry',
    description: 'Enter your first competition.',
    icon: '◇',
    check: m => m.entered >= 1,
  },
  {
    id: 'top-10pct',
    label: 'Top 10%',
    description: 'Place in the top 10% of any contest.',
    icon: '✦',
    check: m => m.top10pct >= 1,
  },
  {
    id: 'survivor',
    label: 'Survivor',
    description: 'Outlast in a Last Man Standing.',
    icon: '☗',
    check: m => m.lmsSurvived >= 1,
  },
  {
    id: 'one-shot',
    label: 'One Shot Wonder',
    description: 'Win an All-In competition.',
    icon: '◉',
    check: m => (m.formatStats?.['all-in']?.won || 0) >= 1,
  },
  {
    id: 'the-streak',
    label: 'The Streak',
    description: 'Enter four consecutive weeks.',
    icon: '⟶',
    check: m => (m.streakBest || 0) >= 4,
  },
  {
    id: 'the-monthly',
    label: 'The Monthly',
    description: 'Enter every week for a calendar month.',
    icon: '☷',
    check: m => Object.values(m.monthlyEntries || {}).some(weeks => weeks.length >= 4),
  },
  {
    id: 'format-master-standard',
    label: 'Format Master — Standard',
    description: 'Win a Standard competition.',
    icon: '✪',
    check: m => (m.formatStats?.standard?.won || 0) >= 1,
  },
  {
    id: 'time-lord',
    label: 'Time Lord',
    description: 'Win a Time Travel competition.',
    icon: '⧗',
    check: m => (m.formatStats?.['time-travel']?.won || 0) >= 1,
  },
]

export function computeBadges(meta) {
  return BADGES.map(b => ({ ...b, unlocked: b.check(meta) }))
}

export function unlockedBadgeIds(meta) {
  return BADGES.filter(b => b.check(meta)).map(b => b.id)
}

// Compare two lifetime metas and return the badges newly unlocked in `after`.
export function newlyUnlocked(before, after) {
  const beforeIds = new Set(unlockedBadgeIds(before))
  return BADGES.filter(b => !beforeIds.has(b.id) && b.check(after))
}

// Persist newly-unlocked ids onto the meta so we can also surface them later.
export function commitUnlocks(meta) {
  const ids = unlockedBadgeIds(meta)
  return { ...meta, unlocked: ids }
}
