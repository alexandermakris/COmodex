// CareerForkScreen.jsx — Full-screen blocking overlay shown when the player
// reaches a promotion milestone that unlocks a career specialisation choice.
// Triggered when state.pendingCareerFork is non-null.

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'

const PATHS = [
  {
    id: 'pod',
    label: 'Pod Trader',
    icon: '🎯',
    tagline: 'Deep edge. One commodity. Master it.',
    description:
      'You focus on 1–2 commodities and build genuine specialist knowledge. Slower diversification but faster mastery. Your decision stat grows 50% faster. Max positions capped at 2.',
    pros: [
      '+50% decision stat growth',
      'Earlier access to research dossiers',
      'Reduced spread costs on your specialist commodity',
    ],
    cons: [
      'Max 2 open positions',
      'Less exposure to broad macro events',
    ],
    colour: '#63B3ED',
  },
  {
    id: 'macro',
    label: 'Macro Strategist',
    icon: '🌍',
    tagline: 'Big picture. Big bets. Patient capital.',
    description:
      'You trade fewer times but with stronger conviction and macro framing. Knowledge stat grows 50% faster. Each trade must have a thesis to count toward your record.',
    pros: [
      '+50% knowledge stat growth',
      'Macro regime signals arrive 1 day early',
      'Thesis quality bonuses doubled',
    ],
    cons: [
      'Energy cost per trade is higher',
      'Hot-take mechanic disabled',
    ],
    colour: '#B794F4',
  },
  {
    id: 'general',
    label: 'General Desk',
    icon: '⚖',
    tagline: 'Balanced. Adaptable. Full toolkit.',
    description:
      'No restriction, no specialisation bonus. The well-rounded career path. All mechanics work as normal. Best for players who want full flexibility.',
    pros: [
      'No constraints',
      'All mechanics available',
      'Balanced stat growth',
    ],
    cons: [
      'No specialist bonuses',
      'Slower at extremes than the specialist paths',
    ],
    colour: '#EEB765',
  },
]

export default function CareerForkScreen() {
  const { state, dispatch } = useStore()
  const fork = state.pendingCareerFork
  const currentPath = state.careerPath ?? 'general'
  const [hovered, setHovered] = useState(null)

  if (!fork) return null

  const { rankLabel } = fork

  function choose(pathId) {
    dispatch({ type: 'CHOOSE_CAREER_PATH', path: pathId })
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="card max-w-2xl w-full mx-auto p-8 space-y-6"
        style={{ boxShadow: '0 0 80px rgba(238,183,101,0.18)' }}
      >
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="text-micro uppercase tracking-[0.5em] text-gold">
            Career Fork
          </div>
          <div className="text-h font-semibold text-text-primary">
            You've reached {rankLabel}. How will you grow from here?
          </div>
        </div>

        {/* Path cards */}
        <div className="flex flex-col md:flex-row gap-4">
          {PATHS.map((p) => {
            const isSelected = currentPath === p.id
            const isHovered = hovered === p.id
            const highlight = isSelected || isHovered

            return (
              <button
                key={p.id}
                onClick={() => choose(p.id)}
                onMouseEnter={() => setHovered(p.id)}
                onMouseLeave={() => setHovered(null)}
                className="flex-1 text-left rounded-xl border p-5 space-y-3 transition-all duration-200 bg-bg-secondary"
                style={{
                  borderColor: highlight ? p.colour : 'var(--border, #2A3444)',
                  boxShadow: highlight ? `0 0 20px ${p.colour}33` : 'none',
                }}
              >
                {/* Icon + label */}
                <div className="flex items-center gap-3">
                  <span className="text-cinema">{p.icon}</span>
                  <div>
                    <div className="text-h font-semibold" style={{ color: highlight ? p.colour : undefined }}>
                      {p.label}
                    </div>
                    <div className="text-micro italic text-text-secondary">{p.tagline}</div>
                  </div>
                </div>

                {/* Selected indicator */}
                {isSelected && (
                  <div
                    className="chip text-micro font-semibold inline-block"
                    style={{
                      color: p.colour,
                      backgroundColor: `${p.colour}22`,
                      border: `1px solid ${p.colour}55`,
                    }}
                  >
                    Current path
                  </div>
                )}

                {/* Description */}
                <p className="text-data text-text-secondary leading-relaxed">{p.description}</p>

                {/* Pros */}
                <div className="space-y-1">
                  {p.pros.map((pro, i) => (
                    <div key={i} className="text-data text-profit flex gap-1.5">
                      <span className="shrink-0">✓</span>
                      <span className="text-text-primary">{pro}</span>
                    </div>
                  ))}
                </div>

                {/* Cons */}
                <div className="space-y-1">
                  {p.cons.map((con, i) => (
                    <div key={i} className="text-data text-loss flex gap-1.5">
                      <span className="shrink-0">✗</span>
                      <span className="text-text-secondary">{con}</span>
                    </div>
                  ))}
                </div>
              </button>
            )
          })}
        </div>

        {/* Footer */}
        <div className="text-center text-micro text-text-secondary pt-1">
          This choice can be revisited at the next major promotion.
        </div>
      </motion.div>
    </div>
  )
}
