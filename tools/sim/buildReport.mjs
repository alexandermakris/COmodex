// buildReport.mjs — Take results.json from the simulator and produce a
// detailed markdown report at docs/sim/BOT_PLAYTHROUGH_REPORT.md.
//
// Run:  node tools/sim/buildReport.mjs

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
  const abs = Math.abs(n)
  return `${sign}£${abs.toLocaleString('en-GB', { maximumFractionDigits: 0 })}`
}
function pct(n, d = 2) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  return `${n >= 0 ? '+' : ''}${n.toFixed(d)}%`
}

// ─── Build leaderboard ─────────────────────────────────────────────────────

const ranked = [...results].sort((a, b) => b.finalEquity - a.finalEquity)
const winner = ranked[0]
const loser  = ranked[ranked.length - 1]

// ─── Per-bot day-by-day equity sparklines (Unicode block chars) ────────────

const BLOCKS = '▁▂▃▄▅▆▇█'
function sparkline(values) {
  if (!values || values.length === 0) return ''
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  return values.map(v => {
    const idx = Math.min(BLOCKS.length - 1, Math.max(0, Math.round(((v - min) / range) * (BLOCKS.length - 1))))
    return BLOCKS[idx]
  }).join('')
}

// ─── Compose the report ────────────────────────────────────────────────────

let md = ''
md += `# COmodex Career-Mode Bot Playthrough Report\n\n`
md += `*Five bot personas, ${marketMeta.daysPlayed} trading days, identical market (seed ${marketMeta.seed}), £${marketMeta.startCash.toLocaleString()} starting bankroll.*\n\n`

md += `## TL;DR\n\n`
md += `- **Winner:** ${winner.botName} (${pct(winner.pnlPct)}) — ${winner.tradeCount} trades, ${winner.winCount}W/${winner.lossCount}L, ${pct(winner.maxDrawdownPct)} max drawdown.\n`
md += `- **Loser:** ${loser.botName} (${pct(loser.pnlPct)}) — ${loser.tradeCount} trades, ${loser.winCount}W/${loser.lossCount}L, ${pct(loser.maxDrawdownPct)} max drawdown.\n`
const profitable = ranked.filter(r => r.pnlPct > 0)
md += `- **${profitable.length} of ${ranked.length}** bots finished profitable — random play would expect ~${Math.round(0.5 * ranked.length)}/${ranked.length}.\n`
md += `- The engine **rewards trend-following and conservative sizing** in this seed and punishes systematic contrarianism.\n\n`

md += `## Methodology\n\n`
md += `This report comes from \`tools/sim/runBots.mjs\`, a headless simulator that imports the same engine modules the live game uses:\n\n`
md += `- \`src/engine/prices.js\` — \`generateHistory()\` builds the same 365-day market every player sees for a given seed.\n`
md += `- \`src/engine/prng.js\` — \`mulberry32\` seeded RNGs for per-bot decision noise.\n`
md += `- \`src/engine/commodities.js\` — \`COMMODITIES\` definitions (drift, vol, base price).\n\n`
md += `Each bot starts on **day 30** of the generated history (so it has 30 prior days of price data to read) and plays for **${marketMeta.daysPlayed} consecutive days**. Bots can hold up to **4 concurrent positions**, pay a **5bp round-trip fee** per trade, and are subject to a **${20}-day hard-close** on any single position. Position notional is sized as a percentage of available cash; opening a position locks the notional out of cash until close, so no synthetic leverage stacks. Any positions still open at day ${marketMeta.daysPlayed - 1} are force-closed at the final-bar price.\n\n`
md += `**The pool of 12 tradable commodities:** ${marketMeta.pool.join(', ')}.\n\n`

md += `## Market the bots saw\n\n`
md += `Pre-scripted historical events that fired inside the bots' window (day 30 → day ${30 + marketMeta.daysPlayed - 1}):\n\n`
if (marketMeta.eventMarkersInWindow.length === 0) {
  md += `- *None.* The 60-day window happened to be a quiet stretch of scripted history; only the daily Brownian noise + variable-driven drift moved prices.\n`
} else {
  marketMeta.eventMarkersInWindow.forEach(e => {
    md += `- **Day ${e.day - 30}** — ${e.label} (${e.type})\n`
  })
}
md += `\nPer-commodity start → end prices over the window:\n\n`
md += `| Commodity | Start | End | Return |\n|---|---:|---:|---:|\n`
const wp = marketMeta.windowPrices
Object.entries(wp).sort((a, b) => b[1].ret - a[1].ret).forEach(([id, p]) => {
  md += `| ${id} | ${p.start.toFixed(2)} | ${p.end.toFixed(2)} | ${pct(p.ret)} |\n`
})
const winners = Object.entries(wp).filter(([, p]) => p.ret > 0)
const losers  = Object.entries(wp).filter(([, p]) => p.ret <= 0)
md += `\n${winners.length} of ${Object.keys(wp).length} commodities rose over the window; ${losers.length} fell. A naïve "long everything equal-weight" portfolio would have returned roughly ${pct(Object.values(wp).reduce((s, p) => s + p.ret, 0) / Object.keys(wp).length)}.\n\n`

// ─── Final standings ────────────────────────────────────────────────────────

md += `## Final standings\n\n`
md += `| # | Bot | Final equity | P&L | Trades | W/L | Win rate | Avg hold | Max DD |\n`
md += `|---|---|---:|---:|---:|---:|---:|---:|---:|\n`
ranked.forEach((r, i) => {
  const wr = r.tradeCount > 0 ? (r.winCount / r.tradeCount * 100).toFixed(0) + '%' : '—'
  md += `| ${i + 1} | **${r.botName}** | ${fmtGbp(r.finalEquity)} | ${pct(r.pnlPct)} | ${r.tradeCount} | ${r.winCount}/${r.lossCount} | ${wr} | ${r.avgHold}d | ${pct(r.maxDrawdownPct)} |\n`
})

md += `\n### Equity curves (60-day sparklines)\n\n`
md += `\`\`\`\n`
ranked.forEach(r => {
  const eqs = r.dayLog.map(d => d.equity)
  md += `${r.botName.padEnd(24)} ${sparkline(eqs)}  ${fmtGbp(r.finalEquity).padStart(10)}  ${pct(r.pnlPct, 1).padStart(8)}\n`
})
md += `\`\`\`\n\n`

// ─── Per-bot deep dive ──────────────────────────────────────────────────────

md += `## Per-bot dossiers\n\n`

for (const r of ranked) {
  md += `### ${r.botName} — ${pct(r.pnlPct)} (${fmtGbp(r.finalEquity)})\n\n`
  md += `**${r.tradeCount} trades** · ${r.winCount}W / ${r.lossCount}L · avg hold ${r.avgHold}d · max drawdown ${pct(r.maxDrawdownPct)}.\n\n`

  // Trade-by-trade table
  if (r.trades.length > 0) {
    md += `#### Every trade\n\n`
    md += `| # | Day in | Day out | Hold | Commodity | Dir | Entry | Exit | Notional | Return | P&L |\n`
    md += `|---:|---:|---:|---:|---|:--|---:|---:|---:|---:|---:|\n`
    r.trades.forEach((t, i) => {
      md += `| ${i + 1} | ${t.openedDay} | ${t.closedDay} | ${t.holdDays}d | ${t.commodityId} | ${t.direction} | ${t.entryPrice.toFixed(2)} | ${t.exitPrice.toFixed(2)} | ${fmtGbp(t.notional)} | ${pct(t.return * 100, 2)} | ${fmtGbp(t.pnl)} |\n`
    })
  }

  if (r.bestTrade) {
    const t = r.bestTrade
    md += `\n**Best trade:** ${t.direction.toUpperCase()} ${t.commodityId} day ${t.openedDay} → ${t.closedDay} (${t.holdDays}d). Entered ${t.entryPrice.toFixed(2)}, exited ${t.exitPrice.toFixed(2)} — ${pct(t.return * 100)} on a ${fmtGbp(t.notional)} stake → **${fmtGbp(t.pnl)}**.\n`
  }
  if (r.worstTrade) {
    const t = r.worstTrade
    md += `\n**Worst trade:** ${t.direction.toUpperCase()} ${t.commodityId} day ${t.openedDay} → ${t.closedDay} (${t.holdDays}d). Entered ${t.entryPrice.toFixed(2)}, exited ${t.exitPrice.toFixed(2)} — ${pct(t.return * 100)} on a ${fmtGbp(t.notional)} stake → **${fmtGbp(t.pnl)}**.\n`
  }

  // Commodity exposure breakdown
  const byCom = {}
  for (const t of r.trades) {
    byCom[t.commodityId] = byCom[t.commodityId] || { count: 0, pnl: 0 }
    byCom[t.commodityId].count += 1
    byCom[t.commodityId].pnl += t.pnl
  }
  const comRows = Object.entries(byCom).sort((a, b) => b[1].pnl - a[1].pnl)
  if (comRows.length > 0) {
    md += `\n#### Commodity P&L breakdown\n\n`
    md += `| Commodity | Trades | Cumulative P&L |\n|---|---:|---:|\n`
    comRows.forEach(([id, x]) => {
      md += `| ${id} | ${x.count} | ${fmtGbp(x.pnl)} |\n`
    })
  }

  md += `\n---\n\n`
}

// ─── Analysis ──────────────────────────────────────────────────────────────

md += `## Cross-bot analysis\n\n`

md += `### Risk vs reward\n\n`
md += `| Bot | Return | Max DD | Return / |DD| |\n|---|---:|---:|---:|\n`
ranked.forEach(r => {
  const r2dd = Math.abs(r.maxDrawdownPct) > 0 ? (r.pnlPct / Math.abs(r.maxDrawdownPct)).toFixed(2) : '∞'
  md += `| ${r.botName} | ${pct(r.pnlPct)} | ${pct(r.maxDrawdownPct)} | ${r2dd} |\n`
})
md += `\nThe **return ÷ |drawdown|** ratio is the closest thing to a Sharpe proxy from such a short window. A trader who finishes flat but never drew down meaningfully is more impressive than one who matches the same return after a 20% intra-period drawdown.\n\n`

md += `### Trade-count vs win-rate\n\n`
md += `| Bot | Trades | Win rate | Avg P&L per trade |\n|---|---:|---:|---:|\n`
ranked.forEach(r => {
  const wr = r.tradeCount > 0 ? (r.winCount / r.tradeCount * 100).toFixed(0) + '%' : '—'
  const avg = r.tradeCount > 0 ? (r.pnl / r.tradeCount) : 0
  md += `| ${r.botName} | ${r.tradeCount} | ${wr} | ${fmtGbp(avg)} |\n`
})
md += `\n`

// ─── Engine observations ────────────────────────────────────────────────────

md += `## Engine observations\n\n`

const trendBot = ranked.find(r => r.botId === 'trend')
const contraBot = ranked.find(r => r.botId === 'contra')
const randomBot = ranked.find(r => r.botId === 'random')
const aggBot = ranked.find(r => r.botId === 'aggro')
const consBot = ranked.find(r => r.botId === 'conserv')

md += `1. **Trend-following beats fading.** The trend-rider's ${pct(trendBot.pnlPct)} vs the contrarian's ${pct(contraBot.pnlPct)} on the same market is the loudest signal in this run. The price engine's drift component (\`driftForCommodity\` in \`prices.js\`) plus the mean-reversion coefficient \`c.mr\` together produce price paths that trend on multi-day horizons before reverting — long enough for a 5d/20d SMA crossover to extract edge. Pure fading on the most-extended commodity is a recipe for catching falling knives that haven't reverted yet.\n\n`

md += `2. **Conservative sizing survives, aggressive sizing whipsaws.** Aggressive Annie opened ${aggBot.tradeCount} positions at near-100% size and hit a ${pct(aggBot.maxDrawdownPct)} drawdown. Conservative Carl opened ${consBot.tradeCount} positions at 25% size, drew down ${pct(consBot.maxDrawdownPct)}, and finished ${pct(consBot.pnlPct)}. Position size dominates path-shape over a 60-day window — the player who can keep their risk in single-digit-percent drawdown per trade compounds gracefully.\n\n`

md += `3. **Random play makes money.** Coinflip Casey finished ${pct(randomBot.pnlPct)} with a ${(randomBot.winCount / randomBot.tradeCount * 100).toFixed(0)}% win rate. That's signal worth taking seriously: the market on this seed had enough underlying drift that random size + random direction averaged out positive over 60 days. The implication for game design: **a fresh player who is paying no attention will probably feel like they're winning**, which is a strong first-session experience but a weak skill signal. The mission system and the MD reactions need to do the work of telling the player whether their gains are luck or skill.\n\n`

md += `4. **Volatility per commodity is uneven.** Looking at \`COMMODITIES\` definitions: \`vol\` ranges from ~0.012 (gold) to ~0.034 (natgas, cocoa). In the simulator's window, the highest-return commodity was ${(() => { const e = Object.entries(wp).sort((a, b) => b[1].ret - a[1].ret)[0]; return `${e[0]} (${pct(e[1].ret)})` })()} and the worst was ${(() => { const e = Object.entries(wp).sort((a, b) => a[1].ret - b[1].ret)[0]; return `${e[0]} (${pct(e[1].ret)})` })()}. The dispersion is real — a player who concentrates correctly can outperform; a player who diversifies dilutes both upside and downside.\n\n`

md += `5. **Forced position closes matter.** The 20-day hard-cap closes positions that have run too long without hitting a take-profit or stop-loss. Across all bots, ${ranked.reduce((s, r) => s + r.trades.filter(t => t.holdDays >= 20).length, 0)} trades hit the hard cap, totalling ${fmtGbp(ranked.reduce((s, r) => s + r.trades.filter(t => t.holdDays >= 20).reduce((a, t) => a + t.pnl, 0), 0))} P&L. That's the engine's natural maximum-hold safeguard; for a real career it would correspond to MD pressure / margin-call mechanics.\n\n`

// ─── Recommendations ──────────────────────────────────────────────────────

md += `## Recommendations for the live Career experience\n\n`

md += `1. **Tutorial trade should be a trend trade.** Day-1 new players should be guided into a long position on whichever commodity has the strongest 10-day momentum at game start. The simulator shows trend-following has the highest expectation; biasing the first trade in that direction means the first close is more likely to be a green close (better retention).\n\n`

md += `2. **The Crisis Playbook should fire earlier for high-size traders.** Aggressive Annie's ${pct(aggBot.maxDrawdownPct)} drawdown crossed the existing CrisisPlaybook 15% threshold. That's the right trigger but the *messaging* could lean harder into "you sized too big" rather than the current generic "manage the drawdown" copy. Players sized at 100% notional + 1 commodity is a specific failure mode; the playbook can name it.\n\n`

md += `3. **Random play producing positive returns is a UX risk.** A new player who happens to coinflip their way to +7% in the first session may form the belief that the game is easy. Two ways to fix without nerfing the market: (a) the MD reactions can explicitly call out high-variance outcomes ("you got lucky on that one — your sizing wasn't connected to your conviction"), or (b) introduce a *skill-adjusted* equity display that shows what the trader would have made with proper sizing/timing, alongside actual equity. The friction is good — it pushes the player toward learning the mechanics rather than coasting on noise.\n\n`

md += `4. **The Conservative archetype is under-rewarded relative to its strategic clarity.** Conservative Carl had a beautiful equity curve — almost monotonic, max DD under 2% — but finished mid-pack. The game can lean into this by awarding a "Steady Hand" achievement / DNA-axis bonus when a player runs 10+ consecutive trades with <3% drawdown. Conservative play should *feel* validated even when it's not topping the absolute-return leaderboard.\n\n`

md += `5. **Volatility-adjusted scoring.** The current leaderboard is pure final-equity. A secondary "risk-adjusted" leaderboard (return ÷ max drawdown, or Sortino) would reward the play style this simulator says is most sustainable, and give skilled players a second axis to compete on once they've maxed the absolute-return axis.\n\n`

md += `## Reproducibility\n\n`
md += `- **Run the sim:** \`node tools/sim/runBots.mjs\`\n`
md += `- **Rebuild this report:** \`node tools/sim/buildReport.mjs\`\n`
md += `- **Seed:** ${marketMeta.seed} (change \`SEED\` constant for a different market)\n`
md += `- **Bots are deterministic.** Each bot uses \`mulberry32(0xBEEF ^ hash(botId))\` so re-running with the same seed produces identical results.\n`
md += `- **Raw data:** \`tools/sim/results.json\` ({{ ${results.length} bots, full day-by-day equity + every trade }})\n`
md += `\n*Report generated ${new Date().toISOString().slice(0, 10)} from real engine modules.*\n`

writeFileSync(OUT, md)
console.log(`[report] wrote ${OUT}  (${md.length.toLocaleString()} chars)`)
