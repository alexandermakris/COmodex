// leagueRivalries.js — Online F15: Rivalry Auto-Detection
//
// Pure algorithm — no React, no DB. Given the current member list
// + each member's recent equity samples, identify the league's
// most intense pairwise rivalry and return a one-line storyline
// the Power Rankings panel can quote.

function pctClose(a, b) {
  const denom = Math.max(Math.abs(a), Math.abs(b), 1)
  return 1 - Math.min(1, Math.abs(a - b) / denom)
}

// Members: { user_id, display_name, equity, equity_history?[] }
// Returns the top rivalry or null.
export function topRivalry(members) {
  if (!members || members.length < 2) return null
  // Score every pair on closeness + recent-trade-of-lead frequency.
  const pairs = []
  for (let i = 0; i < members.length; i++) {
    for (let j = i + 1; j < members.length; j++) {
      const a = members[i]
      const b = members[j]
      const closeness = pctClose(a.equity || 0, b.equity || 0)
      const leadTrades = countLeadTrades(a.equity_history, b.equity_history)
      const score = closeness * 0.6 + Math.min(1, leadTrades / 5) * 0.4
      pairs.push({ a, b, score, closeness, leadTrades })
    }
  }
  pairs.sort((x, y) => y.score - x.score)
  const top = pairs[0]
  if (!top || top.score < 0.6) return null
  return {
    a: top.a,
    b: top.b,
    score: top.score,
    headline: buildHeadline(top),
  }
}

function countLeadTrades(historyA = [], historyB = []) {
  if (!historyA.length || !historyB.length) return 0
  const n = Math.min(historyA.length, historyB.length)
  let trades = 0
  let prevSign = 0
  for (let i = 0; i < n; i++) {
    const sign = Math.sign((historyA[i] || 0) - (historyB[i] || 0))
    if (sign !== 0 && sign !== prevSign && prevSign !== 0) trades += 1
    if (sign !== 0) prevSign = sign
  }
  return trades
}

function firstName(m) { return (m?.display_name || 'Trader').split(' ')[0] }

function buildHeadline({ a, b, closeness, leadTrades }) {
  const fa = firstName(a)
  const fb = firstName(b)
  if (leadTrades >= 3) {
    return `${fa} vs ${fb}: they've traded the lead ${leadTrades} times. Nobody else is in the conversation.`
  }
  if (closeness >= 0.99) {
    return `${fa} and ${fb} are dead-locked. The whole league is watching this one.`
  }
  if (closeness >= 0.97) {
    return `${fa} vs ${fb} is the league's quiet rivalry — within a percent every check-in.`
  }
  return `${fa} vs ${fb}: the closest race in the league right now.`
}
