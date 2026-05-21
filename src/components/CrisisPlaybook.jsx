// CrisisPlaybook.jsx — Structured crisis response options shown when drawdown is active.

import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { fmtUSD } from '../utils/format.js'

const CRISIS_ANALOGUES = [
  {
    year: '2008',
    name: 'GFC Oil Crash',
    what: 'Crude fell 70% in 6 months. Most desks that survived cut exposure by 50% within the first 2 weeks.',
    lesson: 'Speed of response mattered more than being right about the bottom.',
  },
  {
    year: '2020',
    name: 'COVID Commodity Shock',
    what: 'Demand collapsed overnight. Positions held on fundamentals lost further before recovering.',
    lesson: 'Liquidity preservation beat conviction in the short term.',
  },
  {
    year: '2022',
    name: 'Energy Spike & Reversal',
    what: 'Gas and oil spiked violently then reversed. Two-sided destruction.',
    lesson: 'Volatility itself was the risk — size reduction was the only control.',
  },
]

const RESPONSE_OPTIONS = [
  {
    label: 'Reduce Book',
    icon: '📉',
    tradeoff: '−Risk / −Upside. Close 50% of positions now. Stops the bleeding but locks in losses.',
    action: { type: 'CRISIS_REDUCE_BOOK' },
  },
  {
    label: 'Add Hedges',
    icon: '🛡',
    tradeoff: '−Cost / +Protection. Costs energy and decision points, but limits further downside.',
    action: { type: 'CRISIS_HEDGE' },
  },
  {
    label: 'Hold Position',
    icon: '⏸',
    tradeoff: 'No cost / Full exposure. Correct if you think this is temporary. Wrong if trend continues.',
    action: null,
  },
  {
    label: 'Add to Book',
    icon: '📈',
    tradeoff: '+Conviction / +Risk. Only valid if thesis is intact. MD will be watching closely.',
    action: { type: 'CRISIS_ADD' },
  },
]

function CrisisAnalogue({ year, name, lesson }) {
  return (
    <div className="flex items-start gap-3 py-2 border-b border-border last:border-b-0">
      <span className="shrink-0 inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-loss/20 text-loss border border-loss/30 mono">
        {year}
      </span>
      <div className="min-w-0">
        <span className="text-data font-medium text-text-primary">{name}</span>
        <p className="text-micro text-text-secondary leading-snug mt-0.5 italic">"{lesson}"</p>
      </div>
    </div>
  )
}

function ResponseButton({ option, onSelect, acknowledged }) {
  const isHold = option.action === null
  const isAcknowledged = acknowledged === option.label

  return (
    <button
      onClick={() => onSelect(option)}
      className={[
        'flex flex-col items-start gap-1 p-3 rounded-lg border text-left w-full transition-colors',
        isAcknowledged
          ? 'border-profit/50 bg-profit/10'
          : 'border-border bg-bg-secondary hover:border-gold/50 hover:bg-bg-card',
      ].join(' ')}
    >
      <div className="flex items-center gap-2">
        <span className="text-ui">{option.icon}</span>
        <span className="text-data font-semibold text-text-primary">{option.label}</span>
      </div>
      <p className="text-micro text-text-secondary leading-snug">
        {isAcknowledged
          ? isHold
            ? 'Acknowledged — staying the course'
            : 'Response logged'
          : option.tradeoff}
      </p>
    </button>
  )
}

export default function CrisisPlaybook() {
  const { state, dispatch } = useStore()
  const [acknowledged, setAcknowledged] = useState(null)
  const [dismissedDay, setDismissedDay] = useState(null)

  // Career bible Feature 10 — fire on EITHER the engine's crisisMode flag
  // (full crisis, set after sustained drawdown / liquidity breach) OR an
  // earlier-stage drawdown ≥15% from peak equity. The earlier surface
  // catches problems before they become career-ending, per bible spec.
  const realCrisis = state.crisisMode
  const peakEq = state.peakEquity || state.initialCash || 50_000
  const curEq = (state.cash || 0)
    + (state.positions || []).reduce((s, p) => {
        const cur = state.prices?.[p.commodityId] ?? p.entryPrice ?? 0
        const move = p.entryPrice ? (cur - p.entryPrice) / p.entryPrice : 0
        return s + (p.notional || 0) * (p.direction === 'long' ? move : -move)
      }, 0)
    + (state.cash || 0) * 0  // (don't double-count cash)
  const livePnLFromPositions = (state.positions || []).reduce((s, p) => {
    const cur = state.prices?.[p.commodityId] ?? p.entryPrice ?? 0
    const move = p.entryPrice ? (cur - p.entryPrice) / p.entryPrice : 0
    return s + (p.notional || 0) * move * (p.direction === 'long' ? 1 : -1)
  }, 0)
  const equity = (state.cash || 0) + livePnLFromPositions
  const drawFromPeak = peakEq > 0 ? (peakEq - equity) / peakEq : 0
  const earlyCrisis = !realCrisis && drawFromPeak >= 0.15

  // Career v2 Batch B — fire ALSO when the player has slipped to the bottom
  // of the cohort. This catches "bleeding without a big drawdown" — the
  // failure mode the bot sim showed under v1.
  const cohort = state.careerCohort
  let cohortSlip = false
  if (!realCrisis && !earlyCrisis && cohort?.members?.length) {
    const me = cohort.members.find(m => m.isPlayer)
    if (me) {
      const others = cohort.members.filter(m => !m.isPlayer)
      const ahead = others.filter(o => o.equity > me.equity).length
      const position = ahead + 1
      const bottomThreshold = Math.ceil(cohort.members.length * 0.8)
      cohortSlip = position >= bottomThreshold && (state.cohortQuartersAtBottom || 0) >= 2
    }
  }

  // Show neither if no qualifying drawdown, or if dismissed this drawdown episode
  const crisis = realCrisis
    || (earlyCrisis ? { peakEquity: peakEq, triggerEquity: equity, recoveryDeadline: null, isEarlyStage: true } : null)
    || (cohortSlip ? { peakEquity: peakEq, triggerEquity: equity, recoveryDeadline: null, isEarlyStage: true, isCohortSlip: true } : null)
  if (!crisis) return null
  if (dismissedDay != null && state.dayIndex === dismissedDay) return null

  const { peakEquity, triggerEquity, recoveryDeadline } = crisis
  const drawdownPct =
    peakEquity && peakEquity > 0
      ? ((peakEquity - (triggerEquity ?? peakEquity)) / peakEquity) * 100
      : 0
  const daysRemaining = recoveryDeadline != null ? recoveryDeadline - (state.dayIndex ?? 0) : null

  function handleSelect(option) {
    if (acknowledged === option.label) return
    if (option.action) {
      dispatch(option.action)
    }
    setAcknowledged(option.label)
    setTimeout(() => setAcknowledged(null), 2000)
  }

  return (
    <div className="bg-bg-card border border-loss/60 rounded-lg p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="text-ui font-semibold text-text-primary">Crisis Playbook</h3>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-data font-semibold bg-loss/20 text-loss border border-loss/40 uppercase tracking-wide">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-loss animate-pulse" />
            {crisis.isEarlyStage ? 'EARLY DRAWDOWN' : 'DRAWDOWN ACTIVE'}
          </span>
          <button
            onClick={() => setDismissedDay(state.dayIndex)}
            className="text-micro text-text-secondary hover:text-text-primary"
            title="Hide playbook for today"
          >
            Hide ✕
          </button>
        </div>
      </div>

      {/* Drawdown stats */}
      <div className="flex gap-4 flex-wrap">
        <div className="bg-bg-secondary border border-border rounded-lg px-3 py-2">
          <div className="text-micro text-text-secondary uppercase tracking-wider">Drawdown from Peak</div>
          <div className="text-data font-semibold mono text-loss mt-0.5">
            −{drawdownPct.toFixed(1)}%
          </div>
          {peakEquity != null && (
            <div className="text-micro text-text-secondary">Peak: {fmtUSD(peakEquity)}</div>
          )}
        </div>
        {daysRemaining != null && (
          <div className="bg-bg-secondary border border-border rounded-lg px-3 py-2">
            <div className="text-micro text-text-secondary uppercase tracking-wider">Recovery Deadline</div>
            <div className={`text-data font-semibold mono mt-0.5 ${daysRemaining <= 7 ? 'text-loss' : 'text-text-primary'}`}>
              {daysRemaining} day{daysRemaining !== 1 ? 's' : ''} remaining
            </div>
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="border-t border-border" />

      {/* Historical analogues */}
      <div>
        <div className="text-micro text-text-secondary uppercase tracking-wider mb-2">Historical Analogues</div>
        <div className="divide-y divide-border rounded-lg border border-border bg-bg-secondary px-3">
          {CRISIS_ANALOGUES.map(a => (
            <CrisisAnalogue key={a.year} {...a} />
          ))}
        </div>
      </div>

      {/* Response options */}
      <div>
        <div className="text-micro text-text-secondary uppercase tracking-wider mb-2">Response Options</div>
        <div className="grid grid-cols-2 gap-2">
          {RESPONSE_OPTIONS.map(opt => (
            <ResponseButton
              key={opt.label}
              option={opt}
              onSelect={handleSelect}
              acknowledged={acknowledged}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
