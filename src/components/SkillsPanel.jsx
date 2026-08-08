import React from 'react'
import { useStore } from '../state/store.jsx'

const LEVEL_CONFIG = {
  strong:     { label: 'STRONG',     cls: 'bg-profit/15 text-profit border border-profit/30' },
  developing: { label: 'DEVELOPING', cls: 'bg-[#EEB765]/15 text-[#EEB765] border border-[#EEB765]/30' },
  basic:      { label: 'BASIC',      cls: 'bg-bg-secondary text-text-secondary border border-border' },
}

function LevelBadge({ level }) {
  const cfg = LEVEL_CONFIG[level] || LEVEL_CONFIG.basic
  return (
    <span className={`text-micro mono px-2 py-0.5 rounded font-semibold ${cfg.cls}`}>
      {cfg.label}
    </span>
  )
}

function SkillCard({ skill }) {
  return (
    <div
      className={`card p-4 flex flex-col gap-2 transition-opacity ${!skill.earned ? 'opacity-40' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="text-data font-semibold text-text-primary leading-tight">{skill.name}</div>
        <LevelBadge level={skill.level} />
      </div>
      <p className="text-micro text-text-secondary leading-relaxed">{skill.description}</p>
      <div className="text-micro text-text-secondary italic mt-auto">
        {skill.earned ? skill.evidence : 'Not yet demonstrated'}
      </div>
    </div>
  )
}

function computeSkills(state) {
  const closedTrades = state.closedTrades || []
  const totalTrades = closedTrades.length
  const researchCount = (state.researchHints || []).length
  const hotTakeHistory = state.hotTakeHistory || []
  const warnings = state.flags?.complianceWarning ?? 0

  // Risk Management: trades with stopLoss set
  const tradesWithSL = closedTrades.filter(t => t.stopLoss != null).length
  const slRatio = totalTrades > 0 ? tradesWithSL / totalTrades : 0

  // Trade Discipline: trades with reasoning >= 60 chars
  const tradesWithReasoning = closedTrades.filter(t => (t.reasoning?.length || 0) >= 60).length
  const reasoningRatio = totalTrades > 0 ? tradesWithReasoning / totalTrades : 0

  // Market Forecasting: hot take accuracy
  const hotTakeTotal = hotTakeHistory.length
  const hotTakeCorrect = hotTakeHistory.filter(h => h.correct).length
  const hotTakeAccuracy = hotTakeTotal > 0 ? hotTakeCorrect / hotTakeTotal : 0

  // Commodity Specialisation: most-traded commodity
  const freqMap = {}
  for (const t of closedTrades) {
    if (t.commodityId) freqMap[t.commodityId] = (freqMap[t.commodityId] || 0) + 1
  }
  const freqEntries = Object.entries(freqMap).sort((a, b) => b[1] - a[1])
  const topCommodity = freqEntries[0]?.[0] || null
  const topCount = freqEntries[0]?.[1] || 0

  return [
    {
      name: 'Risk Management',
      description: 'Ability to define and enforce position-level downside limits.',
      evidence: totalTrades > 0
        ? `Set stop-losses on ${tradesWithSL} of ${totalTrades} trades (${Math.round(slRatio * 100)}%).`
        : 'No trades closed yet.',
      earned: slRatio > 0.3,
      level: slRatio > 0.7 ? 'strong' : slRatio > 0.4 ? 'developing' : 'basic',
    },
    {
      name: 'Fundamental Analysis',
      description: 'Understanding commodity price drivers: supply, demand, geopolitics, macro.',
      evidence: `Conducted ${researchCount} research action${researchCount !== 1 ? 's' : ''} in the Intel panel.`,
      earned: researchCount >= 5,
      level: researchCount >= 20 ? 'strong' : researchCount >= 10 ? 'developing' : 'basic',
    },
    {
      name: 'Trade Discipline',
      description: 'Writing and following a structured investment thesis before entering positions.',
      evidence: totalTrades > 0
        ? `Wrote a substantive thesis on ${tradesWithReasoning} of ${totalTrades} trades (${Math.round(reasoningRatio * 100)}%).`
        : 'No trades closed yet.',
      earned: reasoningRatio > 0.3,
      level: reasoningRatio > 0.7 ? 'strong' : reasoningRatio > 0.4 ? 'developing' : 'basic',
    },
    {
      name: 'P&L Attribution',
      description: 'Understanding what drove your profit and loss — commodity, timing, sizing.',
      evidence: `Closed ${totalTrades} trade${totalTrades !== 1 ? 's' : ''} with full P&L history.`,
      earned: totalTrades >= 5,
      level: totalTrades >= 20 ? 'strong' : totalTrades >= 10 ? 'developing' : 'basic',
    },
    {
      name: 'Compliance & Ethics',
      description: 'Operating within regulatory limits and recognising MNPI situations.',
      evidence: warnings === 0
        ? 'Clean compliance record — zero warnings across all sessions.'
        : `${warnings} compliance warning${warnings !== 1 ? 's' : ''} recorded.`,
      earned: true,
      level: warnings === 0 ? 'strong' : warnings <= 2 ? 'developing' : 'basic',
    },
    {
      name: 'Market Forecasting',
      description: 'Predicting commodity price direction using available information.',
      evidence: hotTakeTotal > 0
        ? `${hotTakeCorrect} correct of ${hotTakeTotal} hot take${hotTakeTotal !== 1 ? 's' : ''} (${Math.round(hotTakeAccuracy * 100)}% accuracy).`
        : 'No hot takes submitted yet.',
      earned: hotTakeTotal >= 5,
      level: hotTakeAccuracy > 0.65 ? 'strong' : hotTakeAccuracy > 0.5 ? 'developing' : 'basic',
    },
    {
      name: 'Commodity Specialisation',
      description: 'Deep understanding of at least one commodity market.',
      evidence: topCommodity
        ? `Most active in ${topCommodity} with ${topCount} closed trade${topCount !== 1 ? 's' : ''}.`
        : 'No trades closed yet.',
      earned: topCount >= 3,
      level: topCount >= 10 ? 'strong' : topCount >= 5 ? 'developing' : 'basic',
    },
    {
      name: 'Career Progression',
      description: 'Demonstrating the judgement and results to advance through the industry hierarchy.',
      evidence: `Currently ranked ${state.rank} after ${state.daysPlayed || 0} day${(state.daysPlayed || 0) !== 1 ? 's' : ''} on the desk.`,
      earned: state.rank !== 'intern',
      level: ['senior', 'vp', 'partner'].includes(state.rank) ? 'strong'
           : ['trader', 'junior'].includes(state.rank) ? 'developing' : 'basic',
    },
  ]
}

function buildTalkingPoints(state, skills) {
  const points = []
  const closedTrades = state.closedTrades || []
  const totalTrades = closedTrades.length
  const daysPlayed = state.daysPlayed || 0
  const warnings = state.flags?.complianceWarning ?? 0

  // Compliance point
  if (warnings === 0 && totalTrades > 0) {
    points.push(
      `In ${daysPlayed} days of trading, I maintained a clean compliance record across ${totalTrades} trade${totalTrades !== 1 ? 's' : ''} — no MNPI issues or regulatory warnings.`
    )
  }

  // Risk management point
  const tradesWithSL = closedTrades.filter(t => t.stopLoss != null).length
  if (tradesWithSL > 0 && totalTrades > 0) {
    const pct = Math.round(tradesWithSL / totalTrades * 100)
    points.push(
      `I consistently set stop-losses on ${pct}% of my positions, demonstrating proactive risk management and pre-defined downside limits.`
    )
  }

  // Fundamental analysis point
  const researchCount = (state.researchHints || []).length
  if (researchCount >= 5) {
    points.push(
      `I conducted ${researchCount} research actions to inform my trades, building a habit of data-driven analysis over gut instinct.`
    )
  }

  // P&L and rank point
  if (state.rank !== 'intern') {
    const rankLabels = { graduate: 'Graduate', analyst: 'Analyst', junior: 'Junior Trader', trader: 'Trader', senior: 'Senior Trader', vp: 'Vice President', partner: 'Partner' }
    points.push(
      `Through ${daysPlayed} days of simulated trading, I progressed to the rank of ${rankLabels[state.rank] || state.rank} by delivering consistent results and sound decision-making.`
    )
  }

  // Forecasting point
  const hotTakeHistory = state.hotTakeHistory || []
  if (hotTakeHistory.length >= 5) {
    const correct = hotTakeHistory.filter(h => h.correct).length
    const pct = Math.round(correct / hotTakeHistory.length * 100)
    points.push(
      `I tracked ${hotTakeHistory.length} directional commodity calls with ${pct}% accuracy, sharpening my ability to read short-term price signals.`
    )
  }

  return points.slice(0, 4)
}

export default function SkillsPanel() {
  const { state } = useStore()
  const skills = computeSkills(state)
  const earnedCount = skills.filter(s => s.earned).length
  const talkingPoints = buildTalkingPoints(state, skills)

  return (
    <div className="max-w-4xl mx-auto p-4 pb-24 space-y-6">
      {/* Header */}
      <div>
        <div className="text-micro text-text-secondary uppercase tracking-widest mb-1">Career Profile</div>
        <div className="text-h font-semibold text-text-primary">Your Skills Profile</div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
          {state.name && <span className="text-data text-text-primary font-medium">{state.name}</span>}
          {state.university && <span className="text-data text-text-secondary">{state.university}</span>}
          <span className="text-micro text-text-secondary mono">{state.daysPlayed || 0} days played</span>
          <span className="mono text-micro text-[#EEB765] uppercase">{state.rank}</span>
        </div>
        <p className="mt-2 text-micro text-text-secondary leading-relaxed max-w-2xl">
          Based on your trading decisions and career progression. Use this in interviews to articulate what you've learned.
        </p>
        <div className="mt-2 text-micro text-text-secondary">
          <span className="text-profit font-semibold">{earnedCount}</span> of {skills.length} skills demonstrated
        </div>
      </div>

      {/* Skills grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {skills.map(skill => (
          <SkillCard key={skill.name} skill={skill} />
        ))}
      </div>

      {/* Interview Talking Points */}
      {talkingPoints.length > 0 && (
        <div className="card p-5 border-l-4 border-[#EEB765]">
          <div className="text-micro text-text-secondary uppercase tracking-widest mb-3">Interview Talking Points</div>
          <div className="text-data font-semibold text-text-primary mb-3">What to say in an interview</div>
          <ul className="space-y-3">
            {talkingPoints.map((point, i) => (
              <li key={i} className="flex gap-3 text-micro text-text-secondary leading-relaxed">
                <span className="text-[#EEB765] shrink-0 font-bold">—</span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {talkingPoints.length === 0 && (
        <div className="card p-5 border border-dashed border-border">
          <div className="text-micro text-text-secondary uppercase tracking-widest mb-2">Interview Talking Points</div>
          <p className="text-micro text-text-secondary">
            Keep trading, doing research, and advancing your rank. Talking points will appear here once you've demonstrated enough skills.
          </p>
        </div>
      )}

      {/* Export hint */}
      <div className="text-center text-micro text-text-secondary py-2">
        Screenshot this page to share your profile — or use the Career Card for a shareable summary.
      </div>
    </div>
  )
}
