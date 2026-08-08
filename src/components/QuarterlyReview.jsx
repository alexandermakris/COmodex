// QuarterlyReview.jsx — Full-screen blocking review every 90 in-game days.
// Triggered when state.quarterlyReview is not null.
// MD delivers a formal assessment across 4 metrics with an overall verdict.

import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'

// ─── Badge helpers ────────────────────────────────────────────────────────────

const BADGE_STYLES = {
  green: { color: '#68D391', bg: '#68D39122', label: 'On Track' },
  amber: { color: '#F6E05E', bg: '#F6E05E22', label: 'Needs Work' },
  red:   { color: '#FC8181', bg: '#FC818122', label: 'Below Par' },
}

function badge(tier) {
  return BADGE_STYLES[tier] ?? BADGE_STYLES.amber
}

// ─── Tier classifiers ─────────────────────────────────────────────────────────

function sharpeTier(v) {
  if (v >= 70) return 'green'
  if (v >= 40) return 'amber'
  return 'red'
}

function thesisTier(v) {
  if (v >= 60) return 'green'
  if (v >= 30) return 'amber'
  return 'red'
}

function holdTier(avg, benchmark) {
  const diff = Math.abs(avg - benchmark)
  if (diff <= 2) return 'green'
  if (diff <= 5) return 'amber'
  return 'red'
}

function pnlTier(v) {
  if (v > 0)  return 'green'
  if (v > -5) return 'amber'
  return 'red'
}

// ─── MD comments ─────────────────────────────────────────────────────────────

const MD_COMMENTS = {
  sharpePct: {
    green: 'Risk-adjusted returns are where we want them.',
    amber: 'Returns need to improve relative to risk taken.',
    red:   'The risk/reward profile needs a serious rethink.',
  },
  thesisPct: {
    green: 'Good — you\'re trading with conviction.',
    amber: 'More structured reasoning on entries, please.',
    red:   'I want to see written thesis on every trade going forward.',
  },
  avgHoldDays: {
    green: 'Hold times are appropriate for your rank.',
    amber: 'You\'re either churning or overstaying. Review your exits.',
    red:   'Your hold time is significantly off benchmark.',
  },
  pnlVsDesk: {
    green: 'You\'re contributing to the desk\'s performance.',
    amber: 'In line with the desk, but I want more.',
    red:   'You\'re below the desk average. We need to see improvement.',
  },
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function MetricBadge({ tier }) {
  const { color, bg, label } = badge(tier)
  return (
    <span
      className="text-micro font-semibold px-2 py-0.5 rounded shrink-0"
      style={{ color, backgroundColor: bg, border: `1px solid ${color}44` }}
    >
      {label}
    </span>
  )
}

function MetricRow({ label, value, tier, metricKey }) {
  const comment = MD_COMMENTS[metricKey]?.[tier] ?? ''
  return (
    <div className="bg-bg-secondary border border-border rounded-lg p-4 space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-data text-text-primary font-medium">{label}</span>
        <div className="flex items-center gap-2 shrink-0">
          <span className="mono text-data text-text-primary">{value}</span>
          <MetricBadge tier={tier} />
        </div>
      </div>
      <div className="text-micro text-text-secondary italic leading-relaxed">
        "{comment}"
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function QuarterlyReview() {
  const { state, dispatch } = useStore()
  const review = state.quarterlyReview

  if (!review) return null

  const { dayIndex: reviewDay, metrics } = review
  const { sharpePct, thesisPct, avgHoldDays, holdBenchmark, pnlVsDesk } = metrics

  // Compute tiers
  const tiers = {
    sharpePct:   sharpeTier(sharpePct),
    thesisPct:   thesisTier(thesisPct),
    avgHoldDays: holdTier(avgHoldDays, holdBenchmark),
    pnlVsDesk:   pnlTier(pnlVsDesk),
  }

  const greenCount = Object.values(tiers).filter(t => t === 'green').length

  // Verdict
  let verdict, bookSizeChange
  if (greenCount >= 3) {
    verdict = 'Strong quarter. Book size maintained.'
    bookSizeChange = 0
  } else if (greenCount === 2) {
    verdict = 'Acceptable quarter.'
    bookSizeChange = 0
  } else {
    verdict = 'Below expectations. Book reduced by 10%.'
    bookSizeChange = -0.10
  }

  const verdictColor =
    greenCount >= 3 ? 'text-profit' :
    greenCount === 2 ? 'text-gold'  :
    'text-loss'

  // Quarter label: approx quarter number from dayIndex
  const quarterNum = Math.ceil((reviewDay + 1) / 90)
  const dateLabel  = `Q${quarterNum} · Day ${reviewDay}`

  function handleAcknowledge() {
    dispatch({ type: 'DISMISS_QUARTERLY_REVIEW', bookSizeChange })
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-6 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1,    y: 0  }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="card max-w-2xl w-full mx-auto p-8 space-y-5"
        style={{ boxShadow: '0 0 60px rgba(238,183,101,0.15)' }}
      >
        {/* Header */}
        <div>
          <div className="text-micro uppercase tracking-[0.25em] text-gold mb-1">
            Quarterly Performance Review
          </div>
          <div className="text-h font-semibold text-text-primary">
            Desk Assessment
          </div>
          <div className="text-micro text-text-secondary mt-0.5">{dateLabel}</div>
        </div>

        {/* Metric rows */}
        <div className="space-y-3">
          <MetricRow
            label="Sharpe Score"
            value={`${sharpePct.toFixed(0)} / 100`}
            tier={tiers.sharpePct}
            metricKey="sharpePct"
          />
          <MetricRow
            label="Thesis Rate"
            value={`${thesisPct.toFixed(0)}%`}
            tier={tiers.thesisPct}
            metricKey="thesisPct"
          />
          <MetricRow
            label="Avg Hold Time"
            value={`${avgHoldDays.toFixed(1)}d (bench ${holdBenchmark}d)`}
            tier={tiers.avgHoldDays}
            metricKey="avgHoldDays"
          />
          <MetricRow
            label="PnL vs Desk"
            value={`${pnlVsDesk >= 0 ? '+' : ''}${pnlVsDesk.toFixed(1)}%`}
            tier={tiers.pnlVsDesk}
            metricKey="pnlVsDesk"
          />
        </div>

        {/* Overall verdict */}
        <div className="border border-border rounded-lg p-4 bg-bg-secondary">
          <div className="text-micro text-text-secondary uppercase tracking-wider mb-1">
            Overall Verdict
          </div>
          <div className={`text-data font-semibold ${verdictColor}`}>
            {verdict}
          </div>
          <div className="text-micro text-text-secondary mt-1">
            {greenCount} of 4 metrics on track
          </div>
        </div>

        {/* Acknowledge */}
        <div className="flex justify-end pt-1">
          <button className="btn-primary" onClick={handleAcknowledge}>
            Acknowledge
          </button>
        </div>
      </motion.div>
    </div>
  )
}
