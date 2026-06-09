import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'

const REGIME_INFO = {
  bull: {
    label: 'Bull Market',
    colour: '#1F7A43',
    description: 'Prices are trending upward across most commodities. Risk appetite is high.',
    positioning: 'Longs perform better than shorts. Consider holding winners longer than usual. Reduce hedge positions.',
    watch: 'Watch for overextension — sharp corrections happen even in bull markets. Keep stop-losses in place.'
  },
  bear: {
    label: 'Bear Market',
    colour: '#BE3A2B',
    description: 'Prices are in a sustained downtrend. Demand concerns or supply gluts dominate.',
    positioning: 'Short bias makes sense, but bear market rallies are sharp and painful. Size down.',
    watch: 'Safe-haven assets (gold) often outperform. Energy may still rally on supply shocks even in a broad bear.'
  },
  high_vol: {
    label: 'High Volatility Regime',
    colour: '#F6AD55',
    description: 'Daily price swings are unusually large. News events have outsized market impact.',
    positioning: 'Reduce position sizes. Widen stop-losses. Avoid chasing moves — entries need more patience.',
    watch: 'Options premiums are elevated. Breakouts fail more often. Risk management is critical.'
  },
  low_vol: {
    label: 'Low Volatility Regime',
    colour: '#4299E1',
    description: 'Markets are calm. Prices move in tight ranges with little daily variation.',
    positioning: 'Range-trading strategies work well. Trend-following underperforms. Look for breakout setups.',
    watch: 'Low volatility often precedes a major move. Don\'t get complacent — the calm doesn\'t last forever.'
  },
  range: {
    label: 'Range-Bound Market',
    colour: '#9F7AEA',
    description: 'Prices oscillate between support and resistance without a clear trend.',
    positioning: 'Buy near support, sell near resistance. Avoid holding positions for too long.',
    watch: 'A breakout from the range will be significant. Position for the breakout once the range narrows.'
  }
}

export default function RegimeOnboardingCard({ regimeId, onDismiss }) {
  const info = REGIME_INFO[regimeId] || REGIME_INFO['range']
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="card p-5 border-l-4 space-y-3 mb-4"
      style={{ borderColor: info.colour }}
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="text-micro uppercase tracking-wider" style={{ color: info.colour }}>New Market Regime</div>
          <div className="text-h font-semibold mt-0.5">{info.label}</div>
        </div>
        <button onClick={onDismiss} className="text-micro text-text-secondary hover:text-text-primary">Got it ✕</button>
      </div>
      <div className="space-y-2 text-data text-text-secondary">
        <p>{info.description}</p>
        <div className="p-2 bg-bg-secondary rounded">
          <span className="font-semibold text-text-primary">Positioning: </span>{info.positioning}
        </div>
        <div>
          <span className="font-semibold text-text-primary">Watch for: </span>{info.watch}
        </div>
      </div>
    </motion.div>
  )
}
