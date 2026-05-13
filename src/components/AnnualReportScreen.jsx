// AnnualReportScreen.jsx — Full-screen "Year in Review" shown when state.annualReport !== null.
// Dispatches DISMISS_ANNUAL_REPORT when the player continues.

import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { fmtUSD, fmtPct, pnlColour } from '../utils/format.js'
import { COMMODITIES } from '../engine/commodities.js'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function closingQuote(totalReturn) {
  if (totalReturn > 0.3) return 'A year that will be remembered on the desk.'
  if (totalReturn > 0)   return 'Another year in the markets. The work continues.'
  return 'The hardest lessons are the ones that last.'
}

function careerPathLabel(path) {
  if (!path) return null
  const map = { pod: 'Pod Trader', macro: 'Macro', general: 'General' }
  return map[path.toLowerCase()] ?? path
}

function promotionLabel(p) {
  if (!p) return null
  return p.charAt(0).toUpperCase() + p.slice(1)
}

// ─── Grade bar chart ──────────────────────────────────────────────────────────

function GradeBar({ label, count, max, colour }) {
  const pct = max > 0 ? (count / max) * 100 : 0
  return (
    <div className="flex flex-col items-center gap-1 flex-1">
      <span className="text-micro text-text-secondary mono">{count}</span>
      <div className="w-full bg-bg-secondary rounded-full overflow-hidden" style={{ height: 48 }}>
        <div
          className="w-full rounded-full transition-all"
          style={{ height: `${pct}%`, backgroundColor: colour, marginTop: `${100 - pct}%` }}
        />
      </div>
      <span className="text-micro font-semibold mono" style={{ color: colour }}>{label}</span>
    </div>
  )
}

// ─── Stat cell ────────────────────────────────────────────────────────────────

function StatCell({ label, value, valueClass = '' }) {
  return (
    <div className="bg-bg-secondary border border-border rounded-xl p-4 text-center space-y-1">
      <div className="text-micro text-text-secondary uppercase tracking-widest">{label}</div>
      <div className={`mono font-bold ${valueClass}`} style={{ fontSize: 28 }}>{value}</div>
    </div>
  )
}

// ─── Trade card ───────────────────────────────────────────────────────────────

function TradeCard({ label, trade, accent }) {
  if (!trade) return null
  const c = COMMODITIES[trade.commodity]
  const name = c ? c.name : trade.commodity
  const dirLabel = trade.direction === 'long' ? 'LONG' : 'SHORT'
  return (
    <div
      className="flex-1 rounded-xl p-4 border space-y-2"
      style={{ borderColor: accent + '55', backgroundColor: accent + '11' }}
    >
      <div className="text-micro uppercase tracking-widest font-semibold" style={{ color: accent }}>
        {label}
      </div>
      <div className="text-data font-semibold text-text-primary">{name}</div>
      <div className="flex items-center gap-2">
        <span
          className="text-micro px-1.5 py-0.5 rounded font-bold"
          style={{ color: accent, backgroundColor: accent + '22' }}
        >
          {dirLabel}
        </span>
        <span className={`mono font-bold text-data ${pnlColour(trade.pnl)}`}>
          {fmtUSD(trade.pnl, { sign: true, decimals: 0 })}
        </span>
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function AnnualReportScreen() {
  const { state, dispatch } = useStore()
  const report = state.annualReport

  if (!report) return null

  const {
    yearNumber,
    startEquity,
    endEquity,
    totalReturn,
    totalTrades,
    winRate,
    bestTrade,
    worstTrade,
    promotionAchieved,
    gradeDistribution,
    careerPath,
    rank,
    topCommodity,
  } = report

  const grades = gradeDistribution ?? { A: 0, B: 0, C: 0, D: 0 }
  const gradeMax = Math.max(grades.A, grades.B, grades.C, grades.D, 1)

  const topCom = topCommodity ? COMMODITIES[topCommodity] : null
  const quote  = closingQuote(totalReturn)
  const nextYear = (yearNumber ?? 1) + 1

  const returnPositive = totalReturn >= 0
  const returnClass = returnPositive ? 'text-profit' : 'text-loss'

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto py-10 px-4"
      style={{ backgroundColor: '#0A0F1A' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="w-full max-w-2xl space-y-6"
      >
        {/* ── Header ── */}
        <div className="text-center space-y-3">
          <div className="text-micro uppercase tracking-[0.3em] text-text-secondary">Annual Performance Review</div>
          <h1 className="font-bold text-text-primary" style={{ fontSize: 36 }}>
            Year {yearNumber} Annual Review
          </h1>
          {/* Gold rule */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent to-gold opacity-60" />
            <div className="w-2 h-2 rounded-full bg-gold" />
            <div className="flex-1 h-px bg-gradient-to-l from-transparent to-gold opacity-60" />
          </div>
          <div className="text-data text-text-secondary mono">
            {fmtUSD(startEquity, { decimals: 0 })} → {fmtUSD(endEquity, { decimals: 0 })}
          </div>
        </div>

        {/* ── 3-column stat grid ── */}
        <div className="grid grid-cols-3 gap-3">
          <StatCell
            label="Total Return"
            value={fmtPct(totalReturn, { sign: true, decimals: 1 })}
            valueClass={returnClass}
          />
          <StatCell
            label="Win Rate"
            value={fmtPct(winRate, { sign: false, decimals: 1 })}
            valueClass="text-text-primary"
          />
          <StatCell
            label="Total Trades"
            value={totalTrades ?? 0}
            valueClass="text-text-primary"
          />
        </div>

        {/* ── Best / worst trades ── */}
        {(bestTrade || worstTrade) && (
          <div className="flex gap-3">
            <TradeCard label="Best Trade"  trade={bestTrade}  accent="#48BB78" />
            <TradeCard label="Worst Trade" trade={worstTrade} accent="#FC8181" />
          </div>
        )}

        {/* ── Grade distribution ── */}
        {(grades.A + grades.B + grades.C + grades.D) > 0 && (
          <div className="card p-5 space-y-3">
            <div className="text-micro uppercase tracking-widest text-text-secondary">Trade Grade Distribution</div>
            <div className="flex gap-3 items-end" style={{ height: 80 }}>
              <GradeBar label="A" count={grades.A} max={gradeMax} colour="#48BB78" />
              <GradeBar label="B" count={grades.B} max={gradeMax} colour="#68D391" />
              <GradeBar label="C" count={grades.C} max={gradeMax} colour="#F6E05E" />
              <GradeBar label="D" count={grades.D} max={gradeMax} colour="#FC8181" />
            </div>
          </div>
        )}

        {/* ── Chips row ── */}
        <div className="flex flex-wrap gap-2 justify-center">
          {promotionAchieved && (
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-data font-semibold"
              style={{ backgroundColor: '#C8A84B22', color: '#C8A84B', border: '1px solid #C8A84B66' }}
            >
              ★ Promoted to {promotionLabel(promotionAchieved)}
            </span>
          )}
          {topCom && (
            <span
              className="chip"
              style={{ borderColor: topCom.colour + '88', color: topCom.colour }}
            >
              Top commodity: {topCom.symbol}
            </span>
          )}
          {careerPath && (
            <span className="chip">
              Path: {careerPathLabel(careerPath)}
            </span>
          )}
          {rank && (
            <span className="chip">
              Rank: {rank.charAt(0).toUpperCase() + rank.slice(1)}
            </span>
          )}
        </div>

        {/* ── Closing quote ── */}
        <div
          className="text-center italic font-medium text-body"
          style={{ color: '#C8A84B' }}
        >
          "{quote}"
        </div>

        {/* ── Continue button ── */}
        <div className="flex justify-center pb-4">
          <button
            className="btn-primary px-8 py-3 text-ui font-semibold"
            onClick={() => dispatch({ type: 'DISMISS_ANNUAL_REPORT' })}
          >
            Start Year {nextYear} →
          </button>
        </div>
      </motion.div>
    </div>
  )
}
