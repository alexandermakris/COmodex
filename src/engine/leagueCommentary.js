// leagueCommentary.js — Online F7: Power Rankings commentary
//
// Generate a one-paragraph editorial blurb for each league member
// keyed on their week-shape (rank, delta, equity change, captain).
// Pure function — no React, no Supabase.

const ARCHETYPE_LINES = {
  leader_holding: [
    name => `${name} holds the line. Still leading by a nose — the field is closing but the cushion remains.`,
    name => `${name} steady at the top. Not flashy, not stretched, just running the lead they built.`,
    name => `${name} is the rock of the league. Quiet week, leading position, no need for drama.`,
  ],
  leader_extending: [
    name => `${name} is pulling away. Up big this week and now leading by more than they did last Monday — confidence rising.`,
    name => `${name} stretches the lead. The chasers are running out of week to catch them.`,
    name => `${name} won the week and the field. A second-week reign starts to look like a season.`,
  ],
  climber: [
    name => `${name} is climbing. Up positions, up equity, and the chat has noticed.`,
    name => `${name} is the week's story. From mid-table to the podium in seven days.`,
    name => `${name} is moving. Whatever they're trading, it's working — others are starting to copy.`,
  ],
  faller: [
    name => `${name} is in trouble. Down on the week, slipped a few spots — the recovery has to start now.`,
    name => `${name} had a hard week. The trade didn't pay; the leaderboard wasn't kind.`,
    name => `${name} loses ground. Still in the race but the margin for error just got smaller.`,
  ],
  cellar_climbing: [
    name => `${name} from the cellar. Still last, but up on the week — a turnaround story might be quietly underway.`,
    name => `${name} hasn't quit. Bottom of the table but the worst is behind them, judging by this week's tape.`,
  ],
  cellar_sinking: [
    name => `${name} can't catch a break. Bottom of the table and the bleed isn't slowing.`,
    name => `${name} is in the woods. The chart says down-and-to-the-right; the league chat says nothing at all.`,
  ],
  flat: [
    name => `${name} treads water. Same place, same equity — defensive trading buying time for a thesis to play out.`,
    name => `${name} keeps it tight. No big trades, no big swings — banking the position they have.`,
  ],
}

function fmtPct(n) {
  if (!Number.isFinite(n)) return '0.0%'
  return `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`
}

// Decide the archetype based on this week's rank shift + week pnl.
function archetypeFor({ position, prevPosition, weekPnlPct, members }) {
  const last = members.length
  const delta = (prevPosition || position) - position
  if (position === 1) {
    return delta > 0 || weekPnlPct >= 2 ? 'leader_extending' : 'leader_holding'
  }
  if (position === last) {
    return weekPnlPct >= 0 ? 'cellar_climbing' : 'cellar_sinking'
  }
  if (delta >= 2) return 'climber'
  if (delta <= -2) return 'faller'
  return 'flat'
}

// Stable per-member pick so we don't shuffle blurbs every render.
function pickStable(arr, seed) {
  if (!arr || arr.length === 0) return null
  return arr[Math.abs(seed) % arr.length]
}

function strHash(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0
  return h
}

// Per-member commentary. Members must have: display_name, position,
// equity. Optional: prev_position, prev_equity.
export function commentaryFor(members, weekContext = {}) {
  const list = [...(members || [])].sort((a, b) => a.position - b.position)
  return list.map(m => {
    const startCash = weekContext.startCash || 50000
    const prevEq = m.prev_equity ?? startCash
    const weekPnl = (m.equity ?? prevEq) - prevEq
    const weekPnlPct = prevEq ? (weekPnl / prevEq) * 100 : 0
    const archetype = archetypeFor({
      position: m.position,
      prevPosition: m.prev_position,
      weekPnlPct,
      members: list,
    })
    const pool = ARCHETYPE_LINES[archetype] || ARCHETYPE_LINES.flat
    const seed = strHash(`${m.user_id || m.display_name}_${weekContext.weekIndex || 0}`)
    const firstName = (m.display_name || 'Trader').split(' ')[0]
    const blurb = pickStable(pool, seed)(firstName)
    return {
      user_id: m.user_id,
      display_name: m.display_name,
      position: m.position,
      equity: m.equity,
      week_pnl: weekPnl,
      week_pnl_pct: weekPnlPct,
      week_pnl_label: fmtPct(weekPnlPct),
      archetype,
      blurb,
    }
  })
}
