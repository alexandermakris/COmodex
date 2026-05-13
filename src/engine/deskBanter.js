// Desk banter engine — F13
// Generates 1-2 short desk floor lines per day from rival state, market moves,
// and player position status. Pure atmosphere — no game mechanics attached.

import { COMMODITY_LIST } from './commodities.js'

const RIVAL_NAMES = {
  rachel: 'Rachel',
  takeshi: 'Takeshi',
  priya: 'Priya'
}

function recentPriceMove(state, id) {
  const h = state.history?.priceHistory?.[id]
  if (!h || h.length < 2) return 0
  return (h[h.length - 1].price - h[h.length - 2].price) / h[h.length - 2].price
}

export function generateDeskBanter(state) {
  const lines = []
  const v = state.variables || {}
  const rivals = state.rivals || []
  const positions = state.positions || []
  const day = state.dayIndex || 0

  // Rival reactions — triggered by performance comparisons
  const closedTrades = state.closedTrades || []
  const last7 = closedTrades.slice(-7)
  const recentWins = last7.filter(t => t.pnl > 0).length
  const recentPnl = last7.reduce((s, t) => s + (t.pnl || 0), 0)
  const sorted = [...rivals].sort((a, b) => (b.cash - b.startCash) - (a.cash - a.startCash))
  const topRival = sorted[0]
  const bottomRival = sorted[sorted.length - 1]

  // Player outperforming rivals this week
  const playerReturn = recentPnl
  const topRivalWeekPnl = topRival ? (topRival.cash - topRival.startCash) * 0.02 : 0 // approx weekly slice
  if (playerReturn > 0 && playerReturn > topRivalWeekPnl && (day % 7) === 5 && topRival) {
    const rivalName = RIVAL_NAMES[topRival.id] || topRival.name || 'Rival'
    const rivalLines = [
      `${rivalName}: "Good week. Don't get used to it."`,
      `${rivalName} checked your P&L and said nothing. That's usually a compliment.`,
      `Heard ${rivalName} asking the desk about your crude call. High praise from them.`
    ]
    lines.push(rivalLines[day % rivalLines.length])
  }

  // Player losing while rivals winning
  if (recentPnl < -500 && topRival && (topRival.cash > topRival.startCash) && (day % 7) === 3) {
    const rivalName = RIVAL_NAMES[topRival.id] || topRival.name || 'Rival'
    const condolenceLines = [
      `${rivalName}: "Rough week. The crude trade got everyone." (It didn't get them.)`,
      `${rivalName} walked past without making eye contact. Noted.`,
      `The desk is quiet around your station. ${rivalName} is up on the week.`
    ]
    lines.push(condolenceLines[day % condolenceLines.length])
  }

  // Rival losing hard
  if (bottomRival && (bottomRival.cash < bottomRival.startCash * 0.95) && (day % 5) === 2) {
    const rivalName = RIVAL_NAMES[bottomRival.id] || bottomRival.name || 'Rival'
    const struggles = [
      `${rivalName} is having a difficult run. The desk is giving them space.`,
      `${rivalName} has been in early every morning this week. The book isn't cooperating.`,
      `Word is ${rivalName} got pulled into a risk review meeting. Drawdown is showing.`
    ]
    lines.push(struggles[day % struggles.length])
  }

  // Streak reactions
  const streak = state.streakData
  if (streak) {
    if (streak.lastResult === 'win' && streak.current >= 3) {
      const streakLines = [
        `Three in a row. The desk is watching.`,
        `You're on a run — don't let it make you sloppy.`,
        `Hot streak. Stay disciplined — the market doesn't care about your feelings.`,
        `Everyone looks good in a bull run. Real traders stay humble.`
      ]
      return [streakLines[Math.floor(Math.random() * streakLines.length)]]
    }
    if (streak.lastResult === 'loss' && streak.current >= 3) {
      const streakLines = [
        `Three losses. Time to step back and read the brief more carefully.`,
        `Cold runs happen to everyone. The question is why — go back to your thesis.`,
        `Stop trading for a day if you need to. Capital preservation first.`,
        `The best traders know when to sit on their hands.`
      ]
      return [streakLines[Math.floor(Math.random() * streakLines.length)]]
    }
    if (streak.lastResult === 'win' && streak.current === 1 && streak.longestStreak >= 3) {
      // Back in the green after a cold run
      const streakLines = [
        `Back in the green. Don't chase — let setups come to you.`,
        `First win after a tough run. Keep the same process.`
      ]
      return [streakLines[Math.floor(Math.random() * streakLines.length)]]
    }
  }

  // Rival performance commentary
  if (topRival) {
    const name = RIVAL_NAMES[topRival.id] || topRival.name
    const pct = ((topRival.cash - topRival.startCash) / topRival.startCash * 100).toFixed(1)
    const streakRival = rivals.find(r => r.streak >= 4)
    const lossStreak = rivals.find(r => r.streak <= -3)
    if (streakRival && (day % 3) === 0) {
      lines.push(`${RIVAL_NAMES[streakRival.id] || streakRival.name} is on a ${streakRival.streak}-day run. The desk is watching.`)
    } else if (lossStreak && (day % 4) === 1) {
      lines.push(`${RIVAL_NAMES[lossStreak.id] || lossStreak.name} keeps pressing the wrong side. Three down days.`)
    } else if ((day % 5) === 2) {
      lines.push(`${name} is up ${pct}% on the year. ${topRival.style === 'momentum' ? 'Riding every wave.' : topRival.style === 'macro' ? 'The macro call is paying off.' : 'Contrarian timing is working.'}`)
    }
  }

  // Market colour
  const crudeMove = recentPriceMove(state, 'CRUDE')
  const goldMove  = recentPriceMove(state, 'GOLD')
  const copperMove = recentPriceMove(state, 'COPPER')

  if (Math.abs(crudeMove) > 0.02 && (day % 4) === 0) {
    lines.push(crudeMove > 0
      ? `Crude ripped overnight. Someone on the floor is very happy right now.`
      : `Crude sold off hard. The energy desk is quiet this morning.`)
  } else if (Math.abs(goldMove) > 0.015 && (day % 4) === 1) {
    lines.push(goldMove > 0
      ? `Gold bid again. Someone knows something about the macro picture.`
      : `Gold offered. Risk-on feels real today — nobody's hiding in bullion.`)
  } else if (Math.abs(copperMove) > 0.02 && (day % 4) === 2) {
    lines.push(copperMove > 0
      ? `Copper leading. PMI hope trade is back.`
      : `Copper down. The China bid is absent this morning.`)
  }

  // Variable colour lines
  if (v.geo > 7.5 && (day % 3) === 0) {
    lines.push(`Geo risk is elevated. Compliance sent a note. Everyone's being careful today.`)
  } else if (v.opec > 90 && (day % 5) === 3) {
    lines.push(`OPEC compliance is tight. The physical traders are nervous about supply.`)
  } else if (v.usd > 106 && (day % 4) === 3) {
    lines.push(`Dollar is bid and it's killing everything. Commodity longs having a rough morning.`)
  }

  // Player open positions colour
  if (positions.length > 0 && (day % 3) === 1) {
    const pos = positions[0]
    const cur = state.prices?.[pos.commodityId] ?? pos.entryPrice
    const move = (cur - pos.entryPrice) / pos.entryPrice
    if (move > 0.03) {
      lines.push(`Your ${pos.commodityId.toLowerCase()} position is working. Stay disciplined on the exit.`)
    } else if (move < -0.03) {
      lines.push(`Your ${pos.commodityId.toLowerCase()} book is underwater. The question is whether it's wrong or just early.`)
    }
  }

  // Generic floor flavour
  const flavour = [
    `Sales desk just walked past three times. Something's moving.`,
    `The printer on the floor is running. Either the lawyers are busy or someone's booking a big trade.`,
    `Someone put Bloomberg on the big screen. Everyone's staring at crude.`,
    `The research team published their weekly note. Consensus is worth reading and then ignoring.`,
    `The MD has been in calls since 7am. The door hasn't opened once.`,
    `Floor is quieter than usual. Either calm before the storm or nothing's happening.`,
    `Someone on the metals desk just stood up very quickly. Copper moving.`,
    `The coffee machine broke. The desk is noticeably more irritable.`,
    `Compliance just sent a reminder about position limits. Apparently someone got a little creative.`,
    `Two of the senior traders are whispering. The rest of the desk is pretending not to notice.`
  ]
  if (lines.length === 0 || (day % 7) === 4) {
    lines.push(flavour[day % flavour.length])
  }

  // Educational desk colour (day-indexed to vary)
  const eduLines = []

  // Variable-based educational lines
  if (v.storage < 50 && (day % 6) === 0) {
    eduLines.push(`Gas storage is running low. Watch the Henry Hub — when storage draws below seasonal norms, the spot price can gap up fast.`)
  }
  if (v.pmi < 48 && (day % 5) === 1) {
    eduLines.push(`PMI below 50 means manufacturing is contracting. That's a headwind for copper and crude — both are industrial commodities that need growth to move higher.`)
  }
  if (v.realRate > 2 && (day % 6) === 2) {
    eduLines.push(`Real rates are elevated. Gold typically struggles when real yields are positive — it's a non-yielding asset, so the opportunity cost of holding it rises.`)
  }
  if (v.blackSea > 7 && (day % 5) === 3) {
    eduLines.push(`Black Sea disruption is significant. About 30% of global wheat exports pass through Ukraine and Russia. Any supply shock there hits food prices worldwide.`)
  }
  if (v.freight > 7 && (day % 7) === 4) {
    eduLines.push(`Freight rates are up. Higher shipping costs are inflationary — they add to the cost of moving physical commodities, which eventually shows up in consumer prices.`)
  }

  // Desk life / career educational lines
  const careerLines = [
    `New research note from the desk: 'Never confuse a bull market with brains.' — a good reminder after any strong run.`,
    `The MD always says: P&L is the outcome. Process is what you control. Don't confuse the two.`,
    `Overheard from the graduate: 'What's contango?' Answer: when the futures price is higher than the spot price. Usually means the market expects prices to rise, or storage costs are being priced in.`,
    `Risk management reminder: your position sizing determines how long you survive. Too big and one bad trade ends you. Size for the possibility of being wrong.`,
    `The desk rule: never average down on a losing position without re-checking your thesis. Are you adding because the thesis is intact, or because you can't accept being wrong?`,
    `A trader once told me: 'The market can stay irrational longer than you can stay solvent.' Respect your stop-losses.`,
    `Compliance sent a reminder: MNPI is material non-public information. If you trade on information that isn't publicly available, that's insider trading. The consequences are career-ending.`,
    `The physical traders downstairs talk about 'basis' — the difference between the spot price and the futures price. Understanding basis is what separates commodity traders from equity traders.`,
    `Backwardation means nearby futures are more expensive than later ones. It signals the market needs supply NOW — often bullish for spot prices.`,
  ]
  if (lines.length < 2 && (day % 4) === 0) {
    eduLines.push(careerLines[day % careerLines.length])
  }

  // Merge: add up to 1 educational line if we have room
  if (lines.length < 2 && eduLines.length > 0) {
    lines.push(eduLines[Math.floor(Math.random() * eduLines.length)])
  }

  // Marcus Webb chips in every 3rd day
  if (day % 3 === 0) {
    const webbLine = getWebbBanter(state)
    if (webbLine) lines.push(webbLine)
  }

  return lines.slice(0, 2)
}

// ─── Marcus Webb desk banter ─────────────────────────────────────────────────
// Returns a single Webb line string, or null if Webb isn't in the game yet.

export function getWebbBanter(state) {
  const webb = (state.rivals || []).find(r => r.name === 'Marcus Webb')
  if (!webb) return null

  const startingEquity = state.startingEquity || 10000
  const playerCash = state.portfolio?.cash ?? startingEquity
  const playerPnl = playerCash - startingEquity
  const webbPnl = webb.pnl || 0
  const playerAhead = playerPnl > webbPnl

  const recentTrade = state.closedTrades?.[state.closedTrades.length - 1]

  const gapAbs = Math.round(Math.abs(playerPnl - webbPnl))
  const gapPct = Math.abs(
    Math.round(((playerPnl - webbPnl) / Math.max(Math.abs(webbPnl), 1)) * 100)
  )

  const webbLines = playerAhead
    ? [
        `Webb glances at your screen. "You're up ${gapPct}% on me. Markets are mean-reverting, you know."`,
        `"Nice call," Webb says flatly, not looking up from his terminal. "Let's see if you can hold it."`,
        `Webb spins in his chair. "I was on the wrong side this week. Won't happen again."`,
        `"You had luck on your side," Webb mutters. "I had the right thesis — just wrong timing."`,
      ]
    : [
        `Webb leans back. "Another week, another gap." He says it without looking at you.`,
        `"Your thesis on ${recentTrade?.commodity || 'that position'} was creative," Webb says. "Shame about the exit."`,
        `Webb taps his terminal. "I'm up £${gapAbs} on you this week. You know where the research panel is, right?"`,
        `"Still finding your feet?" Webb glances up briefly. "It gets easier. For some."`,
        `Webb doesn't comment — just slides a printed P&L comparison onto your desk and goes back to his screens.`,
      ]

  const idx = Math.floor((state.dayIndex || 0) / 3) % webbLines.length
  return webbLines[idx]
}
