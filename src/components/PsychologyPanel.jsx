// PsychologyPanel — full-page behavioural bias analyser.
// Route: 'psychology'. Analyses closedTrades for 7 common trading biases.

import React from 'react'
import { useStore } from '../state/store.jsx'

function avgHold(trades) {
  if (!trades.length) return 0
  const total = trades.reduce((sum, t) => {
    const days = (t.closedDay ?? 0) - (t.openedDay ?? 0)
    return sum + Math.max(0, days)
  }, 0)
  return total / trades.length
}

function computePatterns(trades) {
  const winners = trades.filter(t => t.pnl >= 0)
  const losers = trades.filter(t => t.pnl < 0)
  const avgWinHold = avgHold(winners)
  const avgLoseHold = avgHold(losers)

  // --- Loss Aversion ---
  const lossAversion = (() => {
    const detected = losers.length > 0 && winners.length > 0 && avgLoseHold > avgWinHold * 2
    const X = avgLoseHold.toFixed(1)
    const Y = avgWinHold.toFixed(1)
    return {
      name: 'Loss Aversion',
      description: 'Holding losing positions too long, hoping they recover.',
      detected,
      evidence: `Losing trades held ${X} days avg vs ${Y} days for winners.`,
      antidote: 'Define your maximum acceptable loss BEFORE you enter. Exit when that level is hit — not when hope runs out.'
    }
  })()

  // --- Revenge Trading ---
  const revengeTrade = (() => {
    let count = 0
    const sorted = [...trades].sort((a, b) => (a.openedDay ?? 0) - (b.openedDay ?? 0))
    for (let i = 0; i < sorted.length - 1; i++) {
      const cur = sorted[i]
      const next = sorted[i + 1]
      const curClosed = cur.closedDay ?? cur.openedDay
      if (cur.pnl < 0 && next.openedDay != null && curClosed != null) {
        if ((next.openedDay - curClosed) <= 1) count++
      }
    }
    return {
      name: 'Revenge Trading',
      description: "Opening a new position immediately after a significant loss to 'make it back'.",
      detected: count > 0,
      evidence: `${count} instance${count !== 1 ? 's' : ''} of a new position opened within 1 day of a loss.`,
      antidote: 'After a significant loss, wait at least 1 full day before entering another position. The market will still be there.'
    }
  })()

  // --- Overconfidence After Wins ---
  const overconfidence = (() => {
    // Find sequences of 3+ consecutive wins, then look at size of next trade
    const sorted = [...trades].sort((a, b) => (a.openedDay ?? 0) - (b.openedDay ?? 0))
    let streakSizes = []
    let baseline = trades.reduce((s, t) => s + (t.sizePct ?? 0), 0) / (trades.length || 1)
    let streak = 0
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i].pnl >= 0) {
        streak++
      } else {
        streak = 0
      }
      if (streak >= 3 && i + 1 < sorted.length) {
        streakSizes.push(sorted[i + 1].sizePct ?? 0)
      }
    }
    const avgStreakSize = streakSizes.length
      ? streakSizes.reduce((a, b) => a + b, 0) / streakSizes.length
      : 0
    const detected = streakSizes.length > 0 && avgStreakSize > baseline * 1.2
    return {
      name: 'Overconfidence After Wins',
      description: 'Taking larger-than-usual positions immediately after a winning streak.',
      detected,
      evidence: `Average size after a win streak: ${avgStreakSize.toFixed(1)}% vs baseline ${baseline.toFixed(1)}%.`,
      antidote: 'Your process, not your recent P&L, should determine position size. Win streaks end.'
    }
  })()

  // --- No Stop-Loss Discipline ---
  const noStop = (() => {
    const noStopCount = trades.filter(t => !t.stopLoss).length
    const pct = trades.length > 0 ? Math.round((noStopCount / trades.length) * 100) : 0
    return {
      name: 'No Stop-Loss Discipline',
      description: 'Entering positions without defining a maximum loss level.',
      detected: pct > 40,
      evidence: `${pct}% of your trades had no stop-loss defined.`,
      antidote: 'Every position needs a stop-loss. Set it before you enter. If you can\'t define where you\'re wrong, you\'re not ready to trade.'
    }
  })()

  // --- Commodity Concentration ---
  const concentration = (() => {
    const counts = {}
    trades.forEach(t => { counts[t.commodityId] = (counts[t.commodityId] ?? 0) + 1 })
    let topId = null, topCount = 0
    Object.entries(counts).forEach(([id, n]) => { if (n > topCount) { topId = id; topCount = n } })
    const pct = trades.length > 0 ? Math.round((topCount / trades.length) * 100) : 0
    return {
      name: 'Commodity Concentration',
      description: 'Concentrating most positions in a single commodity rather than managing across markets.',
      detected: pct > 60,
      evidence: `${pct}% of your trades have been in ${topId ?? 'one commodity'}.`,
      antidote: 'Concentration can be intentional — but it must be a deliberate thesis, not a habit. Know why you favour that market.'
    }
  })()

  // --- Anchoring to Entry Price ---
  const anchoring = (() => {
    const X = avgLoseHold.toFixed(1)
    return {
      name: 'Anchoring to Entry Price',
      description: 'Holding a position because of what you paid, not because of the current thesis.',
      detected: losers.length > 0 && avgLoseHold > 10,
      evidence: `Your average losing trade was held ${X} days before closing.`,
      antidote: 'The price you paid is irrelevant to the current decision. Ask: if I had no position, would I open one here? If no — exit.'
    }
  })()

  // --- Under-sized Winners ---
  const undersized = (() => {
    const X = avgWinHold.toFixed(1)
    const Y = avgLoseHold.toFixed(1)
    return {
      name: 'Under-sized Winners',
      description: 'Closing winning positions too quickly relative to how long losing positions are held.',
      detected: winners.length > 0 && losers.length > 0 && avgWinHold < avgLoseHold,
      evidence: `Winners closed after ${X} days avg; losers held ${Y} days.`,
      antidote: '\'Cut losers short, let winners run.\' This is the oldest rule in trading. It means being more patient with your winners than your losers.'
    }
  })()

  const all = [lossAversion, revengeTrade, overconfidence, noStop, concentration, anchoring, undersized]
  // Detected first
  return [...all.filter(p => p.detected), ...all.filter(p => !p.detected)]
}

export default function PsychologyPanel() {
  const { state } = useStore()
  const trades = state.closedTrades ?? []
  const hasEnough = trades.length >= 5

  const patterns = hasEnough ? computePatterns(trades) : []
  const detectedCount = patterns.filter(p => p.detected).length

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-h font-bold text-text-primary">Trading Psychology</h1>
        <p className="text-data text-text-secondary mt-1">Behavioural patterns detected in your trade history</p>
        {hasEnough && (
          <p className="text-micro text-text-secondary mt-1">
            Based on {trades.length} closed trades ·{' '}
            <span className={detectedCount > 0 ? 'text-gold' : 'text-profit'}>
              {detectedCount} bias{detectedCount !== 1 ? 'es' : ''} detected
            </span>
          </p>
        )}
      </div>

      {/* Not enough data */}
      {!hasEnough && (
        <div className="card p-6 text-center space-y-2">
          <div className="text-gold text-xl">📊</div>
          <p className="text-data text-text-primary font-semibold">Not enough data</p>
          <p className="text-data text-text-secondary">
            Need at least 5 closed trades to analyse patterns. You have {trades.length}.
          </p>
        </div>
      )}

      {/* Pattern grid */}
      {hasEnough && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {patterns.map(p => (
            <PatternCard key={p.name} pattern={p} />
          ))}
        </div>
      )}

      {/* About Behavioural Finance */}
      <div className="card p-5 space-y-2 border-l-2" style={{ borderLeftColor: '#EEB765' }}>
        <h2 className="text-data font-semibold text-gold">About Behavioural Finance</h2>
        <p className="text-data text-text-secondary leading-relaxed">
          Every trader has biases — including professionals at the world's top commodity desks. The goal of
          behavioural finance is not to eliminate biases (which is impossible) but to develop awareness of them
          so you can build systems and rules that prevent them from destroying capital. Daniel Kahneman and Amos
          Tversky's foundational research showed that humans systematically deviate from rational decision-making
          in predictable ways — loss aversion, anchoring, and overconfidence are not personality flaws, they are
          features of how the human brain processes uncertainty. Recognising them in your own trading history is
          the first step to professional risk management.
        </p>
      </div>
    </div>
  )
}

function PatternCard({ pattern }) {
  const { name, description, detected, evidence, antidote } = pattern
  return (
    <div className={`card p-5 space-y-3 border ${detected ? 'border-yellow-500/40' : 'border-border'}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-data font-bold text-text-primary">{name}</div>
          <div className="text-micro text-text-secondary mt-0.5">{description}</div>
        </div>
        {detected ? (
          <span className="chip border-yellow-500 text-yellow-400 whitespace-nowrap shrink-0">⚠ Detected</span>
        ) : (
          <span className="chip border-green-600 text-profit whitespace-nowrap shrink-0">✓ Not detected</span>
        )}
      </div>
      <div className="text-micro text-text-secondary">{evidence}</div>
      <div className="text-micro italic text-text-secondary leading-relaxed px-3 py-2 rounded"
        style={{ borderLeft: '2px solid #EEB765', color: '#EEB765', background: 'rgba(238,183,101,0.07)' }}>
        {antidote}
      </div>
    </div>
  )
}
