import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { fmtUSD } from '../utils/format.js'

const GRADE_SCORE = { A: 4, B: 3, C: 2, D: 1 }

const GRADE_STYLE = {
  A: { badge: 'bg-profit/20 text-profit',   bar: 'bg-profit',            label: 'text-profit' },
  B: { badge: 'bg-gold/20 text-gold',        bar: 'bg-yellow-500',        label: 'text-gold' },
  C: { badge: 'bg-text-secondary/10 text-text-secondary', bar: 'bg-text-secondary/40', label: 'text-text-secondary' },
  D: { badge: 'bg-loss/20 text-loss',        bar: 'bg-loss',              label: 'text-loss' },
}

function gradeInsight(avg) {
  if (avg >= 3.5) return 'Exceptional process. You\'re thinking like a professional.'
  if (avg >= 3.0) return 'Strong process. A few rough trades but consistently disciplined.'
  if (avg >= 2.5) return 'Developing process. Focus on thesis quality and rule adherence.'
  return 'Process needs work. Write more theses and respect your rules.'
}

export default function TradeGradePanel() {
  const { state } = useStore()
  const closed = state.closedTrades ?? []

  if (closed.length < 3) return null

  const graded = closed.filter(t => t.grade && GRADE_SCORE[t.grade])
  if (graded.length === 0) return null

  // Grade distribution
  const dist = { A: 0, B: 0, C: 0, D: 0 }
  let total = 0
  for (const t of graded) {
    dist[t.grade] = (dist[t.grade] || 0) + 1
    total += GRADE_SCORE[t.grade]
  }
  const avg = total / graded.length
  const maxCount = Math.max(...Object.values(dist), 1)

  // Last 5 graded trades (most recent first)
  const recent = [...graded].reverse().slice(0, 5)

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="card p-4 space-y-4"
    >
      {/* Header */}
      <div>
        <h3 className="text-h font-semibold">Trade Process Grades</h3>
        <p className="text-micro text-text-secondary mt-0.5">
          {graded.length} graded trade{graded.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Process Score */}
      <div className="space-y-1.5">
        <div className="flex justify-between items-baseline">
          <span className="text-micro text-text-secondary uppercase tracking-wider">Process Score</span>
          <span className="mono text-data text-gold">{avg.toFixed(1)} / 4.0</span>
        </div>
        <div className="stat-bar">
          <motion.div
            className="h-full bg-yellow-500"
            initial={{ width: 0 }}
            animate={{ width: `${(avg / 4) * 100}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Grade Distribution */}
      <div className="grid grid-cols-4 gap-2">
        {['A', 'B', 'C', 'D'].map(g => {
          const count = dist[g]
          const pct = maxCount > 0 ? (count / maxCount) * 100 : 0
          const style = GRADE_STYLE[g]
          return (
            <div key={g} className="flex flex-col items-center gap-1.5">
              <span className={`text-micro font-bold uppercase ${style.label}`}>{g}</span>
              <div className="stat-bar w-full" style={{ height: '6px' }}>
                <motion.div
                  className={`h-full ${style.bar}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.5, ease: 'easeOut', delay: 0.1 }}
                />
              </div>
              <span className="mono text-micro text-text-primary">{count}</span>
            </div>
          )
        })}
      </div>

      {/* Insight */}
      <p className="text-data text-text-secondary italic border-l-2 border-yellow-500/60 pl-3 leading-snug">
        {gradeInsight(avg)}
      </p>

      {/* Last 5 graded trades */}
      <div className="space-y-1.5">
        <p className="text-micro text-text-secondary uppercase tracking-wider">Recent Graded Trades</p>
        <div className="space-y-1">
          {recent.map((t, i) => {
            const style = GRADE_STYLE[t.grade]
            const pnl = t.pnl ?? 0
            const snippet = t.thesis?.trim().slice(0, 60)
            return (
              <div
                key={t.id ?? i}
                className="flex items-center gap-2 py-1.5 border-b border-border last:border-0"
              >
                {/* Grade badge */}
                <span className={`chip text-micro font-bold w-6 h-6 flex items-center justify-center rounded ${style.badge}`}>
                  {t.grade}
                </span>

                {/* Commodity + direction */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-data mono text-text-primary">{t.commodityId ?? t.commodity ?? '—'}</span>
                    <span className="text-micro text-text-secondary capitalize">{t.direction}</span>
                  </div>
                  {snippet && (
                    <p className="text-micro text-text-secondary truncate mt-0.5 opacity-70">
                      {snippet}{t.thesis.length > 60 ? '…' : ''}
                    </p>
                  )}
                </div>

                {/* P&L */}
                <span className={`mono text-data shrink-0 ${pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                  {fmtUSD(pnl, { sign: true, decimals: 0 })}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </motion.div>
  )
}
