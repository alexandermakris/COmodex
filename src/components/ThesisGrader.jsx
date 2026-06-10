import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'

export default function ThesisGrader({ prevPrices }) {
  const { state } = useStore()
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null

  const positions = state.positions || []
  const prices = state.prices || {}
  if (positions.length === 0 || !prevPrices) return null

  const grades = positions.map(p => {
    const prev = prevPrices[p.commodityId]
    const cur = prices[p.commodityId]
    if (!prev || !cur) return null
    const moved = cur - prev
    const pct = (moved / prev) * 100
    const correct = (p.direction === 'long' && moved > 0) || (p.direction === 'short' && moved < 0)
    const stars = Math.abs(pct) < 0.3 ? '~' : correct ? (Math.abs(pct) > 1.5 ? '★★' : '★') : '✗'
    return { commodityId: p.commodityId, direction: p.direction, pct, correct, stars }
  }).filter(Boolean)

  if (grades.length === 0) return null

  const correctCount = grades.filter(g => g.correct).length
  const summary = correctCount === grades.length
    ? 'All positions moved in your favour today.'
    : correctCount === 0
    ? 'The market moved against all your positions today.'
    : `${correctCount} of ${grades.length} positions moved in your favour.`

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="card p-4 space-y-3 mb-3"
    >
      <div className="flex items-start justify-between">
        <div className="text-micro uppercase tracking-wider text-text-secondary">Today's Thesis Check</div>
        <button onClick={() => setDismissed(true)} className="text-text-secondary hover:text-text-primary" aria-label="Dismiss">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
        </button>
      </div>
      <div className="text-data text-text-secondary">{summary}</div>
      <div className="space-y-2">
        {grades.map((g, i) => (
          <div key={i} className="flex items-center justify-between text-data">
            <span className="text-text-secondary">{g.commodityId} <span className="text-micro uppercase">{g.direction}</span></span>
            <div className="flex items-center gap-3">
              <span className="mono text-micro" style={{ color: g.pct >= 0 ? '#48BB78' : '#FC8181' }}>
                {g.pct >= 0 ? '+' : ''}{g.pct.toFixed(2)}%
              </span>
              <span style={{ color: g.correct ? '#C8A84B' : '#FC8181' }}>{g.stars}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="text-micro text-text-secondary italic border-t border-white/5 pt-2">
        Review your reasoning in the journal. One question: did today's brief support this position?
      </div>
    </motion.div>
  )
}
