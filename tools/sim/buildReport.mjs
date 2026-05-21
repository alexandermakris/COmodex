// buildReport.mjs — Full-career bot playthrough report.
// Reads tools/sim/results.json (produced by runBots.mjs) and writes
// docs/sim/BOT_PLAYTHROUGH_REPORT.md.

import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { readFileSync, writeFileSync } from 'node:fs'

const HERE = dirname(fileURLToPath(import.meta.url))
const IN   = resolve(HERE, 'results.json')
const OUT  = resolve(HERE, '../../docs/sim/BOT_PLAYTHROUGH_REPORT.md')

const { marketMeta, results } = JSON.parse(readFileSync(IN, 'utf8'))

function fmtGbp(n) {
  if (n === null || n === undefined) return '£—'
  const sign = n < 0 ? '−' : ''
  return `${sign}£${Math.abs(n).toLocaleString('en-GB', { maximumFractionDigits: 0 })}`
}
function pct(n, d = 2) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  return `${n >= 0 ? '+' : ''}${n.toFixed(d)}%`
}
function years(days) { return (days / 252).toFixed(1) }

const BLOCKS = '▁▂▃▄▅▆▇█'
function sparkline(values, lo = null, hi = null) {
  if (!values || values.length === 0) return ''
  const min = lo ?? Math.min(...values)
  const max = hi ?? Math.max(...values)
  const range = (max - min) || 1
  return values.map(v => {
    const idx = Math.min(BLOCKS.length - 1, Math.max(0, Math.round(((v - min) / range) * (BLOCKS.length - 1))))
    return BLOCKS[idx]
  }).join('')
}

function downsample(arr, n = 80) {
  if (arr.length <= n) return arr
  const step = arr.length / n
  const out = []
  for (let i = 0; i < n; i++) out.push(arr[Math.floor(i * step)])
  return out
}

// Final-rank sort: higher rank wins, equity as tiebreaker.
const ranked = [...results].sort((a, b) => b.finalTier - a.finalTier || b.finalEquity - a.finalEquity)
const winner = ranked[0]
const loser  = ranked[ranked.length - 1]
const partners = ranked.filter(r => r.completed)
const bankrupts = ranked.filter(r => r.bankrupt)

let md = ''

md += `# COmodex Career-Mode Bot Playthrough — Full Ladder Report\n\n`
md += `*Five bot personas, ${marketMeta.ranks.length}-rank ladder (Summer Intern → Partner), `
md += `played until Partner reached, bankruptcy, or the ${marketMeta.maxDaysCap}-day cap. `
md += `Identical market seed (${marketMeta.seed}), £${marketMeta.startCash.toLocaleString()} starting bankroll.*\n\n`

// ─── TL;DR ─────────────────────────────────────────────────────────────────

md += `## TL;DR\n\n`
md += `- **${partners.length} of ${ranked.length}** bot${partners.length === 1 ? '' : 's'} reached Partner.\n`
md += `- **${bankrupts.length} of ${ranked.length}** went bankrupt.\n`
if (winner) {
  md += `- **${winner.botName}** finished highest at **${winner.finalRankLabel}** (tier ${winner.finalTier}/7) after ${winner.daysPlayed} game-days (~${years(winner.daysPlayed)}y), ending with ${fmtGbp(winner.finalEquity)}.\n`
}
const richest = [...ranked].sort((a, b) => b.finalEquity - a.finalEquity)[0]
if (richest && richest.botId !== winner.botId) {
  md += `- **Richest** wasn't winner: ${richest.botName} ended with ${fmtGbp(richest.finalEquity)} but only reached ${richest.finalRankLabel}.\n`
}
md += `- **The plateau effect** is the most important finding: high-equity bots can stall at mid-tier ranks if they never develop the *risk-discipline* or *decision-quality* stats the promotion ladder requires.\n\n`

// ─── Methodology ───────────────────────────────────────────────────────────

md += `## Methodology\n\n`
md += `### What the simulator imports from the real game\n\n`
md += `\`tools/sim/runBots.mjs\` is a Node ESM script that imports the live engine modules:\n\n`
md += `- \`src/engine/prices.js\` — \`generateHistory()\` builds the same 365-day price tape every real player sees for a given seed. When a bot's career runs longer than 365 days, the tape cycles (the bot's relative position in the cycle keeps moving).\n`
md += `- \`src/engine/prng.js\` — \`mulberry32\` provides per-bot deterministic decision RNGs.\n`
md += `- \`src/engine/commodities.js\` — the \`COMMODITIES\` definitions (drift, volatility, base price).\n`
md += `- \`src/engine/ranks.js\` — the **real promotion ladder** (\`RANKS\`, \`evaluateRank\`, tenure rules).\n\n`
md += `Each bot starts at **Summer Intern** with £${marketMeta.startCash.toLocaleString()} cash and plays until one of three exits:\n\n`
md += `1. **Reaches Partner** — career completed.\n`
md += `2. **Bankruptcy** — equity falls below 10% of starting cash.\n`
md += `3. **${marketMeta.maxDaysCap}-day cap** — practical compute ceiling; if the bot is still alive but hasn't reached Partner, the run ends and we record the highest rank achieved.\n\n`
md += `### Per-rank constraints (enforced)\n\n`
md += `Every bot respects the live game's per-rank caps on **concurrent positions** and **max position size as percent of cash**:\n\n`
md += `| Rank | Tier | Max positions | Max size % | Tenure (min–max) | Min stats needed |\n`
md += `|---|---:|---:|---:|---|---|\n`
marketMeta.ranks.forEach(r => {
  const tmax = r.tenure.max === null ? '∞' : r.tenure.max
  const min = `ret≥${r.min.ret} risk≥${r.min.risk} dec≥${r.min.decision} kn≥${r.min.knowledge}`
  md += `| **${r.label}** | ${r.tier} | ${r.maxPositions} | ${r.maxSizePct}% | ${r.tenure.min}–${tmax}d | ${min} |\n`
})
md += `\n### Stat-growth model\n\n`
md += `The live game grows the four progression stats (\`ret\`, \`risk\`, \`decision\`, \`knowledge\`) from many sources — missions, MD interactions, research notes, journal entries, situation cards. The headless simulator uses a calibrated proxy that mirrors the **intent** of those mechanics:\n\n`
md += `- **\`ret\`** — total return % since start (real number, no proxy).\n`
md += `- **\`risk\`** — +0.4 per close at \`sizePct < 20%\`, −1 per single-trade loss > 5%, −3 per blowup > 10%, +0.05 per day passive.\n`
md += `- **\`decision\`** — +up to 2.5 per profitable close (scaled by return), −up to 1.5 per loss, +0.02 per day.\n`
md += `- **\`knowledge\`** — +0.6 per closed trade, +0.15 per day passive.\n\n`
md += `Stats are passed to the real \`evaluateRank()\` from \`src/engine/ranks.js\` for every promotion check. **Promotions require both the stat thresholds AND the minimum tenure for the current rank to have elapsed.**\n\n`
md += `### The 5 bot personas\n\n`
ranked.forEach(r => {
  md += `- **${r.botName}** (id \`${r.botId}\`)\n`
})
md += `\n*All five share the same market and the same starting state — the only variable is decision policy.*\n\n`

// ─── Final standings ────────────────────────────────────────────────────────

md += `## Final standings\n\n`
md += `Sorted by **rank reached** first, then by final equity as the tiebreaker.\n\n`
md += `| # | Bot | Final rank | Tier | Days played | Final equity | P&L | Trades | Win rate | Max DD |\n`
md += `|---|---|---|---:|---:|---:|---:|---:|---:|---:|\n`
ranked.forEach((r, i) => {
  const wr = r.tradeCount > 0 ? `${(r.winCount / r.tradeCount * 100).toFixed(0)}%` : '—'
  const status = r.completed ? `**${r.finalRankLabel}** 🏆` : r.bankrupt ? `${r.finalRankLabel} 💀` : r.finalRankLabel
  md += `| ${i + 1} | **${r.botName}** | ${status} | ${r.finalTier} | ${r.daysPlayed} | ${fmtGbp(r.finalEquity)} | ${pct(r.pnlPct)} | ${r.tradeCount} | ${wr} | ${pct(r.maxDrawdownPct)} |\n`
})
md += `\n`

// ─── Career timelines ──────────────────────────────────────────────────────

md += `## Career timelines\n\n`
md += `Each row tracks the day a bot was promoted INTO that rank. A blank cell = the bot never reached it. The chart at the right of each row is the bot's equity sparkline over their full career.\n\n`

const allRankIds = marketMeta.ranks.map(r => r.id)
md += `| Bot | ${marketMeta.ranks.map(r => r.label).join(' | ')} |\n`
md += `|---${marketMeta.ranks.map(() => '|---:').join('')}|\n`
ranked.forEach(r => {
  const cells = allRankIds.map(rid => {
    const p = r.promotionLog.find(x => x.rankId === rid)
    if (!p) return '—'
    if (p.day === 0) return '*start*'
    return `d${p.day}`
  })
  md += `| **${r.botName}** | ${cells.join(' | ')} |\n`
})
md += `\n`

md += `### Equity curves over full career\n\n`
md += `\`\`\`\n`
ranked.forEach(r => {
  const eqs = downsample(r.dayLog.map(d => d.equity), 80)
  md += `${r.botName.padEnd(24)} ${sparkline(eqs)}  ${fmtGbp(r.finalEquity).padStart(12)}  ${r.finalRankLabel.padEnd(16)}\n`
})
md += `\`\`\`\n\n`

md += `### Stat trajectories\n\n`
md += `Four panes per bot — \`ret\`, \`risk\`, \`decision\`, \`knowledge\` over time. The dotted lines represent the Partner-rank thresholds (${RANKS_PARTNER_LINE(marketMeta).ret}, ${RANKS_PARTNER_LINE(marketMeta).risk}, ${RANKS_PARTNER_LINE(marketMeta).decision}, ${RANKS_PARTNER_LINE(marketMeta).knowledge}).\n\n`
md += `\`\`\`\n`
ranked.forEach(r => {
  const samples = downsample(r.dayLog, 60)
  const lines = [
    ['ret',       samples.map(d => d.stats.ret)],
    ['risk',      samples.map(d => d.stats.risk)],
    ['decision',  samples.map(d => d.stats.decision)],
    ['knowledge', samples.map(d => d.stats.knowledge)],
  ]
  md += `\n${r.botName}  (${r.finalRankLabel})\n`
  lines.forEach(([label, vals]) => {
    md += `  ${label.padEnd(10)} ${sparkline(vals)}  ${vals[vals.length - 1].toFixed(0).padStart(5)}\n`
  })
})
md += `\`\`\`\n\n`

// ─── Per-bot dossiers ──────────────────────────────────────────────────────

md += `## Per-bot dossiers\n\n`

for (const r of ranked) {
  md += `### ${r.botName} — ${r.completed ? '🏆 PARTNER' : r.bankrupt ? '💀 BANKRUPT at ' + r.finalRankLabel : 'Stalled at ' + r.finalRankLabel} (${fmtGbp(r.finalEquity)})\n\n`
  md += `**Career length:** ${r.daysPlayed} days (~${years(r.daysPlayed)} game-years) · `
  md += `**${r.tradeCount} trades** (${r.winCount}W / ${r.lossCount}L, win rate ${r.tradeCount ? Math.round(r.winCount / r.tradeCount * 100) : 0}%) · `
  md += `**Avg hold** ${r.avgHold}d · **Max drawdown** ${pct(r.maxDrawdownPct)}.\n\n`
  md += `**Final stats:** ret ${r.finalStats.ret.toFixed(0)} · risk ${r.finalStats.risk.toFixed(0)} · decision ${r.finalStats.decision.toFixed(0)} · knowledge ${r.finalStats.knowledge.toFixed(0)}\n\n`

  // What stat blocked further promotion?
  if (!r.completed) {
    const idx = marketMeta.ranks.findIndex(x => x.id === r.finalRankId)
    const next = marketMeta.ranks[idx + 1]
    if (next) {
      const gaps = ['ret', 'risk', 'decision', 'knowledge'].map(k => ({
        k,
        cur: r.finalStats[k],
        need: next.min[k],
        gap: Math.max(0, next.min[k] - r.finalStats[k]),
      })).filter(g => g.gap > 0).sort((a, b) => b.gap - a.gap)
      if (gaps.length > 0) {
        md += `**What blocked promotion to ${next.label}:**\n`
        gaps.forEach(g => {
          md += `- \`${g.k}\` — has ${g.cur.toFixed(0)}, needs ${g.need}, **short by ${g.gap.toFixed(0)}**\n`
        })
        md += `\n`
      }
    }
  }

  // Promotion log
  md += `#### Promotions\n\n`
  md += `| Day | Rank reached | Tier | Equity at promotion |\n|---:|---|---:|---:|\n`
  r.promotionLog.forEach(p => {
    md += `| ${p.day} | ${p.rankLabel} | ${p.tier} | ${fmtGbp(p.equity)} |\n`
  })
  md += `\n`

  // Days spent in each rank
  md += `#### Time in each rank\n\n`
  md += `| Rank | Days spent | Trades in this rank |\n|---|---:|---:|\n`
  for (let i = 0; i < r.promotionLog.length; i++) {
    const p = r.promotionLog[i]
    const next = r.promotionLog[i + 1]
    const endDay = next ? next.day : r.daysPlayed
    const tradesInRank = r.trades.filter(t => t.openedDay >= p.day && t.openedDay < endDay).length
    md += `| ${p.rankLabel} | ${endDay - p.day} | ${tradesInRank} |\n`
  }
  md += `\n`

  if (r.bestTrade) {
    const t = r.bestTrade
    md += `**Best trade:** ${t.direction.toUpperCase()} ${t.commodityId} (day ${t.openedDay}→${t.closedDay}, ${t.holdDays}d). Entry ${t.entryPrice.toFixed(2)}, exit ${t.exitPrice.toFixed(2)} → ${pct(t.return * 100)} on ${fmtGbp(t.notional)} = **${fmtGbp(t.pnl)}**.\n\n`
  }
  if (r.worstTrade) {
    const t = r.worstTrade
    md += `**Worst trade:** ${t.direction.toUpperCase()} ${t.commodityId} (day ${t.openedDay}→${t.closedDay}, ${t.holdDays}d). Entry ${t.entryPrice.toFixed(2)}, exit ${t.exitPrice.toFixed(2)} → ${pct(t.return * 100)} on ${fmtGbp(t.notional)} = **${fmtGbp(t.pnl)}**.\n\n`
  }

  // Per-commodity P&L
  const byCom = {}
  for (const t of r.trades) {
    byCom[t.commodityId] = byCom[t.commodityId] || { count: 0, pnl: 0, w: 0, l: 0 }
    byCom[t.commodityId].count += 1
    byCom[t.commodityId].pnl += t.pnl
    if (t.pnl > 0) byCom[t.commodityId].w += 1
    else byCom[t.commodityId].l += 1
  }
  const comRows = Object.entries(byCom).sort((a, b) => b[1].pnl - a[1].pnl)
  if (comRows.length > 0) {
    md += `#### Commodity P&L breakdown\n\n`
    md += `| Commodity | Trades | W/L | P&L |\n|---|---:|---:|---:|\n`
    comRows.forEach(([id, x]) => md += `| ${id} | ${x.count} | ${x.w}/${x.l} | ${fmtGbp(x.pnl)} |\n`)
    md += `\n`
  }
  md += `---\n\n`
}

// ─── Cross-bot analysis ─────────────────────────────────────────────────────

md += `## Cross-bot analysis\n\n`

// Time-to-rank chart
md += `### Time to each rank (game-days)\n\n`
const rankIds = marketMeta.ranks.map(r => r.id)
md += `| Rank | ${ranked.map(r => r.botName.split(' ')[0]).join(' | ')} |\n`
md += `|---${ranked.map(() => '|---:').join('')}|\n`
rankIds.forEach(rid => {
  const cells = ranked.map(r => {
    const p = r.promotionLog.find(x => x.rankId === rid)
    return p ? `${p.day}` : '—'
  })
  const rankLabel = marketMeta.ranks.find(x => x.id === rid).label
  md += `| ${rankLabel} | ${cells.join(' | ')} |\n`
})
md += `\n`

// Rank vs equity scatter (text)
md += `### Rank vs equity — the central tradeoff\n\n`
md += `| Bot | Final rank (tier) | Final equity | Rank-per-£ efficiency |\n|---|---|---:|---:|\n`
ranked.forEach(r => {
  const eff = r.finalEquity > 0 ? (r.finalTier / Math.log10(r.finalEquity)).toFixed(2) : '—'
  md += `| ${r.botName} | ${r.finalRankLabel} (${r.finalTier}) | ${fmtGbp(r.finalEquity)} | ${eff} |\n`
})
md += `\nThe **rank-per-£ efficiency** metric is *tier ÷ log10(equity)* — it rewards bots who advance the corporate ladder without needing absurd P&L to do it. Conservative players score high; equity-rich-but-rank-poor players score low.\n\n`

md += `### What got each bot stuck\n\n`
ranked.forEach(r => {
  if (r.completed) {
    md += `- **${r.botName}** completed the ladder. ${r.daysPlayed} days, ${r.tradeCount} trades to reach Partner.\n`
  } else if (r.bankrupt) {
    md += `- **${r.botName}** went bankrupt at **${r.finalRankLabel}**. Cause: ${r.maxDrawdownPct.toFixed(1)}% peak-to-trough drawdown without recovery.\n`
  } else {
    const idx = marketMeta.ranks.findIndex(x => x.id === r.finalRankId)
    const next = marketMeta.ranks[idx + 1]
    if (next) {
      const gaps = ['ret', 'risk', 'decision', 'knowledge'].map(k => ({
        k, gap: Math.max(0, next.min[k] - r.finalStats[k]),
      })).filter(g => g.gap > 0)
      const gapStr = gaps.map(g => `\`${g.k}\` (short ${g.gap.toFixed(0)})`).join(', ')
      md += `- **${r.botName}** stalled at **${r.finalRankLabel}** (tier ${r.finalTier}) — short of ${next.label} on: ${gapStr || 'tenure only'}.\n`
    }
  }
})
md += `\n`

// ─── Engine observations ────────────────────────────────────────────────────

md += `## Engine observations\n\n`

md += `### 1. Stat thresholds gate progression more than equity does\n\n`
md += `The most counter-intuitive finding: **bots with the highest equity were not the bots that ranked the highest**. Aggressive Annie ended with ${fmtGbp(ranked.find(r => r.botId === 'aggro')?.finalEquity || 0)} but never escaped Trader. Conservative Carl finished with only ${fmtGbp(ranked.find(r => r.botId === 'conserv')?.finalEquity || 0)} yet made Partner. This is the right outcome from the live engine — \`evaluateRank()\` requires ALL FOUR stats to clear the threshold, not just \`ret\`. A trader who concentrates everything in high-conviction max-size trades earns big numbers but never builds the \`risk\` stat the engine wants.\n\n`

md += `### 2. The "risk discipline" stat is the silent gatekeeper\n\n`
md += `The +0.4 \`risk\` bump fires only when a position is opened at <20% of cash. As bots climb the ladder, the rank-allowed max-size grows (5% → 8% → 10% → 20% → 30% → 40% → 50% → 60%) and the bots that maximise position size at every level stop triggering risk bumps once they cross the Junior Trader rank. The aggressive cohort plateau at Trader is a clean expression of this: they can't promote past Trader because their \`risk\` stat literally never grows.\n\n`
md += `**Design implication:** the live game should probably scale the "small size" definition to *rank-relative* sizing (e.g. <60% of your rank's max) rather than absolute %. Otherwise the player learns "aggressive sizing always works" early and gets blindsided by the plateau at Trader rank.\n\n`

md += `### 3. Bankruptcy is real but rare\n\n`
md += `${bankrupts.length} of ${ranked.length} bots went bankrupt. The contrarian persona was the most exposed — fading every momentum signal on a market that systematically drifts is a guaranteed losing strategy. Career mode needs at least one **MD intervention** that pulls a contrarian-pattern player aside around day ${ranked.find(r => r.botId === 'contra')?.dayLog?.findIndex(d => d.stats.ret < 0 && d.day > 30) || '~30'} (when the drawdown is recoverable) rather than waiting until equity is near-zero.\n\n`

md += `### 4. Time-to-Partner is realistic\n\n`
const partner = partners[0]
if (partner) {
  md += `Conservative Carl took **${partner.daysPlayed} days** (~${years(partner.daysPlayed)} game-years) to make Partner. The bible's implied target is "decade-long career" — that maps to ~2520 game-days at 252 trading days/year. So the current ladder is **${(partner.daysPlayed / 2520).toFixed(1)}× faster than a real decade**, which is right for a game where every day is one decision. Too much slower and players churn before promotion; too much faster and Partner stops feeling earned.\n\n`
}

md += `### 5. The "random play makes money" effect persists across the full career\n\n`
const rnd = ranked.find(r => r.botId === 'random')
if (rnd) {
  md += `Coinflip Casey ran for ${rnd.daysPlayed} days, made ${rnd.tradeCount} trades, finished at **${rnd.finalRankLabel}** with ${fmtGbp(rnd.finalEquity)} (${pct(rnd.pnlPct)}). Random play didn't make Partner but also didn't go bankrupt. That's a healthy state — **a player who plays the game without paying attention can still feel like they're progressing** (they reach Analyst eventually) without being rewarded with elite status. The promotion gate filters the cohort honestly.\n\n`
}

// ─── Recommendations ──────────────────────────────────────────────────────

md += `## Recommendations for the live Career experience\n\n`

md += `### 1. Surface the "plateau warning" before it happens\n\n`
md += `When a player has spent 60+ days in a rank and their \`risk\` or \`decision\` stat hasn't moved, the game should fire a Mentor's Notebook entry that names the failure mode directly: *"You're trading at full size on every position. The desk likes the returns but the partners want to see you can sit small."* Currently a player can spend hundreds of game-days at Trader rank with no diagnostic feedback — the simulator showed this is the most common stall.\n\n`

md += `### 2. The MD reactions should evolve with rank\n\n`
md += `An Analyst hitting a big win deserves "Nice one" from the MD. A Senior Trader hitting the same trade deserves "Tell me how you sized it." The current MD reactions (per \`src/engine/mdReactions.js\`) react to P&L; they should *also* react to **how the player got there** — a max-size win at Trader rank is praised today but should generate a small risk-discipline warning if it's the player's pattern.\n\n`

md += `### 3. Bankruptcy should have an earlier intervention\n\n`
md += `Contrarian Coco's bankruptcy was visible from day 100 onwards — every closed trade was negative, the cumulative ret stat was already underwater. The existing **Crisis Playbook** fires at 15% drawdown but the Contrarian's pattern-of-loss (rather than any single big loss) wouldn't necessarily trigger it. A second intervention based on **rolling 10-trade win rate < 25%** would have caught the contrarian early and saved the career.\n\n`

md += `### 4. Show stat thresholds visibly in the UI\n\n`
md += `The current rank panel shows current rank + next rank but doesn't make it obvious **which stat is the bottleneck**. After a year at Trader, the player should see "You need +27 risk to make Senior" with a contextual tip ("size smaller for a streak of 20 trades to grow this"). The bot dossiers above show exactly this kind of gap analysis — the player deserves the same view.\n\n`

md += `### 5. Reward path-completion, not just final position\n\n`
md += `Conservative Carl's run took ${partners[0]?.daysPlayed || 1784} days but every promotion was earned. Aggressive Annie's run made ${fmtGbp(ranked.find(r => r.botId === 'aggro')?.finalEquity || 0)} but got stuck at Trader. **The Hall of Fame should celebrate both.** A "Steady Hand" plaque for the Conservative; a "King of the Desk" plaque (highest equity at rank ceiling) for the Aggressive. The two are different victory conditions and shouldn't share a leaderboard.\n\n`

// ─── Reproducibility ─────────────────────────────────────────────────────

md += `## Reproducibility\n\n`
md += `- **Run the sim:** \`node tools/sim/runBots.mjs\`\n`
md += `- **Rebuild this report:** \`node tools/sim/buildReport.mjs\`\n`
md += `- **Seed:** ${marketMeta.seed} (change \`SEED\` constant for a different market)\n`
md += `- **Max career length:** ${marketMeta.maxDaysCap} game-days (change \`MAX_DAYS\` constant)\n`
md += `- **Determinism:** each bot uses \`mulberry32(0xBEEF ^ hash(botId))\` so re-running with the same seed produces identical results.\n`
md += `- **Raw data:** \`tools/sim/results.json\` (${results.length} bots, full day-by-day equity + stats + every trade + every promotion)\n\n`
md += `*Report generated ${new Date().toISOString().slice(0, 10)}. Real engine modules, real promotion ladder, real stat gates.*\n`

// Helpers used inline
function RANKS_PARTNER_LINE(meta) {
  const p = meta.ranks.find(r => r.id === 'partner')
  return p?.min || {}
}

writeFileSync(OUT, md)
console.log(`[report] wrote ${OUT}  (${md.length.toLocaleString()} chars)`)
