// Research Action — spend energy to get early intel on one market variable.
// Available during the trading phase. Costs 15 energy per variable.
// Returns a directional hint that feeds into your analysis.

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { VARIABLES } from '../engine/variables.js'

// Which variables are researchable and what hint they produce
const RESEARCHABLE = [
  { key: 'opec', label: 'OPEC Compliance', hint: v => v > 88 ? 'Sources suggest compliance is holding firm — bullish CRUDE signal.' : v < 72 ? 'Compliance slippage detected — bearish CRUDE signal.' : 'Mixed compliance signals. Market is balanced.' },
  { key: 'geo', label: 'Geopolitical Risk', hint: v => v > 7 ? 'Risk channels are elevated — safe-haven demand rising. GOLD and CRUDE bid.' : v < 4 ? 'Geopolitical backdrop is calm — risk-on, commodities neutral.' : 'Geopolitical noise is present but not extreme.' },
  { key: 'eia', label: 'EIA Inventory Signal', hint: v => v > 2 ? 'Early inventory data suggests a build. Bearish for CRUDE.' : v < -2 ? 'Early inventory signal: draws. Bullish for CRUDE.' : 'Inventories look balanced versus seasonal norms.' },
  { key: 'pmi', label: 'China PMI Lead', hint: v => v > 52 ? 'Manufacturing PMI tracking above 52 — bullish COPPER and base metals.' : v < 49 ? 'PMI dipping below contraction threshold. Bearish COPPER.' : 'PMI is in neutral zone — COPPER lacks a strong catalyst.' },
  { key: 'realRate', label: 'Real Rate Shift', hint: v => v < 0 ? 'Real rates negative — strong tailwind for GOLD.' : v > 2 ? 'Real rates elevated — headwind for GOLD and non-yield assets.' : 'Real rates are neutral. GOLD trading on other factors.' },
  { key: 'blackSea', label: 'Black Sea Disruption', hint: v => v > 7 ? 'Black Sea access is severely disrupted — WHEAT and Black Sea grades under pressure. Bullish WHEAT.' : v < 3 ? 'Shipping lanes open — no premium in WHEAT from Black Sea.' : 'Moderate Black Sea disruption. WHEAT slightly supported.' },
  { key: 'cbBuying', label: 'Central Bank Buying', hint: v => v > 380 ? 'Central bank buying pace is aggressive — structural GOLD support.' : v < 200 ? 'CB buying has slowed — GOLD lacks institutional tailwind.' : 'CB buying pace is steady but not exceptional.' },
  { key: 'storage', label: 'Gas Storage Level', hint: v => v > 6 ? 'Storage well above seasonal levels — bearish NATGAS.' : v < -4 ? 'Storage deficit building — NATGAS supported on tightness.' : 'Gas storage is roughly in line with seasonality.' },
]

const ENERGY_COST = 15

export default function ResearchPanel() {
  const { state, dispatch } = useStore()
  const [revealed, setRevealed] = useState({})    // key → hint string
  const [researching, setResearching] = useState(null)

  // Analyst archetype ("Deep Dive"): research actions cost 50% less energy.
  const cost = state.runState?.archetypeId === 'analyst' ? Math.round(ENERGY_COST / 2) : ENERGY_COST

  const doResearch = (variable) => {
    if (state.energy < cost) return
    if (revealed[variable.key]) return
    setResearching(variable.key)
    dispatch({ type: 'RESEARCH_VARIABLE', key: variable.key })
    setTimeout(() => {
      const value = state.variables[variable.key] ?? 0
      setRevealed(r => ({ ...r, [variable.key]: variable.hint(value) }))
      setResearching(null)
    }, 600)
  }

  const alreadyResearched = (state.researchHints || []).map(h => h.key)
  const canResearch = state.energy >= cost

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Research — Early Intel</div>
        <div className={`mono text-micro ${state.energy < cost ? 'text-loss' : 'text-text-secondary'}`}>
          {state.energy}% energy · costs {cost}
        </div>
      </div>

      {!canResearch && (
        <div className="text-micro text-text-secondary mb-2 italic">
          Not enough energy to research. Rest overnight to recover.
        </div>
      )}

      <div className="space-y-2">
        {RESEARCHABLE.map(variable => {
          const hint = revealed[variable.key]
          const wasResearched = alreadyResearched.includes(variable.key)
          const storedHint = !hint && wasResearched
            ? (state.researchHints || []).find(h => h.key === variable.key)?.hint
            : null
          const displayHint = hint || storedHint
          const isLoading = researching === variable.key

          return (
            <div key={variable.key} className={`p-2 rounded-lg border transition-colors ${displayHint ? 'border-gold/40 bg-gold/5' : 'border-border bg-bg-secondary'}`}>
              <div className="flex items-center justify-between">
                <span className="text-data text-text-primary">{variable.label}</span>
                {!displayHint && (
                  <button
                    onClick={() => doResearch(variable)}
                    disabled={!canResearch || isLoading}
                    className="text-micro mono px-2 py-0.5 rounded border border-border hover:border-gold disabled:opacity-40 transition-colors"
                  >
                    {isLoading ? '...' : `−${cost}⚡`}
                  </button>
                )}
              </div>
              <AnimatePresence>
                {displayHint && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="text-micro text-gold mt-1 leading-relaxed"
                  >
                    🔎 {displayHint}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </div>
  )
}
