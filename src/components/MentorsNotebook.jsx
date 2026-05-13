// MentorsNotebook.jsx — Cumulative mentor observations generated from player trading behaviour.

import React from 'react'
import { useStore } from '../state/store.jsx'

const MENTOR_NAMES = {
  LONDON:    'James Fletcher',
  GENEVA:    'Claire Müller',
  SINGAPORE: 'David Ng',
  DUBAI:     'Khalid Al-Rashid',
  HOUSTON:   'Patricia Wells',
}

function generateObservations(trades, dayIndex) {
  if (!trades || trades.length === 0) return []

  const observations = []

  // ---- Computed metrics ----
  const total = trades.length

  const avgHoldDays =
    total > 0
      ? trades.reduce((sum, t) => sum + ((t.exitDay ?? t.entryDay) - t.entryDay), 0) / total
      : 0

  const commodityCounts = {}
  for (const t of trades) {
    commodityCounts[t.commodityId] = (commodityCounts[t.commodityId] || 0) + 1
  }
  const topCommodity = Object.entries(commodityCounts).sort((a, b) => b[1] - a[1])[0]

  const winRate = trades.filter(t => (t.pnl ?? 0) > 0).length / total
  const longBias = trades.filter(t => t.direction === 'long').length / total
  const thesisPct = trades.filter(t => (t.thesis?.length ?? 0) > 10).length / total

  const thirtyDaysAgo = (dayIndex ?? 0) - 30
  const overtrades = trades.filter(t => (t.exitDay ?? t.entryDay) >= thirtyDaysAgo).length

  // ---- Hold time ----
  if (avgHoldDays < 2) {
    observations.push(
      "You're moving fast — average hold under two days. That's not necessarily wrong, but I want you to sit with a position long enough to test your thesis, not just your reflexes."
    )
  } else if (avgHoldDays <= 5) {
    observations.push(
      "Hold times look reasonable. You're giving positions room to breathe without overstaying your welcome."
    )
  } else if (avgHoldDays > 7) {
    observations.push(
      "You hold positions a long time. That's a high-conviction style. Make sure the thesis is still intact after a week — markets change."
    )
  }

  // ---- Bias ----
  if (longBias > 0.7) {
    observations.push(
      "You lean long. That works in bull markets. Make sure you're shorting when the data warrants it, not just defaulting to long because it feels safer."
    )
  } else if (longBias < 0.3) {
    observations.push(
      "You trade short more often than most. That takes conviction. Just watch your timing — being right but early on a short is an expensive way to be right."
    )
  }

  // ---- Top commodity ----
  if (topCommodity) {
    const [name, count] = topCommodity
    observations.push(
      `Your strongest commodity knowledge is in ${name}. ${count} trade${count !== 1 ? 's' : ''}. That's where your edge is — use it, but don't let it become a blind spot.`
    )
  }

  // ---- Win rate ----
  if (winRate > 0.65) {
    observations.push(
      "Win rate is strong — above 65%. The risk is overconfidence. A string of wins can mask position sizing that's getting too aggressive."
    )
  } else if (winRate < 0.4) {
    observations.push(
      "Win rate below 40% is a signal worth taking seriously. Are you cutting losses fast enough, or holding losers too long hoping they come back?"
    )
  }

  // ---- Thesis writing ----
  if (thesisPct < 0.3) {
    observations.push(
      "I've noticed you're not writing your reasoning down. That's a habit that will cost you. The act of writing forces you to spot the holes in your thinking."
    )
  }

  // ---- Recent intensity ----
  if (overtrades > 15) {
    observations.push(
      `The last month has been busy — ${overtrades} trades. More activity doesn't mean more profit. Ask yourself: how many of those setups were genuinely compelling?`
    )
  }

  return observations
}

export default function MentorsNotebook() {
  const { state } = useStore()

  const trades = state.closedTrades ?? []
  const cityId = state.cityId ?? 'LONDON'
  const mentorName = MENTOR_NAMES[cityId] ?? 'Your Mentor'

  const MIN_TRADES = 10
  const hasEnough = trades.length >= MIN_TRADES

  const observations = hasEnough
    ? generateObservations(trades, state.dayIndex ?? 0).slice(0, 4)
    : []

  return (
    <div className="bg-bg-card border border-border rounded-lg p-4 space-y-4">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-ui font-semibold text-text-primary">Mentor's Notebook</h3>
          <span className="text-micro text-text-secondary uppercase tracking-wider">MD's Notes</span>
        </div>
        <div className="mt-0.5">
          <span className="text-body font-medium text-gold">{mentorName}</span>
          <span className="text-data text-text-secondary ml-2">· Senior MD</span>
        </div>
        <p className="text-micro text-text-secondary mt-1 italic">Updated from your trading patterns</p>
      </div>

      {/* Divider */}
      <div className="border-t border-border" />

      {/* Content */}
      {!hasEnough ? (
        <p className="text-data text-text-secondary leading-relaxed italic">
          Not enough trading history yet. Come back after {MIN_TRADES} trades.
        </p>
      ) : (
        <div className="space-y-3">
          {observations.map((obs, i) => (
            <div
              key={i}
              className="border-l-2 border-gold/40 pl-3"
            >
              <p className="text-data text-text-secondary leading-relaxed">{obs}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
