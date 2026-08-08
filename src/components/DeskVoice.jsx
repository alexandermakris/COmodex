// DeskVoice.jsx — Daily one-liner from a desk NPC.
// Seeded and contextual — changes each day. Pure flavour text, no dispatch.

import React, { useMemo } from 'react'
import { useStore } from '../state/store.jsx'
import { mulberry32 } from '../engine/prng.js'

const NPCS = [
  {
    name: 'Elena Kovac',
    role: 'Risk Analyst',
    colour: '#63B3ED',
    lines: [
      'If you can\'t size it right, you can\'t hold it through the noise.',
      'The position limit is there for a reason. Don\'t test it.',
      'Correlation doesn\'t care about your thesis when everything sells off together.',
      'Every time someone says "this time is different", the drawdown is the same.',
      'Risk-off is not a prediction — it\'s an observation. Act on what you see.',
      'The tail you didn\'t model is the one that bites you.',
      'Your exposure is higher than you think. It always is.',
      'Volatility is cheap right now. That\'s when you want to buy it, not when you need it.',
    ],
  },
  {
    name: 'James Okonkwo',
    role: 'Macro Trader',
    colour: '#EEB765',
    lines: [
      'The Fed is the only counterparty that never runs out of balance sheet.',
      'Geopolitics doesn\'t move markets until it does. Then it moves them all at once.',
      'Rates are the gravity of this system. Everything else just orbits.',
      'Supply constraints from two continents converging at the same moment — this isn\'t noise.',
      'The macro trade works until it stops working. Your job is to know when to exit.',
      'Dollar strength is just a symptom. Find the disease.',
      'Every emerging market crisis looks isolated until the contagion is obvious to everyone.',
      'The carry trade unwinds faster than it was put on. Remember that.',
    ],
  },
  {
    name: 'Marcus Webb',
    role: 'Desk Senior',
    colour: '#FC8181',
    lines: [
      'I\'ve seen three juniors blow up on that exact setup. Make it four if you want.',
      'The market doesn\'t owe you a second chance at entry.',
      'You\'re overthinking it. The trend is the trade.',
      'When I was at your level, I didn\'t ask questions. I took the risk and learned.',
      'Clean P&L comes from boring discipline. Exciting trades are usually expensive.',
      'If your stop is at your max loss, you don\'t have a stop — you have a prayer.',
      'Position sizing is the only edge that doesn\'t decay. Everything else does.',
      'Three months of good returns don\'t make you good. Ten years of flat drawdowns do.',
    ],
  },
  {
    name: 'Priya Nair',
    role: 'Quant',
    colour: '#68D391',
    lines: [
      'The signal-to-noise ratio in this market is approximately 0.3. You\'re welcome.',
      'Backtests are fiction. Forward tests are where the fiction meets reality.',
      'Your Sharpe is 0.8 on a good day. Don\'t mistake that for edge.',
      'I ran the correlation matrix. Your "uncorrelated" positions share three factors.',
      'Momentum persists for about 6 months, then mean-reverts hard. Know where you are in that cycle.',
      'The model says overweight. The model also hasn\'t seen a supply shock since 2021.',
      'Statistically, your last five wins are indistinguishable from luck. Adjust your confidence interval.',
      'If your entry rule can\'t be expressed as a function, it\'s not a rule — it\'s a feeling.',
    ],
  },
]

export default function DeskVoice() {
  const { state } = useStore()

  const { npc, line } = useMemo(() => {
    const rng = mulberry32((state.seed || 12345) + (state.dayIndex || 0) * 71 + 999)
    const npcIdx = Math.floor(rng() * 4)
    const lineIdx = Math.floor(rng() * 8)
    const selectedNpc = NPCS[npcIdx]
    return {
      npc: selectedNpc,
      line: selectedNpc.lines[lineIdx],
    }
  }, [state.seed, state.dayIndex])

  return (
    <div className="border border-border rounded-md px-3 py-2.5 space-y-1">
      <div className="text-micro text-text-secondary uppercase tracking-wider">
        overheard on the desk
      </div>
      <div className="flex items-baseline gap-1.5 flex-wrap">
        <span
          className="text-micro font-bold"
          style={{ color: npc.colour }}
        >
          {npc.name}
        </span>
        <span className="text-micro text-text-secondary">·</span>
        <span className="text-micro text-text-secondary">{npc.role}</span>
      </div>
      <p className="text-data text-text-secondary italic leading-snug">
        &ldquo;{line}&rdquo;
      </p>
    </div>
  )
}
