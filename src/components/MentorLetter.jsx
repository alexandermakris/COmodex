import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'

const MENTOR_NAMES = {
  analyst: 'Tom Chen',
  junior: 'Sophie Mbeki',
  trader: 'Marco Ferretti',
  senior: 'Sarah Lindqvist',
  vp: 'James Okafor',
}

function generateLetter(state) {
  const closedTrades = state.closedTrades || []
  const recentTrades = closedTrades.slice(-10)
  const wins = recentTrades.filter(t => t.pnl > 0)
  const losses = recentTrades.filter(t => t.pnl < 0)
  const winRate = recentTrades.length > 0 ? (wins.length / recentTrades.length * 100) : 0
  const streak = state.streakData || {}
  const avgWinHold = wins.length ? wins.reduce((s, t) => s + (t.holdDays || 1), 0) / wins.length : 0
  const avgLossHold = losses.length ? losses.reduce((s, t) => s + (t.holdDays || 1), 0) / losses.length : 0
  const hasReasoning = recentTrades.filter(t => t.reasoning && t.reasoning.length > 5).length
  const reasoningRate = recentTrades.length > 0 ? (hasReasoning / recentTrades.length * 100) : 0

  const paragraphs = []

  // Opening
  if (winRate > 60) {
    paragraphs.push(`Decent week. Your win rate is sitting at ${winRate.toFixed(0)}% over the last 10 trades — that's above average for this stage of your career. Don't get comfortable with it.`)
  } else if (winRate < 40) {
    paragraphs.push(`Tough stretch recently — ${winRate.toFixed(0)}% win rate over the last 10 trades. Before you change your strategy, make sure you understand why each trade went wrong. Are you fighting the trend? Ignoring the brief?`)
  } else {
    paragraphs.push(`Steady week. Nothing spectacular, nothing catastrophic — ${winRate.toFixed(0)}% win rate. In this business, consistent mediocrity beats spectacular failure.`)
  }

  // Hold time observation
  if (avgLossHold > avgWinHold * 1.5 && losses.length >= 2) {
    paragraphs.push(`One thing I keep seeing: you hold your losers longer than your winners. Average winner held ${avgWinHold.toFixed(1)} days, average loser held ${avgLossHold.toFixed(1)} days. That's the disposition effect — and it will compound against you. Cut losers faster.`)
  } else if (avgWinHold < 1.5 && wins.length >= 2) {
    paragraphs.push(`You're exiting winners quickly. Average winning hold of ${avgWinHold.toFixed(1)} days suggests you're nervous about giving back profits. Some of your best trades probably had more in them — let the thesis play out before you exit.`)
  }

  // Thesis writing
  if (reasoningRate < 50 && recentTrades.length >= 5) {
    paragraphs.push(`${Math.round(100 - reasoningRate)}% of your recent trades had no written thesis. I can't stress this enough: if you can't write down why you're entering a trade, you shouldn't be entering it. The discipline of writing forces clarity.`)
  } else if (reasoningRate > 80) {
    paragraphs.push(`Good to see you're writing up your reasoning on most trades — ${reasoningRate.toFixed(0)}% documentation rate. Keep it up. The best traders I know could always explain their position in one sentence.`)
  }

  // Streak comment
  if (streak.current >= 3 && streak.lastResult === 'win') {
    paragraphs.push(`You're on a ${streak.current}-trade winning streak. This is exactly when discipline matters most. Don't size up, don't take trades you wouldn't normally take. The market has a way of humbling streaks.`)
  } else if (streak.current >= 3 && streak.lastResult === 'loss') {
    paragraphs.push(`Three losses in a row. Step back before your next trade. Ask: is the market regime different from when I built this strategy? Sometimes the right move is to sit on your hands for a session.`)
  }

  // Closer
  paragraphs.push(`Keep reading the brief. Keep writing your thesis. The edge in this business is rarely about intelligence — it's about process.`)

  return paragraphs
}

export default function MentorLetter() {
  const { state } = useStore()
  const [expanded, setExpanded] = useState(true)
  const rank = state.rank || 'analyst'
  const mentorName = MENTOR_NAMES[rank] || MENTOR_NAMES.analyst
  const paragraphs = generateLetter(state)
  const weekNum = Math.floor((state.dayIndex || 0) / 5) + 1

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-4">
      <div>
        <div className="text-text-secondary text-micro uppercase tracking-wider">Career</div>
        <div className="text-h font-semibold mt-1">Mentor's Letter</div>
        <div className="text-data text-text-secondary mt-1">From {mentorName} · Week {weekNum}</div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6 space-y-4"
      >
        <div className="text-data text-text-secondary leading-relaxed">
          <div className="font-semibold text-text-primary mb-3">{state.name || 'Hey'},</div>
          {paragraphs.map((p, i) => (
            <p key={i} className="mb-3 last:mb-0">{p}</p>
          ))}
          <div className="mt-4 pt-4 border-t border-white/10 text-text-secondary">
            — {mentorName}
          </div>
        </div>
      </motion.div>

      <div className="card p-4 bg-bg-secondary">
        <div className="text-micro uppercase tracking-wider text-text-secondary mb-2">About your mentor</div>
        <p className="text-data text-text-secondary leading-relaxed">
          Your mentor is a senior trader assigned at your current rank. They track your performance data each week and write candid observations — things the MD might not say in a formal meeting.
          Unlike the MD review, these letters are based entirely on your actual trading behaviour.
        </p>
      </div>
    </div>
  )
}
