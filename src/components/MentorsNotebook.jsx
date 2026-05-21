// MentorsNotebook.jsx — Cumulative mentor observations generated from player trading behaviour.

import React from 'react'
import { useStore } from '../state/store.jsx'

const MENTOR_NAMES = {
  LONDON:    'James Fletcher',
  GENEVA:    'Claire Müller',
  SINGAPORE: 'David Ng',
  DUBAI:     'Khalid Al-Rashid',
  HOUSTON:   'Patricia Wells',
  CHICAGO:   'Frank Sullivan',
  NEW_YORK:  'Rachel Stein',
  SHANGHAI:  'Wei Lin',
  SAO_PAULO: 'Lucas Almeida',
  LAGOS:     'Adaeze Okafor',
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

  // ─── Career bible Feature 5 — expanded observation set ────────────────
  // Adds another ~25 mentor lines drawn from richer trade-history patterns.

  // ---- Big win, big loss ratio ----
  const wins = trades.filter(t => (t.pnl ?? 0) > 0)
  const losses = trades.filter(t => (t.pnl ?? 0) < 0)
  const avgWin = wins.length > 0 ? wins.reduce((s, t) => s + t.pnl, 0) / wins.length : 0
  const avgLoss = losses.length > 0 ? losses.reduce((s, t) => s + Math.abs(t.pnl), 0) / losses.length : 0
  if (avgWin > 0 && avgLoss > 0) {
    const ratio = avgWin / avgLoss
    if (ratio > 2.5) {
      observations.push(
        `Your average win is ${ratio.toFixed(1)}× your average loss. That asymmetry is the heart of the craft. Protect it — don't start chasing small edges.`
      )
    } else if (ratio < 0.8) {
      observations.push(
        `Your average loss is bigger than your average win (${(1 / ratio).toFixed(1)}×). That math doesn't survive long. Tighten your stops or widen your targets.`
      )
    }
  }

  // ---- Biggest win and biggest loss ----
  const biggestWin = wins.reduce((b, t) => (t.pnl > (b?.pnl ?? 0) ? t : b), null)
  const biggestLoss = losses.reduce((b, t) => (t.pnl < (b?.pnl ?? 0) ? t : b), null)
  if (biggestWin && biggestWin.pnl > 10000) {
    observations.push(
      `That ${biggestWin.commodityId} trade printed ${Math.round(biggestWin.pnl / 1000)}k. Worth re-reading your thesis on that one — the setup is the kind you want to repeat.`
    )
  }
  if (biggestLoss && biggestLoss.pnl < -10000) {
    observations.push(
      `The ${biggestLoss.commodityId} loss for ${Math.round(Math.abs(biggestLoss.pnl) / 1000)}k is still on the file. Don't bury it. Write what you'd do differently — that's how the loss earns its keep.`
    )
  }

  // ---- Stop-loss discipline ----
  const withStops = trades.filter(t => t.stopLoss != null)
  const stopUsage = total > 0 ? withStops.length / total : 0
  if (stopUsage < 0.4 && total >= 15) {
    observations.push(
      `Less than 40% of your positions had stop-losses set. That's not a process — that's hope. Set the stop before you click buy.`
    )
  } else if (stopUsage > 0.85 && total >= 15) {
    observations.push(
      `Stop-loss discipline is excellent — set on most of your positions. That's the muscle that keeps careers long.`
    )
  }

  // ---- Diversification ----
  const numCommodities = Object.keys(commodityCounts).length
  if (numCommodities === 1 && total >= 10) {
    observations.push(
      `Every single trade has been the same commodity. You've built deep knowledge, but the desk doesn't pay you to be a specialist of one. Branch out.`
    )
  } else if (numCommodities >= 6 && total >= 20) {
    observations.push(
      `You've traded ${numCommodities} different commodities. Breadth is good but watch you're not spreading too thin — depth in two or three usually pays better than dabbling in eight.`
    )
  }

  // ---- Direction concentration ----
  if (longBias > 0.85 && total >= 15) {
    observations.push(
      `Almost all your trades are long. You're trading a single direction in a two-sided market. That's not a strategy — that's a guess.`
    )
  }

  // ---- Recent win streak / losing streak ----
  const last5 = trades.slice(-5)
  const last5Wins = last5.filter(t => t.pnl > 0).length
  if (last5.length === 5) {
    if (last5Wins === 5) {
      observations.push(
        `Last five trades all in the green. Lovely run. The danger here is over-sizing the sixth — the streak doesn't continue because you want it to.`
      )
    } else if (last5Wins === 0) {
      observations.push(
        `Five losses in a row. Stop trading for an hour. Re-read what changed in the market. The market isn't punishing you, but your process might be drifting.`
      )
    }
  }

  // ---- Thesis quality ----
  const thesisTrades = trades.filter(t => (t.thesis?.length ?? 0) >= 30)
  if (thesisTrades.length >= 10) {
    const thesisWinRate = thesisTrades.filter(t => t.pnl > 0).length / thesisTrades.length
    const baseWinRate = winRate
    if (thesisWinRate > baseWinRate + 0.15) {
      observations.push(
        `When you write a real thesis, your win rate is ${Math.round(thesisWinRate * 100)}% — meaningfully higher than your average. The writing is the thinking. Keep doing it.`
      )
    }
  }

  // ---- Trade size discipline ----
  const sizePcts = trades.map(t => t.sizePct).filter(Number.isFinite)
  if (sizePcts.length >= 10) {
    const avgSize = sizePcts.reduce((s, v) => s + v, 0) / sizePcts.length
    const maxSize = Math.max(...sizePcts)
    if (maxSize > avgSize * 2.5) {
      observations.push(
        `Your largest position was ${maxSize.toFixed(0)}% of book — well above your average of ${avgSize.toFixed(0)}%. Position sizing should be the most boring part of your day. Spikes mean an emotional decision crept in.`
      )
    }
    if (avgSize < 3) {
      observations.push(
        `Your average position is ${avgSize.toFixed(1)}% of book — modest. Capital preservation is fine, but at some point under-sizing is its own kind of indiscipline. The high-conviction setups deserve more.`
      )
    }
    if (avgSize > 15) {
      observations.push(
        `Average position size ${avgSize.toFixed(0)}% of book is aggressive. One bad week and you've cut your career runway. Re-set the default smaller — let conviction pull size up, not the other way around.`
      )
    }
  }

  // ---- Time-of-week pattern ----
  const fridayTrades = trades.filter(t => (t.exitDay ?? 0) % 7 === 5)
  const fridayWinRate = fridayTrades.length > 0
    ? fridayTrades.filter(t => t.pnl > 0).length / fridayTrades.length
    : null
  if (fridayWinRate != null && fridayTrades.length >= 6 && fridayWinRate < 0.3) {
    observations.push(
      `Your Friday trades have a ${Math.round(fridayWinRate * 100)}% win rate over ${fridayTrades.length} trades. There's something about how you close the week — probably rushing. Worth slowing the Friday tape down.`
    )
  }

  // ---- Closing the book ----
  if (trades.length >= 30) {
    const recent10 = trades.slice(-10)
    const recent10Wins = recent10.filter(t => t.pnl > 0).length
    const earlier10 = trades.slice(-20, -10)
    const earlier10Wins = earlier10.filter(t => t.pnl > 0).length
    if (recent10Wins > earlier10Wins + 3) {
      observations.push(
        `The last 10 trades show real improvement over the prior 10. Something clicked. Worth writing down what — those patterns are easy to lose.`
      )
    } else if (earlier10Wins > recent10Wins + 3) {
      observations.push(
        `Your last 10 trades are weaker than the 10 before. Something changed in your process or in the market. Either way, slow down and figure out which.`
      )
    }
  }

  return observations
}

// Career v2 Batch B — cohort-aware observations. Adds notes about the
// player's position vs the named cohort. Returns an array (possibly empty).
function generateCohortObservations(state) {
  const out = []
  const cohort = state.careerCohort
  if (!cohort?.members?.length) return out
  const me = cohort.members.find(m => m.isPlayer)
  const others = cohort.members.filter(m => !m.isPlayer).sort((a, b) => b.equity - a.equity)
  if (!me || others.length === 0) return out
  const ahead = others.filter(o => o.equity > me.equity)
  const position = ahead.length + 1
  const total = cohort.members.length

  if (position === 1) {
    out.push(`You're top of the cohort. ${ahead[0]?.name || 'The next in line'} is closest, but you're ahead. Don't relax — that's when the slip starts.`)
  } else if (position === total) {
    out.push(`Bottom of the rail this cycle. ${others[others.length - 2]?.name || 'The trader above you'} is the one to catch first. Small consistent improvements beat one heroic week.`)
  } else if (position <= 2) {
    out.push(`Solid place in the cohort — second from the top. ${ahead[0]?.name || 'The leader'} is the seat above. Keep doing what you're doing.`)
  } else if (position >= total - 1) {
    out.push(`Second from bottom. Not where you want to be. ${others[position - 2]?.name || 'The trader above'} is the immediate target — close that gap and the whole cohort re-orders.`)
  }

  // Rivalry callout if a named cohort member is consistently close.
  if (ahead.length > 0) {
    const closest = ahead[ahead.length - 1]
    const gap = ((closest.equity / me.equity) - 1) * 100
    if (Math.abs(gap) < 3) {
      out.push(`${closest.name} is within ${gap.toFixed(1)}% of your equity. That's the head-to-head that matters. Watch their style — match it where it works, undercut it where it doesn't.`)
    }
  }
  return out
}

export default function MentorsNotebook() {
  const { state } = useStore()

  const trades = state.closedTrades ?? []
  const cityId = state.cityId ?? 'LONDON'
  const mentorName = MENTOR_NAMES[cityId] ?? 'Your Mentor'

  const MIN_TRADES = 10
  const hasEnough = trades.length >= MIN_TRADES

  // Bible Feature 5 + Career v2 Batch B: show up to 8 observations,
  // including cohort-aware notes when the cohort has been initialised.
  const observations = hasEnough
    ? [...generateCohortObservations(state), ...generateObservations(trades, state.dayIndex ?? 0)].slice(0, 8)
    : generateCohortObservations(state).slice(0, 8)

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
