import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { fmtUSD, fmtPct } from '../utils/format.js'

const GRADE_SCORE = { A: 4, B: 3, C: 2, D: 1 }
const GRADE_STYLE = {
  A: 'bg-profit/20 text-profit',
  B: 'bg-gold/20 text-gold',
  C: 'bg-text-secondary/10 text-text-secondary',
  D: 'bg-loss/20 text-loss',
}

function mdLine(dayPnl) {
  if (dayPnl > 5000)  return 'Strong day. Keep that process going.'
  if (dayPnl > 1000)  return 'Solid session. Come back sharp tomorrow.'
  if (dayPnl > 0)     return 'Small positive. Clean enough.'
  if (dayPnl > -1000) return 'Flat day. Regroup and focus for tomorrow.'
  if (dayPnl > -5000) return 'Difficult day. Review what went wrong — don\'t repeat it.'
  return 'Rough session. Step back, breathe, and rebuild tomorrow.'
}

function careerTip(path) {
  if (path === 'pod')   return 'Pod trader tip: depth beats breadth.'
  if (path === 'macro') return 'Macro tip: the regime drives everything.'
  return 'Stay disciplined. The process is the edge.'
}

function avgGrade(trades) {
  const graded = trades.filter(t => t.grade && GRADE_SCORE[t.grade])
  if (graded.length === 0) return null
  const avg = graded.reduce((s, t) => s + GRADE_SCORE[t.grade], 0) / graded.length
  return avg
}

function letterGrade(score) {
  if (score >= 3.5) return 'A'
  if (score >= 2.5) return 'B'
  if (score >= 1.5) return 'C'
  return 'D'
}

export default function SessionDebrief({ dayPnl, sessionTrades = [] }) {
  const { state } = useStore()

  if (dayPnl === undefined || dayPnl === null) return null

  const { dayIndex, careerPath, calendar, stats } = state

  // Best / worst trade
  const sorted = [...sessionTrades].sort((a, b) => (b.pnl ?? 0) - (a.pnl ?? 0))
  const best  = sorted[0] ?? null
  const worst = sorted[sorted.length - 1] ?? null
  const hasTrades = sessionTrades.length > 0

  // Avg grade for today
  const gradeAvg  = hasTrades ? avgGrade(sessionTrades) : null
  const gradeLetter = gradeAvg !== null ? letterGrade(gradeAvg) : null

  const positive = dayPnl >= 0
  const dateLabel = calendar?.label ?? `Day ${dayIndex}`

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="card p-4 space-y-4 border border-border"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-micro text-text-secondary uppercase tracking-[0.2em]">Session Close</p>
          <h3 className="text-h font-semibold mt-0.5">
            Day {dayIndex} —{' '}
            <span className="text-text-secondary font-normal">{dateLabel}</span>
          </h3>
        </div>
        <div className={`mono text-cinema font-bold leading-none ${positive ? 'text-profit' : 'text-loss'}`}>
          {fmtUSD(dayPnl, { sign: true, decimals: 0 })}
        </div>
      </div>

      {/* Trade chips row */}
      {hasTrades && (
        <div className="flex flex-wrap gap-2">
          {best && (
            <div className="chip flex items-center gap-1.5 bg-profit/10 border border-profit/20 rounded px-2 py-1">
              <span className="text-micro text-text-secondary">Best</span>
              <span className="mono text-micro text-text-primary font-medium">
                {best.commodityId ?? best.commodity ?? '—'}
              </span>
              <span className="mono text-micro text-profit">
                {fmtUSD(best.pnl ?? 0, { sign: true, decimals: 0 })}
              </span>
            </div>
          )}
          {worst && worst !== best && (
            <div className="chip flex items-center gap-1.5 bg-loss/10 border border-loss/20 rounded px-2 py-1">
              <span className="text-micro text-text-secondary">Worst</span>
              <span className="mono text-micro text-text-primary font-medium">
                {worst.commodityId ?? worst.commodity ?? '—'}
              </span>
              <span className={`mono text-micro ${(worst.pnl ?? 0) >= 0 ? 'text-profit' : 'text-loss'}`}>
                {fmtUSD(worst.pnl ?? 0, { sign: true, decimals: 0 })}
              </span>
            </div>
          )}
          {gradeLetter && (
            <div className={`chip flex items-center gap-1.5 rounded px-2 py-1 ${GRADE_STYLE[gradeLetter]}`}>
              <span className="text-micro">Process</span>
              <span className="mono text-micro font-bold">{gradeLetter}</span>
              <span className="text-micro opacity-70">({gradeAvg.toFixed(1)})</span>
            </div>
          )}
        </div>
      )}

      {/* MD Quote */}
      <div className="border-l-2 border-yellow-500/70 pl-3">
        <p className="text-data text-text-secondary italic leading-snug">
          "{mdLine(dayPnl)}"
        </p>
      </div>

      {/* Career tip + wordmark row */}
      <div className="flex items-end justify-between gap-2 pt-1">
        <p className="text-micro text-text-secondary opacity-70">
          {careerTip(careerPath ?? 'general')}
        </p>
        <span className="text-micro text-gold mono font-semibold tracking-widest opacity-60 shrink-0">
          CommodEx
        </span>
      </div>
    </motion.div>
  )
}
