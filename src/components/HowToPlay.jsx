// Route: 'howtoplay'
// Add to App.jsx: {route === 'howtoplay' && <HowToPlay />}
// Add to BottomNav MORE_ITEMS: { key: 'howtoplay', icon: '📖', label: 'How to Play' }
// Add to TopBar nav: { key: 'howtoplay', label: 'How to Play' }

import React, { useState } from 'react'

const SECTIONS = [
  {
    id: 'loop',
    title: 'The Daily Loop',
    content: [
      { heading: 'How each day works', body: 'Every day follows the same sequence: Weekly Report (Mondays) → Morning Brief → Situation Card → Event (if one fires) → Trading Phase → End of Day. You advance through each phase by reading and acting. The game auto-saves at end of day.' },
      { heading: 'The Morning Brief', body: 'The brief summarises 6 key market variables: OPEC compliance, EIA inventory data, real interest rates, global PMI, Black Sea disruption, and natural gas storage. Use "Break it down" to get plain-English explanations. Use "Expert positioning bias" to see how a pro might read the data.' },
      { heading: 'Events', body: 'Scheduled events (OPEC meetings, EIA reports, Fed decisions) fire on specific days and can move prices significantly. Check the Catalyst Calendar to see what\'s coming. Position before events with a clear thesis — don\'t react after the fact.' },
      { heading: 'End of Day', body: 'After trading closes, the day advances. Prices update based on market variables. Your open positions gain or lose value. The thesis grader checks whether the market moved in your favour.' },
    ]
  },
  {
    id: 'markets',
    title: 'Market Variables',
    content: [
      { heading: 'OPEC Compliance (%)', body: 'How closely OPEC+ members are sticking to their agreed production cuts. Above 85% = tight supply = bullish crude. Below 78% = members cheating = bearish. This is the single most important variable for oil traders.' },
      { heading: 'EIA Inventory Change (mb)', body: 'Weekly change in U.S. crude oil inventories in millions of barrels. Negative = inventories drawing = bullish (demand exceeding supply). Positive = inventories building = bearish. The surprise vs. consensus matters more than the absolute number.' },
      { heading: 'Real Interest Rate (%)', body: 'Nominal interest rate minus inflation. The most important variable for gold. Negative real rates = holding gold has no opportunity cost = bullish gold. Positive real rates = bonds compete with gold = bearish gold.' },
      { heading: 'Global PMI', body: 'Purchasing Managers\' Index — survey of factory managers on new orders and output. Above 50 = manufacturing expanding = bullish copper and industrial metals. Below 50 = contracting = bearish. China\'s PMI matters most for metals.' },
      { heading: 'Black Sea Disruption (%)', body: 'Index of geopolitical disruption to Black Sea grain export routes. Higher = more supply disruption = bullish wheat. Spikes are often short-lived — geopolitical risk premiums fade once the acute threat passes.' },
      { heading: 'Natural Gas Storage (% of norm)', body: 'How full gas storage facilities are relative to the 5-year seasonal average. Below 85% = tight supply = bullish. Above 115% = well-supplied = bearish. Highly seasonal — winter demand matters most.' },
    ]
  },
  {
    id: 'trading',
    title: 'Trading Basics',
    content: [
      { heading: 'Long vs. Short', body: 'Going long means you profit if the price rises. Going short means you profit if the price falls. In commodity markets, both are equally valid — the key is whether your thesis supports the direction.' },
      { heading: 'Stop-loss', body: 'A price level at which your position automatically closes to limit losses. Without a stop-loss, a losing position can wipe out your entire book. Set one on every trade before the market opens.' },
      { heading: 'Position sizing', body: 'How much of your book you put into a single trade. Professional commodity traders typically risk 1–2% of their book per trade (i.e., their stop-loss distance × size = 1–2% of equity). The position sizing calculator in the trade modal shows your risk.' },
      { heading: 'Spreads', body: 'The difference between the buy price (ask) and sell price (bid). You pay the spread every time you trade. Wide spreads in illiquid markets mean your trade needs to move further before you profit.' },
      { heading: 'Thesis', body: 'Before every trade, write one sentence explaining why you are entering. "Crude long because OPEC compliance hit 88% and EIA showed a 3mb draw." If you can\'t write it, don\'t trade it. The discipline of articulation is the edge.' },
    ]
  },
  {
    id: 'rank',
    title: 'Rank & Career',
    content: [
      { heading: 'Rank progression', body: 'You start as an Analyst in London and progress through Junior (Geneva), Trader (Singapore), Senior (Dubai), and VP (Houston). Promotion requires improving your Return, Risk, Decision, and Knowledge stats. Check Objectives to see exactly what\'s needed.' },
      { heading: 'Stats explained', body: 'Return: P&L performance. Risk: discipline with stop-losses and position sizing. Decision: thesis quality and trade selection. Knowledge: briefing comprehension, quiz scores, dossier reading. All four must be above threshold for promotion.' },
      { heading: 'The MD', body: 'Your Managing Director reviews your performance weekly. Their tone changes based on your stats. If they\'re concerned, check which stat is lagging. The MD conversation history is in your MD panel.' },
      { heading: 'Weekly Focus', body: 'Pick one area to develop each week. Deliberate practice beats open-ended trading. If your Knowledge stat is weak, focus on Macro Reading for a week. Read every brief carefully, answer quizzes, use the Intel Dashboard daily.' },
    ]
  },
]

export default function HowToPlay() {
  const [activeSection, setActiveSection] = useState('loop')
  const section = SECTIONS.find(s => s.id === activeSection)

  return (
    <div className="p-4 max-w-3xl mx-auto space-y-6">
      <div>
        <div className="text-text-secondary text-micro uppercase tracking-wider">Reference</div>
        <div className="text-h font-semibold mt-1">How to Play</div>
        <div className="text-data text-text-secondary mt-1">A reference guide you can return to at any time. Not a tutorial — the real explanation.</div>
      </div>

      {/* Section tabs */}
      <div className="flex flex-wrap gap-2">
        {SECTIONS.map(s => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            className={`btn text-data ${activeSection === s.id ? 'border-gold text-gold' : ''}`}
          >
            {s.title}
          </button>
        ))}
      </div>

      {/* Content */}
      {section && (
        <div className="space-y-4">
          {section.content.map((item, i) => (
            <div key={i} className="card p-5 space-y-2">
              <div className="text-data font-semibold text-gold">{item.heading}</div>
              <div className="text-data text-text-secondary leading-relaxed">{item.body}</div>
            </div>
          ))}
        </div>
      )}

      <div className="card p-4 bg-bg-secondary">
        <div className="text-micro uppercase tracking-wider text-text-secondary mb-2">A note on realism</div>
        <p className="text-data text-text-secondary leading-relaxed">
          COmodex simplifies real commodity markets to make the core concepts learnable.
          Real markets are more complex, less predictable, and involve far more factors.
          The goal is to build intuition for how supply, demand, macro variables, and positioning
          interact — not to simulate every nuance of physical commodity trading.
        </p>
      </div>
    </div>
  )
}
